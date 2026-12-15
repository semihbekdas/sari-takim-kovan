import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/** Uygulamanın giriş noktası (`src/main.tsx`) ve gerçek yönlendirme ile QueryClient (`App`). */

function unauthorized(): Promise<Response> {
  const body = { error: { code: "UNAUTHENTICATED", message: "Bu işlem için giriş yapmalısınız." } };
  return Promise.resolve(new Response(JSON.stringify(body), { status: 401 }));
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("main", () => {
  it("draws the app into #root and opens the login screen without a session (AC-02.4)", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockImplementation(unauthorized));
    document.body.innerHTML = '<div id="root"></div>';

    await import("../src/main");

    expect(await screen.findByRole("button", { name: "Giriş yap" })).toBeInTheDocument();
    // Uygulamanın tamamı ilk kez yüklendiği için yavaş makinelerde 5 sn'yi aşabiliyor (#102).
  }, 15_000);

  it("stops with a clear error when index.html has no #root", async () => {
    await expect(import("../src/main")).rejects.toThrow("#root bulunamadı");
  });
});
