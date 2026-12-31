"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type WakeLockSentinel = {
  release: () => Promise<void>;
  released: boolean;
};

export function useWakeLock() {
  const [enabled, setEnabled] = useState(false);
  const [supported, setSupported] = useState(false);
  const sentinel = useRef<WakeLockSentinel | null>(null);

  const acquire = useCallback(async () => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    try {
      const lock = await navigator.wakeLock.request("screen");
      sentinel.current = lock;
      setEnabled(true);
    } catch {
      setEnabled(false);
    }
  }, []);

  const release = useCallback(async () => {
    const lock = sentinel.current;
    sentinel.current = null;
    if (lock) {
      try {
        await lock.release();
      } catch {
        /* ignore */
      }
    }
    setEnabled(false);
  }, []);

  const toggle = useCallback(() => {
    if (enabled) void release();
    else void acquire();
  }, [enabled, acquire, release]);

  useEffect(() => {
    const timer = window.setTimeout(() => setSupported("wakeLock" in navigator), 0);
    const onVisibility = () => {
      if (document.visibilityState === "visible" && sentinel.current) void acquire();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      void release();
    };
  }, [acquire, release]);

  return { supported, enabled, toggle };
}
