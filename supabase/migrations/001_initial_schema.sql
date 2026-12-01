-- Student Stack - Campus Resource Exchange
-- Migration 001: Core Schema, Constraints, Indexes, Functions, Triggers, and RLS

-- Enable useful extensions
create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- ============================================================================
-- 1. PROFILES & ROLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  college_email text not null unique check (college_email ~* '^[A-Za-z0-9._%+-]+@rvc\.edu\.in$'),
  avatar_url text,
  department text check (
    department is null or department in (
      'CSE', 'ISE', 'ECE', 'EEE', 'ETE', 'EI', 'ME', 'CV', 'AE', 'BT', 'CH', 'IEM', 'AI&ML', 'CY', 'MCA', 'MTech', 'Other'
    )
  ),
  academic_year integer check (academic_year is null or academic_year between 1 and 5),
  semester integer check (semester is null or semester between 1 and 8),
  contact_preference text not null default 'in_app' check (contact_preference in ('in_app', 'email_and_in_app')),
  bio text check (bio is null or char_length(bio) <= 400),
  is_onboarded boolean not null default false,
  is_suspended boolean not null default false,
  suspension_reason text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_department on public.profiles(department);
create index if not exists idx_profiles_is_suspended on public.profiles(is_suspended);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('student', 'moderator', 'admin')),
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create index if not exists idx_user_roles_user_id on public.user_roles(user_id);
create index if not exists idx_user_roles_role on public.user_roles(role);

-- ============================================================================
-- 2. CATEGORIES
-- ============================================================================

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  description text,
  icon_name text not null default 'Package',
  accent_color text not null default 'electric-blue',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_categories_slug on public.categories(slug);
create index if not exists idx_categories_active_sort on public.categories(is_active, sort_order);

-- ============================================================================
-- 3. LISTINGS & LISTING IMAGES
-- ============================================================================

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  subcategory text check (subcategory is null or char_length(subcategory) <= 60),
  title text not null check (char_length(trim(title)) between 3 and 140),
  description text not null check (char_length(trim(description)) between 10 and 4000),
  exchange_type text not null check (exchange_type in ('BUY', 'SELL', 'RENT', 'BORROW', 'EXCHANGE', 'DONATE')),
  price numeric(10, 2) check (price is null or (price >= 0 and price <= 500000)),
  rental_price numeric(10, 2) check (rental_price is null or (rental_price >= 0 and rental_price <= 100000)),
  rental_duration text check (
    rental_duration is null or rental_duration in ('per_day', 'per_week', 'per_month', 'per_semester')
  ),
  condition text not null check (condition in ('Brand New', 'Like New', 'Good', 'Fair', 'Needs Repair')),
  quantity integer not null default 1 check (quantity between 1 and 100),
  availability_status text not null default 'available' check (
    availability_status in ('available', 'paused', 'unavailable', 'reserved', 'completed', 'removed')
  ),
  department text check (
    department is null or department in (
      'CSE', 'ISE', 'ECE', 'EEE', 'ETE', 'EI', 'ME', 'CV', 'AE', 'BT', 'CH', 'IEM', 'AI&ML', 'CY', 'MCA', 'MTech', 'Other'
    )
  ),
  semester integer check (semester is null or semester between 1 and 8),
  preferred_location text not null check (char_length(trim(preferred_location)) between 2 and 120),
  additional_instructions text check (additional_instructions is null or char_length(additional_instructions) <= 1000),
  exchange_wishlist text check (exchange_wishlist is null or char_length(exchange_wishlist) <= 300),
  views_count integer not null default 0 check (views_count >= 0),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_listings_owner on public.listings(owner_id);
create index if not exists idx_listings_category on public.listings(category_id);
create index if not exists idx_listings_exchange_type on public.listings(exchange_type);
create index if not exists idx_listings_status on public.listings(availability_status);
create index if not exists idx_listings_created_at on public.listings(created_at desc);
create index if not exists idx_listings_price on public.listings(price);
create index if not exists idx_listings_title_trgm on public.listings using gin (title gin_trgm_ops);
create index if not exists idx_listings_desc_trgm on public.listings using gin (description gin_trgm_ops);

create table if not exists public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_listing_images_listing on public.listing_images(listing_id, sort_order);

-- ============================================================================
-- 4. REQUESTS & EXCHANGE WORKFLOW
-- ============================================================================

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  request_type text not null check (request_type in ('BUY', 'SELL', 'RENT', 'BORROW', 'EXCHANGE', 'DONATE')),
  message text not null check (char_length(trim(message)) between 3 and 1500),
  proposed_price numeric(10, 2) check (proposed_price is null or (proposed_price >= 0 and proposed_price <= 500000)),
  proposed_duration text check (proposed_duration is null or char_length(proposed_duration) <= 100),
  expected_return_date date,
  return_confirmed_by_requester boolean not null default false,
  return_confirmed_by_owner boolean not null default false,
  returned_at timestamptz,
  requester_confirmed_completion boolean not null default false,
  owner_confirmed_completion boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'completed')),
  rejection_reason text check (rejection_reason is null or char_length(rejection_reason) <= 500),
  accepted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> owner_id)
);

create index if not exists idx_requests_listing on public.requests(listing_id);
create index if not exists idx_requests_requester on public.requests(requester_id, created_at desc);
create index if not exists idx_requests_owner on public.requests(owner_id, created_at desc);
create index if not exists idx_requests_status on public.requests(status);

-- Prevent duplicate active requests from the same requester on the same listing
create unique index if not exists idx_requests_unique_active_per_user
  on public.requests(listing_id, requester_id)
  where status in ('pending', 'accepted');

-- ============================================================================
-- 5. MESSAGING (CONVERSATIONS, PARTICIPANTS, MESSAGES)
-- ============================================================================

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete set null,
  request_id uuid references public.requests(id) on delete set null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_last_message on public.conversations(last_message_at desc);
create index if not exists idx_conversations_listing on public.conversations(listing_id);

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index if not exists idx_conv_participants_user on public.conversation_participants(user_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation on public.messages(conversation_id, created_at asc);
create index if not exists idx_messages_unread on public.messages(conversation_id, is_read) where is_read = false;

-- ============================================================================
-- 6. SAVED LISTINGS, REVIEWS, NOTIFICATIONS, REPORTS
-- ============================================================================

create table if not exists public.saved_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

create index if not exists idx_saved_listings_user on public.saved_listings(user_id, created_at desc);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (request_id, reviewer_id),
  check (reviewer_id <> reviewee_id)
);

create index if not exists idx_reviews_reviewee on public.reviews(reviewee_id, created_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (
    type in (
      'request_received',
      'request_accepted',
      'request_rejected',
      'request_cancelled',
      'exchange_completed',
      'new_message',
      'listing_saved',
      'return_reminder',
      'system'
    )
  ),
  title text not null check (char_length(title) <= 140),
  body text not null check (char_length(body) <= 500),
  link_url text,
  metadata jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_listing_id uuid references public.listings(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  reason text not null check (
    reason in (
      'prohibited_item',
      'misleading_info',
      'spam_or_scam',
      'harassment',
      'unsafe_exchange',
      'impersonation',
      'other'
    )
  ),
  details text not null check (char_length(trim(details)) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'under_review', 'resolved', 'dismissed')),
  admin_notes text,
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (reported_listing_id is not null or reported_user_id is not null)
);

create index if not exists idx_reports_status on public.reports(status, created_at desc);

-- ============================================================================
-- 7. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_listings_updated_at on public.listings;
create trigger trg_listings_updated_at before update on public.listings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_requests_updated_at on public.requests;
create trigger trg_requests_updated_at before update on public.requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at before update on public.reports
  for each row execute function public.set_updated_at();

-- Strict server/DB verification helpers
create or replace function public.is_verified_campus_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() is not null
    and lower(coalesce(auth.jwt() ->> 'email', '')) like '%@rvc.edu.in'
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.is_suspended = false
    );
$$;

create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = coalesce(check_user_id, auth.uid())
      and ur.role = 'admin'
      and p.is_suspended = false
  );
$$;

create or replace function public.is_conversation_participant(conv_id uuid, check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_participants cp
    where cp.conversation_id = conv_id
      and cp.user_id = coalesce(check_user_id, auth.uid())
  );
$$;

-- Trigger on auth.users to provision profile ONLY for verified @rvc.edu.in emails
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  email_lower text;
  display_name text;
  avatar text;
begin
  email_lower := lower(coalesce(new.email, ''));

  -- Reject provisioning if email is not @rvc.edu.in or not verified
  if email_lower !~ '^[a-z0-9._%+-]+@rvc\.edu\.in$' or new.email_confirmed_at is null then
    return new;
  end if;

  display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(email_lower, '@', 1)
  );
  avatar := nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '');

  insert into public.profiles (id, full_name, college_email, avatar_url)
  values (new.id, left(display_name, 100), email_lower, avatar)
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'student')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Also provision if email gets confirmed after initial insert
create or replace function public.handle_user_email_verified()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  email_lower text;
  display_name text;
  avatar text;
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    email_lower := lower(coalesce(new.email, ''));
    if email_lower ~ '^[a-z0-9._%+-]+@rvc\.edu\.in$' then
      display_name := coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
        nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
        split_part(email_lower, '@', 1)
      );
      avatar := nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '');

      insert into public.profiles (id, full_name, college_email, avatar_url)
      values (new.id, left(display_name, 100), email_lower, avatar)
      on conflict (id) do nothing;

      insert into public.user_roles (user_id, role)
      values (new.id, 'student')
      on conflict (user_id, role) do nothing;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_verified on auth.users;
create trigger on_auth_user_verified
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_user_email_verified();

-- Guard against conflicting accepted requests & sync listing availability
create or replace function public.guard_request_transitions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  listing_row public.listings%rowtype;
  accepted_count integer;
begin
  select * into listing_row from public.listings where id = new.listing_id for update;

  if not found then
    raise exception 'Listing not found';
  end if;

  if tg_op = 'INSERT' then
    if listing_row.availability_status <> 'available' then
      raise exception 'This listing is currently not available for requests';
    end if;
    new.owner_id := listing_row.owner_id;
    new.status := 'pending';
    return new;
  end if;

  -- Prevent accepting if listing is unavailable or already reserved for single-quantity items
  if old.status = 'pending' and new.status = 'accepted' then
    select count(*) into accepted_count
    from public.requests
    where listing_id = new.listing_id
      and status = 'accepted'
      and id <> new.id;

    if listing_row.availability_status not in ('available', 'reserved') then
      raise exception 'Cannot accept request for an unavailable listing';
    end if;

    if accepted_count >= listing_row.quantity then
      raise exception 'Conflicting accepted request exists for this listing';
    end if;

    new.accepted_at := coalesce(new.accepted_at, now());

    if accepted_count + 1 >= listing_row.quantity then
      update public.listings
      set availability_status = 'reserved'
      where id = new.listing_id;
    end if;
  end if;

  -- If an accepted request is cancelled or rejected, reopen listing if it was reserved
  if old.status = 'accepted' and new.status in ('cancelled', 'rejected') then
    if listing_row.availability_status = 'reserved' then
      update public.listings
      set availability_status = 'available'
      where id = new.listing_id;
    end if;
  end if;

  -- Completion transition
  if new.status = 'completed' and old.status <> 'completed' then
    new.completed_at := coalesce(new.completed_at, now());
    if listing_row.exchange_type in ('SELL', 'BUY', 'EXCHANGE', 'DONATE') and listing_row.quantity = 1 then
      update public.listings
      set availability_status = 'completed'
      where id = new.listing_id;
    elsif listing_row.exchange_type in ('RENT', 'BORROW') and listing_row.availability_status = 'reserved' then
      -- For rentals/borrows, once returned & completed, mark available again
      update public.listings
      set availability_status = 'available'
      where id = new.listing_id;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_request_transitions on public.requests;
create trigger trg_guard_request_transitions
  before insert or update on public.requests
  for each row execute function public.guard_request_transitions();

-- Update conversation last_message_at on new message
create or replace function public.bump_conversation_timestamp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set last_message_at = new.created_at, updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists trg_bump_conversation on public.messages;
create trigger trg_bump_conversation
  after insert on public.messages
  for each row execute function public.bump_conversation_timestamp();

-- Public aggregate environmental impact counters (no PII exposed)
create or replace function public.get_platform_impact_metrics()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'completed_exchanges', (
      select count(*) from public.requests where status = 'completed'
    ),
    'items_reused', (
      select count(distinct listing_id) from public.requests where status = 'completed'
    ),
    'items_donated', (
      select count(*) from public.requests where status = 'completed' and request_type = 'DONATE'
    ),
    'items_rented_or_borrowed', (
      select count(*) from public.requests where status = 'completed' and request_type in ('RENT', 'BORROW')
    ),
    'electronic_items_recirculated', (
      select count(*)
      from public.requests r
      join public.listings l on l.id = r.listing_id
      join public.categories c on c.id = l.category_id
      where r.status = 'completed'
        and c.slug in ('electronics', 'calculators', 'lab-equipment', 'electronic-components', 'project-kits', 'computer-accessories')
    ),
    'active_listings', (
      select count(*) from public.listings where availability_status = 'available'
    ),
    'verified_students', (
      select count(*) from public.profiles where is_suspended = false
    )
  );
$$;

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.requests enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.saved_listings enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;

-- PROFILES
-- Public/campus marketplace can see non-sensitive display info on profiles via queries that select public columns;
-- We enforce column-level safety in views/queries and protect edits tightly.
create policy "Public can read active non-suspended profiles"
  on public.profiles for select
  using (not is_suspended or auth.uid() = id or public.is_admin());

create policy "Users can update own profile without escalating suspension or demo flags"
  on public.profiles for update
  using (auth.uid() = id and public.is_verified_campus_user())
  with check (
    auth.uid() = id
    and is_suspended = (select p.is_suspended from public.profiles p where p.id = auth.uid())
    and college_email = (select p.college_email from public.profiles p where p.id = auth.uid())
  );

create policy "Admins can update any profile"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- USER ROLES (users cannot alter their own roles!)
create policy "Users can read own roles and admins read all"
  on public.user_roles for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Only admins can insert user roles"
  on public.user_roles for insert
  with check (public.is_admin());

create policy "Only admins can update user roles"
  on public.user_roles for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete user roles"
  on public.user_roles for delete
  using (public.is_admin());

-- CATEGORIES
create policy "Anyone can read active categories"
  on public.categories for select
  using (is_active = true or public.is_admin());

create policy "Only admins can manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- LISTINGS
create policy "Anyone can view public active listings, owners and admins view all"
  on public.listings for select
  using (
    availability_status in ('available', 'reserved', 'completed')
    or auth.uid() = owner_id
    or public.is_admin()
  );

create policy "Verified students can create own listings"
  on public.listings for insert
  with check (
    public.is_verified_campus_user()
    and auth.uid() = owner_id
  );

create policy "Owners or admins can update listings"
  on public.listings for update
  using (
    (auth.uid() = owner_id and public.is_verified_campus_user())
    or public.is_admin()
  )
  with check (
    (auth.uid() = owner_id and public.is_verified_campus_user())
    or public.is_admin()
  );

create policy "Owners or admins can delete listings"
  on public.listings for delete
  using (
    (auth.uid() = owner_id and public.is_verified_campus_user())
    or public.is_admin()
  );

-- LISTING IMAGES
create policy "Anyone can view listing images for visible listings"
  on public.listing_images for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and (l.availability_status in ('available', 'reserved', 'completed') or l.owner_id = auth.uid() or public.is_admin())
    )
  );

create policy "Listing owners can insert listing images"
  on public.listing_images for insert
  with check (
    public.is_verified_campus_user()
    and exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

create policy "Listing owners or admins can delete listing images"
  on public.listing_images for delete
  using (
    public.is_admin()
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

-- REQUESTS
create policy "Participants and admins can view requests"
  on public.requests for select
  using (
    auth.uid() = requester_id
    or auth.uid() = owner_id
    or public.is_admin()
  );

create policy "Verified students can create requests on others listings"
  on public.requests for insert
  with check (
    public.is_verified_campus_user()
    and auth.uid() = requester_id
    and requester_id <> owner_id
  );

create policy "Participants can update their requests within permitted states"
  on public.requests for update
  using (
    (auth.uid() = requester_id or auth.uid() = owner_id)
    and public.is_verified_campus_user()
  )
  with check (
    (auth.uid() = requester_id or auth.uid() = owner_id)
    and public.is_verified_campus_user()
  );

-- CONVERSATIONS & MESSAGES
create policy "Participants can view own conversations"
  on public.conversations for select
  using (public.is_conversation_participant(id) or public.is_admin());

create policy "Verified students can create conversations"
  on public.conversations for insert
  with check (public.is_verified_campus_user());

create policy "Participants can update own conversation timestamps"
  on public.conversations for update
  using (public.is_conversation_participant(id));

create policy "Participants can view conversation participants"
  on public.conversation_participants for select
  using (public.is_conversation_participant(conversation_id) or public.is_admin());

create policy "Verified users can join/create conversation participants"
  on public.conversation_participants for insert
  with check (public.is_verified_campus_user());

create policy "Users can update own last_read_at"
  on public.conversation_participants for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Participants can read messages in their conversations"
  on public.messages for select
  using (public.is_conversation_participant(conversation_id) or public.is_admin());

create policy "Participants can send messages in their conversations"
  on public.messages for insert
  with check (
    public.is_verified_campus_user()
    and auth.uid() = sender_id
    and public.is_conversation_participant(conversation_id)
  );

create policy "Recipients can mark messages read"
  on public.messages for update
  using (public.is_conversation_participant(conversation_id))
  with check (public.is_conversation_participant(conversation_id));

-- SAVED LISTINGS
create policy "Users manage own saved listings"
  on public.saved_listings for all
  using (auth.uid() = user_id and public.is_verified_campus_user())
  with check (auth.uid() = user_id and public.is_verified_campus_user());

-- REVIEWS
create policy "Anyone can view reviews"
  on public.reviews for select
  using (true);

create policy "Participants of completed requests can create one review"
  on public.reviews for insert
  with check (
    public.is_verified_campus_user()
    and auth.uid() = reviewer_id
    and reviewer_id <> reviewee_id
    and exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.status = 'completed'
        and (
          (r.requester_id = reviewer_id and r.owner_id = reviewee_id)
          or (r.owner_id = reviewer_id and r.requester_id = reviewee_id)
        )
    )
  );

-- NOTIFICATIONS
create policy "Users view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Verified users or system can create notifications"
  on public.notifications for insert
  with check (public.is_verified_campus_user() or public.is_admin());

-- REPORTS
create policy "Reporters view own reports and admins view all"
  on public.reports for select
  using (auth.uid() = reporter_id or public.is_admin());

create policy "Verified students can submit reports"
  on public.reports for insert
  with check (public.is_verified_campus_user() and auth.uid() = reporter_id);

create policy "Only admins can update reports"
  on public.reports for update
  using (public.is_admin())
  with check (public.is_admin());
