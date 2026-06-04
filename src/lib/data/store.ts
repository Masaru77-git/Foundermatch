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
// In-memory data layer. Stored on globalThis so state survives Next.js HMR in
// dev (module re-evaluation would otherwise wipe seeded data on every edit).
// ---------------------------------------------------------------------------

interface DB {
  profiles: Profile[];
  connections: ConnectionRequest[];
  messages: Message[];
  seq: number;
}

function fixedTime(offsetDays: number): string {
  // Deterministic timestamps (no Date.now) so seeds are stable across reloads.
  const base = Date.parse("2026-05-01T12:00:00.000Z");
  return new Date(base + offsetDays * 86_400_000).toISOString();
}

function seed(): DB {
  const profiles: Profile[] = [
    {
      id: "u_amara",
      name: "Amara Okafor",
      headline: "Backend engineer, ex-fintech",
      role: "technical",
      commitment: "full_time",
      locationLabel: "Berlin, DE",
      lat: 52.52,
      lng: 13.405,
      skillsOffered: ["TypeScript", "PostgreSQL", "System Design", "Supabase"],
      skillsNeeded: ["Go-to-market", "Fundraising", "Sales"],
      pitch:
        "Building a B2B payments reconciliation tool. I can ship the product end to end — I need a commercial co-founder.",
      avatarColor: "#6366f1",
      createdAt: fixedTime(1),
    },
    {
      id: "u_diego",
      name: "Diego Marín",
      headline: "Two-time founder, sales-led growth",
      role: "business",
      commitment: "full_time",
      locationLabel: "Berlin, DE",
      lat: 52.5,
      lng: 13.42,
      skillsOffered: ["Sales", "Fundraising", "Go-to-market", "Partnerships"],
      skillsNeeded: ["TypeScript", "System Design", "Product"],
      pitch:
        "I sell. Closed $2M ARR at my last startup. Looking for a technical partner to build a vertical SaaS in logistics.",
      avatarColor: "#0ea5e9",
      createdAt: fixedTime(2),
    },
    {
      id: "u_lena",
      name: "Lena Voss",
      headline: "Product designer → product lead",
      role: "design",
      commitment: "part_time",
      locationLabel: "Munich, DE",
      lat: 48.135,
      lng: 11.582,
      skillsOffered: ["Product", "UX Design", "User Research", "Branding"],
      skillsNeeded: ["TypeScript", "Supabase", "Sales"],
      pitch:
        "Designed consumer apps with 1M+ users. I want to turn a wellness idea into a real product with a builder.",
      avatarColor: "#ec4899",
      createdAt: fixedTime(3),
    },
    {
      id: "u_sam",
      name: "Sam Whitfield",
      headline: "Full-stack dev, indie hacker",
      role: "technical",
      commitment: "part_time",
      locationLabel: "London, UK",
      lat: 51.507,
      lng: -0.127,
      skillsOffered: ["TypeScript", "Next.js", "Supabase", "Product"],
      skillsNeeded: ["Sales", "Go-to-market", "Fundraising"],
      pitch:
        "Shipped 4 side projects, one profitable. I can build fast but I'm allergic to selling. Find me a hustler.",
      avatarColor: "#22c55e",
      createdAt: fixedTime(4),
    },
    {
      id: "u_priya",
      name: "Priya Nair",
      headline: "Ops & finance, scaled a 40-person team",
      role: "operations",
      commitment: "full_time",
      locationLabel: "Amsterdam, NL",
      lat: 52.37,
      lng: 4.895,
      skillsOffered: ["Operations", "Finance", "Hiring", "Fundraising"],
      skillsNeeded: ["TypeScript", "Product", "UX Design"],
      pitch:
        "I make startups run. Looking for technical + product co-founders for a climate-tech venture.",
      avatarColor: "#f59e0b",
      createdAt: fixedTime(5),
    },
    {
      id: "u_kenji",
      name: "Kenji Tanaka",
      headline: "ML engineer, applied research",
      role: "technical",
      commitment: "exploring",
      locationLabel: "Amsterdam, NL",
      lat: 52.38,
      lng: 4.9,
      skillsOffered: ["Machine Learning", "Python", "Data Engineering"],
      skillsNeeded: ["Product", "Go-to-market", "Branding"],
      pitch:
        "Deep ML background. Exploring an AI-for-healthcare angle and want a product-minded partner to validate it.",
      avatarColor: "#8b5cf6",
      createdAt: fixedTime(6),
    },
    {
      id: "u_nadia",
      name: "Nadia Haddad",
      headline: "Growth marketer, ex-marketplace",
      role: "business",
      commitment: "part_time",
      locationLabel: "Paris, FR",
      lat: 48.857,
      lng: 2.352,
      skillsOffered: ["Go-to-market", "Growth", "Content", "Partnerships"],
      skillsNeeded: ["TypeScript", "Next.js", "Machine Learning"],
      pitch:
        "Scaled a marketplace from 0 to 100k users. I bring demand; I need someone to build supply-side tooling.",
      avatarColor: "#ef4444",
      createdAt: fixedTime(7),
    },
    {
      id: "u_tomas",
      name: "Tomás Silva",
      headline: "PM turned founder",
      role: "product",
      commitment: "full_time",
      locationLabel: "Lisbon, PT",
      lat: 38.722,
      lng: -9.139,
      skillsOffered: ["Product", "User Research", "Roadmapping"],
      skillsNeeded: ["TypeScript", "Supabase", "Sales", "Finance"],
      pitch:
        "Ran product at a Series B startup. I have a sharp wedge in dev-tools and need a technical + GTM team.",
      avatarColor: "#14b8a6",
      createdAt: fixedTime(8),
    },
  ];

  // A couple of pre-seeded connections so Connections/Messages aren't empty on
  // first load. Amara <-> Diego are matched and already chatting.
  const connections: ConnectionRequest[] = [
    {
      id: "c_amara_diego",
      fromUserId: "u_amara",
      toUserId: "u_diego",
      status: "accepted",
      createdAt: fixedTime(9),
      updatedAt: fixedTime(9),
    },
    {
      id: "c_lena_amara",
      fromUserId: "u_lena",
      toUserId: "u_amara",
      status: "pending",
      createdAt: fixedTime(10),
      updatedAt: fixedTime(10),
    },
  ];

  const messages: Message[] = [
    {
      id: "m_1",
      connectionId: "c_amara_diego",
      senderId: "u_diego",
      body: "Loved your reconciliation demo. Want to jam on the GTM this week?",
      createdAt: fixedTime(9),
    },
    {
      id: "m_2",
      connectionId: "c_amara_diego",
      senderId: "u_amara",
      body: "Yes! I can walk you through the data model. Thursday?",
      createdAt: fixedTime(9),
    },
  ];

  return { profiles, connections, messages, seq: 100 };
}

const g = globalThis as unknown as { __cofoundDB?: DB };
function db(): DB {
  if (!g.__cofoundDB) g.__cofoundDB = seed();
  return g.__cofoundDB;
}

let monotonic = 0;
function id(prefix: string): string {
  // Deterministic-ish unique id without Date.now/Math.random.
  const d = db();
  d.seq += 1;
  monotonic += 1;
  return `${prefix}_${d.seq}_${monotonic}`;
}

// A stable, increasing timestamp generator for new rows created at runtime.
function nowish(): string {
  const d = db();
  d.seq += 1;
  return new Date(Date.parse("2026-06-01T00:00:00.000Z") + d.seq * 1000).toISOString();
}

function pairKey(a: string, b: string): string {
  return [a, b].sort().join("|");
}

export class MockRepo implements Repo {
  async listProfiles(): Promise<Profile[]> {
    return [...db().profiles];
  }

  async getProfile(id: string): Promise<Profile | null> {
    return db().profiles.find((p) => p.id === id) ?? null;
  }

  async upsertProfile(input: ProfileInput): Promise<Profile> {
    const d = db();
    const existing = d.profiles.find((p) => p.id === input.id);
    const profile: Profile = {
      ...input,
      createdAt: existing?.createdAt ?? input.createdAt ?? nowish(),
    };
    if (existing) {
      Object.assign(existing, profile);
      return existing;
    }
    d.profiles.push(profile);
    return profile;
  }

  async getCandidates(
    viewerId: string,
    filters: DiscoveryFilters,
  ): Promise<Candidate[]> {
    const d = db();
    const viewer = d.profiles.find((p) => p.id === viewerId);
    if (!viewer) return [];

    const others = d.profiles.filter((p) => {
      if (p.id === viewerId) return false;
      if (filters.role && p.role !== filters.role) return false;
      if (filters.commitment && p.commitment !== filters.commitment) return false;
      if (
        filters.location &&
        !p.locationLabel.toLowerCase().includes(filters.location.toLowerCase())
      ) {
        return false;
      }
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const hay = [
          p.name,
          p.headline,
          p.pitch,
          ...p.skillsOffered,
          ...p.skillsNeeded,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return rankCandidates(viewer, others);
  }

  async getConnection(
    viewerId: string,
    otherId: string,
  ): Promise<ConnectionRequest | null> {
    return (
      db().connections.find(
        (c) => pairKey(c.fromUserId, c.toUserId) === pairKey(viewerId, otherId),
      ) ?? null
    );
  }

  async listConnectionsFor(userId: string): Promise<ConnectionRequest[]> {
    return db().connections.filter(
      (c) => c.fromUserId === userId || c.toUserId === userId,
    );
  }

  async sendConnectionRequest(
    fromUserId: string,
    toUserId: string,
  ): Promise<ConnectionRequest> {
    const d = db();
    const existing = d.connections.find(
      (c) => pairKey(c.fromUserId, c.toUserId) === pairKey(fromUserId, toUserId),
    );
    // If the other party already requested you, sending "connect" accepts it.
    if (existing) {
      if (existing.status === "pending" && existing.toUserId === fromUserId) {
        existing.status = "accepted";
        existing.updatedAt = nowish();
      }
      return existing;
    }
    const req: ConnectionRequest = {
      id: id("c"),
      fromUserId,
      toUserId,
      status: "pending",
      createdAt: nowish(),
      updatedAt: nowish(),
    };
    d.connections.push(req);
    return req;
  }

  async respondToConnectionRequest(
    requestId: string,
    userId: string,
    accept: boolean,
  ): Promise<ConnectionRequest> {
    const d = db();
    const req = d.connections.find((c) => c.id === requestId);
    if (!req) throw new Error("Connection request not found");
    // Only the recipient of a pending request may respond to it.
    if (req.toUserId !== userId) throw new Error("Not authorized to respond");
    if (req.status !== "pending") return req;
    req.status = accept ? "accepted" : "rejected";
    req.updatedAt = nowish();
    return req;
  }

  async listMessages(connectionId: string, userId: string): Promise<Message[]> {
    const d = db();
    const conn = d.connections.find((c) => c.id === connectionId);
    if (!conn) return [];
    // Mirror the RLS rule: must be a participant AND the connection accepted.
    if (conn.fromUserId !== userId && conn.toUserId !== userId) return [];
    if (conn.status !== "accepted") return [];
    return d.messages
      .filter((m) => m.connectionId === connectionId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async sendMessage(
    connectionId: string,
    senderId: string,
    body: string,
  ): Promise<Message> {
    const d = db();
    const conn = d.connections.find((c) => c.id === connectionId);
    if (!conn) throw new Error("Connection not found");
    if (conn.fromUserId !== senderId && conn.toUserId !== senderId) {
      throw new Error("Not a participant in this connection");
    }
    if (conn.status !== "accepted") {
      throw new Error("Cannot message before both parties accept");
    }
    const msg: Message = {
      id: id("m"),
      connectionId,
      senderId,
      body: body.trim(),
      createdAt: nowish(),
    };
    d.messages.push(msg);
    return msg;
  }
}
