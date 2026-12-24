import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

/** 插件目录 /app/plugins/zzz-mys-gacha → 根目录 /app */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../");
const DB_FILE = path.join(ROOT, "data/db/data.db");

function parseList(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.map(String);
  const s = String(v).trim();
  if (!s) return [];
  try {
    const j = JSON.parse(s);
    if (Array.isArray(j)) return j.map(String);
  } catch (e) {}
  return s.split(",").map((x) => x.trim()).filter(Boolean);
}

/**
 * 读取该 QQ 绑定的米游社账号（按绑定顺序）
 * @returns {{ltuid:string, ck:string, zzz:string[]}[]}
 */
export function listBindings(qq) {
  const file = DB_FILE;
  if (!fs.existsSync(file)) return [];
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const user = db.prepare("SELECT ltuids FROM Users WHERE id = ?").get(String(qq));
    const ltuids = parseList(user?.ltuids);
    const out = [];
    for (const ltuid of ltuids) {
      const row = db.prepare("SELECT ltuid, ck, uids FROM MysUsers WHERE ltuid = ?").get(ltuid);
      if (!row?.ck) continue;
      let zzz = [];
      try {
        zzz = parseList(JSON.parse(row.uids || "{}").zzz);
      } catch (e) {
        zzz = [];
      }
      out.push({ ltuid: String(row.ltuid), ck: row.ck, zzz });
    }
    return out;
  } finally {
    db.close();
  }
}
