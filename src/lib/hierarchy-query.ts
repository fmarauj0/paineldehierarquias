import { queryOptions } from "@tanstack/react-query";
import { getSource } from "./hierarchy.functions";
export const sourceQuery = (id: string) =>
  queryOptions({
    queryKey: ["hierarchy-source", id],
    queryFn: () => getSource({ data: { id } }),
    staleTime: Infinity,
  });
export function sourceSearch(search: Record<string, unknown>): { fonte: string } {
  const raw = typeof search["fonte"] === "string" ? search["fonte"] : "initial";
  return {
    fonte:
      raw === "initial" ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)
        ? raw
        : "initial",
  };
}
