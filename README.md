# oss-week13-Lean-Startup

[BooksMap](https://github.com/lee12sen/booksmap)(부산 공공도서관 통합 검색 서비스)을 대상으로 Lean Startup의 **Build → Measure → Learn** 사이클을 실습한 기록입니다.

- **과제 1 (MVP 구축):** 사용자 시나리오 기반 MVP를 만들고, LLM으로 만든 서로 다른 페르소나 10명에게서 사용성 피드백을 받습니다.
- **과제 2 (A/B 테스트):** Feature Flag 기반 A/B 테스트로 핵심 지표 변화를 측정합니다. 과제 조건은 2주 운영이지만, 일정 문제로 하루 동안 LLM 페르소나 시뮬레이션으로 대체했습니다 ([ADR-003](decisions/ADR-003-one-day-simulation.md)).

앱 코드는 booksmap 레포에 있고, 이 레포에는 실험 문서, 데이터, 결정 기록을 둡니다.

## 레포 구조

```
docs/
  01-problem-hypothesis.md   문제 정의와 핵심 가설
  02-mvp-scope.md            MVP 범위와 사용자 시나리오
  03-usability-test-plan.md  페르소나 사용성 테스트 계획
  04-ab-experiment-design.md A/B 실험 설계 (변형, 지표, 기간, 판정 기준)
  05-results-and-decision.md 결과 분석과 승자 결정
personas/
  personas.md                페르소나 10명 (사람이 읽는 용)
  personas.json              페르소나 10명 원본 (여기만 수정)
  prompts/P01~P10.txt        LLM 시스템 프롬프트 (생성됨)
scripts/
  build-personas.mjs         personas.json → personas.md, prompts/ 생성
  ab-sim/                    A/B 시뮬레이션 (세션 생성, 이벤트 재생, 분석)
feedback/                    페르소나별 사용성 테스트 피드백
data/                        A/B 테스트 원본 이벤트 로그와 집계 결과
decisions/                   결정 기록 (ADR)
```

## 진행 현황

### 과제 1: MVP 구축
- [x] 문제 정의, 아이디어 선정, 핵심 가설 작성 → [docs/01](docs/01-problem-hypothesis.md)
- [x] 핵심 기능만 담은 MVP 구축 (1주) → [docs/02](docs/02-mvp-scope.md)
- [x] 페르소나 10명 사용성 테스트 → [personas](personas/personas.md), [docs/03](docs/03-usability-test-plan.md), [feedback](feedback/)
- [x] 피드백 분석과 초기 가설 검증 결과 → [docs/03](docs/03-usability-test-plan.md#결과-요약)

### 과제 2: A/B 테스트
- [x] 2가지 변형(Variant) 구현 → [docs/04](docs/04-ab-experiment-design.md), [booksmap#46](https://github.com/lee12sen/booksmap/pull/46)
- [x] Feature Flag로 사용자 그룹별 노출 제어 → [booksmap#46](https://github.com/lee12sen/booksmap/pull/46)
- [x] 핵심 지표 데이터 수집 → [data](data/) (2주 대신 하루 시뮬레이션, [ADR-003](decisions/ADR-003-one-day-simulation.md))
- [x] 통계적 유의성 검증, 승자 결정과 배포 → [docs/05](docs/05-results-and-decision.md) (유의한 차이 없음, A 유지), [booksmap#47](https://github.com/lee12sen/booksmap/pull/47)

## 결정 기록

| 번호 | 결정 | 날짜 |
|---|---|---|
| [ADR-001](decisions/ADR-001-use-booksmap.md) | 실습 대상으로 새 앱 대신 BooksMap 사용 | 2026-12-05 |
| [ADR-002](decisions/ADR-002-sort-within-5-libraries.md) | B 변형은 기존 5곳 안에서 정렬만 바꿈 | 2026-12-05 |
| [ADR-003](decisions/ADR-003-one-day-simulation.md) | A/B 테스트를 2주 운영 대신 하루 시뮬레이션으로 대체 | 2026-12-05 |
| [ADR-004](decisions/ADR-004-keep-control-order.md) | 도서관 결과 정렬은 A(현재 순서) 유지 | 2026-12-05 |
