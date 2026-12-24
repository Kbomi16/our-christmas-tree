import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import PwaRegister from "./PwaRegister";

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

export const metadata: Metadata = {
  metadataBase: new URL(site ? `https://${site}` : "http://localhost:3000"),
  title: "우크트",
  description: "하나의 3D 크리스마스 트리에 나만의 장식과 따뜻한 메모를 남겨 보세요.",
  openGraph: {
    title: "우크트",
    description: "하나의 3D 크리스마스 트리에 나만의 장식과 따뜻한 메모를 남겨 보세요.",
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "우크트",
    description: "하나의 3D 크리스마스 트리에 나만의 장식과 따뜻한 메모를 남겨 보세요.",
  },
  appleWebApp: {
    capable: true,
    title: "우크트",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf7f2",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body>
        <PwaRegister />
        {children}
        <footer className="site-footer">
          <a href="https://linktr.ee/kbomi16" target="_blank" rel="noopener noreferrer">linktr.ee/kbomi16</a>
        </footer>
      </body>
    </html>
  );
}
