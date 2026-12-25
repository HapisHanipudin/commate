"use client";

import { useSearchParams } from "next/navigation";
import { Problem } from "@/components/ui";

/** Codes the API adds to /login?error= when sign-in stops. */
const MESSAGES: Record<string, string> = {
  denied: "Kamu membatalkan izin di GitHub. Commate butuh izin itu untuk membaca profil publikmu.",
  failed: "Masuk lewat GitHub gagal. Coba sekali lagi.",
  session: "Kamu belum masuk, atau sesimu sudah habis. Masuk dulu untuk melanjutkan.",
  unavailable: "Masuk dengan GitHub belum aktif di server ini. Kamu masih bisa mencoba mode demo.",
};

export function LoginProblem() {
  const code = useSearchParams().get("error") ?? "";
  // Anyone can put any word in the address, also one that every object has.
  if (!Object.hasOwn(MESSAGES, code)) return null;
  return (
    <div className="mt-6">
      <Problem>{MESSAGES[code]!}</Problem>
    </div>
  );
}
