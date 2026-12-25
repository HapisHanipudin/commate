import { preconnect } from "react-dom";
import { Session } from "@/components/session";
import { API_URL } from "@/lib/api";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // Every page here starts with a request to the API.
  preconnect(API_URL, { crossOrigin: "use-credentials" });
  return <Session>{children}</Session>;
}
