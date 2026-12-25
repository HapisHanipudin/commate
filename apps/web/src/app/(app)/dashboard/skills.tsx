import type { Skill } from "@commate/shared";
import { evidenceFor } from "@/lib/text";

export function Skills({ skills }: { skills: Skill[] }) {
  return (
    <section aria-labelledby="skill">
      <h2 id="skill" className="text-3xl">
        Skill dan buktinya
      </h2>
      <p className="mt-2 text-muted">
        Skor 0 sampai 100 menunjukkan banyaknya bukti, bukan tingkat keahlian.
      </p>
      {skills.length === 0 ? (
        <p className="mt-4 max-w-xl text-muted">
          Belum ada commit di repo publik selama 12 bulan terakhir, jadi belum ada skill yang bisa
          dibuktikan. Push ke repo publik atau hubungkan WakaTime, lalu perbarui profil.
        </p>
      ) : (
        <ol className="mt-8 grid gap-6">
          {skills.map((skill) => (
            <li key={skill.name} className="grid gap-x-6 gap-y-1 sm:grid-cols-[9rem_1fr]">
              <h3 className="font-medium">{skill.name}</h3>
              <div>
                <div className="flex min-h-6 items-center gap-2">
                  <div
                    aria-hidden
                    className="h-3 rounded-r bg-ink"
                    style={{ width: `calc((100% - 2.25rem) * ${skill.score / 100})` }}
                  />
                  <span className="text-sm font-medium tabular-nums">{skill.score}</span>
                </div>
                <p className="mt-1 text-sm text-muted">{evidenceFor(skill)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
