# zzz-mys-gacha

用AI搓了一个绝区零 · 米游社调频记录 渲染插件（Yunzai / TRSS-Yunzai）

拉取米游社「调频统计」全量数据，渲染成一张深色卡片图片，包含六个频段的完整历史 S 级记录。

## 功能

- 全量数据：总调频 / S 级 / 平均出S，数据版本
- 头部：头像、昵称、等级、UID、通行证
- 资源（当前持有，非累计消耗）：菲林、加密母带、原装母带、邦布券
- 六个频段：独家频段、独家重映、音擎频段、音擎回响、常驻频段、邦布频段
  - 每个频段显示：共 N 抽、距上次 S、保底、还差多少抽（进度条）
  - 当前 UP（带「新 / 复刻」标签）
  - S 级记录网格（抽数角标、名称、类型、版本）

> 统计口径：「共 N 抽」「平均出S」「平均出UP」只统计**已经出金的抽数**，不含「距上次 S」这段尚未出金的保底进度，因此平均出S/出UP 不会被当前保底拖高。

## 指令

| 指令 | 说明 |
|------|------|
| `%米游社调频记录` | 主指令 |
| `#zzz调频统计` | 兼容 `zzz` 前缀 |
| `%米游社调频记录 123456789` | 指定 UID |

> 与 ZZZ-Plugin 自带的 `%zzz抽卡统计` 不冲突，两者可并存。

## 截图（仅供参考）

![示例效果图（示例数据，非真实账号）](docs/preview.jpg)

## 依赖

- **Yunzai / TRSS-Yunzai**（`e.runtime.render` 用 puppeteer 渲染卡片）
- **Node.js 22.5+**（`lib/ck.js` 使用 `node:sqlite` 的 `DatabaseSync`，需要 Node 22.5+）
- **puppeteer**（渲染引擎，通常已随 Yunzai 安装；缺则单独安装，见下）
- **米游社账号绑定**：本插件读取机器人数据库 `data/db/data.db` 的 `Users` / `MysUsers` 表（米游社账号绑定层，由原神插件 `genshin` 的模型维护）。绑定 Cookie 用米游社账号绑定层的指令（都不是本插件的）：① 原神插件 `genshin` 的 **`#绑定Cookie`** 或**私聊发送米游社 Cookie**；② 逍遥插件 `xiaoyao-cvs-plugin` 的 **`#扫码登录`**（扫码后写入同一份绑定层）。

### 环境安装（缺什么装什么）

先检查环境：

```bash
node -v                                          # 需 ≥ v22.5
node -e "console.log(require.resolve('puppeteer'))"   # 有输出即已安装 puppeteer
```

缺 Node.js 22.5+（以 Debian/Ubuntu 为例）：

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
```

缺 puppeteer（在 yunzai 根目录执行）：

```bash
pnpm i puppeteer
```

## 安装

在 yunzai 根目录执行：

```bash
git clone https://github.com/muzailee/zzz-mys-gacha.git ./plugins/zzz-mys-gacha
```

重启机器人后生效：

```bash
docker restart yunzai
```

## 数据来源

米游社调频统计接口：

```
https://act-api-takumi.mihoyo.com/event/nap_gacha_record
  ├─ /api/zzz/index             全量统计
  ├─ /api/zzz/cur_pool_stat     当前卡池
  └─ /api/zzz/hist_pool_stat    历史卡池（按版本分批）
```

## 目录结构

```
zzz-mys-gacha/
├── index.js                 # 指令入口
├── lib/
│   ├── api.js               # 米游社接口封装
│   ├── ck.js                # 读取绑定的 Cookie
│   └── view.js              # 数据整理为视图模型
├── resources/gacha/index.html  # art-template 渲染模板
└── package.json
```

## 免责声明

本插件仅调用米游社公开的活动接口，数据版权归米哈游所有。请勿用于商业用途。Cookie 仅保存在**机器人运行所在机器的数据库**（`data/db/data.db`）中，不会上传到任何外部服务器。
