# RoutePick

여행 콘텐츠 아카이브 서비스. React(Vite) + Vercel Serverless + Superhuman Docs(구 Coda) DB.

```
브라우저 ─ /api/data ──▶ Vercel Function ──▶ Superhuman Docs API (토큰은 서버에만 존재)
         └ /api/download ▶ (다운로드 기록 저장 + download_count 갱신)
```

## 1. Superhuman Docs 준비
1. 테이블 6개를 만든다: `creators`, `travels`, `travel_schedules`, `places`, `tags`, `download_histories`
   (테이블 이름·컬럼 이름은 명세와 **동일하게**, 첫 번째(표시) 컬럼은 각각 `name`/`title`/`label`/`name`/`name`/`label`).
2. **Relation 컬럼은 표시 이름으로 매칭**하므로 `creators.name`, `travels.title`, `places.name`, `tags.name`은 중복 없이 유지한다.
3. 계정 설정 → API settings 에서 토큰 발급 (다운로드 기록을 쓰려면 문서 **편집 권한**이 있는 계정으로).
4. 문서 URL `https://coda.io/d/제목_dAbCdEfGh` 에서 `_d` 뒤의 `AbCdEfGh` 가 `CODA_DOC_ID`.

## 2. 로컬 실행
```bash
npm install
npm run dev            # 화면만 (Mock 데이터)
cp .env.example .env   # 토큰/문서ID 입력
npx vercel dev         # /api 포함 전체 실행 (Superhuman Docs 연동)
```

## 3. Vercel 배포
1. GitHub에 push 후 vercel.com → Add New Project → 저장소 Import (Framework: Vite 자동 인식)
2. Settings → Environment Variables 에 `CODA_API_TOKEN`, `CODA_DOC_ID` 등록
3. Deploy. (CLI: `npx vercel --prod`)

## 동작 메모
- `/api/data` 는 5분 캐시(s-maxage=300)로 Superhuman Docs API 호출 제한을 보호한다. 문서 수정이 바로 안 보이면 잠시 기다릴 것.
- Excel: SheetJS로 .xlsx 생성. PDF: 인쇄 창 → 'PDF로 저장' (한글 폰트 문제 없음).
- 다운로드 시 `download_histories` 에 행 추가 + `travels.download_count` +1 (서버 갱신).
- 즐겨찾기/조회수는 현재 브라우저 localStorage. 로그인 추가 시 `users`, `favorites` 테이블 생성 후 이전.
- `/api/download` 는 공개 엔드포인트이므로 운영 시 rate limit 또는 인증을 추가할 것.
