import { createFileRoute, notFound } from "@tanstack/react-router";
import { DashboardView } from "@/components/hierarchy/dashboard-view";
import { CHANNELS } from "@/lib/hierarchy";
import { sourceQuery, sourceSearch } from "@/lib/hierarchy-query";
export const Route = createFileRoute("/canal/$channel")({
  validateSearch: sourceSearch,
  loaderDeps: ({ search }) => ({ fonte: search.fonte }),
  loader: ({ context, deps, params }) => {
    if (!CHANNELS.some((item) => item.id === params.channel)) throw notFound();
    return context.queryClient.ensureQueryData(sourceQuery(deps.fonte));
  },
  head: ({ params }) => {
    const channel = CHANNELS.find((item) => item.id === params.channel);
    const name = channel?.name ?? "Canal";
    const title = `${name} — Hierarquias | Grupo Muffato`;
    const description = `Avaliadores, setores e liderados do canal ${name} do Grupo Muffato.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: Channel,
});
function Channel() {
  const { channel } = Route.useParams();
  const { fonte } = Route.useSearch();
  const found = CHANNELS.find((item) => item.id === channel);
  if (!found) return null;
  return <DashboardView key={`${fonte}-${channel}`} channel={found.id} sourceId={fonte} />;
}
