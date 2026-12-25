import { ROLE_LABELS, type Candidate } from "@commate/shared";
import { list } from "@/lib/text";

/** Each part of the score beside the evidence that earned it. The line under a part is its bar. */
export function MatchReasons({ candidate }: { candidate: Candidate }) {
  const { breakdown, newSkills, sharedSkills, profile } = candidate;
  const parts = [
    { label: "Sesuai kebutuhan", value: breakdown.need, reason: <Answers {...candidate} /> },
    {
      label: "Melengkapi",
      value: breakdown.complement,
      reason: <Names of={newSkills} none="Belum ada skill baru" />,
    },
    {
      label: "Sama-sama bisa",
      value: breakdown.overlap,
      // Skills with thin evidence still count a little, so this can stand beside a low score.
      reason: <Names of={sharedSkills} none="Belum ada yang buktinya cukup" />,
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

const Names = ({ of, none }: { of: string[]; none: string }) =>
  of.length > 0 ? list.format(of) : <span className="text-muted">{none}</span>;

/** What the candidate has, and lacks, of the things the viewer asked for. */
function Answers({ foundSkills, missingSkills, matchesRole, profile }: Candidate) {
  if (!matchesRole && foundSkills.length + missingSkills.length === 0) {
    return <span className="text-muted">Dihitung dari isi kalimatmu</span>;
  }
  return (
    <>
      {foundSkills.length > 0 && (
        <span className="block">Punya {list.format(foundSkills)} yang kamu cari</span>
      )}
      {matchesRole && profile.role && (
        <span className="block">Perannya {ROLE_LABELS[profile.role]}, sesuai kebutuhanmu</span>
      )}
      {missingSkills.length > 0 && (
        <span className="block text-muted">Belum ada bukti untuk {list.format(missingSkills)}</span>
      )}
    </>
  );
}
