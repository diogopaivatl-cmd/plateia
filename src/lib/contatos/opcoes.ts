// Opções usadas no contato novo (painel) e no cadastro pelo link.
export const ORIGENS = ["Instagram", "LinkedIn", "WhatsApp", "Palestra ou curso", "Indicação", "Outro"];

export const PERFIS_CONTATO = [
  { valor: "pessoal", painel: "Pessoal", link: "Meu desenvolvimento pessoal" },
  { valor: "lider", painel: "Líder", link: "Minha equipe, sou líder" },
  { valor: "empresa", painel: "Empresa", link: "Minha empresa" },
];

export const MAX_TEMAS_LINK = 3;

export type DadosContato = {
  nome: string;
  email: string;
  telefone: string;
  perfil: string;
  origem: string;
  temas: string[];
  aceite: boolean;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const texto = (f: FormData, campo: string, max: number) => String(f.get(campo) ?? "").trim().slice(0, max);

export function lerContato(f: FormData): DadosContato {
  return {
    nome: texto(f, "nome", 120),
    email: texto(f, "email", 254).toLowerCase(),
    telefone: texto(f, "telefone", 40),
    perfil: texto(f, "perfil", 20),
    origem: texto(f, "origem", 60),
    temas: f.getAll("temas").map(String).slice(0, 50),
    aceite: f.get("aceite") === "on",
  };
}

export function erroDoContato(d: DadosContato, emailObrigatorio: boolean): string | null {
  const digitos = d.telefone.replace(/\D/g, "").length;
  if (!d.nome) return "Escreva o nome.";
  if (emailObrigatorio && !d.email) return "Escreva o e-mail.";
  if (d.email && !EMAIL.test(d.email)) return "Confira o e-mail: parece faltar alguma parte.";
  if (!d.email && !digitos) return "Informe o WhatsApp ou o e-mail.";
  if (digitos > 0 && digitos < 10) return "Escreva o WhatsApp com DDD.";
  return null;
}

// Abre o WhatsApp com a mensagem pronta; com telefone, já na conversa da pessoa.
export function linkWhatsApp(mensagem: string, telefone = "") {
  const d = telefone.replace(/\D/g, "");
  const numero = d.length === 10 || d.length === 11 ? `55${d}` : d.length > 11 ? d : "";
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}
