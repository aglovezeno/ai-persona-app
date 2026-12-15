import assert from "node:assert";
import { parseImport, ownMessages, maskPersonalInfo } from "../src/lib/import-text.ts";
const kakao = `홍길동 님과 카카오톡 대화
저장한 날짜 : 2026. 12. 15. 오후 3:00

2026년 12월 1일 월요일
2026. 12. 1. 오후 3:21, 홍길동 : 안녕 ㅋㅋ
2026. 12. 1. 오후 3:22, 제노 : 오 뭐해??
2026. 12. 1. 오후 3:22, 제노 : 나 오늘 좀 피곤하다
둘째 줄
2026. 12. 1. 오후 3:23, 제노 : 사진
2026. 12. 1. 오후 3:24, 홍길동 : 내 번호 010-1234-5678`;
const p = parseImport(kakao);
assert.equal(p.kind, "kakao");
assert.deepEqual(p.speakers.map(s => s.name).sort(), ["제노", "홍길동"]);
assert.deepEqual(ownMessages(p, "제노"), ["오 뭐해??", "나 오늘 좀 피곤하다\n둘째 줄"]);
const pc = parseImport(`[제노] [오후 3:21] 하이\n[민수] [오후 3:22] ㅎㅇ\n[제노] [오후 3:23] 밥 먹었어?`);
assert.equal(pc.kind, "kakao");
assert.deepEqual(ownMessages(pc, "제노"), ["하이", "밥 먹었어?"]);
const plain = parseImport("오늘 날씨 좋다\n\n카페 와서 작업중 ☕");
assert.equal(plain.kind, "plain");
assert.equal(plain.messages.length, 2);
assert.equal(maskPersonalInfo("연락 010-1234-5678 a@b.com https://x.com 계좌 1234567890"), "연락 [전화번호] [이메일] [링크] 계좌 [숫자]");
console.log("import tests passed");
