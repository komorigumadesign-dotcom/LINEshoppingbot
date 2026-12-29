import { parseCommand, USAGE } from "./commands";
import { replyText, verifySignature } from "./line";
import { addItem, completeByNumber, fetchItems, formatList, openItems } from "./shopping";
import type { Env, LineEvent } from "./types";

async function handleText(env: Env, text: string, userId: string, sourceId: string): Promise<string> {
  const cmd = parseCommand(text);
  switch (cmd.kind) {
    case "add":
      await addItem(env, cmd.item, userId, sourceId);
      return `追加しました: ${cmd.item}`;
    case "list": {
      const open = openItems(await fetchItems(env));
      // DOC_URL は、ステップ2でドキュメントを作った後に使う
      return formatList(open, env.DOC_ID ? `https://docs.google.com/document/d/${env.DOC_ID}/edit` : undefined);
    }
    case "done": {
      const r = await completeByNumber(env, cmd.number, userId);
      return r.ok
        ? `完了にしました: ${r.item}`
        : `${cmd.number}番はありません（未購入は${r.openCount}件）。「リスト」で番号を確認してください。`;
    }
    case "usage":
      return USAGE;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/webhook") {
      return new Response("ok");
    }

    // 署名検証は「本文を読む前の生テキスト」で行う（JSONにしてからだと一致しない）
    const rawBody = await request.text();
    const valid = await verifySignature(rawBody, request.headers.get("X-Line-Signature"), env.LINE_CHANNEL_SECRET);
    if (!valid) return new Response("invalid signature", { status: 401 });

    const { events } = JSON.parse(rawBody) as { events: LineEvent[] };
    for (const ev of events) {
      if (ev.type !== "message" || ev.message?.type !== "text" || !ev.replyToken) continue;
      const src = ev.source;
      const userId = src?.userId ?? "unknown";
      const sourceId = src?.groupId ?? src?.roomId ?? src?.userId ?? "unknown";
      let reply: string;
      try {
        reply = await handleText(env, ev.message.text ?? "", userId, sourceId);
      } catch (e) {
        console.error("handleText failed", e);
        reply = "エラーが発生しました。少し待ってからもう一度お試しください。";
      }
      await replyText(ev.replyToken, reply, env.LINE_CHANNEL_ACCESS_TOKEN);
    }
    return new Response("ok");
  },
};
