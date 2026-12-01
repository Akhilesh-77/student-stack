"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { Download, WifiOff } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaContextValue {
  canInstall: boolean;
  isOffline: boolean;
  isInstalled: boolean;
  triggerInstall: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue>({
  canInstall: false,
  isOffline: false,
  isInstalled: false,
  triggerInstall: async () => {},
});

export function usePwa() {
  return useContext(PwaContext);
}

const emptySubscribe = () => () => {};

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedEvent, setInstalledEvent] = useState(false);

  const isOffline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => !navigator.onLine,
    () => false
  );

  const isStandalone = useSyncExternalStore(
    emptySubscribe,
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true,
    () => false
  );

  const isInstalled = installedEvent || isStandalone;

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setInstalledEvent(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in restricted contexts
      });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function triggerInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
    }
  }

  return (
    <PwaContext.Provider
      value={{
        canInstall: Boolean(deferredPrompt) && !isInstalled,
        isOffline,
        isInstalled,
        triggerInstall,
      }}
    >
      {isOffline && (
        <div
          role="status"
          className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950"
        >
          <WifiOff className="h-3.5 w-3.5" />
          <span>
            You are offline. Messaging, requests, and listing mutations require an internet connection.
          </span>
        </div>
      )}
      {children}
    </PwaContext.Provider>
  );
}

export function InstallAppButton({ className }: { className?: string }) {
  const { canInstall, triggerInstall } = usePwa();
  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={triggerInstall}
      className={
        className ??
        "inline-flex items-center gap-1.5 rounded-xl border border-mint/40 bg-mint/15 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-mint/25 dark:text-emerald-300 cursor-pointer"
      }
    >
      <Download className="h-3.5 w-3.5" />
      Install Student Stack
    </button>
  );
}
