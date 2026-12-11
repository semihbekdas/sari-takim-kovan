import { describe, expect, it } from "vitest";

import { ApiError } from "../src/api/client";
import { ME_KEY } from "../src/features/auth/session";
import { createQueryClient } from "../src/queryClient";

type RetryRule = (failureCount: number, error: Error) => boolean;

function retryRule(): RetryRule {
  return createQueryClient().getDefaultOptions().queries?.retry as RetryRule;
}

describe("createQueryClient", () => {
  it("does not retry 4xx errors, since retrying cannot fix them", () => {
    const notFound = new ApiError(404, "PAGE_NOT_FOUND", "Sayfa bulunamadı.");

    expect(retryRule()(0, notFound)).toBe(false);
  });

  it("retries other errors at most twice", () => {
    const retry = retryRule();
    const down = new ApiError(503, "AI_SERVICE_UNAVAILABLE", "Servis kapalı.");

    expect(retry(0, down)).toBe(true);
    expect(retry(1, new Error("ağ hatası"))).toBe(true);
    expect(retry(2, new Error("ağ hatası"))).toBe(false);
  });

  it("checks the session again when a save or create gets 401 (AC-02.4)", async () => {
    const client = createQueryClient();
    client.setQueryData(ME_KEY, { id: "u1" });
    const mutation = client.getMutationCache().build(client, {
      mutationFn: () => Promise.reject(new ApiError(401, "UNAUTHENTICATED", "Oturum yok.")),
    });

    await mutation.execute(undefined).catch(() => undefined);

    expect(client.getQueryState(ME_KEY)?.isInvalidated).toBe(true);
  });
});
