# 데이터

A/B 테스트(도서관 결과 정렬) 원본 이벤트 로그와 집계 결과입니다. 모두 2026-12-05 LLM 페르소나 시뮬레이션에서 나왔습니다. ([ADR-003](../decisions/ADR-003-one-day-simulation.md))

| 파일 | 내용 |
|---|---|
| `events.jsonl` | 원본 이벤트 로그. booksmap 서버의 `/api/events`가 한 줄씩 기록 (exposure 120, library_select 96) |
| `summary.md` | `scripts/ab-sim/analyze.mjs` 출력 (지표 표, 검정 결과, 책별 표) |
| `summary.csv` | 그룹별 집계와 검정 통계량 |
| `sim/sessions/P01~P10.json` | 페르소나 에이전트에게 준 세션별 화면 (그룹은 숨김) |
| `sim/decisions/P01~P10.json` | 페르소나 에이전트가 정한 선택 (처음 누른 카드, 걸린 시간, 이유) |
| `sim/assignments.json` | 세션별 그룹과 표시 순서 |

이벤트 형식은 [docs/04](../docs/04-ab-experiment-design.md#이벤트)를 따릅니다.

## 다시 실행하기

```bash
# 1. 세션 생성 (booksmap 레포가 옆 폴더에 있어야 함)
node --experimental-strip-types scripts/ab-sim/generate-sessions.mjs
# 2. 페르소나 에이전트가 data/sim/decisions/P0X.json 작성 (docs/05 참고)
# 3. booksmap 서버를 이벤트 파일 경로를 지정해 실행
#    (booksmap 폴더에서) EXPERIMENT_EVENTS_FILE=<이 레포>/data/events.jsonl npx next start -p 3100
# 4. 이벤트 재생과 분석
node scripts/ab-sim/replay-events.mjs http://localhost:3100
node scripts/ab-sim/analyze.mjs
```
