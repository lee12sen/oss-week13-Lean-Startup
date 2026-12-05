// A/B 시뮬레이션 세션을 만든다.
// 그룹 배정과 정렬은 booksmap의 실제 실험 코드(src/experiments/library-sort.ts)를 불러 쓴다.
//
// 실행: node --experimental-strip-types scripts/ab-sim/generate-sessions.mjs [booksmap 경로]
//   booksmap 경로 기본값: ../booksmap
//
// 출력
//   data/sim/sessions/P01.json ...  페르소나 에이전트에게 주는 화면 정보 (그룹은 숨김)
//   data/sim/assignments.json       세션별 그룹과 표시 순서 (이벤트 재생·분석용)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(import.meta.url), '../../..');
const booksmapDir = resolve(process.argv[2] ?? join(root, '..', 'booksmap'));
// booksmap은 승자 A 배포(booksmap#47) 이후 실험 기본값이 꺼짐이다.
// 시뮬레이션은 실험이 켜진 상태를 재현해야 하므로, 모듈을 불러오기 전에 플래그를 켠다.
process.env.NEXT_PUBLIC_EXPERIMENT_ENABLED = 'true';
const { getLibrarySortVariant, sortLibraryResults } = await import(
  pathToFileURL(join(booksmapDir, 'src/experiments/library-sort.ts')).href
);

const SESSIONS_PER_PERSONA = 12;
const { scenarios } = JSON.parse(
  readFileSync(join(root, 'scripts/ab-sim/scenarios.json'), 'utf8'),
);
const { personas } = JSON.parse(
  readFileSync(join(root, 'personas/personas.json'), 'utf8'),
);

// 화면에 보이는 배지 문구 (booksmap page.tsx의 statusLabels와 같음)
const statusLabels = {
  available: '대출 가능',
  borrowed: '대출 중',
  unknown: '상태 확인 필요',
};

const outDir = join(root, 'data/sim/sessions');
mkdirSync(outDir, { recursive: true });

const assignments = [];

personas.forEach((persona, personaIndex) => {
  const sessions = [];
  for (let i = 0; i < SESSIONS_PER_PERSONA; i += 1) {
    const sessionId = `${persona.id}-s${String(i + 1).padStart(2, '0')}`;
    // 같은 페르소나라도 세션마다 다른 브라우저(익명 ID)로 접속한 것으로 본다.
    const userId = sessionId;
    // 페르소나마다 시작 위치를 달리해 10권을 돌아가며 찾는다.
    const scenario = scenarios[(personaIndex + i) % scenarios.length];
    const variant = getLibrarySortVariant(userId);
    if (!variant) {
      throw new Error(`${userId}가 실험에서 제외됐습니다. booksmap의 실험 플래그나 rollout을 확인하세요.`);
    }
    const shown = sortLibraryResults(scenario.libraries, variant);

    sessions.push({
      sessionId,
      bookTitle: scenario.bookTitle,
      failedNotice:
        scenario.failedCount > 0
          ? `${scenario.failedCount}곳의 도서관 상태를 확인하지 못했습니다. 확인된 결과를 먼저 표시합니다.`
          : null,
      libraries: shown.map((library, index) => ({
        rank: index + 1,
        libraryName: library.libraryName,
        address: library.address,
        badge: statusLabels[library.loanStatus],
      })),
    });

    assignments.push({
      sessionId,
      personaId: persona.id,
      userId,
      variant,
      scenarioId: scenario.id,
      isbn13: scenario.isbn13,
      failedCount: scenario.failedCount,
      shown: shown.map((library) => ({
        libraryId: library.libraryId,
        loanStatus: library.loanStatus,
      })),
    });
  }

  writeFileSync(
    join(outDir, `${persona.id}.json`),
    `${JSON.stringify({ personaId: persona.id, sessions }, null, 2)}\n`,
  );
});

writeFileSync(
  join(root, 'data/sim/assignments.json'),
  `${JSON.stringify(assignments, null, 2)}\n`,
);

const count = (v) => assignments.filter((a) => a.variant === v).length;
console.log(
  `세션 ${assignments.length}개 생성: A ${count('A')}, B ${count('B')}, 실험 제외 ${count(null)}`,
);
