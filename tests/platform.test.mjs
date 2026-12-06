import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FT, cityIdx } from "./platform.mjs";

const { core: C, iching: I, fengshui: F, numbers: N, birth: Bi, almanac: Al, bazi: Bz, astro: As, draw: D } = FT;
const ctx = (dayGz, monthZhi) => ({ dayGan: C.GAN.indexOf(dayGz[0]), dayZhi: C.ZHI.indexOf(dayGz[1]), monthZhi: C.ZHI.indexOf(monthZhi) });
const najia = (R) => R.lines.map((l) => l.gan + l.zhi + l.qin).join(" ");

test("八宮：64 卦各出現一次，世爻位置符合本宮至歸魂的規則", () => {
  assert.equal(Object.keys(I.PALACE).length, 64);
  const count = {};
  Object.values(I.PALACE).forEach((p) => (count[p.palace] = (count[p.palace] || 0) + 1));
  assert.deepEqual(Object.values(count), [8, 8, 8, 8, 8, 8, 8, 8]);
  const gen = (name) => { const h = Object.entries(I.PALACE).find(([k]) => I.hexByLines(k.split("").map(Number)).name === name)[1]; return I.TRI[h.palace].n + h.gen + h.shi; };
  assert.equal(gen("姤"), "乾一世1");
  assert.equal(gen("晉"), "乾遊魂4");
  assert.equal(gen("大有"), "乾歸魂3");
  assert.equal(gen("泰"), "坤三世3");
  assert.equal(gen("既濟"), "坎三世3");
});

test("六爻納甲與六親：乾為天、天風姤、地天泰", () => {
  const c = ctx("甲子", "寅");
  const qian = I.liuyao([7, 7, 7, 7, 7, 7], c);
  assert.equal(qian.hex.full, "乾為天");
  assert.equal(najia(qian), "甲子子孫 甲寅妻財 甲辰父母 壬午官鬼 壬申兄弟 壬戌父母");
  assert.equal(qian.shi, 6); assert.equal(qian.ying, 3);
  const gou = I.liuyao([8, 7, 7, 7, 7, 7], c);
  assert.equal(gou.hex.full, "天風姤");
  assert.equal(najia(gou), "辛丑父母 辛亥子孫 辛酉兄弟 壬午官鬼 壬申兄弟 壬戌父母");
  assert.equal(gou.shi, 1); assert.equal(gou.ying, 4);
  const tai = I.liuyao([7, 7, 7, 8, 8, 8], c);
  assert.equal(tai.hex.full, "地天泰");
  assert.equal(najia(tai), "甲子妻財 甲寅官鬼 甲辰兄弟 癸丑兄弟 癸亥妻財 癸酉子孫");
  assert.equal(tai.palace, "坤宮");
});

test("六爻：動爻產生變卦、甲日起青龍、甲子旬空戌亥、用神判斷", () => {
  const R = I.liuyao([9, 7, 7, 7, 7, 7], ctx("甲子", "寅"), "wealth");
  assert.equal(R.changed.full, "天風姤");
  assert.equal(R.lines[0].shen, "青龍"); assert.equal(R.lines[5].shen, "玄武");
  assert.deepEqual(R.kong, ["戌", "亥"]);
  assert.equal(R.judge.god, "妻財");
  assert.equal(R.judge.line, 2);
  assert.ok(["吉", "小吉", "平", "小凶", "凶"].includes(R.judge.level));
  const r2 = I.liuyao([7, 7, 7, 7, 7, 7], ctx("丙寅", "子"));
  assert.equal(r2.lines[0].shen, "朱雀");
  assert.equal(r2.changed, null);
  assert.throws(() => I.liuyao([1, 2, 3], ctx("甲子", "寅")));
});

test("梅花易數：觀梅占（辰年十二月十七日申時）得澤火革、初爻動、用剋體", () => {
  const R = I.meihuaByTime(C.ZHI.indexOf("辰"), 12, 17, C.ZHI.indexOf("申"));
  assert.equal(R.hex.full, "澤火革");
  assert.equal(R.moving, 1);
  assert.equal(R.hu.full, "天風姤");
  assert.equal(R.changed.full, "澤山咸");
  assert.equal(R.ti.n, "兌"); assert.equal(R.yong.n, "離");
  assert.equal(R.level, "凶");
});

test("八宅命卦：男女與 2000 年前後的公式、五黃寄宮", () => {
  assert.equal(F.kua(1980, "男").num, 2);
  assert.equal(F.kua(1980, "女").num, 4);
  assert.equal(F.kua(2000, "男").num, 9);
  assert.equal(F.kua(2000, "女").num, 6);
  assert.equal(F.kua(1986, "男").num, 2); // 5 寄坤
  assert.equal(F.kua(1981, "女").num, 8); // (81-4)%9=5，寄艮
  const k = F.kua(1980, "男");
  assert.equal(k.group, "西四命");
  assert.equal(k.stars.find((s) => s.star === "生氣").dir, "東北");
});

test("二十四山：方位角換算", () => {
  assert.equal(F.mountain(0).mountain, "子");
  assert.equal(F.mountain(359).mountain, "子");
  assert.equal(F.mountain(45).mountain, "艮");
  assert.equal(F.mountain(180).label, "坐子向午");
  assert.equal(F.mountain(-90).dir8, "西");
});

test("數字能量：八星配對，0 隱藏、5 加強", () => {
  const r = N.numberEnergy("0912345678");
  assert.deepEqual(r.pairs.map((p) => p.star), ["延年", "絕命", "禍害", "延年", "禍害", "生氣", "延年"]);
  assert.equal(r.pairs[4].strong, true);
  const z = N.numberEnergy("103");
  assert.equal(z.pairs[0].star, "天醫"); assert.equal(z.pairs[0].hidden, true);
  assert.throws(() => N.numberEnergy("5"));
});

test("生命靈數與小六壬", () => {
  assert.equal(N.lifePath("1990-08-12").life, 3);
  assert.equal(N.lifePath("1992-09-29").life, 5); // 1+9+9+2+0+9+2+9=41→5
  assert.equal(N.lifePath("1965-12-31").life, 1); // 1+9+6+5+1+2+3+1=28→10→1
  assert.equal(N.lifePath("2000-02-09").life, 4); // 13→4
  assert.equal(N.xiaoLiuRen(1, 1, 1).result.n, "大安");
  assert.equal(N.xiaoLiuRen(1, 1, 2).result.n, "留連");
  assert.equal(N.xiaoLiuRen(3, 5, 7).result.n, "大安");
});

test("農民曆：宜忌、沖煞轉成台灣繁體", () => {
  const d = Al.dayInfo(new Date(2026, 11, 6));
  assert.equal(d.lunar.dayGz, "甲寅");
  assert.ok(d.yi.includes("納采") && d.yi.includes("開市"));
  assert.ok(d.ji.includes("祭祀"));
  assert.equal(d.chong, "(戊申)猴");
  assert.equal(d.times.length, 12);
  assert.ok(!/[开会东门财宜]/.test(JSON.stringify(d.yi.concat(d.ji, d.jishen, d.xiongsha))), "不應殘留簡體字");
  assert.ok(!/兇/.test(JSON.stringify(d)), "吉凶的「凶」不轉成「兇」");
  assert.ok(d.times.some((t) => t.luck === "凶"));
  // 地支「丑」、斗宿的「斗」不能被一般用語轉換成「醜」「鬥」
  const all = [];
  for (let i = 0; i < 60; i++) all.push(JSON.stringify(Al.dayInfo(new Date(2026, 0, 1 + i))));
  assert.ok(!/[醜鬥兇佔]/.test(all.join("")), "不應出現醜、鬥、兇、佔");
  assert.ok(all.join("").includes("乙丑"));
  assert.ok(Al.dayInfo(new Date(2026, 1, 17)).festivals.includes("春節"));
});

test("擇日：只挑宜做且不忌的日子，避開本人生肖相沖", () => {
  const list = Al.choose("結婚", new Date(2026, 0, 1), 90, { avoidZhi: [C.ZHI.indexOf("午")] });
  assert.ok(list.length > 0);
  for (const x of list) {
    const info = Al.dayInfo(C.parseYmd(x.date));
    assert.ok(info.yi.includes("嫁娶"));
    assert.ok(!info.ji.includes("嫁娶"));
    assert.notEqual(info.dayZhi, C.ZHI.indexOf("子"));
  }
  for (const k of Object.keys(Al.EVENTS)) assert.ok(Al.choose(k, new Date(2026, 0, 1), 365).length > 0, `${k} 一年內至少要有一天`);
});

test("八字排盤：2000-01-01 12:00 為己卯、丙子、戊午、戊午", () => {
  const n = Bi.normalize({ date: "2000-01-01", time: "12:00", gender: "男", city: cityIdx("台北"), solar: false });
  const B = Bz.chart(n);
  assert.deepEqual(B.pillars.map((p) => p.gan + p.zhi), ["己卯", "丙子", "戊午", "戊午"]);
  assert.equal(B.dayMaster, "戊");
  assert.equal(B.dayun.length, 9);
  assert.equal(B.power.length, 5);
  const ln = Bz.liunian(B, 2026);
  assert.equal(ln.gz, "丙午");
  assert.equal(ln.god, "印星");
});

test("八字合婚：分數落在 0–100，並列出各項理由", () => {
  const a = Bz.chart(Bi.normalize({ date: "1990-05-20", time: "08:30", gender: "男", city: 0 }));
  const b = Bz.chart(Bi.normalize({ date: "1992-11-03", time: "21:10", gender: "女", city: 0 }));
  const m = Bz.match(a, b);
  assert.ok(m.score >= 0 && m.score <= 100);
  assert.equal(m.items.length, 4);
});

test("真太陽時：前端換算與伺服器相同（台北 1975 夏令時間）", () => {
  const n = Bi.normalize({ date: "1975-06-10", time: "11:20", gender: "女", city: cityIdx("台北"), solar: false });
  assert.equal(n.hh, 10); assert.equal(n.mm, 20);
  assert.match(n.note, /夏令/);
});

test("前端出生地清單與伺服器同一份", () => {
  const a = readFileSync(new URL("../docs/assets/data/cities-geo.js", import.meta.url), "utf8");
  const b = readFileSync(new URL("../supabase/functions/_shared/cities.js", import.meta.url), "utf8");
  assert.equal(a, b, "請執行 scripts/vendor/build.mjs 重新複製");
});

test("西洋占星：太陽星座邊界與本命盤", () => {
  assert.equal(As.sunSign(1, 19).n, "摩羯座");
  assert.equal(As.sunSign(1, 20).n, "水瓶座");
  assert.equal(As.sunSign(3, 21).n, "牡羊座");
  assert.equal(As.sunSign(12, 22).n, "摩羯座");
  const n = Bi.normalize({ date: "2000-01-01", time: "20:00", gender: "女", city: cityIdx("台北"), solar: false });
  const R = As.natal(n);
  assert.equal(R.planets[0].sign.n, "摩羯座");
  assert.ok(R.asc && R.asc.lon >= 0 && R.asc.lon < 360);
  assert.ok(R.planets.every((p) => p.house >= 1 && p.house <= 12));
  const noTime = As.natal(Bi.normalize({ date: "2000-01-01", gender: "女", city: 0, noTime: true }));
  assert.equal(noTime.asc, null);
});

test("每日星座運勢與每日一牌：同一天結果相同", () => {
  const tips = { general: ["a", "b", "c"], love: ["d"], career: ["e"], money: ["f"], health: ["g"] };
  const day = new Date(2026, 11, 6);
  assert.deepEqual(As.daily("leo", day, tips), As.daily("leo", day, tips));
  const deck = Array.from({ length: 78 }, (_, i) => ({ id: "c" + i, arcana: i < 22 ? "major" : "minor" }));
  assert.deepEqual(D.dailyCard(deck, "u", day), D.dailyCard(deck, "u", day));
});

test("塔羅牌陣不重複抽牌；擲筊機率約為聖筊 1/2、笑筊 1/4、陰筊 1/4", () => {
  const deck = Array.from({ length: 78 }, (_, i) => ({ id: "c" + i, arcana: i < 22 ? "major" : "minor" }));
  const r = D.tarot(deck, "celtic", { rng: C.seeded(42) });
  assert.equal(r.cards.length, 10);
  assert.equal(new Set(r.cards.map((x) => x.card.id)).size, 10);
  assert.ok(D.tarot(deck, "three", { majorOnly: true, rng: C.seeded(1) }).cards.every((x) => x.card.arcana === "major"));
  const rng = C.seeded(7), cnt = { 聖筊: 0, 笑筊: 0, 陰筊: 0 };
  for (let i = 0; i < 8000; i++) cnt[D.jiaobei(rng).result]++;
  assert.ok(Math.abs(cnt.聖筊 / 8000 - 0.5) < 0.03);
  assert.ok(Math.abs(cnt.笑筊 / 8000 - 0.25) < 0.03);
});
