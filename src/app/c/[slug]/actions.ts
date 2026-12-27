"use server";

import { erroDoContato, lerContato, MAX_TEMAS_LINK } from "@/lib/contatos/opcoes";
import { createClient } from "@/lib/supabase/server";

export type EstadoCadastro = { ok?: boolean; erro?: string };

const TEMPO_MINIMO = 2500; // ninguém preenche em menos de 2,5 segundos

export async function enviarCadastro(
  slug: string,
  _anterior: EstadoCadastro,
  formData: FormData,
): Promise<EstadoCadastro> {
  // Barreiras simples contra robôs: campo invisível e tempo de preenchimento.
  if (formData.get("assunto_extra") || !(Number(formData.get("tempo")) >= TEMPO_MINIMO)) {
    return { erro: "Não conseguimos enviar. Espere um instante e tente de novo." };
  }

  const d = lerContato(formData);
  const erro = erroDoContato(d, true);
  if (erro) return { erro };
  if (d.temas.length > MAX_TEMAS_LINK) return { erro: `Escolha até ${MAX_TEMAS_LINK} temas.` };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("enviar_cadastro", {
    p_slug: slug,
    p_nome: d.nome,
    p_email: d.email,
    p_telefone: d.telefone,
    p_perfil: d.perfil,
    p_origem: d.origem,
    p_temas: d.temas,
    p_aceite: d.aceite,
  });
  if (error) return { erro: "Não foi possível enviar agora. Tente de novo." };
  if (data === "limite") return { erro: "Recebemos muitos cadastros agora. Tente de novo daqui a pouco." };
  if (data !== "ok") return { erro: "Este link não está mais ativo." };
  return { ok: true };
}
