"use client";

import { Header } from "@/components/header";
import { Stage, button } from "@/components/ui";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <Header />
      <main id="isi" className="flex flex-1 flex-col">
        <Stage title="Halaman ini gagal dibuka">
          <p className="mt-4 text-muted">Ini kesalahan di Commate, bukan di kamu.</p>
          <button type="button" onClick={retry} className={`${button.primary} mt-8`}>
            Muat ulang
          </button>
        </Stage>
      </main>
    </>
  );
}
