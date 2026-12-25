"use client";

import type { MatchResponse } from "@commate/shared";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "@/components/session";
import { Loading, Problem, button } from "@/components/ui";
import { findMatches } from "@/lib/api";
import { Filters } from "./filters";
import { readNeed } from "./need";
import { Results } from "./results";

type Answer = { query: string; attempt: number; data?: MatchResponse; error?: string };

export function MatchFinder() {
  const { me } = useSession();
  const query = useSearchParams().toString();
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<Answer>();
  const results = useRef<HTMLElement>(null);
  const ready = me.profile !== null;

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const finish = (result: Pick<Answer, "data" | "error">) =>
      active && setAnswer({ query, attempt, ...result });
    findMatches(readNeed(query)).then(
      (data) => finish({ data }),
      (cause: Error) => finish({ error: cause.message }),
    );
    return () => {
      active = false;
    };
  }, [ready, query, attempt]);

  if (!me.profile) {
    return (
      <div className="max-w-xl">
        <h1 className="text-4xl sm:text-5xl">Profilmu belum dibuat</h1>
        <p className="mt-4 text-lg text-muted">
          Commate membandingkan skill kamu dengan skill orang lain, jadi profilmu harus ada dulu.
        </p>
        <Link href="/dashboard" className={`${button.primary} mt-8`}>
          Buat profil
        </Link>
      </div>
    );
  }

  const loading = answer?.query !== query || answer.attempt !== attempt;
  const { data, error } = answer ?? {};

  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Cari teman tim</h1>
      <p className="mt-4 mb-8 text-lg text-muted sm:mb-10">
        Tulis kebutuhanmu, atau biarkan kosong untuk melihat siapa yang paling melengkapi skill
        kamu.
      </p>
      <Filters
        query={query}
        skills={data?.availableSkills ?? []}
        loading={loading}
        onSearch={() =>
          results.current?.scrollIntoView({
            block: "nearest",
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
          })
        }
      />

      {/* The margin leaves the results at least the lower half of the screen after a search. */}
      <section
        ref={results}
        tabIndex={-1}
        aria-label="Hasil"
        aria-busy={loading}
        className="mt-12 scroll-mt-[50vh] rounded-3xl outline-offset-8"
      >
        {loading && !data && (
          <div className="min-h-svh">
            <Loading>Mencocokkan skill kamu dengan developer lain...</Loading>
          </div>
        )}
        {!loading && error && (
          <Problem title="Pencarian gagal" onRetry={() => setAttempt(attempt + 1)}>
            {error}
          </Problem>
        )}
        {data && (
          <Results data={data} loading={loading} need={readNeed(query)} viewer={me.profile} />
        )}
      </section>
    </>
  );
}
