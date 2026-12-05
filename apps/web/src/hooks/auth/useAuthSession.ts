import { useEffect, useState } from "react";
import { container } from "../../../core/infraestructure/container";
import type { AuthUser } from "../../../core/domain/entities";

export const useAuthSession = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    container.auth
      .getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsCheckingAuth(false));
  }, []);

  return { isAuthenticated: !!user, isCheckingAuth, user };
};
