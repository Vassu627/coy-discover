export type Direction = "like" | "pass";

/** Server-side profile. `likedYou` must never be sent to the client. */
export interface Profile {
  id: string;
  name: string;
  age: number;
  photo: string;
  bio: string;
  city: string;
  college: string;
  interests: string[];
  likedYou: boolean;
}

export type PublicProfile = Omit<Profile, "likedYou">;

export interface Swipe {
  profileId: string;
  direction: Direction;
  createdAt: string;
}

export interface MatchRecord {
  profileId: string;
  matchedAt: string;
}

export interface Database {
  swipes: Swipe[];
  matches: MatchRecord[];
}

export interface MatchSummary extends PublicProfile {
  matchedAt: string;
}
