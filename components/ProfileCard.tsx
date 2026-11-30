"use client";

import { useEffect, useRef, useState } from "react";
import type { Direction, PublicProfile } from "@/lib/types";

function gradient(name: string) {
  const hue = [...name].reduce((total, char) => total + char.charCodeAt(0), 0) % 360;
  return `linear-gradient(160deg, hsl(${hue} 42% 46%), hsl(${(hue + 36) % 360} 38% 28%))`;
}

export function CardFace({ profile }: { profile: PublicProfile }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [profile.id]);

  const initials = profile.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  return (
    <>
      <div className="photo">
        {failed ? (
          <div className="fallback" style={{ background: gradient(profile.name) }} aria-hidden>
            {initials}
          </div>
        ) : (
          <img src={profile.photo} alt="" draggable={false} onError={() => setFailed(true)} />
        )}
      </div>
      <div className="info">
        <p className="name">
          {profile.name}, {profile.age}
        </p>
        <p className="meta">
          {profile.college} · {profile.city}
        </p>
        <p className="bio">{profile.bio}</p>
        <ul className="interests">
          {profile.interests.map((interest) => (
            <li key={interest}>{interest}</li>
          ))}
        </ul>
      </div>
    </>
  );
}

const EXIT_X = 560;

export function ProfileCard({
  profile,
  exit,
  onSwipe,
  onGesture,
}: {
  profile: PublicProfile;
  exit: Direction | null;
  onSwipe: (direction: Direction) => void;
  onGesture: (gesture: { progress: number; dragging: boolean }) => void;
}) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [seenExit, setSeenExit] = useState(exit);
  const drag = useRef({ active: false, startX: 0, x: 0, vx: 0, lastX: 0, lastT: 0 });

  if (seenExit !== exit) {
    setSeenExit(exit);
    if (seenExit && !exit) setDx(0);
  }

  useEffect(() => {
    setDx(0);
    setDragging(false);
    drag.current.active = false;
    onGesture({ progress: 0, dragging: false });
    // Reset the gesture when a new person is shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id]);

  function emit(x: number, isDragging: boolean) {
    onGesture({ progress: Math.min(1, Math.abs(x) / 110), dragging: isDragging });
  }

  function onPointerDown(event: React.PointerEvent<HTMLElement>) {
    if (exit) return;
    drag.current = {
      active: true,
      startX: event.clientX,
      x: 0,
      vx: 0,
      lastX: 0,
      lastT: event.timeStamp,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: React.PointerEvent<HTMLElement>) {
    if (!drag.current.active || exit) return;
    const x = event.clientX - drag.current.startX;
    const dt = event.timeStamp - drag.current.lastT;
    if (dt > 0) drag.current.vx = (x - drag.current.lastX) / dt;
    drag.current.lastX = x;
    drag.current.lastT = event.timeStamp;
    drag.current.x = x;
    setDx(x);
    emit(x, true);
  }

  function onPointerUp() {
    if (!drag.current.active || exit) return;
    drag.current.active = false;
    setDragging(false);
    const x = drag.current.x;
    const flung = Math.abs(drag.current.vx) > 0.65 && Math.abs(x) > 48;
    if (x > 100 || (flung && x > 0)) {
      onSwipe("like");
      return;
    }
    if (x < -100 || (flung && x < 0)) {
      onSwipe("pass");
      return;
    }
    setDx(0);
    emit(0, false);
  }

  const shownX = exit === "like" ? EXIT_X : exit === "pass" ? -EXIT_X : dx;
  const rotate = exit === "like" ? 16 : exit === "pass" ? -16 : Math.max(-16, Math.min(16, dx / 18));
  const likeOpacity = exit === "like" ? 1 : Math.min(1, Math.max(0, dx / 90));
  const passOpacity = exit === "pass" ? 1 : Math.min(1, Math.max(0, -dx / 90));

  return (
    <article
      className="card top"
      data-testid="profile-card"
      aria-label={`${profile.name}, ${profile.age}. ${profile.college}, ${profile.city}`}
      style={{
        transform: `translateX(${shownX}px) rotate(${rotate}deg)`,
        transition: dragging && !exit ? "none" : "transform 0.34s cubic-bezier(.2,.75,.2,1)",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDragStart={(event) => event.preventDefault()}
    >
      <CardFace profile={profile} />
      <span className="stamp like" style={{ opacity: likeOpacity }} aria-hidden>
        Like
      </span>
      <span className="stamp pass" style={{ opacity: passOpacity }} aria-hidden>
        Nope
      </span>
    </article>
  );
}
