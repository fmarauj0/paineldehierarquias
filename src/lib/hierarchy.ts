import Papa from "papaparse";
import { z } from "zod";

export const CHANNELS = [
  { id: "sede", name: "SEDE", label: "Sede administrativa" },
  { id: "foods", name: "FOODS", label: "Muffato Foods" },
  { id: "cerro-verde", name: "CERRO VERDE", label: "Cerro Verde" },
  { id: "cd-melo", name: "CD MELO", label: "Centro de distribuição" },
] as const;
export type ChannelId = (typeof CHANNELS)[number]["id"];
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
    }));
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
