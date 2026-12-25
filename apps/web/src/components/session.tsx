"use client";

import type { Me } from "@commate/shared";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { GITHUB_SIGN_IN, getMe, logout } from "@/lib/api";
import { RequestButton, useRequest } from "./request-button";
import { Shell } from "./shell";
import { Loading, Problem, Stage, container } from "./ui";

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
    <Shell nav={<Nav />} action={<LogoutButton />}>
      {me ? (
        <SessionContext value={{ me, setMe }}>
          {me.user.isDemo && <DemoNotice name={me.user.name} />}
          <div className={content}>{children}</div>
        </SessionContext>
      ) : error ? (
        <Stage title="Datamu belum bisa dimuat">
          <div className="mt-6">
            <Problem onRetry={retry}>{error}</Problem>
          </div>
        </Stage>
      ) : (
        // As high as the screen, so the footer has no place to jump from.
        <div className={`${content} min-h-svh`}>
          <Loading>Memuat datamu...</Loading>
        </div>
      )}
    </Shell>
  );
}

const content = `${container} py-12 sm:py-16`;

const DemoNotice = ({ name }: { name: string | null }) => (
  <div className="border-b border-line bg-panel">
    <p className={`${container} py-3 text-sm text-muted`}>
      <strong className="font-medium text-ink">Mode demo.</strong> Semua profil di sini fiktif,
      termasuk {name} yang sedang kamu pakai.{" "}
      <a
        href={GITHUB_SIGN_IN}
        className="-my-3 inline-block py-3 font-medium text-ink underline underline-offset-4"
      >
        Masuk dengan GitHub
      </a>{" "}
      untuk memakai datamu sendiri.
    </p>
  </div>
);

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
          className="flex min-h-11 min-w-11 items-center font-medium text-muted underline-offset-8 transition-colors hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function LogoutButton() {
  const router = useRouter();
  const leave = useRequest(async () => {
    await logout();
    router.push("/");
  });

  return (
    <>
      <RequestButton request={leave} busy="Keluar..." look="quiet">
        {leave.error ? "Coba keluar lagi" : "Keluar"}
      </RequestButton>
      {/* The header has no room for the reason. */}
      {leave.error && (
        <span role="alert" className="sr-only">
          {leave.error}
        </span>
      )}
    </>
  );
}
