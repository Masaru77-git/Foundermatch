// The MVP has no authentication. After signup we remember who the user is in
// localStorage so the search page knows whose matches to load.
const KEY = "foundermatch_user";

export interface StoredUser {
  id: number;
  name: string;
}

export function saveUser(user: StoredUser): void {
  localStorage.setItem(KEY, JSON.stringify(user));
}

export function loadUser(): StoredUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredUser;
  } catch {
    return null;
  }
}

export function clearUser(): void {
  localStorage.removeItem(KEY);
}
