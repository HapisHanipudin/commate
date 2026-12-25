import { container } from "./ui";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line">
      <div
        className={`${container} flex flex-wrap items-center justify-between gap-x-6 py-5 text-sm text-muted`}
      >
        <p>© {new Date().getFullYear()} Commate. Semua hak dilindungi.</p>
        <a
          href="https://github.com/HapisHanipudin/commate"
          className="flex min-h-11 items-center underline underline-offset-4 hover:text-ink"
        >
          Kode sumber di GitHub
        </a>
      </div>
    </footer>
  );
}
