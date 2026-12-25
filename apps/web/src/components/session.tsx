"use client";

import type { Me } from "@commate/shared";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useActionState, useContext, useEffect, useState } from "react";
import { GITHUB_SIGN_IN, getMe, logout } from "@/lib/api";
import { Header } from "./header";
import { Loading, Problem, button, container } from "./ui";

const SessionContext = createContext<{ me: Me; setMe: (me: Me) => void } | null>(null);

export const useSession = () => {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a <Session> around it");
  return session;
};

/** Loads the signed-in user once for every page below it. */
export function Session({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getMe().then(
      (value) => active && setMe(value),
      (cause: Error) => active && setError(cause.message),
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = () => {
    setError(null);
    setAttempt(attempt + 1);
  };

  return (
    <>
      <Header nav={<Nav />} action={<LogoutButton />} />
      {me?.user.isDemo && (
        <div className="border-b border-line bg-panel">
          <p className={`${container} py-3 text-sm text-muted`}>
            <strong className="font-medium text-ink">Demo Mode.</strong> Semua profil di sini fiktif, termasuk {me.user.name} yang
            sedang kamu pakai.{" "}
            <a href={GITHUB_SIGN_IN} className="-my-3 inline-block py-3 font-medium text-ink underline underline-offset-4">
              Sign in with GitHub
            </a>{" "}
            untuk memakai datamu sendiri.
          </p>
        </div>
      )}
      <main id="isi" className={`${container} py-12 sm:py-16`}>
        {me ? (
          <SessionContext value={{ me, setMe }}>{children}</SessionContext>
        ) : error ? (
          <Problem title="Data kamu belum bisa dimuat">
            <p>{error}</p>
            <button type="button" onClick={retry} className={`${button.primary} mt-4`}>
              Coba lagi
            </button>
          </Problem>
        ) : (
          <Loading>Memuat data kamu...</Loading>
        )}
      </main>
    </>
  );
}

const PAGES = [
  { href: "/dashboard", label: "Profil" },
  { href: "/match", label: "Cari teman tim" },
];

function Nav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Utama" className="order-last flex w-full gap-6 sm:order-none sm:w-auto">
      {PAGES.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="flex min-h-11 items-center font-medium text-muted underline-offset-8 transition-colors hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function LogoutButton() {
  const router = useRouter();
  const [failed, leave, pending] = useActionState(async () => {
    try {
      await logout();
    } catch {
      return true;
    }
    router.push("/");
    return false;
  }, false);

  return (
    <form action={leave}>
      <button disabled={pending} className={button.quiet}>
        {failed ? "Gagal, coba keluar lagi" : "Keluar"}
      </button>
    </form>
  );
}
