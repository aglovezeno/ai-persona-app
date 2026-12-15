import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import Dashboard from './pages/Dashboard';
import TableEditor from './pages/TableEditor';
import Prompts from './pages/Prompts';
import Settings from './pages/Settings';
import Users from './pages/Users';
import { indicatorConfig, questionConfig, scenarioConfig } from './pages/configs';

const PAGES = {
  dashboard: '대시보드',
  questions: '검사 문항',
  scenarios: '말투 학습 상황',
  indicators: '심리 지표',
  prompts: 'AI 프롬프트',
  settings: '설정',
  users: '사용자·대화',
} as const;
type PageKey = keyof typeof PAGES;

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [page, setPage] = useState<PageKey>('dashboard');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return setIsAdmin(null);
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(Boolean(data)));
  }, [session]);

  if (!session) return <Login />;
  if (isAdmin === null) return <p className="login">확인 중...</p>;
  if (!isAdmin) {
    return (
      <div className="login stack">
        <h2>관리자 권한이 없어요</h2>
        <p className="muted">
          이 계정({session.user.email})의 ID를 admins 테이블에 추가해야 해요. README의 "관리자 등록"을 참고하세요.
        </p>
        <code style={{ fontSize: 12 }}>{session.user.id}</code>
        <button onClick={() => supabase.auth.signOut()}>로그아웃</button>
      </div>
    );
  }

  return (
    <div className="layout">
      <nav className="nav">
        <h1>AI 페르소나 백오피스</h1>
        {(Object.keys(PAGES) as PageKey[]).map((k) => (
          <button key={k} className={k === page ? 'active' : ''} onClick={() => setPage(k)}>
            {PAGES[k]}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button onClick={() => supabase.auth.signOut()}>로그아웃</button>
      </nav>
      <main className="main">
        {page === 'dashboard' && <Dashboard />}
        {page === 'questions' && <TableEditor config={questionConfig} />}
        {page === 'scenarios' && <TableEditor config={scenarioConfig} />}
        {page === 'indicators' && <TableEditor config={indicatorConfig} />}
        {page === 'prompts' && <Prompts />}
        {page === 'settings' && <Settings />}
        {page === 'users' && <Users />}
      </main>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  return (
    <form
      className="login stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        setError(error ? '로그인에 실패했어요. 이메일과 비밀번호를 확인해 주세요.' : '');
      }}>
      <h2>백오피스 로그인</h2>
      <input placeholder="이메일" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input placeholder="비밀번호" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <button className="primary" type="submit">
        로그인
      </button>
    </form>
  );
}
