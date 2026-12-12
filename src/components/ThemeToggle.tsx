"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import type { Locale } from "@/types";

export function ThemeToggle({ locale = "tr" }: { locale?: Locale }) {
  const [dark, setDark] = useState(true);
  const [mounted, setMounted] = useState(false);
  const en = locale === "en";

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    setMounted(true);
    const syncTheme = () => setDark(document.documentElement.classList.contains("dark"));
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const toggleTheme = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    setDark(next);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch { /* Theme remains usable when storage is disabled. */ }
  };

  const label = dark ? (en ? "Switch to light theme" : "Açık temaya geç") : (en ? "Switch to dark theme" : "Koyu temaya geç");
  return <button onClick={toggleTheme} type="button" className="theme-toggle" aria-label={label} title={label} aria-pressed={mounted ? dark : undefined}>
    {!mounted ? <span className="theme-icon-placeholder" /> : dark ? <Moon size={21} aria-hidden="true" /> : <Sun size={21} aria-hidden="true" />}
    <span className="theme-label">{mounted ? (dark ? (en ? "Dark" : "Koyu") : (en ? "Light" : "Açık")) : "—"}</span>
  </button>;
}
