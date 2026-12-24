import plugin from "../../lib/plugins/plugin.js";
import { listBindings } from "./lib/ck.js";
import { checkAccount, fetchAll, fetchRoles } from "./lib/api.js";
import { buildView } from "./lib/view.js";

const PLUGIN = "zzz-mys-gacha";
logger.info("[米游社调频记录] 插件已加载");

export class ZZZMysGacha extends plugin {
  constructor() {
    super({
      name: "米游社调频记录",
      dsc: "绝区零米游社调频统计",
      event: "message",
      priority: 100,
      rule: [
        {
          reg: "^((%|#|/)?(zzz|ZZZ|绝区零)?)?(米游社)?调频(记录|统计)(\\s+\\d{6,12})?$",
          fnc: "gacha",
        },
      ],
    });
  }

  /** 从消息里取指定 uid */
  pickUid(msg) {
    const m = String(msg || "").match(/(\d{6,12})\s*$/);
    return m ? m[1] : null;
  }

  async gacha() {
    const qq = this.e.user_id;
    const wantUid = this.pickUid(this.e.msg);

    const bindings = listBindings(qq);
    if (!bindings.length) {
      return this.reply(
        `未找到你绑定的米游社账号。\n请先在 ZZZ-Plugin 里绑定 Cookie（私聊发送 Cookie 或 %扫码登录），再发「%米游社调频记录」。`
      );
    }

    await this.reply("正在拉取米游社调频记录，六频段全量数据需要一点时间...", false, {
      recallMsg: 120,
    });

    let lastErr = "";
    let ckUsed = null;
    let data = null;
    let used = null;

    outer: for (const b of bindings) {
      const uids = wantUid ? [wantUid] : b.zzz;
      for (const uid of uids) {
        try {
          await checkAccount(b.ck, uid);
          data = await fetchAll(b.ck, uid);
          used = { uid, ltuid: b.ltuid };
          ckUsed = b;
          break outer;
        } catch (e) {
          lastErr = e?.message || String(e);
        }
      }
    }

    if (!data) {
      return this.reply(
        `拉取米游社调频记录失败：${lastErr}\n可能是 Cookie 已失效，请发送 #刷新ck 后重试。`
      );
    }

    let role = null;
    try {
      const roles = await fetchRoles(ckUsed.ck);
      role = roles.find((r) => String(r.game_uid) === String(used.uid)) || null;
    } catch (e) {}
    const view = buildView({ ...data, uid: used.uid, ltuid: used.ltuid, nickname: role?.nickname, level: role?.level });

    try {
      const img = await this.e.runtime.render(PLUGIN, "gacha/index.html", view, {
        retType: "base64",
      });
      if (img) return this.reply(img);
    } catch (e) {
      logger.error(`[米游社调频记录] 渲染失败：${e?.message || e}`);
    }

    // 渲染失败时的文本兜底
    const lines = [`【绝区零 · 米游社调频记录】UID ${view.uid}`];
    lines.push(`总调频：${view.totalGacha} 次 ｜ S 级：${view.totalS} 个 ｜ 平均出S：${view.avgS}`);
    for (const s of view.sections) {
      if (!s.hasData) continue;
      lines.push(`${s.name}：${s.total} 抽 ｜ S ${s.sCount} ｜ UP ${s.upCount} ｜ 平均UP ${s.avgUp}`);
    }
    lines.push("数据来源：米游社调频统计，含全部历史");
    return this.reply(lines.join("\n"));
  }
}
