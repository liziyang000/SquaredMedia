import { useState } from "react";
import { useAccount } from "../app/AccountContext";
import { useNavigate } from "../app/routing";

export function LogoutButton({ onLogout, className }: { onLogout?: () => void; className?: string }) {
  const account = useAccount();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const logout = async () => {
    setError("");
    try {
      await account.api.logout();
      await account.adoptAnonymousSession();
      await account.invalidateAccountData();
      onLogout?.();
      void navigate("/login", { replace: true });
      void account.refreshSession();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "退出失败");
    }
  };

  return (
    <>
      {error && (
        <p className="react-form-message is-error" role="alert">
          {error}
        </p>
      )}
      <button className={className} type="button" onClick={() => void logout()}>
        退出登录
      </button>
    </>
  );
}
