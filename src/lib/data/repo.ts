import type {
  Candidate,
  ConnectionRequest,
  DiscoveryFilters,
  Message,
  Profile,
} from "../types";

// The single contract every data layer (mock or Supabase) must satisfy.
// The UI imports only this surface via `@/lib/data`, never a concrete impl.
export interface Repo {
  // Profiles
  listProfiles(): Promise<Profile[]>;
  getProfile(id: string): Promise<Profile | null>;
  upsertProfile(input: ProfileInput): Promise<Profile>;

  // Discovery
  getCandidates(viewerId: string, filters: DiscoveryFilters): Promise<Candidate[]>;

  // Connections (double opt-in)
  getConnection(viewerId: string, otherId: string): Promise<ConnectionRequest | null>;
  listConnectionsFor(userId: string): Promise<ConnectionRequest[]>;
  sendConnectionRequest(fromUserId: string, toUserId: string): Promise<ConnectionRequest>;
  respondToConnectionRequest(
    requestId: string,
    userId: string,
    accept: boolean,
  ): Promise<ConnectionRequest>;

  // Messaging — only readable/writable when an accepted connection exists.
  listMessages(connectionId: string, userId: string): Promise<Message[]>;
  sendMessage(connectionId: string, senderId: string, body: string): Promise<Message>;
}

export type ProfileInput = Omit<Profile, "createdAt"> & { createdAt?: string };
