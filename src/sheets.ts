import { getAccessToken } from "./google";
import type { Env } from "./types";

const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const BASE = "https://sheets.googleapis.com/v4/spreadsheets";

async function call(env: Env, path: string, init?: RequestInit): Promise<any> {
  const token = await getAccessToken(env, SCOPE);
  const res = await fetch(`${BASE}/${env.SPREADSHEET_ID}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`Sheets API ${res.status}: ${await res.text()}`);
  return res.json();
}

/** 範囲(例 "shopping!A2:H")の値を二次元配列で取得。空セルは "" になる */
export async function getValues(env: Env, range: string): Promise<string[][]> {
  const data = await call(env, `/values/${encodeURIComponent(range)}`);
  return (data.values ?? []) as string[][];
}

/** 末尾に1行追加 */
export async function appendRow(env: Env, sheet: string, row: string[]): Promise<void> {
  await call(
    env,
    `/values/${encodeURIComponent(`${sheet}!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: "POST", body: JSON.stringify({ values: [row] }) },
  );
}

/** 範囲を上書き */
export async function updateRange(env: Env, range: string, values: string[][]): Promise<void> {
  await call(env, `/values/${encodeURIComponent(range)}?valueInputOption=RAW`, {
    method: "PUT",
    body: JSON.stringify({ values }),
  });
}
