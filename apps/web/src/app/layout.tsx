import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Source_Serif_4 } from "next/font/google";
import { Footer } from "@/components/footer";
import "./globals.css";

// Drawn by an Indonesian foundry for Jakarta's "City of Collaboration" identity.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
// Headlines. From the same family as Source Code, a typeface made for coding.
const serif = Source_Serif_4({
  subsets: ["latin"],
  weight: "300",
  variable: "--font-source-serif",
});

export const metadata: Metadata = {
  title: { default: "Commate: cari teman tim lewat commit", template: "%s | Commate" },
  description:
    "Commate membaca commit GitHub kamu, lalu menunjukkan tiga developer dengan skill yang paling melengkapi punyamu.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#121316" },
  ],
};

// Runs before the first paint, so a saved theme does not flash.
const restoreTheme =
  "try{const theme=localStorage.getItem('theme');if(theme)document.documentElement.dataset.theme=theme}catch{}";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreTheme }} />
      </head>
      <body className="flex min-h-svh flex-col font-sans antialiased">
        {children}
        <Footer />
      </body>
    </html>
  );
}
