import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";

import type { User } from "../../src/api/auth";
import { ME_KEY } from "../../src/features/auth/session";
import { routes } from "../../src/routes";

/** Testlerdeki oturum açmış kullanıcı. */
export const TEST_USER: User = {
  id: "u1",
  email: "ozlem@ornek.com",
  display_name: "Özlem",
  created_at: "2026-12-02T10:00:00Z",
};

/**
 * Uygulamayı verilen adreste, testte tekrar denemesiz bir QueryClient ile çizer.
 * `user` verilirse oturum açık sayılır; `null` verilirse oturum `/auth/me` ile sorulur.
 * Uygulamanın gerçek QueryClient'ı denenecekse `queryClient` verilir.
 */
export function renderApp(
  path: string,
  user: User | null = TEST_USER,
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  if (user !== null) {
    queryClient.setQueryData(ME_KEY, user);
  }
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}
