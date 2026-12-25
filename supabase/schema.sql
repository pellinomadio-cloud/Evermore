-- ============================================================================
-- EverMore Supabase Database Schema, Triggers, Secure RPC & RLS Policies
-- Run this entire script once in your Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. PROFILES TABLE (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'User',
  email text not null,
  balance numeric(14, 2) not null default 0 check (balance >= 0),
  invites_count integer not null default 0 check (invites_count >= 0),
  check_in_count integer not null default 0 check (check_in_count >= 0),
  earned_total numeric(14, 2) not null default 0 check (earned_total >= 0),
  purchased_codes text[] not null default '{}',
  unseen_approved_codes text[] not null default '{}',
  last_claim_date text,
  transactions jsonb not null default '[]'::jsonb,
  watched_video_ids text[] not null default '{}',
  account_tier text not null default 'Starter'
    check (account_tier in ('Starter', 'Silver', 'Gold VIP')),
  referral_code text unique not null,
  referred_by text,
  is_banned boolean not null default false,
  banned_reason text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_referral_code on public.profiles (referral_code);
create index if not exists idx_profiles_email on public.profiles (lower(email));

-- 2. APP CONFIG TABLE (Bank Details, Ecoin Prices, Community Links)
create table if not exists public.app_config (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.app_config (key, value)
values
  (
    'company_bank',
    '{"bankName":"Moniepoint MFB","accountNumber":"8104927361","accountName":"EverMore Technologies Ltd"}'::jsonb
  ),
  (
    'ecoin_prices',
    '{"standardPrice":5500,"proPrice":10000}'::jsonb
  ),
  (
    'community_links',
    '{"telegramUrl":"","whatsappUrl":""}'::jsonb
  )
on conflict (key) do nothing;

-- 3. ECOIN SUBMISSIONS TABLE
create table if not exists public.ecoin_submissions (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  user_email text not null,
  plan text not null check (plan in ('standard', 'pro')),
  amount numeric(14, 2) not null check (amount > 0),
  receipt_name text not null,
  receipt_preview_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  ecoin_code text,
  created_at timestamptz not null default now()
);

create index if not exists idx_ecoin_submissions_user_id on public.ecoin_submissions (user_id);
create index if not exists idx_ecoin_submissions_created_at on public.ecoin_submissions (created_at desc);
-- Enforce at most one pending Ecoin submission per user at the database level
create unique index if not exists uniq_ecoin_one_pending_per_user
  on public.ecoin_submissions (user_id)
  where (status = 'pending');

-- 4. ACCOUNT UPGRADE SUBMISSIONS TABLE
create table if not exists public.upgrade_submissions (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  user_email text not null,
  tier text not null check (tier in ('Silver', 'Gold VIP')),
  amount numeric(14, 2) not null check (amount > 0),
  receipt_name text not null,
  receipt_preview_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);

create index if not exists idx_upgrade_submissions_user_id on public.upgrade_submissions (user_id);
create index if not exists idx_upgrade_submissions_created_at on public.upgrade_submissions (created_at desc);
-- Enforce at most one pending Upgrade submission per user at the database level
create unique index if not exists uniq_upgrade_one_pending_per_user
  on public.upgrade_submissions (user_id)
  where (status = 'pending');

-- 5. SUPPORT CHAT THREADS TABLE
create table if not exists public.support_threads (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  user_name text not null,
  user_email text not null,
  messages jsonb not null default '[]'::jsonb,
  awaiting_admin_reply boolean not null default true,
  last_message_at timestamptz not null default now()
);

create index if not exists idx_support_threads_last_message_at
  on public.support_threads (last_message_at desc);

-- ============================================================================
-- HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

-- Admin checker used safely inside RLS policies (avoids recursive RLS lookups)
create or replace function public.is_evermore_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin from public.profiles where id = auth.uid()),
    false
  );
$$;

-- Deterministic short referral code generator for new auth users
create or replace function public.generate_evermore_referral_code(p_uid uuid)
returns text
language plpgsql
immutable
as $$
declare
  clean_hex text := upper(replace(p_uid::text, '-', ''));
begin
  return 'EM-' || substr(clean_hex, 1, 6);
end;
$$;

-- Auto-create public.profiles row whenever a new user signs up in auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_email text;
  v_ref_code text;
begin
  v_email := lower(coalesce(new.email, ''));
  v_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_name is null then
    v_name := coalesce(nullif(split_part(v_email, '@', 1), ''), 'User');
  end if;
  v_ref_code := public.generate_evermore_referral_code(new.id);

  insert into public.profiles (id, name, email, referral_code, created_at)
  values (new.id, v_name, v_email, v_ref_code, coalesce(new.created_at, now()))
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any users who already registered before this SQL was run
insert into public.profiles (id, name, email, referral_code, created_at)
select
  u.id,
  coalesce(
    nullif(trim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(split_part(lower(coalesce(u.email, '')), '@', 1), ''),
    'User'
  ),
  lower(coalesce(u.email, '')),
  public.generate_evermore_referral_code(u.id),
  coalesce(u.created_at, now())
from auth.users u
on conflict (id) do nothing;

-- Keep updated_at current & prevent non-admin users from altering sensitive columns
create or replace function public.protect_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();

  -- Allow trusted server-side SECURITY DEFINER functions, service_role, or verified admins
  if current_setting('app.bypass_profile_guard', true) = 'on'
     or current_setting('role', true) = 'service_role'
     or public.is_evermore_admin() then
    return new;
  end if;

  if new.is_admin is distinct from old.is_admin then
    raise exception 'Permission denied: cannot modify admin status.';
  end if;
  if new.is_banned is distinct from old.is_banned
     or new.banned_reason is distinct from old.banned_reason then
    raise exception 'Permission denied: cannot modify account ban status.';
  end if;
  if new.account_tier is distinct from old.account_tier then
    raise exception 'Permission denied: account tier upgrades require admin approval.';
  end if;
  if new.purchased_codes is distinct from old.purchased_codes then
    raise exception 'Permission denied: Ecoin codes can only be issued after admin approval.';
  end if;
  if old.referred_by is not null and new.referred_by is distinct from old.referred_by then
    raise exception 'Permission denied: referral attribution cannot be changed.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_sensitive_columns on public.profiles;
create trigger trg_protect_profile_sensitive_columns
  before update on public.profiles
  for each row execute function public.protect_profile_sensitive_columns();

-- Secure atomic referral reward RPC (callable by authenticated users without exposing other profiles)
create or replace function public.apply_referral_reward(
  p_referral_code text,
  p_new_user_name text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_id uuid := auth.uid();
  v_cleaned text := upper(trim(coalesce(p_referral_code, '')));
  v_caller_referred_by text;
  v_referrer record;
  v_tx jsonb;
  v_txs jsonb;
  v_reward constant numeric := 3500;
  v_cap constant numeric := 600800;
begin
  if v_caller_id is null or v_cleaned = '' then
    return false;
  end if;

  select referred_by into v_caller_referred_by
  from public.profiles
  where id = v_caller_id;

  if not found or v_caller_referred_by is not null then
    return false;
  end if;

  select id, balance, earned_total, invites_count, account_tier, referral_code, transactions
  into v_referrer
  from public.profiles
  where id <> v_caller_id
    and referral_code in (v_cleaned, 'EM-' || v_cleaned, 'IP-' || v_cleaned)
  limit 1;

  if not found then
    return false;
  end if;

  -- Respect Starter balance cap of ₦600,800
  if v_referrer.account_tier = 'Starter' and v_referrer.balance >= v_cap then
    return false;
  end if;

  v_tx := jsonb_build_object(
    'id', 'tx-ref-' || extract(epoch from now())::bigint::text,
    'title', 'Referral Bonus (' || coalesce(nullif(trim(p_new_user_name), ''), 'New Member') || ')',
    'amount', v_reward,
    'type', 'credit',
    'date', to_char(now(), 'Mon DD, HH24:MI')
  );

  -- Prepend transaction and keep latest 50 entries
  select coalesce(jsonb_agg(elem), '[]'::jsonb)
  into v_txs
  from (
    select elem
    from jsonb_array_elements(jsonb_build_array(v_tx) || coalesce(v_referrer.transactions, '[]'::jsonb))
    with ordinality as t(elem, ord)
    where ord <= 50
    order by ord
  ) sub;

  perform set_config('app.bypass_profile_guard', 'on', true);

  update public.profiles
  set
    balance = balance + v_reward,
    earned_total = earned_total + v_reward,
    invites_count = invites_count + 1,
    transactions = v_txs
  where id = v_referrer.id;

  update public.profiles
  set referred_by = v_referrer.referral_code
  where id = v_caller_id;

  return true;
end;
$$;

revoke all on function public.apply_referral_reward(text, text) from public;
grant execute on function public.apply_referral_reward(text, text) to authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.app_config enable row level security;
alter table public.ecoin_submissions enable row level security;
alter table public.upgrade_submissions enable row level security;
alter table public.support_threads enable row level security;

-- PROFILES policies
drop policy if exists "Users can view own profile or admin can view all" on public.profiles;
create policy "Users can view own profile or admin can view all"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.is_evermore_admin());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (
    auth.uid() = id
    and is_admin = false
    and is_banned = false
    and account_tier = 'Starter'
  );

drop policy if exists "Users can update own profile or admin can update any" on public.profiles;
create policy "Users can update own profile or admin can update any"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_evermore_admin())
  with check (auth.uid() = id or public.is_evermore_admin());

-- APP CONFIG policies
drop policy if exists "Authenticated users can read app config" on public.app_config;
create policy "Authenticated users can read app config"
  on public.app_config for select
  to authenticated
  using (true);

drop policy if exists "Admins can manage app config" on public.app_config;
create policy "Admins can manage app config"
  on public.app_config for all
  to authenticated
  using (public.is_evermore_admin())
  with check (public.is_evermore_admin());

-- ECOIN SUBMISSIONS policies
drop policy if exists "Users read own ecoin submissions or admin reads all" on public.ecoin_submissions;
create policy "Users read own ecoin submissions or admin reads all"
  on public.ecoin_submissions for select
  to authenticated
  using (auth.uid() = user_id or public.is_evermore_admin());

drop policy if exists "Users create own pending ecoin submissions" on public.ecoin_submissions;
create policy "Users create own pending ecoin submissions"
  on public.ecoin_submissions for insert
  to authenticated
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Admins update ecoin submissions" on public.ecoin_submissions;
create policy "Admins update ecoin submissions"
  on public.ecoin_submissions for update
  to authenticated
  using (public.is_evermore_admin())
  with check (public.is_evermore_admin());

-- UPGRADE SUBMISSIONS policies
drop policy if exists "Users read own upgrade submissions or admin reads all" on public.upgrade_submissions;
create policy "Users read own upgrade submissions or admin reads all"
  on public.upgrade_submissions for select
  to authenticated
  using (auth.uid() = user_id or public.is_evermore_admin());

drop policy if exists "Users create own pending upgrade submissions" on public.upgrade_submissions;
create policy "Users create own pending upgrade submissions"
  on public.upgrade_submissions for insert
  to authenticated
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Admins update upgrade submissions" on public.upgrade_submissions;
create policy "Admins update upgrade submissions"
  on public.upgrade_submissions for update
  to authenticated
  using (public.is_evermore_admin())
  with check (public.is_evermore_admin());

-- SUPPORT THREADS policies
drop policy if exists "Users read own support thread or admin reads all" on public.support_threads;
create policy "Users read own support thread or admin reads all"
  on public.support_threads for select
  to authenticated
  using (auth.uid() = user_id or public.is_evermore_admin());

drop policy if exists "Users insert own support thread" on public.support_threads;
create policy "Users insert own support thread"
  on public.support_threads for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own support thread or admin updates any" on public.support_threads;
create policy "Users update own support thread or admin updates any"
  on public.support_threads for update
  to authenticated
  using (auth.uid() = user_id or public.is_evermore_admin())
  with check (auth.uid() = user_id or public.is_evermore_admin());

-- ============================================================================
-- ENABLE REALTIME FOR LIVE SYNC
-- ============================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'app_config'
  ) then
    alter publication supabase_realtime add table public.app_config;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ecoin_submissions'
  ) then
    alter publication supabase_realtime add table public.ecoin_submissions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'upgrade_submissions'
  ) then
    alter publication supabase_realtime add table public.upgrade_submissions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'support_threads'
  ) then
    alter publication supabase_realtime add table public.support_threads;
  end if;
end
$$;

-- ============================================================================
-- OPTIONAL: GRANT ADMIN ACCESS TO YOUR ACCOUNT AFTER REGISTERING
-- Replace the email below with your own registered EverMore email and run once:
--
-- update public.profiles
-- set is_admin = true
-- where lower(email) = lower('your-admin-email@example.com');
-- ============================================================================
