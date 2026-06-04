// Shared domain model. These shapes are intentionally identical between the
// mock data layer and the Supabase data layer so the UI never knows which is active.

export type RoleType = "technical" | "business" | "operations" | "design" | "product";

export const ROLE_TYPES: { value: RoleType; label: string }[] = [
  { value: "technical", label: "Technical" },
  { value: "business", label: "Business" },
  { value: "operations", label: "Operations" },
  { value: "design", label: "Design" },
  { value: "product", label: "Product" },
];

export type Commitment = "exploring" | "part_time" | "full_time";

export const COMMITMENTS: { value: Commitment; label: string }[] = [
  { value: "exploring", label: "Just exploring" },
  { value: "part_time", label: "Part-time" },
  { value: "full_time", label: "Full-time" },
];

export interface Profile {
  id: string;
  name: string;
  headline: string;
  role: RoleType;
  commitment: Commitment;
  // Location is stored as a human label plus coordinates for the geo tiebreaker.
  locationLabel: string;
  lat: number | null;
  lng: number | null;
  skillsOffered: string[];
  skillsNeeded: string[];
  pitch: string;
  avatarColor: string;
  createdAt: string;
}

export type ConnectionStatus = "pending" | "accepted" | "rejected";

export interface ConnectionRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: ConnectionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  connectionId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface DiscoveryFilters {
  role?: RoleType | "";
  commitment?: Commitment | "";
  location?: string;
  search?: string;
}

// A candidate is a profile plus the computed match metadata the feed renders.
export interface Candidate {
  profile: Profile;
  score: number;
  // Skills the candidate offers that the viewer needs (and vice versa).
  theyOfferYouNeed: string[];
  youOfferTheyNeed: string[];
  distanceKm: number | null;
}
