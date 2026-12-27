import { redirect } from "next/navigation";
import { BOTAO_CLARO } from "@/components/contatos/estilos";
import { BotaoCopiar } from "@/components/contatos/copiar";
import { getContaAtual } from "@/lib/conta";
import { linkDeCadastro, mensagemConvite } from "@/lib/contatos/link";
import { linkWhatsApp } from "@/lib/contatos/opcoes";

export const metadata = { title: "Mandar link de cadastro · Plateia" };

export default async function ConvidarPage() {
  const { supabase, conta } = await getContaAtual();
  if (!conta) redirect("/painel");
  if (conta.papel === "leitor") redirect("/painel");

  const link = await linkDeCadastro(supabase, conta.id);
  const { count } = link
    ? await supabase
        .from("respostas")
        .select("id, formularios!inner(slug)", { count: "exact", head: true })
        .eq("conta_id", conta.id)
        .eq("formularios.slug", link.slug)
    : { count: 0 };
  const recebidos = count ?? 0;

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--cor-secundaria)]">Mandar link de cadastro</h1>
      <p className="mt-2 text-stone-600">
        A pessoa abre, preenche e aparece em Pessoas na hora. O link é sempre o mesmo: use no WhatsApp, na bio do
        Instagram ou no fim da palestra.
      </p>

      {link ? (
        <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <h2 className="text-lg font-semibold text-[var(--cor-secundaria)]">Seu link</h2>
          <p className="mt-3 select-all break-words rounded-2xl bg-[var(--cor-apoio)]/30 px-4 py-3.5 font-semibold text-[var(--cor-secundaria)]">
            {link.url}
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <a
              href={linkWhatsApp(mensagemConvite(link.url))}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[var(--cor-primaria)] px-6 py-3 text-center font-semibold text-white transition hover:opacity-90"
            >
              Enviar pelo WhatsApp
            </a>
            <BotaoCopiar texto={link.url} />
            <a href={link.url} target="_blank" rel="noopener noreferrer" className={BOTAO_CLARO}>
              Ver a página
            </a>
          </div>
          <p className="mt-5 text-sm text-stone-600">
            {recebidos === 0
              ? "Ninguém se cadastrou por ele ainda."
              : `${recebidos.toLocaleString("pt-BR")} ${recebidos === 1 ? "cadastro recebido" : "cadastros recebidos"} por ele.`}
          </p>
        </section>
      ) : (
        <p className="mt-6 rounded-2xl bg-white p-6 text-stone-600">
          Não foi possível abrir seu link agora. Recarregue a página em instantes.
        </p>
      )}
    </main>
  );
}
