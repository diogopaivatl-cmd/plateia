"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { Etiquetas } from "@/components/contatos/campos";
import { BOTAO, CAMPO, ROTULO } from "@/components/contatos/estilos";
import { MAX_TEMAS_LINK, ORIGENS, PERFIS_CONTATO } from "@/lib/contatos/opcoes";
import { enviarCadastro, type EstadoCadastro } from "./actions";

export function FormularioCadastro({ slug, marca, temas }: { slug: string; marca: string; temas: string[] }) {
  const [estado, acao, enviando] = useActionState<EstadoCadastro, FormData>(enviarCadastro.bind(null, slug), {});
  const inicio = useRef(0);
  const fim = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    inicio.current = performance.now();
  }, []);
  useEffect(() => {
    if (estado.ok) fim.current?.focus();
  }, [estado.ok]);

  if (estado.ok) {
    return (
      <div className="py-6 text-center">
        <h2 ref={fim} tabIndex={-1} className="text-2xl font-bold text-[var(--cor-secundaria)] outline-none">
          Seu lugar está guardado!
        </h2>
        <p className="mt-2 text-stone-600">Recebemos seu contato. Obrigado por continuar essa conversa.</p>
      </div>
    );
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    dados.set("tempo", String(Math.round(performance.now() - inicio.current)));
    startTransition(() => acao(dados));
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      <label className={ROTULO}>
        Seu nome
        <input name="nome" autoComplete="name" maxLength={120} className={CAMPO} />
      </label>
      <label className={ROTULO}>
        Seu e-mail
        <input name="email" type="email" autoComplete="email" maxLength={254} className={CAMPO} />
      </label>
      <label className={ROTULO}>
        WhatsApp com DDD (opcional)
        <input name="telefone" type="tel" autoComplete="tel-national" maxLength={40} className={CAMPO} />
      </label>
      <Etiquetas titulo="Você busca isso para" nome="perfil" opcoes={PERFIS_CONTATO.map((p) => ({ valor: p.valor, texto: p.link }))} />
      {temas.length > 0 ? (
        <Etiquetas
          titulo={`Até ${MAX_TEMAS_LINK} temas do seu interesse`}
          nome="temas"
          varias
          max={MAX_TEMAS_LINK}
          opcoes={temas.map((t) => ({ valor: t, texto: t }))}
        />
      ) : null}
      <Etiquetas titulo="Como você chegou até aqui?" nome="origem" opcoes={ORIGENS.map((o) => ({ valor: o, texto: o }))} />
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Deixe em branco
          <input name="assunto_extra" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label className="flex cursor-pointer gap-3">
        <input type="checkbox" name="aceite" className="mt-0.5 size-5 shrink-0 accent-[var(--cor-primaria)]" />
        <span>Quero receber a newsletter de {marca}. Posso sair quando quiser.</span>
      </label>
      {estado.erro ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {estado.erro}
        </p>
      ) : null}
      <button disabled={enviando} className={BOTAO}>
        {enviando ? "Enviando..." : "Enviar meu contato"}
      </button>
      <p className="text-sm text-stone-600">
        Seus dados ficam com {marca} e servem para falar com você sobre os temas que escolher.
      </p>
    </form>
  );
}
