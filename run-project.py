#!/usr/bin/env python3
"""
Foundermatch — one-command launcher.

Run this from the project folder:

    python run-project.py

It will automatically:
  1. Create the backend's Python virtual environment (if missing)
  2. Install the backend's Python libraries
  3. Start the backend API            ->  http://localhost:8000
  4. Install the admin website's packages (if missing)
  5. Start the admin website          ->  http://localhost:3001
  6. Install the user website's packages (if missing)
  7. Start the user website           ->  http://localhost:3000

Press  Ctrl + C  once to stop everything cleanly.
"""

import os
import shutil
import signal
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
ADMIN = ROOT / "admin-frontend"
USER = ROOT / "user-frontend"

IS_WINDOWS = os.name == "nt"

# A friendly colourless logger so messages are readable in any terminal.
def say(msg: str) -> None:
    print(f"\n>>> {msg}", flush=True)


def fail(msg: str) -> None:
    print(f"\n!!! {msg}", flush=True)
    sys.exit(1)


def venv_python() -> Path:
    return BACKEND / ("venv/Scripts/python.exe" if IS_WINDOWS else "venv/bin/python")


def check_prerequisites() -> str:
    """Make sure python, node and npm are installed. Returns the npm command."""
    if sys.version_info < (3, 9):
        fail("Python 3.9 or newer is required. Please install a newer Python.")
    node = shutil.which("node")
    npm = shutil.which("npm")
    if not node or not npm:
        fail(
            "Node.js and npm are required but were not found.\n"
            "    Please install Node.js (LTS) from https://nodejs.org and try again."
        )
    say(f"Found Node.js at {node}")
    return npm


def backend_deps_installed() -> bool:
    """True if the venv already has the core backend libraries importable.
    Lets us skip the network install entirely on later runs (works offline)."""
    if not venv_python().exists():
        return False
    probe = subprocess.run(
        [str(venv_python()), "-c", "import fastapi, uvicorn, sqlalchemy, pydantic"],
        capture_output=True,
    )
    return probe.returncode == 0


def setup_backend() -> None:
    venv_dir = BACKEND / "venv"
    fresh = not venv_python().exists()
    if fresh:
        say("Creating the backend virtual environment (one-time setup)...")
        subprocess.run([sys.executable, "-m", "venv", str(venv_dir)], check=True)
    else:
        say("Backend virtual environment already exists. Skipping creation.")

    # If the libraries are already installed, don't touch the network — this is
    # the normal case and keeps startup fast and offline-friendly.
    if backend_deps_installed():
        say("Backend libraries already installed. Skipping download.")
        return

    say("Installing backend Python libraries (needs internet, one-time)...")
    # Upgrading pip is best-effort; never let it block startup.
    subprocess.run(
        [str(venv_python()), "-m", "pip", "install", "--quiet", "--upgrade", "pip"],
        check=False,
    )
    try:
        subprocess.run(
            [str(venv_python()), "-m", "pip", "install", "--quiet", "-r",
             str(BACKEND / "requirements.txt")],
            check=True,
        )
    except subprocess.CalledProcessError:
        if fresh:
            fail(
                "Could not install the backend libraries.\n"
                "    Please check your internet connection and run the command again."
            )
        # venv exists but is incomplete and we're likely offline: warn, then try
        # to start anyway with whatever is installed.
        say("WARNING: couldn't install backend libraries (are you offline?). "
            "Trying to start with what's already there.")


def npm_install_if_needed(npm: str, folder: Path, label: str) -> None:
    if (folder / "node_modules").exists():
        say(f"{label} packages already installed. Skipping.")
        return
    say(f"Installing {label} packages (this can take a minute the first time)...")
    subprocess.run([npm, "install"], cwd=str(folder), check=True)


def popen(cmd: list[str], cwd: Path) -> subprocess.Popen:
    """Start a long-running child process in its own process group so we can
    stop it (and anything it spawns) together later."""
    kwargs: dict = {"cwd": str(cwd)}
    if IS_WINDOWS:
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP  # type: ignore[attr-defined]
    else:
        kwargs["start_new_session"] = True
    return subprocess.Popen(cmd, **kwargs)


def stop_all(procs: list[tuple[str, subprocess.Popen]]) -> None:
    say("Shutting down all services...")
    for name, p in procs:
        if p.poll() is not None:
            continue
        try:
            if IS_WINDOWS:
                p.send_signal(signal.CTRL_BREAK_EVENT)  # type: ignore[attr-defined]
            else:
                os.killpg(os.getpgid(p.pid), signal.SIGTERM)
        except Exception:
            p.terminate()
    # Give them a moment, then force-kill any stragglers.
    deadline = time.time() + 8
    for name, p in procs:
        remaining = max(0, deadline - time.time())
        try:
            p.wait(timeout=remaining)
        except subprocess.TimeoutExpired:
            try:
                if IS_WINDOWS:
                    p.kill()
                else:
                    os.killpg(os.getpgid(p.pid), signal.SIGKILL)
            except Exception:
                p.kill()
    print("All services stopped. Goodbye!", flush=True)


def main() -> None:
    print("=" * 60)
    print("  Foundermatch launcher")
    print("=" * 60)

    npm = check_prerequisites()

    # --- one-time / fast setup -------------------------------------------
    setup_backend()
    npm_install_if_needed(npm, ADMIN, "admin website")
    npm_install_if_needed(npm, USER, "user website")

    # --- start the three services ----------------------------------------
    procs: list[tuple[str, subprocess.Popen]] = []

    say("Starting backend API on http://localhost:8000 ...")
    procs.append((
        "backend",
        popen(
            [str(venv_python()), "-m", "uvicorn", "main:app",
             "--host", "127.0.0.1", "--port", "8000"],
            BACKEND,
        ),
    ))
    time.sleep(2)  # let the API bind before the websites start calling it

    say("Starting admin website on http://localhost:3001 ...")
    procs.append(("admin", popen([npm, "run", "dev"], ADMIN)))

    say("Starting user website on http://localhost:3000 ...")
    procs.append(("user", popen([npm, "run", "dev"], USER)))

    print("\n" + "=" * 60)
    print("  Everything is starting up! Open these in your browser:")
    print("    User website   ->  http://localhost:3000")
    print("    Admin website  ->  http://localhost:3001")
    print("    API docs       ->  http://localhost:8000/docs")
    print("\n  Keep this window open. Press Ctrl + C here to stop everything.")
    print("=" * 60 + "\n")

    try:
        # Stay alive until Ctrl+C; also exit if a child dies unexpectedly.
        while True:
            time.sleep(1)
            for name, p in procs:
                if p.poll() is not None:
                    say(f"The {name} service stopped unexpectedly. Shutting down the rest.")
                    raise KeyboardInterrupt
    except KeyboardInterrupt:
        pass
    finally:
        stop_all(procs)


if __name__ == "__main__":
    main()
