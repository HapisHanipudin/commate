"use client";

import type { Me } from "@commate/shared";
import { useSearchParams } from "next/navigation";
import { startTransition, useEffect, useRef } from "react";
import { RequestButton, useRequest, type Request } from "@/components/request-button";
import { useSession } from "@/components/session";
import { Failure, button, card } from "@/components/ui";
import { WAKATIME_CONNECT, disconnectWakatime, refreshProfile } from "@/lib/api";
import { dateTime } from "@/lib/text";

/** Where the scores come from, and the buttons that bring them up to date. */
export function DataSources({
  refresh,
  refreshed,
  updatedAt,
}: {
  refresh: Request;
  /** This visit already brought the profile up to date. */
  refreshed: boolean;
  updatedAt: string;
}) {
  const { isDemo } = useSession().me.user;
  // The API sends people back from WakaTime with "connected", "failed" or "unavailable".
  const outcome = useSearchParams().get("wakatime");
  const section = useRef<HTMLElement>(null);
  const { send } = refresh;

  useEffect(() => {
    if (!outcome) return;
    section.current?.scrollIntoView({ block: "center" });
    // A new connection: count the hours right away.
    if (outcome === "connected") startTransition(send);
  }, [outcome, send]);

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-labelledby="sumber"
      className={`${card} self-start p-5 sm:p-8`}
    >
      <h2 id="sumber" className="text-2xl">
        Sumber data
      </h2>
      <h3 className="mt-5 font-medium">GitHub</h3>
      <p role="status" className="mt-1 text-muted">
        {isDemo
          ? "Profil demo tidak bisa diperbarui."
          : `${refreshed ? "Baru saja diperbarui," : "Terakhir diperbarui"} ${dateTime.format(new Date(updatedAt))}`}
      </p>
      <RequestButton
        request={refresh}
        busy="Membaca GitHub, sekitar 5 detik..."
        look="secondary"
        disabled={isDemo}
        className="mt-4"
      >
        Perbarui profil
      </RequestButton>
      <Failure>{refresh.error}</Failure>
      <h3 className="mt-6 border-t border-line pt-6 font-medium">WakaTime</h3>
      <Wakatime failed={outcome === "failed"} />
    </section>
  );
}

function Wakatime({ failed }: { failed: boolean }) {
  const { me, setMe } = useSession();
  const { available, connected } = me.wakatime;

  const disconnect = useRequest(async () => {
    await disconnectWakatime();
    setMe(await refreshProfile());
  });

  return (
    <>
      <p role="status" className="mt-1 text-muted">
        <strong className="font-medium text-ink">
          {connected ? "Terhubung." : "Belum terhubung."}
        </strong>{" "}
        {noteOnWakatime(me)}
      </p>
      {connected && !me.user.isDemo && (
        <RequestButton request={disconnect} busy="Memutuskan..." look="secondary" className="mt-4">
          Putuskan WakaTime
        </RequestButton>
      )}
      {!connected && available && (
        <a href={WAKATIME_CONNECT} className={`${button.secondary} mt-4`}>
          Hubungkan WakaTime
        </a>
      )}
      <Failure>
        {failed ? "WakaTime gagal terhubung. Coba sekali lagi." : disconnect.error}
      </Failure>
    </>
  );
}

const noteOnWakatime = ({ user, wakatime, profile }: Me) => {
  if (user.isDemo) return "Koneksi di profil demo ini hanya contoh.";
  if (wakatime.connected) {
    return typeof profile?.hours === "number"
      ? "Jam ngodingmu ikut dihitung."
      : "WakaTime masih menyiapkan statistikmu. Perbarui profil lagi nanti.";
  }
  return wakatime.available
    ? "Skormu sekarang hanya dari GitHub. WakaTime menambah bukti dari jam ngoding dan tidak pernah menurunkan skor. Jam per bahasa juga terlihat oleh pengguna lain."
    : "Server ini belum mengaktifkan WakaTime, jadi skor hanya dari GitHub.";
};
