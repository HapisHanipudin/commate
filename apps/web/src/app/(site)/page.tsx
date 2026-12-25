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
      <section className="grid lg:grid-cols-2">
        <div className="mx-auto w-full max-w-xl px-5 py-12 sm:px-8 lg:mr-0 lg:max-w-[36rem] lg:py-24 lg:pr-16">
          <h1 className="text-[clamp(2.5rem,7vw,3.75rem)] leading-[1.05] font-extrabold tracking-[-0.035em]">
            <span className="block">Stop klaim skill.</span> Buktikan dengan commit.
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg text-muted">
            Commate membaca commit GitHub kamu setahun terakhir, lalu menunjukkan tiga developer
            dengan skill yang paling melengkapi punyamu.
          </p>
          <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap sm:items-start">
            <DemoButton />
            <a href={GITHUB_SIGN_IN} className={button.secondary}>
              <GithubMark />
              Sign in with GitHub
            </a>
          </div>
          <p className="mt-4 text-sm text-muted">
            Demo Mode memakai {DEMO_COUNT} profil fiktif dan tidak butuh akun.
          </p>
        </div>
        <div className="bg-panel">
          <div className="mx-auto w-full max-w-xl px-5 py-10 sm:px-8 lg:ml-0 lg:max-w-[36rem] lg:py-16 lg:pl-16">
            <SampleMatch viewer={sampleViewer} matches={sampleMatches} />
          </div>
        </div>
      </section>

      <section className={`${container} py-16 sm:py-24`}>
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Kenapa {mate} dapat {best.score}?
        </h2>
        <p className="mt-3 max-w-2xl text-lg text-muted">
          Skornya bisa ditelusuri. Untuk {you} dan {mate}, hitungannya seperti ini.
        </p>

        <div aria-hidden className="mt-10 flex h-14 gap-0.5 rounded-lg bg-panel">
          {PARTS.map(({ key, tone }) => (
            <div
              key={key}
              className={`${tone} first:rounded-l-lg`}
              style={{ width: `${best.breakdown[key] * WEIGHTS[key]}%` }}
            />
          ))}
        </div>
        <dl className="mt-8 grid gap-8 md:grid-cols-3">
          {PARTS.map(({ key, name, detail, tone }) => (
            <div key={key}>
              <dt className="flex items-center gap-2 text-lg font-bold">
                <span aria-hidden className={`size-3 rounded-sm ${tone}`} />
                {name}
              </dt>
              <dd className="mt-1 text-muted">
                <span className="font-semibold text-ink tabular-nums">
                  {best.breakdown[key]} × {WEIGHTS[key] * 100}% ={" "}
                  {Math.round(best.breakdown[key] * WEIGHTS[key])}
                </span>
                <span className="mt-1 block">{detail}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 max-w-2xl text-muted">
          Kalau kamu menulis kebutuhan, misalnya “butuh yang bisa bikin tampilan pakai React”,
          kecocokan dengan kebutuhan itu menentukan setengah dari skor akhir.
        </p>
      </section>

      <section className="border-t border-line">
        <div className={`${container} grid gap-12 py-16 sm:py-24 lg:grid-cols-[2fr_3fr]`}>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Coba dengan commit kamu sendiri
            </h2>
            <p className="mt-3 mb-6 text-lg text-muted">
              Commate hanya bisa membaca data publik, tanpa akses tulis.
            </p>
            <a href={GITHUB_SIGN_IN} className={button.primary}>
              <GithubMark />
              Sign in with GitHub
            </a>
          </div>
          <div className="grid gap-10 sm:grid-cols-[3fr_2fr]">
            <div>
              <h3 className="font-bold">Yang dibaca</h3>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {READ.map((item) => (
                  <li key={item} className="py-3">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-bold">Yang tidak dibaca</h3>
              <ul className="mt-3 divide-y divide-line border-y border-line text-muted">
                {NOT_READ.map((item) => (
                  <li key={item} className="py-3">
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
