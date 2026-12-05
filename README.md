# oss-week13-Lean-Startup

[BooksMap](https://github.com/lee12sen/booksmap)(부산 공공도서관 통합 검색 서비스)을 대상으로 Lean Startup의 **Build → Measure → Learn** 사이클을 실습한 기록입니다.

- **과제 1 (MVP 구축):** 사용자 시나리오 기반 MVP를 만들고, LLM으로 만든 서로 다른 페르소나 10명에게서 사용성 피드백을 받습니다.
- **과제 2 (A/B 테스트):** Feature Flag 기반 A/B 테스트를 2주간 운영해 핵심 지표 변화를 측정합니다.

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
feedback/                    페르소나별 사용성 테스트 피드백
data/                        A/B 테스트 원본 이벤트 로그와 집계 결과
decisions/                   결정 기록 (ADR)
```

## 진행 현황

### 과제 1: MVP 구축
- [ ] 문제 정의, 아이디어 선정, 핵심 가설 작성 → [docs/01](docs/01-problem-hypothesis.md)
- [ ] 핵심 기능만 담은 MVP 구축 (1주) → [docs/02](docs/02-mvp-scope.md)
- [ ] 페르소나 10명 사용성 테스트 → [personas](personas/personas.md), [docs/03](docs/03-usability-test-plan.md), [feedback](feedback/)
- [ ] 피드백 분석과 초기 가설 검증 결과 → [docs/03](docs/03-usability-test-plan.md#결과-요약)

### 과제 2: A/B 테스트
- [ ] 2가지 변형(Variant) 구현 → [docs/04](docs/04-ab-experiment-design.md), [booksmap#46](https://github.com/lee12sen/booksmap/pull/46)
- [ ] Feature Flag로 사용자 그룹별 노출 제어 → [booksmap#46](https://github.com/lee12sen/booksmap/pull/46)
- [ ] 2주간 핵심 지표 데이터 수집 → [data](data/)
- [ ] 통계적 유의성 검증, 승자 결정과 배포 → [docs/05](docs/05-results-and-decision.md)

## 결정 기록

| 번호 | 결정 | 날짜 |
|---|---|---|
| [ADR-001](decisions/ADR-001-use-booksmap.md) | 실습 대상으로 새 앱 대신 BooksMap 사용 | 2026-12-05 |
| [ADR-002](decisions/ADR-002-sort-within-5-libraries.md) | B 변형은 기존 5곳 안에서 정렬만 바꿈 | 2026-12-05 |
