-- Phase 0 마이그레이션 (2026-12-17 원격 DB에 적용). 순서대로 실행한다.

-- 1. tighten_profiles_privileges
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

-- 2. create_events_and_participants
create table public.events (
    id           uuid primary key default gen_random_uuid(),
    host_id      uuid not null references public.profiles (id),
    title        text not null check (char_length(btrim(title)) between 1 and 50),
    description  text check (char_length(description) <= 2000),
    starts_at    timestamptz not null,
    location     text not null check (char_length(btrim(location)) between 1 and 100),
    capacity     int check (capacity between 1 and 500),
    cancelled_at timestamptz,
    created_at   timestamptz not null default now(),
    updated_at   timestamptz not null default now()
);

create table public.event_participants (
    id           uuid primary key default gen_random_uuid(),
    event_id     uuid not null references public.events (id) on delete cascade,
    user_id      uuid not null references public.profiles (id) on delete cascade,
    response     text not null check (response in ('attending', 'declined', 'maybe')),
    display_name text not null
        check (display_name = btrim(display_name) and char_length(display_name) between 1 and 20),
    attending_at timestamptz,
    updated_at   timestamptz not null default now(),
    unique (event_id, user_id),
    unique (event_id, display_name),
    check (response <> 'attending' or attending_at is not null)
);

create index events_host_starts_idx on public.events (host_id, starts_at);
create index event_participants_queue_idx on public.event_participants (event_id, attending_at);
create index event_participants_user_idx on public.event_participants (user_id);

create trigger events_set_updated_at before update on public.events
    for each row execute function public.set_updated_at();
create trigger event_participants_set_updated_at before update on public.event_participants
    for each row execute function public.set_updated_at();

alter table public.events enable row level security;
alter table public.event_participants enable row level security;
revoke all on table public.events, public.event_participants from anon, authenticated;

-- 3. add_event_rls_policies
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create function private.is_event_host(p_event_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.events
                   where id = p_event_id and host_id = (select auth.uid()));
$$;

create function private.is_event_member(p_event_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
    select private.is_event_host(p_event_id)
        or exists (select 1 from public.event_participants
                   where event_id = p_event_id and user_id = (select auth.uid()));
$$;

revoke execute on function private.is_event_host(uuid), private.is_event_member(uuid) from public, anon;
grant execute on function private.is_event_host(uuid), private.is_event_member(uuid) to authenticated;

grant select on public.events, public.event_participants to authenticated;
grant update (title, description, starts_at, location, capacity, cancelled_at)
    on public.events to authenticated;
grant delete on public.event_participants to authenticated;

create policy events_select on public.events for select to authenticated
    using (host_id = (select auth.uid()) or private.is_event_member(id));
create policy events_update on public.events for update to authenticated
    using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));

create policy participants_select on public.event_participants for select to authenticated
    using (private.is_event_member(event_id));
create policy participants_delete on public.event_participants for delete to authenticated
    using (private.is_event_host(event_id) and user_id <> (select auth.uid()));

-- 4. add_get_public_event
create function public.get_public_event(p_event_id uuid)
returns table (title text, description text, starts_at timestamptz, location text,
               capacity int, cancelled_at timestamptz, attending_count int, host_name text)
language sql stable security definer set search_path = '' as $$
    select e.title, e.description, e.starts_at, e.location, e.capacity, e.cancelled_at,
           least((select count(*)::int from public.event_participants p
                  where p.event_id = e.id and p.response = 'attending'), e.capacity),
           (select p.display_name from public.event_participants p
            where p.event_id = e.id and p.user_id = e.host_id)
    from public.events e
    where e.id = p_event_id;
$$;

revoke execute on function public.get_public_event(uuid) from public;
grant execute on function public.get_public_event(uuid) to anon, authenticated;
