// Use Vinext's Node prerender adapter for the optional Worker tracing module.
// This does not supply live Worker credentials or remove application assertions.
const { registerPrerenderCloudflareLoader } = await import(
  new URL("./build/prerender-cloudflare-loader.js", import.meta.resolve("vinext"))
);
registerPrerenderCloudflareLoader();

export async function renderWorker(
  path = "/",
  forwardedHost = "localhost",
  init = {},
  envOverrides = {},
) {
  const workerUrl = new URL("../../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set(
    "test",
    `${process.pid}-${Date.now()}-${Math.random()}`,
  );
  const { default: worker } = await import(workerUrl.href);

  const headers = new Headers({
    accept: "text/html",
    host: "localhost",
    "x-forwarded-host": forwardedHost,
    "x-forwarded-proto": "http",
  });
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));

  return worker.fetch(
    new Request(`http://localhost${path}`, { ...init, headers }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
      ...envOverrides,
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}
