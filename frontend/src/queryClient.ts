import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";

import { ApiError } from "./api/client";
import { invalidateSessionOn401 } from "./features/auth/session";

/** 4xx hataları (yetkisiz, bulunamadı, geçersiz) tekrar denemekle düzelmez. */
function shouldRetry(failureCount: number, error: Error): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return failureCount < 2;
}

/** Bir istek 401 alırsa oturum yeniden kontrol edilir; düşmüşse giriş ekranına gidilir (AC-02.4). */
export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => invalidateSessionOn401(client, error, query.queryKey),
    }),
    mutationCache: new MutationCache({
      onError: (error) => invalidateSessionOn401(client, error),
    }),
    defaultOptions: {
      queries: { retry: shouldRetry, refetchOnWindowFocus: false },
    },
  });
  return client;
}
