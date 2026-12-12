import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = await fs.mkdtemp(path.join(os.tmpdir(), "portfolio-cms-"));
const port = Number(process.env.CMS_TEST_PORT || 3108);
const base = `http://127.0.0.1:${port}`;
const originalDb = await fs.readFile(path.join(root, "data/db.json"), "utf8");
let server;
let serverLogs = "";
let cookie = "";

async function start() {
  server = spawn(process.execPath, [
    "--import", pathToFileURL(path.join(root, "tests/cms-fetch-fixture.mjs")).href,
    path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(port),
  ], {
    cwd: fixture,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env, NODE_ENV: "production",
      ADMIN_PASSWORD: "cms-fixture-test-password",
      SESSION_SECRET: "cms-fixture-session-secret-for-local-tests-only",
      GITHUB_TOKEN: "", GITHUB_REPO: "", GITHUB_BRANCH: "",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  });
  server.stdout.on("data", chunk => { serverLogs += chunk; });
  server.stderr.on("data", chunk => { serverLogs += chunk; });
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(`${base}/robots.txt`)).ok) return; } catch {}
    if (server.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error(`CMS fixture server failed to start.\n${serverLogs}`);
}

async function stop() {
  if (server && server.exitCode === null) {
    const exited = once(server, "exit");
    server.kill();
    await exited;
  }
}

async function mutation(url, method, body, authenticated = true) {
  const response = await fetch(`${base}${url}`, {
    method,
    headers: { Origin: base, "Content-Type": "application/json", ...(authenticated ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
  return response;
}

async function home(locale = "") {
  const response = await fetch(`${base}${locale || "/"}`);
  assert.equal(response.status, 200);
  return response.text();
}

try {
  // A separate data/public directory prevents test edits and uploads from touching real content.
  await fs.mkdir(path.join(fixture, "data"));
  const db = JSON.parse(originalDb);
  db.apps = db.apps.map(app => ({ ...app, featured: false }));
  await fs.writeFile(path.join(fixture, "data/db.json"), JSON.stringify(db));
  await fs.copyFile(path.join(root, "package.json"), path.join(fixture, "package.json"));
  await fs.writeFile(path.join(fixture, "next.config.mjs"),
    `export default ${JSON.stringify({ distDir: path.relative(fixture, path.join(root, ".next")) })};\n`);
  await fs.cp(path.join(root, "public"), path.join(fixture, "public"), { recursive: true });
  await start();

  let html = await home();
  assert.ok(!html.includes('class="project-showcase '), "Clearing every checkbox must leave the showcase empty");
  assert.ok(!(await home("/en")).includes('class="project-showcase '));
  assert.equal((await mutation("/api/profile", "PUT", { logoUrl: "/uploads/test.png" }, false)).status, 401);

  const login = await mutation("/api/auth", "POST", { password: "cms-fixture-test-password" }, false);
  assert.equal(login.status, 200);
  cookie = login.headers.get("set-cookie").split(";")[0];

  const imageBytes = await fs.readFile(path.join(root, "public/showcase/data-warner-overview.webp"));
  const form = new FormData();
  form.append("file", new Blob([imageBytes], { type: "image/webp" }), "cms-test.webp");
  const upload = await fetch(`${base}/api/upload`, { method: "POST", headers: { Origin: base, Cookie: cookie }, body: form });
  assert.equal(upload.status, 200);
  const imageUrl = (await upload.json()).url;
  assert.match(imageUrl, /^\/uploads\/[a-z0-9-]+\.webp$/);
  assert.deepEqual(await fs.readFile(path.join(fixture, "public", imageUrl)), imageBytes);

  const profile = await (await fetch(`${base}/api/profile`)).json();
  const savedProfile = await mutation("/api/profile", "PUT", { ...profile, logoUrl: imageUrl, avatarUrl: imageUrl });
  assert.equal(savedProfile.status, 200);
  assert.equal((await savedProfile.json()).logoUrl, imageUrl);
  html = await home();
  assert.ok(html.includes('brand-symbol brand-image'), "The saved logo must render in the header");
  assert.ok(html.includes(`src="${imageUrl}"`), "The uploaded profile image must render");

  const createdResponse = await mutation("/api/apps", "POST", {
    title: "CMS Test Project", slug: "custom-showcase-project", tagline: "CMS Test Summary",
    description: "", category: "Application", techStack: [], status: "live", featured: true,
    iconUrl: imageUrl, showcaseImage: imageUrl, showcaseSecondaryImage: "/showcase/data-warner-apps.webp",
    showcaseLayout: "phones",
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  assert.equal(created.showcaseImage, imageUrl);
  assert.equal(created.showcaseLayout, "phones");
  for (const locale of ["", "/en"]) {
    html = await home(locale);
    assert.ok(html.includes('id="project-custom-showcase-project"'), "Any checked app must render, regardless of its slug");
    assert.ok(html.includes('phone phone-secondary'), "The second saved screenshot must render");
    assert.ok(html.includes(`src="${imageUrl}"`));
  }
  const adminHtml = await (await fetch(`${base}/admin`, { headers: { Cookie: cookie } })).text();
  assert.ok(adminHtml.includes("AdminDashboard") || adminHtml.includes("custom-showcase-project"));

  let response = await mutation(`/api/apps/${created.id}`, "PUT", { featured: false });
  assert.equal(response.status, 200);
  for (const locale of ["", "/en"]) assert.ok(!(await home(locale)).includes('id="project-custom-showcase-project"'));
  assert.equal((await fetch(`${base}/apps/custom-showcase-project`)).status, 200, "Unchecking must keep the project detail accessible");
  assert.equal((await fetch(`${base}/api/apps`)).status, 200);

  response = await mutation(`/api/apps/${created.id}`, "PUT", {
    featured: true, showcaseSecondaryImage: "", iconUrl: "",
  });
  assert.equal(response.status, 200);
  html = await home();
  assert.ok(html.includes("has-single-phone"), "Removing the second screenshot must render one phone");
  assert.ok(!html.includes('class="phone phone-secondary"'));
  assert.ok(!html.includes('class="showcase-app-icon"'), "Cleared app icons must stay cleared");

  response = await mutation(`/api/apps/${created.id}`, "PUT", {
    showcaseLayout: "image", showcaseImage: "", coverImage: "/showcase/kapsul-apps.webp",
  });
  assert.equal(response.status, 200);
  await stop();
  await start();
  html = await home();
  assert.ok(html.includes('project-showcase showcase-image'));
  assert.ok(html.includes('src="/showcase/kapsul-apps.webp"'), "The cover must be used when the custom showcase image is cleared");
  assert.equal((await (await fetch(`${base}/api/profile`)).json()).logoUrl, imageUrl);
  const savedApps = await (await fetch(`${base}/api/apps`)).json();
  assert.equal(savedApps.find(app => app.id === created.id).featured, true);
  assert.equal(savedApps.find(app => app.id === created.id).showcaseSecondaryImage, "");
  assert.ok((await fetch(`${base}${imageUrl}`)).ok, "Uploaded bytes must survive a server restart");
  assert.equal(await fs.readFile(path.join(root, "data/db.json"), "utf8"), originalDb, "Real content must remain unchanged");
  console.log("CMS regression passed: authenticated uploads, editable images/logo, checkbox on/off/empty, custom projects, both locales, restart persistence.");
} finally {
  await stop();
  const safeParent = path.resolve(os.tmpdir());
  if (path.dirname(path.resolve(fixture)) === safeParent && path.basename(fixture).startsWith("portfolio-cms-")) {
    await fs.rm(fixture, { recursive: true, force: true });
  }
}
