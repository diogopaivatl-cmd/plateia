"use client";

import { ROTULO } from "./estilos";

// Etiquetas de escolha: uma só (radio) ou várias (checkbox), com limite opcional.
export function Etiquetas({
  titulo,
  nome,
  opcoes,
  varias = false,
  max,
}: {
  titulo: string;
  nome: string;
  opcoes: { valor: string; texto: string }[];
  varias?: boolean;
  max?: number;
}) {
  function limitar(e: React.ChangeEvent<HTMLInputElement>) {
    if (!max) return;
    const marcadas = e.currentTarget.closest("fieldset")!.querySelectorAll("input:checked").length;
    if (marcadas > max) e.currentTarget.checked = false;
  }
  return (
    <fieldset className="min-w-0">
      <legend className={ROTULO}>{titulo}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <label
            key={o.valor}
            className="cursor-pointer rounded-full bg-[var(--cor-apoio)] px-4 py-2 text-sm font-medium text-[var(--cor-secundaria)] transition has-checked:bg-[var(--cor-primaria)] has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--cor-destaque)]"
          >
            <input
              type={varias ? "checkbox" : "radio"}
              name={nome}
              value={o.valor}
              onChange={limitar}
              className="sr-only"
            />
            {o.texto}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
