# oss-week13-Lean-Startup

[BooksMap](https://github.com/lee12sen/booksmap)(부산 공공도서관 통합 검색 서비스)을 대상으로 Lean Startup의 **Build → Measure → Learn** 사이클을 실습한 기록입니다. 앱 코드는 booksmap 레포에 있고, 이 레포에는 **실험 문서, 데이터, 결정 기록**을 둡니다.

## 핵심 결과

| 과제 | 한 일 | 결과 |
|---|---|---|
| 과제 1: MVP 구축 | LLM 페르소나 10명으로 MVP 사용성 테스트 | H1(문제) **지지**, H2(빠른 결정)·H4(재사용 의향) **기각**. 결정을 늦춘 것은 결과 순서가 아니라 거리·운영시간 정보가 없다는 점 |
| 과제 2: A/B 테스트 | 도서관 결과 정렬: A 현재 순서 / B 대출 가능 먼저 (120세션) | 도서관 선택률 A 80.6% / B 79.3%, **p = 0.855로 차이 없음** → 사전 기준에 따라 **A 유지**, 배포 완료 |

> 과제 조건은 A/B 테스트 2주 운영이지만, 일정 문제로 2026-12-05 하루 동안 LLM 페르소나 시뮬레이션으로 대체했습니다. 이유와 원칙은 [ADR-003](decisions/ADR-003-one-day-simulation.md)에 있습니다.

## 실험 문서

| 문서 | 내용 |
|---|---|
| [01. 문제 정의와 핵심 가설](docs/01-problem-hypothesis.md) | 문제, 대상 고객, 가설 H1~H4와 성공 기준, 검증 결과 |
| [02. MVP 범위와 사용자 시나리오](docs/02-mvp-scope.md) | 대표 시나리오, MVP 기능 현황, 제외한 기능 |
| [03. 페르소나 사용성 테스트](docs/03-usability-test-plan.md) | 진행 방법, 과제와 인터뷰 질문, **결과 요약과 가설 검증** |
| [04. A/B 실험 설계](docs/04-ab-experiment-design.md) | 가설, 변형, Feature Flag, 지표, 이벤트, 판정 기준 |
| [05. 결과 분석과 승자 결정](docs/05-results-and-decision.md) | **A/B 결과, 통계 검정, 결정, 배운 점, 한계** |
| [페르소나 10명](personas/personas.md) | 나이·숙련도·이동 수단·선택 기준이 서로 다른 페르소나 정의 |

## 데이터

### 과제 1: 사용성 테스트

| 파일 | 내용 |
|---|---|
| [feedback/P01~P10.md](feedback/) | 페르소나별 과제 수행, Think-aloud, 인터뷰 답변, 발견한 문제 |
| [feedback/screen-description.md](feedback/screen-description.md) | 테스트에 쓴 MVP 화면 설명과 예시 검색 결과 |
| [personas/prompts/](personas/prompts/) | 페르소나별 LLM 시스템 프롬프트 |

### 과제 2: A/B 테스트

| 파일 | 내용 |
|---|---|
| [data/events.jsonl](data/events.jsonl) | 원본 이벤트 216건 (exposure 120, library_select 96). booksmap 서버의 `/api/events`가 기록 |
| [data/summary.md](data/summary.md) | 분석 결과 (지표 표, 검정 통계량, 책별 표) |
| [data/summary.csv](data/summary.csv) | 그룹별 집계 |
| [data/sim/](data/sim/) | 세션별 화면(`sessions/`), 페르소나의 선택과 이유(`decisions/`), 그룹 배정(`assignments.json`) |

결과를 다시 계산하려면 `node scripts/ab-sim/analyze.mjs`를 실행합니다. 전체 재실행 방법은 [data/README.md](data/README.md)에 있습니다.

## 결정 기록

| 번호 | 결정 | 날짜 |
|---|---|---|
| [ADR-001](decisions/ADR-001-use-booksmap.md) | 실습 대상으로 새 앱 대신 BooksMap 사용 | 2026-12-05 |
| [ADR-002](decisions/ADR-002-sort-within-5-libraries.md) | B 변형은 기존 5곳 안에서 정렬만 바꿈 | 2026-12-05 |
| [ADR-003](decisions/ADR-003-one-day-simulation.md) | A/B 테스트를 2주 운영 대신 하루 시뮬레이션으로 대체 | 2026-12-05 |
| [ADR-004](decisions/ADR-004-keep-control-order.md) | 도서관 결과 정렬은 A(현재 순서) 유지, 실험 플래그 기본값 끔으로 배포 | 2026-12-05 |

## 과제 체크리스트

### 과제 1: MVP 구축
- [x] 문제 정의, 아이디어 선정, 핵심 가설 작성 → [docs/01](docs/01-problem-hypothesis.md), [ADR-001](decisions/ADR-001-use-booksmap.md)
- [x] 핵심 기능만 담은 MVP 구축 → [docs/02](docs/02-mvp-scope.md), [BooksMap](https://github.com/lee12sen/booksmap)
- [x] 잠재 고객 10명 사용성 테스트 (LLM 페르소나) → [personas](personas/personas.md), [feedback](feedback/)
- [x] 피드백 수집과 초기 가설 검증 결과 분석 → [docs/03](docs/03-usability-test-plan.md#결과-요약)

### 과제 2: A/B 테스트
- [x] 2가지 변형(Variant) 구현 → [docs/04](docs/04-ab-experiment-design.md), [booksmap#46](https://github.com/lee12sen/booksmap/pull/46)
- [x] Feature Flag로 사용자 그룹별 노출 제어 → [booksmap#46](https://github.com/lee12sen/booksmap/pull/46)
- [x] 핵심 지표 데이터 수집 → [data](data/) (2주 대신 하루 시뮬레이션, [ADR-003](decisions/ADR-003-one-day-simulation.md))
- [x] 통계적 유의성 검증, 승자 결정과 배포 → [docs/05](docs/05-results-and-decision.md), [ADR-004](decisions/ADR-004-keep-control-order.md), [booksmap#47](https://github.com/lee12sen/booksmap/pull/47)

## 관련 booksmap PR

| PR | 내용 |
|---|---|
| [#46](https://github.com/lee12sen/booksmap/pull/46) | 도서관 결과 정렬 A/B 실험 (Feature Flag, B 정렬, 이벤트 로깅) |
| [#47](https://github.com/lee12sen/booksmap/pull/47) | 실험 플래그 기본값 끔 (승자 A 배포) |

## 레포 구조

```
docs/          실험 문서 (01~05)
personas/      페르소나 10명 (personas.json 원본, personas.md, prompts/)
feedback/      과제 1 사용성 테스트 결과
data/          과제 2 A/B 이벤트 로그, 분석 결과, 시뮬레이션 기록
decisions/     결정 기록 (ADR)
scripts/
  build-personas.mjs   personas.json → personas.md, prompts/ 생성
  ab-sim/              A/B 시뮬레이션 (세션 생성, 이벤트 재생, 분석)
```
