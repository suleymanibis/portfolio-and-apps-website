import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { getApps, getArticles, getProfile } from "@/lib/db";
import { getPinnedRepos } from "@/lib/github";
import { getDictionary, getLocale, localePath } from "@/lib/i18n";
import { buildAlternates, buildWebsiteAndPersonJsonLd, canonicalUrlFor } from "@/lib/seo";
import { localizeApps, localizeArticles, localizePinnedRepos, localizeProfile } from "@/lib/translator";
import { AppCard } from "@/components/AppCard";
import { ArticleCard } from "@/components/ArticleCard";
import { PinnedRepoCard } from "@/components/PinnedRepoCard";
import { ProjectShowcase } from "@/components/ProjectShowcase";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, rawProfile] = await Promise.all([getLocale(), getProfile()]);
  const dict = getDictionary(locale);
  const profile = await localizeProfile(rawProfile, locale);
  const fullTitle = `${profile.siteName} — ${dict.metaDefaultSuffix}`;
  return {
    title: { absolute: fullTitle },
    description: profile.bio || profile.heroGreeting,
    alternates: buildAlternates("/", locale),
    openGraph: {
      title: fullTitle,
      description: profile.bio || profile.heroGreeting,
      url: canonicalUrlFor("/", locale),
      locale: locale === "en" ? "en_US" : "tr_TR",
      alternateLocale: locale === "en" ? ["tr_TR"] : ["en_US"],
      type: "website",
    },
  };
}

export default async function HomePage() {
  const [locale, rawProfile] = await Promise.all([getLocale(), getProfile()]);
  const dict = getDictionary(locale);
  const en = locale === "en";
  const [rawApps, rawArticles, rawRepos] = await Promise.all([getApps(), getArticles(false), getPinnedRepos(rawProfile.githubUrl)]);
  const featured = rawApps.filter(app => app.featured);
  const selected = featured.length ? featured : rawApps;
  const [profile, apps, articles, repos] = await Promise.all([
    localizeProfile(rawProfile, locale),
    localizeApps(selected, locale),
    localizeArticles(rawArticles.slice(0, 3), locale),
    localizePinnedRepos(rawRepos.slice(0, 3), locale),
  ]);
  const spotlightSlugs = ["kapsul", "data-warner"];
  const spotlight = [...apps].sort((a, b) => {
    const rank = (slug: string) => { const index = spotlightSlugs.indexOf(slug); return index < 0 ? 2 : index; };
    return rank(a.slug) - rank(b.slug);
  }).slice(0, 2);
  const otherApps = apps.filter(app => !spotlight.some(project => project.id === app.id));
  const initials = profile.ownerName.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("");

  return <div className="home-page site-container">
    <JsonLd data={buildWebsiteAndPersonJsonLd(profile, locale)} />
    <section className="home-intro" aria-labelledby="intro-heading">
      <span className="intro-monogram" aria-hidden="true" title={profile.roleTitle}>{initials}</span>
      <h1 id="intro-heading">{profile.heroGreeting}</h1>
      <p className="intro-description">{profile.bio}</p>
      <a href="#projects" className="intro-cta">{en ? "Take a look at my work" : "Çalışmalarıma göz at"}<ArrowDown size={19} aria-hidden="true" /></a>
    </section>

    <section id="projects" className="home-showcases" aria-label={dict.home.appsTitle}>
      {spotlight.length ? spotlight.map(app => <ProjectShowcase key={app.id} app={app} locale={locale} />) : <div className="empty-state">{dict.home.noApps}</div>}
    </section>

    <div className="home-more">
      {otherApps.length > 0 && <section className="home-section" aria-labelledby="more-projects">
        <div className="section-heading"><h2 id="more-projects">{en ? "More things I've built" : "Diğer çalışmalarım"}</h2><Link href={localePath("/apps", locale)}>{dict.home.viewAll}<ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">{otherApps.map(app => <AppCard key={app.id} app={app} locale={locale} />)}</div>
      </section>}

      {repos.length > 0 && <section className="home-section" aria-labelledby="pinned-projects">
        <div className="section-heading"><h2 id="pinned-projects">{dict.home.pinnedTitle}</h2><Link href={localePath("/repos", locale)}>{dict.home.viewAll}<ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">{repos.map(repo => <PinnedRepoCard key={`${repo.owner}/${repo.name}`} repo={repo} locale={locale} />)}</div>
      </section>}

      {articles.length > 0 && <section className="home-section" aria-labelledby="latest-articles">
        <div className="section-heading"><h2 id="latest-articles">{dict.home.articlesTitle}</h2><Link href={localePath("/articles", locale)}>{dict.home.allArticles}<ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className="space-y-4">{articles.map(article => <ArticleCard key={article.id} article={article} locale={locale} />)}</div>
      </section>}
      <nav className="home-directory" aria-label={en ? "Explore the site" : "Siteyi keşfet"}>
        <Link href={localePath("/apps", locale)}>{dict.nav.apps} <span>{rawApps.length.toString().padStart(2, "0")}</span><ArrowRight size={16} aria-hidden="true" /></Link>
        <Link href={localePath("/repos", locale)}>{dict.nav.repos}<ArrowRight size={16} aria-hidden="true" /></Link>
        <Link href={localePath("/articles", locale)}>{dict.nav.articles} <span>{rawArticles.length.toString().padStart(2, "0")}</span><ArrowRight size={16} aria-hidden="true" /></Link>
      </nav>
    </div>
  </div>;
}
