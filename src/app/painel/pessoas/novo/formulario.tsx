"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { Etiquetas } from "@/components/contatos/campos";
import { BOTAO, BOTAO_CLARO, CAMPO, ROTULO } from "@/components/contatos/estilos";
import { ORIGENS, PERFIS_CONTATO } from "@/lib/contatos/opcoes";
import { salvarContato, type EstadoContato } from "./actions";

export function FormularioContato({ temas }: { temas: string[] }) {
  const [estado, acao, salvando] = useActionState<EstadoContato, FormData>(salvarContato, {});
  const { salvo } = estado;

  // Envio manual para o React não limpar os campos quando há erro.
  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    startTransition(() => acao(dados));
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <div role="status">
        {salvo && !estado.erro ? (
          <div className="mt-6 rounded-3xl bg-[var(--cor-secundaria)] p-6 text-white">
            <p className="text-lg font-semibold">
              {salvo.existia ? `${salvo.nome} já estava na sua plateia` : `${salvo.nome} já tem lugar na sua plateia`}
            </p>
            <p className="mt-1 text-white/90">
              {salvo.existia
                ? "Completamos a ficha com o que faltava, sem duplicar."
                : "O contato foi salvo. Se quiser, inclua outro abaixo."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {salvo.convite ? (
                <a href={salvo.convite} target="_blank" rel="noopener noreferrer" className={BOTAO_CLARO}>
                  Pedir para completar o cadastro
                </a>
              ) : null}
              <Link href="/painel/pessoas" className="px-2 py-3 font-semibold underline underline-offset-4">
                Ver pessoas
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      <form
        key={salvo?.vez ?? 0}
        onSubmit={enviar}
        noValidate
        className="mt-6 flex flex-col gap-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5"
      >
        {estado.erro ? (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {estado.erro}
          </p>
        ) : null}
        <label className={ROTULO}>
          Nome
          <input name="nome" autoComplete="off" maxLength={120} className={CAMPO} />
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={ROTULO}>
            WhatsApp
            <input name="telefone" type="tel" autoComplete="off" placeholder="(00) 00000-0000" maxLength={40} className={CAMPO} />
          </label>
          <label className={ROTULO}>
            E-mail
            <input name="email" type="email" autoComplete="off" placeholder="nome@exemplo.com" maxLength={254} className={CAMPO} />
          </label>
        </div>
        <Etiquetas titulo="De onde veio?" nome="origem" opcoes={ORIGENS.map((o) => ({ valor: o, texto: o }))} />
        <Etiquetas titulo="Perfil" nome="perfil" opcoes={PERFIS_CONTATO.map((p) => ({ valor: p.valor, texto: p.painel }))} />
        {temas.length > 0 ? (
          <Etiquetas titulo="Temas de interesse" nome="temas" varias opcoes={temas.map((t) => ({ valor: t, texto: t }))} />
        ) : null}
        <label className={ROTULO}>
          Anotação
          <textarea name="observacoes" rows={3} maxLength={2000} className={CAMPO} />
        </label>
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" name="aceite" className="mt-0.5 size-5 shrink-0 accent-[var(--cor-primaria)]" />
          <span>
            A pessoa autorizou receber a newsletter
            <span className="block text-sm text-stone-600">Marque só se ela disse que sim. A data fica registrada.</span>
          </span>
        </label>
        <button disabled={salvando} className={BOTAO}>
          {salvando ? "Salvando..." : "Salvar contato"}
        </button>
      </form>
    </>
  );
}
