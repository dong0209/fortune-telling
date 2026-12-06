// 西洋占星進階（docs/assets/lib/astro2.js）
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { FT, cityIdx } from "./platform.mjs";
const require = createRequire(import.meta.url);
const Astronomy = require("astronomy-engine");
require("../docs/assets/lib/astro2.js");
const X = FT.astro2;
X.use(Astronomy);

const near = (a, b, tol, msg) => assert.ok(Math.abs(X.wrap180(a - b)) <= tol, `${msg || ""} 期望 ${b}，實得 ${a}`);
const taipei = (date, time) => FT.birth.normalize({ date, time, gender: "女", city: cityIdx("台北") });
const N1 = taipei("1990-08-15", "14:30");

test("宮位制：Placidus 宮頭符合定義（宮頭走完自身半弧的 1/3、2/3）", () => {
  const an = X.angles(N1.utcMs, N1.lat, N1.lon);
  const H = X.houses("P", an.ramc, N1.lat, an.eps);
  assert.equal(H.fallback, null);
  near(H.cusps[0], an.asc, 1e-9, "第1宮=上升");
  near(H.cusps[9], an.mc, 1e-9, "第10宮=天頂");
  const prop = (lon) => {
    const ra = X.lonToRa(lon, an.eps), dec = Math.asin(Math.sin(an.eps * Math.PI / 180) * Math.sin(lon * Math.PI / 180));
    const sda = Math.acos(-Math.tan(N1.lat * Math.PI / 180) * Math.tan(dec)) * 180 / Math.PI;
    return { off: X.norm(ra - an.ramc), sda, nsa: 180 - sda };
  };
  let p = prop(H.cusps[10]); near(p.off, p.sda / 3, 1e-6, "11宮");
  p = prop(H.cusps[11]); near(p.off, 2 * p.sda / 3, 1e-6, "12宮");
  p = prop(H.cusps[1]); near(p.off, 180 - 2 * p.nsa / 3, 1e-6, "2宮");
  p = prop(H.cusps[2]); near(p.off, 180 - p.nsa / 3, 1e-6, "3宮");
  for (let i = 0; i < 6; i++) near(H.cusps[i + 6], H.cusps[i] + 180, 1e-9, "對宮相差180°");
  const widths = H.cusps.map((c, i) => X.norm(H.cusps[(i + 1) % 12] - c));
  assert.ok(widths.every((w) => w > 0 && w < 180));
  assert.ok(Math.abs(widths.reduce((s, w) => s + w, 0) - 360) < 1e-9);
});

test("宮位制：Koch、Equal、Whole Sign 與高緯度退回", () => {
  const an = X.angles(N1.utcMs, N1.lat, N1.lon);
  const K = X.houses("K", an.ramc, N1.lat, an.eps);
  near(K.cusps[0], an.asc, 1e-9); near(K.cusps[9], an.mc, 1e-9);
  const k = X.kochCusps(an.ramc, N1.lat, an.eps, an.mc);
  near(k.ascAt(an.ramc - k.sda), an.mc, 1e-6, "天頂度數東升時的上升點就是天頂");
  // 赤道上 Koch 與 Placidus 相同
  const P0 = X.houses("P", an.ramc, 0, an.eps), K0 = X.houses("K", an.ramc, 0, an.eps);
  P0.cusps.forEach((c, i) => near(K0.cusps[i], c, 1e-6, `赤道第${i + 1}宮`));
  const E = X.houses("E", an.ramc, N1.lat, an.eps), W = X.houses("W", an.ramc, N1.lat, an.eps);
  E.cusps.forEach((c, i) => near(c, an.asc + 30 * i, 1e-9));
  assert.ok(W.cusps.every((c) => Math.abs(c % 30) < 1e-9));
  assert.equal(Math.floor(W.cusps[0] / 30), Math.floor(an.asc / 30));
  const polar = X.houses("P", an.ramc, 70, an.eps);
  assert.equal(polar.fallback, "O");
  assert.equal(X.houseOf(15, [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]), 1);
  assert.equal(X.houseOf(5, [350, 20, 50, 80, 110, 140, 170, 200, 230, 260, 290, 320]), 1);
  assert.equal(X.houseOf(345, [350, 20, 50, 80, 110, 140, 170, 200, 230, 260, 290, 320]), 12);
});

test("宮主飛入：古典、現代、兩者", () => {
  const cusps = Array.from({ length: 12 }, (_, i) => i * 30); // 上升牡羊、整宮制
  const pl = (key, lon) => ({ key, lon });
  const ch = { cusps, planets: [pl("sun", 130), pl("moon", 10), pl("mercury", 160), pl("venus", 200), pl("mars", 100), pl("jupiter", 280), pl("saturn", 45), pl("uranus", 310), pl("neptune", 340), pl("pluto", 250)] };
  const cl = X.houseRulers(ch, "classical"), md = X.houseRulers(ch, "modern"), both = X.houseRulers(ch, "both");
  assert.equal(cl[0].rulers[0].key, "mars"); assert.equal(cl[0].rulers[0].house, 4, "第1宮主火星飛入第4宮");
  assert.equal(cl[1].rulers[0].key, "venus"); assert.equal(cl[1].rulers[0].house, 7);
  assert.equal(cl[7].rulers[0].key, "mars"); assert.equal(md[7].rulers[0].key, "pluto"); assert.equal(md[7].rulers[0].house, 9);
  assert.deepEqual(both[7].rulers.map((r) => r.key), ["mars", "pluto"]);
  assert.deepEqual(both[10].rulers.map((r) => [r.key, r.house]), [["saturn", 2], ["uranus", 11]]);
  assert.deepEqual(both[0].rulers.map((r) => r.key), ["mars"], "古典現代相同只列一次");
  assert.equal(cl[11].rulers[0].key, "jupiter"); assert.equal(md[11].rulers[0].key, "neptune");
  // 真實命盤（Placidus）：飛入宮位與行星落宮一致
  const R = X.chart(N1, { hs: "P" });
  X.houseRulers(R, "both").forEach((h) => h.rulers.forEach((r) => {
    const p = R.planets.find((q) => q.key === r.key);
    assert.equal(r.house, p.house);
  }));
});

test("阿拉伯點：日夜盤公式", () => {
  const base = { asc: 0, sun: 100, moon: 40, mercury: 90, venus: 120, mars: 200, jupiter: 250, saturn: 300 };
  const day = Object.fromEntries(X.lots({ ...base, isDay: true }).map((l) => [l.key, l.lon]));
  const night = Object.fromEntries(X.lots({ ...base, isDay: false }).map((l) => [l.key, l.lon]));
  assert.equal(day.fortune, 300); assert.equal(night.fortune, 60);
  assert.equal(day.spirit, 60); assert.equal(night.spirit, 300);
  assert.equal(day.eros, X.norm(0 + 120 - 60)); assert.equal(night.eros, X.norm(0 + 300 - 120));
  assert.equal(day.necessity, X.norm(300 - 90)); assert.equal(night.necessity, X.norm(90 - 60));
  assert.equal(day.courage, X.norm(300 - 200)); assert.equal(day.victory, X.norm(250 - 60)); assert.equal(day.nemesis, X.norm(300 - 300));
  assert.equal(day.father, 200); assert.equal(night.father, 160);
  assert.equal(day.mother, 280); assert.equal(night.mother, 80);
  const pt = Object.fromEntries(X.lots({ ...base, isDay: false }, { ptolemy: true }).map((l) => [l.key, l.lon]));
  assert.equal(pt.fortune, 300, "托勒密版夜盤不反轉");
  assert.ok(X.LOTS.length >= 7);
  // 日夜判斷：台北夏至正午為日盤、午夜為夜盤
  assert.equal(X.chart(taipei("2000-06-21", "12:00")).isDay, true);
  assert.equal(X.chart(taipei("2000-06-21", "00:00")).isDay, false);
});

test("恆星：歲差修正（軒轅十四約在 2011–2012 年進入處女座）", () => {
  assert.ok(X.STARS.length >= 15);
  const at = (y) => X.fixedStars(Date.UTC(y, 0, 1)).find((s) => s.en === "Regulus").lon;
  assert.ok(at(2000) > 149.7 && at(2000) < 149.95, "2000 年約獅子座 29°50′");
  assert.ok(at(2010) < 150 && at(2013) > 150);
  near(at(2072) - at(2000), 1, 0.03, "每 72 年約 1°");
  const R = X.chart(N1);
  const pts = [{ key: "x", name: "測試點", lon: at(1990) + 0.5 }];
  const c = X.starContacts(X.fixedStars(N1.utcMs), pts, 1);
  assert.ok(c.some((h) => h.en === "Regulus"));
  assert.ok(c.every((h) => h.orb <= 1));
  assert.ok(R.planets.length === 11);
});

test("太陽返照：二分搜尋時刻，太陽黃經誤差 < 0.001°", () => {
  const R = X.chart(N1);
  for (const y of [1991, 2026, 2100]) {
    const ms = X.solarReturn(R, y);
    assert.ok(ms, `${y} 有解`);
    assert.equal(new Date(ms).getUTCFullYear(), y);
    assert.ok(Math.abs(X.wrap180(X.sunLon(ms) - R.planets[0].lon)) < 0.001);
    // 與 astronomy-engine 內建搜尋互相印證（1 分鐘內）
    const ref = Astronomy.SearchSunLongitude(R.planets[0].lon, new Date(ms - 3 * 864e5), 6);
    assert.ok(Math.abs(ref.date.getTime() - ms) < 60000);
  }
});

test("月亮返照：指定月份內的精確時刻", () => {
  const R = X.chart(N1), list = X.lunarReturns(R, 2026, 12);
  assert.ok(list.length >= 1 && list.length <= 2);
  list.forEach((ms) => {
    assert.equal(new Date(ms).getUTCMonth(), 11);
    assert.ok(Math.abs(X.wrap180(X.moonLon(ms) - R.planets[1].lon)) < 0.001);
  });
});

test("法達：總長 75 年、日夜盤順序、子週期", () => {
  const b = Date.UTC(2000, 0, 1);
  const day = X.firdaria(b, true), night = X.firdaria(b, false), bon = X.firdaria(b, false, { bonatti: true });
  for (const F of [day, night, bon]) {
    assert.equal(F.reduce((s, x) => s + x.years, 0), 75);
    assert.equal(F.length, 9);
    F.forEach((x, i) => { if (i) assert.equal(x.start, F[i - 1].end); });
  }
  assert.deepEqual(day.map((x) => x.lord), ["sun", "venus", "mercury", "moon", "saturn", "jupiter", "mars", "node", "snode"]);
  assert.deepEqual(night.map((x) => x.lord), ["moon", "saturn", "jupiter", "mars", "sun", "venus", "mercury", "node", "snode"]);
  assert.deepEqual(bon.map((x) => x.lord), ["moon", "saturn", "jupiter", "mars", "node", "snode", "sun", "venus", "mercury"]);
  assert.deepEqual(day[0].subs.map((s) => s.lord), ["sun", "venus", "mercury", "moon", "saturn", "jupiter", "mars"]);
  assert.deepEqual(night[1].subs.map((s) => s.lord), ["saturn", "jupiter", "mars", "sun", "venus", "mercury", "moon"]);
  day.forEach((x) => {
    if (x.lord === "node" || x.lord === "snode") assert.equal(x.subs.length, 0);
    else { assert.equal(x.subs.length, 7); assert.equal(x.subs[0].lord, x.lord); assert.ok(Math.abs(x.subs[6].end - x.end) < 2); }
  });
  near(X.wrap180(0), 0, 0);
  assert.ok(Math.abs((day[8].end - b) / (365.25 * 864e5) - 75) < 1e-9);
});

test("黃道釋放：各星座期間年數（通行表）與解除束縛", () => {
  assert.deepEqual(X.ZR_YEARS, [15, 8, 20, 25, 19, 20, 8, 15, 12, 27, 30, 12]);
  assert.equal(X.ZR_YEARS.reduce((s, x) => s + x, 0), 211);
  const b = Date.UTC(2000, 0, 1), day = 864e5;
  const Z = X.zodiacalReleasing(3, b, { yearDays: 360, untilYears: 80 }); // 從巨蟹起
  assert.deepEqual(Z.slice(0, 4).map((x) => x.sign), [3, 4, 5, 6]);
  assert.equal(Z[0].end - Z[0].start, 25 * 360 * day);
  Z.forEach((L1) => {
    assert.equal(L1.subs[0].sign, L1.sign, "L2 從 L1 星座起算");
    assert.ok(Math.abs(L1.subs[L1.subs.length - 1].end - L1.end) < 1, "L2 填滿 L1");
    const total = L1.years * 12; // 單位：30 天
    const lb = L1.subs.filter((s) => s.lb);
    if (total > 211) {
      assert.equal(lb.length, 1, `星座 ${L1.sign} 期間超過 211 個月，應有解除束縛`);
      const i = L1.subs.indexOf(lb[0]);
      assert.equal(i, 12); assert.equal(lb[0].sign, (L1.sign + 6) % 12, "跳到對面星座");
      assert.equal(L1.subs.slice(0, 12).reduce((s, x) => s + x.units, 0), 211);
    } else assert.equal(lb.length, 0);
  });
  // 巨蟹 L1：L2 走完巨蟹→雙子 12 個星座後跳到摩羯
  assert.deepEqual(Z[0].subs.map((s) => s.sign).slice(10, 14), [1, 2, 9, 10]);
  // 365.25 天年制也能填滿
  const Z2 = X.zodiacalReleasing(0, b, { yearDays: 365.25, untilYears: 30 });
  assert.equal(Z2[0].end - Z2[0].start, 15 * 365.25 * day);
});

test("組合盤：中點處理 0°/360° 跨界", () => {
  assert.equal(X.midpoint(350, 10), 0);
  assert.equal(X.midpoint(10, 350), 0);
  near(X.midpoint(359, 3), 1, 1e-9);
  assert.equal(X.midpoint(170, 190), 180);
  assert.equal(X.midpoint(0, 90), 45);
  assert.equal(X.midpoint(300, 0), 330);
  const mk = (lons) => ({ planets: lons.map((lon, i) => ({ key: "p" + i, name: "p" + i, sym: "", lon })), asc: null });
  const C = X.composite(mk([350, 100, 200]), mk([20, 140, 10]));
  assert.deepEqual(C.planets.map((p) => Math.round(p.lon * 1e6) / 1e6), [5, 120, 285]);
  assert.equal(C.cusps, null);
  // 真實兩人：組合天頂為兩人天頂中點，宮頭可用
  const A = X.chart(N1), B = X.chart(taipei("1992-03-02", "07:10"));
  const CC = X.composite(A, B, { hs: "P" });
  near(CC.mc, X.midpoint(A.mc, B.mc), 1e-6);
  assert.equal(CC.cusps.length, 12);
  const S = X.synastry(A, B);
  assert.ok(S.aspects.length > 0 && S.bInA.length === 11);
});

test("推運：次限推運一天一年、太陽弧", () => {
  const R = X.chart(N1), target = N1.utcMs + 30 * X.TROP_YEAR * 864e5;
  const P = X.secondary(R, target);
  assert.ok(Math.abs(P.age - 30) < 1e-9);
  assert.ok(Math.abs(P.progMs - (N1.utcMs + 30 * 864e5)) < 1);
  near(P.arc, P.planets[0].lon - R.planets[0].lon, 1e-9);
  assert.ok(P.arc > 28 && P.arc < 31, "30 年太陽弧約 29°");
  near(P.mc, R.mc + P.arc, 0.5, "太陽弧天頂");
  const S = X.solarArc(R, target);
  S.planets.forEach((p, i) => near(p.lon, R.planets[i].lon + P.arc, 1e-9));
  near(S.asc, R.asc + P.arc, 1e-9);
  const Nb = X.secondary(R, target, { angles: "naibod" });
  near(Nb.ramc, R.ramc + 30 * 0.98564733, 1e-9);
});

test("相位：入相與出相、平均交點", () => {
  const A = [{ key: "a", name: "甲", lon: 10, speed: 1 }], B = [{ key: "b", name: "乙", lon: 100, speed: 0 }];
  let r = X.aspects([{ ...A[0], lon: 12 }], B, { orb: 1 }); assert.equal(r.length, 0, "超過容許度不算");
  r = X.aspects([{ ...A[0], lon: 9.5 }], B, { orb: 1 }); assert.equal(r[0].type, "四分相"); assert.equal(r[0].applying, true);
  r = X.aspects([{ ...A[0], lon: 10.5 }], B, { orb: 1 }); assert.equal(r[0].applying, false);
  // Meeus《天文算法》例 47.a：1992-04-12 0h TD，平均升交點 Ω = 274.400656°
  const t = Astronomy.AstroTime.FromTerrestrialTime(2448724.5 - 2451545.0);
  near(X.meanNode(t), 274.400656, 0.0005);
});
