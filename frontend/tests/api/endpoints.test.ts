import { afterEach, describe, expect, it, vi } from "vitest";

import { getMe, login, logout, register } from "../../src/api/auth";
import { askQuestion } from "../../src/api/chat";
import { getHealth } from "../../src/api/health";
import { createPage, deletePage, getPage, getPageTree, updatePage } from "../../src/api/pages";
import { searchPages } from "../../src/api/search";

/** Bir uç nokta fonksiyonu ve göndermesi gereken istek (docs/api-contract.md). */
interface EndpointCase {
  name: string;
  call: () => Promise<unknown>;
  url: string;
  method: string;
  body?: unknown;
  /** 204 dönen uç noktalar (gövdesiz yanıt). */
  noContent?: boolean;
}

const REGISTRATION = { email: "ayse@ornek.com", password: "gizli-sifre", display_name: "Ayşe" };
const CREDENTIALS = { email: "ayse@ornek.com", password: "gizli-sifre", remember_me: true };
const PAGE_UPDATE = { title: "Notlar", content: [], version: 3 };

const CASES: EndpointCase[] = [
  {
    name: "register",
    call: () => register(REGISTRATION),
    url: "/auth/register",
    method: "POST",
    body: REGISTRATION,
  },
  {
    name: "login",
    call: () => login(CREDENTIALS),
    url: "/auth/login",
    method: "POST",
    body: CREDENTIALS,
    noContent: true,
  },
  { name: "logout", call: () => logout(), url: "/auth/logout", method: "POST", noContent: true },
  { name: "getMe", call: () => getMe(), url: "/auth/me", method: "GET" },
  { name: "getHealth", call: () => getHealth(), url: "/health", method: "GET" },
  { name: "getPageTree", call: () => getPageTree(), url: "/pages/tree", method: "GET" },
  { name: "getPage", call: () => getPage("p1"), url: "/pages/p1", method: "GET" },
  {
    name: "createPage",
    call: () => createPage("p1"),
    url: "/pages",
    method: "POST",
    body: { parent_id: "p1" },
  },
  {
    name: "updatePage",
    call: () => updatePage("p1", PAGE_UPDATE),
    url: "/pages/p1",
    method: "PUT",
    body: PAGE_UPDATE,
  },
  {
    name: "deletePage",
    call: () => deletePage("p1"),
    url: "/pages/p1",
    method: "DELETE",
    noContent: true,
  },
  {
    name: "searchPages",
    call: () => searchPages("normal form"),
    url: "/search?q=normal+form&limit=20",
    method: "GET",
  },
  {
    name: "askQuestion",
    call: () => askQuestion("3NF neyi kaldırır?"),
    url: "/chat",
    method: "POST",
    body: { question: "3NF neyi kaldırır?" },
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API endpoints", () => {
  it.each(CASES)("$name sends $method $url", async ({ call, url, method, body, noContent }) => {
    const answer = { id: "x" };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        noContent
          ? new Response(null, { status: 204 })
          : new Response(JSON.stringify(answer), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await call();

    const [sentUrl, init] = fetchMock.mock.calls[0] ?? [];
    expect(sentUrl).toBe(`/api/v1${url}`);
    expect(init?.method).toBe(method);
    expect(init?.body === undefined ? undefined : JSON.parse(String(init.body))).toEqual(body);
    expect(result).toEqual(noContent ? undefined : answer);
  });
});
