import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { Stage, button } from "@/components/ui";

export const metadata: Metadata = { title: "Halaman tidak ada" };

export default function NotFound() {
  return (
    <Shell>
      <Stage title="Halaman ini tidak ada">
        <p className="mt-4 text-muted">Alamatnya mungkin salah ketik atau sudah dihapus.</p>
        <Link href="/" className={`${button.primary} mt-8`}>
          Ke halaman utama
        </Link>
      </Stage>
    </Shell>
  );
}
