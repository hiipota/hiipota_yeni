"use client";

import { useEffect, useCallback, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";

export default function UserActivityTracker() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // LOOP PROTECTION: If we are in /panel but unauthenticated, force sign out to clear cookies
  useEffect(() => {
    if (status === "unauthenticated" && pathname.startsWith("/panel")) {
      signOut({ callbackUrl: "/?reason=kicked", redirect: true });
    }
  }, [status, pathname]);

  const sendHeartbeat = useCallback(async () => {
    if (!session?.user) return;
    
    try {
      const res = await fetch("/api/user/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathname }),
      });
      
      if (res.status === 401) {
        signOut({ callbackUrl: "/?reason=kicked", redirect: true });
      }
    } catch (e) {
      console.error("Heartbeat failed", e);
    }
  }, [session, pathname]);

  const logLogout = async (reason: string) => {
    if (!session?.user) return;
    try {
      await fetch("/api/user/logout-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
    } catch (e) {}
  };

  useEffect(() => {
    if (!session?.user) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    let isSubscribed = true;

    const initializeHeartbeat = async () => {
      try {
        const res = await fetch("/api/admin/system-settings");
        const data = await res.json();
        const seconds = data.interval || 30;
        
        if (!isSubscribed) return;

        if (intervalRef.current) clearInterval(intervalRef.current);
        
        intervalRef.current = setInterval(sendHeartbeat, seconds * 1000);
      } catch (e) {
        if (!isSubscribed) return;
        intervalRef.current = setInterval(sendHeartbeat, 30000);
      }
    };

    initializeHeartbeat();

    return () => {
      isSubscribed = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [session, sendHeartbeat]);

  // Handle immediate heartbeat on pathname change separately
  useEffect(() => {
    if (session?.user) {
      sendHeartbeat();
    }
  }, [pathname, session, sendHeartbeat]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return null;
}
