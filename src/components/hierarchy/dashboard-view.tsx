import { lazy, Suspense } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { createClientOnlyFn } from "@tanstack/react-start";
import type { ChannelId } from "@/lib/hierarchy";

// The compiler removes this import from the server, not just its rendering.
const loadDashboard = createClientOnlyFn(() =>
  import("./dashboard").then((module) => ({ default: module.Dashboard })),
);
const Dashboard = lazy(loadDashboard);

function LoadingDashboard() {
  return (
    <main className="page-width py-10" aria-busy="true" role="status">
      <h1 className="page-title">
        Painel de hierarquias<span className="text-primary">.</span>
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">Carregando equipes…</p>
    </main>
  );
}

export function DashboardView(props: { channel: ChannelId; sourceId: string }) {
  return (
    <ClientOnly fallback={<LoadingDashboard />}>
      <Suspense fallback={<LoadingDashboard />}>
        <Dashboard {...props} />
      </Suspense>
    </ClientOnly>
  );
}
