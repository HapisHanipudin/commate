import type { Metadata } from "next";
import { Stage } from "@/components/ui";
import { PrepareProfile } from "./prepare-profile";

export const metadata: Metadata = { title: "Menyusun profil" };

export default function AuthCallbackPage() {
  return (
    <Stage title="Menyusun profilmu">
      <div className="mt-6">
        <PrepareProfile />
      </div>
    </Stage>
  );
}
