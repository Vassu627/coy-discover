"use client";

import { useState } from "react";
import { DiscoverScreen } from "@/components/DiscoverScreen";
import { HomeScreen } from "@/components/HomeScreen";

type Tab = "home" | "discover";

export function AppShell() {
  const [tab, setTab] = useState<Tab>("discover");

  return (
    <div className="shell-wrap">
      <div className="app">
        <div className="stage" hidden={tab !== "home"}>
          <HomeScreen active={tab === "home"} onOpenDiscover={() => setTab("discover")} />
        </div>
        <div className="stage" hidden={tab !== "discover"}>
          <DiscoverScreen active={tab === "discover"} />
        </div>
        <nav className="tabs" aria-label="Primary">
          <button type="button" aria-current={tab === "home" ? "page" : undefined} onClick={() => setTab("home")}>
            <HomeIcon />
            Home
          </button>
          <button
            type="button"
            aria-current={tab === "discover" ? "page" : undefined}
            onClick={() => setTab("discover")}
          >
            <CompassIcon />
            Discover
          </button>
        </nav>
      </div>
    </div>
  );
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden width="22" height="22">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5z"
      />
    </svg>
  );
}

function CompassIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden width="22" height="22">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path fill="currentColor" d="M14.8 9.2 10.6 10.6 9.2 14.8l4.2-1.4 1.4-4.2z" />
    </svg>
  );
}
