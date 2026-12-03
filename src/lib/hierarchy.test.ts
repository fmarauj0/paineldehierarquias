import { describe, expect, it } from "vitest";
import initial from "@/data/hierarchy-initial.json";
import { channelOf, DEPARTMENTS_TO_IGNORE, evaluatorsFor, parseCsv, alphabetical } from "./hierarchy";
const header = "Colaborador;Filial;Departamento;Cargo;Líder";
describe("Hierarchy rules", () => {
  it("unifies both requested FOODS branch categories", () => {
    expect(channelOf("1.03.95 - MUFFATO FOODS")).toBe("foods");
    expect(channelOf("MUFFATO FOOD")).toBe("foods");
    expect(initial.filter((row) => channelOf(row.branch) === "foods")).toHaveLength(421);
  });
  it("maps every branch of the initial spreadsheet without inventing Cerro Verde rows", () => {
    expect(initial.filter((row) => channelOf(row.branch) === "sede")).toHaveLength(933);
    expect(initial.filter((row) => channelOf(row.branch) === "cd-melo")).toHaveLength(423);
    expect(initial.filter((row) => channelOf(row.branch) === "cerro-verde")).toHaveLength(0);
    expect(initial.filter((row) => !channelOf(row.branch))).toHaveLength(0);
  });
  it("ignores all listed departments and keeps near matches", () => {
    const excludedRows = DEPARTMENTS_TO_IGNORE.map(
      (department, index) => `EXCLUIDO ${index};SEDE ADM;${department};Cargo;LIDER`,
    ).join("\n");
    const nearMatch = `${header}\n${excludedRows}\nMANTER;SEDE ADM;${DEPARTMENTS_TO_IGNORE[0]} EXTRA;Analista;GESTOR`;
    const employees = parseCsv(nearMatch);

    expect(DEPARTMENTS_TO_IGNORE).toHaveLength(84);
    expect(employees).toHaveLength(1);
    expect(employees[0]?.name).toBe("MANTER");
    expect(employees[0]?.department).toBe(`${DEPARTMENTS_TO_IGNORE[0]} EXTRA`);
  });
  it("sorts evaluators alphabetically inside the sector", () => {
    const employees = parseCsv(
      `${header}\nZELIA;SEDE ADM;TI;Gerente;MARIA\nANA;SEDE ADM;TI;Gerente;BRUNO\nMARIA;SEDE ADM;TI;Gerente;Não informado\nBRUNO;SEDE ADM;TI;Gerente;Não informado`,
    );
    expect(
      evaluatorsFor(employees, "sede")
        .filter((row) => !row.unassigned)
        .map((row) => row.name),
    ).toEqual(["BRUNO", "MARIA"]);
  });
  it("sorts each list of direct reports alphabetically and keeps jobs", () => {
    const employees = parseCsv(
      `${header}\nZELIA;MUFFATO FOOD;PRODUCAO;Operadora;BRUNO\nANA;1.03.95 - MUFFATO FOODS;PRODUCAO;Analista;BRUNO`,
    );
    const team = evaluatorsFor(employees, "foods")[0];
    expect(team?.employees.map((row) => [row.name, row.role])).toEqual([
      ["ANA", "Analista"],
      ["ZELIA", "Operadora"],
    ]);
  });
  it("each import is a full replacement and does not retain former names, leaders or sectors", () => {
    const oldRows = parseCsv(`${header}\nANTIGO;SEDE ADM;SETOR ANTIGO;Cargo;LIDER ANTIGO`);
    const newRows = parseCsv(`${header}\nNOVO;CERRO VERDE;SETOR NOVO;Analista;LIDER NOVO`);
    expect(evaluatorsFor(oldRows, "sede")).toHaveLength(1);
    expect(evaluatorsFor(newRows, "sede")).toHaveLength(0);
    expect(evaluatorsFor(newRows, "cerro-verde")[0]?.name).toBe("LIDER NOVO");
    expect(newRows.map((row) => row.name)).toEqual(["NOVO"]);
  });
  it("preserves the full name to be copied", () => {
    expect(parseCsv(`${header}\nANA MARIA DE SOUZA;SEDE ADM;TI;Analista;BRUNO`)[0]?.name).toBe(
      "ANA MARIA DE SOUZA",
    );
  });
  it("keeps unknown leaders visible without dropping collaborators", () => {
    const employees = parseCsv(`${header}\nANA;SEDE ADM;TI;Analista;Não informado`);
    expect(evaluatorsFor(employees, "sede")[0]?.employees).toHaveLength(1);
    expect(evaluatorsFor(employees, "sede")[0]?.unassigned).toBe(true);
  });
  it("rejects an incomplete spreadsheet rather than replacing valid data", () => {
    expect(() => parseCsv("Colaborador;Filial\nANA;SEDE ADM")).toThrow("colunas");
  });
});
