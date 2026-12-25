"use client";

import { useSearchParams } from "next/navigation";
import { Problem } from "@/components/ui";

/** Codes the API adds to /login?error= when sign-in stops. */
const MESSAGES: Record<string, string> = {
  denied: "Kamu membatalkan izin di GitHub. Commate butuh izin itu untuk membaca profil publikmu.",
  failed: "GitHub belum bisa memastikan akunmu. Coba masuk sekali lagi.",
  session: "Sesimu sudah habis. Masuk lagi untuk melanjutkan.",
  unavailable: "Login GitHub belum aktif di server ini. Kamu masih bisa memakai Demo Mode.",
};

export function LoginProblem() {
  const message = MESSAGES[useSearchParams().get("error") ?? ""];
  if (!message) return null;
  return (
    <div className="mt-6">
      <Problem>{message}</Problem>
    </div>
  );
}
