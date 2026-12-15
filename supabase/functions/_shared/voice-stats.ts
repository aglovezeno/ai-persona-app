// 사용자가 직접 쓴 문장들의 말투 통계. 상황 미션(기준점)과 내 글(실제)을 따로 계산해 비교한다.

export type VoiceStats = {
  count: number;
  avg_length: number;          // 평균 글자 수
  short_ratio: number;         // 10자 이하 비율 (%)
  laugh_rate: number;          // ㅋㅋ/ㅎㅎ 포함 비율 (%)
  cry_rate: number;            // ㅠㅠ/ㅜㅜ 포함 비율 (%)
  emoji_rate: number;          // 이모지 포함 비율 (%)
  question_rate: number;       // 물음표 포함 비율 (%)
  exclaim_rate: number;        // 느낌표 포함 비율 (%)
  jondaetmal_ratio: number;    // 존댓말 어미 비율 (%)
  ellipsis_rate: number;       // ... 포함 비율 (%)
  top_endings: string[];       // 자주 쓰는 문장 끝 (예: "~ㅋㅋ", "~거든", "~듯")
  top_words: string[];         // 자주 쓰는 단어
};

const EMOJI = /\p{Extended_Pictographic}/u;
const JONDAET = /(요|니다|세요|습니까|죠|에요|예요)[\s.!?~ㅎㅋㅠㅜ^]*$/;
const STOPWORDS = new Set(["나", "너", "그", "이", "저", "것", "거", "좀", "진짜", "그냥", "근데", "아", "어", "응", "네"]);

function pct(n: number, total: number) {
  return total ? Math.round((n / total) * 100) : 0;
}

function topN(counts: Map<string, number>, n: number, min = 2): string[] {
  return [...counts].filter(([, c]) => c >= min).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
}

export function computeVoiceStats(texts: string[]): VoiceStats {
  const t = texts.map((s) => s.trim()).filter(Boolean);
  const n = t.length;
  const endings = new Map<string, number>();
  const words = new Map<string, number>();
  let len = 0, short = 0, laugh = 0, cry = 0, emoji = 0, q = 0, ex = 0, jon = 0, ell = 0;

  for (const s of t) {
    len += [...s].length;
    if ([...s].length <= 10) short++;
    if (/[ㅋㅎ]{2,}/.test(s)) laugh++;
    if (/[ㅠㅜ]{2,}/.test(s)) cry++;
    if (EMOJI.test(s)) emoji++;
    if (s.includes("?")) q++;
    if (s.includes("!")) ex++;
    if (s.includes("...") || s.includes("…")) ell++;
    if (JONDAET.test(s)) jon++;
    // 문장 끝 두 글자(자모 반복 제외)를 어미로 본다
    const core = s.replace(/[\s.!?~^ㅋㅎㅠㅜ\p{Extended_Pictographic}]+$/u, "");
    const tail = [...core].slice(-2).join("");
    if (tail.length === 2 && /[가-힣]{2}/.test(tail)) endings.set(`~${tail}`, (endings.get(`~${tail}`) ?? 0) + 1);
    for (const w of s.split(/[\s.,!?~]+/)) {
      if ([...w].length >= 2 && /^[가-힣]+$/.test(w) && !STOPWORDS.has(w)) words.set(w, (words.get(w) ?? 0) + 1);
    }
  }

  return {
    count: n,
    avg_length: n ? Math.round(len / n) : 0,
    short_ratio: pct(short, n),
    laugh_rate: pct(laugh, n),
    cry_rate: pct(cry, n),
    emoji_rate: pct(emoji, n),
    question_rate: pct(q, n),
    exclaim_rate: pct(ex, n),
    jondaetmal_ratio: pct(jon, n),
    ellipsis_rate: pct(ell, n),
    top_endings: topN(endings, 6),
    top_words: topN(words, 10),
  };
}

export function describeVoiceStats(label: string, s: VoiceStats): string {
  if (!s.count) return `[${label}] 없음`;
  return [
    `[${label}] 문장 ${s.count}개`,
    `- 평균 ${s.avg_length}자, 10자 이하 짧은 문장 ${s.short_ratio}%`,
    `- ㅋㅋ/ㅎㅎ ${s.laugh_rate}%, ㅠㅠ ${s.cry_rate}%, 이모지 ${s.emoji_rate}%, 말줄임(...) ${s.ellipsis_rate}%`,
    `- 질문 ${s.question_rate}%, 느낌표 ${s.exclaim_rate}%, 존댓말 ${s.jondaetmal_ratio}%`,
    `- 자주 쓰는 어미: ${s.top_endings.join(", ") || "(뚜렷하지 않음)"}`,
    `- 자주 쓰는 단어: ${s.top_words.join(", ") || "(뚜렷하지 않음)"}`,
  ].join("\n");
}
