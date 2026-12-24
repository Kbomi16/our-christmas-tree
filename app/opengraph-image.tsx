import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "따뜻한 조명과 장식이 달린 우리들의 크리스마스 트리";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const [bold, medium, shot] = await Promise.all([
    readFile(join(process.cwd(), "app/fonts/Pretendard-Bold.otf")),
    readFile(join(process.cwd(), "app/fonts/Pretendard-Medium.otf")),
    readFile(join(process.cwd(), "app/og-tree.png")),
  ]);
  const tree = `data:image/png;base64,${shot.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#fbf7f2",
          color: "#22252b",
          fontFamily: "Pretendard",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: 560,
            padding: "64px 24px 64px 72px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              color: "#d94247",
              background: "#ffe7e4",
              borderRadius: 999,
              padding: "10px 18px",
              fontSize: 24,
              fontWeight: 700,
              marginBottom: 28,
              alignSelf: "flex-start",
            }}
          >
            로그인 없이 함께 꾸며요
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 58, fontWeight: 700, lineHeight: 1.22, letterSpacing: -2 }}>
            <span>모두 함께 꾸미는</span>
            <span style={{ color: "#137749" }}>크리스마스 트리</span>
          </div>
          <div style={{ marginTop: 24, fontSize: 28, lineHeight: 1.45, color: "#6e7078", fontWeight: 500 }}>
            장식을 달고 따뜻한 메모를 남겨 보세요.
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          {/* ImageResponse는 next/image를 지원하지 않아 트리 사진을 그대로 넣습니다. */}
          <img src={tree} alt="" width={520} height={630} style={{ objectFit: "contain" }} />
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Pretendard", data: bold, weight: 700, style: "normal" },
        { name: "Pretendard", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
