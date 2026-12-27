import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

// Endereço completo do link de cadastro da conta (criado na primeira vez).
export async function linkDeCadastro(supabase: SupabaseClient, contaId: string) {
  const { data: slug } = await supabase.rpc("link_cadastro", { p_conta_id: contaId });
  if (!slug) return null;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const protocolo = host.startsWith("localhost") ? "http" : "https";
  return { slug: String(slug), url: `${protocolo}://${host}/c/${slug}` };
}

export const mensagemConvite = (url: string) =>
  `Oi! Para a gente continuar em contato, deixe seus dados aqui. É rapidinho: ${url}`;
