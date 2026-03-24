"use client";

import { AuthModal } from "@/components/auth-modal";
import type { ViewerSummary } from "@/lib/types";
import { useRouter } from "next/navigation";
import { createContext, useContext, useRef, useState } from "react";

type AppShellContextValue = {
  user: ViewerSummary | null;
  unreadCount: number;
  nextUsername: string | null;
  openAuthModal: (tab?: "signup" | "login") => Promise<ViewerSummary>;
  setUnreadCount: (count: number) => void;
  logout: () => Promise<void>;
};

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function useAppShell() {
  const value = useContext(AppShellContext);
  if (!value) {
    throw new Error("useAppShell must be used inside AppShellProvider");
  }
  return value;
}

type AppShellProviderProps = {
  children: React.ReactNode;
  initialUser: ViewerSummary | null;
  initialUnreadCount: number;
  initialNextUsername: string | null;
};

export function AppShellProvider({
  children,
  initialUser,
  initialUnreadCount,
  initialNextUsername,
}: AppShellProviderProps) {
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [nextUsername, setNextUsername] = useState(initialNextUsername);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"signup" | "login">("signup");
  const pendingResolver = useRef<{
    resolve: (user: ViewerSummary) => void;
    reject: (error: Error) => void;
  } | null>(null);

  async function refreshStatus() {
    const response = await fetch("/api/auth/status", { cache: "no-store" });
    const payload = (await response.json()) as {
      user: ViewerSummary | null;
      unreadCount: number;
      nextUsername: string | null;
    };
    setUser(payload.user);
    setUnreadCount(payload.unreadCount);
    setNextUsername(payload.nextUsername);
    return payload;
  }

  async function openAuthModal(tab: "signup" | "login" = "signup") {
    if (user) {
      return user;
    }

    setAuthTab(tab);
    setIsAuthOpen(true);
    void refreshStatus();

    return new Promise<ViewerSummary>((resolve, reject) => {
      pendingResolver.current = { resolve, reject };
    });
  }

  async function logout() {
    await fetch("/api/auth/logout", {
      method: "POST",
    });
    const payload = await refreshStatus();
    setUser(payload.user);
    setUnreadCount(payload.unreadCount);
    setNextUsername(payload.nextUsername);
    router.refresh();
  }

  const value: AppShellContextValue = {
    user,
    unreadCount,
    nextUsername,
    openAuthModal,
    setUnreadCount,
    logout,
  };

  return (
    <AppShellContext.Provider value={value}>
      {children}
      <AuthModal
        isOpen={isAuthOpen}
        tab={authTab}
        nextUsername={nextUsername}
        onClose={() => {
          setIsAuthOpen(false);
          pendingResolver.current?.reject(new Error("auth cancelled"));
          pendingResolver.current = null;
        }}
        onTabChange={setAuthTab}
        onSuccess={(payload) => {
          setUser(payload.user);
          setUnreadCount(payload.unreadCount ?? 0);
          setIsAuthOpen(false);
          router.refresh();
          pendingResolver.current?.resolve(payload.user);
          pendingResolver.current = null;
        }}
      />
    </AppShellContext.Provider>
  );
}
