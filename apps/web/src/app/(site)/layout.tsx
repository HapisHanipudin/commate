import { Header } from "@/components/header";
import { SignInLink } from "@/components/sign-in-link";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header action={<SignInLink />} />
      <main id="isi" className="flex flex-1 flex-col">
        {children}
      </main>
    </>
  );
}
