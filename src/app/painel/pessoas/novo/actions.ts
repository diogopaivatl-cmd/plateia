"use server";

import { revalidatePath } from "next/cache";
import { getContaAtual } from "@/lib/conta";
import { linkDeCadastro, mensagemConvite } from "@/lib/contatos/link";
import { erroDoContato, lerContato, linkWhatsApp } from "@/lib/contatos/opcoes";

export type EstadoContato = {
  erro?: string;
  salvo?: { vez: number; nome: string; existia: boolean; convite: string | null };
};

export async function salvarContato(anterior: EstadoContato, formData: FormData): Promise<EstadoContato> {
  const { supabase, conta } = await getContaAtual();
  if (!conta || conta.papel === "leitor") return { erro: "Você não tem permissão para incluir contatos." };

  const d = lerContato(formData);
  const erro = erroDoContato(d, false);
  if (erro) return { erro };

  const { data, error } = await supabase.rpc("novo_contato", {
    p_conta_id: conta.id,
    p_nome: d.nome,
    p_email: d.email,
    p_telefone: d.telefone,
    p_perfil: d.perfil,
    p_origem: d.origem,
    p_observacoes: String(formData.get("observacoes") ?? ""),
    p_temas: d.temas,
    p_aceite: d.aceite,
  });
  if (error) return { erro: "Não foi possível salvar agora. Tente de novo." };

  // Sem e-mail: oferece mandar o link para a própria pessoa completar.
  const link = d.email ? null : await linkDeCadastro(supabase, conta.id);

  revalidatePath("/painel");
  revalidatePath("/painel/pessoas");
  return {
    salvo: {
      vez: (anterior.salvo?.vez ?? 0) + 1,
      nome: d.nome,
      existia: Boolean((data as { existia?: boolean } | null)?.existia),
      convite: link ? linkWhatsApp(mensagemConvite(link.url), d.telefone) : null,
    },
  };
}
