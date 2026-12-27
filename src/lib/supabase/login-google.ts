import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

// O botão do Google só aparece quando o Supabase está pronto para ele:
// provedor Google ligado e cadastro de novos usuários desligado. Sem a segunda
// condição, qualquer conta Google criaria um usuário (o piloto é fechado).
export async function loginGoogleDisponivel(): Promise<boolean> {
  try {
    const resposta = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!resposta.ok) return false;
    const config = await resposta.json();
    return config?.external?.google === true && config?.disable_signup === true;
  } catch {
    return false; // o link por e-mail continua funcionando
  }
}
