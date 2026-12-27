"use client";

import { useState } from "react";
import { BOTAO } from "./estilos";

export function BotaoCopiar({ texto }: { texto: string }) {
  const [estado, setEstado] = useState<"" | "ok" | "erro">("");
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado("ok");
    } catch {
      setEstado("erro");
    }
    setTimeout(() => setEstado(""), 2500);
  }
  return (
    <button type="button" onClick={copiar} className={BOTAO} aria-live="polite">
      {estado === "ok" ? "Link copiado" : estado === "erro" ? "Selecione o link e copie" : "Copiar link"}
    </button>
  );
}
