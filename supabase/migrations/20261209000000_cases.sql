-- 第一階段：命例簿與問卦紀錄。
-- 兩張表都只有本人能讀寫、刪除自己的資料；不開放管理員讀取，會員後台不會顯示。刪除帳號時一併刪除。

-- 命例：存多人的生辰，欄位與 birth_profiles 相同，另加稱呼、關係、分組、標籤、備註與時間軸事件
create table public.cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 20),
  relation text not null default '朋友' check (relation in ('自己', '家人', '朋友', '主管', '老闆', '同事', '下屬', '客戶', '名人', '其他')),
  group_name text check (char_length(group_name) <= 20),
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  birth_date date not null,
  birth_time time,
  no_time boolean not null default false,
  gender text not null check (gender in ('女', '男')),
  city integer not null default 0,
  name text check (char_length(name) <= 5),
  solar boolean not null default true,
  note text check (char_length(note) <= 500),
  -- 時間軸事件：[{ "date": "2024-03-01", "title": "轉職到新公司", "note": "..." }]
  events jsonb not null default '[]' check (jsonb_typeof(events) = 'array' and jsonb_array_length(events) <= 100),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cases_user_idx on public.cases (user_id, deleted_at);

-- 問卦紀錄：每次起卦的問題與結果，事後可回填應驗與心得
create table public.divinations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question text not null check (char_length(question) <= 40),
  result jsonb not null,
  outcome text check (outcome in ('hit', 'partial', 'miss')),
  outcome_note text check (char_length(outcome_note) <= 300),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index divinations_user_idx on public.divinations (user_id, created_at desc);

alter table public.cases enable row level security;
alter table public.divinations enable row level security;

create policy "read own cases" on public.cases for select using (user_id = auth.uid());
create policy "insert own cases" on public.cases for insert with check (user_id = auth.uid());
create policy "update own cases" on public.cases for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own cases" on public.cases for delete using (user_id = auth.uid());

create policy "read own divinations" on public.divinations for select using (user_id = auth.uid());
create policy "insert own divinations" on public.divinations for insert with check (user_id = auth.uid());
create policy "update own divinations" on public.divinations for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own divinations" on public.divinations for delete using (user_id = auth.uid());

-- 命例數量上限：依會員等級（到期視為免費版）；回傳 null 代表不限。要調整上限只改這個函式。
create function public.case_limit(uid uuid) returns integer
language sql stable security definer set search_path = public as $$
  select case
    when p.tier = 'vip' and (p.tier_expires_at is null or p.tier_expires_at > now()) then null
    when p.tier = 'paid' and (p.tier_expires_at is null or p.tier_expires_at > now()) then 50
    else 5
  end
  from public.profiles p where p.id = uid;
$$;

-- 新增命例或從「最近刪除」還原時檢查上限；最近刪除裡的命例不算數
create function public.check_case_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare lim integer; n integer;
begin
  if new.deleted_at is not null then return new; end if;
  if tg_op = 'UPDATE' and old.deleted_at is null then return new; end if;
  lim := public.case_limit(new.user_id);
  if lim is null then return new; end if;
  select count(*) into n from public.cases where user_id = new.user_id and deleted_at is null and id <> new.id;
  if n >= lim then
    raise exception '命例已達上限（% 筆），升級方案或刪除舊的命例後再新增', lim using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger cases_limit before insert or update of deleted_at on public.cases
  for each row execute function public.check_case_limit();
