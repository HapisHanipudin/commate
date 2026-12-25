import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoButton } from "@/components/demo-button";
import { GithubMark, Stage, button } from "@/components/ui";
import { GITHUB_SIGN_IN } from "@/lib/api";
import { LoginProblem } from "./login-problem";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <Stage title="Masuk ke Commate">
      <p className="mt-4 text-muted">
        Pakai akun GitHub kamu. Commate hanya bisa membaca data publik, tanpa akses tulis.
      </p>
      <Suspense>
        <LoginProblem />
      </Suspense>
      <div className="mt-8 grid gap-3">
        <a href={GITHUB_SIGN_IN} className={button.primary}>
          <GithubMark />
          Masuk dengan GitHub
        </a>
        <DemoButton look="secondary" />
      </div>
      <p className="mt-8 border-t border-line pt-6 text-sm text-muted">
        Setelah masuk, nama, foto, dan ringkasan skill kamu bisa muncul di hasil pencarian pengguna
        lain. Mode demo tidak membaca data apa pun darimu.
      </p>
    </Stage>
  );
}
