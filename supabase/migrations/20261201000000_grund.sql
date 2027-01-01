-- Karduas egen data. Butiken, ordrarna och kunderna bor i Shopify.
-- Servern är den enda som når tabellerna, med den hemliga nyckeln, efter att ha kontrollerat kundens inloggning hos Shopify.
-- Radskyddet är på och ingen policy finns. Den publika nyckeln ser därför ingenting, även om den skulle läcka.

create table public.profil (
  kund_id text primary key check (kund_id ~ '^[0-9]{1,24}$'),
  sprak text not null default 'sv' check (sprak in ('sv', 'en')),
  land text not null default 'SE' check (land ~ '^[A-Z]{2}$'),
  stad text,
  aktiv_fot text,
  skapad timestamptz not null default now(),
  uppdaterad timestamptz not null default now()
);

-- Fotpassen, ett per person i familjen. par: { vanster: { langd, bredd?, fel }, hoger: { … }, metod }
create table public.fot (
  kund_id text not null references public.profil on delete cascade,
  id text not null,
  namn text not null,
  par jsonb not null,
  uppdaterad timestamptz not null default now(),
  primary key (kund_id, id)
);

-- Skor som redan sitter bra, som fotpasset kan räkna baklänges från.
create table public.referenssko (
  id bigint generated always as identity primary key,
  kund_id text not null references public.profil on delete cascade,
  marke text not null,
  modell text not null,
  eu numeric(4, 1) not null,
  sitter text not null check (sitter in ('for_liten', 'lite_liten', 'perfekt', 'lite_stor', 'for_stor')),
  skapad timestamptz not null default now()
);
create index on public.referenssko (kund_id);

-- Skohyllan. burna är datumen skon har använts.
create table public.hylla (
  kund_id text not null references public.profil on delete cascade,
  id text not null,
  plats int not null,
  handle text,
  namn text not null,
  bild text,
  form text check (form in ('lag', 'hog', 'ballerina', 'hel', 'skaft')),
  -- Var skon står i en produktbild på vit botten.
  vitt jsonb,
  typ text,
  farg text,
  eu numeric(4, 1),
  inre numeric(5, 1) check (inre between 80 and 420),
  pris numeric(10, 2),
  material text not null,
  vader text[] not null default '{}',
  underlag text[] not null default '{}',
  burna date[] not null default '{}',
  forut int not null default 0 check (forut between 0 and 5000),
  vardad date,
  pa_vag boolean not null default false,
  kom date,
  tillagd date not null default current_date,
  svar text check (svar in ('for_liten', 'lite_liten', 'perfekt', 'lite_stor', 'for_stor')),
  primary key (kund_id, id)
);
create index on public.hylla (handle) where handle is not null and svar is not null;

create table public.svep (
  kund_id text not null references public.profil on delete cascade,
  handle text not null,
  ja boolean not null,
  primary key (kund_id, handle)
);

-- Räknare för AI. Nyckeln innehåller aldrig en IP-adress i klartext, bara ett kvitto som byts varje dygn.
create table public.kvot (
  nyckel text primary key,
  antal int not null default 0 check (antal >= 0),
  galler_till timestamptz not null
);
create index on public.kvot (galler_till);

-- Ångrade köp. Ordernummer och e-post räcker, orsaken är frivillig.
create table public.angra (
  id uuid primary key default gen_random_uuid(),
  ordernummer text not null,
  epost text not null,
  skor text, -- tomt när hela köpet ångras
  namn text,
  sprak text not null default 'sv',
  orsak text,
  kvitto_skickat boolean not null default false,
  -- Har företaget fått sitt mejl? Annars syns ärendet bara här, och npm run koll säger till.
  meddelat boolean not null default false,
  skapad timestamptz not null default now()
);
create index on public.angra (ordernummer);

-- Säg till när storleken finns. En rad per adress, sko och storlek. Raden tas bort när mejlet skickas.
create table public.bevakning (
  id uuid primary key default gen_random_uuid(),
  epost text not null,
  produkt text not null, -- adressen i Shopify. Flera färger kan dela den.
  handle text not null,
  eu numeric(4, 1) not null,
  sprak text not null default 'sv' check (sprak in ('sv', 'en')),
  skapad timestamptz not null default now(),
  unique (epost, handle, eu)
);
create index on public.bevakning (produkt);

alter table public.profil enable row level security;
alter table public.fot enable row level security;
alter table public.referenssko enable row level security;
alter table public.hylla enable row level security;
alter table public.svep enable row level security;
alter table public.kvot enable row level security;
alter table public.angra enable row level security;
alter table public.bevakning enable row level security;
revoke all on public.profil, public.fot, public.referenssko, public.hylla, public.svep, public.kvot, public.angra, public.bevakning from anon, authenticated;
grant select, insert, update, delete on public.profil, public.fot, public.referenssko, public.hylla, public.svep, public.kvot, public.angra, public.bevakning to service_role;

-- Drar från flera kvoter på en gång. Är någon slut dras ingenting, och namnet på den som är slut lämnas tillbaka.
-- p_kvoter: [{ "nyckel": "…", "tak": 10, "galler_till": "2027-01-01T00:00:00Z" }]
create function public.dra_kvot(p_kvoter jsonb, p_antal int default 1) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  k record;
  nu int;
begin
  if p_antal < 1 or p_antal > 10 then raise exception 'antal'; end if;
  -- Alltid samma ordning, så att två samtidiga anrop inte låser varandra.
  for k in select x.nyckel, x.tak, x.galler_till from jsonb_to_recordset(p_kvoter) as x(nyckel text, tak int, galler_till timestamptz) order by x.nyckel loop
    insert into public.kvot (nyckel, antal, galler_till) values (k.nyckel, 0, k.galler_till) on conflict (nyckel) do nothing;
    select antal into nu from public.kvot where nyckel = k.nyckel for update;
    if nu + p_antal > k.tak then
      -- Ångrar allt som dragits hittills i den här funktionen.
      raise exception using errcode = 'KV001', message = k.nyckel;
    end if;
    update public.kvot set antal = antal + p_antal where nyckel = k.nyckel;
  end loop;
  return null;
exception when sqlstate 'KV001' then
  return sqlerrm;
end $$;

-- Lämnar tillbaka när bilden inte blev av.
create function public.ater_kvot(p_nycklar text[], p_antal int default 1) returns void
language sql security invoker set search_path = '' as $$
  update public.kvot set antal = greatest(0, antal - p_antal) where nyckel = any (p_nycklar);
$$;

create function public.las_kvot(p_nyckel text) returns int
language sql stable security invoker set search_path = '' as $$
  select coalesce((select antal from public.kvot where nyckel = p_nyckel and galler_till > now()), 0);
$$;

-- Allt om en kund i samma form som webbläsaren sparar det.
create function public.hamta_kund(p_kund text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'version', p.uppdaterad,
    'aktiv', p.aktiv_fot,
    'stad', p.stad,
    'personer', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'namn', f.namn, 'par', f.par, 'uppdaterad', f.uppdaterad) order by f.uppdaterad) from public.fot f where f.kund_id = p.kund_id), '[]'),
    'hylla', coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'handle', h.handle, 'namn', h.namn, 'bild', h.bild, 'form', h.form, 'vitt', h.vitt, 'typ', h.typ, 'farg', h.farg, 'eu', h.eu, 'inre', h.inre, 'pris', h.pris, 'material', h.material, 'vader', h.vader, 'underlag', h.underlag, 'burna', h.burna, 'forut', h.forut, 'vardad', h.vardad, 'paVag', h.pa_vag, 'kom', h.kom, 'tillagd', h.tillagd, 'svar', h.svar) order by h.plats) from public.hylla h where h.kund_id = p.kund_id), '[]'),
    'svep', coalesce((select jsonb_agg(jsonb_build_object('handle', s.handle, 'ja', s.ja)) from public.svep s where s.kund_id = p.kund_id), '[]')
  ) from public.profil p where p.kund_id = p_kund;
$$;

-- Ersätter allt om kunden i en enda transaktion. Servern har redan kontrollerat innehållet.
-- p_version är den hamta_kund gav, eller tomt om kunden inte fanns. Har någon annan enhet sparat sedan dess blir det nej, så att inget skrivs över.
create function public.spara_kund(p_kund text, p_data jsonb, p_sprak text default 'sv', p_version text default null) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  nu text;
begin
  -- Två som sparar för första gången samtidigt har ingen rad att låsa. Därför låses kundens nummer.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_kund, 0));
  if p_version is not null then
    select pg_catalog.to_jsonb(p.uppdaterad) #>> '{}' into nu from public.profil p where p.kund_id = p_kund;
    if coalesce(nu, '') <> p_version then raise exception using errcode = 'KV409', message = 'ändrat'; end if;
  end if;
  insert into public.profil (kund_id, sprak, stad, aktiv_fot) values (p_kund, p_sprak, p_data ->> 'stad', p_data ->> 'aktiv')
    on conflict (kund_id) do update set sprak = excluded.sprak, stad = excluded.stad, aktiv_fot = excluded.aktiv_fot, uppdaterad = clock_timestamp();
  delete from public.fot where kund_id = p_kund;
  insert into public.fot (kund_id, id, namn, par, uppdaterad)
    select p_kund, x.id, x.namn, x.par, x.uppdaterad from jsonb_to_recordset(p_data -> 'personer') as x(id text, namn text, par jsonb, uppdaterad timestamptz);
  delete from public.hylla where kund_id = p_kund;
  insert into public.hylla (kund_id, id, plats, handle, namn, bild, form, vitt, typ, farg, eu, inre, pris, material, vader, underlag, burna, forut, vardad, pa_vag, kom, tillagd, svar)
    select p_kund, r.sko ->> 'id', r.plats, r.sko ->> 'handle', r.sko ->> 'namn', r.sko ->> 'bild', r.sko ->> 'form', nullif(r.sko -> 'vitt', 'null'), r.sko ->> 'typ', r.sko ->> 'farg', (r.sko ->> 'eu')::numeric, (r.sko ->> 'inre')::numeric, (r.sko ->> 'pris')::numeric, r.sko ->> 'material',
      array(select jsonb_array_elements_text(r.sko -> 'vader')), array(select jsonb_array_elements_text(r.sko -> 'underlag')), array(select jsonb_array_elements_text(r.sko -> 'burna')::date),
      (r.sko ->> 'forut')::int, (r.sko ->> 'vardad')::date, (r.sko ->> 'paVag')::boolean, (r.sko ->> 'kom')::date, (r.sko ->> 'tillagd')::date, r.sko ->> 'svar'
    from jsonb_array_elements(p_data -> 'hylla') with ordinality as r(sko, plats);
  delete from public.svep where kund_id = p_kund;
  insert into public.svep (kund_id, handle, ja)
    select distinct on (x.handle) p_kund, x.handle, x.ja from jsonb_to_recordset(p_data -> 'svep') as x(handle text, ja boolean);
end $$;

-- Hur skorna satt, per modell och storlek. När en modell har minst 20 svar kan gränserna i Shopify flyttas.
create view public.passvar with (security_invoker = true) as
  select handle, eu, svar, count(*)::int as antal from public.hylla where handle is not null and svar is not null group by handle, eu, svar;
revoke all on public.passvar from anon, authenticated;
grant select on public.passvar to service_role;

-- Gamla räknare, två år gamla ångerärenden och bevakningar som ingen fick svar på städas. Körs varje natt, se längst ner.
create function public.stada() returns void
language sql security invoker set search_path = '' as $$
  delete from public.kvot where galler_till < now();
  delete from public.angra where skapad < now() - interval '2 years';
  delete from public.bevakning where skapad < now() - interval '90 days';
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;

-- Städningen går av sig själv klockan 03.17 varje natt. Finns inte schemaläggaren, som på en utvecklingsdator, hoppas det över.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('stada', '17 3 * * *', 'select public.stada()');
  end if;
end $$;
