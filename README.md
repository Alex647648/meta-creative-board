# Meta 创意作战看板 · Meta Creative Ops Board

一个纯静态、零构建的交互式看板，把 **48 种 Meta（Facebook / Instagram）广告创意格式** 的分级体系、参考样本和电商投放方法论放在一个页面里。

- **分级看板**：S–F 八行 48 张卡片，左侧 9:16 版式示意（含 Reels / 快拍投放位界面元素），右侧原视频示例截图；鼠标悬停显示等级、角色、漏斗位置、操作难度、原视频时间段、样本数量；点开看参考结构、执行要点、常见失败和实投样本。
- **视频拆解**：内嵌原视频播放器（YouTube 官方嵌入），按 48 个格式切章节，点击即从对应时间点播放；每张卡片、每张截图都有 ▶ 可回看对应片段。
- **实投样本**：Meta 广告资料库里仍在投放的 19 条真实广告卡片（美国、按展示次数排序、2026-10-29 截取、2026-12-20 逐条复核：全部为投放中、起投 ≥ 90 天、形式严格匹配）。悬停显示资料库编号、开始投放日、已投天数、创意复用次数、形式匹配度；一键跳到资料库播放原视频。
- **视频素材库**：76 张逐秒定位截取的示例广告画面（2026-12-20 逐格复核，剔除与格式不符的画面），按等级 / 形式筛选，放大查看。
- **创意体系**：等级 × 漏斗地图、制作优先级四象限、五层素材生态、按角色分组。
- **文档库**：76 份 Markdown 文档在页内渲染——创意体系总览与 48 张格式卡片、《电商选品到投放执行白皮书》、10 阶段执行方法论、SOP 流程图、投放术语中英对照、用户细分与角度文案拆解方法论、案例拆解、以及可直接给 Claude Code 使用的 `ad-angle-breakdown` Skill。

## 在线访问

**https://alex647648.github.io/meta-creative-board/**

部署在 GitHub Pages：仓库 **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**，保存后 1–2 分钟即可通过 `https://<用户名>.github.io/<仓库名>/` 访问。

> 视频播放依赖 YouTube 官方嵌入播放器，需要能访问 youtube-nocookie.com。实投样本的视频素材受 Meta 平台限制，不能下载或内嵌，页面提供“在资料库播放”直达按钮。

## 本地运行

```bash
git clone https://github.com/Alex647648/meta-creative-board.git
cd meta-creative-board
python3 -m http.server 8080
# 打开 http://localhost:8080
```

页面通过 `fetch()` 读取 `data/*.json` 和 `docs/**/*.md`，所以不能直接双击 `index.html` 打开，需要任意静态服务器。

## 目录结构

```
index.html                 页面骨架（单页应用，hash 路由）
assets/css/app.css         样式（浅色 / 深色自动跟随系统，可手动切换）
assets/js/app.js           全部逻辑：路由、看板、悬停提示、播放器、文档渲染
assets/js/vendor/          marked.min.js（Markdown 渲染，本地内置，无 CDN 依赖）
data/formats.json          48 种格式的结构化数据（见下）
data/docs.json             文档清单：slug / 标题 / 分组 / 路径
docs/system/               创意体系总览、视频内容整理、分级总表、广告体系、样本索引
docs/formats/              48 张格式卡片（Markdown）
docs/whitepaper/           白皮书、SOP 流程图、术语表
docs/method/               电商选品到投放执行方法论（10 阶段 + 附录）
docs/case/                 用户细分方法论、Aurasunny 案例拆解
docs/skill/                ad-angle-breakdown SKILL.md
media/mocks/               48 张 9:16 版式示意图（720×1280 PNG）
media/frames/              76 张原视频示例截图（JPG）
media/ads/                 22 张 Meta 广告资料库广告卡片截图（PNG）
media/method/              方法论配图、SOP 流程图
```

### `data/formats.json` 字段

| 字段 | 含义 |
| --- | --- |
| `n` / `id` / `zh` / `en` | 序号、英文标识、中英文名 |
| `tier` / `tnote` | 等级（S–F，或“未定级”）及备注 |
| `medium` / `funnel` / `role` / `cx` | 形式、漏斗位置、账户角色、操作难度（1 低 2 中 3 高） |
| `sec` / `end` | 在原视频中的起止秒数 |
| `verdict` / `what` / `use` / `structure` / `tips` / `pitfalls` | 她怎么评、这是什么、什么时候用、参考结构、执行要点、常见失败 |
| `brands` | 视频里点名的品牌 |
| `mockimg` / `ex` | 版式示意图、示例截图路径 |
| `lib[]` | 实投样本：`id` 资料库编号、`adv` 广告主、`st` 开始投放日、`days` 截至 2026-12-20 已投天数、`v` 创意复用条数、`q` 匹配度（复核后仅保留 ok）、`note`、`url` |
| `libq` | 该格式在资料库的预设搜索词 |

## 数据来源与说明

- 分级、评语整理自 Dara Denney《I Ranked 51 Meta Ad Creative Types (Tier List)》（YouTube，2026-08-13，30:08），为中文转述，不是逐字稿；示例截图取自该视频中作者展示的广告画面，仅作研究参考。
- 实投样本来自 Meta 广告资料库公开页面（美国、投放中、按展示次数排序），2026-10-29 截取，2026-12-20 逐条复核（下线/停投/近似样本已剔除）。资料库不公开花费与转化，页面用“仍在投放天数 + 创意复用次数 + 排序靠前”近似“效果好”。广告随时可能下线，链接打不开即已停投。
- 版式示意图是按参考结构画的草图，不是真实广告。
- 示例截图与广告卡片截图版权归原作者 / 广告主所有，本仓库仅用于学习研究，请勿商用。

## 更新数据

1. 修改 `data/formats.json`（新增实投样本把截图放进 `media/ads/`，在对应格式的 `lib` 数组加一条）。
2. 新增文档：把 Markdown 放进 `docs/<分组>/`，在 `data/docs.json` 追加一条 `{slug, title, group, path}`。
3. 文档支持 Obsidian 风格 `[[文档名|别名]]` 与 `![[图片名|宽度]]` 语法，页面会自动解析到站内文档和 `media/` 下的图片。
