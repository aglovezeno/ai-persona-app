import { useEffect, useState } from 'react';
import { supabase } from '../supabase';

type Setting = { key: string; value: unknown; description: string };

export default function Settings() {
  const [rows, setRows] = useState<Setting[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  async function load() {
    const { data } = await supabase.from('app_settings').select('*').order('key');
    setRows(data ?? []);
    setDrafts(Object.fromEntries((data ?? []).map((r) => [r.key, JSON.stringify(r.value, null, 0)])));
  }
  useEffect(() => {
    load();
  }, []);

  async function save(key: string) {
    let value: unknown;
    try {
      value = JSON.parse(drafts[key]);
    } catch {
      return setMessage(`${key}: 형식이 올바르지 않아요. 글자는 "따옴표"로 감싸 주세요.`);
    }
    const { error } = await supabase.from('app_settings').update({ value }).eq('key', key);
    setMessage(error ? error.message : `${key} 저장했어요.`);
    load();
  }

  return (
    <div className="stack">
      <h2>설정</h2>
      <p className="muted">
        값은 JSON 형식이에요. 글자는 "따옴표", 숫자는 그대로, 목록은 [ ] 로 적어요. 저장하면 다음 요청부터 바로 반영돼요.
      </p>
      <span className="muted">{message}</span>
      <table>
        <thead>
          <tr>
            <th style={{ width: 180 }}>항목</th>
            <th>설명</th>
            <th style={{ width: '45%' }}>값</th>
            <th style={{ width: 70 }} />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td>
                <code>{r.key}</code>
              </td>
              <td className="muted">{r.description}</td>
              <td>
                <textarea
                  value={drafts[r.key] ?? ''}
                  onChange={(e) => setDrafts({ ...drafts, [r.key]: e.target.value })}
                  style={{ minHeight: 40, fontFamily: 'monospace', fontSize: 12 }}
                />
              </td>
              <td>
                <button disabled={drafts[r.key] === JSON.stringify(r.value, null, 0)} onClick={() => save(r.key)}>
                  저장
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
