import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { estiloDaMarca, type Marca } from "@/lib/marca";
import { createClient } from "@/lib/supabase/server";
import { FormularioCadastro } from "./formulario";

type Pagina = { nome: string; marca: Marca; temas: string[] };

const buscar = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("pagina_cadastro", { p_slug: slug });
  if (error) throw new Error("Não foi possível abrir a página de cadastro.");
  return data as Pagina | null;
});

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const pagina = await buscar((await params).slug);
  return {
    title: pagina ? `Cadastro · ${pagina.nome}` : "Página não encontrada",
    description: "Deixe seu contato para continuar essa conversa.",
    robots: { index: false },
  };
}

export default async function CadastroPage({ params }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const pagina = await buscar(slug);
  if (!pagina) notFound();

  return (
    <div className="flex flex-1 flex-col bg-[var(--cor-fundo)]" style={estiloDaMarca(pagina.marca)}>
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:py-12">
        <section className="overflow-hidden rounded-[2rem] bg-white shadow-sm ring-1 ring-black/5">
          <div className="bg-gradient-to-b from-[var(--cor-apoio)]/45 to-white px-6 pb-4 pt-8 text-center">
            {pagina.marca.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pagina.marca.logo_url} alt={pagina.nome} className="mx-auto h-9 w-auto max-w-[240px] object-contain" />
            ) : (
              <p className="text-lg font-bold text-[var(--cor-primaria)]">{pagina.nome}</p>
            )}
            <h1 className="mt-5 text-balance text-2xl font-bold tracking-tight text-[var(--cor-secundaria)] sm:text-3xl">
              Vamos continuar essa conversa?
            </h1>
            <p className="mt-2 text-balance text-stone-600">Deixe seu contato e conte o que você quer desenvolver.</p>
          </div>
          <div className="relative px-6 pb-8 pt-4">
            <FormularioCadastro slug={slug} marca={pagina.nome} temas={pagina.temas} />
          </div>
        </section>
      </main>
      <footer className="px-6 py-6 text-center text-xs text-stone-500">Feito com Plateia</footer>
    </div>
  );
}
