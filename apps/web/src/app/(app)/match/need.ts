import { MAX_FILTER_SKILLS, MAX_PROMPT, ROLE_LABELS, type Role } from "@commate/shared";

/** The filters live in the URL, so back, reload, and sharing all keep the search. */
export const readNeed = (query: string) => {
  const params = new URLSearchParams(query);
  const role = params.get("role") ?? "";
  return {
    prompt: params.get("prompt")?.trim().slice(0, MAX_PROMPT) || undefined,
    role: Object.hasOwn(ROLE_LABELS, role) ? (role as Role) : undefined,
    skills: params.getAll("skill").slice(0, MAX_FILTER_SKILLS),
  };
};

export type Need = ReturnType<typeof readNeed>;

/** The sentence never rules anybody out, so it does not count as a filter. */
export const isFiltered = ({ role, skills }: Need) => role !== undefined || skills.length > 0;
