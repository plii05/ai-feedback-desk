import {readFile} from 'node:fs/promises';
import {normalizeWorkspace} from '../dist/workspace.js';

const load = async path => JSON.parse(await readFile(path, 'utf8'));
const reference = await load(new URL('../eval/reference.json', import.meta.url));
const label = new Map(reference.flatMap(group => group.ids.map(id => [String(id), group])));
const reviewed = new Set([...label.entries()].filter(([, group]) => group.split === 'test').map(([id]) => id));
const pairs = (input, eligible) => {
  const result = new Set();
  for (const group of input) {
    const ids = group.filter(id => eligible.has(id)).sort();
    for (const [index, first] of ids.entries()) {
      for (const second of ids.slice(index + 1)) result.add(JSON.stringify([first, second]));
    }
  }
  return result;
};

// Strict mode retains the original all-test-issues contract and JSON array format.
const args = process.argv.slice(2);
const shared = args[0] === '--shared';
const files = shared ? args.slice(1) : args;
if (files.length < (shared ? 2 : 1)) {
  throw new Error('Usage: node scripts/compare.mjs [--shared] baseline.json structured.json');
}

const runs = [];
for (const file of files) {
  const workspace = normalizeWorkspace(await load(file));
  const present = new Set(workspace.issues.map(issue => issue.id));
  const missing = [...reviewed].filter(id => !present.has(id));
  if (!shared && missing.length) throw new Error(`${file} 缺少测试集反馈`);
  runs.push({file, workspace, present, missing});
}

const eligible = new Set([...reviewed].filter(id => runs.every(run => run.present.has(id))));
const expected = pairs(reference.map(group => group.ids.map(String)), eligible);
const results = runs.map(({file, workspace, missing}) => {
  const actual = pairs(workspace.topics.map(topic => topic.issueIds), eligible);
  const correct = [...actual].filter(pair => expected.has(pair)).length;
  const precision = actual.size ? correct / actual.size : 0;
  const recall = expected.size ? correct / expected.size : 0;
  const scored = !shared || eligible.size >= 2;
  return {
    file,
    ...(shared && {validIssues: reviewed.size - missing.length, missingIssueIds: missing, correctMatchPairs: correct}),
    precision: scored ? precision : null,
    recall: scored ? recall : null,
    f1: scored ? (correct ? 2 * correct / (actual.size + expected.size) : 0) : null,
    falseMergePairs: actual.size - correct, missedMatchPairs: expected.size - correct,
    topicsWithVerbatimEvidence: workspace.topics.filter(topic => topic.citations.length).length,
    topics: workspace.topics.length,
  };
});

if (shared) {
  const areaCounts = new Map();
  for (const id of eligible) {
    const area = label.get(id).area;
    areaCounts.set(area, (areaCounts.get(area) || 0) + 1);
  }
  const withinAreaPairs = [...areaCounts.values()].reduce((sum, count) => sum + count * (count - 1) / 2, 0);
  console.log(JSON.stringify({testIssues: reviewed.size, sharedIssues: eligible.size,
    sharedAreas: areaCounts.size, withinAreaPairs, referenceMatchPairs: expected.size, methods: results}, null, 2));
} else {
  console.log(JSON.stringify(results, null, 2));
}
