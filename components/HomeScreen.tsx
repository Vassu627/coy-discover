"use client";

import { useEffect, useState } from "react";
import { SwipeDeck } from "@/components/SwipeDeck";
import type { MatchSummary, PublicProfile } from "@/lib/types";

const CRUSHES = [
  { name: "Riya, 3rd floor", detail: "Added by phone · 12 Nov", initials: "R" },
  { name: "Arjun from lab", detail: "Added by email · 3 Nov", initials: "A" },
];

export function HomeScreen({
  active,
  onOpenDiscover,
}: {
  active: boolean;
  onOpenDiscover: () => void;
}) {
  const [matches, setMatches] = useState<MatchSummary[]>([]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    fetch("/matches", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("matches"))))
      .then((data: { matches: MatchSummary[] }) => {
        if (!cancelled) setMatches(data.matches ?? []);
      })
      .catch(() => {
        if (!cancelled) setMatches([]);
      });
    return () => {
      cancelled = true;
    };
  }, [active]);

  return (
    <section className="home">
      <header className="top">
        <div className="titles">
          <p className="brand">Coy</p>
          <h1>Home</h1>
        </div>
      </header>

      <div className="home-body">
        <p className="lede">Swipe the card, or use the buttons. A like stays private until it is mutual.</p>
        <SwipeDeck
          active={active}
          layout="embedded"
          onMatch={(profile: PublicProfile) => {
            setMatches((prev) => [
              { ...profile, matchedAt: new Date().toISOString() },
              ...prev.filter((item) => item.id !== profile.id),
            ]);
          }}
          onViewMatches={() => {
            document.getElementById("home-matches")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />

        <section className="panel" aria-labelledby="crushes-heading">
          <div className="panel-head">
            <h2 id="crushes-heading">Your crushes</h2>
            <span>2 of 3 slots</span>
          </div>
          <ul className="crush-list">
            {CRUSHES.map((crush) => (
              <li key={crush.name}>
                <span className="avatar" aria-hidden>
                  {crush.initials}
                </span>
                <div>
                  <p className="crush-name">{crush.name}</p>
                  <p className="meta">{crush.detail}</p>
                </div>
                <span className="quiet">Only you</span>
              </li>
            ))}
          </ul>
          <p className="panel-note">One slot is still free. A name you remove stays locked for 30 days.</p>
        </section>

        <section className="panel" id="home-matches" aria-labelledby="home-matches-heading">
          <div className="panel-head">
            <h2 id="home-matches-heading">Matches</h2>
          </div>
          {matches.length === 0 ? (
            <p className="panel-note solo">No mutual matches yet. A one-sided like stays off this list.</p>
          ) : (
            <ul className="crush-list">
              {matches.map((person) => (
                <li key={person.id}>
                  <img src={person.photo} alt="" />
                  <div>
                    <p className="crush-name">
                      {person.name}, {person.age}
                    </p>
                    <p className="meta">
                      {person.college} · {person.city}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel discover-prompt">
          <h2>Full deck</h2>
          <p>The same people, full screen. A swipe here or there is remembered.</p>
          <button type="button" className="solid" onClick={onOpenDiscover}>
            Open Discover
          </button>
        </section>
      </div>
    </section>
  );
}
