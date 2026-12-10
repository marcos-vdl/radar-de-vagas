-- Radar de Vagas: etapas 2 a 5
-- Fontes de vagas, cache das buscas e cota diária da IA.
-- Essas tabelas são internas: só as Edge Functions (service_role) mexem nelas.

-- ---------------------------------------------------------------
-- Fontes de vagas (páginas de carreira com API pública oficial)
-- Para incluir uma empresa: Table Editor > fontes > Insert row.
--   tipo = greenhouse | lever | ashby   e   slug = o nome da empresa no endereço
--   ex.: boards.greenhouse.io/wildlifestudios  ->  slug = wildlifestudios
-- ---------------------------------------------------------------
create table public.fontes (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('greenhouse', 'lever', 'ashby')),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9_-]{0,80}$'),
  nome text not null check (char_length(nome) between 1 and 120),
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (tipo, slug)
);

insert into public.fontes (tipo, slug, nome) values
  ('greenhouse', 'wildlifestudios', 'Wildlife Studios'),
  ('greenhouse', 'gitlab', 'GitLab'),
  ('ashby', 'supabase', 'Supabase'),
  ('ashby', 'ashby', 'Ashby'),
  ('lever', 'palantir', 'Palantir')
on conflict do nothing;

-- ---------------------------------------------------------------
-- Cache das respostas das fontes (12 h), para não repetir chamadas
-- ---------------------------------------------------------------
create table public.vagas_cache (
  chave text primary key check (char_length(chave) <= 200),
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Cota diária da IA por pessoa
-- ---------------------------------------------------------------
create table public.uso_ia (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  chamadas integer not null default 0,
  primary key (usuario_id, dia)
);

-- Soma 1 e devolve o total do dia; se passar do limite, não soma e devolve -1
create or replace function public.consumir_cota_ia(p_usuario uuid, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dia date := (now() at time zone 'America/Sao_Paulo')::date;
  v_total integer;
begin
  insert into public.uso_ia as u (usuario_id, dia, chamadas)
  values (p_usuario, v_dia, 1)
  on conflict (usuario_id, dia) do update
    set chamadas = u.chamadas + 1
    where u.chamadas < p_limite
  returning chamadas into v_total;
  return coalesce(v_total, -1);
end;
$$;

-- RLS ligado e nenhuma policy: anon e authenticated não enxergam nada.
alter table public.fontes enable row level security;
alter table public.vagas_cache enable row level security;
alter table public.uso_ia enable row level security;

revoke all on public.fontes, public.vagas_cache, public.uso_ia from anon, authenticated;
revoke all on function public.consumir_cota_ia(uuid, integer) from public, anon, authenticated;
grant execute on function public.consumir_cota_ia(uuid, integer) to service_role;
grant select, insert, update, delete on public.fontes, public.vagas_cache, public.uso_ia to service_role;
