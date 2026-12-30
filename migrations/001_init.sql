create table users (
  id            uuid primary key default gen_random_uuid(),
  username      text not null unique,
  password_hash text not null,
  role          text not null check (role in ('super_admin', 'admin')),
  display_name  text not null default '',
  note          text not null default '',
  is_active     boolean not null default true,
  must_change_pw boolean not null default true,
  overrides     jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

create table sessions (
  token_hash text primary key,
  user_id    uuid not null references users on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_user on sessions (user_id);

create table settings (
  id   int primary key default 1 check (id = 1),
  data jsonb not null default '{}'
);
insert into settings (id) values (1);

create table campaigns (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  description  text not null default '',
  organizer    text not null default '',
  color        text not null default 'cobalt',
  captions     jsonb not null default '[]',
  owner_id     uuid references users on delete set null,
  manage_hash  text,
  status       text not null default 'published'
               check (status in ('published', 'pending', 'paused', 'rejected', 'hidden')),
  review_note  text not null default '',
  listed       boolean not null default true,
  featured     boolean not null default false,
  expires_at   timestamptz,
  creator_ip   text not null default '',
  views        int not null default 0,
  downloads    int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index campaigns_owner on campaigns (owner_id);
create index campaigns_list on campaigns (status, listed, created_at desc);

-- campaign_id is null between upload and publishing; leftovers are swept after a day.
create table frames (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid references campaigns on delete cascade,
  path        text not null,
  thumb_path  text not null,
  width       int not null,
  height      int not null,
  bytes       int not null,
  sort        int not null default 0,
  created_at  timestamptz not null default now()
);
create index frames_campaign on frames (campaign_id, sort);
create index frames_orphan on frames (created_at) where campaign_id is null;

create table stats_daily (
  campaign_id uuid not null references campaigns on delete cascade,
  day         date not null default current_date,
  views       int not null default 0,
  downloads   int not null default 0,
  primary key (campaign_id, day)
);

create table reports (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns on delete cascade,
  reason      text not null,
  detail      text not null default '',
  ip_hash     text not null,
  resolved    boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (campaign_id, ip_hash)
);

create table audit_log (
  id         bigserial primary key,
  actor      text not null,
  action     text not null,
  target     text not null default '',
  created_at timestamptz not null default now()
);

create table rate_limits (
  key          text primary key,
  count        int not null,
  window_start timestamptz not null default now()
);
