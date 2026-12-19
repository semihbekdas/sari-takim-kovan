import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "react-router";

import { askQuestion, type ChatAnswer, type Citation } from "../../api/chat";
import { ApiError, NETWORK_ERROR } from "../../api/client";
import { splitAnswer } from "./splitAnswer";

/** Backend'in kabul ettiği en uzun soru (docs/api-contract.md "Sohbet"). */
const MAX_QUESTION_LENGTH = 1000;

/**
 * "Sayfalarına Sor" ekranı: soru kutusu, kaynak gösteren cevap ve kaynak listesi (US-11).
 * Cevaptaki `[1]` gibi kaynaklar tıklanınca ilgili sayfa açılır (AC-11.1).
 */
export function ChatPage() {
  const [question, setQuestion] = useState("");
  const ask = useMutation({ mutationFn: (asked: string) => askQuestion(asked) });
  const trimmed = question.trim();
  const canAsk = trimmed !== "" && !ask.isPending;

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (canAsk) {
      ask.mutate(trimmed);
    }
  }

  function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter soruyu gönderir, Shift+Enter yeni satır açar. Klavye yöntemi (IME) metni henüz
    // birleştiriyorsa Enter o birleştirmeyi onaylar; soru gönderilmez.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <section className="chat">
      <h1>Sayfalarına Sor</h1>
      <p className="chat__hint">
        Cevap yalnızca senin sayfalarından üretilir ve her bilginin kaynağı gösterilir.
      </p>
      <form className="chat__form" onSubmit={submit}>
        <textarea
          aria-label="Soru"
          placeholder="Ör. 3NF neyi kaldırır?"
          rows={3}
          maxLength={MAX_QUESTION_LENGTH}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={submitOnEnter}
        />
        <button type="submit" disabled={!canAsk}>
          Sor
        </button>
      </form>
      {ask.isPending && (
        <p role="status" className="chat__status">
          Cevap hazırlanıyor…
        </p>
      )}
      {ask.isError && (
        <p role="alert" className="chat__error">
          {errorMessage(ask.error)}
        </p>
      )}
      {ask.isSuccess && (
        <>
          {/* Kutudaki metin değişse bile cevabın hangi soruya ait olduğu görünür kalır. */}
          <p className="chat__question">{ask.variables}</p>
          <Answer answer={ask.data} />
        </>
      )}
    </section>
  );
}

function Answer({ answer }: Readonly<{ answer: ChatAnswer }>) {
  if (!answer.found) {
    // Notlarda ilgili bilgi yok (AC-11.2): Backend'in sabit mesajı gösterilir, kaynak yoktur.
    return (
      <p role="status" className="chat__not-found">
        {answer.answer}
      </p>
    );
  }
  return (
    <article aria-label="Cevap" className="chat__answer">
      {/* Cevap düz metin olarak basılır, HTML olarak yorumlanmaz (architecture.md § 9). */}
      <p className="chat__answer-text">
        {splitAnswer(answer.answer, answer.citations).map((part) =>
          part.kind === "text" ? (
            <span key={part.start}>{part.text}</span>
          ) : (
            <CitationLink key={part.start} citation={part.citation} />
          ),
        )}
      </p>
      <h2 className="chat__sources-title">Kaynaklar</h2>
      <ol className="chat__sources">
        {answer.citations.map((citation) => (
          <li key={citation.index}>
            <Link to={`/pages/${citation.page_id}`}>
              [{citation.index}] {citation.page_title}
            </Link>
            <span className="chat__source-path">{citation.heading_path}</span>
          </li>
        ))}
      </ol>
    </article>
  );
}

function CitationLink({ citation }: Readonly<{ citation: Citation }>) {
  return (
    <Link
      to={`/pages/${citation.page_id}`}
      className="chat__citation"
      aria-label={`Kaynak ${citation.index}: ${citation.page_title}`}
      title={citation.heading_path}
    >
      [{citation.index}]
    </Link>
  );
}

function errorMessage(error: Error): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Soru sormak için giriş yap.";
    }
    if (error.status === 503) {
      return "Yapay zeka servisine şu an ulaşılamıyor. Biraz sonra tekrar dene."; // AC-11.5
    }
    if (error.code === NETWORK_ERROR) {
      return "Sunucuya ulaşılamadı.";
    }
  }
  return "Cevap alınamadı.";
}
