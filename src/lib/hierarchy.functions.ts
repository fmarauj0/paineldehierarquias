import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import initial from "@/data/hierarchy-initial.json";
import { sourceSchema, employeeSchema, type Source } from "./hierarchy";

function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("O armazenamento das planilhas está indisponível.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}
export const getSource = createServerFn({ method: "GET" })
  .inputValidator(z.object({ id: z.union([z.literal("initial"), z.uuid()]) }))
  .handler(async ({ data }): Promise<Source> => {
    if (data.id === "initial")
      return {
        id: "initial",
        filename: "gerenciamento-de-equipes_1.csv",
        employees: initial,
        createdAt: null,
      };
    const { data: row, error } = await publicClient()
      .from("hierarchy_sources")
      .select("id,filename,employees,created_at")
      .eq("id", data.id)
      .single();
    if (error || !row) throw new Error("Esta versão da planilha não foi encontrada.");
    return {
      id: row.id,
      filename: row.filename,
      employees: z.array(employeeSchema).parse(row.employees),
      createdAt: row.created_at,
    };
  });
export const saveSource = createServerFn({ method: "POST" })
  .inputValidator(sourceSchema)
  .handler(async ({ data }): Promise<Source> => {
    const { data: row, error } = await publicClient()
      .from("hierarchy_sources")
      .insert({ filename: data.filename, employees: data.employees })
      .select("id,filename,created_at")
      .single();
    if (error || !row) throw new Error("Não foi possível guardar a planilha. Tente novamente.");
    return {
      id: row.id,
      filename: row.filename,
      employees: data.employees,
      createdAt: row.created_at,
    };
  });
