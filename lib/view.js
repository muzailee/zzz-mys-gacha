const TYPE_NAMES = {
  GACHA_TYPE_CHARACTER_UP: "独家频段",
  GACHA_TYPE_CHARACTER_RETURN: "独家重映",
  GACHA_TYPE_WEAPON_UP: "音擎频段",
  GACHA_TYPE_WEAPON_RETURN: "音擎回响",
  GACHA_TYPE_PERMANENT: "常驻频段",
  GACHA_TYPE_BANGBOO: "邦布频段",
};

/** 保底抽数：音擎/回响/邦布 80，其余 90 */
const GUARANTEE = {
  GACHA_TYPE_CHARACTER_UP: 90,
  GACHA_TYPE_CHARACTER_RETURN: 90,
  GACHA_TYPE_WEAPON_UP: 80,
  GACHA_TYPE_WEAPON_RETURN: 80,
  GACHA_TYPE_PERMANENT: 90,
  GACHA_TYPE_BANGBOO: 80,
};

/** 无 UP 概念的频段：常驻池没有 UP；邦布频段出 S 全是 UP，指标冗余。这两段隐藏 UP 统计 */
const NO_UP_TYPES = new Set(["GACHA_TYPE_PERMANENT", "GACHA_TYPE_BANGBOO"]);

/** 表头汇总不计入的频段（邦布券独立，接口 total_gacha_count 也不含邦布） */
const HEADER_EXCLUDE = new Set(["GACHA_TYPE_BANGBOO"]);

const ITEM_TYPE_NAMES = {
  ItemType_Avatar: "代理人",
  ItemType_Weapon: "音擎",
  ItemType_Bangboo: "邦布",
};

const UP_TAG_NAMES = {
  UP_TAG_NEW: "新",
  UP_TAG_RE: "复刻",
};

const TICKET_NAMES = [
  ["GACHA_TICKET_TYPE_POLYCHROME", "菲林", ""],
  ["GACHA_TICKET_TYPE_ENCRYPTED_MASTER_TAPE", "加密母带", " 抽"],
  ["GACHA_TICKET_TYPE_MASTER_TAPE", "原装母带", " 抽"],
  ["GACHA_TICKET_TYPE_BOOPON", "邦布券", " 抽"],
];

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function collectRecords(cur, hist) {
  const map = new Map();
  const push = (item, version) => {
    if (!item?.item_id) return;
    const key = `${item.item_id}_${item.record_time || ""}_${item.name || ""}_${item.count || ""}`;
    if (map.has(key)) return;
    const typeName = ITEM_TYPE_NAMES[item.item_type] || "";
    map.set(key, {
      id: key,
      name: item.name || "",
      icon: item.icon || "",
      isUp: !!item.is_up,
      upTag: UP_TAG_NAMES[item.up_tag] || "",
      typeName,
      count: toNum(item.count),
      recordTime: toNum(item.record_time),
      version: version || "",
    });
  };
  for (const pool of cur?.list || []) for (const item of pool.cur_records || []) push(item, pool.version);
  for (const pool of hist?.list || []) for (const item of pool.cur_records || []) push(item, pool.version);
  return [...map.values()].sort((a, b) => b.recordTime - a.recordTime);
}

function currentUp(cur) {
  const pool = (cur?.list || [])[0];
  if (!pool) return null;
  const items = (pool.cur_item_list || []).filter((i) => i.is_up);
  if (!items.length) return null;
  return {
    version: pool.version || "",
    items: items.map((i) => ({
      name: i.name || "",
      icon: i.icon || "",
      upTag: UP_TAG_NAMES[i.up_tag] || "",
    })),
  };
}

function tickets(index) {
  const map = new Map((index.cur_tickets || []).map((t) => [t.ticket_type, toNum(t.ticket_cnt)]));
  return TICKET_NAMES.map(([key, name, unit]) => ({
    name,
    unit,
    count: map.get(key) || 0,
  }));
}

export function buildView({ index, types, uid, ltuid, nickname, level }) {
  const sections = types.map(({ stat, cur, hist }) => {
    const rawTotal = toNum(stat.total_count); // 接口口径：含当前保底进度
    const sCount = toNum(stat.s_count);
    const upCount = toNum(stat.up_count);
    const lastS = toNum(stat.next_s_cur_times); // 距上次 S 已抽
    // 统计口径：只算已出金的抽数，不含「距上次 S」这段尚未出金的进度
    const total = Math.max(0, rawTotal - lastS);
    const guarantee = GUARANTEE[stat.gacha_type] || 90;
    const remain = Math.max(0, guarantee - lastS);
    return {
      key: stat.gacha_type,
      name: TYPE_NAMES[stat.gacha_type] || stat.gacha_type,
      total,
      rawTotal,
      sCount,
      upCount,
      avgS: sCount > 0 ? (total / sCount).toFixed(1) : "-",
      avgUp: upCount > 0 ? (total / upCount).toFixed(1) : "-",
      showUp: !NO_UP_TYPES.has(stat.gacha_type),
      lastS,
      remain,
      guarantee,
      progress: Math.min(100, (lastS / guarantee) * 100).toFixed(1),
      hasData: rawTotal > 0,
      currentUp: currentUp(cur),
      records: collectRecords(cur, hist),
    };
  });

  // 表头与分段同口径：只用已出金抽数（不含邦布）
  const headSecs = sections.filter((s) => !HEADER_EXCLUDE.has(s.key));
  const totalS = headSecs.reduce((a, s) => a + s.sCount, 0);
  const totalGacha = headSecs.reduce((a, s) => a + s.total, 0);
  return {
    uid,
    nickname: nickname || "",
    level: level || 0,
    ltuid: ltuid || "",
    curVer: index.cur_ver || "",
    headIcon: index.cur_head_icon_url || "",
    totalGacha,
    totalS,
    avgS: totalS > 0 ? (totalGacha / totalS).toFixed(1) : "-",
    tickets: tickets(index),
    sections,
  };
}
