import type { Metadata } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "우리들의 크리스마스 트리",
  description: "하나의 3D 크리스마스 트리에 나만의 장식과 따뜻한 메모를 남겨 보세요.",
  openGraph: {
    title: "우리들의 크리스마스 트리",
    description: "하나의 3D 크리스마스 트리에 나만의 장식과 따뜻한 메모를 남겨 보세요.",
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "우리들의 크리스마스 트리",
    description: "하나의 3D 크리스마스 트리에 나만의 장식과 따뜻한 메모를 남겨 보세요.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
