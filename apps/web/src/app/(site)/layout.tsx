import { Shell } from "@/components/shell";
import { SignInLink } from "@/components/sign-in-link";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <Shell action={<SignInLink />}>{children}</Shell>;
}
