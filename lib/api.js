const BASE = "https://act-api-takumi.mihoyo.com/event/nap_gacha_record";
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/111.0.5563.116 Mobile Safari/537.36 miHoYoBBS/2.118.1",
  Referer: "https://act.mihoyo.com/",
  Origin: "https://act.mihoyo.com/",
};

const REGION = "prod_gf_cn";
const GAME_BIZ = "nap_cn";

async function request(apiPath, { cookie, uid, params = {} }) {
  const qs = new URLSearchParams({ game_biz: GAME_BIZ, uid: String(uid), region: REGION, ...params });
  const res = await fetch(`${BASE}${apiPath}?${qs.toString()}`, {
    headers: { ...HEADERS, cookie },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (Number(json.retcode) !== 0) {
    throw new Error(`${json.retcode} ${json.message || ""}`.trim());
  }
  return json.data;
}

/** 校验 cookie + uid 是否可用 */
export async function checkAccount(cookie, uid) {
  const data = await request("/api/zzz/index", { cookie, uid });
  return data;
}

/** 拉取全量统计 */
export async function fetchAll(cookie, uid) {
  const index = await request("/api/zzz/index", { cookie, uid });
  const types = [];
  for (const stat of index.type_stats || []) {
    const type = stat.gacha_type;
    let cur = null;
    let hist = null;
    try {
      cur = await request("/api/zzz/cur_pool_stat", { cookie, uid, params: { gacha_type: type } });
    } catch (e) {}
    const allVers = stat.has_data_vers || [];
    if (allVers.length) {
      const list = [];
      for (let i = 0; i < allVers.length; i += 8) {
        const chunk = allVers.slice(i, i + 8);
        try {
          const part = await request("/api/zzz/hist_pool_stat", { cookie, uid, params: { gacha_type: type, vers: chunk.join(",") } });
          if (Array.isArray(part?.list)) list.push(...part.list);
        } catch (e) {}
      }
      hist = { list };
    }
    types.push({ stat, cur, hist });
  }
  return { index, types };
}

/* ---------- 角色信息（昵称/等级） ---------- */
import { createHash } from "node:crypto";
const DS_SALT = "xV8v4Qu54lUKrEYFZkJhB8cuOh9Asafs";

function sign(q) {
  const md5 = (s) => createHash("md5").update(s).digest("hex");
  const t = Math.round(Date.now() / 1000);
  const r = Math.floor(Math.random() * 900000 + 100000);
  return `${t},${r},${md5(`salt=${DS_SALT}&t=${t}&r=${r}&b=&q=${q}`)}`;
}

export async function fetchRoles(cookie) {
  const q = "game_biz=nap_cn";
  const res = await fetch(`https://api-takumi.mihoyo.com/binding/api/getUserGameRolesByCookie?${q}`, {
    headers: {
      ...HEADERS,
      "x-rpc-app_version": "2.118.1",
      "x-rpc-client_type": "2",
      "x-rpc-sys_version": "13",
      DS: sign(q),
      cookie,
    },
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json();
  if (Number(json.retcode) !== 0) throw new Error(`${json.retcode} ${json.message || ""}`.trim());
  return json.data?.list || [];
}
