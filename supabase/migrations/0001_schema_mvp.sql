-- Portici: schema dell'MVP
-- Da incollare ed eseguire nello SQL Editor di Supabase (una sola volta).

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------
-- Profili
-- ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null unique check (char_length(nickname) between 3 and 30),
  neighborhood text not null,
  avatar_url text,
  -- visibilità predefinita dei libri: 'private' = solo io, 'public' = tutti
  -- (in futuro: 'followers', 'group')
  default_visibility text not null default 'public'
    check (default_visibility in ('private', 'public')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index profiles_nickname_ci on public.profiles (lower(nickname));

-- Alla registrazione crea il profilo dai metadati inviati dal sito.
-- Blocca chi non ha dichiarato almeno 14 anni.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if coalesce((new.raw_user_meta_data ->> 'age_ok')::boolean, false) is not true then
    raise exception 'Per iscriversi servono almeno 14 anni';
  end if;
  insert into public.profiles (id, nickname, neighborhood)
  values (
    new.id,
    new.raw_user_meta_data ->> 'nickname',
    coalesce(new.raw_user_meta_data ->> 'neighborhood', 'Non indicato')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------
-- Opere (catalogo generale) e copie fisiche
-- ---------------------------------------------------------------
create table public.works (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 300),
  author text not null default '' check (char_length(author) <= 300),
  description text,
  cover_url text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index works_title_trgm on public.works using gin (title gin_trgm_ops);
create index works_author_trgm on public.works using gin (author gin_trgm_ops);

create table public.copies (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.works (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  -- dati dell'edizione
  isbn text check (isbn is null or isbn ~ '^[0-9X]{10,13}$'),
  publisher text,
  published_year int,
  cover_url text,
  -- dati della copia
  tags text[] not null default '{}',
  shelf text,
  notes text,
  visibility text not null default 'public' check (visibility in ('private', 'public')),
  lendable boolean not null default true,
  -- falso quando la copia è impegnata in un prestito (aggiornato dalle funzioni dei prestiti)
  available boolean not null default true,
  created_at timestamptz not null default now()
);
create index copies_owner on public.copies (owner_id);
create index copies_work on public.copies (work_id);
create index copies_isbn on public.copies (isbn);

-- ---------------------------------------------------------------
-- Prestiti
-- requested -> accepted (si concorda luogo e data) -> scheduled -> active -> returned
-- In qualsiasi momento prima della consegna: rejected / cancelled
-- ---------------------------------------------------------------
create table public.loans (
  id uuid primary key default gen_random_uuid(),
  copy_id uuid not null references public.copies (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  borrower_id uuid references public.profiles (id) on delete set null,
  status text not null default 'requested'
    check (status in ('requested', 'accepted', 'scheduled', 'active', 'returned', 'rejected', 'cancelled')),
  message text check (char_length(message) <= 500),
  place text,
  meet_at timestamptz,
  place_note text check (char_length(place_note) <= 300),
  proposed_by uuid references public.profiles (id) on delete set null,
  handed_at timestamptz,
  due_at timestamptz,
  borrower_returned_at timestamptz,
  returned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index loans_owner on public.loans (owner_id);
create index loans_borrower on public.loans (borrower_id);
create index loans_copy on public.loans (copy_id);
-- una sola richiesta aperta per persona e copia
create unique index loans_one_open_request
  on public.loans (copy_id, borrower_id)
  where status in ('requested', 'accepted', 'scheduled', 'active');

-- ---------------------------------------------------------------
-- Notifiche in app
-- ---------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  loan_id uuid references public.loans (id) on delete set null,
  kind text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user on public.notifications (user_id, read_at);

-- ---------------------------------------------------------------
-- Stati di lettura e recensioni (legati all'opera)
-- ---------------------------------------------------------------
create table public.reading_status (
  user_id uuid not null references public.profiles (id) on delete cascade,
  work_id uuid not null references public.works (id) on delete cascade,
  status text not null check (status in ('to_read', 'reading', 'paused', 'read', 'abandoned')),
  updated_at timestamptz not null default now(),
  primary key (user_id, work_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  work_id uuid not null references public.works (id) on delete cascade,
  rating numeric(2, 1) not null check (rating >= 1 and rating <= 5 and rating * 2 = floor(rating * 2)),
  body text check (char_length(body) <= 5000),
  has_spoiler boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, work_id)
);

-- ---------------------------------------------------------------
-- Sicurezza (Row Level Security)
-- ---------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.works enable row level security;
alter table public.copies enable row level security;
alter table public.loans enable row level security;
alter table public.notifications enable row level security;
alter table public.reading_status enable row level security;
alter table public.reviews enable row level security;

-- Nessun accesso ai visitatori non registrati
revoke all on all tables in schema public from anon;

-- profili: tutti gli utenti registrati vedono nickname e quartiere
create policy "profili visibili agli utenti" on public.profiles
  for select to authenticated using (true);
create policy "modifico il mio profilo" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (nickname, neighborhood, avatar_url, default_visibility) on public.profiles to authenticated;

-- opere: catalogo comune
create policy "opere visibili" on public.works
  for select to authenticated using (true);
create policy "aggiungo opere" on public.works
  for insert to authenticated with check (created_by = auth.uid());

-- copie: le mie, quelle pubbliche, quelle che ho in prestito
create policy "copie visibili" on public.copies
  for select to authenticated using (
    owner_id = auth.uid()
    or visibility = 'public'
    or exists (select 1 from public.loans l where l.copy_id = copies.id and l.borrower_id = auth.uid())
  );
create policy "aggiungo le mie copie" on public.copies
  for insert to authenticated with check (owner_id = auth.uid());
create policy "modifico le mie copie" on public.copies
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
revoke update on public.copies from authenticated;
grant update (visibility, lendable, shelf, tags, notes, cover_url, publisher, published_year) on public.copies to authenticated;
create policy "elimino le mie copie" on public.copies
  for delete to authenticated using (owner_id = auth.uid());

-- prestiti: solo le due persone coinvolte. Le modifiche passano dalle funzioni sotto.
create policy "vedo i miei prestiti" on public.loans
  for select to authenticated using (owner_id = auth.uid() or borrower_id = auth.uid());
revoke insert, update, delete on public.loans from authenticated;

-- notifiche
create policy "vedo le mie notifiche" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "segno lette le mie notifiche" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke insert, delete on public.notifications from authenticated;

-- stati di lettura: privati
create policy "i miei stati di lettura" on public.reading_status
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- recensioni: pubbliche per gli utenti, modificabili dall'autore
create policy "recensioni visibili" on public.reviews
  for select to authenticated using (true);
create policy "scrivo le mie recensioni" on public.reviews
  for insert to authenticated with check (user_id = auth.uid());
create policy "modifico le mie recensioni" on public.reviews
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "elimino le mie recensioni" on public.reviews
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------
-- Funzioni dei prestiti (controllano chi può fare cosa e in quale stato)
-- ---------------------------------------------------------------
create or replace function public.notify(p_user uuid, p_loan uuid, p_kind text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, loan_id, kind) values (p_user, p_loan, p_kind);
$$;
revoke execute on function public.notify(uuid, uuid, text) from public, anon, authenticated;

create or replace function public.request_loan(p_copy uuid, p_message text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  c public.copies;
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'Accesso richiesto'; end if;
  select * into c from public.copies where id = p_copy;
  if c.id is null or c.visibility <> 'public' or not c.lendable then
    raise exception 'Questo libro non si può chiedere in prestito';
  end if;
  if c.owner_id = auth.uid() then raise exception 'Il libro è già tuo'; end if;
  if not c.available then raise exception 'Il libro è già in prestito'; end if;
  insert into public.loans (copy_id, owner_id, borrower_id, message)
  values (c.id, c.owner_id, auth.uid(), nullif(trim(p_message), ''))
  returning id into new_id;
  perform public.notify(c.owner_id, new_id, 'loan_requested');
  return new_id;
end;
$$;

-- p_action: accept | reject | cancel | propose | confirm_place | handover | borrower_returned | confirm_return
create or replace function public.loan_action(
  p_loan uuid,
  p_action text,
  p_place text default null,
  p_meet_at timestamptz default null,
  p_note text default null
)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  l public.loans;
  me uuid := auth.uid();
  is_owner boolean;
  is_borrower boolean;
  other uuid;
begin
  select * into l from public.loans where id = p_loan for update;
  if l.id is null then raise exception 'Prestito non trovato'; end if;
  is_owner := l.owner_id = me;
  is_borrower := l.borrower_id = me;
  if not (is_owner or is_borrower) then raise exception 'Non autorizzato'; end if;
  other := case when is_owner then l.borrower_id else l.owner_id end;

  if p_action = 'accept' then
    if not is_owner or l.status <> 'requested' then raise exception 'Azione non consentita'; end if;
    if exists (select 1 from public.loans x where x.copy_id = l.copy_id and x.id <> l.id
               and x.status in ('accepted', 'scheduled', 'active')) then
      raise exception 'Il libro è già impegnato in un altro prestito';
    end if;
    if p_place is null or p_meet_at is null then raise exception 'Indica luogo e data'; end if;
    update public.loans set status = 'accepted', place = p_place, meet_at = p_meet_at,
      place_note = nullif(trim(p_note), ''), proposed_by = me, updated_at = now() where id = l.id;
    perform public.notify(other, l.id, 'loan_accepted');

  elsif p_action = 'reject' then
    if not is_owner or l.status not in ('requested', 'accepted') then raise exception 'Azione non consentita'; end if;
    update public.loans set status = 'rejected', updated_at = now() where id = l.id;
    perform public.notify(other, l.id, 'loan_rejected');

  elsif p_action = 'cancel' then
    if not is_borrower or l.status not in ('requested', 'accepted', 'scheduled') then raise exception 'Azione non consentita'; end if;
    update public.loans set status = 'cancelled', updated_at = now() where id = l.id;
    perform public.notify(other, l.id, 'loan_cancelled');

  elsif p_action = 'propose' then
    if l.status not in ('accepted', 'scheduled') then raise exception 'Azione non consentita'; end if;
    if p_place is null or p_meet_at is null then raise exception 'Indica luogo e data'; end if;
    update public.loans set status = 'accepted', place = p_place, meet_at = p_meet_at,
      place_note = nullif(trim(p_note), ''), proposed_by = me, updated_at = now() where id = l.id;
    perform public.notify(other, l.id, 'place_proposed');

  elsif p_action = 'confirm_place' then
    if l.status <> 'accepted' or l.proposed_by = me then raise exception 'Azione non consentita'; end if;
    update public.loans set status = 'scheduled', updated_at = now() where id = l.id;
    perform public.notify(other, l.id, 'place_confirmed');

  elsif p_action = 'handover' then
    if not is_owner or l.status not in ('accepted', 'scheduled') then raise exception 'Azione non consentita'; end if;
    update public.loans set status = 'active', handed_at = now(), due_at = now() + interval '30 days',
      updated_at = now() where id = l.id;
    perform public.notify(other, l.id, 'loan_started');

  elsif p_action = 'borrower_returned' then
    if not is_borrower or l.status <> 'active' then raise exception 'Azione non consentita'; end if;
    update public.loans set borrower_returned_at = now(), updated_at = now() where id = l.id;
    perform public.notify(other, l.id, 'borrower_returned');

  elsif p_action = 'confirm_return' then
    if not is_owner or l.status <> 'active' then raise exception 'Azione non consentita'; end if;
    update public.loans set status = 'returned', returned_at = now(), updated_at = now() where id = l.id;
    perform public.notify(other, l.id, 'loan_returned');

  else
    raise exception 'Azione sconosciuta';
  end if;

  update public.copies set available = not exists (
    select 1 from public.loans x where x.copy_id = l.copy_id and x.status in ('accepted', 'scheduled', 'active')
  ) where id = l.copy_id;

  return p_action;
end;
$$;

grant execute on function public.request_loan(uuid, text) to authenticated;
grant execute on function public.loan_action(uuid, text, text, timestamptz, text) to authenticated;

-- ---------------------------------------------------------------
-- Dashboard admin
-- ---------------------------------------------------------------
create or replace function public.admin_stats()
returns json
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Solo per l''admin'; end if;
  return json_build_object(
    'users', (select count(*) from public.profiles),
    'books', (select count(*) from public.copies),
    'works', (select count(*) from public.works),
    'active_loans', (select count(*) from public.loans where status = 'active'),
    'open_requests', (select count(*) from public.loans where status in ('requested', 'accepted', 'scheduled')),
    'completed_loans', (select count(*) from public.loans where status = 'returned'),
    'reviews', (select count(*) from public.reviews)
  );
end;
$$;
grant execute on function public.admin_stats() to authenticated;

-- ---------------------------------------------------------------
-- Eliminazione dell'account (dall'utente stesso)
-- ---------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Accesso richiesto'; end if;
  -- avvisa l'altra persona dei prestiti non ancora consegnati, che vengono annullati
  insert into public.notifications (user_id, loan_id, kind)
    select case when owner_id = me then borrower_id else owner_id end, id, 'account_deleted'
    from public.loans
    where (owner_id = me or borrower_id = me)
      and status in ('requested', 'accepted', 'scheduled')
      and borrower_id is not null;
  update public.loans set status = 'cancelled', updated_at = now()
    where borrower_id = me and status in ('requested', 'accepted', 'scheduled');
  update public.copies c set available = not exists (
    select 1 from public.loans x where x.copy_id = c.id and x.status in ('accepted', 'scheduled', 'active')
  ) where c.id in (select copy_id from public.loans where borrower_id = me);
  delete from auth.users where id = me;
end;
$$;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------
-- Controllo del nickname prima della registrazione
-- ---------------------------------------------------------------
create or replace function public.nickname_taken(p_nickname text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where lower(nickname) = lower(trim(p_nickname)));
$$;
grant execute on function public.nickname_taken(text) to anon, authenticated;
