# CommitReceipt — PRD

> Supabase Builder Day Seoul (2026-12-10). 빌드 19:28–20:58 KST. **20:58 전에 제출 필수.**
> 목표: 행사장 투표 상위 3 → 무대 데모 → 서울 우승.

## 1. 한 줄 정의
GitHub 아이디를 넣으면 실제 커밋 기록을 **한국 편의점 감열지 영수증**으로 출력하고, 출력된 영수증이 행사장 공용 **"주문서 레일"**에 실시간으로 걸리는 웹앱.

## 2. 왜 이기는가
- 투표자(=바쁜 참가자)가 5초 안에 자기 진짜 데이터로 웃긴 결과를 얻는다 → 스크린샷 공유.
- 무대 데모: 심사위원 GitHub 아이디를 즉석 출력.
- 심사 기준(작동하는가 / 친구에게 보여주고 싶은가 / 몇 초에 이해되는가) 정조준.
- LLM 없음 → 지연·키 리스크 낮음.

## 3. 사용자 흐름
1. 첫 화면: 큰 입력창 "GitHub username" + [PRINT 🧾] 버튼. 아래에 Live 레일.
2. 입력 → 영수증이 프린터에서 위→아래로 "인쇄"되는 애니메이션.
3. 영수증 아래: [Copy link] (`/?u=login`), [Print another].
4. `/?u=login` 으로 열면 자동 출력.
5. 레일: 최근 영수증 20개(미니 카드: 아바타·login·TOTAL). 새 영수증은 Realtime INSERT로 즉시 맨 앞에 슬라이드 인. 클릭하면 그 영수증 표시.

## 4. 영수증 내용 (lib/receipt.ts 구현됨)
- 헤더: "SEOUL BUILDER DAY 편의점 · 강남파이낸스점", 영수증 번호, 출력 시각(KST), CASHIER: @login
- 품목(커밋 첫 줄 키워드 → 메뉴, 원화 가격): Fix 볶음밥, WIP 김밥, Typo 떡볶이, Revert 라면, Merge 비빔밥, Final_final 소주, Please work 기도, asdf 아메리카노, AI 공기밥, 새벽 야식(00–05 KST), 주말 출근 수당, 기본 커밋
- SUBTOTAL / VAT(Vibe Added Tax) 10% / **TOTAL**
- 하단: 총 커밋 수, 주력 언어, "Worst commit message" (가장 짧은 메시지), CSS 바코드, "감사합니다 · Thank you for shipping"
- 스타일: 흰 감열지, 모노스페이스, 지그재그 잘린 아래 끝, 약간의 회전/그림자. 배경은 어두운 색. 모바일 우선.

## 5. 기술 구조
- Next.js 16 (App Router, TS, Tailwind 4) — `D:/project/commit-receipt`. **이 Next 버전은 API가 바뀌었을 수 있으니 `node_modules/next/dist/docs/` 확인 (AGENTS.md 참고).**
- `app/api/receipt/route.ts` (구현됨, 미검증): GitHub API 서버 호출(`GITHUB_TOKEN`, 행사장 공유 IP라 토큰 필수) → `/users/:u`, `/search/commits?q=author:u`, `/users/:u/repos` → buildReceipt → Supabase insert. 같은 login 10분 캐시.
- `lib/supabase.ts` (구현됨): env 없으면 null → Supabase 없이도 로컬 동작.
- Supabase: Database(`receipts` 테이블) + Realtime(레일). **규칙상 Supabase 실제 사용 필수**.
- 배포: Vercel. env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GITHUB_TOKEN` (`gh auth token` 값).

### Supabase SQL (사용자가 SQL Editor에서 실행)
```sql
create table receipts (
  id bigint generated always as identity primary key,
  login text not null,
  data jsonb not null,
  created_at timestamptz default now()
);
alter table receipts enable row level security;
create policy "read all" on receipts for select using (true);
create policy "insert all" on receipts for insert with check (true);
alter publication supabase_realtime add table receipts;
```

## 6. 현재 상태 (19:50 기준)
- [x] Next.js 스캐폴드, `@supabase/supabase-js` 설치
- [x] 공개 저장소 https://github.com/dev-len/commit-receipt (main push 완료, gh CLI 로그인: dev-len)
- [x] `lib/receipt.ts`, `lib/supabase.ts`, `app/api/receipt/route.ts` 작성 (커밋 안 됨, 빌드 미검증)
- [ ] 메인 UI (`app/page.tsx`): 입력, 영수증 컴포넌트, 레일
- [ ] layout: title "CommitReceipt — your GitHub commits, printed", description, 아이콘(`app/icon.svg` 🧾), lang
- [ ] 로컬 `npm run build` 통과 + `GITHUB_TOKEN=$(gh auth token) npm run dev` 로 실제 아이디 확인
- [ ] Supabase 연결 + Realtime 레일 확인
- [ ] Vercel 배포 (`npx vercel`), env 설정, 공개 HTTPS URL 확인
- [ ] 제출 (사용자가 https://supabase.com/builderday/city/seoul 에서 repo + URL)

## 7. 사용자가 해야 할 일 (오케스트레이터가 사용자에게 요청·확인할 것)
1. Supabase 대시보드에서 새 프로젝트 생성(리전 Seoul) → **Project URL, anon(publishable) key** 전달.
2. SQL Editor에서 5절 SQL 실행.
3. `npx vercel login` (브라우저 로그인) — 사용자가 직접.
4. builderday 서울 페이지에서 Supabase 계정으로 로그인 후 최종 제출.

## 8. 일정 (KST)
| 시각 | 목표 |
|---|---|
| ~20:10 | UI + API 로컬 동작, 빌드 통과, 커밋 |
| ~20:20 | Supabase 연결, Vercel 1차 배포 → **바로 제출** (투표가 0분부터 쌓임) |
| ~20:45 | 레일 애니메이션, 인쇄 효과, 모바일 다듬기, 공유 링크 |
| 20:50 | 동결. 데모 리허설 |

## 9. 규칙 (위반 시 실격)
- 오늘 새로 작성한 코드만. 템플릿·이전 코드 금지(공개 라이브러리 OK).
- **기능 단위로 자주 커밋·push** (커밋 2~3개면 자동 플래그).
- 제출 시 사이트의 title·description·icon이 미리보기로 고정 → **제출 전 반드시 설정**.
- 제출은 1회. 재제출 시 표 0으로 초기화.
- 공개 HTTPS URL (localhost 불가), 공개 repo.

## 10. 범위 밖
로그인, LLM, 이미지 저장(Storage), 다국어 전환.
