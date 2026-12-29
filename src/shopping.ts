import { appendRow, getValues, updateRange } from "./sheets";
import type { Env } from "./types";

// shoppingシートの列: A id / B item / C status / D added_by / E added_at / F done_by / G done_at / H source_id
const SHEET = "shopping";

export interface ShoppingItem {
  id: string;
  item: string;
  status: "open" | "done";
  addedBy: string;
  addedAt: string;
  doneBy: string;
  doneAt: string;
  sourceId: string;
  rowNumber: number; // シート上の行番号（1始まり、ヘッダーが1行目）
}

/** 日本時間のISO文字列（例 2026-12-29T21:05:00+09:00）。ISOなので文字列比較で時系列順になる */
export function nowJst(date = new Date()): string {
  const jst = new Date(date.getTime() + 9 * 3600 * 1000);
  return jst.toISOString().replace("Z", "").replace(/\.\d+$/, "") + "+09:00";
}

export async function fetchItems(env: Env): Promise<ShoppingItem[]> {
  const rows = await getValues(env, `${SHEET}!A2:H`);
  return rows
    .map((r, i) => ({
      id: r[0] ?? "",
      item: r[1] ?? "",
      status: (r[2] === "done" ? "done" : "open") as "open" | "done",
      addedBy: r[3] ?? "",
      addedAt: r[4] ?? "",
      doneBy: r[5] ?? "",
      doneAt: r[6] ?? "",
      sourceId: r[7] ?? "",
      rowNumber: i + 2,
    }))
    .filter((x) => x.id !== "");
}

/** 未購入だけを、追加順（古い順）に並べる。表示番号 = この配列の位置+1 */
export function openItems(all: ShoppingItem[]): ShoppingItem[] {
  return all.filter((x) => x.status === "open").sort((a, b) => a.addedAt.localeCompare(b.addedAt));
}

export async function addItem(env: Env, item: string, userId: string, sourceId: string): Promise<void> {
  const id = crypto.randomUUID().slice(0, 8);
  await appendRow(env, SHEET, [id, item, "open", userId, nowJst(), "", "", sourceId]);
}

export type CompleteResult = { ok: true; item: string } | { ok: false; openCount: number };

export async function completeByNumber(env: Env, number: number, userId: string): Promise<CompleteResult> {
  const open = openItems(await fetchItems(env));
  const target = open[number - 1];
  if (!target) return { ok: false, openCount: open.length };
  // C列(status)〜G列(done_at) をまとめて更新。D,E は元の値を保つ
  await updateRange(env, `${SHEET}!C${target.rowNumber}:G${target.rowNumber}`, [
    ["done", target.addedBy, target.addedAt, userId, nowJst()],
  ]);
  return { ok: true, item: target.item };
}

export function formatList(open: ShoppingItem[], docUrl?: string): string {
  const body = open.length ? open.map((x, i) => `${i + 1}. ${x.item}`).join("\n") : "未購入の品はありません";
  return `【買い物リスト】\n${body}` + (docUrl ? `\n\n${docUrl}` : "");
}
