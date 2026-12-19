import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "掲示板",
  description: "自分用のシンプルな掲示板",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
