import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase';

type Template = { id: number; key: string; version: number; content: string; note: string; active: boolean; created_at: string };

const KEYS = {
  persona_card: {
    title: '페르소나 카드 생성',
    help: '검사 결과로 이름, 요약, 강점, 말투 프로필을 만드는 지시문. 쓸 수 있는 자리표시자: {{nickname}} {{scores}} {{preferences}} {{samples}} {{voice_stats}} {{imported}}',
  },
  chat_system: {
    title: '대화 AI 성격 지시문',
    help: '나를 닮은 AI가 대화할 때 따르는 지시문. 바꾸면 새로 만들어지는 페르소나부터 적용돼요. 자리표시자: {{nickname}} {{persona_name}} {{summary}} {{in_relationships}} {{under_stress}} {{strengths}} {{speech_level}} {{sentence_length}} {{emoji}} {{endings}} {{fillers}} {{catchphrases}}',
  },
} as const;

export default function Prompts() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [key, setKey] = useState<keyof typeof KEYS>('persona_card');
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase.from('prompt_templates').select('*').order('version', { ascending: false });
    setTemplates(data ?? []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const list = templates.filter((t) => t.key === key);
  const active = list.find((t) => t.active);
  useEffect(() => {
    setDraft(active?.content ?? '');
    setNote('');
  }, [key, active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveVersion(activate: boolean) {
    const version = (list[0]?.version ?? 0) + 1;
    if (activate) await supabase.from('prompt_templates').update({ active: false }).eq('key', key).eq('active', true);
    const { error } = await supabase.from('prompt_templates').insert({ key, version, content: draft, note, active: activate });
    setMessage(error ? error.message : activate ? `v${version}을 만들고 바로 적용했어요.` : `v${version}을 초안으로 저장했어요.`);
    load();
  }

  async function activate(t: Template) {
    await supabase.from('prompt_templates').update({ active: false }).eq('key', key).eq('active', true);
    const { error } = await supabase.from('prompt_templates').update({ active: true }).eq('id', t.id);
    setMessage(error ? error.message : `v${t.version}으로 되돌렸어요.`);
    load();
  }

  return (
    <div className="stack">
      <h2>AI 프롬프트</h2>
      <div className="row">
        {(Object.keys(KEYS) as (keyof typeof KEYS)[]).map((k) => (
          <button key={k} className={k === key ? 'primary' : ''} onClick={() => setKey(k)}>
            {KEYS[k].title}
          </button>
        ))}
      </div>
      <p className="muted">{KEYS[key].help}</p>
      <p className="muted">현재 적용 중: {active ? `v${active.version}` : '없음'}</p>
      <textarea value={draft} onChange={(e) => setDraft(e.target.value)} style={{ minHeight: 380, fontFamily: 'monospace', fontSize: 13 }} />
      <input placeholder="변경 메모 (예: 말투를 더 짧게)" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="row">
        <button className="primary" disabled={!draft.trim() || draft === active?.content} onClick={() => saveVersion(true)}>
          새 버전으로 저장하고 적용
        </button>
        <button disabled={!draft.trim()} onClick={() => saveVersion(false)}>
          초안으로만 저장
        </button>
        <span className="muted">{message}</span>
      </div>
      <h3>버전 기록</h3>
      <table>
        <thead>
          <tr>
            <th>버전</th>
            <th>메모</th>
            <th>만든 시각</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((t) => (
            <tr key={t.id}>
              <td>v{t.version} {t.active && <span className="badge">적용 중</span>}</td>
              <td>{t.note}</td>
              <td>{new Date(t.created_at).toLocaleString('ko-KR')}</td>
              <td className="row">
                <button onClick={() => setDraft(t.content)}>불러오기</button>
                {!t.active && <button onClick={() => activate(t)}>이 버전 적용</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
