

/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import API from "../api/axios";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // add loading state

  const clearUser = useCallback(() => {
    localStorage.removeItem("user");
    localStorage.removeItem("accessToken"); // Cleanup
    setUser(null);
  }, []);

  // verify user with backend
  const refreshUser = useCallback(async () => {
    try {
      const res = await API.get("/api/v1/users/current-user", {
        _skipAuthRedirect: true,
      });
      setUser(res.data.data);
      localStorage.setItem("user", JSON.stringify(res.data.data));
    } catch {
      clearUser();
    } finally {
      setLoading(false);
    }
  }, [clearUser]);

  // Restore user on app load
  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (storedUser && storedUser !== "undefined") {
      try {
        setUser(JSON.parse(storedUser));
      } catch (err) {
        console.warn("Corrupted user in localStorage:", err);
        localStorage.removeItem("user");
      }
    }

    refreshUser();
  }, [refreshUser]);

  const login = (data) => {
    setUser(data.user);
    localStorage.setItem("user", JSON.stringify(data.user));
    // CRITICAL: This is your mobile fix
    localStorage.setItem("accessToken", data.accessToken);
  };

  // logout — calls backend to clear refresh token
  const logout = async () => {
    try {
      await API.post("/api/v1/users/logout", {}, { _skipAuthRedirect: true });
    } catch (error) {
      console.error("Logout error", error);
    } finally {
      clearUser();
    }
  };


  return (
    <AuthContext.Provider
      value={{ user, login, logout, clearAuthSession: clearUser, setUser, refreshUser, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);