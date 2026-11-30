"use client";

import { useCallback, useEffect, useState } from "react";
import { SwipeDeck } from "@/components/SwipeDeck";
import type { MatchSummary, PublicProfile } from "@/lib/types";

function formatMatched(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Matched";
  return `Matched ${date.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
}

export function DiscoverScreen({ active = true }: { active?: boolean }) {
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [view, setView] = useState<"deck" | "matches">("deck");

  const loadMatches = useCallback(async () => {
    const response = await fetch("/matches", { cache: "no-store" });
    if (!response.ok) return;
    const saved = (await response.json()) as { matches: MatchSummary[] };
    setMatches(saved.matches);
  }, []);

  useEffect(() => {
    if (active) void loadMatches();
  }, [active, loadMatches]);

  function rememberMatch(profile: PublicProfile) {
    setMatches((prev) => [
      { ...profile, matchedAt: new Date().toISOString() },
      ...prev.filter((item) => item.id !== profile.id),
    ]);
  }

  return (
    <section className="discover">
      <header className={`top ${view === "matches" ? "matches-mode" : ""}`}>
        {view === "matches" ? (
          <>
            <button type="button" className="back" onClick={() => setView("deck")} aria-label="Back to Discover">
              <ChevronIcon />
            </button>
            <h1>Matches</h1>
            <span className="spacer" />
          </>
        ) : (
          <>
            <div className="titles">
              <p className="brand">Coy</p>
              <h1>Discover</h1>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setView("matches")}
              aria-label={matches.length ? `Matches, ${matches.length}` : "Matches"}
            >
              <HeartIcon />
              {matches.length > 0 && <span className="badge">{matches.length}</span>}
            </button>
          </>
        )}
      </header>

      {view === "matches" ? (
        <MatchesList matches={matches} />
      ) : (
        <SwipeDeck
          active={active}
          onMatch={rememberMatch}
          onViewMatches={() => setView("matches")}
        />
      )}
    </section>
  );
}

function MatchesList({ matches }: { matches: MatchSummary[] }) {
  if (matches.length === 0) {
    return (
      <div className="empty" data-testid="matches-empty">
        <h2>No mutual matches yet</h2>
        <p>If you liked someone and they have not liked you, they stay off this list. A like is only shared when it is mutual.</p>
      </div>
    );
  }

  return (
    <ul className="match-list" data-testid="match-list">
      {matches.map((person) => (
        <li key={person.id}>
          <img src={person.photo} alt="" />
          <div>
            <p className="name">
              {person.name}, {person.age}
            </p>
            <p className="meta">
              {person.college} · {person.city}
            </p>
            <p className="when">{formatMatched(person.matchedAt)}</p>
          </div>
        </li>
      ))}
    </ul>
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

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden width="22" height="22">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 5L8 12l7 7"
      />
    </svg>
  );
}
