const enc = new TextEncoder();

function base64ToBytes(b64: string): Uint8Array | null {
  try {
    const bin = atob(b64);
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/**
 * LINEの署名検証。
 * 「リクエスト本文(生のまま)」をチャネルシークレットでHMAC-SHA256し、
 * X-Line-Signature(base64)と一致するか確認する。
 * crypto.subtle.verify は定数時間比較なので、タイミング攻撃にも強い。
 */
export async function verifySignature(
  rawBody: string,
  signature: string | null,
  channelSecret: string,
): Promise<boolean> {
  if (!signature || !channelSecret) return false;
  const sigBytes = base64ToBytes(signature);
  if (!sigBytes) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(channelSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify("HMAC", key, sigBytes, enc.encode(rawBody));
}

export async function replyText(replyToken: string, text: string, accessToken: string): Promise<void> {
  const res = await fetch("https://api.line.me/v2/bot/message/reply", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ replyToken, messages: [{ type: "text", text: text.slice(0, 5000) }] }),
  });
  if (!res.ok) {
    console.error("LINE reply failed", res.status, await res.text());
  }
}
