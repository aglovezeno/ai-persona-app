import { computeScores, describeScores, fillTemplate } from "./scoring.ts";
import assert from "node:assert";
const inds = [
  { key: "extraversion", name_ko: "외향성", low_label: "차분한", high_label: "활발한", derived_from: null },
  { key: "jung_energy", name_ko: "에너지", low_label: "내향", high_label: "외향", derived_from: "extraversion" },
  { key: "openness", name_ko: "개방성", low_label: "현실적인", high_label: "호기심", derived_from: null },
];
const qs = [
  { id: 1, kind: "likert", indicator_key: "extraversion", pref_key: null, reverse: false, weight: 1 },
  { id: 2, kind: "likert", indicator_key: "extraversion", pref_key: null, reverse: true, weight: 1 },
  { id: 3, kind: "choice", indicator_key: null, pref_key: "speech_level", reverse: false, weight: 1 },
] as any;
const r = computeScores(inds, qs, [
  { question_id: 1, value: 5, ms: 3000 }, { question_id: 2, value: 1, ms: 3000 }, { question_id: 3, value: "banmal", ms: 2000 },
], { minMsPerQuestion: 1000 });
assert.equal(r.scores.extraversion, 100);
assert.equal(r.scores.jung_energy, 100);
assert.equal(r.scores.openness, 50);
assert.equal(r.preferences.speech_level, "banmal");
assert.equal(r.reliability, "ok");
const fast = computeScores(inds, qs, [{ question_id: 1, value: 3, ms: 200 }], { minMsPerQuestion: 1000 });
assert.equal(fast.reliability, "low");
assert.equal(fast.scores.extraversion, 50);
assert.match(describeScores(inds, r.scores, [40, 60]), /활발한 쪽/);
assert.equal(fillTemplate("안녕 {{a}}{{b}}", { a: "제노" }), "안녕 제노");
console.log("scoring tests passed");
