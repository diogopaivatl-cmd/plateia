-- Plateia: contato novo (cadastrado no painel) e link público de cadastro.
--
-- O link é um formulário público (formularios.publico = true) com endereço
-- próprio (formularios.slug). Desligar "publico" desliga o link.

alter table public.formularios add column slug text unique;

-- Gravação comum aos dois caminhos. Fica no schema privado (fora da Data API) e
-- é SECURITY INVOKER: chamada pelo painel, o RLS vale; chamada pela função
-- pública abaixo, roda com os direitos dela.
-- Dados existentes nunca são sobrescritos, só completados.
create or replace function privado.gravar_contato(
  p_conta_id uuid,
  p_nome text,
  p_email text,
  p_telefone text,
  p_perfil text,
  p_origem text,
  p_observacoes text,
  p_temas text[],
  p_aceite boolean,
  p_via text -- manual | formulario
)
returns table (pessoa_id uuid, existia boolean)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
  v_existia boolean := true;
  v_nome text := nullif(left(trim(p_nome), 120), '');
  v_email text := nullif(lower(trim(p_email)), '');
  v_telefone text := nullif(left(trim(p_telefone), 40), '');
  v_digitos text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_perfil perfil_pessoa := case when p_perfil in ('pessoal', 'lider', 'empresa')
                                 then p_perfil::perfil_pessoa else 'desconhecido' end;
  v_origem text := nullif(left(trim(p_origem), 60), '');
  v_obs text := nullif(left(trim(p_observacoes), 2000), '');
begin
  if v_nome is null then
    raise exception 'Nome obrigatório';
  end if;
  if v_email is null and length(v_digitos) < 10 then
    raise exception 'Informe um e-mail ou WhatsApp com DDD';
  end if;
  if v_email is not null and (length(v_email) > 254 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$') then
    raise exception 'E-mail inválido';
  end if;

  -- 1º pelo e-mail.
  if v_email is not null then
    select p.id into v_id from pessoas p
    where p.conta_id = p_conta_id and p.email::text = v_email;
  end if;

  -- 2º pelo telefone (DDD + número). Com e-mail informado, só vale para ficha
  -- que ainda não tem e-mail: duas pessoas podem dividir o mesmo telefone.
  if v_id is null and length(v_digitos) >= 10 then
    if length(v_digitos) in (12, 13) and v_digitos like '55%' then
      v_digitos := substr(v_digitos, 3);
    end if;
    select p.id into v_id from pessoas p
    where p.conta_id = p_conta_id
      and p.telefone is not null
      and (v_email is null or p.email is null)
      and regexp_replace(regexp_replace(p.telefone, '\D', '', 'g'), '^55(?=\d{10,11}$)', '') = v_digitos
    order by p.created_at limit 1;
  end if;

  if v_id is null then
    insert into pessoas (conta_id, nome, email, telefone, perfil, origem, observacoes)
    values (p_conta_id, v_nome, v_email, v_telefone, v_perfil, v_origem, v_obs)
    on conflict (conta_id, email) do nothing
    returning id into v_id;
    v_existia := v_id is null;
    if v_id is null then -- outra gravação chegou um instante antes
      select p.id into v_id from pessoas p
      where p.conta_id = p_conta_id and p.email::text = v_email;
    end if;
  end if;

  if v_existia then
    update pessoas p set
      nome        = coalesce(p.nome, v_nome),
      email       = coalesce(p.email, v_email),
      telefone    = coalesce(p.telefone, v_telefone),
      perfil      = case when p.perfil = 'desconhecido' then v_perfil else p.perfil end,
      origem      = coalesce(p.origem, v_origem),
      observacoes = case when v_obs is null then p.observacoes
                         else concat_ws(E'\n', p.observacoes, v_obs) end,
      updated_at  = now()
    where p.id = v_id and p.conta_id = p_conta_id;
  end if;

  -- Só temas que a conta já tem.
  insert into pessoa_tags (conta_id, pessoa_id, tag_id, origem)
  select p_conta_id, v_id, t.id, p_via from tags t
  where t.conta_id = p_conta_id and t.nome = any (coalesce(p_temas, '{}'))
  on conflict on constraint pessoa_tags_pkey do nothing;

  -- Aceite explícito, com data e origem. Não repete se já estiver ativo.
  if p_aceite is true and not coalesce((
    select c.concedido from consentimentos c
    where c.conta_id = p_conta_id and c.pessoa_id = v_id and c.tipo = 'newsletter'
    order by c.created_at desc limit 1), false)
  then
    insert into consentimentos (conta_id, pessoa_id, tipo, concedido, origem)
    values (p_conta_id, v_id, 'newsletter', true, p_via);
  end if;

  return query select v_id, v_existia;
end;
$$;

revoke execute on function privado.gravar_contato(uuid, text, text, text, text, text, text, text[], boolean, text) from public, anon;
grant execute on function privado.gravar_contato(uuid, text, text, text, text, text, text, text[], boolean, text) to authenticated;

-- Painel: contato novo.
create or replace function public.novo_contato(
  p_conta_id uuid,
  p_nome text,
  p_email text,
  p_telefone text,
  p_perfil text,
  p_origem text,
  p_observacoes text,
  p_temas text[],
  p_aceite boolean
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare r record;
begin
  if not exists (select 1 from membros m where m.conta_id = p_conta_id
                 and m.user_id = auth.uid() and m.papel <> 'leitor') then
    raise exception 'Sem permissão nesta conta';
  end if;
  select * into r from privado.gravar_contato(p_conta_id, p_nome, p_email, p_telefone,
    p_perfil, p_origem, p_observacoes, p_temas, p_aceite, 'manual');
  return jsonb_build_object('id', r.pessoa_id, 'existia', r.existia);
end;
$$;

revoke execute on function public.novo_contato(uuid, text, text, text, text, text, text, text[], boolean) from public, anon;
grant execute on function public.novo_contato(uuid, text, text, text, text, text, text, text[], boolean) to authenticated;

-- Painel: devolve o endereço do link de cadastro da conta, criando na primeira vez.
create or replace function public.link_cadastro(p_conta_id uuid)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_slug text;
  v_base text;
begin
  if not privado.is_membro(p_conta_id) then
    raise exception 'Sem acesso a esta conta';
  end if;
  perform pg_advisory_xact_lock(hashtext('link_cadastro' || p_conta_id::text));

  select f.slug into v_slug from formularios f
  where f.conta_id = p_conta_id and f.slug is not null order by f.created_at limit 1;
  if v_slug is not null then return v_slug; end if;

  select trim(both '-' from regexp_replace(
           translate(lower(c.nome), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'),
           '[^a-z0-9]+', '-', 'g'))
    into v_base from contas c where c.id = p_conta_id;
  v_base := coalesce(nullif(left(v_base, 50), ''), 'cadastro');

  -- O RLS esconde links de outras contas, então a colisão só aparece ao gravar.
  begin
    insert into formularios (conta_id, titulo, publico, slug)
    values (p_conta_id, 'Link de cadastro', true, v_base) returning slug into v_slug;
  exception when unique_violation then
    insert into formularios (conta_id, titulo, publico, slug)
    values (p_conta_id, 'Link de cadastro', true,
            v_base || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 5))
    returning slug into v_slug;
  end;
  return v_slug;
end;
$$;

revoke execute on function public.link_cadastro(uuid) from public, anon;
grant execute on function public.link_cadastro(uuid) to authenticated;

-- Página pública: só o necessário para vestir a página (nome, logo, cores, temas
-- já classificados em uma trilha). SECURITY DEFINER de propósito: o visitante
-- não tem acesso a nenhuma tabela.
create or replace function public.pagina_cadastro(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'nome', c.nome,
    'marca', jsonb_build_object('logo_url', c.marca -> 'logo_url', 'cores', c.marca -> 'cores'),
    'temas', coalesce((select jsonb_agg(t.nome order by t.trilha, t.nome) from tags t
                       where t.conta_id = c.id and t.trilha <> 'outra'), '[]'::jsonb)
  )
  from formularios f join contas c on c.id = f.conta_id
  where f.slug = p_slug and f.publico;
$$;

revoke execute on function public.pagina_cadastro(text) from public;
grant execute on function public.pagina_cadastro(text) to anon, authenticated;

-- Página pública: grava o cadastro. SECURITY DEFINER de propósito.
-- Não informa se a pessoa já estava na base. Tem limite de envios por hora.
create or replace function public.enviar_cadastro(
  p_slug text,
  p_nome text,
  p_email text,
  p_telefone text,
  p_perfil text,
  p_origem text,
  p_temas text[],
  p_aceite boolean
)
returns text -- ok | limite | indisponivel
language plpgsql
security definer
set search_path = public
as $$
declare
  v_form formularios%rowtype;
  v_pessoa uuid;
begin
  select * into v_form from formularios f where f.slug = p_slug and f.publico;
  if not found then return 'indisponivel'; end if;

  if nullif(trim(p_email), '') is null then
    raise exception 'E-mail obrigatório';
  end if;
  if coalesce(array_length(p_temas, 1), 0) > 3 then
    raise exception 'Escolha até 3 temas';
  end if;

  -- Uma palestra cheia cabe com folga; um robô, não.
  if (select count(*) from respostas r where r.conta_id = v_form.conta_id
      and r.formulario_id = v_form.id and r.created_at > now() - interval '1 hour') >= 600
     or (select count(*) from respostas r where r.conta_id = v_form.conta_id
         and r.formulario_id = v_form.id and r.created_at > now() - interval '1 hour'
         and r.conteudo ->> 'email' = lower(trim(p_email))) >= 5
  then
    return 'limite';
  end if;

  select g.pessoa_id into v_pessoa from privado.gravar_contato(v_form.conta_id, p_nome, p_email,
    p_telefone, p_perfil, p_origem, null, p_temas, p_aceite, 'formulario') g;

  -- Guarda o que foi enviado, mesmo que a ficha já tivesse outros dados.
  insert into respostas (conta_id, formulario_id, pessoa_id, conteudo)
  values (v_form.conta_id, v_form.id, v_pessoa, jsonb_strip_nulls(jsonb_build_object(
    'nome', left(trim(p_nome), 120), 'email', lower(trim(p_email)),
    'telefone', nullif(left(trim(p_telefone), 40), ''), 'perfil', left(p_perfil, 20),
    'origem', nullif(left(trim(p_origem), 60), ''),
    'temas', (select jsonb_agg(left(x, 120)) from unnest(p_temas) x),
    'newsletter', coalesce(p_aceite, false))));
  return 'ok';
end;
$$;

revoke execute on function public.enviar_cadastro(text, text, text, text, text, text, text[], boolean) from public;
grant execute on function public.enviar_cadastro(text, text, text, text, text, text, text[], boolean) to anon, authenticated;
