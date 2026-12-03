import assert from "node:assert/strict";

const moduleUrl = new URL("../.output/server/index.mjs", import.meta.url);
const serverModule = await import(moduleUrl.href);
const worker = serverModule.default ?? serverModule;

assert.equal(
  typeof worker.fetch,
  "function",
  "Nitro production bundle must export a Worker-compatible fetch handler",
);

const channels = ["sede", "foods", "cerro-verde", "cd-melo"];

for (const channel of channels) {
  const url = `http://localhost/canal/${channel}?fonte=initial`;
  const response = await worker.fetch(
    new Request(url),
    {},
    { waitUntil() {} },
  );
  const html = await response.text();
  const contentType = response.headers.get("content-type") ?? "";

  assert.equal(
    response.status,
    200,
    `Expected HTTP 200 for ${url}; received ${response.status}. Response: ${html.slice(0, 300)}`,
  );
  assert.match(contentType, /text\/html/i, `Expected HTML response for ${url}`);
  assert.ok(html.length > 0, `Expected non-empty HTML for ${url}`);

  console.log(`SSR smoke test passed: ${channel} (HTTP ${response.status})`);
}
