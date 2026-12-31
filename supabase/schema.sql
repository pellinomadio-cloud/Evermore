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
    check (account_tier in ('Starter', 'Silver', 'Gold VIP', 'Platinum Pro', 'Diamond Elite', 'Royal Apex')),
  referral_code text unique not null,
  referred_by text,
  is_banned boolean not null default false,
  banned_reason text,
  is_account_verified boolean not null default false,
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
  tier text not null check (tier in ('Silver', 'Gold VIP', 'Platinum Pro', 'Diamond Elite', 'Royal Apex')),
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

-- 4b. ACCOUNT VERIFICATION SUBMISSIONS TABLE (₦12,600 one-time withdrawal verification)
create table if not exists public.verification_submissions (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  user_email text not null,
  amount numeric(14, 2) not null default 12600 check (amount > 0),
  receipt_name text not null,
  receipt_preview_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);

create index if not exists idx_verification_submissions_user_id
  on public.verification_submissions (user_id);
create index if not exists idx_verification_submissions_created_at
  on public.verification_submissions (created_at desc);
-- Enforce at most one pending Verification submission per user at the database level
create unique index if not exists uniq_verification_one_pending_per_user
  on public.verification_submissions (user_id)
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

-- 6. NOTIFICATIONS TABLE (Global broadcasts & Direct per-user admin messages)
create table if not exists public.notifications (
  id text primary key,
  target_type text not null check (target_type in ('global', 'user')),
  target_user_id uuid references public.profiles(id) on delete cascade,
  target_user_name text,
  target_user_email text,
  title text not null,
  message text not null,
  created_at timestamptz not null default now(),
  constraint notifications_target_consistency check (
    (target_type = 'global' and target_user_id is null)
    or (target_type = 'user' and target_user_id is not null)
  )
);

create index if not exists idx_notifications_created_at
  on public.notifications (created_at desc);
create index if not exists idx_notifications_target_user_id
  on public.notifications (target_user_id)
  where (target_user_id is not null);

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
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_admin = true
      and is_banned = false
  );
$$;

revoke all on function public.is_evermore_admin() from public;
grant execute on function public.is_evermore_admin() to authenticated;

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

-- Auto-create public.profiles row with ₦140,600 registration welcome bonus whenever a new user signs up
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
  v_welcome_bonus constant numeric := 140600;
  v_clean_uid text := replace(new.id::text, '-', '');
  v_welcome_tx jsonb;
begin
  v_email := lower(coalesce(new.email, ''));
  v_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_name is null then
    v_name := coalesce(nullif(split_part(v_email, '@', 1), ''), 'User');
  end if;
  v_ref_code := public.generate_evermore_referral_code(new.id);

  v_welcome_tx := jsonb_build_array(
    jsonb_build_object(
      'id', 'tx-welcome-' || substr(v_clean_uid, 1, 10),
      'reference', 'EMR-WLCM' || upper(substr(v_clean_uid, 1, 4)),
      'status', 'Successful',
      'category', 'Welcome Bonus',
      'title', 'Registration Welcome Bonus',
      'amount', v_welcome_bonus,
      'type', 'credit',
      'date', to_char(coalesce(new.created_at, now()), 'Mon DD, HH24:MI')
    )
  );

  insert into public.profiles (
    id,
    name,
    email,
    balance,
    earned_total,
    transactions,
    referral_code,
    created_at
  )
  values (
    new.id,
    v_name,
    v_email,
    v_welcome_bonus,
    v_welcome_bonus,
    v_welcome_tx,
    v_ref_code,
    coalesce(new.created_at, now())
  )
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
  if new.is_account_verified is distinct from old.is_account_verified then
    raise exception 'Permission denied: account verification requires admin approval.';
  end if;
  if new.purchased_codes is distinct from old.purchased_codes then
    -- Users may only consume (remove) an already-owned code; adding or forging codes requires admin approval
    if not (coalesce(new.purchased_codes, '{}') <@ coalesce(old.purchased_codes, '{}')) then
      raise exception 'Permission denied: Ecoin codes can only be issued after admin approval.';
    end if;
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

-- Secure atomic withdrawal RPC: validates Ecoin code, deducts balance, and consumes single-use codes
-- while preserving VIP Unlimited Ecoin codes (ECU-* or approved 'pro' plan submissions).
create or replace function public.process_withdrawal_with_ecoin(
  p_ecoin_code text,
  p_amount numeric,
  p_bank_name text,
  p_account_number text default '',
  p_account_name text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_id uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_ecoin_code, '')));
  v_bank text := trim(coalesce(p_bank_name, 'Bank'));
  v_profile record;
  v_is_unlimited boolean := false;
  v_is_verified boolean := false;
  v_tx_status text := 'Pending';
  v_expires_at bigint := null;
  v_next_balance numeric(14, 2);
  v_next_codes text[];
  v_next_unseen text[];
  v_tx jsonb;
  v_txs jsonb;
begin
  if v_caller_id is null then
    raise exception 'Authentication required.';
  end if;

  if v_code = '' then
    raise exception 'A valid purchased Ecoin code is required.';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Invalid withdrawal amount.';
  end if;

  select id, balance, purchased_codes, unseen_approved_codes, transactions, is_account_verified
  into v_profile
  from public.profiles
  where id = v_caller_id
  for update;

  if not found then
    raise exception 'User profile not found.';
  end if;

  if not (v_code = any(coalesce(v_profile.purchased_codes, '{}'))) then
    raise exception 'Invalid or already used Ecoin code. Please purchase a new Ecoin code.';
  end if;

  if p_amount > v_profile.balance then
    raise exception 'Insufficient balance.';
  end if;

  -- Unlimited if issued with ECU- prefix or linked to an approved VIP Unlimited ('pro') purchase
  if v_code like 'ECU-%' then
    v_is_unlimited := true;
  else
    select exists (
      select 1
      from public.ecoin_submissions
      where user_id = v_caller_id
        and status = 'approved'
        and plan = 'pro'
        and upper(trim(coalesce(ecoin_code, ''))) = v_code
    )
    into v_is_unlimited;
  end if;

  v_is_verified := coalesce(v_profile.is_account_verified, false);
  if v_is_verified then
    v_tx_status := 'Successful';
    v_expires_at := null;
  else
    v_tx_status := 'Pending';
    v_expires_at := floor(extract(epoch from clock_timestamp()) * 1000)::bigint + 1200000;
  end if;

  v_next_balance := v_profile.balance - p_amount;

  if v_is_unlimited then
    v_next_codes := coalesce(v_profile.purchased_codes, '{}');
    v_next_unseen := coalesce(v_profile.unseen_approved_codes, '{}');
  else
    v_next_codes := array_remove(coalesce(v_profile.purchased_codes, '{}'), v_code);
    v_next_unseen := array_remove(coalesce(v_profile.unseen_approved_codes, '{}'), v_code);
  end if;

  v_tx := jsonb_build_object(
    'id', 'tx-' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint::text,
    'reference', 'EMR-' || right(floor(extract(epoch from clock_timestamp()) * 1000)::bigint::text, 8),
    'status', v_tx_status,
    'category', 'Bank Withdrawal',
    'title', 'Withdrawal to ' || v_bank,
    'amount', p_amount,
    'type', 'debit',
    'date', to_char(now(), 'Mon DD, HH24:MI'),
    'bankName', v_bank,
    'accountNumber', trim(coalesce(p_account_number, '')),
    'accountName', trim(coalesce(p_account_name, '')),
    'ecoinCode', v_code
  );

  if v_expires_at is not null then
    v_tx := v_tx || jsonb_build_object('verificationExpiresAt', v_expires_at);
  end if;

  if not v_is_unlimited then
    v_tx := v_tx || jsonb_build_object('consumedEcoinCode', v_code);
  end if;

  select coalesce(jsonb_agg(elem), '[]'::jsonb)
  into v_txs
  from (
    select elem
    from jsonb_array_elements(jsonb_build_array(v_tx) || coalesce(v_profile.transactions, '[]'::jsonb))
    with ordinality as t(elem, ord)
    where ord <= 50
    order by ord
  ) sub;

  perform set_config('app.bypass_profile_guard', 'on', true);

  update public.profiles
  set
    balance = v_next_balance,
    purchased_codes = v_next_codes,
    unseen_approved_codes = v_next_unseen,
    transactions = v_txs
  where id = v_caller_id;

  return jsonb_build_object(
    'balance', v_next_balance,
    'purchasedCodes', to_jsonb(v_next_codes),
    'unseenApprovedCodes', to_jsonb(v_next_unseen),
    'transactions', v_txs,
    'isUnlimited', v_is_unlimited,
    'isAccountVerified', v_is_verified,
    'withdrawalStatus', v_tx_status
  );
end;
$$;

revoke all on function public.process_withdrawal_with_ecoin(text, numeric, text, text, text) from public;
grant execute on function public.process_withdrawal_with_ecoin(text, numeric, text, text, text) to authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.app_config enable row level security;
alter table public.ecoin_submissions enable row level security;
alter table public.upgrade_submissions enable row level security;
alter table public.verification_submissions enable row level security;
alter table public.support_threads enable row level security;
alter table public.notifications enable row level security;

-- PROFILES policies
drop policy if exists "Users can view own profile or admin can view all" on public.profiles;
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles for select
  to authenticated
  using (public.is_evermore_admin());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (
    auth.uid() = id
    and is_admin = false
    and is_banned = false
    and is_account_verified = false
    and account_tier = 'Starter'
  );

drop policy if exists "Users can update own profile or admin can update any" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  to authenticated
  using (public.is_evermore_admin())
  with check (public.is_evermore_admin());

-- APP CONFIG policies (explicit key allowlist for normal users; never USING (true))
drop policy if exists "Authenticated users can read app config" on public.app_config;
drop policy if exists "Authenticated users can read public app config" on public.app_config;
create policy "Authenticated users can read public app config"
  on public.app_config for select
  to authenticated
  using (
    auth.uid() is not null
    and key in ('company_bank', 'ecoin_prices', 'community_links')
  );

drop policy if exists "Admins can manage app config" on public.app_config;
create policy "Admins can manage app config"
  on public.app_config for all
  to authenticated
  using (public.is_evermore_admin())
  with check (public.is_evermore_admin());

-- ECOIN SUBMISSIONS policies
drop policy if exists "Users read own ecoin submissions or admin reads all" on public.ecoin_submissions;
drop policy if exists "Users can view own ecoin submissions" on public.ecoin_submissions;
create policy "Users can view own ecoin submissions"
  on public.ecoin_submissions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all ecoin submissions" on public.ecoin_submissions;
create policy "Admins can view all ecoin submissions"
  on public.ecoin_submissions for select
  to authenticated
  using (public.is_evermore_admin());

drop policy if exists "Users create own pending ecoin submissions" on public.ecoin_submissions;
create policy "Users create own pending ecoin submissions"
  on public.ecoin_submissions for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and ecoin_code is null
  );

drop policy if exists "Admins update ecoin submissions" on public.ecoin_submissions;
create policy "Admins update ecoin submissions"
  on public.ecoin_submissions for update
  to authenticated
  using (public.is_evermore_admin())
  with check (public.is_evermore_admin());

-- UPGRADE SUBMISSIONS policies
drop policy if exists "Users read own upgrade submissions or admin reads all" on public.upgrade_submissions;
drop policy if exists "Users can view own upgrade submissions" on public.upgrade_submissions;
create policy "Users can view own upgrade submissions"
  on public.upgrade_submissions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all upgrade submissions" on public.upgrade_submissions;
create policy "Admins can view all upgrade submissions"
  on public.upgrade_submissions for select
  to authenticated
  using (public.is_evermore_admin());

drop policy if exists "Users create own pending upgrade submissions" on public.upgrade_submissions;
create policy "Users create own pending upgrade submissions"
  on public.upgrade_submissions for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
  );

drop policy if exists "Admins update upgrade submissions" on public.upgrade_submissions;
create policy "Admins update upgrade submissions"
  on public.upgrade_submissions for update
  to authenticated
  using (public.is_evermore_admin())
  with check (public.is_evermore_admin());

-- ACCOUNT VERIFICATION SUBMISSIONS policies
drop policy if exists "Users can view own verification submissions" on public.verification_submissions;
create policy "Users can view own verification submissions"
  on public.verification_submissions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all verification submissions" on public.verification_submissions;
create policy "Admins can view all verification submissions"
  on public.verification_submissions for select
  to authenticated
  using (public.is_evermore_admin());

drop policy if exists "Users create own pending verification submissions" on public.verification_submissions;
create policy "Users create own pending verification submissions"
  on public.verification_submissions for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
  );

drop policy if exists "Admins update verification submissions" on public.verification_submissions;
create policy "Admins update verification submissions"
  on public.verification_submissions for update
  to authenticated
  using (public.is_evermore_admin())
  with check (public.is_evermore_admin());

-- SUPPORT THREADS policies
drop policy if exists "Users read own support thread or admin reads all" on public.support_threads;
drop policy if exists "Users can view own support thread" on public.support_threads;
create policy "Users can view own support thread"
  on public.support_threads for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can view all support threads" on public.support_threads;
create policy "Admins can view all support threads"
  on public.support_threads for select
  to authenticated
  using (public.is_evermore_admin());

drop policy if exists "Users insert own support thread" on public.support_threads;
create policy "Users insert own support thread"
  on public.support_threads for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own support thread or admin updates any" on public.support_threads;
drop policy if exists "Users can update own support thread" on public.support_threads;
create policy "Users can update own support thread"
  on public.support_threads for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins can update any support thread" on public.support_threads;
create policy "Admins can update any support thread"
  on public.support_threads for update
  to authenticated
  using (public.is_evermore_admin())
  with check (public.is_evermore_admin());

drop policy if exists "Admins can delete support threads" on public.support_threads;
create policy "Admins can delete support threads"
  on public.support_threads for delete
  to authenticated
  using (public.is_evermore_admin());

-- NOTIFICATIONS policies (users only see global + own direct notifications; admins manage all)
drop policy if exists "Users can view global and own notifications" on public.notifications;
create policy "Users can view global and own notifications"
  on public.notifications for select
  to authenticated
  using (
    auth.uid() is not null
    and (
      (target_type = 'global' and target_user_id is null)
      or (target_type = 'user' and target_user_id = auth.uid())
    )
  );

drop policy if exists "Admins can view all notifications" on public.notifications;
create policy "Admins can view all notifications"
  on public.notifications for select
  to authenticated
  using (public.is_evermore_admin());

drop policy if exists "Admins can insert notifications" on public.notifications;
create policy "Admins can insert notifications"
  on public.notifications for insert
  to authenticated
  with check (public.is_evermore_admin());

drop policy if exists "Admins can delete notifications" on public.notifications;
create policy "Admins can delete notifications"
  on public.notifications for delete
  to authenticated
  using (public.is_evermore_admin());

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
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'verification_submissions'
  ) then
    alter publication supabase_realtime add table public.verification_submissions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'support_threads'
  ) then
    alter publication supabase_realtime add table public.support_threads;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end
$$;

-- ============================================================================
-- SECURE SERVER-SIDE ADMIN PASSWORD VERIFICATION (CONNECTS ADMIN KEY TO RLS)
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.admin_secrets (
  id integer primary key check (id = 1),
  key_hash text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- Enable RLS with ZERO client policies so no anon/authenticated user can read or write hashes
alter table public.admin_secrets enable row level security;
revoke all on table public.admin_secrets from anon, authenticated, public;

do $$
begin
  perform set_config('search_path', 'public, extensions', true);
  insert into public.admin_secrets (id, key_hash)
  values (1, crypt('MIKE999', gen_salt('bf')))
  on conflict (id) do update
    set key_hash = excluded.key_hash,
        failed_attempts = 0,
        locked_until = null,
        updated_at = now();
end
$$;

create or replace function public.verify_evermore_admin_key(p_key text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := trim(coalesce(p_key, ''));
  v_secret record;
  v_auth_user record;
  v_is_banned boolean;
  v_next_attempts integer;
begin
  if v_uid is null or v_clean = '' then
    return false;
  end if;

  select is_banned into v_is_banned
  from public.profiles
  where id = v_uid;

  if coalesce(v_is_banned, false) then
    return false;
  end if;

  select key_hash, failed_attempts, locked_until
  into v_secret
  from public.admin_secrets
  where id = 1
  for update;

  if not found then
    return false;
  end if;

  if v_secret.locked_until is not null and v_secret.locked_until > now() then
    raise exception 'Too many failed attempts. Please wait 5 minutes and try again.';
  end if;

  if crypt(v_clean, v_secret.key_hash) = v_secret.key_hash then
    update public.admin_secrets
    set failed_attempts = 0,
        locked_until = null,
        updated_at = now()
    where id = 1;

    perform set_config('app.bypass_profile_guard', 'on', true);

    update public.profiles
    set is_admin = true
    where id = v_uid;

    if not found then
      select id, email, raw_user_meta_data, created_at
      into v_auth_user
      from auth.users
      where id = v_uid;

      if found then
        insert into public.profiles (id, name, email, referral_code, is_admin, created_at)
        values (
          v_auth_user.id,
          coalesce(
            nullif(trim(coalesce(v_auth_user.raw_user_meta_data ->> 'full_name', '')), ''),
            nullif(split_part(lower(coalesce(v_auth_user.email, '')), '@', 1), ''),
            'User'
          ),
          lower(coalesce(v_auth_user.email, '')),
          public.generate_evermore_referral_code(v_auth_user.id),
          true,
          coalesce(v_auth_user.created_at, now())
        )
        on conflict (id) do update set is_admin = true;
      end if;
    end if;

    return true;
  end if;

  v_next_attempts := coalesce(v_secret.failed_attempts, 0) + 1;
  if v_next_attempts >= 5 then
    update public.admin_secrets
    set failed_attempts = 0,
        locked_until = now() + interval '5 minutes',
        updated_at = now()
    where id = 1;
  else
    update public.admin_secrets
    set failed_attempts = v_next_attempts,
        updated_at = now()
    where id = 1;
  end if;

  return false;
end;
$$;

revoke all on function public.verify_evermore_admin_key(text) from public;
grant execute on function public.verify_evermore_admin_key(text) to authenticated;

notify pgrst, 'reload schema';

