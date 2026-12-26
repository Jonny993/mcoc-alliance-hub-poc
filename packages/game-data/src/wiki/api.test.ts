import { describe, expect, it, vi } from "vitest";

import { getJson, retryWaitMs } from "./api";

const params = new URLSearchParams({ action: "query" });
const maxlag = {
  error: { code: "maxlag", info: "Waiting for a database server: 11 seconds lagged." },
};
const ok = { query: { pages: [] } };

function answers(...list: { body?: unknown; status?: number; retryAfter?: string }[]) {
  const queue = [...list];
  return vi.fn(async (_url: string, _init?: RequestInit) => {
    const next = queue.shift()!;
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), {
      status: next.status ?? 200,
      headers: next.retryAfter ? { "Retry-After": next.retryAfter } : {},
    });
  });
}

describe("getJson", () => {
  it("asks again after a maxlag answer, waiting as long as the wiki says", async () => {
    const fetchImpl = answers({ body: maxlag, retryAfter: "7" }, { body: ok });
    const sleep = vi.fn(async () => undefined);

    await expect(getJson(fetchImpl, params, { sleep })).resolves.toEqual(ok);

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledExactlyOnceWith(7000);
  });

  it("retries a busy answer (503) too", async () => {
    const fetchImpl = answers({ status: 503 }, { body: ok });
    const sleep = vi.fn(async () => undefined);

    await expect(getJson(fetchImpl, params, { sleep })).resolves.toEqual(ok);
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it("gives up with the wiki's own error after the last try", async () => {
    const fetchImpl = answers({ body: maxlag }, { body: maxlag }, { body: maxlag });
    const sleep = vi.fn(async () => undefined);

    await expect(getJson(fetchImpl, params, { attempts: 3, sleep })).rejects.toThrow(
      "Wiki API error maxlag",
    );
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
  });

  it("does not retry other errors", async () => {
    const sleep = vi.fn(async () => undefined);
    const bad = answers({ body: { error: { code: "badtitle", info: "Bad title" } } });
    await expect(getJson(bad, params, { sleep })).rejects.toThrow("Wiki API error badtitle");
    const missing = answers({ status: 404 });
    await expect(getJson(missing, params, { sleep })).rejects.toThrow("answered 404");
    expect(sleep).not.toHaveBeenCalled();
  });
});

describe("retryWaitMs", () => {
  it("follows Retry-After, grows without it, and never waits more than half a minute", () => {
    const withHeader = (value?: string) =>
      new Response(null, { headers: value ? { "Retry-After": value } : {} });
    expect(retryWaitMs(withHeader("5"), 0)).toBe(5000);
    expect(retryWaitMs(withHeader(), 0)).toBe(2000);
    expect(retryWaitMs(withHeader(), 2)).toBe(8000);
    expect(retryWaitMs(withHeader("600"), 0)).toBe(30_000);
  });
});
