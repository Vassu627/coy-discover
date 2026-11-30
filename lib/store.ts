import fs from "fs";
import path from "path";
import {
  emptyDatabase,
  getFeed,
  getMatches,
  recordSwipe,
  SwipeError,
} from "./matching";
import { PROFILES } from "./seed";
import type { Database, Direction, MatchSummary, PublicProfile } from "./types";

export interface Store {
  getFeed(): Promise<PublicProfile[]>;
  getMatches(): Promise<MatchSummary[]>;
  swipe(
    profileId: string,
    direction: Direction,
  ): Promise<{ match: boolean; profile: PublicProfile | null }>;
  reset(): Promise<void>;
}

function isDatabase(value: unknown): value is Database {
  if (!value || typeof value !== "object") return false;
  const record = value as { swipes?: unknown; matches?: unknown };
  return Array.isArray(record.swipes) && Array.isArray(record.matches);
}

export function createStore(filePath: string): Store {
  let chain: Promise<unknown> = Promise.resolve();

  function ensureFile() {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      write(emptyDatabase());
    }
  }

  function write(db: Database) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    fs.renameSync(tmp, filePath);
  }

  function read(): Database {
    ensureFile();
    let parsed: unknown;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch {
      const fresh = emptyDatabase();
      write(fresh);
      return fresh;
    }
    if (!isDatabase(parsed)) {
      const fresh = emptyDatabase();
      write(fresh);
      return fresh;
    }
    return { swipes: parsed.swipes, matches: parsed.matches };
  }

  function run<T>(fn: () => T): Promise<T> {
    const next = chain.then(() => fn());
    chain = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  return {
    getFeed() {
      return run(() => getFeed(PROFILES, read()));
    },
    getMatches() {
      return run(() => getMatches(PROFILES, read()));
    },
    swipe(profileId: string, direction: Direction) {
      return run(() => {
        const result = recordSwipe(PROFILES, read(), { profileId, direction });
        write(result.db);
        return { match: result.match, profile: result.profile };
      });
    },
    reset() {
      return run(() => {
        write(emptyDatabase());
      });
    },
  };
}

const defaultPath = path.join(process.cwd(), "data", "db.json");

export const store = createStore(defaultPath);
export { SwipeError };
