// data/events.jsonl을 읽어 그룹별 지표를 계산하고 두 비율 z검정을 한다.
// 실행: node scripts/ab-sim/analyze.mjs
// 출력: 콘솔 표, data/summary.csv
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(import.meta.url), '../../..');
const events = readFileSync(join(root, 'data/events.jsonl'), 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line));

// 표준정규분포 누적분포함수 (Abramowitz-Stegun 7.1.26 근사)
function normalCdf(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const poly =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

// 두 비율 z검정 (합동 비율, 양측)
function twoProportionTest(x1, n1, x2, n2) {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const pooled = (x1 + x2) / (n1 + n2);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
  if (se === 0) {
    return { diff: p2 - p1, z: 0, p: 1 };
  }
  const z = (p2 - p1) / se;
  return { diff: p2 - p1, z, p: 2 * (1 - normalCdf(Math.abs(z))) };
}

// Mann-Whitney U 검정 (정규 근사, 동순위 보정, 양측). 사전 설계에 없던 탐색적 분석용
function mannWhitney(xs, ys) {
  const all = [...xs.map((v) => ({ v, g: 0 })), ...ys.map((v) => ({ v, g: 1 }))].sort(
    (a, b) => a.v - b.v,
  );
  const ranks = new Array(all.length);
  let tieTerm = 0;
  for (let i = 0; i < all.length; ) {
    let j = i;
    while (j + 1 < all.length && all[j + 1].v === all[i].v) j += 1;
    const t = j - i + 1;
    for (let k = i; k <= j; k += 1) ranks[k] = (i + j) / 2 + 1;
    tieTerm += t ** 3 - t;
    i = j + 1;
  }
  const n1 = xs.length;
  const n2 = ys.length;
  const r1 = all.reduce((s, item, i) => (item.g === 0 ? s + ranks[i] : s), 0);
  const u = r1 - (n1 * (n1 + 1)) / 2;
  const n = n1 + n2;
  const sd = Math.sqrt(((n1 * n2) / 12) * (n + 1 - tieTerm / (n * (n - 1))));
  const z = (u - (n1 * n2) / 2) / sd;
  return { u, z, p: 2 * (1 - normalCdf(Math.abs(z))) };
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const exposures = events.filter((e) => e.type === 'exposure');
const firstSelect = new Map();
for (const e of events.filter((e) => e.type === 'library_select')) {
  const prev = firstSelect.get(e.exposureId);
  if (!prev || e.msSinceExposure < prev.msSinceExposure) {
    firstSelect.set(e.exposureId, e);
  }
}

function stats(variant) {
  const group = exposures.filter((e) => e.variant === variant);
  const selected = group.map((e) => firstSelect.get(e.exposureId)).filter(Boolean);
  const totalLibraries = group.reduce((s, e) => s + e.resultCount + e.failedCount, 0);
  const failedLibraries = group.reduce((s, e) => s + e.failedCount, 0);
  // 정렬 효과가 거의 없는 노출(근사): 대출 가능이 0곳이거나 전부 대출 가능
  const identical = group.filter(
    (e) => e.availableCount === 0 || e.availableCount === e.resultCount,
  ).length;
  return {
    variant,
    users: new Set(group.map((e) => e.userId)).size,
    exposures: group.length,
    identical,
    selected: selected.length,
    selectRate: selected.length / group.length,
    seconds: selected.map((s) => s.msSinceExposure / 1000),
    medianSeconds: median(selected.map((s) => s.msSinceExposure / 1000)),
    availableSelected: selected.filter((s) => s.loanStatus === 'available').length,
    availableSelectRate:
      selected.filter((s) => s.loanStatus === 'available').length / selected.length,
    firstRankSelected: selected.filter((s) => s.rank === 1).length,
    failedRate: failedLibraries / totalLibraries,
  };
}

const a = stats('A');
const b = stats('B');
const selectTest = twoProportionTest(a.selected, a.exposures, b.selected, b.exposures);
const availableTest = twoProportionTest(
  a.availableSelected, a.selected, b.availableSelected, b.selected,
);
const timeTest = mannWhitney(a.seconds, b.seconds);

// 보정 분석: 책(isbn13)별로 층을 나눈 Cochran-Mantel-Haenszel 검정 (연속성 보정 없음)
// 세션마다 책이 정해지고 그룹은 사용자 ID로 배정되므로, 책 구성이 그룹 간에 기울 수 있다.
function cmhTest() {
  let sumDiff = 0;
  let sumVar = 0;
  let orNum = 0;
  let orDen = 0;
  const strata = [];
  for (const isbn of new Set(exposures.map((e) => e.isbn13))) {
    const cell = (variant, picked) =>
      exposures.filter(
        (e) => e.isbn13 === isbn && e.variant === variant &&
          firstSelect.has(e.exposureId) === picked,
      ).length;
    const bSel = cell('B', true);
    const bNo = cell('B', false);
    const aSel = cell('A', true);
    const aNo = cell('A', false);
    const n1 = bSel + bNo;
    const n0 = aSel + aNo;
    const m1 = bSel + aSel;
    const m0 = bNo + aNo;
    const t = n1 + n0;
    strata.push({ isbn, aSel, aTotal: n0, bSel, bTotal: n1 });
    if (t < 2 || n1 === 0 || n0 === 0) continue;
    sumDiff += bSel - (n1 * m1) / t;
    sumVar += (n1 * n0 * m1 * m0) / (t * t * (t - 1));
    orNum += (bSel * aNo) / t;
    orDen += (bNo * aSel) / t;
  }
  const chi2 = sumVar > 0 ? (sumDiff * sumDiff) / sumVar : 0;
  return {
    chi2,
    p: 2 * (1 - normalCdf(Math.sqrt(chi2))),
    oddsRatio: orDen > 0 ? orNum / orDen : null,
    strata,
  };
}
const cmh = cmhTest();

const pct = (v) => `${(v * 100).toFixed(1)}%`;
const pp = (v) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%p`;
const fmtP = (p) => (p < 0.001 ? '< 0.001' : p.toFixed(3));

const rows = [
  ['지표', 'A (현재 순서)', 'B (대출 가능 먼저)', '차이 (B-A)', 'p-value'],
  ['노출 수 (사용자 수)', `${a.exposures} (${a.users})`, `${b.exposures} (${b.users})`, '', ''],
  ['도서관 선택률', `${pct(a.selectRate)} (${a.selected}/${a.exposures})`, `${pct(b.selectRate)} (${b.selected}/${b.exposures})`, pp(selectTest.diff), fmtP(selectTest.p)],
  ['선택까지 걸린 시간 (중앙값)', `${a.medianSeconds}초`, `${b.medianSeconds}초`, `${(b.medianSeconds - a.medianSeconds).toFixed(1)}초`, `${fmtP(timeTest.p)} (탐색적)`],
  ['대출 가능 도서관 선택 비율', `${pct(a.availableSelectRate)} (${a.availableSelected}/${a.selected})`, `${pct(b.availableSelectRate)} (${b.availableSelected}/${b.selected})`, pp(availableTest.diff), fmtP(availableTest.p)],
  ['첫 번째 카드를 고른 비율', `${pct(a.firstRankSelected / a.selected)}`, `${pct(b.firstRankSelected / b.selected)}`, '', '-'],
  ['대출 상태 조회 실패율 (가드레일)', pct(a.failedRate), pct(b.failedRate), pp(b.failedRate - a.failedRate), '-'],
  ['대출 가능 0곳 또는 전부인 노출 (정렬 효과 작음)', `${a.identical}`, `${b.identical}`, '', ''],
];

console.log(rows.map((r) => `| ${r.join(' | ')} |`).join('\n').replace(/^(\|[^\n]+\|)\n/, `$1\n|${'---|'.repeat(5)}\n`));
console.log(`\n도서관 선택률 z = ${selectTest.z.toFixed(3)}, 대출 가능 선택 비율 z = ${availableTest.z.toFixed(3)}`);
console.log(`선택 시간 Mann-Whitney U = ${timeTest.u}, z = ${timeTest.z.toFixed(3)} (탐색적, 사전 설계에 없음)`);
console.log(`\n보정 분석: 책별 층화 CMH 검정 (도서관 선택률)`);
console.log(`χ² = ${cmh.chi2.toFixed(3)}, p = ${fmtP(cmh.p)}, 공통 오즈비(B/A) = ${cmh.oddsRatio?.toFixed(2)}`);
console.log('| isbn13 | A 선택/노출 | B 선택/노출 |\n|---|---|---|');
for (const s of cmh.strata) console.log(`| ${s.isbn} | ${s.aSel}/${s.aTotal} | ${s.bSel}/${s.bTotal} |`);

const csv = [
  'variant,users,exposures,selected,select_rate,median_seconds,available_selected,available_select_rate,first_rank_selected,failed_rate,identical_screens',
  ...[a, b].map((s) =>
    [s.variant, s.users, s.exposures, s.selected, s.selectRate.toFixed(4), s.medianSeconds,
      s.availableSelected, s.availableSelectRate.toFixed(4), s.firstRankSelected,
      s.failedRate.toFixed(4), s.identical].join(','),
  ),
  '',
  `# select_rate two-proportion z-test: diff=${selectTest.diff.toFixed(4)}, z=${selectTest.z.toFixed(4)}, p=${selectTest.p.toFixed(4)}`,
  `# select_rate CMH stratified by isbn13 (adjusted): chi2=${cmh.chi2.toFixed(4)}, p=${cmh.p.toFixed(4)}, OR=${cmh.oddsRatio?.toFixed(4)}`,
  `# seconds Mann-Whitney U (exploratory): U=${timeTest.u}, z=${timeTest.z.toFixed(4)}, p=${timeTest.p.toFixed(4)}`,
  `# available_select_rate two-proportion z-test: diff=${availableTest.diff.toFixed(4)}, z=${availableTest.z.toFixed(4)}, p=${availableTest.p.toFixed(4)}`,
].join('\n');
writeFileSync(join(root, 'data/summary.csv'), `${csv}\n`);
console.log('\ndata/summary.csv 저장');
