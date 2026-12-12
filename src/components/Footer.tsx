"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { usePathname } from "next/navigation";
import type { Locale, SiteProfile } from "@/types";
import { localePath, resolveClientLocale } from "@/lib/i18n";
import { SocialLinks } from "./SocialLinks";

export function Footer({ profile, locale = "tr" }: { profile: SiteProfile; locale?: Locale }) {
  const pathname = usePathname() || "/";
  const currentLocale = resolveClientLocale(pathname, locale);
  const en = currentLocale === "en";
  return <footer className="site-footer">
    <div className="footer-inner">
      <p>{en ? "Learning by building." : "Geliştirerek öğreniyorum."}</p>
      <div className="footer-links">
        <Link href={localePath("/articles", currentLocale)}>{en ? "Articles" : "Yazılar"}<ArrowUpRight size={14} aria-hidden="true" /></Link>
        {profile.githubUrl && <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">GitHub<ArrowUpRight size={14} aria-hidden="true" /></a>}
        {profile.email && <a href={`mailto:${profile.email}`}>{en ? "Email" : "E-posta"}<ArrowUpRight size={14} aria-hidden="true" /></a>}
        <SocialLinks profile={{ ...profile, githubUrl: undefined, email: undefined }} locale={currentLocale} variant="footer" />
        <span className="footer-copyright">© {new Date().getFullYear()} {profile.ownerName}</span>
      </div>
    </div>
  </footer>;
}
