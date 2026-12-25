import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { Stage, button } from "@/components/ui";

export const metadata: Metadata = { title: "Halaman tidak ada" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="isi" className="flex flex-1 flex-col">
        <Stage title="Halaman ini tidak ada">
          <p className="mt-4 text-muted">Alamatnya mungkin salah ketik atau sudah dihapus.</p>
          <Link href="/" className={`${button.primary} mt-8`}>
            Ke halaman utama
          </Link>
        </Stage>
      </main>
    </>
  );
}
