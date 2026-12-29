export type Command =
  | { kind: "list" }
  | { kind: "done"; number: number }
  | { kind: "add"; item: string }
  | { kind: "usage"; reason: string };

export const USAGE = [
  "使い方",
  "・品名を送る → 買い物リストに追加（例: 牛乳）",
  "・リスト → 未購入の一覧",
  "・完了 2 → 2番を購入済みに",
].join("\n");

const MAX_ITEM_LENGTH = 100;

/** 全角英数→半角、前後空白除去など、書き方の揺れをならす */
function normalize(text: string): string {
  return text.normalize("NFKC").trim();
}

export function parseCommand(raw: string): Command {
  const text = normalize(raw);
  if (!text) return { kind: "usage", reason: "empty" };

  if (/^(リスト|買い物リスト|list)$/i.test(text)) return { kind: "list" };

  // 「完了 2」「完了2」「済 2」「done 2」
  const done = text.match(/^(完了|済|done)\s*(.*)$/i);
  if (done) {
    const m = done[2].match(/^(\d+)(?:番)?$/);
    if (!m) return { kind: "usage", reason: "done-without-number" };
    return { kind: "done", number: Number(m[1]) };
  }

  if (text.length > MAX_ITEM_LENGTH) return { kind: "usage", reason: "too-long" };
  return { kind: "add", item: text };
}
