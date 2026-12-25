"use client";

import { Shell } from "@/components/shell";
import { Stage, button } from "@/components/ui";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <Shell>
      <Stage title="Halaman ini gagal dibuka">
        <p className="mt-4 text-muted">Ini kesalahan di Commate, bukan di kamu.</p>
        <button type="button" onClick={retry} className={`${button.primary} mt-8`}>
          Muat ulang
        </button>
      </Stage>
    </Shell>
  );
}
