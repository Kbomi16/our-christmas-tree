import type { Ornament } from "./ornaments";

export type OrnamentRow = {
  id: number;
  shape: Ornament["shape"];
  color: Ornament["color"];
  nickname: string;
  memo: string;
  pos_x: number;
  pos_y: number;
  pos_z: number;
  created_at: string;
};

export const publicColumns = "id, shape, color, nickname, memo, pos_x, pos_y, pos_z, created_at";

export function toOrnament(row: OrnamentRow): Ornament {
  return {
    id: row.id,
    shape: row.shape,
    color: row.color,
    nickname: row.nickname,
    memo: row.memo,
    createdAt: Date.parse(row.created_at),
    position: { x: row.pos_x, y: row.pos_y, z: row.pos_z },
  };
}
