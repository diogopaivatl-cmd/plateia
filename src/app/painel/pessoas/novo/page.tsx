import Link from "next/link";
import { redirect } from "next/navigation";
import { getContaAtual } from "@/lib/conta";
import { FormularioContato } from "./formulario";

export const metadata = { title: "Novo contato · Plateia" };

export default async function NovoContatoPage() {
  const { supabase, conta } = await getContaAtual();
  if (!conta) redirect("/painel");
  if (conta.papel === "leitor") redirect("/painel/pessoas");

  const { data } = await supabase.from("tags").select("nome").eq("conta_id", conta.id).order("nome").limit(40);

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/painel/pessoas" className="text-sm text-stone-600 hover:underline">
        ← Voltar para Pessoas
      </Link>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--cor-secundaria)]">Novo contato</h1>
      <p className="mt-2 text-stone-600">
        Basta o nome e um jeito de falar com a pessoa. Prefere que ela preencha?{" "}
        <Link href="/painel/convidar" className="font-semibold text-[var(--cor-primaria)] hover:underline">
          Mande o link de cadastro
        </Link>
        .
      </p>
      <FormularioContato temas={(data ?? []).map((t) => t.nome as string)} />
    </main>
  );
}
