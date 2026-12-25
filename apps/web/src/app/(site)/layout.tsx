import Link from "next/link";
import { Header } from "@/components/header";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header
        action={
          <Link
            href="/login"
            className="flex min-h-11 items-center rounded-lg px-3 font-semibold transition-colors hover:bg-panel active:bg-line"
          >
            Masuk
          </Link>
        }
      />
      <main id="isi">{children}</main>
    </>
  );
}
