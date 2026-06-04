import type { Repo } from "./repo";
import { MockRepo } from "./store";
import { SupabaseRepo, supabaseConfigured } from "./supabase";

// Factory: pick the live Supabase layer when env is configured, otherwise the
// self-contained in-memory mock. The rest of the app imports `repo` and never
// knows or cares which is active.
let _repo: Repo | null = null;

export function getRepo(): Repo {
  if (!_repo) {
    _repo = supabaseConfigured() ? new SupabaseRepo() : new MockRepo();
  }
  return _repo;
}

export function dataMode(): "supabase" | "mock" {
  return supabaseConfigured() ? "supabase" : "mock";
}

export type { Repo } from "./repo";
