import { useEffect, useState } from 'react';
import { supabase } from '../supabase';

type Stat = { label: string; value: number | string };

async function count(table: string, since?: string) {
  let q = supabase.from(table).select('*', { count: 'exact', head: true });
  if (since) q = q.gte('created_at', since);
  const { count } = await q;
  return count ?? 0;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stat[]>([]);
  const [recent, setRecent] = useState<{ id: string; card: { name: string; tagline: string }; created_at: string; reliability: string }[]>([]);

  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const since = today.toISOString();
    Promise.all([
      count('profiles'),
      count('personas'),
      count('personas', since),
      count('chat_messages'),
      count('chat_messages', since),
      count('voice_samples'),
    ]).then(([users, personas, personasToday, msgs, msgsToday, voice]) =>
      setStats([
        { label: '페르소나를 만든 사용자', value: users },
        { label: '생성된 페르소나 (전체)', value: personas },
        { label: '오늘 생성', value: personasToday },
        { label: '대화 메시지 (전체)', value: msgs },
        { label: '오늘 메시지', value: msgsToday },
        { label: '말투 예시 문장', value: voice },
      ]),
    );
    supabase
      .from('personas')
      .select('id, card, created_at, reliability')
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setRecent(data ?? []));
  }, []);

  return (
    <div>
      <h2>대시보드</h2>
      <div className="cards">
        {stats.map((s) => (
          <div className="card" key={s.label}>
            <div className="muted">{s.label}</div>
            <div className="num">{s.value}</div>
          </div>
        ))}
      </div>
      <h3>최근 생성된 페르소나</h3>
      <table>
        <thead>
          <tr>
            <th>이름</th>
            <th>한 줄 요약</th>
            <th>신뢰도</th>
            <th>생성 시각</th>
          </tr>
        </thead>
        <tbody>
          {recent.map((p) => (
            <tr key={p.id}>
              <td>{p.card.name}</td>
              <td>{p.card.tagline}</td>
              <td>{p.reliability === 'low' ? <span className="badge">낮음</span> : '정상'}</td>
              <td>{new Date(p.created_at).toLocaleString('ko-KR')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
