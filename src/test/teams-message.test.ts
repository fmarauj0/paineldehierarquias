import { beforeEach, describe, expect, it } from "vitest";
import {
  emailTeams,
  extrairEmailTeams,
  linkTeams,
  montarMensagem,
  normalizarNome,
  salvarLinkManual,
} from "@/lib/teams-message";

describe("Teams individual messages", () => {
  beforeEach(() => localStorage.clear());

  it("normalizes case, accents and extra whitespace", () => {
    expect(normalizarNome("  João   da  Silva ")).toBe("JOAO DA SILVA");
  });

  it("replaces all supported placeholders and formats bold text", () => {
    const result = montarMensagem("MARIA DE SOUZA", ["Ana", "Carlos"], "Olá {nome}: {total}\n{lista}\n*urgente*");
    expect(result.texto).toBe("Olá Maria: 2\n01. Ana\n02. Carlos\nurgente");
    expect(result.html).toContain("<strong>urgente</strong>");
    expect(result.html).toContain("01. Ana<br>02. Carlos");
  });

  it("escapes HTML in names and model content", () => {
    const result = montarMensagem("<img src=x onerror=alert(1)>", ["<script>alert(1)</script>"], "{nome}\n{lista}");
    expect(result.html).not.toContain("<img");
    expect(result.html).not.toContain("<script>");
    expect(result.html).toContain("&lt;script&gt;");
  });

  it("resolves a fixed Teams email regardless of accents and casing", () => {
    expect(emailTeams("  Abdao Ferreira da Silva Junior ")).toBe("ajuniorc@muffato.com.br");
  });

  it("extracts an email from a Teams users link or direct input", () => {
    expect(extrairEmailTeams("https://teams.microsoft.com/l/chat/0/0?users=alguem%40muffato.com.br")).toBe("alguem@muffato.com.br");
    expect(extrairEmailTeams("Pessoa@Muffato.com.br")).toBe("pessoa@muffato.com.br");
    expect(extrairEmailTeams("entrada inválida")).toBeNull();
  });

  it("saves manual contacts and keeps fixed contacts as priority", () => {
    expect(salvarLinkManual("Gestor de Teste", "teste@muffato.com.br")).toBe("teste@muffato.com.br");
    expect(emailTeams("gestor de teste")).toBe("teste@muffato.com.br");
    salvarLinkManual("Abdao Ferreira da Silva Junior", "outro@muffato.com.br");
    expect(emailTeams("Abdao Ferreira da Silva Junior")).toBe("ajuniorc@muffato.com.br");
  });

  it("creates a Teams chat link with an encoded message and returns null for unknown contacts", () => {
    expect(linkTeams("Nome inexistente", "Olá")).toBeNull();
    salvarLinkManual("Gestor de Teste", "teste@muffato.com.br");
    const url = linkTeams("Gestor de Teste", "Olá, tudo bem?");
    expect(url).toContain("users=teste%40muffato.com.br");
    expect(url).toContain("message=Ol%C3%A1%2C%20tudo%20bem%3F");
  });
});
