import { QueryClient, dehydrate, hydrate, type DehydratedState } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    // Hand data fetched on the server to the browser, so pages don't reload it
    dehydrate: () => ({ queries: JSON.stringify(dehydrate(queryClient)) }),
    hydrate: (d: { queries: string }) =>
      hydrate(queryClient, JSON.parse(d.queries) as DehydratedState),
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
