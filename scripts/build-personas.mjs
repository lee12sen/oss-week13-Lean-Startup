// personas/personas.json 하나에서 사람이 읽는 문서와 LLM 프롬프트를 생성한다.
// 실행: node scripts/build-personas.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'personas');
const { common_instructions, personas, updated } = JSON.parse(
  readFileSync(join(dir, 'personas.json'), 'utf8'),
);

const stars = (n) => '●'.repeat(n) + '○'.repeat(5 - n);

function profile(p) {
  return [
    `- 이름: ${p.name} (${p.age}세)`,
    `- 직업: ${p.occupation}`,
    `- 사는 곳: 부산 ${p.district}`,
    `- 사용 기기: ${p.device}`,
    `- 디지털 숙련도: ${p.tech_literacy}/5`,
    `- 도서관 이용 습관: ${p.library_usage}`,
    `- 이번에 찾는 책: ${p.search_goal}`,
    `- 도서관을 고를 때 중요하게 보는 것 (순서대로): ${p.decision_priority.join(', ')}`,
    `- 행동 패턴: ${p.behavior_pattern}`,
    `- 비판 성향: ${p.critique_tendency}`,
    `- 말투: ${p.speech_style}`,
  ].join('\n');
}

// LLM 프롬프트 (ab_expectation, expected_pain_points는 연구자용 메모라 넣지 않는다)
mkdirSync(join(dir, 'prompts'), { recursive: true });
for (const p of personas) {
  const prompt = `${common_instructions}\n\n## 페르소나\n${profile(p)}\n`;
  writeFileSync(join(dir, 'prompts', `${p.id}.txt`), prompt);
}

// 사람이 읽는 문서
const md = [
  '# 페르소나 10명',
  '',
  `> 이 파일은 \`scripts/build-personas.mjs\`가 [personas.json](personas.json)에서 생성합니다. 직접 고치지 말고 JSON을 고친 뒤 다시 실행하세요. (기준일: ${updated})`,
  '',
  '사용성 테스트(과제 1)와 A/B 시뮬레이션 트래픽(과제 2)에 쓰는 LLM 페르소나입니다. 나이, 디지털 숙련도, 이동 수단, 도서관을 고르는 기준, 비판 성향이 서로 겹치지 않도록 구성했습니다.',
  '',
  '## 한눈에 보기',
  '',
  '| ID | 이름 | 나이 | 직업 | 지역 | 숙련도 | 가장 중요한 기준 | 비판 성향 |',
  '|---|---|---|---|---|---|---|---|',
  ...personas.map(
    (p) =>
      `| ${p.id} | ${p.name} | ${p.age} | ${p.occupation} | ${p.district.split(' ')[0]} | ${stars(p.tech_literacy)} | ${p.decision_priority[0]} | ${p.critique_tendency.split('.')[0]} |`,
  ),
  '',
  '## 상세',
  '',
  ...personas.flatMap((p) => [
    `### ${p.id} ${p.name}`,
    '',
    profile(p),
    '',
    `**예상 불편 (연구자 메모):** ${p.expected_pain_points.join(' / ')}`,
    '',
    `**A/B 예상 (연구자 메모):** ${p.ab_expectation}`,
    '',
    `**LLM 프롬프트:** [prompts/${p.id}.txt](prompts/${p.id}.txt)`,
    '',
  ]),
  '## 사용 방법',
  '',
  '1. `prompts/P0X.txt`를 LLM의 시스템 프롬프트로 넣습니다.',
  '2. MVP 화면 정보와 [docs/03](../docs/03-usability-test-plan.md)의 과제, 인터뷰 질문을 사용자 메시지로 줍니다.',
  '3. 결과를 `feedback/P0X.md`에 기록합니다.',
  '',
  '"예상 불편"과 "A/B 예상"은 테스트 결과와 비교하기 위한 연구자 메모라서 LLM 프롬프트에는 넣지 않습니다. 넣으면 LLM이 예상대로만 답하게 됩니다.',
  '',
].join('\n');

writeFileSync(join(dir, 'personas.md'), md);
console.log(`personas.md와 prompts/ ${personas.length}개를 생성했습니다.`);
