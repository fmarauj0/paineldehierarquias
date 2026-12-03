import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each(["sede", "foods", "cerro-verde", "cd-melo"])(
    "keeps the public %s channel accessible with the shared snapshot",
    (channel) => {
      const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
      const sourceId = "12345678-1234-1234-1234-123456789abc";
      const matches = router.matchRoutes(`/canal/${channel}`, { fonte: sourceId });
      expect(matches.at(-1)?.routeId).toBe("/canal/$channel");
      expect(matches.at(-1)?.params).toEqual({ channel });
      expect(matches.at(-1)?.search).toEqual({ fonte: sourceId });
    },
  );
});
