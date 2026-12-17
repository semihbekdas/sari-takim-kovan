import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { ApiError } from "../../api/client";
import { searchPages, type SearchResult } from "../../api/search";
import { highlight } from "./highlight";

const MAX_QUERY_LENGTH = 200;

/**
 * Anlamsal arama ekranı (US-10). Sorgu adreste durur (`/search?q=…`); böylece geri tuşu ve
 * sayfayı yenileme son aramayı korur.
 */
export function SearchPage() {
  const [params] = useSearchParams();
  // Adres elle de yazılabilir; backend'in sınırını (200) aşan kısım atılır.
  const query = (params.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);
  // `key`: Geri/ileri tuşuyla adres değişince kutu da o sorguyla yeniden kurulur.
  return <SearchScreen key={query} query={query} />;
}

function SearchScreen({ query }: Readonly<{ query: string }>) {
  const [, setParams] = useSearchParams();
  const [draft, setDraft] = useState(query);
  const results = useQuery({
    queryKey: ["search", query],
    queryFn: ({ signal }) => searchPages(query, signal),
    enabled: query !== "",
    retry: false, // 503'te kullanıcı saniyelerce beklemesin; hata mesajı hemen görünsün
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = draft.trim();
    if (next === query) {
      // Adres değişmez, sorgu da yeniden çalışmaz; örn. servis düzelince aynı aramayı tekrar dene (F5).
      void results.refetch();
    } else if (next !== "") {
      setParams({ q: next });
    }
  }

  return (
    <section className="search">
      <h1>Ara</h1>
      <form className="search__form" role="search" onSubmit={submit}>
        <input
          type="search"
          aria-label="Aranacak metin"
          placeholder="Kelimeyi tam hatırlamasan da anlamını yaz…"
          maxLength={MAX_QUERY_LENGTH}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" disabled={draft.trim() === ""}>
          Ara
        </button>
      </form>
      {query !== "" && (
        <SearchBody
          query={query}
          isPending={results.isFetching} // tekrar denemede de "Aranıyor…" görünsün
          error={results.error}
          items={results.data?.items}
        />
      )}
    </section>
  );
}

interface SearchBodyProps {
  query: string;
  isPending: boolean;
  error: Error | null;
  items: SearchResult[] | undefined;
}

function SearchBody({ query, isPending, error, items }: Readonly<SearchBodyProps>) {
  if (isPending) {
    return (
      <p role="status" className="search__status">
        Aranıyor…
      </p>
    );
  }
  if (error !== null) {
    return (
      <p role="alert" className="search__error">
        {errorMessage(error)}
      </p>
    );
  }
  if (items === undefined || items.length === 0) {
    return (
      <p role="status" className="search__status">
        Bu aramayla ilgili bir sayfa bulunamadı.
      </p>
    );
  }
  return (
    <ol className="search__results" aria-label="Arama sonuçları">
      {items.map((item) => (
        <SearchResultItem key={item.page_id} item={item} query={query} />
      ))}
    </ol>
  );
}

function SearchResultItem({ item, query }: Readonly<{ item: SearchResult; query: string }>) {
  return (
    <li className="search__result">
      <Link to={`/pages/${item.page_id}`} className="search__title">
        {item.title}
      </Link>
      {item.heading_path !== item.title && (
        <span className="search__path">{item.heading_path}</span>
      )}
      <p className="search__snippet">
        {highlight(item.snippet, query).map((part, index) =>
          part.match ? <mark key={index}>{part.text}</mark> : part.text,
        )}
      </p>
    </li>
  );
}

function errorMessage(error: Error): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Aramak için giriş yap.";
  }
  if (error instanceof ApiError && error.status === 503) {
    return "Arama şu anda yapılamıyor. Biraz sonra tekrar dene.";
  }
  return "Arama yapılamadı.";
}
