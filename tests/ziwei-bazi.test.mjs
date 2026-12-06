// 紫微斗數與八字進階：神煞查法、四柱反查、立太極宮名、格局 rule 引擎、iztro 一致性
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { FT } from "./platform.mjs";
const require = createRequire(import.meta.url);
require("../docs/assets/lib/shensha.js");
require("../docs/assets/lib/ziwei-ext.js");
const iztro = require("iztro");
const S = FT.shensha, Z = FT.ziwei, Bz = FT.bazi;

const P = (...gz) => gz.map((x) => ({ gan: x[0], zhi: x[1] }));
const hitPos = (res, name) => (res.items.find((i) => i.name === name) || { hits: [] }).hits.map((h) => h.pos).sort();

/* ---------------- 神煞 ---------------- */
test("神煞清單至少 25 個，每個都有查法說明", () => {
  assert.ok(S.LIST.length >= 25, `目前 ${S.LIST.length} 個`);
  for (const x of S.LIST) assert.ok(x.rule && x.rule.length > 10 && x.plain, x.name);
  assert.equal(new Set(S.LIST.map((x) => x.key)).size, S.LIST.length, "key 不可重複");
});

test("神煞：2000-01-01 午時（己卯 丙子 戊午 戊午）逐項依口訣手算", () => {
  const B = Bz.chart({ y: 2000, m: 1, d: 1, hh: 12, mm: 0, gender: "男" });
  assert.deepEqual(B.pillars.map((p) => p.gan + p.zhi), ["己卯", "丙子", "戊午", "戊午"]);
  const r = S.compute(B.pillars);
  assert.deepEqual(hitPos(r, "天乙貴人"), [1], "年干己見子申 → 月支子");
  assert.deepEqual(hitPos(r, "羊刃"), [2, 3], "戊刃在午 → 日支、時支");
  assert.deepEqual(hitPos(r, "飛刃"), [1], "戊刃午，沖午為子");
  assert.deepEqual(hitPos(r, "桃花（咸池）"), [0, 1], "年支卯（亥卯未）見子；日支午（寅午戌）見卯");
  assert.deepEqual(hitPos(r, "將星"), [3], "日支午見午（時支），不算日支自己");
  assert.deepEqual(hitPos(r, "災煞"), [1], "日支午（寅午戌）見子");
  assert.deepEqual(hitPos(r, "紅鸞"), [1], "卯年紅鸞在子");
  assert.deepEqual(hitPos(r, "天喜"), [2, 3], "卯年天喜在午");
  assert.deepEqual(hitPos(r, "孤鸞煞"), [2], "戊午日為孤鸞日");
  assert.deepEqual(hitPos(r, "空亡"), [1], "戊午在甲寅旬，子丑空 → 月支子");
  assert.deepEqual(hitPos(r, "驛馬"), [], "卯年馬在巳、午日馬在申，都沒有");
  assert.deepEqual(hitPos(r, "天德貴人"), [], "子月天德在巳");
});

test("神煞：各類查法舉例", () => {
  // 天德：寅月見丁；月德：寅午戌月見丙
  assert.deepEqual(hitPos(S.compute(P("丁卯", "壬寅", "甲子", "乙亥")), "天德貴人"), [0]);
  assert.deepEqual(hitPos(S.compute(P("丙午", "甲午", "甲子", "乙亥")), "月德貴人"), [0]);
  // 天德合：寅月見壬
  assert.deepEqual(hitPos(S.compute(P("丁卯", "壬寅", "甲子", "乙亥")), "天德合"), [1]);
  // 魁罡：日柱庚辰
  assert.deepEqual(hitPos(S.compute(P("甲子", "丙寅", "庚辰", "丙子")), "魁罡"), [2]);
  // 驛馬：申年（申子辰）馬在寅
  assert.deepEqual(hitPos(S.compute(P("壬申", "辛亥", "甲子", "丙寅")), "驛馬"), [3]);
  // 華蓋：午年（寅午戌）見戌
  assert.deepEqual(hitPos(S.compute(P("庚午", "戊子", "丙戌", "己亥")), "華蓋"), [2]);
  // 文昌：日干甲見巳；祿神：甲祿在寅；金輿：甲見辰
  const r = S.compute(P("癸巳", "甲寅", "甲辰", "己巳"));
  assert.deepEqual(hitPos(r, "文昌貴人"), [0, 3]);
  assert.deepEqual(hitPos(r, "祿神"), [1]);
  assert.deepEqual(hitPos(r, "金輿"), [2]);
  // 天赦：春季（寅月）戊寅日
  assert.deepEqual(hitPos(S.compute(P("甲子", "丙寅", "戊寅", "甲寅")), "天赦"), [2]);
  // 孤辰寡宿：子年孤辰寅、寡宿戌
  const g = S.compute(P("甲子", "丙寅", "壬戌", "庚子"));
  assert.deepEqual(hitPos(g, "孤辰"), [1]);
  assert.deepEqual(hitPos(g, "寡宿"), [2]);
  // 劫煞：子年（申子辰）見巳；亡神：見亥
  const j = S.compute(P("甲子", "己巳", "丁亥", "庚子"));
  assert.ok(hitPos(j, "劫煞").includes(1));
  assert.ok(hitPos(j, "亡神").includes(2));
  // 旬空：甲子旬戌亥空
  assert.deepEqual(S.xunkong("甲子"), ["戌", "亥"]);
  assert.deepEqual(S.xunkong("甲寅"), ["子", "丑"]);
  assert.deepEqual(S.xunkong("癸亥"), ["子", "丑"]);
});

test("神煞：時辰不詳時不在時柱標神煞，也不用時柱當查法基準", () => {
  const p = P("己卯", "丙子", "戊午", "戊午");p[3].unknown = true;
  const r = S.compute(p);
  assert.equal(r.byPillar[3].length, 0);
  assert.deepEqual(hitPos(r, "羊刃"), [2]);
});

test("神煞：流年干支帶到的神煞", () => {
  const p = P("己卯", "丙子", "戊午", "戊午");
  const names = S.forGz(p, "壬子").map((x) => x.name);
  assert.ok(names.includes("天乙貴人") && names.includes("飛刃") && names.includes("空亡"), names.join("、"));
});

/* ---------------- 稱骨 ---------------- */
test("稱骨：重量查表與加總（內部一致性：最輕二兩一錢、最重不超過七兩二錢）", () => {
  const c = S.chenggu("甲子", 1, 1, "子");
  assert.equal(c.qian, 12 + 6 + 5 + 16);
  assert.equal(c.text, "三兩九錢");
  assert.equal(S.chenggu("己巳", 5, 1, "丑").qian, 21);
  assert.equal(S.fmtWeight(21), "二兩一錢");
  assert.equal(S.fmtWeight(70), "七兩");
  assert.equal(S.chenggu("甲子", 1, 31, "子"), null);
});

/* ---------------- 四柱反查 ---------------- */
test("四柱反查：2000-01-01 午時反查回來要包含該日期", () => {
  const r = Bz.reverse(["己卯", "丙子", "戊午", "戊午"]);
  assert.ok(r.list.some((x) => x.date === "2000-01-01" && x.zhi === "午"), JSON.stringify(r.list));
  for (const x of r.list) assert.ok(x.date >= "1800-01-01" && x.date <= "2100-12-31");
});

test("四柱反查：隨機日期正推再反查，一定找得回來", () => {
  const cases = [[1801, 2, 20, 9], [1850, 3, 15, 8], [1911, 10, 10, 14], [1949, 12, 31, 3], [1984, 2, 4, 20], [2024, 6, 21, 0], [2088, 11, 30, 22], [2100, 12, 1, 16]];
  for (const [y, m, d, hh] of cases) {
    const B = Bz.chart({ y, m, d, hh, mm: 30, gender: "男" });
    const gz = B.pillars.map((p) => p.gan + p.zhi);
    const r = Bz.reverse(gz);
    const ymd = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    assert.ok(r.list.some((x) => x.date === ymd && x.zhi === gz[3][1]), `${ymd} ${gz.join(" ")} → ${JSON.stringify(r.list)}`);
  }
});

test("四柱反查：只給三柱會合併同一天；不合五虎遁、五鼠遁的組合直接說明", () => {
  const r = Bz.reverse(["己卯", "丙子", "戊午"]);
  const day = r.list.find((x) => x.date === "2000-01-01");
  assert.ok(day && day.hours.length >= 12);
  assert.equal(Bz.reverse(["甲子", "甲寅", "戊辰", "庚申"]).list.length, 0);
  assert.match(Bz.reverse(["甲子", "甲寅", "戊辰"]).note, /五虎遁/);
  // 戊日：早子時壬子；晚子時（日柱算當日時）時柱用次日己日的子時＝甲子。丙子兩者都不是
  assert.match(Bz.reverse(["甲子", "丙寅", "戊辰", "丙子"]).note, /五鼠遁/);
  assert.throws(() => Bz.reverse(["甲丑", "丙寅", "戊辰"]), /六十甲子/);
});

test("四柱反查：晚子時的時干依設定處理（日柱算當日時，戊日也有甲子時；換日時則沒有）", () => {
  // 2000-01-01 23:30：日柱戊午（當日）、時柱甲子（次日己未日的子時）
  const B = Bz.chart({ y: 2000, m: 1, d: 1, hh: 23, mm: 30, gender: "男" });
  const gz = B.pillars.map((p) => p.gan + p.zhi);
  assert.deepEqual(gz.slice(2), ["戊午", "甲子"]);
  const r = Bz.reverse(gz);
  assert.equal(r.note, "");
  assert.ok(r.list.some((x) => x.date === "2000-01-01" && x.label === "晚子時"), JSON.stringify(r.list));
  const r1 = Bz.reverse(gz, { ziSect: 1 });
  assert.equal(r1.list.length, 0);
  assert.match(r1.note, /晚子時/);
  // 換日設定下，同一時刻的四柱（日柱己未）反查得到 2000-01-01 晚子時
  const B1 = Bz.chart({ y: 2000, m: 1, d: 1, hh: 23, mm: 30, gender: "男" }, { ziSect: 1 });
  const g1 = B1.pillars.map((p) => p.gan + p.zhi);
  assert.equal(g1[2], "己未");
  assert.ok(Bz.reverse(g1, { ziSect: 1 }).list.some((x) => x.date === "2000-01-01" && x.label === "晚子時"));
});

/* ---------------- 八字進階欄位 ---------------- */
test("八字：舊呼叫方式不變；晚子時換日、起運精確到時辰為選項", () => {
  const n = { y: 2000, m: 1, d: 1, hh: 23, mm: 30, gender: "女" };
  const a = Bz.chart(n), b = Bz.chart(n, { ziSect: 1, yunSect: 2 });
  assert.equal(a.pillars[2].gan + a.pillars[2].zhi, "戊午", "預設晚子時日柱算當日");
  assert.equal(b.pillars[2].gan + b.pillars[2].zhi, "己未", "設定換日後日柱為次日");
  assert.equal(a.pillars[3].gan + a.pillars[3].zhi, b.pillars[3].gan + b.pillars[3].zhi, "時柱相同");
  assert.equal(a.yunSect, 1);assert.equal(b.yunSect, 2);
  assert.ok(a.ws.total >= 0 && a.ws.total <= 100 && a.ws.ling.score <= 40 && a.ws.di.score <= 30 && a.ws.shi.score <= 30);
});

test("八字：十神由來與流月", () => {
  assert.equal(Bz.shishen("戊", "丙").name, "偏印");
  assert.equal(Bz.shishen("戊", "丁").name, "正印");
  assert.equal(Bz.shishen("甲", "庚").name, "七殺");
  assert.equal(Bz.shishen("甲", "辛").name, "正官");
  assert.equal(Bz.shishen("甲", "乙").name, "劫財");
  const B = Bz.chart({ y: 2000, m: 1, d: 1, hh: 12, mm: 0, gender: "男" });
  const lm = Bz.liuyue(B, 2026);
  assert.equal(lm.length, 12);
  // 2026 丙午年：五虎遁丙辛之歲尋庚上 → 寅月庚寅，依序到丑月辛丑
  assert.equal(lm[0].gz, "庚寅");assert.equal(lm[11].gz, "辛丑");
  assert.ok(lm[0].start.startsWith("2026-02-0"));
});

/* ---------------- 紫微：立太極與宮名 ---------------- */
function fakeChart(soulIdx, starMap = {}, extra = {}) {
  const ZHI = "子丑寅卯辰巳午未申酉戌亥";
  const palaces = [];
  for (let i = 0; i < 12; i++) {
    const stars = (starMap[i] || []).map((s) => (typeof s === "string" ? { name: s, cat: Z.STAR_WX[s] && ["紫微", "天機", "太陽", "武曲", "天同", "廉貞", "天府", "太陰", "貪狼", "巨門", "天相", "天梁", "七殺", "破軍"].includes(s) ? "major" : "minor", brightness: "" } : s));
    palaces.push({ idx: i, branch: ZHI[(i + 2) % 12], stem: "甲", name: Z.nameFrom(soulIdx, i), stars });
  }
  return Object.assign({ palaces, yearGan: "甲", soulIdx, bodyIdx: soulIdx }, extra);
}

test("立太極：以父母宮為太極，命宮讀作「父之兄」、福德讀作「父之父」、兄弟讀作「父之夫」", () => {
  const C = fakeChart(11); // 命宮在丑（idx 11），父母在寅（idx 0）
  assert.equal(C.palaces[0].name, "父母");
  assert.equal(C.palaces[10].name, "兄弟");
  const t = Z.taijiNames(C, 0);
  assert.equal(t[0], "父之命");
  assert.equal(t[11], "父之兄");
  assert.equal(t[1], "父之父");
  assert.equal(t[10], "父之夫");
});

test("立太極：以夫妻宮為太極，官祿為「夫之遷」、子女為「夫之兄」；以命宮為太極時就是原宮名", () => {
  const C = fakeChart(4);
  const fu = C.palaces.findIndex((p) => p.name === "夫妻");
  const t = Z.taijiNames(C, fu);
  assert.equal(t[C.palaces.findIndex((p) => p.name === "官祿")], "夫之遷");
  assert.equal(t[C.palaces.findIndex((p) => p.name === "子女")], "夫之兄");
  assert.deepEqual(Z.taijiNames(C, 4), C.palaces.map((p) => p.name));
  // 雙胞胎（以兄弟宮為命）與運限都是同一套轉法
  assert.deepEqual(Z.rotateNames(3)[3], "命宮");
  assert.deepEqual(Z.rotateNames(3)[2], "兄弟");
  assert.deepEqual(Z.sanfang(0), [0, 4, 8, 6]);
});

/* ---------------- 紫微：格局 rule 引擎（手動構造盤） ---------------- */
test("格局引擎：in / any / branch / opp / empty", () => {
  // 命宮 idx 0（寅）
  const C = fakeChart(0, { 0: ["紫微", "天府", "文昌"], 6: ["七殺"], 3: [] });
  assert.ok(Z.evalRule(C, { in: ["紫微", "天府"] }).ok);
  assert.ok(!Z.evalRule(C, { in: ["紫微", "天相"] }).ok);
  assert.ok(Z.evalRule(C, { any: ["天相", "文昌"] }).ok);
  assert.ok(!Z.evalRule(C, { any: ["天相", "文曲"] }).ok);
  assert.ok(Z.evalRule(C, { in: ["紫微"], branch: ["寅", "申"] }).ok);
  assert.ok(!Z.evalRule(C, { in: ["紫微"], branch: ["子"] }).ok);
  assert.ok(Z.evalRule(C, { opp: ["七殺"] }).ok);
  assert.ok(!Z.evalRule(C, { opp: ["破軍"] }).ok);
  assert.ok(!Z.evalRule(C, { empty: true }).ok);
  assert.ok(Z.evalRule(C, { empty: false }).ok);
  assert.ok(Z.evalRule(C, { palace: "兄弟", empty: true }).ok, "兄弟宮（idx 11）空宮");
  assert.deepEqual(Z.evalRule(C, { palace: "*", in: ["七殺"] }).palaces, [6]);
  assert.ok(Z.evalRule(C, { palace: "遷", in: ["七殺"] }).ok, "宮名可寫簡稱");
});

test("格局引擎：sfsz（三方四正）與 not", () => {
  // 命宮 idx 0，三方四正為 0、4、8、6
  const C = fakeChart(0, { 0: ["紫微"], 4: ["左輔"], 8: ["右弼"], 6: ["擎羊"], 1: ["文昌"] });
  assert.ok(Z.evalRule(C, { sfsz: ["左輔", "右弼"] }).ok);
  assert.ok(!Z.evalRule(C, { sfsz: ["左輔", "文昌"] }).ok, "文昌在鄰宮不算三方四正");
  assert.ok(Z.evalRule(C, { sfsz: { any: ["文昌", "右弼"] } }).ok);
  assert.ok(Z.evalRule(C, { sfsz: { min: 2, of: ["左輔", "右弼", "文昌"] } }).ok);
  assert.ok(!Z.evalRule(C, { sfsz: { min: 3, of: ["左輔", "右弼", "文昌"] } }).ok);
  assert.ok(!Z.evalRule(C, { in: ["紫微"], not: ["擎羊"] }).ok, "對宮擎羊破格");
  assert.ok(Z.evalRule(C, { in: ["紫微"], not: ["陀羅"] }).ok);
  assert.ok(!Z.evalRule(C, { in: ["紫微"], not: { opp: ["擎羊"] } }).ok, "not 也可寫子規則");
  assert.ok(Z.evalRule(C, { in: ["紫微"], not: { in: ["擎羊"] } }).ok);
});

test("格局引擎：flank（夾宮）", () => {
  const C = fakeChart(5, { 4: ["左輔", "擎羊"], 6: ["右弼", "陀羅"] });
  assert.ok(Z.evalRule(C, { flank: ["左輔", "右弼"] }).ok);
  assert.ok(Z.evalRule(C, { flank: ["右弼", "左輔"] }).ok, "左右順序不拘");
  assert.ok(!Z.evalRule(C, { flank: ["左輔", "擎羊"] }).ok, "兩顆在同一邊不算夾");
  assert.ok(Z.evalRule(C, { flank: [["文昌", "文曲"], ["擎羊", "陀羅"]] }).ok, "多組任一成立");
});

test("格局引擎：brightness、sihua、yearGan、or", () => {
  const C = fakeChart(0, {
    0: [{ name: "太陽", cat: "major", brightness: "廟", sihua: "祿" }, { name: "天馬", cat: "minor", brightness: "" }],
    4: [{ name: "天梁", cat: "major", brightness: "旺", sihua: "權" }],
    8: [{ name: "文昌", cat: "minor", brightness: "得", sihua: "科" }],
    1: [{ name: "天同", cat: "major", brightness: "平", sihua: "忌" }]
  }, { yearGan: "庚" });
  assert.ok(Z.evalRule(C, { brightness: { 太陽: ["廟", "旺"] } }).ok);
  assert.ok(!Z.evalRule(C, { brightness: { 太陽: ["陷"] } }).ok);
  assert.ok(!Z.evalRule(C, { brightness: { 紫微: ["廟"] } }).ok, "盤上沒有的星不成立");
  assert.ok(Z.evalRule(C, { sihua: ["祿", "權", "科"] }).ok, "三奇加會");
  assert.ok(Z.evalRule(C, { sihua: ["化祿", "化權"] }).ok, "可寫化祿");
  assert.ok(!Z.evalRule(C, { sihua: ["忌"] }).ok, "化忌在鄰宮，不在三方四正");
  assert.ok(Z.evalRule(C, { sihua: { in: ["祿"] } }).ok);
  assert.ok(!Z.evalRule(C, { sihua: { in: ["權"] } }).ok);
  assert.ok(Z.evalRule(C, { sihua: { star: { 天同: "忌" } } }).ok);
  assert.ok(Z.evalRule(C, { yearGan: ["甲", "庚"] }).ok);
  assert.ok(!Z.evalRule(C, { yearGan: ["乙"] }).ok);
  assert.ok(Z.evalRule(C, { in: ["天馬"], or: [{ in: ["祿存"] }, { sihua: { in: ["祿"] } }] }).ok, "祿馬交馳（化祿）");
  assert.ok(!Z.evalRule(C, { in: ["天馬"], or: [{ in: ["祿存"] }, { sihua: { in: ["權"] } }] }).ok);
  assert.ok(!Z.evalRule(C, null).ok);
});

test("內建格局：約 30 個以上、每個都有名稱條件與 rule，且 rule 都跑得動", () => {
  assert.ok(Z.BUILTIN_GEJU.length >= 30);
  const C = fakeChart(0, { 0: ["紫微", "天府"] });
  for (const g of Z.BUILTIN_GEJU) { assert.ok(g.name && g.cond && g.rule && g.plain, g.id); Z.evalRule(C, g.rule) }
  assert.ok(Z.matchGeju(C, Z.BUILTIN_GEJU).some((x) => x.name === "紫府同宮格"));
});

/* ---------------- 紫微：格局資料（docs/assets/data/geju.js）與引擎 ---------------- */
require("../docs/assets/data/geju.js");
const GEJU = globalThis.FT_DATA.geju;

test("格局資料：103 格；非 null 的 rule 全部通過語法檢查，null 只有 3 格", () => {
  assert.equal(GEJU.length, 103);
  const nulls = GEJU.filter((g) => !g.rule).map((g) => g.id).sort();
  assert.deepEqual(nulls, ["junzi-zaiye", "wengui-wenhua", "xingqiu-jiayin"]);
  for (const g of GEJU) {
    if (!g.rule) continue;
    assert.deepEqual(Z.validateRule(g.rule), [], `${g.id} ${g.name}`);
  }
  // 語法檢查本身要抓得到錯
  assert.ok(Z.validateRule({ inn: ["紫微"] }).length);
  assert.ok(Z.validateRule({ sihua: { 祿: "somewhere" } }).length);
  assert.ok(Z.validateRule({ in: ["紫薇"] }).length, "錯字星名");
  assert.ok(Z.validateRule({ brightness: { 太陽: ["亮"] } }).length);
});

test("格局資料：用真實命盤跑完全部 rule 不出錯，且有命中", () => {
  const R = Z.defaults();
  const births = [];
  for (let y = 1950; y < 2010; y += 7) for (const t of [0, 3, 6, 9, 12]) births.push([`${y}-${(y % 12) + 1}-${(y % 27) + 1}`, t, y % 2 ? "男" : "女"]);
  const seen = new Set();
  for (const [d, t, gd] of births) {
    const C = Z.build(Z.makeAstrolabe(iztro, { date: d, timeIndex: t, gender: gd }, R), R, { timeIndex: t });
    for (const g of Z.matchGeju(C, GEJU)) { seen.add(g.id); assert.ok(g.hit.length > 0) }
  }
  assert.ok(seen.size >= 10, `命中 ${seen.size} 種`);
  // 盤上的星名都要用 iztro 實際出現的寫法
  const C = Z.build(Z.makeAstrolabe(iztro, { date: "1990-8-16", timeIndex: 6, gender: "男" }, R), R, { timeIndex: 6 });
  const onBoard = new Set(C.palaces.flatMap((p) => p.stars.map((s) => s.name)));
  for (const s of Z.MAJOR.concat(Z.MINOR)) assert.ok(onBoard.has(s), s);
});

test("格局引擎：資料用到的新寫法（sihua 的 self／sfsz、any 分組）", () => {
  const byId = Object.fromEntries(GEJU.map((g) => [g.id, g]));
  const S = (name, extra = {}) => Object.assign({ name, cat: Z.MAJOR.includes(name) ? "major" : "minor", brightness: "" }, extra);
  // 雙祿守命：祿存在命宮，且生年化祿的星也在命宮
  let C = fakeChart(0, { 0: [S("祿存"), S("武曲", { sihua: "祿" })] });
  assert.ok(Z.evalRule(C, byId["shuanglu-shouming"].rule).ok);
  C = fakeChart(0, { 0: [S("祿存")], 4: [S("武曲", { sihua: "祿" })] });
  assert.ok(!Z.evalRule(C, byId["shuanglu-shouming"].rule).ok, "化祿在三合宮不算 self");
  assert.ok(Z.evalRule(C, byId["minglu-anlu"].rule).ok, "明祿暗祿：化祿在三方四正即可");
  // 羊陀夾忌：命宮有生年化忌、兩鄰擎羊陀羅（順序不拘）
  C = fakeChart(3, { 3: [S("太陽", { sihua: "忌" })], 2: [S("陀羅")], 4: [S("擎羊")] });
  assert.ok(Z.evalRule(C, byId["yangtuo-jiaji"].rule).ok);
  C = fakeChart(3, { 3: [S("太陽", { sihua: "權" })], 2: [S("陀羅")], 4: [S("擎羊")] });
  assert.ok(!Z.evalRule(C, byId["yangtuo-jiaji"].rule).ok);
  assert.ok(Z.evalRule(C, byId["yangtuo-jiaming"].rule).ok);
  // 忌暗同居：巨門坐命且化忌在命宮（化忌在別顆星也算，因為規則看的是本宮）
  C = fakeChart(0, { 0: [S("巨門", { sihua: "忌" })] });
  assert.ok(Z.evalRule(C, byId["ji-an-tongju"].rule).ok);
  C = fakeChart(0, { 0: [S("巨門")], 6: [S("天機", { sihua: "忌" })] });
  assert.ok(!Z.evalRule(C, byId["ji-an-tongju"].rule).ok, "化忌在對宮不算");
  // 科權祿拱：三化都在三方四正
  C = fakeChart(0, { 0: [S("天機", { sihua: "科" })], 4: [S("天梁", { sihua: "權" })], 8: [S("太陽", { sihua: "祿" })] });
  assert.ok(Z.evalRule(C, byId["kequanlu-gong"].rule).ok);
  C.palaces[8].stars = [];C.palaces[1].stars = [S("太陽", { sihua: "祿" })];
  assert.ok(!Z.evalRule(C, byId["kequanlu-gong"].rule).ok);
  assert.ok(Z.evalRule(C, byId["kequan-duigong"].rule).ok);
  // 坐貴向貴：命宮有魁或鉞（any 分組），且魁鉞都在三方四正
  C = fakeChart(0, { 0: [S("天鉞")], 6: [S("天魁")] });
  assert.ok(Z.evalRule(C, byId["zuogui-xianggui"].rule).ok);
  C = fakeChart(0, { 4: [S("天鉞")], 6: [S("天魁")] });
  assert.ok(!Z.evalRule(C, byId["zuogui-xianggui"].rule).ok, "命宮沒有魁鉞");
  // any 多組：每組都要有一顆
  C = fakeChart(0, { 0: [S("地空"), S("擎羊")] });
  assert.ok(Z.evalRule(C, { any: [["地空", "地劫"], ["擎羊"]] }).ok);
  assert.ok(!Z.evalRule(C, { any: [["地空", "地劫"], ["陀羅"]] }).ok);
  // 命無正曜／輔弼單守
  C = fakeChart(0, { 0: [S("左輔")] });
  assert.ok(Z.evalRule(C, byId["fubi-danshou"].rule).ok);
  assert.ok(Z.evalRule(C, byId["ming-wu-zhengyao"].rule).ok);
  // 日月反背（亮度只看廟旺陷）
  C = fakeChart(0, { 0: [S("太陽", { brightness: "陷" })], 6: [S("太陰", { brightness: "陷" })] });
  assert.ok(Z.evalRule(C, byId["riyue-fanbei"].rule).ok);
  assert.ok(!Z.evalRule(C, byId["riyue-bingming"].rule).ok);
  // 財帛、田宅等非命宮的格局
  C = fakeChart(0, { 8: [S("祿存")] });
  assert.equal(C.palaces[8].name, "財帛");
  assert.deepEqual(Z.evalRule(C, byId["lucun-shou-caizhai"].rule).palaces, [8]);
});

test("雙胞胎盤：以兄弟宮或遷移宮為命，星曜不動、宮名與大限重排", () => {
  const R = Z.defaults();
  const C = Z.build(Z.makeAstrolabe(iztro, { date: "1990-8-16", timeIndex: 6, gender: "男" }, R), R, { timeIndex: 6 });
  const sib = Z.twin(C, "sib"), qy = Z.twin(C, "qianyi");
  const brother = C.palaces.findIndex((p) => p.name === "兄弟"), qianyi = C.palaces.findIndex((p) => p.name === "遷移");
  assert.equal(sib.palaces[brother].name, "命宮");
  assert.equal(qy.palaces[qianyi].name, "命宮");
  assert.equal(sib.palaces[brother].decadal[0], C.fiveNum, "大限由新命宮起");
  assert.deepEqual(sib.palaces.map((p) => p.stars.length), C.palaces.map((p) => p.stars.length));
  assert.equal(C.palaces[C.soulIdx].name, "命宮", "原盤不受影響");
  assert.equal(Z.twin(C, ""), C);
});

/* ---------------- 紫微：與 iztro 一致性 ---------------- */
const BIRTHS = [["1990-8-16", 6, "男"], ["1985-3-2", 0, "女"], ["2001-11-23", 11, "男"], ["1972-6-30", 3, "女"], ["1960-1-28", 9, "男"]];

test("紫微：預設規則下，大限、小限、生年四化與 iztro 相同", () => {
  const R = Z.defaults();
  for (const [d, t, gd] of BIRTHS) {
    const a = Z.makeAstrolabe(iztro, { date: d, timeIndex: t, gender: gd }, R);
    const C = Z.build(a, R, { timeIndex: t });
    a.palaces.forEach((p, i) => {
      assert.deepEqual(C.palaces[i].decadal, p.decadal.range, `${d} 大限 ${p.name}`);
      assert.deepEqual(C.palaces[i].ages.slice(0, 10), p.ages.slice(0, 10), `${d} 小限 ${p.name}`);
      for (const s of p.majorStars.concat(p.minorStars)) {
        const mine = C.palaces[i].stars.find((x) => x.name === s.name);
        assert.equal(mine.sihua || "", s.mutagen || "", `${d} ${s.name} 四化`);
      }
    });
    assert.equal(C.palaces[C.soulIdx].name, "命宮");
  }
});

test("紫微：四化表流派切換會同時改 iztro 設定與本站計算（庚年天同化科、太陰化忌）", () => {
  const R = Object.assign(Z.defaults(), { sihuaGeng: "tongYin" });
  const a = Z.makeAstrolabe(iztro, { date: "1990-8-16", timeIndex: 6, gender: "男" }, R);
  const C = Z.build(a, R, { timeIndex: 6 });
  assert.equal(Z.findStar(C, "天同").star.sihua, "科");
  assert.equal(Z.findStar(C, "太陰").star.sihua, "忌");
  const iz = a.palaces.flatMap((p) => p.majorStars).find((s) => s.name === "天同");
  assert.equal(iz.mutagen, "科", "iztro 也套用了同一張四化表");
  Z.makeAstrolabe(iztro, { date: "1990-8-16", timeIndex: 6, gender: "男" }, Z.defaults()); // 還原 iztro 全域設定
});

test("紫微：自化標記與飛化一致（離心＝本宮宮干化本宮星；向心＝對宮宮干化入）", () => {
  const R = Z.defaults();
  for (const [d, t, gd] of BIRTHS) {
    const C = Z.build(Z.makeAstrolabe(iztro, { date: d, timeIndex: t, gender: gd }, R), R, { timeIndex: t });
    C.palaces.forEach((p) => {
      assert.equal(p.fly.length, 4);
      for (const f of p.fly) {
        if (f.to === p.idx) assert.ok(p.selfOut.some((x) => x.star === f.star && x.hua === f.hua));
        if (f.to === (p.idx + 6) % 12) assert.ok(C.palaces[f.to].selfIn.some((x) => x.star === f.star && x.from === p.idx));
      }
    });
  }
});

test("紫微：運限層（流年命宮在流年地支、宮名由該宮起命宮）", () => {
  const R = Z.defaults();
  const a = Z.makeAstrolabe(iztro, { date: "1990-8-16", timeIndex: 6, gender: "男" }, R);
  const C = Z.build(a, R, { timeIndex: 6 });
  const h = a.horoscope("2026-12-6", 3);
  const y = Z.layer(C, h, "yearly");
  assert.equal(C.palaces[y.idx].branch, "午");
  assert.equal(y.names[y.idx], "命宮");
  assert.equal(y.sihua.length, 4);
  const dc = Z.layer(C, h, "decadal");
  assert.equal(dc.idx, h.decadal.index, "大限與 iztro 相同");
  assert.equal(Z.layer(C, h, "age").idx, h.age.index, "小限與 iztro 相同");
});

test("四柱反查：甲子 丙寅 戊辰 庚申 查得到，且每筆正推回去四柱都相同（內部一致性）", () => {
  const gz = ["甲子", "丙寅", "戊辰", "庚申"];
  const r = Bz.reverse(gz);
  assert.equal(r.note, "");
  assert.ok(r.list.length >= 1);
  assert.ok(r.list.some((x) => x.date === "1924-02-19" && x.zhi === "申"), JSON.stringify(r.list));
  for (const x of r.list) {
    const [y, m, d] = x.date.split("-").map(Number);
    const B = Bz.chart({ y, m, d, hh: 16, mm: 0, gender: "男" });
    assert.deepEqual(B.pillars.map((p) => p.gan + p.zhi), gz, x.date);
  }
});

test("紫微：運限各層的運限命宮都落在該層的宮位，運限柱干支與 iztro 相同", () => {
  const R = Z.defaults();
  const a = Z.makeAstrolabe(iztro, { date: "1984-2-4", timeIndex: 4, gender: "男" }, R);
  const C = Z.build(a, R, { timeIndex: 4 });
  const h = a.horoscope("2026-12-6", 9);
  for (const lv of ["decadal", "age", "yearly", "monthly", "daily", "hourly"]) {
    const L = Z.layer(C, h, lv);
    assert.ok(L && !L.none, lv);
    assert.equal(L.names[L.idx], "命宮", lv);
    assert.equal(L.gz, h[lv].heavenlyStem + h[lv].earthlyBranch, lv);
    assert.equal(L.sihua.length, 4, lv);
    assert.deepEqual(L.sihua.map((x) => x.star), C.table[L.stem], lv);
  }
});

test("紫微：天地人盤（地盤以身宮、人盤以福德宮為命宮重排）", () => {
  const R = Z.defaults();
  const input = { date: "1985-3-2", timeIndex: 3, gender: "女" };
  const T = Z.build(Z.makeAstrolabe(iztro, input, R, "heaven"), R, { timeIndex: 3 });
  const E = Z.build(Z.makeAstrolabe(iztro, input, R, "earth"), R, { timeIndex: 3 });
  const H = Z.build(Z.makeAstrolabe(iztro, input, R, "human"), R, { timeIndex: 3 });
  const fude = T.palaces.find((p) => p.name === "福德");
  assert.equal(E.palaces[E.soulIdx].branch, T.palaces[T.bodyIdx].branch, "地盤命宮＝天盤身宮");
  assert.equal(H.palaces[H.soulIdx].branch, fude.branch, "人盤命宮＝天盤福德宮");
  // iztro 的作法是以新命宮重新定五行局並重安諸星，所以只檢查宮名順序與四化表一致
  for (const C of [E, H]) {
    assert.equal(C.palaces[(C.soulIdx + 11) % 12].name, "兄弟");
    assert.equal(C.palaces.filter((p) => p.name === "命宮").length, 1);
    assert.ok(C.fiveNum >= 2 && C.fiveNum <= 6);
  }
  Z.makeAstrolabe(iztro, { date: "1990-8-16", timeIndex: 6, gender: "男" }, R);
});

test("紫微：安星規則存取（localStorage wanxiang.rules.ziwei），不認得的鍵會被忽略", () => {
  const store = {};
  const prev = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: (k) => { delete store[k] } };
  try {
    assert.deepEqual(Z.getRules(), Z.defaults(), "沒有存過時用預設");
    const r = Z.defaults();
    r.sihuaRen = "tianfu"; r.show.adj = false;
    Z.saveRules(r);
    assert.ok(store["wanxiang.rules.ziwei"]);
    const back = Z.getRules();
    assert.equal(back.sihuaRen, "tianfu");
    assert.equal(back.show.adj, false);
    assert.equal(back.show.major, true);
    store["wanxiang.rules.ziwei"] = JSON.stringify({ evil: 1, daxian: "next" });
    const g = Z.getRules();
    assert.equal(g.daxian, "next");
    assert.ok(!("evil" in g));
    store["wanxiang.rules.ziwei"] = "{壞掉的 JSON";
    assert.deepEqual(Z.getRules(), Z.defaults());
    // 壬年天府化科：iztro 設定與本站四化表一致
    assert.equal(Z.iztroConfig(back).mutagens["壬"][2], "天府");
    assert.equal(Z.sihuaTable(back)["壬"][2], "天府");
  } finally {
    if (prev === undefined) delete globalThis.localStorage; else globalThis.localStorage = prev;
  }
});

test("稱骨：以八字頁實際傳入的農曆資料計算（1990-08-16 午時＝庚午年六月廿六午時）", () => {
  const B = Bz.chart({ y: 1990, m: 8, d: 16, hh: 12, mm: 30, gender: "男" });
  assert.deepEqual([B.lunar.yearGz, B.lunar.month, B.lunar.day, B.lunar.timeZhi], ["庚午", 6, 26, "午"]);
  const c = S.chenggu(B.lunar.yearGz, B.lunar.month, B.lunar.day, B.lunar.timeZhi);
  assert.deepEqual(c.parts, { year: 9, month: 16, day: 18, hour: 10 });
  assert.equal(c.text, "五兩三錢");
});

test("紫微：iztro 不支援的安星規則（火鈴陰陽、月馬、大限次宮起、童限）", () => {
  const base = Z.defaults();
  const R = Object.assign(Z.defaults(), { huoling: "yinyang", tianma: "month", daxian: "next", xiaoxian: "child" });
  // 1991 辛未年（陰年）男命 → 陰男，火鈴逆數；生於農曆七月（申月）→ 月馬在寅；巳時
  const A = Z.build(Z.makeAstrolabe(iztro, { date: "1991-8-16", timeIndex: 5, gender: "男" }, base), base, { timeIndex: 5 });
  const B = Z.build(Z.makeAstrolabe(iztro, { date: "1991-8-16", timeIndex: 5, gender: "男" }, R), R, { timeIndex: 5 });
  const at = (C, n) => C.palaces[Z.findStar(C, n).idx].branch;
  assert.equal(at(A, "火星"), "寅", "亥卯未年火星起酉，順數到巳時");
  assert.equal(at(B, "火星"), "辰", "逆數到巳時");
  assert.equal(at(A, "鈴星"), "卯");
  assert.equal(at(B, "鈴星"), "巳");
  assert.equal(at(A, "天馬"), "巳", "未年年馬在巳");
  assert.equal(at(B, "天馬"), "寅", "申月月馬在寅");
  // 陰男逆行：次宮起＝兄弟宮
  const first = B.palaces.find((p) => p.decadal[0] === B.fiveNum);
  assert.equal(first.name, "兄弟");
  // 童限：一歲在命宮
  if (B.fiveNum > 1) assert.ok(B.palaces[B.soulIdx].ages.includes(1));
  Z.makeAstrolabe(iztro, { date: "1990-8-16", timeIndex: 6, gender: "男" }, base);
});
