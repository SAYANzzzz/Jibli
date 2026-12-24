import { useEffect } from "react";

// Refresh when an admin returns to the tab and while the inbox is visible.
// Never overlap polls or keep fetching from a hidden tab.
export function useDashboardRefresh(refresh: () => Promise<void>, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let pending = false;
    const update = async () => {
      if (!active || pending || document.visibilityState === "hidden") return;
      pending = true;
      try { await refresh(); }
      finally { pending = false; }
    };
    const interval = window.setInterval(() => { void update(); }, 30_000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [refresh, enabled]);
}
