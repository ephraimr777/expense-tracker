import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { setAccessToken, setUnauthorizedHandler } from "../services/api";
import { authService } from "../services/index";
import { useTheme } from "./ThemeContext";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const applySession = useCallback(
    (data) => {
      if (data?.accessToken) {
        setAccessToken(data.accessToken);
        localStorage.setItem("expense_tracker_has_session", "1");
      }
      if (data?.user) {
        setUser(data.user);
        if (data.user.theme === "dark" || data.user.theme === "light") {
          setTheme(data.user.theme);
        }
      }
    },
    [setTheme]
  );

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    localStorage.removeItem("expense_tracker_has_session");
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
  }, [clearSession]);

  useEffect(() => {
    let mounted = true;
    async function restoreSession() {
      const hasSession = localStorage.getItem("expense_tracker_has_session");
      if (!hasSession) {
        if (mounted) setLoading(false);
        return;
      }
      try {
        const data = await authService.refresh();
        if (mounted) applySession(data);
      } catch {
        if (mounted) clearSession();
      } finally {
        if (mounted) setLoading(false);
      }
    }
    restoreSession();
    return () => {
      mounted = false;
    };
  }, [applySession, clearSession]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    applySession(data);
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    applySession(data);
    return data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore network errors on logout
    } finally {
      clearSession();
    }
  };

  const refreshUser = async () => {
    const data = await authService.me();
    if (data?.user) setUser(data.user);
    return data?.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
