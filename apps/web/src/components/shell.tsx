import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { container } from "./ui";

/** The header and the main part of every page. */
export function Shell({
  nav,
  action,
  children,
}: {
  nav?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <header>
        <a
          href="#isi"
          className="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-3 focus:rounded-full focus:bg-paper focus:px-4 focus:py-2.5"
        >
          Langsung ke isi
        </a>
        {/* Phones show the navigation on a second row, and Tab has to follow what people see. */}
        <div
          className={`${container} flex flex-wrap items-center gap-x-8 py-3 [reading-flow:flex-visual]`}
        >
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
      {/* As wide as the screen, so its focus ring has to stay inside. */}
      <main id="isi" tabIndex={-1} className="flex flex-1 flex-col -outline-offset-2">
        {children}
      </main>
    </>
  );
}
