import { WEIGHTS } from "@commate/shared";
import { DemoButton } from "@/components/demo-button";
import { SampleMatch } from "@/components/sample-match";
import { GithubMark, button, container } from "@/components/ui";
import { GITHUB_SIGN_IN } from "@/lib/api";
import { DEMO_COUNT, sampleMatches, sampleViewer } from "@/lib/sample";
import { firstName } from "@/lib/text";

const best = sampleMatches[0]!;
const you = firstName(sampleViewer);
const mate = firstName(best);
const pointsFor = (part: keyof typeof WEIGHTS) => Math.round(best.breakdown[part] * WEIGHTS[part]);

// The tones step toward the text color, so each one stands out in both themes.
const PARTS = [
  {
    key: "complement",
    name: "Melengkapi",
    detail: `Skill ${mate} yang belum ${you} punya, atau yang buktinya jauh lebih kuat.`,
    tone: "bg-mate",
  },
  {
    key: "overlap",
    name: "Sama-sama bisa",
    detail: "Skill yang dipakai keduanya, supaya berbagi tugas dan review kode lebih gampang.",
    tone: "bg-[color-mix(in_oklab,var(--mate),var(--ink)_40%)]",
  },
  {
    key: "activity",
    name: "Aktif",
    detail: "Hari dengan kontribusi dalam 90 hari terakhir, ditambah jam dari WakaTime.",
    tone: "bg-[color-mix(in_oklab,var(--mate),var(--ink)_75%)]",
  },
] as const;

const READ = [
  "Nama, username, foto, dan bio di profil publik GitHub",
  "Jumlah commit kamu di tiap repo publik selama 12 bulan terakhir",
  "Bahasa, topik, deskripsi, dan daftar dependensi repo itu",
  "Hari aktif selama 90 hari terakhir",
  "Jam per bahasa dari WakaTime, kalau kamu menghubungkannya",
];

const NOT_READ = [
  "Repo privat",
  "Isi commit dan kode kamu",
  "Nama proyek dan file di WakaTime",
];

export default function LandingPage() {
  return (
    <>
      {/* The halves meet in the middle of the page, like the two sides of the chart. */}
      <section className="grid lg:grid-cols-2">
        <div className="mx-auto w-full max-w-xl px-5 py-14 sm:px-8 sm:py-20 lg:mr-0 lg:self-center lg:py-24 lg:pr-12">
          <h1 className="text-[clamp(2.25rem,11vw,3.75rem)] leading-[1.06] text-wrap lg:text-[clamp(2.25rem,5.2vw,3.75rem)]">
            <span className="block text-muted">Stop klaim skill.</span> Buktikan dengan commit.
          </h1>
          <p className="mt-6 max-w-[30rem] text-lg text-muted">
            Commate membaca commit GitHub kamu setahun terakhir, lalu menunjukkan tiga developer
            dengan skill yang paling melengkapi punyamu.
          </p>
          <div className="mt-9 grid gap-3 sm:flex sm:flex-wrap sm:items-start">
            <DemoButton />
            <a href={GITHUB_SIGN_IN} className={button.secondary}>
              <GithubMark />
              Sign in with GitHub
            </a>
          </div>
          <p className="mt-5 text-sm text-muted">
            Demo Mode memakai {DEMO_COUNT} profil fiktif dan tidak butuh akun.
          </p>
        </div>
        <div className="glow border-y border-line bg-panel lg:rounded-l-[2.5rem] lg:border-l">
          <div className="mx-auto w-full max-w-xl px-5 py-12 sm:px-8 lg:ml-0 lg:py-16 lg:pl-12">
            <SampleMatch viewer={sampleViewer} matches={sampleMatches} />
          </div>
        </div>
      </section>

      <section className={`${container} py-20 sm:py-32`}>
        <h2 className="text-4xl sm:text-5xl">
          Kenapa {mate} dapat {best.score}?
        </h2>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          Skornya bisa ditelusuri. Untuk {you} dan {mate}, hitungannya seperti ini.
        </p>

        <div
          aria-hidden
          className="mt-12 flex h-10 gap-0.5 overflow-hidden rounded-2xl border border-line bg-panel"
        >
          {PARTS.map(({ key, tone }) => (
            <div
              key={key}
              className={tone}
              style={{ width: `${best.breakdown[key] * WEIGHTS[key]}%` }}
            />
          ))}
        </div>
        <dl className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          {PARTS.map(({ key, name, detail, tone }) => (
            <div key={key}>
              <dt className="flex items-center gap-2.5 font-medium">
                <span aria-hidden className={`size-2.5 rounded-sm ${tone}`} />
                {name}
              </dt>
              <dd className="mt-2 flex items-baseline gap-3">
                <span className="font-serif text-5xl font-light tabular-nums">
                  {pointsFor(key)}
                </span>
                <span className="caps">
                  = {best.breakdown[key]} × {WEIGHTS[key] * 100}%
                </span>
              </dd>
              <dd className="mt-3 text-muted">{detail}</dd>
            </div>
          ))}
          <div>
            <dt className="font-medium">Kecocokan</dt>
            <dd className="mt-2 flex items-baseline gap-3">
              <span className="font-serif text-5xl font-light tabular-nums">{best.score}</span>
              <span className="caps">= {PARTS.map(({ key }) => pointsFor(key)).join(" + ")}</span>
            </dd>
            <dd className="mt-3 text-muted">
              Kalau kamu menulis kebutuhan, seberapa pas {mate} dengan kebutuhan itu menentukan
              setengah dari skor akhir.
            </dd>
          </div>
        </dl>
      </section>

      <section className="border-t border-line">
        <div className={`${container} grid gap-14 py-20 sm:py-32 lg:grid-cols-[2fr_3fr] lg:gap-16`}>
          <div>
            <h2 className="text-4xl sm:text-5xl lg:text-4xl">Coba dengan commit kamu sendiri</h2>
            <p className="mt-5 mb-8 text-lg text-muted">
              Commate hanya bisa membaca data publik, tanpa akses tulis.
            </p>
            <a href={GITHUB_SIGN_IN} className={button.primary}>
              <GithubMark />
              Sign in with GitHub
            </a>
          </div>
          <div className="grid gap-12 sm:grid-cols-[3fr_2fr]">
            <div>
              <h3 className="font-medium">Yang dibaca</h3>
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {READ.map((item) => (
                  <li key={item} className="py-3.5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-medium">Yang tidak dibaca</h3>
              <ul className="mt-4 divide-y divide-line border-y border-line text-muted">
                {NOT_READ.map((item) => (
                  <li key={item} className="py-3.5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
