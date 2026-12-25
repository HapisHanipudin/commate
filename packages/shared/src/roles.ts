/** Separate from the schemas, so a browser can show a role without loading zod. */
export const ROLE_LABELS = {
  frontend: "Frontend",
  backend: "Backend",
  fullstack: "Fullstack",
  mobile: "Mobile",
  data: "Data & ML",
  devops: "DevOps",
} as const;

export type Role = keyof typeof ROLE_LABELS;
