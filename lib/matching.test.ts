import { describe, expect, it } from "vitest";
import {
  emptyDatabase,
  getFeed,
  getMatches,
  parseSwipeBody,
  recordSwipe,
  SwipeError,
  toPublic,
} from "./matching";
import { PROFILES } from "./seed";
import type { Database, Profile } from "./types";

function person(id: string, likedYou: boolean): Profile {
  return {
    id,
    name: id,
    age: 22,
    photo: "/photos/x.jpg",
    bio: "bio",
    city: "Delhi",
    college: "College",
    interests: ["Books"],
    likedYou,
  };
}

describe("seed", () => {
  it("has at least 30 profiles and several people who already liked the user", () => {
    expect(PROFILES.length).toBeGreaterThanOrEqual(30);
    expect(PROFILES.filter((profile) => profile.likedYou).length).toBeGreaterThanOrEqual(5);
    expect(new Set(PROFILES.map((profile) => profile.id)).size).toBe(PROFILES.length);
    for (const profile of PROFILES) {
      expect(profile.age).toBeGreaterThanOrEqual(18);
      expect(profile.name).not.toEqual("");
      expect(profile.bio).not.toEqual("");
      expect(profile.city).not.toEqual("");
      expect(profile.college).not.toEqual("");
      expect(profile.interests.length).toBeGreaterThan(0);
    }
  });
});

describe("getFeed", () => {
  it("returns every profile until someone is swiped, without likedYou", () => {
    const feed = getFeed(PROFILES, emptyDatabase());
    expect(feed).toHaveLength(PROFILES.length);
    expect(feed.map((profile) => profile.id)).toEqual(PROFILES.map((profile) => profile.id));
    for (const profile of feed) {
      expect(profile).not.toHaveProperty("likedYou");
      expect(Object.keys(profile).sort()).toEqual(
        ["age", "bio", "city", "college", "id", "interests", "name", "photo"].sort(),
      );
    }
    expect(JSON.stringify(feed)).not.toContain("likedYou");
  });

  it("never returns a profile that was already swiped", () => {
    const first = recordSwipe(PROFILES, emptyDatabase(), {
      profileId: "p01",
      direction: "pass",
    });
    const second = recordSwipe(PROFILES, first.db, {
      profileId: "p02",
      direction: "like",
    });
    const feed = getFeed(PROFILES, second.db);
    expect(feed.find((profile) => profile.id === "p01")).toBeUndefined();
    expect(feed.find((profile) => profile.id === "p02")).toBeUndefined();
    expect(feed).toHaveLength(PROFILES.length - 2);
    expect(feed[0]?.id).toBe("p03");
  });
});

describe("recordSwipe", () => {
  const liker = PROFILES.find((profile) => profile.likedYou);
  const stranger = PROFILES.find((profile) => !profile.likedYou);
  if (!liker || !stranger) {
    throw new Error("Seed must include both kinds of profile");
  }

  it("matches only when both people have liked each other", () => {
    const liked = recordSwipe(PROFILES, emptyDatabase(), {
      profileId: liker.id,
      direction: "like",
    });
    expect(liked.match).toBe(true);
    expect(liked.profile).toEqual(toPublic(liker));
    expect(liked.profile).not.toHaveProperty("likedYou");
    expect(getMatches(PROFILES, liked.db).map((match) => match.id)).toEqual([liker.id]);

    const oneWay = recordSwipe(PROFILES, emptyDatabase(), {
      profileId: stranger.id,
      direction: "like",
    });
    expect(oneWay.match).toBe(false);
    expect(oneWay.profile).toBeNull();
    expect(getMatches(PROFILES, oneWay.db)).toEqual([]);
  });

  it("does not match, or reveal the like, when the user passes on someone who liked them", () => {
    const passed = recordSwipe(PROFILES, emptyDatabase(), {
      profileId: liker.id,
      direction: "pass",
    });
    expect(passed.match).toBe(false);
    expect(passed.db.matches).toEqual([]);
    expect(getMatches(PROFILES, passed.db)).toEqual([]);
    expect(getFeed(PROFILES, passed.db).some((profile) => profile.id === liker.id)).toBe(false);
  });

  it("rejects a second swipe on the same profile", () => {
    const first = recordSwipe(PROFILES, emptyDatabase(), {
      profileId: stranger.id,
      direction: "pass",
    });
    expect(() =>
      recordSwipe(PROFILES, first.db, { profileId: stranger.id, direction: "like" }),
    ).toThrowError(SwipeError);
    try {
      recordSwipe(PROFILES, first.db, { profileId: stranger.id, direction: "like" });
    } catch (error) {
      expect(error).toBeInstanceOf(SwipeError);
      expect((error as SwipeError).status).toBe(409);
    }
    expect(first.db.swipes).toHaveLength(1);
  });

  it("rejects unknown profiles", () => {
    expect(() =>
      recordSwipe(PROFILES, emptyDatabase(), { profileId: "missing", direction: "like" }),
    ).toThrowError(expect.objectContaining({ status: 404 }));
  });
});

describe("getMatches privacy", () => {
  it("drops a match row that is not backed by a mutual like", () => {
    const profiles = [person("secret", true), person("nope", false)];
    const forged: Database = {
      swipes: [],
      matches: [
        { profileId: "secret", matchedAt: "2026-01-02T00:00:00.000Z" },
        { profileId: "nope", matchedAt: "2026-01-03T00:00:00.000Z" },
      ],
    };
    expect(getMatches(profiles, forged)).toEqual([]);

    const oneSided: Database = {
      swipes: [
        { profileId: "nope", direction: "like", createdAt: "2026-01-01T00:00:00.000Z" },
      ],
      matches: [{ profileId: "nope", matchedAt: "2026-01-01T00:00:00.000Z" }],
    };
    expect(getMatches(profiles, oneSided)).toEqual([]);
  });

  it("lists mutual matches newest first", () => {
    const profiles = [person("a", true), person("b", true)];
    const first = recordSwipe(profiles, emptyDatabase(), { profileId: "a", direction: "like" }, new Date("2026-01-01T00:00:00.000Z"));
    const second = recordSwipe(profiles, first.db, { profileId: "b", direction: "like" }, new Date("2026-02-01T00:00:00.000Z"));
    expect(getMatches(profiles, second.db).map((match) => match.id)).toEqual(["b", "a"]);
  });
});

describe("parseSwipeBody", () => {
  it("accepts a like or a pass", () => {
    expect(parseSwipeBody({ profileId: "p01", direction: "like" })).toEqual({
      profileId: "p01",
      direction: "like",
    });
    expect(parseSwipeBody({ profileId: "p01", direction: "pass" })).toEqual({
      profileId: "p01",
      direction: "pass",
    });
  });

  it("rejects malformed bodies", () => {
    expect(() => parseSwipeBody(null)).toThrowError(expect.objectContaining({ status: 400 }));
    expect(() => parseSwipeBody({ direction: "like" })).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
    expect(() => parseSwipeBody({ profileId: "p01", direction: "superlike" })).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
  });
});
