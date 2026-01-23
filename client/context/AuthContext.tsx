import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { storage } from "@/lib/storage";
import { getApiUrl } from "@/lib/query-client";
import type { User } from "@/types";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, username: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const isAuth = await storage.isAuthenticated();
      if (isAuth) {
        const savedUser = await storage.getUser();
        setUser(savedUser);
      }
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    const response = await fetch(`${getApiUrl()}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to sign in");
    }
    
    const data = await response.json();
    await storage.setUser(data.user);
    await storage.setAuthenticated(true);
    setUser(data.user);
  };

  const signUp = async (email: string, password: string, username: string) => {
    const response = await fetch(`${getApiUrl()}/api/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ 
        email, 
        password, 
        username: username.toLowerCase().replace(/\s+/g, ""),
        displayName: username,
      }),
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to create account");
    }
    
    const data = await response.json();
    await storage.setUser(data.user);
    await storage.setAuthenticated(true);
    setUser(data.user);
  };

  const signOut = async () => {
    await storage.clearUser();
    setUser(null);
  };

  const updateUser = async (updates: Partial<User>) => {
    if (user) {
      const response = await fetch(`${getApiUrl()}/api/users/${user.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updates),
      });
      
      if (!response.ok) {
        throw new Error("Failed to update user");
      }
      
      const data = await response.json();
      const updatedUser = data.user || { ...user, ...updates };
      await storage.setUser(updatedUser);
      setUser(updatedUser);
    }
  };

  const refreshUser = async () => {
    if (user) {
      try {
        const response = await fetch(`${getApiUrl()}/api/users/${user.id}`);
        if (response.ok) {
          const data = await response.json();
          const freshUser = data.user;
          await storage.setUser(freshUser);
          setUser(freshUser);
        }
      } catch (error) {
        console.error("Failed to refresh user:", error);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        signIn,
        signUp,
        signOut,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
