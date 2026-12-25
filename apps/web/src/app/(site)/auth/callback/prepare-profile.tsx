"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loading, Problem, button } from "@/components/ui";
import { getMe, refreshProfile } from "@/lib/api";

/** GitHub sign-in ends here. The first visit builds the profile, later ones pass through. */
export function PrepareProfile() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const prepare = async () => {
    try {
      const me = await getMe();
      if (!me.profile) await refreshProfile();
      router.replace("/dashboard");
    } catch (cause) {
      setError((cause as Error).message);
    }
  };

  useEffect(() => {
    // Strict Mode runs effects twice in development, and a refresh is not free.
    if (started.current) return;
    started.current = true;
    void prepare();
  });

  if (!error) {
    return <Loading>Commate sedang membaca commit kamu setahun terakhir, sekitar 5 detik.</Loading>;
  }
  return (
    <Problem
      title="Profilmu belum jadi"
      onRetry={() => {
        setError(null);
        void prepare();
      }}
      more={
        <Link href="/dashboard" className={button.secondary}>
          Buka profil
        </Link>
      }
    >
      {error}
    </Problem>
  );
}
