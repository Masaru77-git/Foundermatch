import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { rankCandidates } from "../matching";
import type {
  Candidate,
  ConnectionRequest,
  DiscoveryFilters,
  Message,
  Profile,
} from "../types";
import type { ProfileInput, Repo } from "./repo";

// ---------------------------------------------------------------------------
// Supabase data layer. Active only when NEXT_PUBLIC_SUPABASE_URL /
// NEXT_PUBLIC_SUPABASE_ANON_KEY are set. Row Level Security (see
// supabase/migrations/0001_init.sql) is what actually enforces the access
// rules — the queries below assume an authenticated client whose JWT the RLS
// policies read via auth.uid().
//
// Column mapping: DB uses snake_case, the app model uses camelCase.
// ---------------------------------------------------------------------------

export function supabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

function client(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  );
}

type ProfileRow = {
  id: string;
  name: string;
  headline: string;
  role: Profile["role"];
  commitment: Profile["commitment"];
  location_label: string;
  lat: number | null;
  lng: number | null;
  skills_offered: string[];
  skills_needed: string[];
  pitch: string;
  avatar_color: string;
  created_at: string;
};

function toProfile(r: ProfileRow): Profile {
  return {
    id: r.id,
    name: r.name,
    headline: r.headline,
    role: r.role,
    commitment: r.commitment,
    locationLabel: r.location_label,
    lat: r.lat,
    lng: r.lng,
    skillsOffered: r.skills_offered ?? [],
    skillsNeeded: r.skills_needed ?? [],
    pitch: r.pitch,
    avatarColor: r.avatar_color,
    createdAt: r.created_at,
  };
}

type ConnRow = {
  id: string;
  from_user_id: string;
  to_user_id: string;
  status: ConnectionRequest["status"];
  created_at: string;
  updated_at: string;
};

function toConn(r: ConnRow): ConnectionRequest {
  return {
    id: r.id,
    fromUserId: r.from_user_id,
    toUserId: r.to_user_id,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

type MsgRow = {
  id: string;
  connection_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

function toMsg(r: MsgRow): Message {
  return {
    id: r.id,
    connectionId: r.connection_id,
    senderId: r.sender_id,
    body: r.body,
    createdAt: r.created_at,
  };
}

export class SupabaseRepo implements Repo {
  private sb = client();

  async listProfiles(): Promise<Profile[]> {
    const { data, error } = await this.sb.from("profiles").select("*");
    if (error) throw error;
    return (data as ProfileRow[]).map(toProfile);
  }

  async getProfile(id: string): Promise<Profile | null> {
    const { data, error } = await this.sb
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? toProfile(data as ProfileRow) : null;
  }

  async upsertProfile(input: ProfileInput): Promise<Profile> {
    const row = {
      id: input.id,
      name: input.name,
      headline: input.headline,
      role: input.role,
      commitment: input.commitment,
      location_label: input.locationLabel,
      lat: input.lat,
      lng: input.lng,
      skills_offered: input.skillsOffered,
      skills_needed: input.skillsNeeded,
      pitch: input.pitch,
      avatar_color: input.avatarColor,
    };
    const { data, error } = await this.sb
      .from("profiles")
      .upsert(row)
      .select("*")
      .single();
    if (error) throw error;
    return toProfile(data as ProfileRow);
  }

  async getCandidates(
    viewerId: string,
    filters: DiscoveryFilters,
  ): Promise<Candidate[]> {
    const viewer = await this.getProfile(viewerId);
    if (!viewer) return [];

    // Push the cheap, indexable filters into Postgres; rank in app code.
    let q = this.sb.from("profiles").select("*").neq("id", viewerId);
    if (filters.role) q = q.eq("role", filters.role);
    if (filters.commitment) q = q.eq("commitment", filters.commitment);
    if (filters.location) q = q.ilike("location_label", `%${filters.location}%`);

    const { data, error } = await q;
    if (error) throw error;
    let others = (data as ProfileRow[]).map(toProfile);

    if (filters.search) {
      const qx = filters.search.toLowerCase();
      others = others.filter((p) =>
        [p.name, p.headline, p.pitch, ...p.skillsOffered, ...p.skillsNeeded]
          .join(" ")
          .toLowerCase()
          .includes(qx),
      );
    }
    return rankCandidates(viewer, others);
  }

  async getConnection(
    viewerId: string,
    otherId: string,
  ): Promise<ConnectionRequest | null> {
    const { data, error } = await this.sb
      .from("connection_requests")
      .select("*")
      .or(
        `and(from_user_id.eq.${viewerId},to_user_id.eq.${otherId}),and(from_user_id.eq.${otherId},to_user_id.eq.${viewerId})`,
      )
      .maybeSingle();
    if (error) throw error;
    return data ? toConn(data as ConnRow) : null;
  }

  async listConnectionsFor(userId: string): Promise<ConnectionRequest[]> {
    const { data, error } = await this.sb
      .from("connection_requests")
      .select("*")
      .or(`from_user_id.eq.${userId},to_user_id.eq.${userId}`);
    if (error) throw error;
    return (data as ConnRow[]).map(toConn);
  }

  async sendConnectionRequest(
    fromUserId: string,
    toUserId: string,
  ): Promise<ConnectionRequest> {
    const existing = await this.getConnection(fromUserId, toUserId);
    if (existing) {
      if (existing.status === "pending" && existing.toUserId === fromUserId) {
        return this.respondToConnectionRequest(existing.id, fromUserId, true);
      }
      return existing;
    }
    const { data, error } = await this.sb
      .from("connection_requests")
      .insert({ from_user_id: fromUserId, to_user_id: toUserId, status: "pending" })
      .select("*")
      .single();
    if (error) throw error;
    return toConn(data as ConnRow);
  }

  async respondToConnectionRequest(
    requestId: string,
    _userId: string,
    accept: boolean,
  ): Promise<ConnectionRequest> {
    // RLS guarantees only the recipient can flip a pending request.
    const { data, error } = await this.sb
      .from("connection_requests")
      .update({ status: accept ? "accepted" : "rejected" })
      .eq("id", requestId)
      .select("*")
      .single();
    if (error) throw error;
    return toConn(data as ConnRow);
  }

  async listMessages(connectionId: string, _userId: string): Promise<Message[]> {
    // RLS restricts SELECT to participants of an accepted connection.
    const { data, error } = await this.sb
      .from("messages")
      .select("*")
      .eq("connection_id", connectionId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data as MsgRow[]).map(toMsg);
  }

  async sendMessage(
    connectionId: string,
    senderId: string,
    body: string,
  ): Promise<Message> {
    const { data, error } = await this.sb
      .from("messages")
      .insert({ connection_id: connectionId, sender_id: senderId, body: body.trim() })
      .select("*")
      .single();
    if (error) throw error;
    return toMsg(data as MsgRow);
  }
}
