// 內容資料檔（docs/assets/data/*.js）的格式檢查：檔案存在才檢查，缺檔時網站會顯示「準備中」
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const path = (n) => new URL(`../docs/assets/data/${n}.js`, import.meta.url);
function load(n) { if (!existsSync(path(n))) return null; require(path(n).pathname.replace(/^\/([A-Za-z]:)/, "$1")); return globalThis.FT_DATA || {}; }
const nonEmpty = (s) => typeof s === "string" && s.trim().length > 0;
const SIMPLIFIED = /[们这说时会对为东车门开关发书问边处见长马鸟鱼]/;

test("塔羅：78 張，大牌 22、四花色各 14，正逆位五個面向都有文字", { skip: !existsSync(path("tarot")) }, () => {
  const T = load("tarot").tarot;
  assert.equal(T.length, 78);
  assert.equal(new Set(T.map((c) => c.id)).size, 78);
  assert.equal(T.filter((c) => c.arcana === "major").length, 22);
  for (const s of ["wands", "cups", "swords", "pentacles"]) assert.equal(T.filter((c) => c.suit === s).length, 14, s);
  for (const c of T) {
    assert.ok(nonEmpty(c.name) && nonEmpty(c.en), c.id);
    assert.ok(c.kw.up.length && c.kw.rev.length, c.id);
    for (const side of ["up", "rev"]) assert.equal(new Set(c.kw[side]).size, c.kw[side].length, `${c.id} 關鍵字重複`);
    for (const side of ["up", "rev"]) assert.ok(!/^(提醒|建議)：/.test(c[side].advice), `${c.id} 建議前面多了前綴（畫面已有「建議：」）`);
    for (const side of ["up", "rev"]) for (const k of ["general", "love", "career", "money", "advice"]) assert.ok(nonEmpty(c[side][k]), `${c.id} ${side}.${k}`);
    assert.ok(!SIMPLIFIED.test(JSON.stringify(c)), `${c.id} 有簡體字`);
  }
});

test("雷諾曼：36 張、編號 1–36", { skip: !existsSync(path("lenormand")) }, () => {
  const L = load("lenormand").lenormand;
  assert.equal(L.length, 36);
  assert.deepEqual(L.map((c) => c.no), Array.from({ length: 36 }, (_, i) => i + 1));
  for (const c of L) for (const k of ["name", "en", "meaning", "love", "career", "combo"]) assert.ok(nonEmpty(c[k]), `${c.no} ${k}`);
});

test("盧恩：24 個符文", { skip: !existsSync(path("runes")) }, () => {
  const R = load("runes").runes;
  assert.equal(R.length, 24);
  for (const r of R) { assert.ok(nonEmpty(r.name) && nonEmpty(r.glyph) && nonEmpty(r.up) && nonEmpty(r.advice), r.name); if (r.reversible) assert.ok(nonEmpty(r.rev), `${r.name} 可逆位卻沒有逆位解釋`); }
});

test("解夢：至少 200 條，每條三種解法", { skip: !existsSync(path("dreams")) }, () => {
  const D = load("dreams").dreams;
  assert.ok(D.length >= 200, `只有 ${D.length} 條`);
  for (const d of D) for (const k of ["k", "cat", "good", "bad", "psy"]) assert.ok(nonEmpty(d[k]), `${d.k} ${k}`);
});

test("星座與每日句庫", { skip: !existsSync(path("zodiac")) }, () => {
  const Z = load("zodiac");
  assert.equal(Z.zodiac.length, 12);
  const keys = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
  assert.deepEqual(Z.zodiac.map((z) => z.key), keys);
  for (const c of ["love", "career", "money", "health", "general"]) assert.ok(Z.zodiacTips[c].length >= 10, c);
});

test("生肖：12 個，地支子到亥", { skip: !existsSync(path("shengxiao")) }, () => {
  const S = load("shengxiao").shengxiao;
  assert.deepEqual(S.map((x) => x.zhi).join(""), "子丑寅卯辰巳午未申酉戌亥");
});

test("籤詩：有來源、籤號連續、每首四句", { skip: !existsSync(path("lots")) }, () => {
  const L = load("lots").lots;
  assert.ok(Array.isArray(L.source) && L.source.length >= 2, "需要至少兩個來源");
  L.items.forEach((x, i) => { assert.equal(x.no, i + 1); assert.equal(x.poem.length, 4, `第 ${x.no} 籤`); });
});
