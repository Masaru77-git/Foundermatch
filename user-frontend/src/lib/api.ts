// Tiny typed client for the Foundermatch backend.
// The backend URL defaults to http://localhost:8000 and can be overridden with
// NEXT_PUBLIC_API_URL (set in .env.local) if the backend runs elsewhere.

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export interface Role {
  id: number;
  name: string;
}

export interface Skill {
  id: number;
  name: string;
}

export interface User {
  id: number;
  name: string;
  role: Role;
  skills: Skill[];
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface SimilarUser extends User {
  score: number;
  same_role: boolean;
  shared_skills: string[];
}

export interface SignupPayload {
  name: string;
  role_id: number;
  skill_ids: number[];
  location?: string | null;
}

// Throws an Error whose message is the backend's human-readable `detail`.
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") detail = body.detail;
      else if (Array.isArray(body.detail) && body.detail[0]?.msg)
        detail = body.detail[0].msg; // FastAPI validation error
    } catch {
      /* keep default */
    }
    throw new Error(detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  listRoles: () => request<Role[]>("/api/roles"),
  listSkills: () => request<Skill[]>("/api/skills"),
  signup: (payload: SignupPayload) =>
    request<User>("/api/users/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getUser: (id: number) => request<User>(`/api/users/${id}`),
  similar: (id: number) => request<SimilarUser[]>(`/api/users/${id}/similar`),
};
