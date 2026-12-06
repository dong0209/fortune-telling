// 平台介面（settings.js 的純函式）：繁簡轉換、設定存取與預設值、節氣背景選擇
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { FT } from "./platform.mjs";
const require = createRequire(import.meta.url);
const { Solar } = require("lunar-javascript");
const ZH = require("../docs/assets/vendor/zh-chars.js");
const U = require("../docs/assets/hub/settings.js");
void FT;

test("繁簡對照表：字對字、兩個方向各 2500 字以上、長度對齊", () => {
  for (const dir of ["t2s", "s2t"]) {
    const [a, b] = ZH[dir];
    assert.equal(a.length, b.length, dir + " 兩串長度要一致");
    assert.ok(a.length >= 2500, dir + " 字數 " + a.length);
  }
});

test("繁轉簡：常見字", () => {
  assert.equal(U.toSimp("萬象羅盤", ZH), "万象罗盘");
  assert.equal(U.toSimp("設定・介面語言・繁體", ZH), "设定・介面语言・繁体");
  assert.equal(U.toSimp("紫微斗數 八字排盤 農民曆", ZH), "紫微斗数 八字排盘 农民历");
  assert.equal(U.toSimp("今日運勢：財運、愛情、事業", ZH), "今日运势：财运、爱情、事业");
  // 英文、數字、標點不動；沒有要轉的字時回傳原字串
  assert.equal(U.toSimp("ABC 123，。", ZH), "ABC 123，。");
});

test("繁轉簡：命理用字保留（乾卦不轉成干）", () => {
  assert.equal(U.toSimp("乾為天", ZH), "乾为天");
  assert.equal(U.toSimp("天干地支", ZH), "天干地支");
});

test("簡轉繁：一對多取常用字，並用台灣字形", () => {
  assert.equal(U.toTrad("发财", ZH), "發財");      // 发→發（不是髮）
  assert.equal(U.toTrad("后来", ZH), "後來");      // 后→後（不是皇后的后）
  assert.equal(U.toTrad("这里", ZH), "這裡");      // 里→裏→台灣字形「裡」
  assert.equal(U.toTrad("为什么", ZH), "為什麼");  // 为→爲→台灣字形「為」；么→麼
  assert.equal(U.toTrad("干支 丑时 北斗 吉凶 占卜 台湾", ZH), "干支 丑時 北斗 吉凶 占卜 台灣");
});

test("繁簡轉換往返：常用詞轉簡再轉繁回到原文", () => {
  for (const s of ["命盤設定", "流年運勢", "顏色與字型", "節氣背景", "分享圖片"]) assert.equal(U.toTrad(U.toSimp(s, ZH), ZH), s);
});

function memStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}

test("設定：預設值", () => {
  const S = U.createStore(memStore());
  const a = S.all();
  assert.deepEqual(a, U.DEFAULTS);
  assert.equal(S.get("theme"), "gold");
  assert.equal(S.get("bg"), "auto");
  assert.equal(S.get("lang"), "hant");
  assert.equal(S.get("toolbar"), true);
});

test("設定：存取、存在 wanxiang.settings、驗證", () => {
  const mem = memStore(), S = U.createStore(mem);
  S.set("theme", "jade");
  S.set("fontSize", "xl");
  S.set("lang", "hans");
  assert.equal(S.get("theme"), "jade");
  assert.equal(JSON.parse(mem.getItem("wanxiang.settings")).fontSize, "xl");
  // 另開一個 store 讀同一份資料
  assert.equal(U.createStore(mem).get("lang"), "hans");
  // 不合法的值回到預設
  assert.equal(S.set("theme", "neon"), "gold");
  assert.equal(S.set("fontSize", "huge"), "m");
  assert.equal(S.set("bgTerm", "nope"), "lichun");
  assert.equal(S.set("lang", "ja"), "hant");
  assert.throws(() => S.set("unknownKey", 1));
  // 署名最多 10 字（以字元計，含罕用字）
  assert.equal(S.set("sigText", "  一二三四五六七八九十十一  "), "一二三四五六七八九十");
  assert.equal(S.set("sigText", "𠀋𠀋𠀋𠀋𠀋𠀋𠀋𠀋𠀋𠀋𠀋"), "𠀋".repeat(10));
  // LOGO 只收 data:image/png|jpeg|webp，且有大小上限
  assert.equal(S.set("sigLogo", "https://example.com/a.png"), "");
  assert.equal(S.set("sigLogo", "data:image/svg+xml;base64,PHN2Zz4="), "");
  assert.equal(S.set("sigLogo", "data:image/png;base64,iVBORw0KGgo="), "data:image/png;base64,iVBORw0KGgo=");
  assert.equal(S.set("sigLogo", "data:image/png;base64," + "A".repeat(U.MAX_LOGO)), "");
  assert.equal(S.set("toolbar", false), false);
  // 損壞的 JSON 回到預設
  mem.setItem("wanxiang.settings", "{bad json");
  assert.deepEqual(U.createStore(mem).all(), U.DEFAULTS);
  S.reset();
  assert.equal(mem.getItem("wanxiang.settings"), null);
});

// 節氣日期參考：香港天文台《二十四節氣》與中央氣象署天文日曆（2024 立春 2/4、2025 冬至 12/21、2026 夏至 6/21、2026 大雪 12/7、2026 小寒 1/5）
const d = (s) => { const [y, m, dd] = s.split("-").map(Number); return new Date(y, m - 1, dd); };
test("節氣背景：給日期回傳節氣 key（節氣當天算新節氣）", () => {
  assert.equal(U.termKey(d("2024-02-03"), Solar), "dahan");
  assert.equal(U.termKey(d("2024-02-04"), Solar), "lichun");
  assert.equal(U.termKey(d("2025-12-20"), Solar), "daxue");
  assert.equal(U.termKey(d("2025-12-21"), Solar), "dongzhi");
  assert.equal(U.termKey(d("2026-01-04"), Solar), "dongzhi");
  assert.equal(U.termKey(d("2026-01-05"), Solar), "xiaohan");
  assert.equal(U.termKey(d("2026-06-21"), Solar), "xiazhi");
  assert.equal(U.termKey(d("2026-12-06"), Solar), "xiaoxue");
  assert.equal(U.termKey(d("2026-12-07"), Solar), "daxue");
});

test("節氣背景：一年內 24 個節氣都會出現，順序正確", () => {
  const keys = U.terms().map((t) => t.key), seen = [];
  for (let t = d("2026-02-04").getTime(); t < d("2027-02-04").getTime(); t += 864e5) {
    const k = U.termKey(new Date(t), Solar);
    if (seen[seen.length - 1] !== k) seen.push(k);
  }
  assert.deepEqual(seen, keys);
});

test("背景 SVG：每個節氣與四組主題背景都有不同的圖", () => {
  const keys = U.terms().map((t) => t.key).concat(Object.keys(U.THEME_BG));
  assert.equal(keys.length, 28);
  const set = new Set();
  for (const k of keys) {
    const s = U.bgSVG(k);
    assert.ok(s.startsWith("<svg") && s.endsWith("</svg>"), k);
    assert.ok(!/NaN|undefined/.test(s), k + " 不能有 NaN／undefined");
    set.add(s);
  }
  assert.equal(set.size, 28);
  assert.equal(U.bgSVG("nope"), null);
  assert.match(U.bgURL("lichun"), /^url\("data:image\/svg\+xml;charset=utf-8,/);
});
