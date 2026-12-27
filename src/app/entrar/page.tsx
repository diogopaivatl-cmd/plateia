import { loginGoogleDisponivel } from "@/lib/supabase/login-google";
import { BotaoGoogle } from "./botao-google";
import { FormularioEntrar } from "./formulario";

export const metadata = { title: "Entrar · Plateia" };

const ERROS: Record<string, string> = {
  link: "O link expirou ou já foi usado. Peça um novo abaixo.",
  cadastro:
    "Esta conta Google não tem acesso à Plateia. Entre com o e-mail que foi cadastrado para você.",
  google: "O login com Google não foi concluído. Tente de novo ou use o link por e-mail.",
};

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const { erro } = await searchParams;
  const mensagem = erro ? (ERROS[String(erro)] ?? ERROS.link) : null;
  const comGoogle = await loginGoogleDisponivel();

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="w-full max-w-sm">
        <p className="text-sm font-semibold uppercase tracking-widest text-violet-700">
          Plateia
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Entrar</h1>
        <p className="mt-2 text-stone-600">
          {comGoogle
            ? "Use sua conta Google ou receba um link por e-mail. Sem senha."
            : "Enviamos um link de acesso para o seu e-mail. Sem senha."}
        </p>
        {mensagem ? (
          <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
            {mensagem}
          </p>
        ) : null}
        {comGoogle ? <BotaoGoogle /> : null}
        <FormularioEntrar />
      </div>
    </main>
  );
}
