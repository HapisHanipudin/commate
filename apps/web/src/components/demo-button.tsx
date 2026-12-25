"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { startDemo } from "@/lib/api";
import { button } from "./ui";

export function DemoButton({ look = "primary" }: { look?: keyof typeof button }) {
  const router = useRouter();
  const [error, start, pending] = useActionState(async () => {
    try {
      await startDemo();
    } catch (cause) {
      return (cause as Error).message;
    }
    router.push("/match");
    return null;
  }, null);

  return (
    <form action={start} className="grid gap-2">
      <button disabled={pending} className={button[look]}>
        {pending ? "Menyiapkan demo..." : "Coba Demo Mode"}
      </button>
      {error && (
        <p role="alert" className="max-w-xs text-sm font-semibold">
          {error}
        </p>
      )}
    </form>
  );
}
