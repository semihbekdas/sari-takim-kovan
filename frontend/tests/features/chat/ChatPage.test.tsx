import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { askQuestion, type ChatAnswer } from "../../../src/api/chat";
import { ApiError, NETWORK_ERROR } from "../../../src/api/client";
import { getHealth } from "../../../src/api/health";
import { getPage, getPageTree } from "../../../src/api/pages";
import { renderApp } from "../renderApp";

vi.mock("../../../src/api/chat");
vi.mock("../../../src/api/health");
vi.mock("../../../src/api/pages");

const answer: ChatAnswer = {
  answer: "3NF'de geçişli bağımlılık kaldırılır [1]; BCNF daha sıkıdır [2].",
  citations: [
    { index: 1, page_id: "v", page_title: "Veritabanı", heading_path: "Veritabanı › 3NF" },
    { index: 2, page_id: "b", page_title: "BCNF Notları", heading_path: "BCNF Notları" },
  ],
  found: true,
};

beforeEach(() => {
  vi.mocked(getHealth).mockResolvedValue({ status: "ok" });
  vi.mocked(getPageTree).mockResolvedValue([]);
  vi.mocked(getPage).mockResolvedValue({
    id: "v",
    parent_id: null,
    title: "Veritabanı",
    content: [],
    version: 1,
    index_status: "INDEXED",
    breadcrumbs: [],
  });
});

afterEach(() => {
  vi.resetAllMocks();
});

async function ask(question: string) {
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox", { name: "Soru" }), question);
  await user.click(screen.getByRole("button", { name: "Sor" }));
  return user;
}

describe("ChatPage", () => {
  it("is opened from the left menu", async () => {
    const user = userEvent.setup();
    const router = renderApp("/");

    await user.click(screen.getByRole("link", { name: "Sayfalarına Sor" }));

    expect(router.state.location.pathname).toBe("/chat");
    expect(screen.getByRole("heading", { name: "Sayfalarına Sor" })).toBeInTheDocument();
  });

  it("announces to screen readers that the answer is being prepared", async () => {
    renderApp("/chat");
    vi.mocked(askQuestion).mockReturnValue(new Promise(() => undefined)); // cevap henüz gelmedi

    await ask("3NF neyi kaldırır?");

    expect(await screen.findByRole("status")).toHaveTextContent("Cevap hazırlanıyor…");
  });

  it("shows the answer with sources that open the cited page (AC-11.1)", async () => {
    vi.mocked(askQuestion).mockResolvedValue(answer);
    const router = renderApp("/chat");

    const user = await ask("3NF neyi kaldırır?");

    expect(askQuestion).toHaveBeenCalledWith("3NF neyi kaldırır?");
    const shown = await screen.findByRole("article", { name: "Cevap" });
    expect(shown).toHaveTextContent(
      "3NF'de geçişli bağımlılık kaldırılır [1]; BCNF daha sıkıdır [2].",
    );
    const sources = within(shown).getByRole("list");
    expect(within(sources).getByRole("link", { name: "[2] BCNF Notları" })).toHaveAttribute(
      "href",
      "/pages/b",
    );

    await user.click(within(shown).getByRole("link", { name: "Kaynak 1: Veritabanı" }));

    expect(router.state.location.pathname).toBe("/pages/v");
  });

  it("keeps showing the question that was answered while the box is edited", async () => {
    vi.mocked(askQuestion).mockResolvedValue(answer);
    renderApp("/chat");

    const user = await ask("3NF neyi kaldırır?");
    await screen.findByRole("article", { name: "Cevap" });
    await user.type(screen.getByRole("textbox", { name: "Soru" }), " Peki BCNF?");

    expect(screen.getByText("3NF neyi kaldırır?", { selector: ".chat__question" })).toBeVisible();
  });

  it("does not send while an input method is still composing the text", async () => {
    vi.mocked(askQuestion).mockResolvedValue(answer);
    renderApp("/chat");
    const box = screen.getByRole("textbox", { name: "Soru" });
    fireEvent.change(box, { target: { value: "3NF" } });

    fireEvent.keyDown(box, { key: "Enter", isComposing: true });
    await new Promise((resolve) => setTimeout(resolve, 0)); // gönderim asenkron başlar

    expect(askQuestion).not.toHaveBeenCalled();
  });

  it("says so when the notes have nothing on the question (AC-11.2)", async () => {
    vi.mocked(askQuestion).mockResolvedValue({
      answer: "Sayfalarında bu konuda bilgi bulamadım.",
      citations: [],
      found: false,
    });
    renderApp("/chat");

    await ask("Mars'ın uydusu kaç tane?");

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Sayfalarında bu konuda bilgi bulamadım.",
    );
    expect(screen.queryByRole("heading", { name: "Kaynaklar" })).not.toBeInTheDocument();
  });

  it("shows a clear message when the AI service is down (AC-11.5)", async () => {
    vi.mocked(askQuestion).mockRejectedValue(
      new ApiError(503, "AI_SERVICE_UNAVAILABLE", "Yapay zeka servisine şu an ulaşılamıyor."),
    );
    renderApp("/chat");

    await ask("3NF neyi kaldırır?");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Yapay zeka servisine şu an ulaşılamıyor. Biraz sonra tekrar dene.",
    );
  });

  it.each([
    [new ApiError(0, NETWORK_ERROR, "Sunucuya ulaşılamadı."), "Sunucuya ulaşılamadı."],
    [new ApiError(500, "INTERNAL_ERROR", "Beklenmeyen bir hata oluştu."), "Cevap alınamadı."],
    [new Error("beklenmeyen"), "Cevap alınamadı."],
  ])("explains other failures in plain words (%s)", async (error, message) => {
    vi.mocked(askQuestion).mockRejectedValue(error);
    renderApp("/chat");

    await ask("3NF neyi kaldırır?");

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
  });

  it("asks the user to sign in when the session is missing", async () => {
    vi.mocked(askQuestion).mockRejectedValue(
      new ApiError(401, "UNAUTHORIZED", "Oturum açmanız gerekiyor."),
    );
    renderApp("/chat");

    await ask("3NF neyi kaldırır?");

    expect(await screen.findByRole("alert")).toHaveTextContent("Soru sormak için giriş yap.");
  });

  it("does not send an empty question, sends with Enter and trims spaces", async () => {
    const user = userEvent.setup();
    vi.mocked(askQuestion).mockResolvedValue(answer);
    renderApp("/chat");
    const box = screen.getByRole("textbox", { name: "Soru" });

    await user.type(box, "   ");
    expect(screen.getByRole("button", { name: "Sor" })).toBeDisabled();

    await user.type(box, "3NF neyi kaldırır?  {Enter}");

    await waitFor(() => expect(askQuestion).toHaveBeenCalledWith("3NF neyi kaldırır?"));
    expect(askQuestion).toHaveBeenCalledTimes(1);
  });
});
