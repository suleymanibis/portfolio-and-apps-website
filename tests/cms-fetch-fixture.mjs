// Keep the isolated CMS regression deterministic; external integrations are tested separately.
const originalFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]") {
    return originalFetch(input, init);
  }
  return Promise.resolve(new Response(null, { status: 503 }));
};
