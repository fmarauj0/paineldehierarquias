import { beforeEach, describe, expect, it } from "vitest";
import {
  carregarModelo,
  emailTeams,
  extrairEmailTeams,
  linkTeams,
  MODELO_KEY,
  MODELO_PADRAO,
  montarMensagemEquipe,
  salvarLinkManual,
} from "./teams-message";

describe("mensagens de hierarquia para Teams", () => {
  beforeEach(() => localStorage.clear());

  it("monta a mensagem com primeiro nome, total e lista numerada", () => {
    const { texto, html } = montarMensagemEquipe("SARA RODOLFO DA SILVA", [
      { name: "ANA BEATRIZ" },
      { name: "CARLOS EDUARDO" },
    ], "Oi {nome}, *{total} pessoas*:\n{lista}");
    expect(texto).toBe("Oi Sara, 2 pessoas:\n01. ANA BEATRIZ\n02. CARLOS EDUARDO");
    expect(html).toContain("<b>2 pessoas</b>");
  });

  it("escapa HTML de nomes e mantém formatação segura", () => {
    const { html } = montarMensagemEquipe("Maria", [{ name: "<script>alert(1)</script>" }]);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("substitui todos os marcadores repetidos do modelo", () => {
    const { texto } = montarMensagemEquipe("MARIA SILVA", [{ name: "ANA" }], "{nome} / {nome} / {total} / {lista}");
    expect(texto).toBe("Maria / Maria / 1 / 01. ANA");
  });

  it("carrega o modelo padrão e persiste um modelo personalizado", () => {
    expect(carregarModelo()).toBe(MODELO_PADRAO);
    localStorage.setItem(MODELO_KEY, "Olá {nome}");
    expect(carregarModelo()).toBe("Olá {nome}");
  });

  it("localiza contato ignorando acentos e caixa", () => {
    expect(emailTeams("  abdão ferreira da silva junior ")).toBe("ajuniorc@muffato.com.br");
  });

  it("aceita e-mail ou link de conversa colado manualmente", () => {
    expect(extrairEmailTeams("fulano@muffato.com.br")).toBe("fulano@muffato.com.br");
    expect(extrairEmailTeams("https://teams.microsoft.com/l/chat/0/0?users=Fulano%40muffato.com.br")).toBe("fulano@muffato.com.br");
    expect(salvarLinkManual("Fulano Teste", "ft@muffato.com.br")).toBe("ft@muffato.com.br");
    expect(emailTeams("Fulano Teste")).toBe("ft@muffato.com.br");
  });

  it("gera link do Teams com a mensagem codificada e não gera para gestor sem contato", () => {
    expect(linkTeams("ABIEL ISMAEL DUARTE DOS SANTOS", "Oi & tudo bem?")).toBe(
      "https://teams.microsoft.com/l/chat/0/0?users=aisantos%40muffato.com.br&message=Oi%20%26%20tudo%20bem%3F",
    );
    expect(linkTeams("GESTOR SEM CADASTRO", "Oi")).toBeNull();
  });
});
