import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { container } from "./ui";

export function Header({ nav, action }: { nav?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <header>
      <a
        href="#isi"
        className="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-3 focus:rounded-full focus:bg-paper focus:px-4 focus:py-2.5"
      >
        Langsung ke isi
      </a>
      <div className={`${container} flex flex-wrap items-center gap-x-8 py-3`}>
        <Link href="/" className="py-2 text-xl font-semibold tracking-tight">
          Com<span className="text-mate">mate</span>
        </Link>
        {nav}
        <div className="-mr-3 ml-auto flex items-center gap-1">
          <ThemeToggle />
          {action}
        </div>
      </div>
    </header>
  );
}
