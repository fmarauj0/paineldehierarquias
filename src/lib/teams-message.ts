import { TEAMS_EMAILS } from "@/data/teams-contacts";

export const MODELO_PADRAO =
  "Tudo bem, {nome}? Segue a relação de colaboradores vinculados à sua equipe no painel de hierarquias:\n\n{lista}";
export const MODELO_KEY = "hierarquias-mensagem-modelo-v1";
export const MANUAL_KEY = "hierarquias-teams-manual-v1";

const normalizeName = (value: string) =>
  value.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").trim().replace(/\\s+/g, " ").toUpperCase();

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function primeiroNome(nomeCompleto: string) {
  const primeiro = nomeCompleto.trim().split(/\\s+/)[0] ?? "";
  return primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase();
}

export function carregarModelo(): string {
  try {
    return localStorage.getItem(MODELO_KEY) || MODELO_PADRAO;
  } catch {
    return MODELO_PADRAO;
  }
}

function lerManuais(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(MANUAL_KEY) || "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

export function extrairEmailTeams(entrada: string): string | null {
  const trimmed = entrada.trim();
  const match = trimmed.match(/users=([^&\\s]+)/i);
  const candidate = decodeURIComponent(match ? match[1]! : trimmed).split(",")[0]!.trim();
  return /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(candidate) ? candidate.toLowerCase() : null;
}

export function salvarLinkManual(nome: string, entrada: string): string | null {
  const email = extrairEmailTeams(entrada);
  if (!email) return null;
  const manual = lerManuais();
  manual[normalizeName(nome)] = email;
  try {
    localStorage.setItem(MANUAL_KEY, JSON.stringify(manual));
  } catch {
    return null;
  }
  return email;
}

export function emailTeams(nome: string): string | null {
  const key = normalizeName(nome);
  const manual = typeof localStorage === "undefined" ? {} : lerManuais();
  return manual[key] ?? TEAMS_EMAILS[key] ?? null;
}

export function montarMensagemEquipe(
  nomeGestor: string,
  colaboradores: { name: string }[],
  modelo = MODELO_PADRAO,
): { texto: string; html: string } {
  const nome = primeiroNome(nomeGestor);
  const total = String(colaboradores.length);
  const linhas = colaboradores.map((item, index) => `${String(index + 1).padStart(2, "0")}. ${item.name}`);
  const texto = modelo
    .replace(/\\{nome\\}/g, nome)
    .replace(/\\{total\\}/g, total)
    .replace(/\\{lista\\}/g, linhas.join("\\n"))
    .replace(/\\*([^*\\n]+)\\*/g, "$1");
  const html = esc(modelo)
    .replace(/\\{nome\\}/g, esc(nome))
    .replace(/\\{total\\}/g, total)
    .replace(/\\{lista\\}/g, linhas.map(esc).join("<br>"))
    .replace(/\\*([^*\\n]+)\\*/g, "<b>$1</b>")
    .replace(/\\n/g, "<br>");
  return { texto, html };
}

export async function copiarRico(texto: string, html: string) {
  try {
    const item = new ClipboardItem({
      "text/plain": new Blob([texto], { type: "text/plain" }),
      "text/html": new Blob([html], { type: "text/html" }),
    });
    await navigator.clipboard.write([item]);
  } catch {
    await navigator.clipboard.writeText(texto);
  }
}

export function linkTeams(nome: string, texto: string): string | null {
  const email = emailTeams(nome);
  if (!email) return null;
  return `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}&message=${encodeURIComponent(texto)}`;
}
