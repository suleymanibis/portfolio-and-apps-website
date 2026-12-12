import Link from "next/link";
import { ArrowUpRight, Layers, Pill } from "lucide-react";
import type { AppItem, Locale } from "@/types";
import { localePath } from "@/lib/i18n";

export function ProjectShowcase({ app, locale }: { app: AppItem; locale: Locale }) {
  const en = locale === "en";
  const kapsul = app.slug === "kapsul";
  const dataWarner = app.slug === "data-warner";
  const detailHref = localePath(`/apps/${app.slug}`, locale);
  const titleId = `project-${app.slug}`;

  return <article className={`project-showcase ${kapsul ? "showcase-kapsul" : dataWarner ? "showcase-data" : "showcase-generic"}`} aria-labelledby={titleId}>
    <div className="showcase-copy">
      {kapsul && <div className="kapsul-icon" aria-hidden="true"><Pill size={40} strokeWidth={2.4} /></div>}
      <div className="showcase-text">
        <p className="showcase-category">{kapsul ? (en ? "Windows application" : "Windows uygulaması") : dataWarner ? (en ? "Android application" : "Android uygulaması") : app.category}</p>
        <h2 id={titleId}>{app.title}</h2>
        <p className="showcase-description">{app.tagline}</p>
        <div className="showcase-actions">
          <Link href={detailHref} className={kapsul ? "button-primary" : "text-link"}>{en ? "Explore project" : "Projeyi incele"}<ArrowUpRight size={19} aria-hidden="true" /></Link>
          {kapsul && app.repoUrl && <a className="text-link" href={app.repoUrl} target="_blank" rel="noopener noreferrer">GitHub<ArrowUpRight size={19} aria-hidden="true" /></a>}
        </div>
      </div>
    </div>
    <Link href={detailHref} className="showcase-visual" aria-label={`${app.title} — ${en ? "Explore project" : "Projeyi incele"}`} tabIndex={-1} aria-hidden="true">
      {kapsul ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="desktop-screenshot" src="/showcase/kapsul-apps.webp" alt="" width={1280} height={800} fetchPriority="high" />
      ) : dataWarner ? <div className="phone-pair">
        <div className="phone phone-primary">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/showcase/data-warner-overview.webp" alt="" width={540} height={1105} loading="lazy" />
        </div>
        <div className="phone phone-secondary">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/showcase/data-warner-apps.webp" alt="" width={540} height={1119} loading="lazy" />
        </div>
      </div> : app.coverImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="generic-screenshot" src={app.coverImage} alt="" loading="lazy" width={800} height={500} />
      ) : <Layers size={100} strokeWidth={1} />}
    </Link>
  </article>;
}
