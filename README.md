# our-christmas-tree

로그인 없이 하나의 Three.js 크리스마스 트리를 꾸미는 모바일 우선 웹앱입니다. Next.js App Router, React, TypeScript, Tailwind CSS를 사용합니다.

## 실행

Node.js 22.18 이상(권장: 24)과 pnpm이 필요합니다.

```sh
pnpm install
pnpm dev
```

[localhost:3000](http://localhost:3000)에서 열거나 같은 네트워크의 휴대폰에서 개발 서버의 네트워크 주소로 접속하세요.

## 사용법

- 트리를 드래그해 돌리고, 두 손가락 또는 마우스 휠로 확대·축소합니다. 확대 후 위아래로 드래그하면 보는 높이를 바꿀 수 있습니다.
- 장식을 누르면 작성자의 메모가 열립니다. 키보드로는 트리에 포커스한 뒤 좌우 방향키와 `+`/`-`로 조작하거나 Tab으로 장식 목록에 접근할 수 있습니다.
- **내 장식 달기**에서 모양과 색을 고르고, 미리보기를 확인한 뒤 닉네임(10자)과 메모(80자)를 작성합니다. 둘 다 공개되며 HTML은 해석하지 않습니다.
- WebGL 2를 지원하지 않는 기기에서는 모델을 미리 렌더링한 배경 위에 장식의 위치를 투영합니다.
- 오른쪽 위 버튼으로 배경음을 켜고 끕니다. 장식이 50개가 되면 배경이 부드럽게 바뀌고 축하 문구가 나타납니다. 트리 홈의 **50개 연출 미리보기** 또는 `/?celebrate=1`로 그 장면을 바로 확인할 수 있습니다.

## 공동 저장

장식은 Supabase의 `public.ornaments` 테이블에 저장합니다. 닉네임, 메모, 장식 모양과 색, 트리 위의 위치, 등록 시각을 남깁니다. 로그인은 없고, 누구나 읽고 등록할 수 있습니다. 수정과 삭제는 RLS와 권한으로 막습니다. 닉네임은 10자, 메모는 80자까지이며 앱과 데이터베이스가 같이 검사합니다.

브라우저에는 `NEXT_PUBLIC_SUPABASE_URL`과 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`만 둡니다. secret 키와 service role 키는 클라이언트에 넣지 않습니다.

1. Supabase SQL Editor에서 [`supabase/schema.sql`](supabase/schema.sql)을 실행합니다.
2. [`.env.example`](.env.example)을 복사해 `.env.local`을 만들고 프로젝트 URL과 publishable 키를 넣습니다.

처음 실행하면 예시 장식 24개가 들어갑니다. 새 장식은 Realtime 구독으로 다른 화면에도 바로 보이고, 화면을 떠나면 구독을 해제합니다. 한 트리에는 최근 장식 50개까지 보이며, 트리 홈의 화살표로 이전 장식도 볼 수 있습니다.

## 검증 및 프로덕션 실행

```sh
pnpm test
pnpm lint
pnpm build
pnpm start
```
