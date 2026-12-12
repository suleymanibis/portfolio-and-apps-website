"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Github, Infinity as InfinityIcon, Menu, X } from "lucide-react";
import type { Locale } from "@/types";
import { dictionaries, localePath, resolveClientLocale, stripLocalePrefix } from "@/lib/i18n";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageToggle } from "./LanguageToggle";

interface NavbarProps {
  siteName: string;
  locale?: Locale;
  githubUrl?: string;
  logoUrl?: string;
}

export function Navbar({ siteName, locale = "tr", githubUrl, logoUrl }: NavbarProps) {
  const pathname = usePathname() || "/";
  const effectiveLocale = resolveClientLocale(pathname, locale);
  const cleanPathname = stripLocalePrefix(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = dictionaries[effectiveLocale].nav;
  const en = effectiveLocale === "en";
  const links = [
    { href: "/", label: t.home },
    { href: "/apps", label: en ? "Projects" : "Projeler" },
    { href: "/about", label: t.about },
  ];
  const extraLinks = [
    { href: "/repos", label: t.repos },
    { href: "/articles", label: t.articles },
  ];
  const active = (href: string) => href === "/" ? cleanPathname === "/" : cleanPathname.startsWith(href);

  return (
    <header className="site-header">
      <a className="skip-link" href="#main-content">{en ? "Skip to content" : "İçeriğe geç"}</a>
      <div className="site-header-inner">
        <Link href={localePath("/", effectiveLocale)} className="site-brand" aria-label={siteName}>
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="brand-symbol brand-image" width={36} height={36} />
          ) : <InfinityIcon aria-hidden="true" className="brand-symbol" strokeWidth={1.6} />}
          <span>{siteName.toLowerCase() === "suleymanibis.dev" ? "süleyman" : siteName}</span>
        </Link>
        <nav className="desktop-nav" aria-label={en ? "Main navigation" : "Ana menü"}>
          {links.map(link => (
            <Link key={link.href} href={localePath(link.href, effectiveLocale)} className={active(link.href) ? "nav-link is-active" : "nav-link"} aria-current={active(link.href) ? "page" : undefined}>{link.label}</Link>
          ))}
          <details className="nav-more">
            <summary className={extraLinks.some(link => active(link.href)) ? "nav-link is-active" : "nav-link"}>
              {en ? "More" : "Diğer"}<ChevronDown size={13} aria-hidden="true" />
            </summary>
            <div className="nav-dropdown">
              {extraLinks.map(link => <Link key={link.href} href={localePath(link.href, effectiveLocale)} aria-current={active(link.href) ? "page" : undefined} onClick={event => event.currentTarget.closest("details")?.removeAttribute("open")}>{link.label}</Link>)}
            </div>
          </details>
        </nav>
        <div className="header-controls">
          {githubUrl && <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="header-github" aria-label="GitHub"><Github size={20} aria-hidden="true" /><span>GitHub</span></a>}
          <span className="control-divider" aria-hidden="true" />
          <LanguageToggle locale={effectiveLocale} />
          <span className="control-divider" aria-hidden="true" />
          <ThemeToggle locale={effectiveLocale} />
          <button type="button" className="mobile-menu-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label={t.toggleMenu} aria-expanded={mobileOpen} aria-controls="mobile-navigation">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {mobileOpen && <nav id="mobile-navigation" className="mobile-nav" aria-label={en ? "Mobile navigation" : "Mobil menü"}>
        {[...links, ...extraLinks].map(link => <Link key={link.href} href={localePath(link.href, effectiveLocale)} className={active(link.href) ? "is-active" : ""} aria-current={active(link.href) ? "page" : undefined} onClick={() => setMobileOpen(false)}>{link.label}</Link>)}
        {githubUrl && <a href={githubUrl} target="_blank" rel="noopener noreferrer">GitHub ↗</a>}
      </nav>}
    </header>
  );
}
