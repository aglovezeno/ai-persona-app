import { ensureSession, supabase } from './supabase';
import type { Answer, ChatMessage, Indicator, Persona, Question, Scenario } from './types';

async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  await ensureSession();
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    // 서버가 보낸 한국어 오류 문구가 있으면 그대로 보여준다
    const ctx = (error as { context?: Response }).context;
    const detail = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
    throw new Error(detail?.error ?? '서버와 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
  return data as T;
}

export async function fetchTest() {
  await ensureSession();
  const [q, s, c] = await Promise.all([
    supabase.from('questions').select('id, kind, text, options').eq('active', true).order('sort'),
    supabase.from('scenarios').select('id, situation, message').eq('active', true).order('sort'),
    supabase.from('app_settings').select('value').eq('key', 'import_consent_text').maybeSingle(),
  ]);
  if (q.error) throw q.error;
  if (s.error) throw s.error;
  return {
    questions: q.data as Question[],
    scenarios: s.data as Scenario[],
    consentText: (c.data?.value as string) ?? '',
  };
}

export async function fetchCurrentPersona(): Promise<Persona | null> {
  await ensureSession();
  const { data, error } = await supabase
    .from('personas')
    .select('id, scores, reliability, card, voice, created_at')
    .eq('is_current', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data as Persona | null;
}

export async function fetchResultExtras() {
  const [ind, set] = await Promise.all([
    supabase.from('indicators').select('key, name_ko, low_label, high_label, show_in_result').order('sort'),
    supabase.from('app_settings').select('key, value').in('key', ['disclaimer', 'balanced_range']),
  ]);
  if (ind.error) throw ind.error;
  const settings = Object.fromEntries((set.data ?? []).map((r) => [r.key, r.value]));
  return {
    indicators: ind.data as Indicator[],
    disclaimer: (settings.disclaimer as string) ?? '',
    balanced: (settings.balanced_range as [number, number]) ?? [40, 60],
  };
}

export function generatePersona(input: {
  nickname: string;
  answers: Answer[];
  voice: { scenario_id: number; content: string }[];
  imported: string[];
  import_source: 'kakao' | 'plain';
}) {
  return invoke<{ persona: Persona }>('generate-persona', input);
}

export async function fetchMessages(personaId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('id, role, content, created_at')
    .eq('persona_id', personaId)
    .order('id', { ascending: true })
    .limit(200);
  if (error) throw error;
  return data as ChatMessage[];
}

export function sendMessage(message: string) {
  return invoke<{ reply: ChatMessage; crisis_message: string | null }>('chat', { action: 'send', message });
}

export function correctMessage(messageId: number, content: string) {
  return invoke<{ ok: true }>('chat', { action: 'correct', message_id: messageId, content });
}
