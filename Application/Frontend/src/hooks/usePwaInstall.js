import { useState, useEffect } from "react";
import toast from "react-hot-toast";

let deferredPromptGlobal = null;

export function usePwaInstall() {
  const [isInstallable, setIsInstallable] = useState(Boolean(deferredPromptGlobal));
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true ||
      document.referrer.includes("android-app://")
    );
  });

  useEffect(() => {
    // Check if running in standalone window
    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const handleModeChange = (e) => {
      setIsInstalled(e.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleModeChange);
    } else {
      mediaQuery.addListener(handleModeChange);
    }

    // Capture beforeinstallprompt event for 1-click desktop/mobile app installation
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      deferredPromptGlobal = e;
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      deferredPromptGlobal = null;
      setIsInstallable(false);
      setIsInstalled(true);
      toast.success("App installed successfully! You can now open it directly from your Desktop / Home Screen.");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener("change", handleModeChange);
      } else {
        mediaQuery.removeListener(handleModeChange);
      }
    };
  }, []);

  const installApp = async () => {
    if (isInstalled) {
      toast.success("The app is already installed and running in standalone mode!");
      return;
    }

    if (deferredPromptGlobal) {
      try {
        await deferredPromptGlobal.prompt();
        const choice = await deferredPromptGlobal.userChoice;
        if (choice.outcome === "accepted") {
          toast.success("Installing EasySMS App...");
        }
        deferredPromptGlobal = null;
        setIsInstallable(false);
      } catch (err) {
        console.error("Install prompt error:", err);
      }
    } else {
      // Helpful guide for browsers where beforeinstallprompt was already dismissed or iOS Safari
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      if (isIOS) {
        toast("To install on iOS: Tap the Share button below and select 'Add to Home Screen'.", {
          icon: "📲",
          duration: 5000,
        });
      } else {
        toast("To open as a standalone app: Click the ⊞ Install icon in your browser's address bar or menu.", {
          icon: "💻",
          duration: 5000,
        });
      }
    }
  };

  return { isInstallable, isInstalled, installApp };
}
