"use client";

import { ROLE_LABELS, type Candidate, type Profile } from "@commate/shared";
import { useState } from "react";
import { firstName } from "@/lib/text";
import { SkillMirror } from "./skill-mirror";

export function SampleMatch({
  viewer,
  matches,
}: {
  viewer: { name: string; username: string; profile: Profile };
  matches: Candidate[];
}) {
  const [picked, setPicked] = useState(0);
  const you = firstName(viewer);
  const { role } = viewer.profile;

  return (
    <div>
      <p className="caps">
        Top 3 untuk {you}
        {role && `, ${ROLE_LABELS[role].toLowerCase()} developer`}
      </p>
      <div role="group" aria-label="Pilih kandidat" className="mt-4 grid grid-cols-3 gap-2">
        {matches.map((match, index) => (
          <button
            key={match.username}
            type="button"
            aria-pressed={index === picked}
            onClick={() => setPicked(index)}
            className="rounded-2xl border border-edge px-3.5 py-2.5 text-left transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
          >
            <span className="block text-sm">{firstName(match)}</span>
            <span className="block font-serif text-3xl leading-tight font-light tabular-nums">
              {match.score}
            </span>
          </button>
        ))}
      </div>

      {/* All three share one grid cell, so switching never changes the page height. */}
      <div className="mt-6 grid">
        {matches.map((mate, index) => (
          <div
            key={mate.username}
            className={`col-start-1 row-start-1 ${index === picked ? "" : "invisible"}`}
          >
            <ul className="mb-7 grid gap-1 text-[0.9375rem]">
              {mate.reasons.map((reason) => (
                // The API talks to the viewer, but this viewer is a sample.
                <li key={reason}>{reason.replace("kamu", you)}</li>
              ))}
            </ul>
            <SkillMirror
              you={{ name: you, skills: viewer.profile.skills }}
              mate={{ name: firstName(mate), skills: mate.profile.skills }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
