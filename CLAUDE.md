# Plateia

Base de relacionamento com IA para quem ensina: educadores, mentores, palestrantes e facilitadores independentes.
Cada pessoa que passou por um evento, curso ou mentoria vira uma ficha única, e uma assistente de IA ajuda o cliente a decidir o próximo passo.

Cliente piloto: Fernanda Paim / Presença Plena (série "Presença em Pauta"), que trabalha com comunicação.

## O problema que resolvemos

- Cada projeto (palestra, treinamento, workshop, vivência, mentoria) gera um formulário ou uma lista separada.
- Eventos no Sympla prendem os dados lá; pesquisas no Google Forms não identificam quem respondeu.
- O cliente perde horas juntando e tratando dados à mão, e não consegue mandar newsletter para a base.

## Escopo do MVP (nesta ordem)

1. **Fundação:** login, contas, app no ar.
2. **Importar:** upload de CSV/XLSX exportado do Sympla e do Google Forms, com mapeamento de colunas.
3. **Unificar:** uma ficha por pessoa, deduplicada por e-mail (depois telefone), com histórico de projetos, presença, respostas e temas.
4. **Formulário próprio:** substitui o Google Forms e grava direto na ficha (e-mail obrigatório, perfil, até 3 temas, origem, consentimento).
5. **Comunicar:** filtros salvos e envio de newsletter com consentimento e descadastro em um clique.
6. **Assistente de IA:** insights da base, radar de mercado com fontes, briefing semanal, chat e rascunhos no tom do cliente.

Fora do MVP: pagamentos, área do aluno, agenda de mentorias, integração por API com o Sympla.

## Stack

- **Front e back:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui.
- **Hospedagem:** Cloudflare Workers, via adaptador OpenNext.
- **Banco e login:** Supabase (Postgres, Auth, RLS), região `sa-east-1`.
- **E-mail:** Resend.
- **IA:** API da Anthropic (Claude).

## Regras inegociáveis

- **Multi-cliente desde o início.** Toda tabela de negócio tem `conta_id`. Nenhuma consulta sem filtro de conta.
- **RLS ligado em todas as tabelas.** Acesso só para membros da conta (função `is_membro`). Nunca usar a service role no navegador.
- **LGPD.** Newsletter só para quem tem consentimento ativo, com data e origem registradas. Descadastro sempre funciona. O cliente é o controlador dos dados; a Plateia é operadora.
- **IA com dados mínimos.** Mandar ao modelo dados agregados ou anonimizados sempre que possível. Nome, e-mail e telefone só quando a tarefa exigir.
- **IA com fonte.** Todo insight de mercado cita a fonte. Nada de tendência inventada.
- **Marca do cliente.** A interface e os e-mails mostram a marca do cliente (logo, cores, nome do remetente), não a da Plateia.
- **Interface em português do Brasil**, linguagem simples, pensada para quem não é técnico.

## Decisões técnicas já tomadas

- **Next.js 16** (App Router). Esta versão difere do que muitos modelos conhecem: consulte `node_modules/next/dist/docs/` antes de usar uma API nova (ver `AGENTS.md`).
- **`src/middleware.ts` em runtime Edge**, e não `proxy.ts`: o proxy do Next 16 roda em Node e é experimental no OpenNext/Cloudflare. O aviso de "middleware deprecated" no build é esperado.
- **`cacheComponents` desligado**: quase todas as telas dependem do usuário logado.
- **Fonte Geist pelo pacote `geist`** (auto-hospedada), sem depender do Google Fonts no build.
- **Supabase:** projeto `plateia` (ref `iigvtcqtmmgcbahheqdv`, `sa-east-1`). URL e chave publicável ficam em `src/lib/supabase/config.ts` (são públicas). A chave secreta nunca entra no código.
- **Login:** link mágico por e-mail, piloto fechado (`shouldCreateUser: false`). Usuários novos são criados no painel do Supabase. No primeiro acesso, a pessoa cria a conta da marca via `criar_conta` (função `security definer` intencional; o aviso do linter sobre ela é esperado).
- **Login com Google:** segunda opção na tela de entrar, sempre junto do link por e-mail. O botão só aparece quando o Supabase está com o provedor Google ligado **e** o cadastro de novos usuários desligado (`src/lib/supabase/login-google.ts`), para o piloto continuar fechado.
- **Funções auxiliares de RLS** ficam no schema `privado`, fora da Data API (`is_membro`, `is_dono`).
- **Marca do cliente:** mora em `contas.marca` (jsonb; formato documentado em `supabase/migrations/0004_marcas_storage.sql`). Logos ficam no bucket público `marcas`, na pasta `<conta_id>/`; só membros da conta gravam nela. A área `/painel` aplica as cores como variáveis CSS (`--cor-primaria`, `--cor-secundaria`, `--cor-destaque`, `--cor-apoio`, `--cor-fundo`). Use sempre essas variáveis, nunca cores fixas, em telas do cliente. Só o dono edita a marca (`/painel/marca`).
- **Importação de planilhas** (`/painel/importar`): o arquivo é lido no navegador (`papaparse` para CSV, `read-excel-file` para .xlsx), o usuário confirma o significado de cada coluna (`src/lib/importar/campos.ts`) e as linhas vão ao banco em lotes de 500 pela função `importar_lote` (SECURITY INVOKER, então o RLS vale). Pessoas são deduplicadas por e-mail; dados existentes nunca são sobrescritos, só completados. Importar **não** cria consentimento de newsletter, a não ser que exista uma coluna de aceite explícito. Planilhas fictícias para teste ficam em `public/exemplos/`.
- **Contato novo e link de cadastro:** a gestão fica toda no painel (`/painel/pessoas/novo` e `/painel/convidar`). O link público é `/c/<slug>`, um só por conta: um registro em `formularios` com `slug` e `publico = true` (desligar `publico` desliga o link). As duas entradas gravam por `privado.gravar_contato`, que une pelo e-mail e depois pelo telefone, e só completa dados vazios. Uma ficha pode não ter e-mail. `pagina_cadastro` e `enviar_cadastro` são `security definer` e abertas a visitantes de propósito (o aviso do linter é esperado); nunca devolvem se a pessoa já está na base.
- **Protótipo da Área do Cliente** (`public/prototipo.html`): demonstração estática, com pessoa fictícia, só para a cliente piloto opinar. A gestão não entra nele.
- **Componente `Plateia`** (`src/components/plateia.tsx`): visualização em meia-lua usada na importação. É a identidade visual do produto; reaproveite em telas de resumo.
- **Estado do projeto e próximos passos:** veja `docs/PROXIMOS-PASSOS.md`.

## Comandos

- `npm run dev`: desenvolvimento local (http://localhost:3000)
- `npm run lint` e `npm run typecheck`: checagens
- `npm run preview`: build da Cloudflare rodando localmente
- `npm run deploy`: publica na Cloudflare (precisa de login no wrangler)

## Como trabalhar neste repositório

- Sempre apresentar um plano antes de escrever código e esperar aprovação.
- Uma etapa do MVP por vez; ao terminar, explicar o que mudou e como testar.
- Mudanças de banco sempre como migração nova em `supabase/migrations/`, nunca editando migração já aplicada.
- Depois de mudar o banco, rodar os avisos de segurança do Supabase (RLS faltando etc.).
- Segredos só em variáveis de ambiente; nunca no código.
- Commits pequenos, com mensagem em português.
