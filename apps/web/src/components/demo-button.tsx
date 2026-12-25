"use client";

import { useRouter } from "next/navigation";
import { startDemo } from "@/lib/api";
import { RequestButton, useRequest } from "./request-button";
import { Failure, type button } from "./ui";

export function DemoButton({ look }: { look?: keyof typeof button }) {
  const router = useRouter();
  const demo = useRequest(async () => {
    await startDemo();
    router.push("/match");
  });

  return (
    <>
      <RequestButton request={demo} busy="Menyiapkan demo..." look={look} className="grid">
        Coba mode demo
      </RequestButton>
      {/* Beside another button, a row of its own keeps the two together. */}
      <Failure className="sm:order-last sm:basis-full">{demo.error}</Failure>
    </>
  );
}
