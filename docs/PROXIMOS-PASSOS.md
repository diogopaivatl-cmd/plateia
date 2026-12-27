# Plateia: estado atual e próximos passos

Atualizado em 27/12/2026. Leia junto com o `CLAUDE.md`, que tem as regras e as decisões técnicas.

## Onde estamos

| Etapa do MVP | Situação |
| --- | --- |
| 1. Fundação (login, contas, app no ar) | Pronta e testada em produção |
| Marca do cliente (logo, cores, remetente) | Pronta; falta subir os logos pela tela "Sua marca" |
| 2. Importar planilhas | Pronta e publicada; falta testar logado em produção |
| Painel "Sua plateia" (tela inicial) | Pronto e publicado |
| Contato novo e link de cadastro | Pronto (antecipa parte da etapa 4) |
| 3. Unificar (ficha completa da pessoa) | **Próxima tarefa** (item C abaixo) |
| 4. Formulário próprio | Link de cadastro pronto; falta formulário por projeto |
| Área do Cliente (fora do MVP original) | Protótipo em `/prototipo`; espera as respostas da Fernanda |
| 5. Comunicar (newsletter) | A fazer; depende do domínio e do Resend |
| 6. Assistente de IA | A fazer |

## Infraestrutura

| Item | Valor |
| --- | --- |
| App em produção | https://app.pplena.com.br |
| Hospedagem | Cloudflare Workers (worker `plateia`), publicação automática a cada push no `main` (Workers Builds) |
| Build na Cloudflare | Build: `npx opennextjs-cloudflare build` · Deploy: `npx wrangler deploy` |
| Supabase | projeto `plateia`, ref `iigvtcqtmmgcbahheqdv`, região `sa-east-1`, organização "TTL" (plano Pro) |
| Migrações aplicadas | `0001` a `0009` |
| Conta da Cloudflare | `e34a6611ec49591ddd7d881d23761ae3` |
| Domínio da cliente piloto | `pplena.com.br` (zona `d03d7549d50ed66fe883cb6857f95642`, plano Free) |

## Dados atuais

- Conta "Presença Plena" (`7f063eb7-4ca1-480c-b002-d414498426a3`) já existe, com cores e remetente configurados ("Fernanda Paim | Presença Plena", `contato@pplena.com.br`).
- A Fernanda é a **dona** da conta e o Diogo é **editor**.
- A base tem 64 pessoas fictícias (`@example.com`) e 2 projetos "(exemplo)". Apagar antes de importar os dados reais.

## Pendências manuais (Diogo ou Fernanda)

1. **Entrar com Google:** configurado; falta alguém entrar por ele pela primeira vez.
2. **Email Routing:** a Fernanda precisa confirmar o e-mail da Cloudflare; depois, criar a regra de `contato@pplena.com.br`.
3. **Subir os logos** em "Sua marca" (só a dona edita).
4. **Pedir à Fernanda as exportações reais** (Sympla e Google Forms) e as respostas sobre a Área do Cliente.

## Próximas tarefas para o Claude Code

Sempre apresentar o plano e esperar aprovação antes de escrever código.

### B. E-mail e login com a marca
1. **Resend**: criar o domínio de envio, de preferência o subdomínio `news.pplena.com.br`, e publicar os registros SPF, DKIM e DMARC na zona da Cloudflare.
2. Configurar o **SMTP do Supabase Auth** com o Resend. Isso acaba com o limite de poucos e-mails de login por hora.
3. Tela de login com a marca do cliente: identificar a conta pelo domínio acessado. Isso pede uma coluna nova, `contas.dominio`, em migração nova.

### C. Etapa 3: ficha completa da pessoa
- `/painel/pessoas/[id]`: dados, perfil, temas, todas as participações (projeto, tipo, data, presença), respostas de formulários e histórico de consentimento.
- Edição dos dados básicos e das etiquetas de tema.
- Lista de projetos (`/painel/projetos`), com contagem de inscritos e presentes.

## Como testar a importação

1. Entrar no app, abrir **Importar**, criar um projeto novo e enviar `sympla-participantes.csv`.
2. O resultado esperado é **52 pessoas novas**, com 1 linha sem e-mail e 1 repetida ficando de fora, e 36 presentes.
3. Importar `google-forms-temas.csv` sem projeto. O resultado esperado é **12 novas e 18 já na base**, com temas, perfis e aceites de newsletter.
4. Em **Pessoas**, conferir as fichas, os temas e a contagem de projetos.
