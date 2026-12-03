import { TEAMS_EMAILS } from "@/data/teams-contacts";

/**
 * Modelo específico do Painel de Hierarquias.
 * Placeholders disponíveis: {nome}, {lista} e {total}.
 */
export const MODELO_PADRAO =
  "Tudo bem, {nome}? Segue a relação de colaboradores vinculados à sua equipe no painel de hierarquias:\n\n{lista}";

export const MODELO_KEY = "hierarquias-mensagem-modelo-v1";
export const MANUAL_KEY = "hierarquias-teams-manual-v1";

export function normalizarNome(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

function lerManuais(): Record<string, string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(MANUAL_KEY) || "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return value as Record<string, string>;
  } catch {
    return {};
  }
}

const EMAILS_NORM = new Map<string, string>(
  Object.entries(TEAMS_EMAILS).map(
    ([name, email]) => [normalizarNome(name), email] as [string, string],
  ),
);

/** Contatos cadastrados manualmente têm prioridade sobre a base fixa. */
export function emailTeams(nome: string): string | null {
  const key = normalizarNome(nome);
  return lerManuais()[key] ?? EMAILS_NORM.get(key) ?? null;
}

export function extrairEmailTeams(entrada: string): string | null {
  const value = entrada.trim();
  const match = value.match(/[?&]users=([^&]+)/i);
  let email = value;

  if (match?.[1]) {
    try {
      email = decodeURIComponent(match[1]).split(",")[0].trim();
    } catch {
      return null;
    }
  }

  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email.toLowerCase() : null;
}

export function salvarLinkManual(nome: string, entrada: string): string | null {
  const email = extrairEmailTeams(entrada);
  if (!email) return null;

  try {
    const values = lerManuais();
    values[normalizarNome(nome)] = email;
    localStorage.setItem(MANUAL_KEY, JSON.stringify(values));
    return email;
  } catch {
    return null;
  }
}

export function primeiroNome(nomeCompleto: string): string {
  const first = nomeCompleto.trim().split(/\s+/)[0] ?? "";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function montarMensagemEquipe(
  nomeGestor: string,
  colaboradores: { name: string }[],
  modelo = MODELO_PADRAO,
): { texto: string; html: string } {
  const nome = primeiroNome(nomeGestor);
  const total = String(colaboradores.length);
  const linhas = colaboradores.map(
    (item, index) => `${String(index + 1).padStart(2, "0")}. ${item.name}`,