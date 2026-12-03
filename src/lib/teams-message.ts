import { TEAMS_EMAILS } from "@/lib/teams-links";

export const MODELO_PADRAO =
  "Tudo bem, {nome}? Estamos correndo com as avaliações de destaque e o *prazo já está acabando*, essas pessoas fazem parte do seu time ou precisa tirar/incluir alguem?\\n\\n{lista}";
export const MODELO_KEY = "mensagem-modelo-v1";
export const MANUAL_KEY = "teams-manual-v1";

export function normalizarNome(value: string): string {
  return value.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").trim().replace(/\\s+/g, " ").toUpperCase();
}

function lerManuais(): Record<string, string> {
  if (typeof localStorage === "undefined") return {};
  try {
    const value: unknown = JSON.parse(localStorage.getItem(MANUAL_KEY) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, string> : {};
  } catch { return {}; }
}

const EMAILS_NORM = new Map(Object.entries(TEAMS_EMAILS).map(([name, email]) => [normalizarNome(name), email]));

export function emailTeams(nome: string): string | null {
  const key = normalizarNome(nome);
  return EMAILS_NORM.get(key) ?? lerManuais()[key] ?? null;
}

export function extrairEmailTeams(entrada: string): string | null {
  const value = entrada.trim();
  const match = value.match(/[?&]users=([^&]+)/i);
  let email = value;
  if (match?.[1]) {
    try { email = decodeURIComponent(match[1]).split(",")[0].trim(); }
    catch { return null; }
  }
  return /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(email) ? email.toLowerCase() : null;
}

export function salvarLinkManual(nome: string, entrada: string): string | null {
  const email = extrairEmailTeams(entrada);
  if (!email || typeof localStorage === "undefined") return null;
  const values = lerManuais();
  values[normalizarNome(nome)] = email;
  localStorage.setItem(MANUAL_KEY, JSON.stringify(values));
  return email;
}

export function primeiroNome(nome: string): string {
  const first = nome.trim().split(/\\s+/)[0] ?? "";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

export function montarMensagem(nome: string, colaboradores: string[], modelo = MODELO_PADRAO): { texto: string; html: string } {
  const lista = colaboradores.map((item, index) => `${String(index + 1).padStart(2, "0")}. ${item}`);
  const texto = modelo.replace(/\\{nome\\}/g, primeiroNome(nome)).replace(/\\{lista\\}/g, lista.join("\\n")).replace(/\\{total\\}/g, String(colaboradores.length)).replace(/\\*([^*\\n]+)\\*/g, "$1");
  const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const html = escapeHtml(modelo).replace(/\\{nome\\}/g, escapeHtml(primeiroNome(nome))).replace(/\\{lista\\}/g, lista.map(escapeHtml).join("<br>")).replace(/\\{total\\}/g, String(colaboradores.length)).replace(/\\*([^*\\n]+)\\*/g, "<strong>$1</strong>").replace(/\\n/g, "<br>");
  return { texto, html };
}

export async function copiarMensagem(texto: string, html: string): Promise<void> {
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
      await navigator.clipboard.write([new ClipboardItem({
        "text/plain": new Blob([texto], { type: "text/plain" }),
        "text/html": new Blob([html], { type: "text/html" }),
      })]);
      return;
    }
  } catch { /* fallback para texto puro */ }
  await navigator.clipboard.writeText(texto);
}

export function linkTeams(nome: string, texto: string): string | null {
  const email = emailTeams(nome);
  return email ? `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}&message=${encodeURIComponent(texto)}` : null;
}

export function carregarModelo(): string {
  try { return localStorage.getItem(MODELO_KEY) || MODELO_PADRAO; } catch { return MODELO_PADRAO; }
}
