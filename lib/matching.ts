import type {
  Database,
  Direction,
  MatchSummary,
  Profile,
  PublicProfile,
} from "./types";

/**
 * Discover matching.
 *
 * A match exists only when this user has liked a profile and that profile
 * had already liked them. A pass never matches, even if they liked us.
 * `likedYou` stays on the server. Feed and match payloads are built with
 * `toPublic`, which copies the fields we are willing to show.
 */
export class SwipeError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "SwipeError";
    this.status = status;
  }
}

export function toPublic(profile: Profile): PublicProfile {
  return {
    id: profile.id,
    name: profile.name,
    age: profile.age,
    photo: profile.photo,
    bio: profile.bio,
    city: profile.city,
    college: profile.college,
    interests: [...profile.interests],
  };
}

export function emptyDatabase(): Database {
  return { swipes: [], matches: [] };
}

export function getFeed(profiles: Profile[], db: Database): PublicProfile[] {
  const seen = new Set(db.swipes.map((swipe) => swipe.profileId));
  return profiles.filter((profile) => !seen.has(profile.id)).map(toPublic);
}

export function parseSwipeBody(body: unknown): {
  profileId: string;
  direction: Direction;
} {
  if (!body || typeof body !== "object") {
    throw new SwipeError("Invalid body", 400);
  }

  const record = body as Record<string, unknown>;
  const { profileId, direction } = record;

  if (typeof profileId !== "string" || profileId.trim() === "") {
    throw new SwipeError("profileId is required", 400);
  }

  if (direction !== "like" && direction !== "pass") {
    throw new SwipeError("direction must be like or pass", 400);
  }

  return { profileId, direction };
}

export interface SwipeOutcome {
  db: Database;
  match: boolean;
  profile: PublicProfile | null;
}

export function recordSwipe(
  profiles: Profile[],
  db: Database,
  input: { profileId: string; direction: Direction },
  now: Date = new Date(),
): SwipeOutcome {
  const profile = profiles.find((item) => item.id === input.profileId);
  if (!profile) {
    throw new SwipeError("Profile not found", 404);
  }

  if (db.swipes.some((swipe) => swipe.profileId === input.profileId)) {
    throw new SwipeError("Already swiped", 409);
  }

  const createdAt = now.toISOString();
  const swipes = [
    ...db.swipes,
    {
      profileId: input.profileId,
      direction: input.direction,
      createdAt,
    },
  ];

  const mutual = input.direction === "like" && profile.likedYou;
  const matches = mutual
    ? [...db.matches, { profileId: input.profileId, matchedAt: createdAt }]
    : db.matches;

  return {
    db: { swipes, matches },
    match: mutual,
    profile: mutual ? toPublic(profile) : null,
  };
}

/**
 * Returns mutual matches only. A stored match row is ignored unless there
 * is also a like swipe and the profile liked this user. That keeps a bad
 * write from leaking a one-sided like.
 */
export function getMatches(profiles: Profile[], db: Database): MatchSummary[] {
  const summaries: MatchSummary[] = [];

  for (const match of db.matches) {
    const profile = profiles.find((item) => item.id === match.profileId);
    const swipe = db.swipes.find((item) => item.profileId === match.profileId);
    if (!profile || !profile.likedYou) continue;
    if (!swipe || swipe.direction !== "like") continue;
    summaries.push({ ...toPublic(profile), matchedAt: match.matchedAt });
  }

  return summaries.sort((a, b) => b.matchedAt.localeCompare(a.matchedAt));
}
