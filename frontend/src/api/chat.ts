import { apiRequest } from "./client";

/** Cevaptaki bir kaynak (docs/api-contract.md "Sohbet", `ChatAnswer.citations`). */
export interface Citation {
  /** Cevap metnindeki `[n]` numarası. */
  index: number;
  page_id: string;
  /** Sayfanın güncel başlığı. */
  page_title: string;
  /** Parçanın sayfadaki yeri, ör. "Veritabanı › Normalizasyon". */
  heading_path: string;
}

/** `POST /chat` yanıtı. */
export interface ChatAnswer {
  answer: string;
  citations: Citation[];
  /** `false` ise `answer` sabit bir bilgi mesajıdır ("bulamadım") ve kaynak listesi boştur. */
  found: boolean;
  session_id: string | null;
}

/**
 * Soruyu, yalnızca kullanıcının kendi sayfalarına dayanarak cevaplatır (US-11).
 * Yapay zeka servisi kapalıysa backend 503 döner (AC-11.5).
 */
export function askQuestion(question: string): Promise<ChatAnswer> {
  return apiRequest<ChatAnswer>("/chat", { method: "POST", body: { question } });
}
