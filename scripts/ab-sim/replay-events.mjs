// 페르소나 에이전트의 선택을 booksmap 서버의 /api/events로 보낸다.
// 브라우저(booksmap src/experiments/analytics.ts)가 보내는 것과 같은 형식이다.
//
// 실행: node scripts/ab-sim/replay-events.mjs [서버 주소]
//   서버 주소 기본값: http://localhost:3100
//   서버는 EXPERIMENT_EVENTS_FILE을 이 레포의 data/events.jsonl로 지정해 띄운다.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const root = resolve(fileURLToPath(import.meta.url), '../../..');
const baseUrl = process.argv[2] ?? 'http://localhost:3100';

const assignments = JSON.parse(
  readFileSync(join(root, 'data/sim/assignments.json'), 'utf8'),
);
const decisions = new Map();
for (const personaId of new Set(assignments.map((a) => a.personaId))) {
  const file = JSON.parse(
    readFileSync(join(root, `data/sim/decisions/${personaId}.json`), 'utf8'),
  );
  for (const decision of file.decisions) {
    decisions.set(decision.sessionId, decision);
  }
}

async function send(event) {
  const response = await fetch(`${baseUrl}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...event,
      experiment: 'library-sort',
      source: 'simulation',
      timestamp: new Date().toISOString(),
    }),
  });
  if (response.status !== 204) {
    throw new Error(`${event.type} ${event.userId}: ${response.status} ${await response.text()}`);
  }
}

let exposures = 0;
let selects = 0;
for (const session of assignments) {
  const decision = decisions.get(session.sessionId);
  if (!decision) {
    throw new Error(`선택 기록이 없습니다: ${session.sessionId}`);
  }
  if (!session.variant) {
    continue; // 실험 제외 사용자는 이벤트를 남기지 않는다. (현재 rollout 100%라 없음)
  }

  const exposureId = randomUUID();
  const common = {
    exposureId,
    userId: session.userId,
    variant: session.variant,
    isbn13: session.isbn13,
  };

  await send({
    type: 'exposure',
    ...common,
    resultCount: session.shown.length,
    availableCount: session.shown.filter((l) => l.loanStatus === 'available').length,
    failedCount: session.failedCount,
  });
  exposures += 1;

  const rank = decision.selectedRank;
  if (rank === null || rank === undefined) {
    continue;
  }
  const library = session.shown[rank - 1];
  if (!library) {
    throw new Error(`${session.sessionId}: rank ${rank}에 해당하는 도서관이 없습니다.`);
  }
  await send({
    type: 'library_select',
    ...common,
    libraryId: library.libraryId,
    loanStatus: library.loanStatus,
    rank,
    via: 'list',
    msSinceExposure: Math.round(decision.seconds * 1000),
  });
  selects += 1;
}

console.log(`이벤트 전송 완료: exposure ${exposures}개, library_select ${selects}개`);
