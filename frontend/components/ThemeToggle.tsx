"use client";

import { IconMoon, IconSun } from "./Icons";

const KEY = "docusphere_theme";

export default function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const current = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch {}
  };

  // both icons render; CSS shows the right one, so server and client markup match
  return (
    <button type="button" className="icon-btn theme-toggle" onClick={toggle} aria-label="Switch between light and dark theme" title="Switch theme">
      <span className="t-moon"><IconMoon /></span>
      <span className="t-sun"><IconSun /></span>
    </button>
  );
}
