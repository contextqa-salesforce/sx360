import assert from "node:assert/strict";
import test from "node:test";
import {
  readBoundedRequestText,
  RequestBodyTooLargeError,
} from "../lib/bounded-request.ts";

test("stops reading and cancels a streamed request at the byte ceiling", async () => {
  let pulls = 0;
  let canceled = false;
  const request = new Request("https://sx360.example/api/events", {
    method: "POST",
    body: new ReadableStream({
      cancel() {
        canceled = true;
      },
      pull(controller) {
        pulls += 1;
        controller.enqueue(new Uint8Array(4_096));
      },
    }),
    duplex: "half",
  });

  await assert.rejects(
    readBoundedRequestText(request, 8_192),
    (error) => error instanceof RequestBodyTooLargeError,
  );
  assert.equal(canceled, true);
  assert.ok(pulls <= 4, `stream pulled ${pulls} chunks before cancellation`);
});

test("accepts a request exactly at the configured byte ceiling", async () => {
  const source = "x".repeat(8_192);
  const request = new Request("https://sx360.example/api/events", {
    method: "POST",
    body: source,
  });
  assert.equal(await readBoundedRequestText(request, 8_192), source);
});
