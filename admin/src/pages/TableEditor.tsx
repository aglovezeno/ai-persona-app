import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase';
import type { Field, TableConfig } from './configs';

type Row = Record<string, unknown>;

export default function TableEditor({ config }: { config: TableConfig }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [dirty, setDirty] = useState<Record<string, Row>>({});
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from(config.table).select('*').order(config.orderBy);
    if (error) return setMessage(error.message);
    setRows(data ?? []);
    setDirty({});
  }, [config]);

  useEffect(() => {
    load();
  }, [load]);

  function edit(row: Row, field: Field, value: unknown) {
    const id = String(row[config.pk]);
    const updated = { ...row, ...dirty[id], [field.key]: value };
    setDirty({ ...dirty, [id]: updated });
  }

  async function saveAll() {
    for (const row of Object.values(dirty)) {
      const patch: Row = {};
      for (const f of config.fields) if (f.key !== config.pk) patch[f.key] = row[f.key] ?? null;
      const { error } = await supabase.from(config.table).update(patch).eq(config.pk, row[config.pk]);
      if (error) return setMessage(`저장 실패: ${error.message}`);
    }
    setMessage(`${Object.keys(dirty).length}개 저장했어요. 앱에 바로 반영돼요.`);
    load();
  }

  async function addRow() {
    const { error } = await supabase.from(config.table).insert(config.newRow);
    if (error) return setMessage(error.message);
    setMessage('새 행을 추가했어요. 내용을 고치고 "사용"을 켜 주세요.');
    load();
  }

  async function remove(row: Row) {
    if (!confirm('삭제할까요? 되돌릴 수 없어요. 잠시 빼기만 하려면 "사용"을 끄세요.')) return;
    const { error } = await supabase.from(config.table).delete().eq(config.pk, row[config.pk]);
    if (error) return setMessage(error.message);
    load();
  }

  const count = Object.keys(dirty).length;
  return (
    <div className="stack">
      <div>
        <h2>{config.title}</h2>
        <p className="muted">{config.description}</p>
      </div>
      <div className="row">
        <button className="primary" disabled={!count} onClick={saveAll}>
          변경사항 저장{count ? ` (${count})` : ''}
        </button>
        {Object.keys(config.newRow).length > 0 && <button onClick={addRow}>+ 추가</button>}
        <span className="muted">{message}</span>
      </div>
      <table>
        <thead>
          <tr>
            {config.fields.map((f) => (
              <th key={f.key} style={{ width: f.width }}>
                {f.label}
              </th>
            ))}
            {config.canDelete && <th style={{ width: 60 }} />}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const row = { ...r, ...dirty[String(r[config.pk])] };
            return (
              <tr key={String(r[config.pk])}>
                {config.fields.map((f) => (
                  <td key={f.key}>
                    <Cell field={f} value={row[f.key]} readOnly={f.key === config.pk} onChange={(v) => edit(r, f, v)} />
                  </td>
                ))}
                {config.canDelete && (
                  <td>
                    <button onClick={() => remove(r)}>삭제</button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Cell({ field, value, readOnly, onChange }: { field: Field; value: unknown; readOnly: boolean; onChange: (v: unknown) => void }) {
  if (readOnly) return <code>{String(value ?? '')}</code>;
  switch (field.type) {
    case 'bool':
      return <input type="checkbox" style={{ width: 'auto' }} checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />;
    case 'number':
      return <input type="number" step="0.1" value={value == null ? '' : String(value)} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />;
    case 'select':
      return (
        <select value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
          {field.options!.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    case 'longtext':
      return <textarea value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} style={{ minHeight: 50 }} />;
    case 'json':
      return <JsonCell value={value} onChange={onChange} />;
    default:
      return <input value={String(value ?? '')} onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)} />;
  }
}

function JsonCell({ value, onChange }: { value: unknown; onChange: (v: unknown) => void }) {
  const [text, setText] = useState(value == null ? '' : JSON.stringify(value));
  const [bad, setBad] = useState(false);
  return (
    <textarea
      value={text}
      style={{ minHeight: 50, borderColor: bad ? '#c0392b' : undefined, fontFamily: 'monospace', fontSize: 12 }}
      onChange={(e) => {
        setText(e.target.value);
        if (!e.target.value.trim()) {
          setBad(false);
          return onChange(null);
        }
        try {
          onChange(JSON.parse(e.target.value));
          setBad(false);
        } catch {
          setBad(true);
        }
      }}
    />
  );
}
