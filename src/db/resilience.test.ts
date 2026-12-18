import { describe, expect, it, vi } from "vitest";

import { createDatabaseFetch, isTransient, toHttpUrl, wasNotSent, withRetry } from "./resilience";

const connectionRefused = () =>
  Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNREFUSED" } });

const post = () =>
  new Request("https://db.example.com/v3/pipeline", { method: "POST", body: '{"requests":[]}' });

describe("createDatabaseFetch", () => {
  it("retries a request that never reached the database", async () => {
    const base = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(connectionRefused())
      .mockResolvedValueOnce(new Response("ok"));
    const response = await createDatabaseFetch(base)(post());
    expect(await response.text()).toBe("ok");
    expect(base).toHaveBeenCalledTimes(2);
  });

  it("retries when the database says to slow down", async () => {
    const base = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("busy", { status: 429 }))
      .mockResolvedValueOnce(new Response("ok"));
    expect((await createDatabaseFetch(base)(post())).status).toBe(200);
  });

  it("does not repeat a request that may already have been processed", async () => {
    const base = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("other side closed"));
    await expect(createDatabaseFetch(base)(post())).rejects.toThrow();
    expect(base).toHaveBeenCalledTimes(1);
  });

  it("gives up after two retries", async () => {
    const base = vi.fn<typeof fetch>().mockRejectedValue(connectionRefused());
    await expect(createDatabaseFetch(base)(post())).rejects.toThrow("fetch failed");
    expect(base).toHaveBeenCalledTimes(3);
  });

  it("sets a timeout on every request", async () => {
    const base = vi.fn<typeof fetch>().mockResolvedValue(new Response("ok"));
    await createDatabaseFetch(base)(post());
    expect(base.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("withRetry", () => {
  it("retries temporary failures of a read", async () => {
    const read = vi
      .fn()
      .mockRejectedValueOnce(new Error("SERVER_ERROR: 503 Service Unavailable"))
      .mockResolvedValueOnce([1]);
    await expect(withRetry(read)).resolves.toEqual([1]);
  });

  it("does not retry mistakes such as constraint errors", async () => {
    const error = Object.assign(new Error("UNIQUE constraint failed"), {
      code: "SQLITE_CONSTRAINT",
    });
    const read = vi.fn().mockRejectedValue(error);
    await expect(withRetry(read)).rejects.toBe(error);
    expect(read).toHaveBeenCalledTimes(1);
  });
});

describe("helpers", () => {
  it("classifies errors", () => {
    expect(wasNotSent(connectionRefused())).toBe(true);
    expect(
      isTransient(new DOMException("The operation was aborted due to timeout", "TimeoutError")),
    ).toBe(true);
    expect(isTransient(new Error("no such table: foo"))).toBe(false);
  });

  it("uses HTTPS for Turso", () => {
    expect(toHttpUrl("libsql://app-user.turso.io")).toBe("https://app-user.turso.io");
    expect(toHttpUrl("file:./data/ledgerly.db")).toBe("file:./data/ledgerly.db");
  });
});
