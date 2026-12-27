import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Destino do link mágico e do login com Google: troca o código pela sessão e leva ao painel.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}/painel`);
    }
  }

  // O Supabase explica a recusa em error_code. Links de e-mail vencidos chegam
  // com otp_expired (ou sem nada); o resto vem do login com Google.
  const codigo = searchParams.get("error_code");
  let erro = "link";
  if (codigo === "signup_disabled") erro = "cadastro";
  else if (searchParams.get("error") && codigo !== "otp_expired") erro = "google";

  return NextResponse.redirect(`${origin}/entrar?erro=${erro}`);
}
