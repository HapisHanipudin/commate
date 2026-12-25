"use client";

import { ROLE_LABELS, type MatchResponse, type Profile, type Role } from "@commate/shared";
import Form from "next/form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import { Loading, Problem, button, card } from "@/components/ui";
import { findMatches } from "@/lib/api";
import { CandidateCard } from "./candidate-card";

const MAX_PROMPT = 300;
const MAX_SKILLS = 5;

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

  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Cari teman tim</h1>
      <p className="mt-4 mb-10 max-w-2xl text-lg text-muted">
        Tulis kebutuhanmu, atau biarkan kosong untuk melihat siapa yang paling melengkapi skill kamu.
      </p>
      <Filters query={query} skills={data?.availableSkills ?? []} />

      <section aria-label="Hasil" aria-busy={loading} className="mt-14">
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
          <Results
            data={data}
            loading={loading}
            filtered={need.role !== undefined || need.skills.length > 0}
            viewer={me.profile}
          />
        )}
      </section>
    </>
  );
}

function Filters({ query, skills }: { query: string; skills: string[] }) {
  const need = readNeed(query);
  const [draft, setDraft] = useState({ query, ...need });
  // Back and "Hapus filter" change the URL without touching the fields.
  if (draft.query !== query) setDraft({ query, ...need });

  const picked = draft.skills;
  const field = "w-full rounded-2xl border border-edge bg-paper px-4 hover:border-ink";

  return (
    <Form action="/match" scroll={false} className={`${card} grid gap-6 p-5 sm:p-8`}>
      <div>
        <label htmlFor="prompt" className="font-medium">
          Kamu butuh siapa?
        </label>
        <textarea
          id="prompt"
          name="prompt"
          rows={2}
          maxLength={MAX_PROMPT}
          value={draft.prompt ?? ""}
          onChange={(event) => setDraft({ ...draft, prompt: event.target.value })}
          placeholder="Contoh: yang bisa bikin tampilan pakai React buat hackathon"
          className={`${field} mt-2 block min-h-18.5 resize-y py-3 field-sizing-content placeholder:text-muted`}
        />
      </div>
      <div className="grid gap-6 sm:grid-cols-[14rem_1fr]">
        <div>
          <label htmlFor="role" className="font-medium">
            Peran
          </label>
          <select
            id="role"
            name="role"
            value={draft.role ?? ""}
            onChange={(event) => setDraft({ ...draft, role: event.target.value as Role })}
            className={`${field} mt-2 h-11 pl-3`}
          >
            <option value="">Semua peran</option>
            {Object.entries(ROLE_LABELS).map(([role, label]) => (
              <option key={role} value={role}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <fieldset>
          <legend className="font-medium">Tech stack</legend>
          <details key={query} className="group mt-2">
            <summary
              className={`${field} flex min-h-11 list-none items-center justify-between gap-3 py-2 [&::-webkit-details-marker]:hidden`}
            >
              {picked.length > 0 ? picked.join(", ") : "Semua tech stack"}
              <svg
                viewBox="0 0 12 12"
                className="size-3 shrink-0 group-open:rotate-180"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden
              >
                <path d="m2 4 4 4 4-4" />
              </svg>
            </summary>
            <p className="mt-3 text-sm text-muted">Pilih paling banyak {MAX_SKILLS}.</p>
            <div className="-mx-1 mt-1 flex max-h-72 flex-wrap gap-2 overflow-y-auto p-1">
              {[...new Set([...skills, ...need.skills])].map((skill) => {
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
                      disabled={!checked && picked.length === MAX_SKILLS}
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
          </details>
        </fieldset>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <button className={button.primary}>Cari teman tim</button>
        {(need.prompt || need.role || need.skills.length > 0) && (
          <Link href="/match" scroll={false} className="py-2.5 font-medium underline underline-offset-4">
            Hapus filter
          </Link>
        )}
      </div>
    </Form>
  );
}

function Results({
  data,
  loading,
  filtered,
  viewer,
}: {
  data: MatchResponse;
  loading: boolean;
  filtered: boolean;
  viewer: Profile;
}) {
  const { results, semantic } = data;
  const empty = results.length === 0;
  const title = empty ? "Belum ada yang cocok" : `Top ${results.length} teman tim buat kamu`;

  return (
    <div className={loading ? "opacity-50 transition-opacity" : "transition-opacity"}>
      <div role="status">
        <h2 className="text-3xl">{loading ? "Mencari lagi..." : title}</h2>
      </div>
      {empty && (
        <p className="mt-3 max-w-2xl text-muted">
          {filtered
            ? "Tidak ada developer yang memenuhi semua filter itu. Kurangi filternya, lalu cari lagi."
            : "Belum ada developer lain di Commate. Ajak temanmu masuk, lalu cari lagi."}
        </p>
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
    skills: params.getAll("skill").slice(0, MAX_SKILLS),
  };
};
