/* Meta 创意作战看板 · 单页应用（无构建步骤） */
(() => {
"use strict";
const VID = "KmbEjy0UBT8";
const SNAP = new Date(2026, 11, 20); // 资料库复核日
const TIERS = [
  ["S", "S 级", "几乎总能长成扩量爆款"],
  ["A", "A 级", "常能扩量，对执行要求高"],
  ["B", "B 级", "优秀配角，撑起素材生态"],
  ["C", "C 级", "可用，但别指望它扛量"],
  ["D", "D 级", "偶尔有用，不建议主投"],
  ["E", "E 级", "多数情况下不值得做"],
  ["F", "F 级", "不建议"],
  ["U", "未定级", "视频里提到但没有明确给级"],
];
const TIER_KEY = t => (/^[SABCDEF]$/.test(t) ? t : "U");
const CX = { 1: "低", 2: "中", 3: "高" };
const FUNNELS = ["拉新", "中漏斗", "转化", "再营销"];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const ytUrl = sec => `https://www.youtube.com/watch?v=${VID}&t=${sec}s`;
const adLib = q => "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=US&search_type=keyword_unordered&sort_data[mode]=total_impressions&sort_data[direction]=desc&q=" + encodeURIComponent(q);
const months = d => Math.max(1, Math.round(d / 30.44));
const verTxt = v => v === "1" ? "单条" : v === "多版本" ? "多版本" : `${v} 条共用`;
// 在 claude.ai 的沙箱里第三方 iframe 会被拦截；GitHub Pages / 本地 / 自有域名可以内嵌播放
const EMBED_OK = !/claude/i.test(location.hostname);
const $ = s => document.querySelector(s);
const app = $("#app");
let DATA = [], DOCS = [], ADS = [], FRAMES = [];
let docCache = {};
const state = { medium: "全部", funnel: "全部", cx: "全部", tier: "全部", q: "" };
try { const s = JSON.parse(localStorage.getItem("mcb-filters") || "{}"); Object.assign(state, s); } catch (e) {}
const saveState = () => { try { localStorage.setItem("mcb-filters", JSON.stringify(state)); } catch (e) {} };

/* ---------- 主题 ---------- */
(() => {
  let t = null; try { t = localStorage.getItem("mcb-theme"); } catch (e) {}
  if (t) document.documentElement.dataset.theme = t;
  $("#theme").addEventListener("click", () => {
    const cur = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const nx = cur === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nx;
    try { localStorage.setItem("mcb-theme", nx); } catch (e) {}
  });
})();

/* ---------- 悬停提示 ---------- */
const tip = $("#tip");
let tipEl = null;
function showTip(el, x, y) {
  const html = el.dataset.tip; if (!html) return;
  tip.innerHTML = html; tip.hidden = false; tipEl = el;
  moveTip(x, y);
}
function moveTip(x, y) {
  const r = tip.getBoundingClientRect();
  let L = x + 14, T = y + 16;
  if (L + r.width > innerWidth - 8) L = x - r.width - 14;
  if (T + r.height > innerHeight - 8) T = y - r.height - 12;
  tip.style.left = Math.max(8, L) + "px"; tip.style.top = Math.max(8, T) + "px";
}
function hideTip() { tip.hidden = true; tipEl = null; }
document.addEventListener("mouseover", e => { const el = e.target.closest("[data-tip]"); if (el && el !== tipEl) showTip(el, e.clientX, e.clientY); else if (!el) hideTip(); });
document.addEventListener("mousemove", e => { if (tipEl) moveTip(e.clientX, e.clientY); });
document.addEventListener("mouseout", e => { if (tipEl && !tipEl.contains(e.relatedTarget)) hideTip(); });
document.addEventListener("focusin", e => { const el = e.target.closest("[data-tip]"); if (el) { const r = el.getBoundingClientRect(); showTip(el, r.left + 20, r.bottom); } });
document.addEventListener("focusout", hideTip);
document.addEventListener("scroll", hideTip, true);
// 触屏：轻点显示提示（第二次点击才触发动作）
document.addEventListener("touchstart", e => { const el = e.target.closest("[data-tip]"); if (el && el !== tipEl) { const t = e.touches[0]; showTip(el, t.clientX, t.clientY); } else hideTip(); }, { passive: true });

const kv = rows => `<div class="kv">${rows.filter(r => r[1] !== undefined && r[1] !== "").map(([k, v]) => `<b>${esc(k)}</b><span>${v}</span>`).join("")}</div>`;
function fmtTip(d) {
  const longest = d.lib.length ? Math.max(...d.lib.map(r => r.days)) : 0;
  return `<h4>${esc(d.zh)} <span class="muted">· ${esc(d.en)}</span></h4>` + kv([
    ["等级", `${esc(d.tier)}${d.tnote ? "（" + esc(d.tnote) + "）" : ""}`],
    ["角色", esc(d.role)],
    ["形式", esc(d.medium)],
    ["漏斗", d.funnel.join(" · ")],
    ["操作难度", `${CX[d.cx]} ${"●".repeat(d.cx)}${"○".repeat(3 - d.cx)}`],
    ["原视频", `<span class="mono">${mmss(d.sec)}–${mmss(d.end)}</span>（${d.end - d.sec} 秒）`],
    ["视频示例", `${d.ex.length} 张截图`],
    ["实投样本", d.lib.length ? `${d.lib.length} 条 · 最长已投 ${longest} 天` : "未收录"],
  ]) + `<div class="muted" style="margin-top:6px;font-size:11px">点击查看详情、播放视频片段</div>`;
}
function adTip(r, d) {
  const pct = Math.min(100, Math.round(r.days / 1000 * 100));
  return `<h4>${esc(r.adv)}</h4>` + kv([
    ["格式", `${esc(d.zh)}（${esc(d.tier)} 级）`],
    ["资料库编号", `<span class="mono">${r.id}</span>`],
    ["开始投放", `<span class="mono">${r.st}</span>`],
    ["已投放", `<b style="color:inherit">${r.days} 天</b>（约 ${months(r.days)} 个月，截至 2026-12-20）`],
    ["创意复用", verTxt(r.v)],
    ["形式匹配", r.q === "ok" ? "匹配该格式" : "近似（仅部分特征吻合）"],
    ["备注", esc(r.note)],
  ]) + `<div class="bar"><i style="width:${pct}%"></i></div><div class="muted" style="font-size:11px;margin-top:3px">投放时长条：以 1000 天为满格</div>`;
}
function frameTip(f) {
  const d = f.d;
  return `<h4>${esc(d.zh)} · 示例 ${f.i + 1}</h4>` + kv([
    ["等级 / 角色", `${esc(d.tier)} · ${esc(d.role)}`],
    ["来源", `原视频 <span class="mono">${mmss(d.sec)}</span> 这一段展示的示例广告`],
    ["形式", esc(d.medium)],
    ["示例品牌", d.brands.length ? d.brands.map(esc).join("、") : "视频中未点名"],
  ]) + `<div class="muted" style="margin-top:6px;font-size:11px">点击放大 · ▶ 播放这一段</div>`;
}

/* ---------- 路由 ---------- */
const routes = { home: renderHome, board: renderBoard, video: renderVideo, ads: renderAds, frames: renderFrames, system: renderSystem, docs: renderDocs };
function route() {
  const h = (location.hash || "#home").slice(1);
  let [name, arg] = h.match(/^(f|doc)-(\d+)$/)?.slice(1) || [h, null];
  if (name === "f") { renderBoard(); openFormat(+arg); setNav("board"); return; }
  if (name === "doc") { renderDocs(+arg); setNav("docs"); return; }
  (routes[name] || renderHome)(); setNav(routes[name] ? name : "home");
  closeDrawer(); closeModal();
  scrollTo(0, 0);
}
function setNav(n) { document.querySelectorAll("#nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + n)); }
addEventListener("hashchange", route);

/* ---------- 总览 ---------- */
function renderHome() {
  const byTier = {}; DATA.forEach(d => { const k = TIER_KEY(d.tier); (byTier[k] = byTier[k] || []).push(d); });
  const adsSorted = [...ADS].sort((a, b) => b.days - a.days);
  const tops = DATA.filter(d => /^[SA]$/.test(d.tier)).sort((a, b) => (a.tier === b.tier ? a.n - b.n : a.tier === "S" ? -1 : 1));
  app.innerHTML = `
  <section class="hero">
    <div class="big">
      <div class="eyebrow" style="color:#ffb199">Meta Creative Ops Board</div>
      <h1>48 种 Meta 广告创意格式，<br>分级、样本、方法论，一屏看完</h1>
      <p>把 Dara Denney 的创意分级视频拆成一套可以直接搭账户的体系：每种格式都有 9:16 版式示意、原视频示例截图和可播放的讲解片段；再配上 Meta 广告资料库里仍在投放的真实样本，悬停即可看到投放起始日、已投天数和创意复用次数。</p>
      <div class="acts">
        <a class="btn" href="#board">进入分级看板</a>
        <a class="btn ghost" href="#video">▶ 按章节播放原视频</a>
        <a class="btn ghost" href="#docs">阅读白皮书与方法论</a>
      </div>
    </div>
    <div class="stats">
      ${stat(DATA.length, "创意格式", "按 S–F 分级，另有 2 个未定级", `<h4>格式分布</h4>${TIERS.map(t => `${t[1]} ${(byTier[t[0]] || []).length} 个`).join("<br>")}`)}
      ${stat(DATA.filter(d => /^视频/.test(d.medium)).length, "视频格式", `静态图 ${DATA.filter(d => /静态/.test(d.medium)).length} 个`, `<h4>按形式</h4>${countBy(DATA, d => d.medium)}`)}
      ${stat(FRAMES.length, "视频示例截图", `${DATA.filter(d => d.ex.length).length} 个格式有截图`, `<h4>截图</h4>来自原视频中作者展示的示例广告，按 9:16 完整保留。<br>明星广告一格因示例均为明星肖像不收录；2026-12-20 逐格复核，剔除了与格式不符的截图并把误归的截图移到正确格式。`)}
      ${stat(ADS.length, "实投样本", `${new Set(ADS.map(a => a.d.n)).size} 个格式有样本`, `<h4>实投样本</h4>Meta 广告资料库 · 美国 · 投放中 · 按展示次数排序<br>最长已投 ${adsSorted[0].days} 天（${esc(adsSorted[0].adv)}）<br>“匹配” ${ADS.filter(a => a.q === "ok").length} 条，“近似” ${ADS.filter(a => a.q !== "ok").length} 条`)}
      ${stat(DOCS.length, "文档", "体系 · 格式卡片 · 白皮书 · 方法论", `<h4>文档</h4>${countBy(DOCS, d => d.group)}`)}
      ${stat(10, "执行阶段", "从选品到扩量的 SOP", `<h4>电商选品到投放执行方法论</h4>市场定位 → 选品 → 验证 → 定价 → 店铺 → 创意 → 测试结构 → 判定 → 扩量 → 复盘`)}
    </div>
  </section>
  <section class="home-grid">
    <div class="panel">
      <h2>等级分布</h2>
      <div class="tier-dist">${TIERS.map(t => { const n = (byTier[t[0]] || []).length; return `<div class="row" data-tip="<h4>${t[1]}</h4>${t[2]}<br><br>${(byTier[t[0]] || []).map(d => esc(d.zh)).join("、") || "—"}"><span class="tier-badge t-${t[0]}">${t[0] === "U" ? "？" : t[0]}</span><div class="bar"><i class="t-${t[0]}" style="width:${n / 17 * 100}%"></i></div><span class="mono">${n}</span></div>`; }).join("")}</div>
      <h2 style="margin-top:18px">先做这些：S 级与 A 级</h2>
      <div class="list">${tops.map(d => `<a class="it" href="#f-${d.n}" data-tip="${esc(fmtTip(d))}"><img class="thumb" src="${d.ex[0] || d.mockimg}" alt="" loading="lazy"><span><span class="ti">${esc(d.zh)}</span><br><span class="su">${esc(d.en)} · ${esc(d.role)} · ${d.funnel.join("/")}</span></span><span class="tier-badge t-${d.tier}">${d.tier}</span></a>`).join("")}</div>
    </div>
    <div class="panel">
      <h2>投放最久的实投样本</h2>
      <p class="muted small" style="margin:0 0 10px">资料库不公开花费，这里用“仍在投放的天数 + 创意复用次数”近似广告效果。悬停查看完整数据。</p>
      <div class="list">${adsSorted.slice(0, 8).map(r => `<a class="it" href="#f-${r.d.n}" data-tip="${esc(adTip(r, r.d))}"><img class="thumb sq" src="${r.f}" alt="" loading="lazy" style="object-fit:contain;background:#fff;object-position:top"><span><span class="ti">${esc(r.adv)}</span><br><span class="su">${esc(r.d.zh)} · ${r.st} 起 · ${verTxt(r.v)}</span></span><span class="mono" style="font-weight:700">${r.days} 天</span></a>`).join("")}</div>
      <div style="margin-top:10px"><a class="btn sm" href="#ads">查看全部 ${ADS.length} 条实投样本</a></div>
    </div>
  </section>
  <section class="home-grid">
    <div class="panel">
      <h2>原视频章节</h2>
      <p class="muted small" style="margin:0 0 10px">30 分钟视频按 48 个格式切成章节，点一下就从那一段开始播。</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px">${DATA.map(d => `<button class="chip" data-play="${d.sec}" data-tip="<h4>${esc(d.zh)}</h4>${mmss(d.sec)}–${mmss(d.end)} · ${esc(d.tier)} 级">${mmss(d.sec)} ${esc(d.zh)}</button>`).join("")}</div>
    </div>
    <div class="panel">
      <h2>怎么用这个看板</h2>
      <ol style="padding-left:20px;line-height:1.8;margin:0">
        <li><b>分级看板</b>：按形式、漏斗、难度筛选 48 种格式；卡片左边是版式示意，右边是视频示例；悬停看数据，点开看结构、要点和实投样本。</li>
        <li><b>视频拆解</b>：内嵌原视频播放器，按格式章节跳播。</li>
        <li><b>实投样本</b>：22 条仍在投放的真实广告卡片，悬停看资料库编号、起投日、已投天数、创意复用次数，一键跳到资料库播放原视频。</li>
        <li><b>视频素材</b>：81 张示例截图，按格式筛选，支持放大与回看原片段。</li>
        <li><b>创意体系</b>：等级 × 漏斗地图、制作优先级四象限、五层素材生态。</li>
        <li><b>文档库</b>：白皮书、10 阶段执行方法论、术语表、案例拆解、48 张格式卡片，以及可直接给 Claude Code 用的 Skill。</li>
      </ol>
    </div>
  </section>`;
}
function stat(n, l, s, tipHtml) { return `<div class="stat" data-tip="${esc(tipHtml)}"><div class="n mono">${n}</div><div class="l">${esc(l)}</div><div class="small muted">${esc(s)}</div></div>`; }
function countBy(arr, f) { const m = {}; arr.forEach(x => { const k = f(x); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).map(([k, v]) => `${esc(k)} ${v}`).join("<br>"); }

/* ---------- 分级看板 ---------- */
function filtered() {
  const q = state.q.trim().toLowerCase();
  return DATA.filter(d =>
    (state.medium === "全部" || d.medium.startsWith(state.medium)) &&
    (state.funnel === "全部" || d.funnel.includes(state.funnel)) &&
    (state.cx === "全部" || CX[d.cx] === state.cx) &&
    (state.tier === "全部" || TIER_KEY(d.tier) === state.tier) &&
    (!q || [d.zh, d.en, d.role, d.what, d.verdict, ...d.brands, ...d.lib.map(r => r.adv)].join(" ").toLowerCase().includes(q)));
}
function chips(k, opts) {
  return `<div class="frow"><span class="flabel">${{ medium: "形式", funnel: "漏斗", cx: "难度", tier: "等级" }[k]}</span>${opts.map(o => `<button class="chip ${state[k] === o ? "on" : ""}" data-k="${k}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
}
function renderBoard() {
  const list = filtered();
  const byTier = {}; list.forEach(d => { const k = TIER_KEY(d.tier); (byTier[k] = byTier[k] || []).push(d); });
  app.innerHTML = `
  <div class="page-h"><div><div class="eyebrow">Tier Board</div><h1>分级看板</h1><p>每张卡片：左侧 9:16 版式示意（含投放位界面元素），右侧原视频里的真实示例。悬停看数据，点卡片看结构与实投样本，点 ▶ 播放这一格对应的讲解片段。</p></div></div>
  <div class="filters" id="filters">
    ${chips("tier", ["全部", ...TIERS.map(t => t[0])])}
    ${chips("medium", ["全部", "视频", "静态图", "系统"])}
    ${chips("funnel", ["全部", ...FUNNELS, "品牌认知"])}
    ${chips("cx", ["全部", "低", "中", "高"])}
    <span class="count">显示 ${list.length} / ${DATA.length}${state.q ? ` · 搜索“${esc(state.q)}”` : ""}</span>
  </div>
  <div id="board">${TIERS.map(t => { const L = byTier[t[0]]; if (!L) return ""; return `
    <section class="trow">
      <div class="th t-${t[0]}"><div class="g">${t[0] === "U" ? "？" : t[0]}</div><div><div class="d">${t[1]}<br>${t[2]}</div><div class="c">${L.length} 个</div></div></div>
      <div class="tcards">${L.map(card).join("")}</div>
    </section>`; }).join("") || `<p class="muted">没有符合条件的格式。</p>`}</div>`;
}
function card(d) {
  const t = TIER_KEY(d.tier);
  const dots = [1, 2, 3].map(i => `<i class="${i <= d.cx ? "on" : ""}"></i>`).join("");
  const ex = d.ex.length ? `<img src="${d.ex[0]}" alt="${esc(d.zh)} 示例" loading="lazy" decoding="async">${d.ex.length > 1 ? `<span class="exc">+${d.ex.length - 1}</span>` : ""}` : `<span class="exn">${d.n === 26 ? "示例均为明星肖像，未收录截图" : "视频中仅有讲解画面，无可截取的广告示例"}</span>`;
  return `<div class="card" data-open="${d.n}" tabindex="0" role="button" aria-label="${esc(d.zh)}，${esc(d.tier)} 级" data-tip="${esc(fmtTip(d))}">
    <div class="vis"><span class="pl">版式示意</span><span class="pl">视频示例</span>
      <div class="mkw"><img src="${d.mockimg}" alt="" loading="lazy" decoding="async"></div>
      <div class="exw">${ex}<button class="play" data-play="${d.sec}" aria-label="播放这一段视频" title="播放 ${mmss(d.sec)} 起的讲解">▶</button></div>
    </div>
    <span class="nm"><span class="tag-t t-${t}">${t === "U" ? "？" : t}</span>${esc(d.zh)}</span><span class="en">${esc(d.en)}</span>
    <span class="meta"><span class="pill">${esc(d.role)}</span>${d.lib.length ? `<span class="pill ok">实投 ${d.lib.length}</span>` : ""}<span class="dots" title="操作难度：${CX[d.cx]}">${dots}</span></span>
  </div>`;
}

/* ---------- 详情抽屉 ---------- */
let current = null;
function openFormat(n) {
  const d = DATA.find(x => x.n === n); if (!d) return;
  current = d;
  const dr = $("#drawer"); $("#drawer-bg").hidden = false; dr.hidden = false;
  const doc = DOCS.findIndex(x => x.slug === d.doc);
  dr.innerHTML = `
  <div class="dh"><span class="tier-badge t-${TIER_KEY(d.tier)}">${d.tier}</span><div><h2>${esc(d.zh)}</h2><div class="en">${esc(d.en)} · 第 ${d.n} 个 · ${mmss(d.sec)}–${mmss(d.end)}</div></div><button class="close" data-close aria-label="关闭">✕</button></div>
  <div class="sec"><div class="meta-row"><span class="pill">${esc(d.role)}</span><span class="pill">${esc(d.medium)}</span>${d.funnel.map(f => `<span class="pill">${esc(f)}</span>`).join("")}<span class="pill" title="操作难度">难度 ${CX[d.cx]}</span>${d.tnote ? `<span class="pill">${esc(d.tnote)}</span>` : ""}</div></div>
  <div class="sec"><h3>视频讲解片段</h3>${playerHtml(d.sec, `${d.zh} · ${mmss(d.sec)}`, false)}<div class="ptools"><span>这一格在原视频 ${mmss(d.sec)}–${mmss(d.end)}（${d.end - d.sec} 秒）</span><a class="btn sm" href="${ytUrl(d.sec)}" target="_blank" rel="noopener">在 YouTube 打开 ↗</a></div></div>
  <div class="sec"><h3>版式示意 × 视频示例</h3>
    <div class="mock-ex"><div><div class="lab">版式示意（9:16，含投放位界面）</div><button class="frame-card" data-zoom="${d.mockimg}" data-cap="${esc(d.zh)} · 版式示意" style="width:100%;cursor:zoom-in" data-tip="<h4>版式示意</h4>按参考结构画的草图，标出钩子字幕、人物/产品位置和 ${/^视频/.test(d.medium) ? "Reels 互动栏、账号、CTA" : "赞助标、账号、CTA"}。不是真实广告。"><img src="${d.mockimg}" alt="${esc(d.zh)} 版式示意"></button></div>
    <div><div class="lab">视频示例（${d.ex.length} 张）</div>${d.ex.length ? `<div class="gal" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">${d.ex.map((x, i) => `<button class="frame-card" data-zoom="${x}" data-cap="${esc(d.zh)} · 原视频示例 ${i + 1}" data-tip="${esc(frameTip({ d, i }))}"><img src="${x}" alt="示例 ${i + 1}" loading="lazy"></button>`).join("")}</div>` : `<p class="muted small">这一段的示例都是明星本人肖像，本页不收录截图。</p>`}</div></div>
  </div>
  <div class="sec"><h3>她怎么评</h3><div class="quote">${esc(d.verdict)}</div></div>
  <div class="sec"><h3>这是什么 · 什么时候用</h3><p style="margin:0 0 8px">${esc(d.what)}</p><p class="muted" style="margin:0">${esc(d.use)}</p></div>
  <div class="sec"><h3>参考结构</h3><ol>${d.structure.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>
  <div class="sec"><h3>执行要点 · 常见失败</h3><ul>${d.tips.map(s => `<li>${esc(s)}</li>`).join("")}</ul><ul style="margin-top:8px;color:var(--ink2)">${d.pitfalls.map(s => `<li>⚠ ${esc(s)}</li>`).join("")}</ul></div>
  <div class="sec"><h3>实投样本（Meta 广告资料库）</h3>${d.lib.length ? `<div class="ad-grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${d.lib.map(r => adCard(r, d)).join("")}</div>` : `<p class="muted small">暂未找到形式吻合的长期实投样本。<a href="${adLib(d.libq)}" target="_blank" rel="noopener">在资料库按“${esc(d.libq)}”继续搜 ↗</a></p>`}
    ${d.brands.length ? `<div class="meta-row" style="margin-top:10px"><span class="small muted">视频里点名的品牌：</span>${d.brands.map(b => `<a class="btn sm" href="${adLib(b)}" target="_blank" rel="noopener">${esc(b)} 的广告 ↗</a>`).join("")}</div>` : ""}
  </div>
  <div class="sec"><div class="meta-row">${doc >= 0 ? `<a class="btn" href="#doc-${doc}">打开格式卡片文档</a>` : ""}<a class="btn" href="#frames">更多视频素材</a><button class="btn" data-copy="${location.origin}${location.pathname}#f-${d.n}">复制这一格的链接</button></div></div>`;
  dr.scrollTop = 0;
  if (location.hash !== `#f-${d.n}`) history.replaceState(null, "", `#f-${d.n}`);
}
function closeDrawer() { $("#drawer").hidden = true; $("#drawer-bg").hidden = true; if (current) { current = null; if (/^#f-/.test(location.hash)) history.replaceState(null, "", "#board"); setNav("board"); } }
function adCard(r, d) {
  const pct = Math.min(100, Math.round(r.days / 1000 * 100));
  return `<div class="ad" data-tip="${esc(adTip(r, d))}">
    <div class="shot" data-zoom="${r.f}" data-cap="${esc(r.adv)} · 资料库编号 ${r.id}"><img src="${r.f}" alt="${esc(r.adv)} 广告卡片" loading="lazy"></div>
    <div class="body"><div class="adv">${esc(r.adv)}</div><div class="fmt"><a href="#f-${d.n}" style="color:inherit">${esc(d.zh)}</a> · <span class="tier-badge t-${TIER_KEY(d.tier)}" style="min-width:18px;height:18px;font-size:11px;border-radius:4px;padding:0 5px">${d.tier}</span></div>
      <div class="small"><span class="mt ${r.q === "ok" ? "ok" : ""}">${r.q === "ok" ? "匹配" : "近似"}</span> <span class="mono">${r.st}</span> 起 · <b>${r.days} 天</b> · ${verTxt(r.v)}</div>
      <div class="days" title="已投放 ${r.days} 天"><i style="width:${pct}%"></i></div>
      <div class="small muted">${esc(r.note)}</div>
      <div class="acts"><a class="btn sm primary" href="${r.url}" target="_blank" rel="noopener">▶ 在资料库播放 ↗</a><button class="btn sm" data-copy="${r.id}">复制编号</button></div>
    </div></div>`;
}

/* ---------- 视频播放 ---------- */
function playerHtml(sec, title, autoplay) {
  if (EMBED_OK) {
    return `<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${VID}?start=${sec}&rel=0&modestbranding=1${autoplay ? "&autoplay=1" : ""}" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
  }
  return `<div class="player"><a class="poster" href="${ytUrl(sec)}" target="_blank" rel="noopener" style="text-decoration:none"><div><div class="pb">▶</div><b>在 YouTube 从 ${mmss(sec)} 开始播放</b><small>当前预览环境不允许内嵌第三方播放器；GitHub Pages 版本可直接在页内播放。</small></div></a></div>`;
}
function openVideo(sec) {
  const d = [...DATA].reverse().find(x => x.sec <= sec) || DATA[0];
  openModal(`<div class="mh"><span class="tier-badge t-${TIER_KEY(d.tier)}">${d.tier}</span><h3>${esc(d.zh)} · ${mmss(d.sec)}</h3><a class="btn sm" href="#f-${d.n}">查看格式详情</a><a class="btn sm" href="${ytUrl(sec)}" target="_blank" rel="noopener">YouTube ↗</a><button class="close" data-close aria-label="关闭">✕</button></div>${playerHtml(sec, d.zh, true)}<div class="ptools"><span>${esc(d.en)} · 原视频 ${mmss(d.sec)}–${mmss(d.end)}</span></div>`);
}
function renderVideo() {
  let cur = DATA[0];
  const h = location.hash;
  app.innerHTML = `
  <div class="page-h"><div><div class="eyebrow">Source Video</div><h1>视频拆解</h1><p>Dara Denney《I Ranked 51 Meta Ad Creative Types (Tier List)》，30:08。右侧按 48 个格式切成章节，点击从对应时间点开始播放。</p></div></div>
  <div class="video-grid">
    <div><div id="vp">${playerHtml(cur.sec, cur.zh, false)}</div>
      <div class="ptools" id="vinfo"></div>
      <div class="panel" style="margin-top:12px" id="vdesc"></div></div>
    <div class="panel"><h2>章节（48）</h2><div class="chapters" id="chapters">${DATA.map(d => `<button data-ch="${d.n}" data-tip="${esc(fmtTip(d))}"><span class="t">${mmss(d.sec)}</span><span class="tb t-${TIER_KEY(d.tier)}">${TIER_KEY(d.tier) === "U" ? "？" : d.tier}</span><span>${esc(d.zh)}</span><span class="small muted">${d.end - d.sec}s</span></button>`).join("")}</div></div>
  </div>`;
  const show = (d, auto) => {
    cur = d;
    $("#vp").innerHTML = playerHtml(d.sec, d.zh, auto);
    $("#vinfo").innerHTML = `<span><b>${esc(d.zh)}</b> · ${esc(d.en)} · ${mmss(d.sec)}–${mmss(d.end)}</span><a class="btn sm" href="#f-${d.n}">格式详情</a><a class="btn sm" href="${ytUrl(d.sec)}" target="_blank" rel="noopener">在 YouTube 打开 ↗</a>`;
    $("#vdesc").innerHTML = `<div class="meta-row" style="margin-bottom:8px"><span class="tier-badge t-${TIER_KEY(d.tier)}">${d.tier}</span><span class="pill">${esc(d.role)}</span><span class="pill">${esc(d.medium)}</span>${d.funnel.map(f => `<span class="pill">${esc(f)}</span>`).join("")}</div><div class="quote" style="background:var(--bg3);border-radius:10px;padding:10px 12px">${esc(d.verdict)}</div>${d.ex.length ? `<div class="gal" style="margin-top:10px;grid-template-columns:repeat(auto-fill,minmax(90px,1fr))">${d.ex.map((x, i) => `<button class="frame-card" data-zoom="${x}" data-cap="${esc(d.zh)} · 示例 ${i + 1}" data-tip="${esc(frameTip({ d, i }))}"><img src="${x}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}`;
    document.querySelectorAll("#chapters button").forEach(b => b.classList.toggle("on", +b.dataset.ch === d.n));
  };
  show(cur, false);
  $("#chapters").addEventListener("click", e => { const b = e.target.closest("[data-ch]"); if (b) show(DATA.find(x => x.n === +b.dataset.ch), true); });
}

/* ---------- 实投样本 ---------- */
let adSort = "days";
function renderAds() {
  const q = state.q.trim().toLowerCase();
  let list = ADS.filter(r => (state.tier === "全部" || TIER_KEY(r.d.tier) === state.tier) && (!q || [r.adv, r.d.zh, r.note, r.id].join(" ").toLowerCase().includes(q)));
  list.sort((a, b) => adSort === "days" ? b.days - a.days : adSort === "tier" ? "SABCDEFU".indexOf(TIER_KEY(a.d.tier)) - "SABCDEFU".indexOf(TIER_KEY(b.d.tier)) : (+b.v || 0) - (+a.v || 0));
  const total = ADS.reduce((s, r) => s + r.days, 0);
  app.innerHTML = `
  <div class="page-h"><div><div class="eyebrow">Ad Library Samples</div><h1>实投样本</h1><p>Meta 广告资料库（美国、投放中、按展示次数排序）里实搜到的 ${ADS.length} 条真实广告，2026-10-29 首次截取、2026-12-20 逐条复核（剔除已下线、已停投与形式只近似的样本，补入起投 ≥ 90 天且仍在投放的严格匹配样本）。资料库不公开花费，这里用三个可见信号近似“效果好”：排序靠前、起投早且仍在投、同一创意被多条广告复用。悬停卡片看完整数据；视频素材需在资料库内播放。</p></div>
    <div class="stats" style="grid-template-columns:repeat(3,auto);gap:8px">${stat(ADS.length, "条样本", "")}${stat(Math.round(total / ADS.length), "平均已投天数", "")}${stat(Math.max(...ADS.map(r => r.days)), "最长已投天数", "")}</div></div>
  <div class="filters">${chips("tier", ["全部", ...TIERS.map(t => t[0])])}<div class="frow"><span class="flabel">排序</span>${[["days", "已投天数"], ["tier", "等级"], ["v", "创意复用"]].map(([k, l]) => `<button class="chip ${adSort === k ? "on" : ""}" data-sort="${k}">${l}</button>`).join("")}</div><span class="count">显示 ${list.length} / ${ADS.length}</span></div>
  <div class="ad-grid">${list.map(r => adCard(r, r.d)).join("")}</div>`;
}

/* ---------- 视频素材 ---------- */
function renderFrames() {
  const q = state.q.trim().toLowerCase();
  const list = FRAMES.filter(f => (state.tier === "全部" || TIER_KEY(f.d.tier) === state.tier) && (state.medium === "全部" || f.d.medium.startsWith(state.medium)) && (!q || [f.d.zh, f.d.en, ...f.d.brands].join(" ").toLowerCase().includes(q)));
  app.innerHTML = `
  <div class="page-h"><div><div class="eyebrow">Reference Frames</div><h1>视频素材库</h1><p>${FRAMES.length} 张从原视频里逐秒定位截取的示例广告画面，只保留广告本身，按 9:16 完整显示。悬停看所属格式与来源时间点，点击放大，点 ▶ 回看这一段原片。</p></div></div>
  <div class="filters">${chips("tier", ["全部", ...TIERS.map(t => t[0])])}${chips("medium", ["全部", "视频", "静态图", "系统"])}<span class="count">显示 ${list.length} / ${FRAMES.length}</span></div>
  <div class="frame-grid">${list.map(f => `<div class="frame-card" data-zoom="${f.src}" data-cap="${esc(f.d.zh)} · 原视频示例 ${f.i + 1} · ${mmss(f.d.sec)}" data-tip="${esc(frameTip(f))}" tabindex="0"><img src="${f.src}" alt="${esc(f.d.zh)} 示例 ${f.i + 1}" loading="lazy" decoding="async"><button class="pb" data-play="${f.d.sec}" aria-label="播放这一段" title="播放 ${mmss(f.d.sec)}">▶</button><div class="cap"><b>${esc(f.d.zh)}</b><br><span class="mono">${f.d.tier} · ${mmss(f.d.sec)}</span></div></div>`).join("")}</div>`;
}

/* ---------- 创意体系 ---------- */
function renderSystem() {
  const cell = (t, f) => DATA.filter(d => TIER_KEY(d.tier) === t && d.funnel.includes(f));
  const roles = {};
  DATA.forEach(d => (roles[d.role] = roles[d.role] || []).push(d));
  const quad = [["扩量主力 × 低难度", "先做：投入少、容易跑出量", d => d.role === "扩量主力" && d.cx === 1], ["扩量主力 × 中高难度", "排期做：值得投入，但要准备好制作", d => d.role === "扩量主力" && d.cx > 1], ["辅助角色 × 低难度", "顺手做：撑起素材生态的配角", d => d.role !== "扩量主力" && !/不建议/.test(d.role) && d.cx === 1], ["其余", "按需做或不做", d => !(d.role === "扩量主力") && !(!/不建议/.test(d.role) && d.cx === 1)]];
  const layers = [["创始人与真人", "创始人内容、员工内容、合作伙伴广告、素人调查、街采——账户里最先被信任的那层", ["founder", "egc", "partnership", "amateur-investigation", "street-interview"]], ["转化主力", "VSL、话痨口播、大卫对抗巨人、疑虑化解、权威背书——把信任转成下单", ["vsl", "yapper", "david-goliath", "objection", "authority"]], ["静态图矩阵", "宫格、标注式、前后对比、我们对比他们、数据型、评价静态图——低成本、多变体、快速测钩子", ["grid-static", "callout", "before-after", "us-vs-them", "statistic", "testimonial-static"]], ["原生感内容", "常规 UGC、GRWM、绿幕、评论回复、合拍——像内容而不像广告的那层", ["regular-ugc", "grwm", "green-screen", "comment-reply", "duet-stitch"]], ["系统与再营销", "目录/DPA、轮播、快拍式——按人群和商品自动匹配，接住前面几层带来的流量", ["catalog-dpa", "carousel", "hot-girl-story"]]];
  const byId = Object.fromEntries(DATA.map(d => [d.id, d]));
  const docIdx = DOCS.findIndex(x => x.slug === "03-广告体系与参考结构");
  app.innerHTML = `
  <div class="page-h"><div><div class="eyebrow">Creative System</div><h1>创意体系</h1><p>把 48 种格式放回账户里看：它们各自站在漏斗的哪一段、先做哪些、怎么分层组成一个健康的素材生态。所有格子都可以悬停看数据、点击打开详情。</p></div>${docIdx >= 0 ? `<a class="btn" href="#doc-${docIdx}">阅读完整体系文档</a>` : ""}</div>
  <div class="panel"><h2>等级 × 漏斗地图</h2><p class="muted small" style="margin:0 0 10px">漏斗位置为整理判断：拉新 = 冷流量第一次接触；中漏斗 = 看过但没转化；转化 = 临门一脚；再营销 = 对已互动人群。</p>
    <div class="matrix"><div></div>${FUNNELS.map(f => `<div class="hd">${f}</div>`).join("")}
    ${TIERS.filter(t => t[0] !== "U").map(t => `<div class="rh"><span class="tier-badge t-${t[0]}">${t[0]}</span></div>${FUNNELS.map(f => `<div class="cell">${cell(t[0], f).map(d => `<a href="#f-${d.n}" data-tip="${esc(fmtTip(d))}">${esc(d.zh)}</a>`).join("")}</div>`).join("")}`).join("")}</div></div>
  <div class="home-grid">
    <div class="panel"><h2>制作优先级四象限</h2><p class="muted small" style="margin:0 0 10px">按“角色 × 操作难度”分：先做左上角。</p><div class="quad">${quad.map(([h, p, fn]) => { const L = DATA.filter(fn); return `<div class="q"><h4>${h}</h4><p>${p} · ${L.length} 个</p><div class="tags">${L.map(d => `<a class="pill" href="#f-${d.n}" style="text-decoration:none;color:var(--ink)" data-tip="${esc(fmtTip(d))}"><span class="tier-badge t-${TIER_KEY(d.tier)}" style="min-width:16px;height:16px;font-size:10px;border-radius:4px;padding:0 4px">${TIER_KEY(d.tier) === "U" ? "？" : d.tier}</span>${esc(d.zh)}</a>`).join("")}</div></div>`; }).join("")}</div></div>
    <div class="panel"><h2>五层素材生态</h2><p class="muted small" style="margin:0 0 10px">一个健康账户里每一层都应该有在跑的素材，而不是只堆某一种。</p><div class="layers">${layers.map(([n, p, ids], i) => `<div class="layer" style="border-color:var(--t${"SABCD"[i]})"><b>${i + 1}. ${n}</b><div><div class="small muted" style="margin-bottom:4px">${p}</div><div class="tags" style="display:flex;flex-wrap:wrap;gap:4px">${ids.map(id => byId[id]).filter(Boolean).map(d => `<a class="pill" href="#f-${d.n}" style="text-decoration:none;color:var(--ink)" data-tip="${esc(fmtTip(d))}">${esc(d.zh)}</a>`).join("")}</div></div></div>`).join("")}</div></div>
  </div>
  <div class="panel" style="margin-top:16px"><h2>按角色分</h2><div class="home-grid" style="margin:0">${Object.entries(roles).map(([r, L]) => `<div><h4 style="margin:0 0 6px">${esc(r)} <span class="muted small">${L.length} 个</span></h4><div style="display:flex;flex-wrap:wrap;gap:4px">${L.map(d => `<a class="pill" href="#f-${d.n}" style="text-decoration:none;color:var(--ink)" data-tip="${esc(fmtTip(d))}">${esc(d.zh)}</a>`).join("")}</div></div>`).join("")}</div></div>`;
}

/* ---------- 文档库 ---------- */
const GROUPS = ["创意体系", "格式卡片", "白皮书", "方法论与案例", "执行方法论（10 阶段）", "Skill"];
async function renderDocs(idx) {
  if (idx === undefined || isNaN(idx)) { let last = 0; try { last = +localStorage.getItem("mcb-doc") || 0; } catch (e) {} idx = last; }
  const cur = DOCS[idx] || DOCS[0]; idx = DOCS.indexOf(cur);
  try { localStorage.setItem("mcb-doc", idx); } catch (e) {}
  if (!$("#doc-body")) {
    app.innerHTML = `<div class="page-h"><div><div class="eyebrow">Library</div><h1>文档库</h1><p>${DOCS.length} 份文档：创意体系与 48 张格式卡片、电商选品到投放白皮书、10 阶段执行方法论、术语表、用户细分与文案拆解方法论、案例拆解，以及可直接给 Claude Code 使用的 Skill。文中图片与格式卡片之间的链接都可点击。</p></div></div>
    <div class="docs"><nav class="doc-nav" id="doc-nav">${GROUPS.map((g, gi) => { const L = DOCS.map((d, i) => [d, i]).filter(([d]) => d.group === g); return `<details ${g === cur.group || gi === 0 ? "open" : ""}><summary>${g} <span class="muted">${L.length}</span></summary>${L.map(([d, i]) => `<a href="#doc-${i}" data-doc="${i}" class="${i === idx ? "on" : ""}">${esc(d.title)}</a>`).join("")}</details>`; }).join("")}</nav><article class="doc" id="doc-body"><p class="muted">加载中…</p></article></div>`;
  }
  document.querySelectorAll("#doc-nav a").forEach(a => a.classList.toggle("on", +a.dataset.doc === idx));
  const det = document.querySelector(`#doc-nav a[data-doc="${idx}"]`)?.closest("details"); if (det) det.open = true;
  const body = $("#doc-body");
  let md = docCache[cur.path];
  if (!md) { try { md = await (await fetch(cur.path)).text(); docCache[cur.path] = md; } catch (e) { body.innerHTML = `<p class="muted">文档加载失败：${esc(cur.path)}</p>`; return; } }
  body.innerHTML = renderMd(md, cur);
  body.scrollIntoView({ block: "start" });
  if (location.hash !== `#doc-${idx}`) history.replaceState(null, "", `#doc-${idx}`);
}
function resolveImg(name) {
  name = name.replace(/^附件\//, "");
  if (/^mock-/.test(name)) return "media/mocks/" + name;
  if (/^\d\d-[a-z-]+-\d+\.(jpg|png)$/.test(name)) return (/\d{10,}\.png$/.test(name) ? "media/ads/" : "media/frames/") + name;
  const METHOD = {"图1_全链路总览.png": "fig1-overview.png", "图2_选品漏斗.png": "fig2-funnel.png", "图3_广告脚本结构.png": "fig3-script.png", "图4_测试账户结构.png": "fig4-account.png", "图5_14天测试时间表.png": "fig5-timeline.png", "图6_测试判定决策树.png": "fig6-decision.png", "图7_扩量路径.png": "fig7-scaling.png", "SOP全流程泳道图.png": "sop-swimlane.png", "SOP纵向流程图.svg": "sop-vertical.svg"};
  if (METHOD[name]) return "media/method/" + METHOD[name];
  return null;
}
function findDoc(name) {
  name = name.trim();
  let i = DOCS.findIndex(d => d.title === name || d.slug === name);
  if (i < 0) i = DOCS.findIndex(d => d.title.replace(/^\d+\s*/, "") === name.replace(/^\d+\s*/, ""));
  if (i < 0) i = DOCS.findIndex(d => d.title.includes(name) || name.includes(d.title.replace(/^\d+\s*/, "")));
  return i;
}
function renderMd(md, doc) {
  let fm = ""; md = md.replace(/^---\n([\s\S]*?)\n---\n/, (m, f) => { fm = f; return ""; });
  const tags = (fm.match(/tags:\s*\[(.*?)\]/) || [])[1];
  // 图片 wikilink
  md = md.replace(/!\[\[([^\]|]+?)(?:\|(\d+))?\]\]/g, (m, n, w) => { const src = resolveImg(n); if (!src) return ""; const v = /frames|mocks|ads/.test(src); return `<img src="${src}" alt="${esc(n)}" class="${v ? "v" : ""}" style="${w ? `max-width:${w}px;` : ""}max-height:${v ? 420 : 9999}px" loading="lazy" data-zoom="${src}" data-cap="${esc(n)}">`; });
  // 文档 wikilink
  md = md.replace(/\[\[([^\]|]+?)(?:\|([^\]]+))?\]\]/g, (m, n, a) => { const i = findDoc(n); const t = esc(a || n); return i >= 0 ? `<a class="wl" href="#doc-${i}">${t}</a>` : t; });
  // 相对 .md 链接
  md = md.replace(/\]\(([^)]+?)\.md\)/g, (m, n) => { const i = findDoc(decodeURIComponent(n).split("/").pop()); return i >= 0 ? `](#doc-${i})` : `](#docs)`; });
  // 流程图合集：mermaid 源码用已渲染好的 PNG 展示，源码折叠
  if (doc.slug === "m20") { const figs = ["fig1-overview", "fig2-funnel", "fig3-script", "fig4-account", "fig5-timeline", "fig6-decision", "fig7-scaling"]; let i = 0; md = md.replace(/```mermaid\n([\s\S]*?)```/g, (m, code) => { const f = figs[i++]; return `<img src="media/method/${f}.png" alt="流程图 ${i}" loading="lazy" data-zoom="media/method/${f}.png" data-cap="流程图 ${i}">\n\n<details><summary>Mermaid 源码</summary>\n\n\`\`\`text\n${code}\`\`\`\n\n</details>`; }); }
  // callout
  md = md.replace(/^> \[!(\w+)\]\s*(.*)$/gm, (m, k, t) => `> <b>${esc(t || k)}</b>`);
  // 普通图片相对路径
  md = md.replace(/!\[([^\]]*)\]\((?:\.\/)?附件\/([^)]+)\)/g, (m, a, n) => { const src = resolveImg(n); return src ? `<img src="${src}" alt="${esc(a)}" loading="lazy" data-zoom="${src}" data-cap="${esc(a || n)}">` : ""; });
  let html = marked.parse(md, { mangle: false, headerIds: false, breaks: false });
  html = html.replace(/<blockquote>\s*<p><b>/g, '<blockquote class="callout"><p><b>');
  html = html.replace(/<a href="https:\/\/www\.youtube\.com\/watch\?v=KmbEjy0UBT8&amp;t=(\d+)s"/g, '<a href="#" data-play="$1" title="在页内播放这一段"');
  html = html.replace(/<a href="(https?:[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener"');
  const meta = `<div class="doc-meta"><span class="pill">${esc(doc.group)}</span>${tags ? tags.split(",").map(t => `<span class="pill">${esc(t.trim())}</span>`).join("") : ""}<span>${esc(doc.path)}</span></div>`;
  return meta + html;
}

/* ---------- 搜索 ---------- */
let searchTimer;
$("#q").value = state.q;
$("#q").addEventListener("input", e => {
  state.q = e.target.value; saveState();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { const h = (location.hash || "#home").slice(1).replace(/-\d+$/, "").replace(/^f$/, "board").replace(/^doc$/, "docs"); if (["board", "ads", "frames"].includes(h)) route(); else if (state.q) location.hash = "#board"; }, 200);
});

/* ---------- 弹层 ---------- */
function openModal(html) { $("#modal-box").innerHTML = html; $("#modal").hidden = false; }
function closeModal() { const m = $("#modal"); if (!m.hidden) { m.hidden = true; $("#modal-box").innerHTML = ""; } }
function zoom(src, cap) { openModal(`<div class="mh"><h3>${esc(cap)}</h3><a class="btn sm" href="${src}" target="_blank" rel="noopener">原图 ↗</a><button class="close" data-close aria-label="关闭">✕</button></div><div class="zoom"><img src="${src}" alt="${esc(cap)}"></div>`); }

/* ---------- 全局事件 ---------- */
document.addEventListener("click", e => {
  const t = e.target;
  const play = t.closest("[data-play]"); if (play) { e.preventDefault(); e.stopPropagation(); openVideo(+play.dataset.play); return; }
  const z = t.closest("[data-zoom]"); if (z) { e.preventDefault(); e.stopPropagation(); zoom(z.dataset.zoom, z.dataset.cap || ""); return; }
  const cp = t.closest("[data-copy]"); if (cp) { e.preventDefault(); const txt = cp.dataset.copy; const done = () => { const o = cp.textContent; cp.textContent = "已复制"; setTimeout(() => cp.textContent = o, 1200); }; (navigator.clipboard?.writeText(txt) || Promise.reject()).then(done).catch(() => { const r = document.createRange(); const s = document.createElement("span"); s.textContent = txt; document.body.appendChild(s); r.selectNodeContents(s); getSelection().removeAllRanges(); getSelection().addRange(r); done(); setTimeout(() => s.remove(), 1500); }); return; }
  if (t.closest("[data-close]") || t.id === "modal" || t.id === "drawer-bg") { closeModal(); if (t.id === "drawer-bg" || t.closest("#drawer")) closeDrawer(); return; }
  const op = t.closest("[data-open]"); if (op && !t.closest("a")) { openFormat(+op.dataset.open); return; }
  const c = t.closest(".chip[data-k]"); if (c) { state[c.dataset.k] = c.dataset.v; saveState(); route(); return; }
  const s = t.closest("[data-sort]"); if (s) { adSort = s.dataset.sort; renderAds(); return; }
  const dl = t.closest("[data-doc]"); if (dl) { e.preventDefault(); renderDocs(+dl.dataset.doc); return; }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!$("#modal").hidden) closeModal(); else closeDrawer(); }
  if (e.key === "Enter" && e.target.matches("[data-open],[data-zoom]")) e.target.click();
  if (current && $("#modal").hidden && (e.key === "ArrowRight" || e.key === "ArrowLeft") && !e.target.matches("input")) {
    const i = DATA.indexOf(current) + (e.key === "ArrowRight" ? 1 : -1); if (DATA[i]) openFormat(DATA[i].n);
  }
});

/* ---------- 启动 ---------- */
(async () => {
  try {
    [DATA, DOCS] = await Promise.all([fetch("data/formats.json").then(r => r.json()), fetch("data/docs.json").then(r => r.json())]);
  } catch (e) { app.innerHTML = `<p class="loading">数据加载失败。若直接双击打开本地文件，请改用本地服务器（例如 <code>python3 -m http.server</code>）或访问 GitHub Pages 链接。</p>`; return; }
  ADS = DATA.flatMap(d => d.lib.map(r => ({ ...r, d })));
  FRAMES = DATA.flatMap(d => d.ex.map((src, i) => ({ src, i, d })));
  $("#foot-right").textContent = `${DATA.length} 格式 · ${FRAMES.length} 截图 · ${ADS.length} 实投样本 · ${DOCS.length} 文档`;
  const repo = document.documentElement.dataset.repo; if (repo) { const g = $("#gh-link"); g.href = repo; g.hidden = false; }
  route();
})();
})();
