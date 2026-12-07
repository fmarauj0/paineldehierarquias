import { TEAMS_EMAILS } from "@/data/teams-contacts";

/**
 * Modelo específico do Painel de Hierarquias.
 * Placeholders disponíveis: {nome}, {lista} e {total}.
 */
export const MODELO_PADRAO =
  "Tudo bem, {nome}? Segue a relação de colaboradores vinculados à sua equipe no painel de hierarquias:\n\n{lista}";

export const MODELO_KEY = "hierarquias-mensagem-modelo-v1";
export const MANUAL_KEY = "hierarquias-teams-manual-v1";

/** Normaliza nomes para localizar contatos mesmo com diferenças de acentuação ou caixa. */
export function normalizarNome(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

function lerManuais(): Record<string, string> {
  if (typeof localStorage === "undefined") return {};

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

/** A base oficial tem prioridade; contatos manuais completam os cadastros ausentes. */
export function emailTeams(nome: string): string | null {
  const key = normalizarNome(nome);
  return EMAILS_NORM.get(key) ?? lerManuais()[key] ?? null;
}

export function extrairEmailTeams(entrada: string): string | null {
  const value = entrada.trim();
  const match = value.match(/[?&]users=([^&]+)/i);
  let email = value;

  const encoded = match?.[1];
  if (encoded) {
    try {
      email = (decodeURIComponent(encoded).split(",")[0] ?? "").trim();
    } catch {
      return null;
    }
  }

  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email.toLowerCase() : null;
}

export function salvarLinkManual(nome: string, entrada: string): string | null {
  const email = extrairEmailTeams(entrada);
  if (!email || typeof localStorage === "undefined") return null;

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

/** Monta versão de texto simples e HTML seguro para colar no Microsoft Teams. */
export function montarMensagemEquipe(
  nomeGestor: string,
  colaboradores: { name: string }[],
  modelo = MODELO_PADRAO,
): { texto: string; html: string } {
  const nome = primeiroNome(nomeGestor);
  const total = String(colaboradores.length);
  const linhas = colaboradores.map(
    (item, index) => `${String(index + 1).padStart(2, "0")}. ${item.name}`,
  );

  const texto = modelo
    .split("{nome}")
    .join(nome)
    .split("{total}")
    .join(total)
    .split("{lista}")
    .join(linhas.join("\n"))
    .replace(/\*([^*\n]+)\*/g, "$1");

  const html = escapeHtml(modelo)
    .split("{nome}")
    .join(escapeHtml(nome))
    .split("{total}")
    .join(total)
    .split("{lista}")
    .join(linhas.map(escapeHtml).join("<br>"))
    .replace(/\*([^*\n]+)\*/g, "<b>$1</b>")
    .replace(/\n/g, "<br>");

  return { texto, html };
}

/** Mantido para compatibilidade com chamadas antigas do módulo. */
export function montarMensagem(
  nome: string,
  colaboradores: string[],
  modelo = MODELO_PADRAO,
): { texto: string; html: string } {
  const result = montarMensagemEquipe(
    nome,
    colaboradores.map((name) => ({ name })),
    modelo,
  );

  return {
    texto: result.texto,
    html: result.html.replace(/<b>/g, "<strong>").replace(/<\/b>/g, "</strong>"),
  };
}

export async function copiarRico(texto: string, html: string): Promise<void> {
  try {
    if (
      typeof ClipboardItem !== "undefined" &&
      typeof navigator !== "undefined" &&
      navigator.clipboard?.write
    ) {
      const item = new ClipboardItem({
        "text/plain": new Blob([texto], { type: "text/plain" }),
        "text/html": new Blob([html], { type: "text/html" }),
      });
      await navigator.clipboard.write([item]);
      return;
    }
  } catch {
    // Alguns navegadores não permitem escrita HTML; tenta texto puro abaixo.
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto);
    return;
  }

  throw new Error("A área de transferência não está disponível neste navegador.");
}

/** Alias legado para manter compatibilidade com a implementação anterior. */
export const copiarMensagem = copiarRico;

export function linkTeams(nome: string, texto: string): string | null {
  const email = emailTeams(nome);
  if (!email) return null;

  return (
    "https://teams.microsoft.com/l/chat/0/0?users=" +
    encodeURIComponent(email) +
    "&message=" +
    encodeURIComponent(texto)
  );
}

export function carregarModelo(): string {
  try {
    return localStorage.getItem(MODELO_KEY) || MODELO_PADRAO;
  } catch {
    return MODELO_PADRAO;
  }
}
