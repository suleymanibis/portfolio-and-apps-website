import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import type { AppItem, Locale } from "@/types";
import { localePath } from "@/lib/i18n";

export function ProjectShowcase({ app, locale }: { app: AppItem; locale: Locale }) {
  const en = locale === "en";
  const phones = app.showcaseLayout === "phones";
  const image = app.showcaseImage || app.coverImage;
  const secondaryImage = app.showcaseSecondaryImage;
  const detailHref = localePath(`/apps/${app.slug}`, locale);
  const titleId = `project-${app.slug}`;

  return (
    <article
      className={`project-showcase ${phones ? "showcase-phones" : "showcase-image"}`}
      aria-labelledby={titleId}
    >
      <div className="showcase-copy">
        {app.iconUrl && (
          <div className="showcase-app-icon" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={app.iconUrl} alt="" width={70} height={70} />
          </div>
        )}
        <div className="showcase-text">
          <p className="showcase-category">{app.category}</p>
          <h2 id={titleId}>{app.title}</h2>
          <p className="showcase-description">{app.tagline}</p>
          <div className="showcase-actions">
            <Link href={detailHref} className={phones ? "text-link" : "button-primary"}>
              {en ? "Explore project" : "Projeyi incele"}
              <ArrowUpRight size={19} aria-hidden="true" />
            </Link>
            {app.repoUrl && (
              <a className="text-link" href={app.repoUrl} target="_blank" rel="noopener noreferrer">
                GitHub<ArrowUpRight size={19} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
      <Link href={detailHref} className="showcase-visual" tabIndex={-1} aria-hidden="true">
        {phones && (image || secondaryImage) ? (
          <div className={`phone-pair ${image && secondaryImage ? "" : "has-single-phone"}`}>
            <div className="phone phone-primary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image || secondaryImage} alt="" width={540} height={1105} loading="lazy" />
            </div>
            {image && secondaryImage && (
              <div className="phone phone-secondary">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={secondaryImage} alt="" width={540} height={1119} loading="lazy" />
              </div>
            )}
          </div>
        ) : image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="desktop-screenshot" src={image} alt="" width={1280} height={800} loading="lazy" />
        ) : <Layers size={90} strokeWidth={1} aria-hidden="true" />}
      </Link>
    </article>
  );
}
