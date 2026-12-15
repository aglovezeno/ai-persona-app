import { useEffect, useState } from 'react';
import { supabase } from '../supabase';

type Persona = {
  id: string;
  user_id: string;
  card: { name: string; tagline: string; summary: string };
  voice: Record<string, unknown>;
  scores: Record<string, number>;
  reliability: string;
  system_prompt: string;
  created_at: string;
  is_current: boolean;
};
type Msg = { id: number; role: string; content: string; flagged: boolean; created_at: string };
type Sample = { id: number; source: string; context: string; content: string };

export default function Users() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Persona | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [samples, setSamples] = useState<Sample[]>([]);

  useEffect(() => {
    supabase
      .from('personas')
      .select('*')
      .eq('is_current', true)
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => setPersonas(data ?? []));
    supabase
      .from('profiles')
      .select('id, nickname')
      .then(({ data }) => setNames(Object.fromEntries((data ?? []).map((p) => [p.id, p.nickname]))));
  }, []);

  useEffect(() => {
    if (!selected) return;
    supabase.from('chat_messages').select('*').eq('persona_id', selected.id).order('id').limit(500)
      .then(({ data }) => setMessages(data ?? []));
    supabase.from('voice_samples').select('*').eq('user_id', selected.user_id).order('created_at', { ascending: false })
      .then(({ data }) => setSamples(data ?? []));
  }, [selected]);

  return (
    <div className="stack">
      <h2>사용자·대화</h2>
      <p className="muted">현재 페르소나 기준 목록이에요. 개인정보이므로 운영 목적 외 열람은 피해 주세요.</p>
      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 1.4fr' : '1fr', gap: 16 }}>
        <table>
          <thead>
            <tr>
              <th>닉네임</th>
              <th>페르소나</th>
              <th>생성</th>
            </tr>
          </thead>
          <tbody>
            {personas.map((p) => (
              <tr key={p.id} onClick={() => setSelected(p)} style={{ cursor: 'pointer', background: selected?.id === p.id ? 'var(--accent-soft)' : undefined }}>
                <td>{names[p.user_id] ?? '-'}</td>
                <td>{p.card.name}</td>
                <td>{new Date(p.created_at).toLocaleDateString('ko-KR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {selected && (
          <div className="stack">
            <div className="card">
              <strong>{selected.card.name}</strong> <span className="muted">{selected.card.tagline}</span>
              <p>{selected.card.summary}</p>
              <details>
                <summary>점수</summary>
                <pre style={{ fontSize: 12 }}>{JSON.stringify(selected.scores, null, 2)}</pre>
              </details>
              <details>
                <summary>말투 프로필</summary>
                <pre style={{ fontSize: 12 }}>{JSON.stringify(selected.voice, null, 2)}</pre>
              </details>
              <details>
                <summary>대화 지시문 (system prompt)</summary>
                <pre style={{ fontSize: 12, whiteSpace: 'pre-wrap' }}>{selected.system_prompt}</pre>
              </details>
            </div>
            <h3>말투 예시 ({samples.length})</h3>
            <table>
              <thead>
                <tr>
                  <th>출처</th>
                  <th>상황</th>
                  <th>사용자 문장</th>
                </tr>
              </thead>
              <tbody>
                {samples.map((s) => (
                  <tr key={s.id}>
                    <td>{s.source === 'correction' ? <span className="badge">교정</span> : '미션'}</td>
                    <td className="muted">{s.context}</td>
                    <td>{s.content}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h3>대화 ({messages.length})</h3>
            <div className="chat">
              {messages.map((m) => (
                <div key={m.id} className={`bubble ${m.role}`} title={new Date(m.created_at).toLocaleString('ko-KR')}>
                  {m.flagged && '⚠ '}
                  {m.content}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
