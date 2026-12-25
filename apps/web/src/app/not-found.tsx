import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { button } from "@/components/ui";

export const metadata: Metadata = { title: "Halaman tidak ada" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="isi" className="mx-auto w-full max-w-md px-5 py-16 sm:py-24">
        <h1 className="text-4xl font-extrabold tracking-tight">Halaman ini tidak ada</h1>
        <p className="mt-3 text-lg text-muted">Alamatnya mungkin salah ketik atau sudah dihapus.</p>
        <Link href="/" className={`${button.primary} mt-8`}>
          Ke halaman utama
        </Link>
      </main>
    </>
  );
}
