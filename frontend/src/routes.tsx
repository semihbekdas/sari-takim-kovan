import type { RouteObject } from "react-router";

import { Layout } from "./components/Layout";
import { LoginPage } from "./features/auth/LoginPage";
import { RegisterPage } from "./features/auth/RegisterPage";
import { RequireAuth } from "./features/auth/RequireAuth";
import { LOGIN_PATH, REGISTER_PATH } from "./features/auth/session";
import { ChatPage } from "./features/chat/ChatPage";
import { HomePage } from "./features/pages/HomePage";
import { NotFoundPage } from "./features/pages/NotFoundPage";
import { PageView } from "./features/pages/PageView";
import { SearchPage } from "./features/search/SearchPage";

/** Uygulamanın adresleri. Yeni ekranlar (giriş, sayfa, sohbet …) buraya eklenir. */
export const routes: RouteObject[] = [
  { path: LOGIN_PATH, element: <LoginPage /> },
  { path: REGISTER_PATH, element: <RegisterPage /> },
  {
    // Menülü bütün ekranlar oturum ister; oturum yoksa giriş ekranına gidilir (AC-02.4).
    element: <RequireAuth />,
    children: [
      {
        element: <Layout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: "pages/:pageId", element: <PageView /> },
          { path: "search", element: <SearchPage /> },
          { path: "chat", element: <ChatPage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
