import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeImageUrl } from "../src/lib/security.ts";
import { sanitizeAppCreateInput, sanitizeAppUpdateInput, sanitizeProfileInput } from "../src/lib/validators.ts";
import { normalizeDbOnRead } from "../src/lib/db.ts";
import { initialSeedData } from "../src/lib/seed-data.ts";
import { localizeApp } from "../src/lib/translator.ts";

test("Showcase media accepts uploaded and bundled images while rejecting unsafe paths", () => {
  assert.equal(sanitizeImageUrl("/showcase/example.webp"), "/showcase/example.webp");
  assert.equal(sanitizeImageUrl("/uploads/icon.png"), "/uploads/icon.png");
  for (const unsafe of ["/showcase/../private.png", "/showcase/%2e%2e/private.png", "//attacker.test/img.png", "javascript:alert(1)", "data:text/html,test"]) {
    assert.equal(sanitizeImageUrl(unsafe), "");
  }
  const created = sanitizeAppCreateInput({
    title: "Custom project", tagline: "Project summary", featured: false,
    iconUrl: "/uploads/icon.png", showcaseImage: "/showcase/example.webp",
    showcaseSecondaryImage: "https://example.com/screen.png", showcaseLayout: "phones",
  });
  assert.ok(created.ok);
  if (!created.ok) return;
  assert.equal(created.value.featured, false);
  assert.equal(created.value.iconUrl, "/uploads/icon.png");
  assert.equal(created.value.showcaseImage, "/showcase/example.webp");
  assert.equal(created.value.showcaseLayout, "phones");
  assert.equal(created.value.showcaseSecondaryImage, "https://example.com/screen.png");
});

test("Partial app edits preserve media, and explicit clears and checkbox changes are accepted", () => {
  assert.deepEqual(sanitizeAppUpdateInput({ featured: false }), { featured: false });
  assert.deepEqual(sanitizeAppUpdateInput({
    iconUrl: "", showcaseImage: "", showcaseSecondaryImage: "", showcaseLayout: "image",
  }), { iconUrl: "", showcaseImage: "", showcaseSecondaryImage: "", showcaseLayout: "image" });
  assert.deepEqual(sanitizeAppUpdateInput({
    iconUrl: "javascript:alert(1)", showcaseImage: "/showcase/../private",
    showcaseSecondaryImage: "//attacker.test/a.png", showcaseLayout: "invalid",
  }), { iconUrl: "", showcaseImage: "", showcaseSecondaryImage: "" });
});

test("Legacy CMS records remain readable and localization preserves showcase settings", async () => {
  const legacy = structuredClone(initialSeedData);
  legacy.apps = [{
    id: "legacy-app", title: "Legacy app", slug: "legacy-app", tagline: "Summary",
    description: "", category: "Application", techStack: [], status: "live", featured: false,
    createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z",
  }];
  const normalized = normalizeDbOnRead(legacy);
  assert.equal(normalized.profile.logoUrl, "");
  assert.equal(normalized.apps[0].showcaseLayout, "image");
  assert.equal(normalized.apps[0].showcaseImage, "");
  const app = {
    ...normalized.apps[0], featured: false, iconUrl: "/uploads/icon.png",
    showcaseImage: "/showcase/example.webp", showcaseSecondaryImage: "/uploads/second.png",
    showcaseLayout: "phones" as const,
    en: { title: "English", tagline: "Summary", description: "Description", category: "Application" },
  };
  const translated = await localizeApp(app, "en");
  assert.equal(translated.featured, false);
  assert.equal(translated.iconUrl, app.iconUrl);
  assert.equal(translated.showcaseImage, app.showcaseImage);
  assert.equal(translated.showcaseSecondaryImage, app.showcaseSecondaryImage);
  assert.equal(translated.showcaseLayout, "phones");
  const withUnsafeMedia = normalizeDbOnRead({
    ...legacy,
    profile: { ...legacy.profile, logoUrl: "javascript:alert(1)" },
    apps: [{ ...app, showcaseImage: "//attacker.test/a.png", iconUrl: "data:text/html,test" }],
  });
  assert.equal(withUnsafeMedia.profile.logoUrl, "");
  assert.equal(withUnsafeMedia.apps[0].showcaseImage, "");
  assert.equal(withUnsafeMedia.apps[0].iconUrl, "");
});

test("Profile logo and avatar use the existing safe image validation", () => {
  const profile = sanitizeProfileInput({ logoUrl: "/uploads/logo.webp", avatarUrl: "/uploads/avatar.png" });
  assert.equal(profile.logoUrl, "/uploads/logo.webp");
  assert.equal(profile.avatarUrl, "/uploads/avatar.png");
  assert.equal(sanitizeProfileInput({ logoUrl: "javascript:alert(1)" }).logoUrl, "");
});
