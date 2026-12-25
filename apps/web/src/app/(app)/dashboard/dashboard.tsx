"use client";

import { ROLE_LABELS, type Me, type Skill } from "@commate/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { startTransition, useActionState, useEffect } from "react";
import { useSession } from "@/components/session";
import { Avatar, Problem, button, card } from "@/components/ui";
import { WAKATIME_CONNECT, disconnectWakatime, refreshProfile } from "@/lib/api";
import { evidenceFor } from "@/lib/text";

type SavedProfile = NonNullable<Me["profile"]>;

const number = new Intl.NumberFormat("id");
const dateTime = new Intl.DateTimeFormat("id", { dateStyle: "long", timeStyle: "short" });

/** Values the API adds to /dashboard?wakatime= when connecting did not work. */
const WAKATIME_PROBLEMS: Record<string, string> = {
  failed: "WakaTime belum terhubung. Coba hubungkan sekali lagi.",
  unavailable: "WakaTime belum aktif di server ini.",
};

export function Dashboard() {
  const { me, setMe } = useSession();
  const { user, profile } = me;
  const router = useRouter();
  const wakatime = useSearchParams().get("wakatime") ?? "";

  const [outcome, refresh, busy] = useActionState(async () => {
    try {
      setMe(await refreshProfile());
    } catch (cause) {
      return { ok: false, message: (cause as Error).message };
    }
    router.replace("/dashboard");
    return { ok: true, message: "Profil sudah diperbarui." };
  }, null);

  useEffect(() => {
    // Back from WakaTime with a new connection: count the hours right away.
    if (wakatime === "connected") startTransition(refresh);
  }, [wakatime, refresh]);

  const wakatimeProblem = !outcome && WAKATIME_PROBLEMS[wakatime];
  const failure = outcome?.ok === false && (
    <p role="alert" className="mt-3 font-medium">
      {outcome.message}
    </p>
  );

  return (
    <>
      {wakatimeProblem && (
        <div className="mb-8">
          <Problem>{wakatimeProblem}</Problem>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4 wrap-anywhere">
          <Avatar name={user.name ?? user.username} src={user.avatarUrl} />
          <div>
            <h1 className="text-4xl sm:text-5xl">{user.name ?? user.username}</h1>
            <p className="mt-1 text-muted">
              {profile?.role && `${ROLE_LABELS[profile.role]}, `}
              {user.isDemo ? (
                `@${user.username}`
              ) : (
                <a
                  href={`https://github.com/${user.username}`}
                  className="-my-2.5 inline-block py-2.5 underline underline-offset-4 hover:text-ink"
                >
                  @{user.username}
                </a>
              )}
            </p>
          </div>
        </div>
        {profile && (
          <Link href="/match" className={button.primary}>
            Cari teman tim
          </Link>
        )}
      </div>

      {profile ? (
        <>
          <Summary profile={profile} />
          <div className="mt-14 grid gap-14 lg:grid-cols-[1fr_20rem] lg:gap-20">
            <section
              aria-labelledby="sumber"
              className={`${card} self-start p-5 sm:p-8 lg:order-last`}
            >
              <h2 id="sumber" className="text-2xl">
                Sumber data
              </h2>
              <h3 className="mt-5 font-medium">GitHub</h3>
              <p role="status" className="mt-1 text-muted">
                {user.isDemo
                  ? "Profil demo tidak bisa diperbarui."
                  : `${outcome?.ok ? outcome.message : "Terakhir diperbarui"} ${dateTime.format(new Date(profile.updatedAt))}`}
              </p>
              <form action={refresh}>
                <button disabled={busy || user.isDemo} className={`${button.secondary} mt-4`}>
                  {busy ? "Membaca GitHub, sekitar 5 detik..." : "Perbarui profil"}
                </button>
                {failure}
              </form>
              <h3 className="mt-6 border-t border-line pt-6 font-medium">WakaTime</h3>
              <Wakatime />
            </section>
            <section aria-labelledby="skill">
              <h2 id="skill" className="text-3xl">
                Skill dan buktinya
              </h2>
              <p className="mt-2 text-muted">
                Skor 0 sampai 100 menunjukkan banyaknya bukti, bukan tingkat keahlian.
              </p>
              <Skills skills={profile.skills} />
            </section>
          </div>
        </>
      ) : (
        <div className="mt-10 max-w-xl">
          <h2 className="text-3xl">Profilmu belum dibuat</h2>
          <p className="mt-3 text-muted">
            Commate perlu membaca commit publikmu setahun terakhir sebelum bisa mencari teman tim.
          </p>
          <form action={refresh}>
            <button disabled={busy} className={`${button.primary} mt-6`}>
              {busy ? "Membaca GitHub, sekitar 5 detik..." : "Buat profil dari GitHub"}
            </button>
            {failure}
          </form>
        </div>
      )}
    </>
  );
}

function Summary({ profile }: { profile: SavedProfile }) {
  const { commits, repos, activeDays, hours } = profile;
  return (
    <p className="mt-10 max-w-3xl font-serif text-2xl leading-normal font-light text-muted sm:text-[1.75rem] sm:leading-normal [&_strong]:font-light [&_strong]:whitespace-nowrap [&_strong]:text-ink">
      <strong>{number.format(commits)} commit</strong> di{" "}
      <strong>{repos} repo publik</strong> selama 12 bulan terakhir. Aktif{" "}
      <strong>{activeDays} hari</strong> dari 90 hari terakhir.
      {hours !== null && (
        <>
          {" "}
          Ngoding <strong>{number.format(hours)} jam</strong> selama 30 hari
          terakhir menurut WakaTime.
        </>
      )}
    </p>
  );
}

function Skills({ skills }: { skills: Skill[] }) {
  if (skills.length === 0) {
    return (
      <p className="mt-4 max-w-xl text-muted">
        Belum ada commit di repo publik selama 12 bulan terakhir, jadi belum ada skill yang bisa
        dibuktikan. Push ke repo publik atau hubungkan WakaTime, lalu perbarui profil.
      </p>
    );
  }
  return (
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
  );
}

function Wakatime() {
  const { me, setMe } = useSession();
  const { available, connected } = me.wakatime;
  const hours = me.profile?.hours ?? null;

  const [error, disconnect, busy] = useActionState(async () => {
    try {
      await disconnectWakatime();
      setMe(await refreshProfile());
      return null;
    } catch (cause) {
      return (cause as Error).message;
    }
  }, null);

  if (!connected) {
    return (
      <>
        <p className="mt-1 text-muted">
          <strong className="font-medium text-ink">Belum terhubung.</strong>{" "}
          {available
            ? "Skor kamu sekarang hanya dari GitHub. WakaTime menambah bukti dari jam ngoding dan tidak pernah menurunkan skor."
            : "Server ini belum mengaktifkan WakaTime, jadi skor hanya dari GitHub."}
        </p>
        {available && (
          <a href={WAKATIME_CONNECT} className={`${button.secondary} mt-4`}>
            Hubungkan WakaTime
          </a>
        )}
      </>
    );
  }

  return (
    <>
      <p className="mt-1 text-muted">
        <strong className="font-medium text-ink">Terhubung.</strong>{" "}
        {hours === null
          ? "WakaTime masih menyiapkan statistikmu. Perbarui profil lagi nanti."
          : "Jam ngodingmu ikut dihitung."}
        {me.user.isDemo && " Koneksi di profil demo ini hanya contoh."}
      </p>
      {!me.user.isDemo && (
        <form action={disconnect}>
          <button disabled={busy} className={`${button.secondary} mt-4`}>
            {busy ? "Memutuskan..." : "Putuskan WakaTime"}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 font-medium">
          {error}
        </p>
      )}
    </>
  );
}
