const base =
  "inline-flex min-h-11 items-center justify-center gap-2.5 rounded-full text-center font-medium transition-colors disabled:opacity-60";

/** Shared by links and buttons, because half of the actions are navigation. */
export const button = {
  primary: `${base} bg-ink px-6 text-paper hover:bg-ink/85 active:bg-ink/75`,
  secondary: `${base} border border-edge px-6 hover:border-ink hover:bg-ink/5 active:bg-ink/10`,
  quiet: `${base} px-4 hover:bg-ink/5 active:bg-ink/10`,
};

export const card = "rounded-3xl border border-line bg-panel";

export const container = "mx-auto w-full max-w-6xl px-5 sm:px-8";

/** A page with one message: sign-in, errors, and wrong addresses. */
export function Stage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glow grid flex-1 place-items-center px-5 py-16 sm:py-24">
      <div className={`${card} w-full max-w-md p-6 sm:p-10`}>
        <h1 className="text-4xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}

/** Something went wrong with a part of the page. */
export function Problem({
  title,
  children,
  onRetry,
  more,
}: {
  title?: string;
  children: string;
  onRetry?: () => void;
  /** Goes beside the button that tries again. */
  more?: React.ReactNode;
}) {
  return (
    <div role="alert" className="rounded-2xl border border-ink p-5">
      {title && <p className="font-semibold">{title}</p>}
      <p>{children}</p>
      {onRetry && (
        <div className="mt-4 flex flex-wrap gap-3">
          <button ref={keepsFocus} type="button" onClick={onRetry} className={button.primary}>
            Coba lagi
          </button>
          {more}
        </div>
      )}
    </div>
  );
}

/** Why a request failed, right below the button that started it. */
export const Failure = ({
  children,
  className = "mt-3",
}: {
  children: string | null;
  className?: string;
}) =>
  children && (
    <p role="alert" className={`font-medium ${className}`}>
      {children}
    </p>
  );

/**
 * A ref for controls that disappear once they are used. The focus then waits in the part of
 * the page around them. Without it, a keyboard starts again at the top.
 */
export const keepsFocus = (control: HTMLElement | null) => () => {
  if (control === document.activeElement) {
    control?.closest<HTMLElement>("[tabindex='-1']")?.focus({ preventScroll: true });
  }
};

export function Loading({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="appear-late grid justify-items-start gap-3">
      <p className="text-lg">{children}</p>
      <progress className="w-full max-w-sm" aria-hidden />
    </div>
  );
}

export const Chevron = ({ className }: { className: string }) => (
  <svg
    viewBox="0 0 12 12"
    className={`size-3 ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    aria-hidden
  >
    <path d="m2 4 4 4 4-4" />
  </svg>
);

export function GithubMark() {
  return (
    <svg viewBox="0 0 16 16" className="size-5 shrink-0" fill="currentColor" aria-hidden>
      <path d="M8 0c4.42 0 8 3.58 8 8a8.01 8.01 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27s-1.36.09-2 .27c-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}

export function Avatar({ name, src }: { name: string; src: string | null }) {
  const shape = "size-12 shrink-0 rounded-full";
  if (src) return <img src={src} alt="" width={48} height={48} className={shape} />;
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("");
  return (
    <span aria-hidden className={`${shape} grid place-items-center border border-line font-medium`}>
      {initials.toUpperCase()}
    </span>
  );
}
