// 검사 응답 -> 지표 점수 계산. 순수 함수라 Deno/Node 어디서든 테스트 가능.

export type Indicator = {
  key: string;
  name_ko: string;
  low_label: string;
  high_label: string;
  derived_from: string | null;
};

export type Question = {
  id: number;
  kind: "likert" | "choice";
  indicator_key: string | null;
  pref_key: string | null;
  reverse: boolean;
  weight: number;
};

export type Answer = { question_id: number; value: number | string; ms?: number };

export type ScoreResult = {
  scores: Record<string, number>;
  preferences: Record<string, string>;
  reliability: "ok" | "low";
};

export function computeScores(
  indicators: Indicator[],
  questions: Question[],
  answers: Answer[],
  opts: { minMsPerQuestion: number },
): ScoreResult {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const sums: Record<string, { total: number; weight: number }> = {};
  const preferences: Record<string, string> = {};
  const likertValues: number[] = [];
  let msTotal = 0;
  let msCount = 0;

  for (const a of answers) {
    const q = byId.get(a.question_id);
    if (!q) continue;
    if (typeof a.ms === "number") {
      msTotal += a.ms;
      msCount++;
    }
    if (q.kind === "choice") {
      if (q.pref_key && typeof a.value === "string") preferences[q.pref_key] = a.value;
      continue;
    }
    const raw = Number(a.value);
    if (!q.indicator_key || !Number.isFinite(raw) || raw < 1 || raw > 5) continue;
    likertValues.push(raw);
    const v = q.reverse ? 6 - raw : raw;
    const w = Number(q.weight) || 0;
    const s = (sums[q.indicator_key] ??= { total: 0, weight: 0 });
    s.total += v * w;
    s.weight += w;
  }

  const scores: Record<string, number> = {};
  for (const ind of indicators) {
    if (ind.derived_from) continue;
    const s = sums[ind.key];
    // 응답이 없으면 평균(50)으로 둔다
    scores[ind.key] = s && s.weight > 0 ? Math.round(((s.total / s.weight - 1) / 4) * 100) : 50;
  }
  for (const ind of indicators) {
    if (ind.derived_from) scores[ind.key] = scores[ind.derived_from] ?? 50;
  }

  const allSame = likertValues.length >= 5 && likertValues.every((v) => v === likertValues[0]);
  const tooFast = msCount > 0 && msTotal / msCount < opts.minMsPerQuestion;
  return { scores, preferences, reliability: allSame || tooFast ? "low" : "ok" };
}

// 프롬프트용으로 점수를 읽기 쉬운 줄로 만든다. 예: "외향성(차분한↔활발한): 72 → 활발한 쪽"
export function describeScores(
  indicators: Indicator[],
  scores: Record<string, number>,
  balanced: [number, number],
): string {
  return indicators
    .map((ind) => {
      const v = scores[ind.key] ?? 50;
      const lean =
        v < balanced[0] ? `${ind.low_label} 쪽` : v > balanced[1] ? `${ind.high_label} 쪽` : "균형형";
      return `- ${ind.name_ko}(${ind.low_label}↔${ind.high_label}): ${v} → ${lean}`;
    })
    .join("\n");
}

// {{key}} 자리표시자를 채운다. 없는 키는 빈 문자열.
export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? "");
}
