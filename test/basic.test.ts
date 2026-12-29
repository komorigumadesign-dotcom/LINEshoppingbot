import { describe, expect, it } from "vitest";
import { parseCommand } from "../src/commands";
import { verifySignature } from "../src/line";
import { nowJst } from "../src/shopping";

describe("parseCommand", () => {
  it("普通のテキストは追加", () => expect(parseCommand("牛乳")).toEqual({ kind: "add", item: "牛乳" }));
  it("リスト", () => expect(parseCommand("リスト")).toEqual({ kind: "list" }));
  it("完了 2 / 全角 / 詰め書き", () => {
    expect(parseCommand("完了 2")).toEqual({ kind: "done", number: 2 });
    expect(parseCommand("完了２")).toEqual({ kind: "done", number: 2 });
    expect(parseCommand("完了2番")).toEqual({ kind: "done", number: 2 });
  });
  it("番号なしの完了は使い方案内", () => expect(parseCommand("完了").kind).toBe("usage"));
  it("空文字は使い方案内", () => expect(parseCommand("  ").kind).toBe("usage"));
});

describe("verifySignature", () => {
  const secret = "test-secret";
  const body = '{"events":[]}';
  async function sign(b: string) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(b)));
    return btoa(String.fromCharCode(...sig));
  }
  it("正しい署名はOK", async () => expect(await verifySignature(body, await sign(body), secret)).toBe(true));
  it("本文が改ざんされたらNG", async () => expect(await verifySignature(body + " ", await sign(body), secret)).toBe(false));
  it("署名なし/不正形式はNG", async () => {
    expect(await verifySignature(body, null, secret)).toBe(false);
    expect(await verifySignature(body, "%%%", secret)).toBe(false);
  });
});

describe("nowJst", () => {
  it("JSTのISO形式", () => expect(nowJst(new Date("2026-12-29T12:00:00Z"))).toBe("2026-12-29T21:00:00+09:00"));
});
