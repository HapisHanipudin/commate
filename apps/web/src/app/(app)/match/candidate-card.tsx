import { ROLE_LABELS, type Candidate, type Profile } from "@commate/shared";
import { MatchReasons } from "@/components/match-reasons";
import { SkillMirror } from "@/components/skill-mirror";
import { Avatar, Chevron, GithubMark, button, card } from "@/components/ui";
import { evidenceFor, firstName } from "@/lib/text";

export function CandidateCard({
  candidate,
  rank,
  wide,
  viewer,
}: {
  candidate: Candidate;
  rank: number;
  wide: boolean;
  viewer: Profile;
}) {
  const { username, githubUrl, avatarUrl, profile, score } = candidate;
  const name = candidate.name ?? username;
  const shortName = firstName(candidate);

  return (
    <article
      className={`${card} grid h-full grid-rows-[auto_1fr_auto] gap-8 p-5 wrap-anywhere sm:p-8 ${wide ? "lg:grid-cols-2 lg:grid-rows-[1fr_auto] lg:gap-x-14" : ""}`}
    >
      <div>
        <div className="flex items-start gap-4">
          {/* Decorative, so the narrowest phones give its room to the name. */}
          <div className="max-[22.5rem]:hidden">
            <Avatar name={name} src={avatarUrl} />
          </div>
          <div className="flex-1">
            <h3 className="font-serif text-2xl leading-tight font-light tracking-tight">
              {rank}. {name}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {profile.role && `${ROLE_LABELS[profile.role]}, `}@{username}
            </p>
          </div>
          <p className="text-right">
            <span className="block font-serif text-6xl leading-none font-light text-mate tabular-nums">
              {score}
            </span>
            <span className="caps">kecocokan</span>
          </p>
        </div>

        <div className="mt-4">
          <MatchReasons candidate={candidate} />
        </div>
      </div>

      <div className={`flex flex-col ${wide ? "lg:row-span-2" : ""}`}>
        <SkillMirror
          you={{ name: "Kamu", skills: viewer.skills }}
          mate={{ name: shortName, skills: profile.skills }}
        />
        <details className="group mt-auto -mb-3 pt-5 text-sm open:mb-0">
          <summary className="inline-flex min-h-11 items-center gap-2 font-medium underline underline-offset-4">
            Lihat bukti skill {shortName}
            <Chevron className="shrink-0 group-open:rotate-180 motion-safe:transition-transform" />
          </summary>
          <ul className="mt-1 grid gap-2">
            {profile.skills.map((skill) => (
              <li key={skill.name}>
                <span className="font-medium">{skill.name}</span>{" "}
                <span className="text-muted">{evidenceFor(skill)}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>

      {githubUrl ? (
        <a href={githubUrl} className={`${button.secondary} justify-self-start`}>
          <GithubMark />
          Buka GitHub {shortName}
        </a>
      ) : (
        <p className="text-sm text-muted">Profil demo, tanpa akun GitHub.</p>
      )}
    </article>
  );
}
