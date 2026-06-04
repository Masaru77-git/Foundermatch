// Typed client for the Foundermatch backend (admin app).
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
export interface PaginatedUsers {
  items: User[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface SearchParams {
  role_id?: number;
  skill_ids?: number[];
  sort_by?: "name" | "created_at" | "id";
  order?: "asc" | "desc";
  page?: number;
  page_size?: number;
}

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
        detail = body.detail[0].msg;
    } catch {
      /* keep default */
    }
    throw new Error(detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

function buildSearchQuery(p: SearchParams): string {
  const qs = new URLSearchParams();
  if (p.role_id) qs.set("role_id", String(p.role_id));
  (p.skill_ids ?? []).forEach((id) => qs.append("skill_ids", String(id)));
  if (p.sort_by) qs.set("sort_by", p.sort_by);
  if (p.order) qs.set("order", p.order);
  if (p.page) qs.set("page", String(p.page));
  if (p.page_size) qs.set("page_size", String(p.page_size));
  return qs.toString();
}

export const api = {
  // roles
  listRoles: () => request<Role[]>("/api/roles"),
  createRole: (name: string) =>
    request<Role>("/api/roles", { method: "POST", body: JSON.stringify({ name }) }),
  updateRole: (id: number, name: string) =>
    request<Role>(`/api/roles/${id}`, { method: "PUT", body: JSON.stringify({ name }) }),
  deleteRole: (id: number) => request<void>(`/api/roles/${id}`, { method: "DELETE" }),

  // skills
  listSkills: () => request<Skill[]>("/api/skills"),
  createSkill: (name: string) =>
    request<Skill>("/api/skills", { method: "POST", body: JSON.stringify({ name }) }),
  updateSkill: (id: number, name: string) =>
    request<Skill>(`/api/skills/${id}`, { method: "PUT", body: JSON.stringify({ name }) }),
  deleteSkill: (id: number) => request<void>(`/api/skills/${id}`, { method: "DELETE" }),

  // users
  listUsers: () => request<User[]>("/api/users"),
  search: (p: SearchParams) =>
    request<PaginatedUsers>(`/api/users/search?${buildSearchQuery(p)}`),
};
