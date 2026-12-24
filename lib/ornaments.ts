export const shapes = {
  ball: "볼",
  heart: "하트",
  star: "별",
  gift: "선물",
  bell: "종",
  cane: "지팡이",
};

export const colors = {
  red: { name: "레드", hex: "#ef3543" },
  gold: { name: "골드", hex: "#ffb624" },
  mint: { name: "민트", hex: "#62dec2" },
  pink: { name: "핑크", hex: "#ff88aa" },
  blue: { name: "블루", hex: "#7abaff" },
};

export type Shape = keyof typeof shapes;
export type Color = keyof typeof colors;
export type Decoration = { shape: Shape; color: Color };
export type Draft = Decoration & { nickname: string; memo: string };
export type Position = { x: number; y: number; z: number };
export type Ornament = Draft & { id: number; createdAt: number; position?: Position };
export type TreePage = { items: Ornament[]; total: number };

export const limits = { nickname: 10, memo: 80 };
export const capacity = 50;
export const celebrationAt = 50;

export function parseDraft(input: unknown): Draft | null {
  if (!input || typeof input !== "object") return null;
  const { shape, color, nickname, memo } = input as Draft;
  if (
    typeof shape !== "string" || !Object.hasOwn(shapes, shape) ||
    typeof color !== "string" || !Object.hasOwn(colors, color) ||
    typeof nickname !== "string" || !nickname.trim() || nickname.length > limits.nickname ||
    typeof memo !== "string" || !memo.trim() || memo.length > limits.memo
  ) return null;

  return { shape, color, nickname: nickname.trim(), memo: memo.trim() };
}
