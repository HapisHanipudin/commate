"use client";

import { MAX_FILTER_SKILLS, MAX_PROMPT, ROLE_LABELS, type Role } from "@commate/shared";
import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { Chevron, button, card, keepsFocus } from "@/components/ui";
import { isFiltered, readNeed, type Need } from "./need";

const STACK = "tech-stack";
const field = "w-full rounded-2xl border border-edge bg-paper px-4 hover:border-ink";

export function Filters({
  query,
  skills,
  loading,
  onSearch,
}: {
  query: string;
  /** The skills to choose from. They come with the results, so there are none without them. */
  skills: string[];
  loading: boolean;
  onSearch: () => void;
}) {
  const need = readNeed(query);
  const [draft, setDraft] = useState({ query, ...need });
  // Back and "Hapus filter" change the URL without touching the fields.
  if (draft.query !== query) setDraft({ query, ...need });

  return (
    <Form
      role="search"
      tabIndex={-1}
      action="/match"
      scroll={false}
      onSubmit={() => {
        // Enter inside the list submits too, and focus then returns to its button.
        document.getElementById(STACK)?.togglePopover(false);
        // On a phone the results start below the screen, or behind the keyboard.
        if (matchMedia("(pointer: coarse)").matches) (document.activeElement as HTMLElement).blur();
        onSearch();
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
          placeholder="Contoh: yang bisa bikin tampilan pakai React untuk hackathon"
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
        <StackPicker
          options={[...new Set([...skills, ...need.skills])]}
          picked={draft.skills}
          onPick={(picked) => setDraft({ ...draft, skills: picked })}
        />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 sm:col-span-2 lg:col-span-1 lg:self-end">
          <button className={`${button.primary} min-w-40`}>
            {loading ? "Mencari..." : "Cari teman tim"}
          </button>
          <ClearFilters need={need} className="py-2.5 font-medium underline underline-offset-4" />
        </div>
      </div>
    </Form>
  );
}

/** Drops the filters and keeps the sentence, which took effort to write. */
export function ClearFilters({ need, className }: { need: Need; className: string }) {
  return (
    isFiltered(need) && (
      <Link
        ref={keepsFocus}
        href={`/match${need.prompt ? `?${new URLSearchParams({ prompt: need.prompt })}` : ""}`}
        scroll={false}
        className={className}
      >
        Hapus filter
      </Link>
    )
  );
}

function StackPicker({
  options,
  picked,
  onPick,
}: {
  options: string[];
  picked: string[];
  onPick: (picked: string[]) => void;
}) {
  return (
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
                className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-edge bg-paper px-4 text-sm font-medium transition-colors hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink has-disabled:cursor-not-allowed has-disabled:opacity-50"
              >
                <input
                  type="checkbox"
                  name="skill"
                  value={skill}
                  checked={checked}
                  disabled={!checked && picked.length === MAX_FILTER_SKILLS}
                  onChange={() =>
                    onPick(checked ? picked.filter((name) => name !== skill) : [...picked, skill])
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
  );
}
