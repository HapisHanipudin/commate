import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoButton } from "@/components/demo-button";
import { GithubMark, button } from "@/components/ui";
import { GITHUB_SIGN_IN } from "@/lib/api";
import { LoginProblem } from "./login-problem";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-md px-5 py-16 sm:py-24">
      <h1 className="text-4xl font-extrabold tracking-tight">Masuk ke Commate</h1>
      <p className="mt-3 text-lg text-muted">
        Pakai akun GitHub kamu. Commate hanya bisa membaca data publik, tanpa akses tulis.
      </p>
      <Suspense>
        <LoginProblem />
      </Suspense>
      <div className="mt-8 grid gap-3">
        <a href={GITHUB_SIGN_IN} className={button.primary}>
          <GithubMark />
          Sign in with GitHub
        </a>
        <DemoButton look="secondary" />
      </div>
      <p className="mt-6 text-sm text-muted">
        Setelah masuk, nama, foto, dan ringkasan skill kamu bisa muncul di hasil pencarian pengguna
        lain. Demo Mode tidak membaca data apa pun darimu.
      </p>
    </div>
  );
}
