// 手機版排版：檢查 CSS 有窄螢幕規則（紫微精簡盤、共用表格、設定頁色票）與紫微 JS 的手機元件
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../docs/" + p, import.meta.url), "utf8");

/* 取出某個 @media (max-width:Npx) 區塊（含巢狀大括號）的內容；找不到回傳空字串 */
function mediaBlocks(css, maxWidth) {
  const out = [];
  const re = new RegExp("@media\\s*\\(max-width:\\s*" + maxWidth + "px\\)\\s*\\{", "g");
  let m;
  while ((m = re.exec(css))) {
    let depth = 1, i = re.lastIndex;
    for (; i < css.length && depth; i++) { if (css[i] === "{") depth++; else if (css[i] === "}") depth--; }
    out.push(css.slice(re.lastIndex, i - 1));
  }
  return out.join("\n");
}

test("紫微：桌機盤保留 700px 最小寬度，≤640px 取消並改精簡盤", () => {
  const css = read("assets/hub/ziwei.css");
  assert.match(css, /\.zw-board\{[^}]*min-width:700px/, "桌機版盤面最小寬度要保留");
  const m = mediaBlocks(css, 640);
  assert.ok(m, "ziwei.css 要有 @media (max-width:640px)");
  assert.match(m, /\.zw-board\{[^}]*min-width:0/, "窄螢幕要取消盤面最小寬度");
  assert.match(m, /\.zw-minor \.zw-s:not\(\.zw-hua\)\{display:none\}/, "輔星只留帶四化的");
  assert.match(m, /\.zw-mdetail\{display:block/, "窄螢幕要顯示完整星曜區");
  assert.match(css, /\.zw-mdetail\{display:none\}/, "桌機版隱藏完整星曜區");
  // 字級不低於 10px
  for (const fs of m.matchAll(/font-size:([\d.]+)px/g)) assert.ok(+fs[1] >= 10, "手機字級 " + fs[1] + "px 太小");
});

test("紫微 JS：星曜加 zw-hua 標記、盤下方有完整星曜區且不進分享圖", () => {
  const js = read("assets/hub/mods-ziwei.js");
  assert.match(js, /zw-hua/);
  assert.match(js, /id="zwDetail"/);
  assert.match(js, /zw-mdetail wx-noshot/);
  assert.match(js, /function drawDetail\(/);
});

test("共用：手機表格縮小留白、設定頁色票的隱藏 input 不撐寬頁面", () => {
  const hub = mediaBlocks(read("assets/hub/hub.css"), 640);
  assert.match(hub, /th,td\{padding:/);
  assert.match(hub, /\.tscroll\{/);
  const ui = read("assets/hub/ui.css");
  assert.match(ui, /\.wx-swatch,\.wx-opt\{position:relative\}/);
  assert.match(ui, /\.wx-swatch input,\.wx-opt input\{[^}]*width:1px/);
});

test("寬表格都包在 .tscroll 裡（局部捲動，不讓整頁左右捲）", () => {
  const files = ["mods-astro.js", "mods-bazi.js", "mods-calendar.js", "mods-cases.js", "mods-charts.js", "mods-crm.js",
    "mods-life.js", "mods-research.js", "mods-shushu.js", "mods-west2.js", "mods-ziwei.js"];
  for (const f of files) {
    const js = read("assets/hub/" + f);
    for (const m of js.matchAll(/<table/g)) {
      const before = js.slice(Math.max(0, m.index - 400), m.index);
      // 巢狀在 <details> 子表（父表已在 tscroll 內）也算
      assert.ok(/tscroll|<summary/.test(before), f + " 有未包 .tscroll 的表格（位置 " + m.index + "）");
    }
  }
});
