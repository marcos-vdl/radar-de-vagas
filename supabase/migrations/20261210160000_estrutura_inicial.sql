-- Radar de Vagas: estrutura inicial
-- Cada pessoa só enxerga e altera os próprios dados (Row Level Security).

-- ---------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------
create or replace function public.definir_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

-- Usada pelo GitHub Actions para manter o projeto ativo no plano gratuito
create or replace function public.ping()
returns integer
language sql
stable
set search_path = ''
as $$ select 1 $$;

revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;

-- ---------------------------------------------------------------
-- Perfis (um por usuário, criado automaticamente no cadastro)
-- ---------------------------------------------------------------
create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '' check (char_length(nome) <= 120),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create trigger perfis_atualizado_em
  before update on public.perfis
  for each row execute function public.definir_atualizado_em();

create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(left(new.raw_user_meta_data ->> 'nome', 120), ''));
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- ---------------------------------------------------------------
-- Buscas (até 4 termos + filtros)
-- ---------------------------------------------------------------
create table public.buscas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null unique references auth.users (id) on delete cascade,
  termos text[] not null default '{}'
    check (cardinality(termos) <= 4),
  filtros jsonb not null default '{}'::jsonb,
  ultima_visita timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create trigger buscas_atualizado_em
  before update on public.buscas
  for each row execute function public.definir_atualizado_em();

-- ---------------------------------------------------------------
-- Currículo (um por usuário; o PDF fica no Storage)
-- ---------------------------------------------------------------
create table public.curriculos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null unique references auth.users (id) on delete cascade,
  arquivo_caminho text,
  arquivo_nome text,
  texto_extraido text check (char_length(texto_extraido) <= 60000),
  analise jsonb,
  enviado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create trigger curriculos_atualizado_em
  before update on public.curriculos
  for each row execute function public.definir_atualizado_em();

-- ---------------------------------------------------------------
-- Candidaturas (o quadro)
-- ---------------------------------------------------------------
create table public.candidaturas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 200),
  empresa text not null default '' check (char_length(empresa) <= 200),
  local text not null default '' check (char_length(local) <= 200),
  link text check (link is null or link ~* '^https?://'),
  fonte text not null default 'manual',
  descricao text check (char_length(descricao) <= 30000),
  compatibilidade smallint check (compatibilidade between 0 and 100),
  analise jsonb,
  carta text check (char_length(carta) <= 5000),
  etapa text not null default 'salva'
    check (etapa in ('salva', 'enviada', 'entrevista', 'retorno')),
  concluida boolean not null default false,
  nota text check (char_length(nota) <= 2000),
  lembrete_em date,
  enviada_em date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index candidaturas_usuario_idx on public.candidaturas (usuario_id, concluida, etapa);

create trigger candidaturas_atualizado_em
  before update on public.candidaturas
  for each row execute function public.definir_atualizado_em();

-- ---------------------------------------------------------------
-- Acesso: só usuários logados, e só às próprias linhas
-- ---------------------------------------------------------------
alter table public.perfis enable row level security;
alter table public.buscas enable row level security;
alter table public.curriculos enable row level security;
alter table public.candidaturas enable row level security;

grant select, update on public.perfis to authenticated;
grant select, insert, update, delete on public.buscas to authenticated;
grant select, insert, update, delete on public.curriculos to authenticated;
grant select, insert, update, delete on public.candidaturas to authenticated;

create policy "perfil: ver o próprio" on public.perfis
  for select to authenticated using ((select auth.uid()) = id);
create policy "perfil: editar o próprio" on public.perfis
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "buscas: tudo nas próprias" on public.buscas
  for all to authenticated
  using ((select auth.uid()) = usuario_id) with check ((select auth.uid()) = usuario_id);

create policy "curriculos: tudo no próprio" on public.curriculos
  for all to authenticated
  using ((select auth.uid()) = usuario_id) with check ((select auth.uid()) = usuario_id);

create policy "candidaturas: tudo nas próprias" on public.candidaturas
  for all to authenticated
  using ((select auth.uid()) = usuario_id) with check ((select auth.uid()) = usuario_id);

-- ---------------------------------------------------------------
-- Storage: PDFs privados, cada um na pasta com o próprio id
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('curriculos', 'curriculos', false, 5242880, array['application/pdf'])
on conflict (id) do nothing;

create policy "curriculos: ler os próprios" on storage.objects
  for select to authenticated
  using (bucket_id = 'curriculos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "curriculos: enviar os próprios" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'curriculos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "curriculos: trocar os próprios" on storage.objects
  for update to authenticated
  using (bucket_id = 'curriculos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "curriculos: apagar os próprios" on storage.objects
  for delete to authenticated
  using (bucket_id = 'curriculos' and (storage.foldername(name))[1] = (select auth.uid())::text);
