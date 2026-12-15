-- AI 페르소나 앱 초기 스키마

-- 관리자 목록 (백오피스 접근 권한)
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text not null default '',
  created_at timestamptz not null default now()
);

-- 심리 지표 (13개). derived_from 이 있으면 다른 지표 점수에서 계산 (융 표현 축)
create table public.indicators (
  key text primary key,
  name_ko text not null,
  layer text not null,               -- big_five | jung | attachment | defense
  low_label text not null,
  high_label text not null,
  description text not null default '',
  derived_from text references public.indicators(key),
  show_in_result boolean not null default false,
  sort int not null default 0
);

create table public.questions (
  id bigint generated always as identity primary key,
  kind text not null default 'likert' check (kind in ('likert', 'choice')),
  indicator_key text references public.indicators(key),  -- likert 문항만
  pref_key text,                                          -- choice 문항: 저장할 선호 키
  text text not null,
  options jsonb,                                          -- choice 문항: [{"value":"banmal","label":"반말"}]
  reverse boolean not null default false,
  weight numeric not null default 1,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 프롬프트 템플릿 (버전 관리, key 별로 active 하나)
create table public.prompt_templates (
  id bigint generated always as identity primary key,
  key text not null check (key in ('persona_card', 'chat_system')),
  version int not null,
  content text not null,
  note text not null default '',
  active boolean not null default false,
  created_at timestamptz not null default now(),
  unique (key, version)
);
create unique index prompt_templates_one_active on public.prompt_templates (key) where active;

-- 말투 학습: 상황 답장 미션 (백오피스에서 편집)
create table public.scenarios (
  id bigint generated always as identity primary key,
  situation text not null,         -- 상황 설명: "친구가 이렇게 보냈어요"
  message text not null,           -- 상대 메시지: "나 오늘 면접 떨어졌어"
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  description text not null default ''
);

create table public.personas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  scores jsonb not null,           -- {indicator_key: 0~100}
  preferences jsonb not null default '{}',
  reliability text not null default 'ok' check (reliability in ('ok', 'low')),
  card jsonb not null,
  voice jsonb not null,
  system_prompt text not null,
  card_prompt_version int,
  chat_prompt_version int,
  is_current boolean not null default true,
  created_at timestamptz not null default now()
);
create index personas_user on public.personas (user_id, created_at desc);

create table public.test_responses (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  persona_id uuid references public.personas on delete set null,
  answers jsonb not null,          -- [{question_id, value, ms}]
  created_at timestamptz not null default now()
);

create table public.chat_messages (
  id bigint generated always as identity primary key,
  persona_id uuid not null references public.personas on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  flagged boolean not null default false,
  created_at timestamptz not null default now()
);
create index chat_messages_persona on public.chat_messages (persona_id, created_at);

-- 사용자의 실제 문장 (말투 예시). scenario: 미션 답장, correction: "나라면 이렇게 말해"
create table public.voice_samples (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  persona_id uuid references public.personas on delete cascade,
  source text not null check (source in ('scenario', 'correction', 'import')),
  context text not null,           -- 상대가 한 말 또는 AI 원래 답변
  content text not null,           -- 사용자가 직접 쓴 문장
  created_at timestamptz not null default now()
);
create index voice_samples_user on public.voice_samples (user_id, created_at desc);

-- RLS
alter table public.admins enable row level security;
alter table public.profiles enable row level security;
alter table public.indicators enable row level security;
alter table public.questions enable row level security;
alter table public.prompt_templates enable row level security;
alter table public.app_settings enable row level security;
alter table public.personas enable row level security;
alter table public.test_responses enable row level security;
alter table public.chat_messages enable row level security;
alter table public.scenarios enable row level security;
alter table public.voice_samples enable row level security;

create policy "admins: admin read" on public.admins for select using (public.is_admin());

create policy "profiles: own" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles: admin read" on public.profiles for select using (public.is_admin());

create policy "indicators: read" on public.indicators for select to authenticated using (true);
create policy "indicators: admin write" on public.indicators for all using (public.is_admin()) with check (public.is_admin());

create policy "questions: read active" on public.questions for select to authenticated using (active or public.is_admin());
create policy "questions: admin write" on public.questions for all using (public.is_admin()) with check (public.is_admin());

create policy "templates: admin" on public.prompt_templates for all using (public.is_admin()) with check (public.is_admin());

create policy "settings: read" on public.app_settings for select to authenticated using (true);
create policy "settings: admin write" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

-- 페르소나/응답/대화 쓰기는 Edge Function(service role)만
create policy "personas: own read" on public.personas for select using (user_id = auth.uid() or public.is_admin());
create policy "personas: admin update" on public.personas for update using (public.is_admin());
create policy "responses: own read" on public.test_responses for select using (user_id = auth.uid() or public.is_admin());
create policy "messages: own read" on public.chat_messages for select using (user_id = auth.uid() or public.is_admin());

create policy "scenarios: read active" on public.scenarios for select to authenticated using (active or public.is_admin());
create policy "scenarios: admin write" on public.scenarios for all using (public.is_admin()) with check (public.is_admin());
create policy "voice: own read" on public.voice_samples for select using (user_id = auth.uid() or public.is_admin());
