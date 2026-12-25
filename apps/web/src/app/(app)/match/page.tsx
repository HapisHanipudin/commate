import type { Metadata } from "next";
import { Suspense } from "react";
import { MatchFinder } from "./match-finder";

export const metadata: Metadata = { title: "Cari teman tim" };

export default function MatchPage() {
  return (
    <Suspense>
      <MatchFinder />
    </Suspense>
  );
}
