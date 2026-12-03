import type { Metadata } from "next";
import "./globals.css";
import Shell from "@/components/Shell";
import { StoreProvider } from "@/lib/store";

export const metadata: Metadata = { title: "YouTube", description: "Only the channels you choose" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body className="antialiased">
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
