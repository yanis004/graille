-- =====================================================================
--  Graille : la base de données (Supabase / PostgreSQL)
--
--  À coller tel quel dans Supabase > SQL Editor > New query > Run.
--  Le script peut être relancé sans risque : il ne recrée que ce qui manque.
--
--  Qui peut faire quoi (Row Level Security) :
--    · tout le monde, même sans compte, peut LIRE les restos, avis, listes et profils
--    · il faut être connecté pour écrire, et on ne modifie que ce qui est à soi
--    · les envies (« À graille ») restent privées
--    · un resto ajouté par un membre reste « en attente » (visible par lui seul)
--      jusqu'à ce qu'un admin le valide depuis l'espace admin du site
-- =====================================================================


-- ---------------------------------------------------------------------
--  Profils : un par compte, créé automatiquement à l'inscription
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  pseudo      text not null check (pseudo ~ '^[[:alnum:]._-]{2,24}$'),
  top         text[] not null default '{}' check (cardinality(top) <= 4),
  badges      text[] not null default '{}' check (cardinality(badges) <= 60),
  created_at  timestamptz not null default now()
);
create unique index if not exists profiles_pseudo_unique on public.profiles (lower(pseudo));

-- à l'inscription : on crée le profil avec le pseudo choisi (ou un pseudo par défaut),
-- en ajoutant des chiffres s'il est déjà pris
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  p text := left(regexp_replace(coalesce(new.raw_user_meta_data ->> 'pseudo', ''), '[^[:alnum:]._-]', '', 'g'), 18);
begin
  if char_length(p) < 2 then p := 'graille'; end if;
  while exists (select 1 from public.profiles where lower(pseudo) = lower(p)) loop
    p := left(p, 18) || floor(random() * 10000)::int;
  end loop;
  insert into public.profiles (id, pseudo) values (new.id, p);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
--  Admins : les comptes qui gèrent les enseignes et modèrent le site
--  (on s'y ajoute à la main : voir la dernière ligne du fichier)
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now()
);
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
$$;


-- ---------------------------------------------------------------------
--  Restos
-- ---------------------------------------------------------------------
create table if not exists public.restos (
  id          text primary key default ('u' || replace(gen_random_uuid()::text, '-', ''))
                check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  nom         text not null check (char_length(btrim(nom)) between 1 and 60),
  type        text not null check (type in ('Burger', 'Tacos', 'Poulet', 'Kebab', 'Pizza', 'Sandwich', 'Asiatique')),
  prix        text not null default '€' check (prix in ('€', '€€', '€€€')),
  ville       text not null default 'Indépendant' check (char_length(ville) <= 40),
  lat         double precision check (lat between -90 and 90),
  lon         double precision check (lon between -180 and 180),
  osm         text unique check (osm ~ '^(node|way|relation)/[0-9]{1,15}$'),
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  check ((lat is null) = (lon is null))
);
-- « ok » : visible par tous ; « attente » : proposé par un membre, visible par lui seul ;
-- « masque » : caché par un admin
alter table public.restos add column if not exists statut text not null default 'ok'
  check (statut in ('ok', 'attente', 'masque'));
-- un membre ne choisit ni le statut ni l'auteur : seul un admin le peut
create or replace function public.restos_statut()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.statut := 'attente';
    else
      new.statut := old.statut; new.created_by := old.created_by;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists restos_statut on public.restos;
create trigger restos_statut before insert or update on public.restos
  for each row execute function public.restos_statut();


-- ---------------------------------------------------------------------
--  Avis (une note, des critères, un texte, des médias)
-- ---------------------------------------------------------------------
create table if not exists public.reviews (
  id          text primary key check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  resto_id    text not null references public.restos (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  note        numeric(2, 1) not null default 0 check (note between 0 and 5 and note * 2 = floor(note * 2)),
  coeur       boolean not null default false,
  crit        jsonb not null default '{}' check (jsonb_typeof(crit) = 'object'),
  tags        text[] not null default '{}' check (cardinality(tags) <= 10),
  mode        text not null default '' check (mode in ('', 'Sur place', 'À emporter', 'Livraison')),
  cmd         text not null default '' check (char_length(cmd) <= 120),
  prix        numeric(7, 2) not null default 0 check (prix between 0 and 10000),
  txt         text not null default '' check (char_length(txt) <= 4000),
  date        date not null default current_date,
  media       jsonb not null default '[]' check (jsonb_typeof(media) = 'array' and jsonb_array_length(media) <= 6),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists reviews_resto_idx on public.reviews (resto_id);
create index if not exists reviews_user_idx on public.reviews (user_id);
create index if not exists reviews_date_idx on public.reviews (date desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end;
$$;
drop trigger if exists reviews_touch on public.reviews;
create trigger reviews_touch before update on public.reviews
  for each row execute function public.touch_updated_at();

create table if not exists public.review_likes (
  review_id   text not null references public.reviews (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (review_id, user_id)
);
create index if not exists review_likes_user_idx on public.review_likes (user_id);


-- ---------------------------------------------------------------------
--  Listes
-- ---------------------------------------------------------------------
create table if not exists public.lists (
  id          text primary key check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  owner       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  nom         text not null check (char_length(btrim(nom)) between 1 and 80),
  descr       text not null default '' check (char_length(descr) <= 1000),
  items       text[] not null default '{}' check (cardinality(items) <= 100),
  created_at  timestamptz not null default now()
);
create index if not exists lists_owner_idx on public.lists (owner);

create table if not exists public.list_likes (
  list_id     text not null references public.lists (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (list_id, user_id)
);
create index if not exists list_likes_user_idx on public.list_likes (user_id);


-- ---------------------------------------------------------------------
--  Envies (« À graille ») : privées
-- ---------------------------------------------------------------------
create table if not exists public.envies (
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  resto_id    text not null references public.restos (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, resto_id)
);


-- ---------------------------------------------------------------------
--  Vues prêtes à lire : l'avis avec le pseudo de l'auteur et son nombre de j'aime
--  (security_invoker : la vue respecte les mêmes règles que les tables)
-- ---------------------------------------------------------------------
-- (le lien avec restos cache les avis des restos en attente ou masqués)
create or replace view public.reviews_feed with (security_invoker = true) as
  select r.*, p.pseudo,
         (select count(*) from public.review_likes k where k.review_id = r.id)::int as likes
  from public.reviews r
  join public.profiles p on p.id = r.user_id
  join public.restos s on s.id = r.resto_id;

create or replace view public.lists_feed with (security_invoker = true) as
  select l.*, p.pseudo,
         (select count(*) from public.list_likes k where k.list_id = l.id)::int as likes
  from public.lists l
  join public.profiles p on p.id = l.owner;


-- ---------------------------------------------------------------------
--  Règles d'accès (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.restos       enable row level security;
alter table public.reviews      enable row level security;
alter table public.review_likes enable row level security;
alter table public.lists        enable row level security;
alter table public.list_likes   enable row level security;
alter table public.envies       enable row level security;
alter table public.admins       enable row level security;

-- admins : chacun voit seulement s'il l'est ; personne ne peut s'ajouter depuis le site
drop policy if exists "je vois si je suis admin" on public.admins;
create policy "je vois si je suis admin" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- profils : visibles par tous, chacun modifie le sien
drop policy if exists "profils lisibles" on public.profiles;
create policy "profils lisibles" on public.profiles for select to anon, authenticated using (true);
drop policy if exists "je modifie mon profil" on public.profiles;
create policy "je modifie mon profil" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- restos : les validés sont visibles par tous, ceux en attente par celui qui les a proposés ;
-- il peut corriger le sien tant qu'il attend, ou le supprimer tant que personne d'autre ne l'a noté ;
-- un admin voit et gère tout
drop policy if exists "restos lisibles" on public.restos;
create policy "restos lisibles" on public.restos for select to anon, authenticated
  using (statut = 'ok' or (statut = 'attente' and created_by = (select auth.uid())) or (select public.is_admin()));
drop policy if exists "j'ajoute un resto" on public.restos;
create policy "j'ajoute un resto" on public.restos for insert to authenticated
  with check (created_by = (select auth.uid()));
drop policy if exists "je corrige mon resto" on public.restos;
create policy "je corrige mon resto" on public.restos for update to authenticated
  using ((created_by = (select auth.uid()) and statut = 'attente') or (select public.is_admin()))
  with check (created_by = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "je supprime mon resto" on public.restos;
create policy "je supprime mon resto" on public.restos for delete to authenticated
  using ((created_by = (select auth.uid())
          and not exists (select 1 from public.reviews v where v.resto_id = restos.id and v.user_id <> (select auth.uid())))
         or (select public.is_admin()));

-- avis : visibles par tous, chacun gère les siens
drop policy if exists "avis lisibles" on public.reviews;
create policy "avis lisibles" on public.reviews for select to anon, authenticated using (true);
drop policy if exists "j'écris mes avis" on public.reviews;
-- (on ne note qu'un resto qu'on voit : pas ceux en attente des autres)
create policy "j'écris mes avis" on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.restos s where s.id = resto_id));
drop policy if exists "je modifie mes avis" on public.reviews;
create policy "je modifie mes avis" on public.reviews for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.restos s where s.id = resto_id));
drop policy if exists "je supprime mes avis" on public.reviews;
create policy "je supprime mes avis" on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- j'aime sur les avis
drop policy if exists "likes lisibles" on public.review_likes;
create policy "likes lisibles" on public.review_likes for select to anon, authenticated using (true);
drop policy if exists "j'aime" on public.review_likes;
create policy "j'aime" on public.review_likes for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "je n'aime plus" on public.review_likes;
create policy "je n'aime plus" on public.review_likes for delete to authenticated
  using (user_id = (select auth.uid()));

-- listes
drop policy if exists "listes lisibles" on public.lists;
create policy "listes lisibles" on public.lists for select to anon, authenticated using (true);
drop policy if exists "je crée mes listes" on public.lists;
create policy "je crée mes listes" on public.lists for insert to authenticated
  with check (owner = (select auth.uid()));
drop policy if exists "je modifie mes listes" on public.lists;
create policy "je modifie mes listes" on public.lists for update to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "je supprime mes listes" on public.lists;
create policy "je supprime mes listes" on public.lists for delete to authenticated
  using (owner = (select auth.uid()) or (select public.is_admin()));

-- j'aime sur les listes
drop policy if exists "likes listes lisibles" on public.list_likes;
create policy "likes listes lisibles" on public.list_likes for select to anon, authenticated using (true);
drop policy if exists "j'aime une liste" on public.list_likes;
create policy "j'aime une liste" on public.list_likes for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "je n'aime plus une liste" on public.list_likes;
create policy "je n'aime plus une liste" on public.list_likes for delete to authenticated
  using (user_id = (select auth.uid()));

-- envies : privées
drop policy if exists "mes envies" on public.envies;
create policy "mes envies" on public.envies for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "j'ajoute une envie" on public.envies;
create policy "j'ajoute une envie" on public.envies for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "je retire une envie" on public.envies;
create policy "je retire une envie" on public.envies for delete to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------
--  Photos, GIF et vidéos : un dossier par compte dans le stockage « media »
--  (lecture publique ; 50 Mo max par fichier, la limite du plan gratuit)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;

drop policy if exists "media : j'envoie dans mon dossier" on storage.objects;
create policy "media : j'envoie dans mon dossier" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Supabase demande aussi le droit de lecture pour retrouver un fichier avant de le supprimer
drop policy if exists "media : je vois mes fichiers" on storage.objects;
create policy "media : je vois mes fichiers" on storage.objects for select to authenticated
  using (bucket_id = 'media' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
drop policy if exists "media : je supprime mes fichiers" on storage.objects;
create policy "media : je supprime mes fichiers" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));


-- ---------------------------------------------------------------------
--  Les chaînes de départ (mêmes identifiants que le site, r0 à r18)
-- ---------------------------------------------------------------------
insert into public.restos (id, nom, type, prix, ville, created_by) values
  ('r0',  'McDonald’s',           'Burger',    '€',   'Chaîne', null),
  ('r1',  'Burger King',          'Burger',    '€',   'Chaîne', null),
  ('r2',  'KFC',                  'Poulet',    '€',   'Chaîne', null),
  ('r3',  'O’Tacos',              'Tacos',     '€',   'Chaîne', null),
  ('r4',  'Five Guys',            'Burger',    '€€',  'Chaîne', null),
  ('r5',  'Domino’s',             'Pizza',     '€',   'Chaîne', null),
  ('r6',  'Subway',               'Sandwich',  '€',   'Chaîne', null),
  ('r7',  'Popeyes',              'Poulet',    '€',   'Chaîne', null),
  ('r8',  'Big Fernand',          'Burger',    '€€',  'Chaîne', null),
  ('r10', 'Pitaya',               'Asiatique', '€€',  'Chaîne', null),
  ('r11', 'Pizza Hut',            'Pizza',     '€',   'Chaîne', null),
  ('r12', 'Quick',                'Burger',    '€',   'Chaîne', null),
  ('r13', 'Chamas Tacos',         'Tacos',     '€',   'Chaîne', null),
  ('r14', 'Taco Bell',            'Tacos',     '€',   'Chaîne', null),
  ('r15', 'Sushi Shop',           'Asiatique', '€€€', 'Chaîne', null),
  ('r16', 'Bagelstein',           'Sandwich',  '€€',  'Chaîne', null),
  ('r18', 'Black & White Burger', 'Burger',    '€€',  'Chaîne', null)
on conflict (id) do nothing;


-- ---------------------------------------------------------------------
--  Signalements : un membre signale l'avis d'un autre, l'admin tranche
-- ---------------------------------------------------------------------
create table if not exists public.reports (
  review_id   text not null references public.reviews (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  raison      text not null check (raison in ('insulte', 'faux', 'spam', 'autre')),
  created_at  timestamptz not null default now(),
  primary key (review_id, user_id)
);
alter table public.reports enable row level security;
-- on signale une fois chaque avis, jamais le sien
drop policy if exists "je signale un avis" on public.reports;
create policy "je signale un avis" on public.reports for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.reviews v where v.id = review_id and v.user_id <> (select auth.uid())));
-- chacun voit ses signalements ; l'admin les voit tous
drop policy if exists "je vois mes signalements" on public.reports;
create policy "je vois mes signalements" on public.reports for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
-- l'admin les classe (ou les efface en supprimant l'avis)
drop policy if exists "l'admin classe les signalements" on public.reports;
create policy "l'admin classe les signalements" on public.reports for delete to authenticated
  using ((select public.is_admin()));


-- ---------------------------------------------------------------------
--  Supprimer son compte depuis le site : tout part avec lui
--  (avis, listes, j'aime, envies, signalements, abonnements, commentaires ;
--  ses restos restent, sans auteur).
--  Les photos sont effacées par le site juste avant.
-- ---------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'pas connecté';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------
--  Abonnements : on suit les grailleurs dont on aime les avis (public, comme les j'aime)
-- ---------------------------------------------------------------------
create table if not exists public.follows (
  follower    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  followee    uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index if not exists follows_followee_idx on public.follows (followee);
alter table public.follows enable row level security;
drop policy if exists "abonnements lisibles" on public.follows;
create policy "abonnements lisibles" on public.follows for select to anon, authenticated using (true);
drop policy if exists "je m'abonne" on public.follows;
create policy "je m'abonne" on public.follows for insert to authenticated
  with check (follower = (select auth.uid()));
drop policy if exists "je me désabonne" on public.follows;
create policy "je me désabonne" on public.follows for delete to authenticated
  using (follower = (select auth.uid()));


-- ---------------------------------------------------------------------
--  Commentaires sous les avis
--  (l'auteur du commentaire, l'auteur de l'avis et l'admin peuvent l'effacer)
-- ---------------------------------------------------------------------
create table if not exists public.comments (
  id          text primary key default ('c' || replace(gen_random_uuid()::text, '-', ''))
                check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  review_id   text not null references public.reviews (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  txt         text not null check (char_length(btrim(txt)) between 1 and 500),
  created_at  timestamptz not null default now()
);
create index if not exists comments_review_idx on public.comments (review_id);
create index if not exists comments_user_idx on public.comments (user_id);
alter table public.comments enable row level security;
drop policy if exists "commentaires lisibles" on public.comments;
create policy "commentaires lisibles" on public.comments for select to anon, authenticated using (true);
-- on ne commente qu'un avis qu'on voit (pas ceux d'un resto en attente ou masqué)
drop policy if exists "je commente" on public.comments;
create policy "je commente" on public.comments for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.reviews v join public.restos s on s.id = v.resto_id where v.id = review_id));
drop policy if exists "j'efface un commentaire" on public.comments;
create policy "j'efface un commentaire" on public.comments for delete to authenticated
  using (user_id = (select auth.uid())
         or exists (select 1 from public.reviews v where v.id = review_id and v.user_id = (select auth.uid()))
         or (select public.is_admin()));


-- ---------------------------------------------------------------------
--  Devenir admin : crée d'abord ton compte sur le site, puis remplace
--  TON_PSEUDO par ton pseudo, enlève les deux tirets et lance cette ligne seule.
--  (Pour retirer un admin : delete from public.admins where user_id = ...)
-- ---------------------------------------------------------------------
-- insert into public.admins (user_id) select id from public.profiles where pseudo = 'TON_PSEUDO' on conflict do nothing;
