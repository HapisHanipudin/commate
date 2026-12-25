"use client";

import { Header } from "@/components/header";
import { button } from "@/components/ui";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <Header />
      <main id="isi" className="mx-auto w-full max-w-md px-5 py-16 sm:py-24">
        <h1 className="text-4xl font-extrabold tracking-tight">Halaman ini gagal dibuka</h1>
        <p className="mt-3 text-lg text-muted">Ini kesalahan di Commate, bukan di kamu.</p>
        <button type="button" onClick={retry} className={`${button.primary} mt-8`}>
          Muat ulang
        </button>
      </main>
    </>
  );
}
