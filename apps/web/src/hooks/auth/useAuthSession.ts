import { useEffect, useState } from "react";
import { container } from "../../../core/infraestructure/container";
import type { AuthUser } from "../../../core/domain/entities";

export const useAuthSession = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    const load = () =>
      container.auth
        .getCurrentUser()
        .then((current) => active && setUser(current))
        .catch(() => active && setUser(null))
        .finally(() => active && setIsCheckingAuth(false));

    load();
    // Si la sesión se pierde a mitad de camino (el refresh token venció o se revocó), el panel redirige a /login
    // en vez de quedarse mostrando pantallas que ya no pueden guardar nada.
    const unsubscribe = container.auth.subscribe(load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { isAuthenticated: !!user, isCheckingAuth, user };
};
