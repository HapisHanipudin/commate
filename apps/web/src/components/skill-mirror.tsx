import { compareSkills, type Skill } from "@commate/shared";

type Person = { name: string; skills: Skill[] };

/** Your skills to the left, theirs to the right. */
export function SkillMirror({ you, mate }: { you: Person; mate: Person }) {
  return (
    <table className="w-full table-fixed">
      <caption className="sr-only">
        Skor skill {you.name} dan {mate.name}, dari 0 sampai 100
      </caption>
      <colgroup>
        <col />
        <col className="w-24 sm:w-30" />
        <col />
      </colgroup>
      <thead>
        <tr className="text-[0.8125rem]">
          <th scope="col" className="truncate pb-2 text-right font-medium">
            {you.name}
          </th>
          <td />
          <th scope="col" className="truncate pb-2 text-left font-medium">
            {mate.name}
          </th>
        </tr>
      </thead>
      <tbody>
        {compareSkills(you.skills, mate.skills).map((row) => (
          <tr key={row.name}>
            <td className="py-1.5">
              <Bar score={row.you} side="you" />
            </td>
            <th scope="row" className="px-1 py-1.5 text-center text-[0.8125rem] leading-tight font-normal">
              {row.name}
            </th>
            <td className="py-1.5">
              <Bar score={row.mate} side="mate" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Bar({ score, side }: { score: number; side: "you" | "mate" }) {
  const you = side === "you";
  return (
    <div className={`flex items-center gap-2 ${you ? "flex-row-reverse" : ""}`}>
      <div
        aria-hidden
        className={`h-3 ${you ? "rounded-l bg-ink" : "rounded-r bg-mate"}`}
        // The number next to the bar always keeps its space.
        style={{ width: `calc((100% - 2rem) * ${score / 100})` }}
      />
      <span className={`text-sm tabular-nums ${score ? "font-medium" : "text-muted"}`}>
        {score}
      </span>
    </div>
  );
}
