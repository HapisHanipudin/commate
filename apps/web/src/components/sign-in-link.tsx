"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { button } from "./ui";

/** Only on the landing page, because the pages after it are the sign-in itself. */
export function SignInLink() {
  return (
    usePathname() === "/" && (
      <Link href="/login" className={button.quiet}>
        Masuk
      </Link>
    )
  );
}
