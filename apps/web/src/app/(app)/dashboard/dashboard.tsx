"use client";

import { ROLE_LABELS, type Profile } from "@commate/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RequestButton, useRequest } from "@/components/request-button";
import { useSession } from "@/components/session";
import { Avatar, Failure, button } from "@/components/ui";
import { refreshProfile } from "@/lib/api";
import { number } from "@/lib/text";
import { DataSources } from "./data-sources";
import { Skills } from "./skills";

export function Dashboard() {
  const { me, setMe } = useSession();
  const { user, profile } = me;
  const router = useRouter();
  const [refreshed, setRefreshed] = useState(false);

  const refresh = useRequest(async () => {
    setMe(await refreshProfile());
    setRefreshed(true);
    // Drops what WakaTime's sign-in added to the address.
    router.replace("/dashboard", { scroll: false });
  });

  return (
    <>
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
            <Skills skills={profile.skills} />
            <DataSources
              refresh={refresh}
              refreshed={refreshed}
              updatedAt={profile.updatedAt}
            />
          </div>
        </>
      ) : (
        <div className="mt-10 max-w-xl">
          <h2 className="text-3xl">Profilmu belum dibuat</h2>
          <p className="mt-3 text-muted">
            Commate perlu membaca commit publikmu setahun terakhir sebelum bisa mencari teman tim.
          </p>
          <RequestButton request={refresh} busy="Membaca GitHub, sekitar 5 detik..." className="mt-6">
            Buat profil dari GitHub
          </RequestButton>
          <Failure>{refresh.error}</Failure>
        </div>
      )}
    </>
  );
}

function Summary({ profile: { commits, repos, activeDays, hours } }: { profile: Profile }) {
  return (
    <p className="mt-10 max-w-3xl font-serif text-2xl leading-normal font-light text-muted sm:text-[1.75rem] sm:leading-normal [&_strong]:font-light [&_strong]:whitespace-nowrap [&_strong]:text-ink">
      <strong>{number.format(commits)} commit</strong> di{" "}
      <strong>{number.format(repos)} repo publik</strong> selama 12 bulan terakhir. Aktif{" "}
      <strong>{activeDays} hari</strong> dari 90 hari terakhir.
      {hours !== null && (
        <>
          {" "}
          Ngoding <strong>{number.format(hours)} jam</strong> selama 30 hari terakhir menurut
          WakaTime.
        </>
      )}
    </p>
  );
}
