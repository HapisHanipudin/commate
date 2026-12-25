"use client";

import { useActionState } from "react";
import { button, keepsFocus } from "./ui";

export type Request = ReturnType<typeof useRequest>;

/** Runs `work` when asked. A failure ends as a message that is ready to show. */
export const useRequest = (work: () => Promise<void>) => {
  const [error, send, pending] = useActionState<string | null>(
    () =>
      work().then(
        () => null,
        (cause: Error) => cause.message,
      ),
    null,
  );
  return { error, send, pending };
};

/**
 * Ignores clicks while its request runs. `disabled` would do that too, but it takes the
 * focus away from people who use a keyboard or a screen reader.
 */
export function RequestButton({
  request: { send, pending },
  busy,
  look = "primary",
  disabled,
  className,
  children,
}: {
  request: Request;
  /** The label while the request runs. */
  busy: string;
  look?: keyof typeof button;
  disabled?: boolean;
  className?: string;
  children: string;
}) {
  return (
    <form action={send} className={className}>
      <button
        ref={keepsFocus}
        disabled={disabled}
        aria-disabled={pending}
        onClick={(event) => pending && event.preventDefault()}
        className={button[look]}
      >
        {pending ? busy : children}
      </button>
      <span role="status" className="sr-only">
        {pending && busy}
      </span>
    </form>
  );
}
