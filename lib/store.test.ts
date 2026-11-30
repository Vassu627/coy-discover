import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, describe, expect, it } from "vitest";
import { PROFILES } from "./seed";
import { createStore } from "./store";
import { SwipeError } from "./matching";

const dirs: string[] = [];

function tempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "coy-discover-"));
  dirs.push(dir);
  return { dir, store: createStore(path.join(dir, "db.json")) };
}

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("store", () => {
  it("persists swipes and matches across a new store on the same file", async () => {
    const { dir, store } = tempStore();
    const liker = PROFILES.find((profile) => profile.likedYou);
    const stranger = PROFILES.find((profile) => !profile.likedYou);
    if (!liker || !stranger) throw new Error("seed missing");

    const pass = await store.swipe(stranger.id, "pass");
    expect(pass.match).toBe(false);

    const like = await store.swipe(liker.id, "like");
    expect(like.match).toBe(true);
    expect(like.profile?.id).toBe(liker.id);
    expect(like.profile).not.toHaveProperty("likedYou");

    const reloaded = createStore(path.join(dir, "db.json"));
    const feed = await reloaded.getFeed();
    const matches = await reloaded.getMatches();

    expect(feed.some((profile) => profile.id === stranger.id)).toBe(false);
    expect(feed.some((profile) => profile.id === liker.id)).toBe(false);
    expect(feed).toHaveLength(PROFILES.length - 2);
    expect(matches.map((match) => match.id)).toEqual([liker.id]);
    expect(JSON.stringify(feed)).not.toContain("likedYou");
    expect(JSON.stringify(matches)).not.toContain("likedYou");
  });

  it("serializes overlapping swipes so neither write is lost", async () => {
    const { store } = tempStore();
    const [first, second] = PROFILES;
    await Promise.all([store.swipe(first.id, "pass"), store.swipe(second.id, "like")]);
    const feed = await store.getFeed();
    expect(feed.some((profile) => profile.id === first.id)).toBe(false);
    expect(feed.some((profile) => profile.id === second.id)).toBe(false);
    expect(feed).toHaveLength(PROFILES.length - 2);
  });

  it("refuses to swipe the same profile twice and can reset", async () => {
    const { store } = tempStore();
    await store.swipe("p01", "like");
    await expect(store.swipe("p01", "pass")).rejects.toBeInstanceOf(SwipeError);
    await store.reset();
    const feed = await store.getFeed();
    expect(feed).toHaveLength(PROFILES.length);
    expect(await store.getMatches()).toEqual([]);
  });
});
