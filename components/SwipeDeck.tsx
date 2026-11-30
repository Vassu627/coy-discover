"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CardFace, ProfileCard } from "@/components/ProfileCard";
import type { Direction, PublicProfile } from "@/lib/types";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function motionMs() {
  if (typeof window === "undefined") return 340;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 340;
}

interface SwipeResponse {
  match?: boolean;
  profile?: PublicProfile;
  error?: string;
}

export function SwipeDeck({
  active,
  layout = "full",
  onMatch,
  onViewMatches,
}: {
  active: boolean;
  layout?: "full" | "embedded";
  onMatch?: (profile: PublicProfile) => void;
  onViewMatches?: () => void;
}) {
  const [cards, setCards] = useState<PublicProfile[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<Direction | null>(null);
  const [busy, setBusy] = useState(false);
  const [lift, setLift] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [match, setMatch] = useState<PublicProfile | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const lock = useRef(false);
  const primaryAction = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const response = await fetch("/feed", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load profiles");
      const feed = (await response.json()) as { profiles: PublicProfile[] };
      setCards(feed.profiles);
    } catch {
      setLoadError("Could not load profiles.");
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    void load();
  }, [active, load]);

  useEffect(() => {
    if (match) primaryAction.current?.focus();
  }, [match]);

  const commit = useCallback(
    async (direction: Direction) => {
      const current = cards?.[0];
      if (!current || lock.current || !active) return;
      lock.current = true;
      setBusy(true);
      setError(null);
      setLeaving(direction);
      setLift(1);
      const wait = sleep(motionMs());

      try {
        const response = await fetch("/swipe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileId: current.id, direction }),
        });
        const data = (await response.json()) as SwipeResponse;
        await wait;

        if (response.status === 409) {
          setCards((prev) => (prev ?? []).filter((card) => card.id !== current.id));
          setAnnouncement(`${current.name} was already swiped.`);
          return;
        }

        if (!response.ok) {
          setError(data.error ?? "Could not save that swipe.");
          setAnnouncement("That swipe was not saved.");
          return;
        }

        setCards((prev) => (prev ?? []).filter((card) => card.id !== current.id));
        if (data.match && data.profile) {
          setMatch(data.profile);
          onMatch?.(data.profile);
          setAnnouncement(`It's a match with ${data.profile.name}.`);
        } else if (direction === "like") {
          setAnnouncement(`Liked ${current.name}.`);
        } else {
          setAnnouncement(`Passed on ${current.name}.`);
        }
      } catch {
        await wait;
        setError("Could not save that swipe. Check your connection and try again.");
        setAnnouncement("That swipe was not saved.");
      } finally {
        setLeaving(null);
        setLift(0);
        setDragging(false);
        setBusy(false);
        lock.current = false;
      }
    },
    [active, cards, onMatch],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!active) return;
      if (match) {
        if (event.key === "Escape") setMatch(null);
        return;
      }
      if (event.key === "ArrowLeft") void commit("pass");
      if (event.key === "ArrowRight") void commit("like");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, commit, match]);

  async function resetDeck() {
    setError(null);
    const response = await fetch("/reset", { method: "POST" });
    if (!response.ok) {
      setError("Could not reset the deck.");
      return;
    }
    setMatch(null);
    setAnnouncement("Deck reset.");
    await load();
  }

  const top = cards?.[0];
  const next = cards?.[1];

  return (
    <div className={layout === "embedded" ? "home-swipe" : "deck-wrap"}>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {error && (
        <p className="toast" role="alert">
          {error}
        </p>
      )}

      <div className="deck">
        {loadError && (
          <div className="empty">
            <h2>Couldn't open the deck</h2>
            <p>{loadError}</p>
            <button type="button" className="solid" onClick={() => void load()}>
              Try again
            </button>
          </div>
        )}
        {!loadError && cards === null && <div className="card skeleton" />}
        {!loadError && cards && cards.length === 0 && (
          <div className="empty" data-testid="empty-feed">
            <p className="empty-mark" aria-hidden>
              ✦
            </p>
            <h2>You're all caught up</h2>
            <p>Everyone in this deck has been swiped. A like stays private until the other person has liked you too.</p>
            {onViewMatches && (
              <button type="button" className="solid" onClick={onViewMatches}>
                View matches
              </button>
            )}
            <button type="button" className="ghost" onClick={() => void resetDeck()}>
              Reset demo
            </button>
          </div>
        )}
        {!loadError && next && (
          <article
            className="card under"
            aria-hidden
            style={{
              transform: `scale(${0.955 + lift * 0.045}) translateY(${14 - lift * 14}px)`,
              transition: dragging ? "none" : "transform 0.34s ease",
            }}
          >
            <CardFace profile={next} />
          </article>
        )}
        {!loadError && top && (
          <ProfileCard
            profile={top}
            exit={leaving}
            onSwipe={(direction) => void commit(direction)}
            onGesture={({ progress, dragging: isDragging }) => {
              if (leaving) return;
              setLift(progress);
              setDragging(isDragging);
            }}
          />
        )}
      </div>

      {!loadError && top && cards && (
        <div className="actions">
          <button
            type="button"
            className="round pass"
            onClick={() => void commit("pass")}
            disabled={busy}
            aria-label="Pass"
            data-testid={layout === "full" ? "pass" : "home-pass"}
          >
            <CrossIcon />
          </button>
          <button
            type="button"
            className="round like"
            onClick={() => void commit("like")}
            disabled={busy}
            aria-label="Like"
            data-testid={layout === "full" ? "like" : "home-like"}
          >
            <HeartIcon />
          </button>
        </div>
      )}
      {!loadError && top && cards && (
        <p className="remaining">{cards.length === 1 ? "1 person left" : `${cards.length} left`}</p>
      )}

      {match && (
        <div className="match" role="dialog" aria-modal="true" aria-labelledby="match-title" data-testid="match-dialog">
          <div className="match-card">
            <img className="match-photo" src={match.photo} alt="" />
            <h2 id="match-title">It's a match!</h2>
            <p className="match-copy">You and {match.name} liked each other. That's the only time a like is shared.</p>
            <div className="match-actions">
              <button type="button" className="solid light" ref={primaryAction} onClick={() => setMatch(null)}>
                Keep swiping
              </button>
              {onViewMatches && (
                <button
                  type="button"
                  className="ghost light"
                  onClick={() => {
                    setMatch(null);
                    onViewMatches();
                  }}
                >
                  See matches
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden width="26" height="26">
      <path
        fill="currentColor"
        d="M12 20.2s-6.7-4.2-9.2-8.2C1 9.2 2.2 5.8 5.6 5.2 7.6 4.8 9.4 5.7 12 8c2.6-2.3 4.4-3.2 6.4-2.8 3.4.6 4.6 4 2.8 6.8-2.5 4-9.2 8.2-9.2 8.2z"
      />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden width="26" height="26">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        d="M6 6l12 12M18 6L6 18"
      />
    </svg>
  );
}
