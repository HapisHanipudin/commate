import { ROLE_LABELS, type Candidate, type Profile } from "@commate/shared";
import { SkillMirror } from "@/components/skill-mirror";
import { Avatar, GithubMark, button } from "@/components/ui";
import { evidenceFor, firstName } from "@/lib/text";

const PARTS = [
  { key: "need", label: "Sesuai kebutuhan" },
  { key: "complement", label: "Melengkapi" },
  { key: "overlap", label: "Sama-sama bisa" },
  { key: "activity", label: "Aktif" },
] as const;

export function CandidateCard({
  candidate,
  rank,
  viewer,
}: {
  candidate: Candidate;
  rank: number;
  viewer: Profile;
}) {
  const { username, githubUrl, avatarUrl, profile, score, breakdown, reasons, missingSkills } =
    candidate;
  const name = candidate.name ?? username;
  const shortName = firstName(candidate);
  const best = rank === 1;

  return (
    <article
      className={`grid h-full content-start gap-8 rounded-xl border border-line p-5 wrap-anywhere sm:p-7 ${best ? "lg:grid-cols-2 lg:gap-12" : ""}`}
    >
      <div>
        <div className="flex items-start gap-4">
          {/* Decorative, so the narrowest phones give its room to the name. */}
          <div className="max-[22.5rem]:hidden">
            <Avatar name={name} src={avatarUrl} />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold">
              {rank}. {name}
            </h3>
            <p className="text-sm text-muted">
              {profile.role && `${ROLE_LABELS[profile.role]}, `}@{username}
            </p>
          </div>
          <p className="text-right">
            <span className="block text-5xl leading-none font-extrabold text-mate tabular-nums">
              {score}
            </span>
            <span className="text-sm text-muted">kecocokan</span>
          </p>
        </div>

        <ul className="mt-5 grid gap-1">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
          {missingSkills.length > 0 && (
            <li className="text-muted">Belum ada bukti untuk {missingSkills.join(", ")}</li>
          )}
        </ul>

        <dl className="mt-5 grid gap-1.5 text-sm">
          {PARTS.map(({ key, label }) => {
            const value = breakdown[key];
            if (value === null) return null;
            return (
              <div key={key} className="grid grid-cols-[8.5rem_1fr] items-center gap-3">
                <dt className="text-muted">{label}</dt>
                <dd className="flex items-center gap-3">
                  <span aria-hidden className="h-1.5 flex-1 rounded-full bg-line">
                    <span
                      className="block h-full rounded-full bg-muted"
                      style={{ width: `${value}%` }}
                    />
                  </span>
                  <span className="w-7 text-right font-semibold tabular-nums">{value}</span>
                </dd>
              </div>
            );
          })}
        </dl>

        {githubUrl ? (
          <a href={githubUrl} className={`${button.secondary} mt-6`}>
            <GithubMark />
            Buka GitHub {shortName}
          </a>
        ) : (
          <p className="mt-6 text-sm text-muted">
            Ini profil demo, jadi tidak ada akun GitHub yang bisa dibuka.
          </p>
        )}
      </div>

      <div>
        <SkillMirror
          you={{ name: "Kamu", skills: viewer.skills }}
          mate={{ name: shortName, skills: profile.skills }}
        />
        <details className="mt-5 text-sm">
          <summary className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Lihat bukti skill {shortName}
          </summary>
          <ul className="mt-1 grid gap-2">
            {profile.skills.map((skill) => (
              <li key={skill.name}>
                <span className="font-semibold">{skill.name}</span>{" "}
                <span className="text-muted">{evidenceFor(skill)}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </article>
  );
}
