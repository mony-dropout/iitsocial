"use client";

import { useAppShell } from "@/components/providers";

export function OpenAuthButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const { openAuthModal } = useAppShell();

  return (
    <button type="button" onClick={() => void openAuthModal("signup")} className={className}>
      {children}
    </button>
  );
}

export function LogoutButton({ className }: { className?: string }) {
  const { logout } = useAppShell();

  return (
    <button type="button" onClick={() => void logout()} className={className}>
      logout
    </button>
  );
}
