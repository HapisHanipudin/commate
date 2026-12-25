"use client";

import {
  MAX_FILTER_SKILLS,
  MAX_PROMPT,
  ROLE_LABELS,
  type MatchResponse,
  type Profile,
  type Role,
} from "@commate/shared";
import Form from "next/form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import { Chevron, Loading, Problem, button, card } from "@/components/ui";
import { findMatches } from "@/lib/api";
import { CandidateCard } from "./candidate-card";

const STACK = "tech-stack";
const RESULTS = "hasil";

type Answer = { query: string; attempt: number; data?: MatchResponse; error?: string };

export function MatchFinder() {
  const { me } = useSession();
  const query = useSearchParams().toString();
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<Answer>();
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

  const need = readNeed(query);
  const loading = answer?.query !== query || answer.attempt !== attempt;
  const { data, error } = answer ?? {};
  // Only the filters go. The sentence never rules anybody out, and it took effort to write.
  const unfiltered =
    need.role || need.skills.length > 0
      ? `/match${need.prompt ? `?${new URLSearchParams({ prompt: need.prompt })}` : ""}`
      : undefined;

  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Cari teman tim</h1>
      <p className="mt-4 mb-8 text-lg text-muted sm:mb-10">
        Tulis kebutuhanmu, atau biarkan kosong untuk melihat siapa yang paling melengkapi skill kamu.
      </p>
      <Filters
        query={query}
        skills={data?.availableSkills ?? []}
        loading={loading}
        unfiltered={unfiltered}
      />

      {/* The margin leaves the results at least the lower half of the screen after a search. */}
      <section
        id={RESULTS}
        aria-label="Hasil"
        aria-busy={loading}
        className="mt-12 scroll-mt-[50vh]"
      >
        {loading && !data && <Loading>Mencocokkan skill kalian...</Loading>}
        {!loading && error && (
          <Problem title="Pencarian gagal">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setAttempt(attempt + 1)}
              className={`${button.primary} mt-4`}
            >
              Coba lagi
            </button>
          </Problem>
        )}
        {data && (
          <Results data={data} loading={loading} unfiltered={unfiltered} viewer={me.profile} />
        )}
      </section>
    </>
  );
}

function Filters({
  query,
  skills,
  loading,
  unfiltered,
}: {
  query: string;
  skills: string[];
  loading: boolean;
  unfiltered?: string;
}) {
  const need = readNeed(query);
  const [draft, setDraft] = useState({ query, ...need });
  // Back and "Hapus filter" change the URL without touching the fields.
  if (draft.query !== query) setDraft({ query, ...need });

  // The skills to choose from come with the results, so there are none without them.
  const options = [...new Set([...skills, ...need.skills])];
  const picked = draft.skills;
  const field = "w-full rounded-2xl border border-edge bg-paper px-4 hover:border-ink";

  return (
    <Form
      action="/match"
      scroll={false}
      onSubmit={() => {
        // Enter inside the list submits too, and focus then returns to its button.
        document.getElementById(STACK)?.togglePopover(false);
        // On a phone the results start below the screen, or behind the keyboard.
        if (matchMedia("(pointer: coarse)").matches) (document.activeElement as HTMLElement).blur();
        document.getElementById(RESULTS)?.scrollIntoView({
          block: "nearest",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
      }}
      className={`${card} grid gap-6 p-5 sm:p-8`}
    >
      <div>
        <label htmlFor="prompt" className="font-medium">
          Kamu butuh siapa?
        </label>
        <textarea
          id="prompt"
          name="prompt"
          rows={1}
          maxLength={MAX_PROMPT}
          value={draft.prompt ?? ""}
          onChange={(event) => setDraft({ ...draft, prompt: event.target.value })}
          // Enter searches, as in any search field. Shift+Enter still starts a new line.
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }}
          enterKeyHint="search"
          placeholder="Contoh: yang bisa bikin tampilan pakai React buat hackathon"
          className={`${field} mt-2 block min-h-18.5 resize-y py-3 field-sizing-content placeholder:text-muted sm:min-h-12.5`}
        />
      </div>
      <div className="grid gap-6 sm:grid-cols-[14rem_1fr] lg:grid-cols-[14rem_1fr_auto]">
        <div>
          <label htmlFor="role" className="font-medium">
            Peran
          </label>
          <div className="relative mt-2">
            <select
              id="role"
              name="role"
              value={draft.role ?? ""}
              onChange={(event) => setDraft({ ...draft, role: event.target.value as Role })}
              className={`${field} h-11 appearance-none`}
            >
              <option value="">Semua peran</option>
              {Object.entries(ROLE_LABELS).map(([role, label]) => (
                <option key={role} value={role}>
                  {label}
                </option>
              ))}
            </select>
            <Chevron className="pointer-events-none absolute top-4 right-4" />
          </div>
        </div>
        <fieldset>
          <legend className="font-medium">Tech stack</legend>
          <button
            type="button"
            popoverTarget={STACK}
            disabled={options.length === 0}
            className={`${field} mt-2 flex min-h-11 items-center justify-between gap-3 py-2 text-left disabled:opacity-60`}
          >
            {picked.length > 0 ? picked.join(", ") : "Semua tech stack"}
            <Chevron className="shrink-0" />
          </button>
          <div
            id={STACK}
            popover="auto"
            className="dropdown w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-edge bg-panel pt-4 text-ink open:flex"
          >
            <p className="px-4 text-sm text-muted">Pilih paling banyak {MAX_FILTER_SKILLS}.</p>
            {/* Relative, so the hidden checkboxes scroll along with their labels. */}
            <div className="relative mt-2 flex flex-wrap gap-2 overflow-y-auto overscroll-contain px-4 pt-1 pb-4 [scrollbar-width:thin]">
              {options.map((skill) => {
                const checked = picked.includes(skill);
                return (
                  <label
                    key={skill}
                    className="flex min-h-11 items-center rounded-full border border-edge bg-paper px-4 text-sm font-medium transition-colors hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink has-disabled:cursor-not-allowed has-disabled:opacity-50"
                  >
                    <input
                      type="checkbox"
                      name="skill"
                      value={skill}
                      checked={checked}
                      disabled={!checked && picked.length === MAX_FILTER_SKILLS}
                      onChange={() =>
                        setDraft({
                          ...draft,
                          skills: checked
                            ? picked.filter((name) => name !== skill)
                            : [...picked, skill],
                        })
                      }
                      className="sr-only"
                    />
                    {skill}
                  </label>
                );
              })}
            </div>
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 sm:col-span-2 lg:col-span-1 lg:self-end">
          <button className={`${button.primary} min-w-40`}>
            {loading ? "Mencari..." : "Cari teman tim"}
          </button>
          {unfiltered && (
            <Link
              href={unfiltered}
              scroll={false}
              className="py-2.5 font-medium underline underline-offset-4"
            >
              Hapus filter
            </Link>
          )}
        </div>
      </div>
    </Form>
  );
}

function Results({
  data,
  loading,
  unfiltered,
  viewer,
}: {
  data: MatchResponse;
  loading: boolean;
  unfiltered?: string;
  viewer: Profile;
}) {
  const { results, semantic } = data;
  const empty = results.length === 0;
  const title = empty ? "Belum ada yang cocok" : `Top ${results.length} teman\u00a0tim buat kamu`;

  return (
    <div className={loading ? "opacity-50 transition-opacity" : "transition-opacity"}>
      <div role="status">
        <h2 className="text-3xl">{loading ? "Mencari lagi..." : title}</h2>
      </div>
      {empty && (
        <p className="mt-3 max-w-2xl text-muted">
          {unfiltered
            ? "Tidak ada developer yang memenuhi semua filter itu. Kurangi filternya, lalu cari lagi."
            : "Belum ada developer lain di Commate. Ajak temanmu masuk, lalu cari lagi."}
        </p>
      )}
      {empty && unfiltered && (
        <Link href={unfiltered} scroll={false} className={`${button.secondary} mt-6`}>
          Hapus filter
        </Link>
      )}
      {!semantic && !empty && (
        <p className="mt-3 max-w-2xl text-muted">
          Commate sedang tidak bisa memahami kalimatmu, jadi urutan ini hanya memakai nama skill dan
          peran yang kamu tulis.
        </p>
      )}
      <ol className="mt-8 grid gap-6 lg:grid-cols-2">
        {results.map((candidate, index) => {
          // A lone runner-up would leave half of its row empty.
          const wide = index === 0 || results.length === 2;
          return (
            <li key={candidate.username} className={wide ? "lg:col-span-2" : undefined}>
              <CandidateCard candidate={candidate} rank={index + 1} wide={wide} viewer={viewer} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The filters live in the URL, so back, reload, and sharing all keep the search. */
const readNeed = (query: string) => {
  const params = new URLSearchParams(query);
  const role = params.get("role") ?? "";
  return {
    prompt: params.get("prompt")?.trim().slice(0, MAX_PROMPT) || undefined,
    role: Object.hasOwn(ROLE_LABELS, role) ? (role as Role) : undefined,
    skills: params.getAll("skill").slice(0, MAX_FILTER_SKILLS),
  };
};
