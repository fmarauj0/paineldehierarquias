import { createFileRoute } from "@tanstack/react-router";
import { DashboardView } from "@/components/hierarchy/dashboard-view";
import { sourceQuery, sourceSearch } from "@/lib/hierarchy-query";
export const Route = createFileRoute("/")({
  validateSearch: sourceSearch,
  loaderDeps: ({ search }) => ({ fonte: search.fonte }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(sourceQuery(deps.fonte)),
  head: () => ({
    meta: [
      { title: "Painel de hierarquias | Grupo Muffato" },
      {
        name: "description",
        content:
          "Organograma de equipes do Grupo Muffato: avaliadores, setores e colaboradores por canal.",
      },
      { property: "og:title", content: "Painel de hierarquias | Grupo Muffato" },
      {
        property: "og:description",
        content: "Consulte as equipes de SEDE, FOODS, Cerro Verde e CD Melo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
function Index() {
  const { fonte } = Route.useSearch();
  return <DashboardView key={fonte} channel="sede" sourceId={fonte} />;
}
