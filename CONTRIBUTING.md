# 贡献指南 · Contributing

欢迎为 Stars 做贡献！最简单、也最欢迎的贡献方式是**加入你自己的天体**：一颗恒星、一颗行星、一颗脉冲星或一个黑洞。你不需要改任何 TypeScript 代码，只要在 `bodies/` 目录里放一个 JSON 文件，它就会按距离自动插进“真实天体漫游”的螺旋航线里。

> English summary: add one JSON file per object to `bodies/`, following `schema/body.schema.json`. Run `npm run validate`, check it in `npm run dev` at `#tour/<id>`, and open a pull request. Field reference below.

![漫游航线：从太阳盘旋向外的螺旋](docs/route-spiral.jpg)

## 目录

1. [五分钟加入一个天体](#五分钟加入一个天体)
2. [文件格式（schema）](#文件格式schema)
3. [各类天体的渲染参数 `params`](#各类天体的渲染参数-params)
4. [完整示例](#完整示例)
5. [天体在航线上的位置](#天体在航线上的位置)
6. [校验与常见错误](#校验与常见错误)
7. [数据与内容要求](#数据与内容要求)
8. [提交 Pull Request](#提交-pull-request)
9. [其他类型的贡献](#其他类型的贡献)

## 五分钟加入一个天体

```bash
git clone https://github.com/VeraPyuyi/Stars.git
cd Stars
npm install                     # 需要 Node.js 22.18+
cp bodies/polaris.json bodies/my-star.json   # 从最接近的示例开始改
npm run validate                # 检查文件是否符合 schema
npm run dev                     # 打开 http://localhost:5173/#tour/my-star
```

1. 文件名就是天体的 `id`：`bodies/my-star.json` 里必须写 `"id": "my-star"`。
2. 在文件开头保留 `"$schema": "../schema/body.schema.json"`。VS Code 等编辑器会据此给出**自动补全、字段说明和红线报错**。
3. `npm run validate` 全部通过后，在浏览器里打开 `#tour/<id>` 看看效果，调整参数直到满意。
4. 提交 PR（见[下文](#提交-pull-request)）。

## 文件格式（schema）

唯一的权威定义是 [`schema/body.schema.json`](schema/body.schema.json)（JSON Schema draft-07）。应用加载 `bodies/*.json` 时、`npm run validate` 和 `npm run build` 都用它做校验，不符合的文件会被跳过并在控制台报错，构建会失败。下表是它的说明。

### 通用字段

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `$schema` | string | 建议 | 固定写 `"../schema/body.schema.json"`，用于编辑器提示 |
| `id` | string | ✓ | 唯一标识，小写字母、数字、连字符，最长 40 字符，**必须与文件名相同**，且不能和已有天体重复。也用于链接 `#tour/<id>` |
| `name` | string | ✓ | 完整名称，显示在信息卡标题，建议“中文名 English name”，最长 60 字符 |
| `short` | string |  | 航线条上的短名，最长 16 字符；不填则用 `name` |
| `kind` | `"star"` \| `"planet"` \| `"pulsar"` \| `"blackhole"` | ✓ | 天体类型，决定用哪个渲染器、哪些字段可用 |
| `distanceLy` | number | 二选一 | 太阳系外天体：离地球的距离（光年），0.1 – 2×10¹⁰ |
| `orbit` | `{ "au": number, "years": number }` | 二选一 | 太阳系内天体（只限 `planet`）：半长轴 0.1–100 AU、公转周期 0.01–1000 年 |
| `facts` | `[string, string][]` | ✓ | 信息卡数据行 `[标签, 数值]`，1–10 行，每格最长 80 字符 |
| `note` | string |  | 信息卡里的介绍段落，最长 600 字符 |
| `inclination` | number |  | 自转轴（黑洞为吸积盘法线）与视线的夹角，0–180°；决定镜头从多高的角度看它（限制在 ±60°） |
| `rotationHours` | number |  | 真实自转周期（小时），负数为逆向自转；只用于 `star` 和 `planet`，会覆盖 `params.spin` |
| `params` | object |  | 渲染参数，可填的键取决于 `kind`，见[下一节](#各类天体的渲染参数-params)；不填的用默认值 |
| `author` | string |  | 贡献者署名（如 GitHub 用户名） |
| `sources` | string[] |  | 数据来源：论文、SIMBAD、NASA Exoplanet Archive 等。**强烈建议填写**，审阅时会核对 |

`distanceLy` 和 `orbit` **必须且只能填一个**。所有文本字段都是纯文本，不能包含 `<` 或 `>`。不在表里的字段会被当作错误（防止拼写错误悄悄失效）。

### 按类型的额外字段

| `kind` | 必填 | 可选 | 不可用 |
| --- | --- | --- | --- |
| `star` | `radius`：真实半径，单位 R☉（0.01–3000） | `companions`、`rotationHours` | `orbit`、`scale` |
| `planet` | `scale`：画出来的半径，太阳为 1（0.03–1.5） | `orbit`（太阳系内）、`rotationHours` | `radius`、`companions` |
| `pulsar` | — | — | `orbit`、`radius`、`scale`、`rotationHours`、`companions` |
| `blackhole` | — | — | `orbit`、`radius`、`scale`、`rotationHours`、`companions` |

- **恒星大小按真实比例**：太阳画成半径 1，比邻星 0.154，天狼星 1.71。超过 12 R☉ 的超巨星画成 12，并从自身半径 2.2 倍处飞掠，画面上的视角仍与真实比例一致。
- **行星不按比例**：参考值为水星 0.16、地球 0.26、火星 0.19、木星 0.9、土星 0.78。太阳系外的独立行星（流浪行星、单独展示的系外行星）用 `distanceLy`，由下一站照亮。

### 恒星的行星 `companions`

恒星可以带最多 8 颗绕它公转的行星（简化绘制，轨道倾斜 25°，大小与轨道不按真实比例）：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | string | ✓ | 行星名，最长 40 字符 |
| `orbitRadius` | number | ✓ | 画出来的轨道半径（太阳半径为 1），0.2–30，且必须大于恒星画出来的半径的 1.3 倍 |
| `scale` | number | ✓ | 画出来的行星半径（太阳为 1），0.01–0.5 |
| `periodDays` | number | ✓ | 真实公转周期（天）。同一颗恒星的行星保持真实周期比，最长的一圈约 26 秒 |
| `params` | object |  | 行星外观，同 `planet` 的 `params`；默认 `{"type": "rocky"}` |

## 各类天体的渲染参数 `params`

这些参数与“自定义模拟”面板里的滑块一一对应。你可以先在自定义模式里调出满意的样子，再把数值抄进文件。

### `star`

| 键 | 类型 | 范围 | 含义 |
| --- | --- | --- | --- |
| `temp` | number | 2500–40000 | 有效温度（K），决定黑体颜色 |
| `spots` | number | 0–1 | 星斑活动（太阳 0.5，耀星 1，热星 0） |
| `gran` | number | 0–1.5 | 米粒组织对比度（冷星大、热星 0.3 左右） |
| `cell` | number | 3–40 | 对流元胞密度（红超巨星 4，太阳 28） |
| `oblate` | number | 1–1.35 | 扁率 R赤/R极（快速自转星，如牛郎星 1.25） |
| `spin` | number | 0–0.5 | 演示自转速度（填了 `rotationHours` 时被覆盖） |
| `prom` | boolean | | 日珥，只适合有磁活动的冷星（默认开，热星请设 `false`） |
| `wind` | boolean | | 星风粒子 |

### `planet`（也用于 `companions[].params`）

| 键 | 类型 | 范围 | 含义 |
| --- | --- | --- | --- |
| `type` | string | 见右 | 外观：`rocky` 类地（海洋云层）、`gas` 气态巨行星（带环）、`mercury`（环形山）、`venus`（浓云）、`mars`（红色荒漠）、`jupiter`、`saturn`（带环）、`uranus`（侧躺）、`neptune` |
| `sea` | number | −0.4–0.4 | 海平面（`rocky`） |
| `cloud` | number | 0–1 | 云量（`rocky`） |
| `seed` | integer | 0–100 | 地形 / 纹理随机种子 |
| `spin` | number | 0–2 | 演示自转速度（填了 `rotationHours` 时被覆盖） |

### `pulsar`

| 键 | 类型 | 范围 | 含义 |
| --- | --- | --- | --- |
| `periodMs` | number | 1–3000 | 真实自转周期（毫秒），决定光速圆柱大小与毫秒脉冲星的光束螺旋 |
| `alpha` | number | 0–90 | 磁倾角 α（度） |
| `spin` | number | 0–6 | 动画转速（慢放） |
| `width` | number | 3–20 | 光束半张角（度） |
| `core` | number | 0–2 | 核心辐射强度 |
| `sparks` | integer | 0–24 | 火花数（“旋转木马”），0 为无 |
| `drift` | number | −1.5–1.5 | 火花漂移速度 |
| `lines` / `open` | boolean | | 闭合 / 开放磁力线（默认关） |
| `particles` / `trapped` | boolean | | 外流等离子体粒子 / 磁层被俘粒子（默认开） |
| `lc` | boolean | | 光速圆柱（漫游中默认关） |

### `blackhole`

| 键 | 类型 | 范围 | 含义 |
| --- | --- | --- | --- |
| `temp` | number | 3000–30000 | 吸积盘峰值温度（K） |
| `outer` | number | 6–30 | 吸积盘外半径（史瓦西半径的倍数） |
| `doppler` | number | 0–1 | 多普勒集束 + 引力红移的强度 |
| `bright` | number | 0.5–8 | 吸积盘亮度 |

黑洞记得填 `inclination`（观测到的视线倾角），镜头会按这个角度看吸积盘。

## 完整示例

`bodies/` 里有三个可以直接参考的例子：

- [`polaris.json`](bodies/polaris.json)：超巨星（`radius` 超过 12 的画法）
- [`trappist-1.json`](bodies/trappist-1.json)：带 7 颗行星的红矮星（`companions`）
- [`pluto.json`](bodies/pluto.json)：太阳系内天体（`orbit`）

下面是另外两类的最小写法：

```json
{
  "$schema": "../schema/body.schema.json",
  "id": "psr-j0437",
  "name": "PSR J0437−4715",
  "short": "J0437",
  "kind": "pulsar",
  "distanceLy": 510,
  "params": { "periodMs": 5.757, "alpha": 35, "spin": 5, "sparks": 0 },
  "facts": [["周期", "5.757 ms"], ["距离", "≈510 光年"], ["类型", "毫秒脉冲星，有白矮星伴星"]],
  "note": "离地球最近、最亮的毫秒脉冲星之一。",
  "sources": ["https://www.atnf.csiro.au/research/pulsar/psrcat/"]
}
```

```json
{
  "$schema": "../schema/body.schema.json",
  "id": "my-black-hole",
  "name": "我的黑洞",
  "kind": "blackhole",
  "distanceLy": 100000,
  "inclination": 60,
  "params": { "temp": 9000, "outer": 16, "doppler": 1, "bright": 2.5 },
  "facts": [["质量", "10 M☉（虚构）"]]
}
```

（这两个只是格式示例，请勿原样提交。）

## 天体在航线上的位置

你**不需要**给出坐标，航线会自动排布：

- 所有天体按距离从近到远排成一条航线，起点是太阳。太阳系内按轨道半长轴 `orbit.au`，太阳系外按 `distanceLy`。距离相同时，内置天体在前，社区天体按文件名排序。
- 航线是一条**从太阳盘旋向外的螺旋**（见上图）：太阳系内，行星在各自轨道上依次错开约 40°；出了太阳系，各站沿一条缓慢上升的螺旋继续排开，相邻两站的间距随真实距离差的对数增长。
- 镜头始终在螺旋内侧（朝太阳一侧）飞掠每个天体，所以行星总是亮面朝着镜头。
- 布局代码在 [`src/tour/route.ts`](src/tour/route.ts) 的 `layoutRoute()`，天体文件转换成漫游站点的代码在 [`src/tour/stops.ts`](src/tour/stops.ts) 的 `stopFromBody()`。

## 校验与常见错误

```bash
npm run validate
```

输出示例：

```
✗ bodies/my-star.json
  · radius: 缺少必填字段 radius
  · params.temprature: 未知字段（拼写错了，或不属于这一类天体）
  · (根): distanceLy 和 orbit 必须且只能填一个
```

| 报错 | 原因 |
| --- | --- |
| `id: 必须与文件名一致` | 文件名和 `id` 不一样 |
| `id: "xxx" 已被其他天体使用` | 内置天体或另一个文件已经用了这个 id（如 `sun`、`vega`、`crab`） |
| `未知字段` | 拼写错误，或这个参数不属于该 `kind`（例如给行星写了 `temp`） |
| `这个字段对该类天体不可用` | 例如给恒星写了 `orbit`、给脉冲星写了 `radius` |
| `不能包含 < 或 >` | 文本字段只能是纯文本，不能写 HTML |
| `orbitRadius 要大于恒星画出来的半径的 1.3 倍` | 伴星轨道画在了恒星里面 |

开发服务器里，无效的文件不会让页面崩溃，而是被跳过，并在浏览器控制台打印同样的错误。

## 数据与内容要求

- **真实天体请用可靠来源**：SIMBAD、NASA Exoplanet Archive、ATNF 脉冲星表、同行评议论文等，填在 `sources` 里。数值保留合理的有效数字；不确定的量在 `facts` 里注明（例如“≈430 光年（不确定约 10%）”）。
- **画法近似要说清楚**：程序生成的表面、为了好看而调整的参数，请在 `note` 里如实说明，和现有天体的写法保持一致。
- **虚构天体**也欢迎，但 `name` 或 `facts` 里要明确标注“虚构”，并且放在合理的距离上，不要冒充真实天体。
- 界面目前以中文为主，`name` 建议“中文名 English name”。
- 每个 PR 尽量只加一个或几个相关的天体，方便审阅。

## 提交 Pull Request

1. Fork 仓库，新建分支（例如 `add-body-polaris`）。
2. 添加 `bodies/<id>.json`。
3. 运行 `npm run validate` 和 `npm run build`，确保都通过。
4. 在 `npm run dev` 里打开 `#tour/<id>`，截一张图。
5. 提交 PR，在描述里写明：天体是什么、数据来源、截图。

合并到 `main` 后，GitHub Actions 会自动部署到 https://verapyuyi.github.io/Stars/ 。

## 其他类型的贡献

- **新的渲染能力**（新的天体类型、新的行星外观、白矮星等）：先开一个 Issue 讨论。新增参数时，请同时更新 `src/objects/` 里的参数定义、`schema/body.schema.json` 和本文档的参数表，三者保持一致。
- **Bug 报告**：说明浏览器、显卡，附上控制台报错和截图。
- **代码风格**：TypeScript strict 模式，`npm run build` 必须通过；注释用英文，界面文字用中文。

本项目采用 [MIT 许可证](LICENSE)，提交即表示你同意以该许可证发布你的贡献。
