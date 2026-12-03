import Papa from "papaparse";
import { z } from "zod";

export const CHANNELS = [
  { id: "sede", name: "SEDE", label: "Sede administrativa" },
  { id: "foods", name: "FOODS", label: "Muffato Foods" },
  { id: "cerro-verde", name: "CERRO VERDE", label: "Cerro Verde" },
  { id: "cd-melo", name: "CD MELO", label: "Centro de distribuição" },
] as const;
export type ChannelId = (typeof CHANNELS)[number]["id"];

/**
 * Departamentos administrativos/obras que não devem entrar na hierarquia.
 * A comparação é exata após o trim já aplicado na leitura da coluna.
 */
export const DEPARTMENTS_TO_IGNORE = [
  "1.80.012 - PR NORTE ADMINISTRATIVO OPERACIONAL",
  "1.80.013 - PR NORTE RH",
  "1.80.015 - PR NORTE AUDITORIA",
  "1.80.022 - PR NORTE OPERACAO",
  "1.80.025 - PR NORTE MERCEARIA COMERCIAL",
  "1.80.029 - PR NORTE PS COMERCIAL",
  "1.81.011 - PR CAPITAL FINANCEIRO",
  "1.81.013 - PR CAPITAL RH",
  "1.81.014 - PR CAPITAL JURIDICO",
  "1.81.015 - PR CAPITAL AUDITORIA",
  "1.81.022 - PR CAPITAL OPERACAO CASH",
  "1.81.023 - PR CAPITAL OPERACAO VAREJO",
  "1.81.026 - PR CAPITAL MERCEARIA COMERCIAL",
  "1.81.030 - PR CAPITAL PS COMERCIAL",
  "1.82.012 - PR NOROESTE ADM OPERACIONAL",
  "1.82.013 - PR NOROESTE RH",
  "1.82.022 - PR NOROESTE OPERACAO",
  "1.83.011 - PR OESTE FOZ FINANCEIRO",
  "1.83.012 - PR OESTE I ADM OPERACIONAL",
  "1.83.013 - PR OESTE I RH",
  "1.83.014 - PR OESTE I JURIDICO",
  "1.83.022 - PR OESTE I OPERACAO",
  "1.84.011 - PR OESTE II FINANCEIRO",
  "1.84.012 - PR OESTE II ADM OPERACIONAL",
  "1.84.013 - PR OESTE II RH",
  "1.84.014 - PR OESTE II JURIDICO",
  "1.84.015 - PR OESTE II AUDITORIA",
  "1.84.025 - PR OESTE II MERCEARIA COMERCIAL",
  "1.84.028 - PR OESTE II FLV COMERCIAL",
  "1.84.029 - PR OESTE II PS COMERCIAL",
  "1.85.011 - SP CAPITAL FINANCEIRO",
  "1.85.012 - SP CAPITAL ADM OPERACIONAL",
  "1.85.013 - SP CAPITAL RH",
  "1.85.014 - SP CAPITAL JURIDICO",
  "1.85.015 - SP CAPITAL AUDITORIA",
  "1.85.017 - SP CAPITAL PREVENCAO",
  "1.85.018 - SP CAPITAL EXPANSAO",
  "1.85.021 - SP CAPITAL SUPPLY",
  "1.85.025 - SP CAPITAL MERCEARIA COMERCIAL",
  "1.85.028 - SP CAPITAL FLV COMERCIAL",
  "1.85.029 - SP CAPITAL PS COMERCIAL",
  "1.86.011 - SP NORTE FINANCEIRO",
  "1.86.012 - SP NORTE ADMINISTRATIVO OPERACIONAL",
  "1.86.013 - SP NORTE RH",
  "1.86.015 - SP NORTE AUDITORIA",
  "1.86.022 - SP NORTE OPERACAO",
  "1.86.025 - SP NORTE MERCEARIA COMERCIAL",
  "1.86.028 - SP NORTE FLV COMERCIAL",
  "1.86.029 - SP NORTE PS COMERCIAL",
  "1.87.013 - SP INTERIOR RH",
  "1.87.022 - SP INTERIOR OPERACAO",
  "1.88.011 - PR SUL FINANCEIRO",
  "1.88.012 - PR SUL ADMINISTRATIVO OPERACIONAL",
  "1.88.013 - PR SUL RH",
  "1.88.022 - PR SUL OPERACAO",
  "1.88.023 - PR SUL SUPERVISAO",
  "1.89.012 - PR CENTRO SUL ADM OPERACIONAL",
  "1.89.013 - PR CENTRO SUL RH",
  "1.89.016 - PR CENTRO SUL MANUTENCAO",
  "1.89.022 - PR CENTRO SUL OPERACAO",
  "1.89.025 - PR CENTRO SUL MERCEARIA COMERCIAL",
  "1.90.065 - CREDIARIO MAX MARINGA",
  "1.90.086 - CREDIARIO MAX FOZ",
  "1.34.143 - PREVENCAO DE PERDAS FL124",
  "1.35.157 - OPERACAO SP JURIDICO",
  "6.11.100 - OBRA RIO PRETO 2",
  "6.11.101 - OBRA VOTUPORANGA",
  "6.11.102 - OBRA GUAIRA",
  "6.11.103 - OBRA BATEL",
  "6.11.107 - OBRA MAX MARILIA II",
  "6.11.108 - OBRA MAX SARANDI",
  "6.11.110 - OBRA SHOPPING PLAZA P.G",
  "6.11.111 - OBRA SOROCABA 3",
  "6.11.112 - OBRA REBOUCAS",
  "6.11.113 - OBRA SALTO",
  "6.11.114 - OBRA UMUARAMA",
  "6.11.115 - OBRA MGO II",
  "6.11.116 - OBRA SAUL ELKIND",
  "6.11.117 - OBRA JACAREI",
  "6.11.119 - OBRA ITAIPU",
  "6.11.120 - OBRA CARLOS BORGES",
  "6.11.121 - OBRAS SJRP 7",
  "6.11.122 - OBRAS PENAPOLIS",
  "6.11.125 - OBRAS CATANDUVA 3",
] as const;

const ignoredDepartmentSet = new Set<string>(DEPARTMENTS_TO_IGNORE);
export const employeeSchema = z.object({
  id: z.string().max(100),
  name: z.string().trim().min(1).max(250),
  branch: z.string().trim().max(250),
  department: z.string().trim().max(250),
  role: z.string().trim().max(250),
  leader: z.string().trim().max(250),
});
export type Employee = z.infer<typeof employeeSchema>;
export const sourceSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  employees: z.array(employeeSchema).min(1).max(20000),
});
export type Source = {
  id: string;
  filename: string;
  employees: Employee[];
  createdAt: string | null;
};
export const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/\.+$/, "");
export const alphabetical = (a: string, b: string) =>
  a.localeCompare(b, "pt-BR", { sensitivity: "base" });
export const cleanLabel = (value: string) => value.replace(/^[\d.]+\s*-\s*/, "") || "Não informado";
export function channelOf(branch: string): ChannelId | null {
  const value = normalize(branch);
  if (value.includes("MUFFATO FOOD")) return "foods";
  if (value.includes("CERRO VERDE")) return "cerro-verde";
  if (value.includes("MELO PEIXOTO") || value.includes("CD MELO")) return "cd-melo";
  if (value.includes("SEDE")) return "sede";
  return null;
}
export type Evaluator = {
  key: string;
  name: string;
  sector: string;
  employees: Employee[];
  unassigned: boolean;
};
export function evaluatorsFor(employees: Employee[], channel: ChannelId): Evaluator[] {
  const local = employees.filter((row) => channelOf(row.branch) === channel);
  const people = new Map(employees.map((row) => [normalize(row.name), row]));
  const groups = new Map<string, Evaluator>();
  for (const row of local) {
    const unassigned = !row.leader || normalize(row.leader) === "NAO INFORMADO";
    const key = unassigned ? "__unassigned" : normalize(row.leader);
    let group = groups.get(key);
    if (!group) {
      const leader = people.get(key);
      group = {
        key,
        name: unassigned ? "Sem avaliador informado" : (leader?.name ?? row.leader),
        sector: unassigned
          ? "Sem vínculo de liderança"
          : cleanLabel(leader?.department ?? row.department),
        employees: [],
        unassigned,
      };
      groups.set(key, group);
    }
    group.employees.push(row);
  }
  return [...groups.values()]
    .map((group) => ({
      ...group,
      employees: group.employees.sort((a, b) => alphabetical(a.name, b.name)),
    }))
    .sort(
      (a, b) =>
        Number(a.unassigned) - Number(b.unassigned) ||
        alphabetical(a.sector, b.sector) ||
        alphabetical(a.name, b.name),
    );
}
export function fromRows(rows: unknown[][]): Employee[] {
  const headers = rows[0]?.map((value) => normalize(String(value ?? ""))) ?? [];
  const columns = ["COLABORADOR", "FILIAL", "DEPARTAMENTO", "CARGO", "LIDER"];
  if (columns.some((column) => !headers.includes(column)))
    throw new Error(
      "A planilha precisa das colunas Colaborador, Filial, Departamento, Cargo e Líder.",
    );
  const get = (row: unknown[], column: string) => String(row[headers.indexOf(column)] ?? "").trim();
  const data = rows
    .slice(1)
    .filter((row) => row.some((value) => String(value ?? "").trim()))
    .map((row, index) => ({
      id: String(index),
      name: get(row, "COLABORADOR"),
      branch: get(row, "FILIAL"),
      department: get(row, "DEPARTAMENTO"),
      role: get(row, "CARGO"),
      leader: get(row, "LIDER"),
    }))
    .filter((row) => !ignoredDepartmentSet.has(row.department));
  const result = z.array(employeeSchema).min(1).max(20000).safeParse(data);
  if (!result.success)
    throw new Error(
      "Planilha vazia ou inválida. Verifique os nomes e o limite de 20.000 colaboradores.",
    );
  if (!result.data.some((row) => channelOf(row.branch)))
    throw new Error("Nenhuma filial corresponde aos quatro canais do painel.");
  return result.data;
}
export function parseCsv(text: string): Employee[] {
  const result = Papa.parse<unknown[]>(text.replace(/^\uFEFF/, ""), { skipEmptyLines: "greedy" });
  if (result.errors.length)
    throw new Error("Não foi possível ler o CSV. Verifique os separadores e as aspas.");
  return fromRows(result.data);
}
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
