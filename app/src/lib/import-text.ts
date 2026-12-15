// 내 글 가져오기: 카톡 내보내기/SNS 글을 휴대폰 안에서 파싱한다.
// 상대방 메시지는 서버로 보내지 않고, 본인 메시지도 개인정보를 지운 뒤 보낸다.

export type ParsedChat = {
  kind: 'kakao' | 'plain';
  speakers: { name: string; count: number }[];
  messages: { speaker: string; text: string }[];
};

// 모바일: "2024. 1. 5. 오후 3:21, 홍길동 : 안녕" / "2024년 1월 5일 오후 3:21, 홍길동 : 안녕"
const MOBILE = /^\d{4}[.년]\s*\d{1,2}[.월]\s*\d{1,2}[.일]?\.?\s*(?:오전|오후)\s*\d{1,2}:\d{2},\s*(.+?)\s:\s(.*)$/;
// PC: "[홍길동] [오후 3:21] 안녕"
const PC = /^\[(.+?)\]\s\[(?:오전|오후)\s\d{1,2}:\d{2}\]\s(.*)$/;
// 날짜 구분선, 입장/퇴장 같은 시스템 줄
const SYSTEM_LINE = /^(-{3,}|\d{4}년 \d{1,2}월 \d{1,2}일 .요일|저장한 날짜|.+님과 카카오톡 대화|.+님이 (들어왔|나갔)습니다)/;
const MEDIA = /^(사진|동영상|이모티콘|파일|음성메시지|삭제된 메시지입니다\.?|사진 \d+장|<사진 읽지 않음>|<동영상 읽지 않음>|\(이모티콘\))$/;

export function parseImport(raw: string): ParsedChat {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');
  const messages: { speaker: string; text: string }[] = [];
  let kakaoLines = 0;

  for (const line of lines) {
    const m = line.match(MOBILE) ?? line.match(PC);
    if (m) {
      kakaoLines++;
      messages.push({ speaker: m[1].trim(), text: m[2] });
    } else if (SYSTEM_LINE.test(line.trim()) || !line.trim()) {
      continue;
    } else if (kakaoLines > 0 && messages.length) {
      // 여러 줄 메시지의 이어지는 줄
      messages[messages.length - 1].text += '\n' + line;
    }
  }

  if (kakaoLines >= 3) {
    const clean = messages.filter((m) => !MEDIA.test(m.text.trim()));
    const counts = new Map<string, number>();
    for (const m of clean) counts.set(m.speaker, (counts.get(m.speaker) ?? 0) + 1);
    return {
      kind: 'kakao',
      speakers: [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      messages: clean,
    };
  }

  // 카톡 형식이 아니면 SNS 글 등 본인 글로 보고 문단/줄 단위로 나눈다
  const plain = raw
    .split(/\n{2,}|\n/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  return { kind: 'plain', speakers: [{ name: '나', count: plain.length }], messages: plain.map((text) => ({ speaker: '나', text })) };
}

export function maskPersonalInfo(text: string): string {
  return text
    .replace(/https?:\/\/\S+|www\.\S+/gi, '[링크]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[이메일]')
    .replace(/01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/g, '[전화번호]')
    .replace(/\d{6,}/g, '[숫자]');
}

// 본인 메시지만 골라 최근 것부터 최대 limit 개
export function ownMessages(parsed: ParsedChat, speaker: string, limit = 300): string[] {
  return parsed.messages
    .filter((m) => m.speaker === speaker)
    .map((m) => maskPersonalInfo(m.text.trim()))
    .filter((t) => t.length > 0 && t.length <= 500)
    .slice(-limit);
}
