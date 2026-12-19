import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";

import { logout } from "../../api/auth";
import { flushPendingSaves } from "../editor/useAutosave";
import { LOGIN_PATH, useCurrentUser } from "./session";

/** Sol menünün altında kullanıcının adı ve çıkış düğmesi (AC-02.3). */
export function LogoutButton() {
  const me = useCurrentUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async () => {
      await flushPendingSaves(); // son değişiklik oturum açıkken kaydedilsin (F9)
      await logout();
    },
    onSuccess: async () => {
      await navigate(LOGIN_PATH, { replace: true });
      queryClient.clear(); // önceki kullanıcının sayfaları önbellekte kalmasın
    },
  });

  return (
    <div className="user-box">
      {me.data !== undefined && <p className="user-box__name">{me.data.display_name}</p>}
      <button
        type="button"
        className="user-box__logout"
        disabled={mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        Çıkış yap
      </button>
      {mutation.isError && (
        <p role="alert" className="user-box__error">
          Çıkış yapılamadı.
        </p>
      )}
    </div>
  );
}
