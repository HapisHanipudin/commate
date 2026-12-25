import type { Metadata } from "next";
import { PrepareProfile } from "./prepare-profile";

export const metadata: Metadata = { title: "Menyusun profil" };

export default function AuthCallbackPage() {
  return (
    <div className="mx-auto w-full max-w-md px-5 py-16 sm:py-24">
      <h1 className="text-4xl font-extrabold tracking-tight">Menyusun profilmu</h1>
      <div className="mt-6">
        <PrepareProfile />
      </div>
    </div>
  );
}
