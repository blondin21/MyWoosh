-- Base Neon PostgreSQL : schéma initial du tableau de bord
create table if not exists app_users (
  id bigserial primary key,
  mywhoosh_id text unique not null,
  username text,
  player_level integer,
  xp bigint,
  virtual_currency numeric,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create table if not exists activities (
  id bigserial primary key,
  app_user_id bigint references app_users(id) on delete cascade,
  mywhoosh_activity_id text,
  activity_date timestamptz,
  name text,
  duration_seconds integer,
  distance_m numeric,
  elevation_gain_m numeric,
  avg_power_w numeric,
  max_power_w numeric,
  avg_hr_bpm numeric,
  max_hr_bpm numeric,
  avg_cadence_rpm numeric,
  calories integer,
  fit_file_url text,
  raw_payload jsonb,
  unique(app_user_id, mywhoosh_activity_id)
);
create table if not exists activity_records (
  id bigserial primary key,
  activity_id bigint references activities(id) on delete cascade,
  elapsed_seconds integer not null,
  power_w numeric,
  heart_rate_bpm integer,
  cadence_rpm numeric,
  speed_mps numeric,
  altitude_m numeric
);
create table if not exists worlds (
  id bigserial primary key,
  app_user_id bigint references app_users(id) on delete cascade,
  world_key text not null,
  name text,
  unlocked boolean,
  distance_km numeric,
  raw_payload jsonb
);
create table if not exists routes (
  id bigserial primary key,
  app_user_id bigint references app_users(id) on delete cascade,
  route_key text not null,
  world_key text,
  name text,
  distance_km numeric,
  completed boolean,
  raw_payload jsonb
);
create table if not exists equipment (
  id bigserial primary key,
  app_user_id bigint references app_users(id) on delete cascade,
  equipment_key text not null,
  category text,
  name text,
  owned boolean,
  unlocked boolean,
  raw_payload jsonb
);


-- Idempotent activity snapshot table used by the dashboard sync route.
CREATE TABLE IF NOT EXISTS mywhoosh_activities (
  whoosh_id text NOT NULL,
  activity_key text NOT NULL,
  activity_date timestamptz NULL,
  activity_name text NULL,
  distance_km double precision NULL,
  duration_seconds double precision NULL,
  avg_power double precision NULL,
  avg_heart_rate double precision NULL,
  raw_data jsonb NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (whoosh_id, activity_key)
);
CREATE INDEX IF NOT EXISTS mywhoosh_activities_user_date_idx
  ON mywhoosh_activities (whoosh_id, activity_date DESC);
