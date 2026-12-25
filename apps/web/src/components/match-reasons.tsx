import type { Candidate } from "@commate/shared";

const list = new Intl.ListFormat("id");

/** Each part of the score beside the evidence that earned it. The line under a part is its bar. */
export function MatchReasons({ candidate }: { candidate: Candidate }) {
  const { breakdown, newSkills, sharedSkills, profile } = candidate;
  const parts = [
    { label: "Sesuai kebutuhan", value: breakdown.need, reason: <Answers {...candidate} /> },
    {
      label: "Melengkapi",
      value: breakdown.complement,
      reason: <TopThree skills={newSkills} none="Belum ada skill baru" />,
    },
    {
      label: "Sama-sama bisa",
      value: breakdown.overlap,
      // Skills with thin evidence still count a little, so this can stand beside a low score.
      reason: <TopThree skills={sharedSkills} none="Belum ada yang buktinya cukup" />,
    },
    {
      label: "Aktif",
      value: breakdown.activity,
      reason: `${profile.activeDays} dari 90 hari terakhir di GitHub`,
    },
  ];

  return (
    <dl>
      {parts.map(
        ({ label, value, reason }) =>
          value !== null && (
            <div
              key={label}
              style={{ "--value": `${value}%` } as React.CSSProperties}
              className="relative grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-b border-line py-2.5 after:absolute after:-bottom-px after:left-0 after:h-0.5 after:w-(--value) after:bg-muted sm:grid-cols-[7.5rem_1fr_auto]"
            >
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="max-sm:order-last max-sm:col-span-2">{reason}</dd>
              <dd className="font-medium tabular-nums">{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

const TopThree = ({ skills, none }: { skills: string[]; none: string }) =>
  skills.length > 0 ? list.format(skills.slice(0, 3)) : <span className="text-muted">{none}</span>;

/** What the candidate has, and lacks, of the things the viewer asked for. */
function Answers({ reasons, newSkills, sharedSkills, missingSkills }: Candidate) {
  // Reasons about the request come first. The rest repeat what the other parts already show.
  const others = 1 + Number(newSkills.length > 0) + Number(sharedSkills.length > 0);
  const found = reasons.slice(0, -others);
  if (found.length + missingSkills.length === 0) {
    return <span className="text-muted">Dihitung dari isi kalimatmu</span>;
  }
  return (
    <>
      {found.map((reason) => (
        <span key={reason} className="block">
          {reason}
        </span>
      ))}
      {missingSkills.length > 0 && (
        <span className="block text-muted">Belum ada bukti untuk {list.format(missingSkills)}</span>
      )}
    </>
  );
}
