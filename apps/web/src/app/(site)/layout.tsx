import Link from "next/link";
import { Header } from "@/components/header";
import { button } from "@/components/ui";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header
        action={
          <Link href="/login" className={button.quiet}>
            Masuk
          </Link>
        }
      />
      <main id="isi" className="flex flex-1 flex-col">
        {children}
      </main>
    </>
  );
}
