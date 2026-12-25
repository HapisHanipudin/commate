import type { MatchResponse, Profile } from "@commate/shared";
import { button } from "@/components/ui";
import { CandidateCard } from "./candidate-card";
import { ClearFilters } from "./filters";
import { isFiltered, type Need } from "./need";

export function Results({
  data: { results, semantic },
  loading,
  need,
  viewer,
}: {
  data: MatchResponse;
  loading: boolean;
  need: Need;
  viewer: Profile;
}) {
  const empty = results.length === 0;
  const title = empty ? "Belum ada yang cocok" : `Top ${results.length} teman\u00a0tim untuk kamu`;

  return (
    <div className={loading ? "opacity-50 transition-opacity" : "transition-opacity"}>
      <div role="status">
        <h2 className="text-3xl">{loading ? "Mencari lagi..." : title}</h2>
      </div>
      {empty && (
        <>
          <p className="mt-3 max-w-2xl text-muted">
            {isFiltered(need)
              ? "Tidak ada developer yang memenuhi semua filter itu. Kurangi filternya, lalu cari lagi."
              : "Belum ada developer lain di Commate. Ajak temanmu masuk, lalu cari lagi."}
          </p>
          <ClearFilters need={need} className={`${button.secondary} mt-6`} />
        </>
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
