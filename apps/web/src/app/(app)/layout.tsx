import { Session } from "@/components/session";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <Session>{children}</Session>;
}
