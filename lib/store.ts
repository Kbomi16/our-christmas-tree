import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { capacity, type Draft, type Ornament, type TreePage } from "./ornaments.ts";

const greetings: [Draft["shape"], Draft["color"], string, string][] = [
  ["ball", "red", "루돌프", "오늘 밤엔 창밖을 살짝 봐 줘. 반짝이는 내 코가 보일지도 몰라!"],
  ["ball", "gold", "별이", "따뜻한 불빛처럼 마음이 포근해지는 연말 보내요."],
  ["ball", "blue", "겨울이", "우리 내년에도 같이 눈사람 만들자 ☃️"],
  ["bell", "gold", "소리", "딸랑딸랑, 행복한 소식만 가득하길!"],
  ["heart", "red", "보미", "올해도 함께해 줘서 고마워. 메리 크리스마스!"],
  ["ball", "red", "노을", "모두가 편안한 밤이었으면 좋겠어요."],
  ["heart", "pink", "하늘", "올해도 모두 수고 많았어요.\n메리 크리스마스!"],
  ["ball", "gold", "유자", "따뜻한 유자차 한 잔 어때요?"],
  ["cane", "red", "캔디", "달콤한 하루가 되길 바라요!"],
  ["ball", "gold", "달빛", "오늘은 좋은 꿈 꿔요."],
  ["gift", "red", "산타", "이 글을 보고 있는 당신에게 행운을 보냅니다."],
  ["ball", "blue", "바다", "다음 겨울엔 같이 바다 보러 가자!"],
  ["ball", "red", "체리", "즐거운 크리스마스 보내세요!"],
  ["star", "gold", "반짝이", "소원 하나 빌고 가세요 ⭐"],
  ["heart", "pink", "두리", "보고 싶은 사람들과 행복한 시간 보내요."],
  ["ball", "mint", "솔잎", "언제나 푸른 마음으로!"],
  ["gift", "red", "호두", "선물처럼 찾아온 오늘을 즐겨요."],
  ["ball", "red", "해님", "웃음 가득한 하루 보내길!"],
  ["bell", "gold", "은하", "우리 집에도 예쁜 종을 달았어요."],
  ["ball", "gold", "버터", "쿠키 굽는 냄새가 가득한 크리스마스 아침."],
  ["heart", "red", "다정", "너의 새 출발을 응원해!"],
  ["star", "gold", "초롱", "별처럼 빛나는 우리들"],
  ["ball", "pink", "솜이", "첫눈이 내려서 네 생각이 났어."],
  ["ball", "blue", "하루", "행복한 기억 하나 더 만들고 가요."],
];

export function openStore(directory: string) {
  mkdirSync(directory, { recursive: true });
  const db = new DatabaseSync(join(directory, "tree.sqlite"));
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS ornaments (
      id INTEGER PRIMARY KEY, shape TEXT NOT NULL, color TEXT NOT NULL,
      nickname TEXT NOT NULL, memo TEXT NOT NULL, createdAt INTEGER NOT NULL
    );
  `);
  const insert = db.prepare(`
    INSERT INTO ornaments (shape, color, nickname, memo, createdAt)
    VALUES (?, ?, ?, ?, ?) RETURNING *
  `);
  const add = ({ shape, color, nickname, memo }: Draft) =>
    insert.get(shape, color, nickname, memo, Date.now()) as Ornament;

  db.exec("BEGIN IMMEDIATE");
  try {
    if (!db.prepare("SELECT 1 FROM ornaments LIMIT 1").get()) {
      for (const [shape, color, nickname, memo] of greetings) {
        add({ shape, color, nickname, memo });
      }
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return {
    add,
    list(page: number): TreePage {
      const rows = db.prepare("SELECT * FROM ornaments ORDER BY id DESC LIMIT ? OFFSET ?")
        .all(capacity, page * capacity) as Ornament[];
      const total = Number(db.prepare("SELECT count(*) AS total FROM ornaments").get()?.total);
      return { items: rows, total };
    },
    close: () => db.close(),
  };
}

let store: ReturnType<typeof openStore> | undefined;
export function treeStore() {
  return store ??= openStore(process.env.TREE_DATA_DIR || join(process.cwd(), ".data"));
}
