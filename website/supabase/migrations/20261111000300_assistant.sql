-- AI Design Assistant: conversation history per project, an encrypted
-- bring-your-own Anthropic key per user, and an 'assistant' tool value so
-- messages can be spent through claim_credits() like any other live run.
--
-- The API server is the only writer (service role). A user can read their own
-- messages; nothing about the key table is readable by a browser.

alter table public.runs drop constraint if exists runs_tool_check;
alter table public.runs
  add constraint runs_tool_check check (tool in ('extract', 'motion', 'studio', 'assistant'));

create table public.assistant_messages (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 40000),
  model text,                                   -- assistant rows: which model answered
  mode text check (mode in ('ask', 'generate')),
  credits int not null default 0 check (credits >= 0),
  byo boolean not null default false,           -- answered on the user's own key (no credits)
  created_at timestamptz not null default now()
);
create index assistant_messages_project on public.assistant_messages (project_id, id desc);

alter table public.assistant_messages enable row level security;
create policy "own assistant messages" on public.assistant_messages for select using (auth.uid() = user_id);

-- One AES-GCM encrypted Anthropic key per user. No policies: only the service
-- role reads or writes it, and the API never returns the ciphertext or key.
create table public.assistant_keys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ciphertext text not null check (char_length(ciphertext) <= 1024),
  hint text not null check (char_length(hint) <= 8),   -- last characters, for display only
  created_at timestamptz not null default now()
);
alter table public.assistant_keys enable row level security;

-- Keep a conversation bounded: drop everything but the newest p_keep messages.
create function public.trim_assistant_history(p_project uuid, p_keep int default 200) returns void
language sql security definer set search_path = '' as $$
  delete from public.assistant_messages
  where project_id = p_project
    and id not in (
      select id from public.assistant_messages where project_id = p_project order by id desc limit greatest(p_keep, 1)
    );
$$;

revoke execute on function public.trim_assistant_history(uuid, int) from public, anon, authenticated;
grant execute on function public.trim_assistant_history(uuid, int) to service_role;
