import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "quackagram",
  description: "Open-source diagramming for curious minds.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
