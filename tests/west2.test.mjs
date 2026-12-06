// 七政四餘與人類圖的純函式測試。
// 可查證參考值：Meeus《Astronomical Algorithms》2nd ed. 例 22.a（1987-04-10 0h TD 平均月交點 Ω=11.2531°）、
// 例 47.a（1992-04-12 0h TD：L′=134.290182°、M′=5.150833° → 平均近地點 L′−M′=129.139349°）、
// 人類圖閘門輪通行起點（41 號閘門起於水瓶 2°＝302°，每閘 5°37′30″）、《漢書·律曆志下》二十八宿古度。
// 人類圖整張盤另與 HD Genie 公開名人排盤頁比對兩組（見「外部比對」測試的註解）。
// 其餘（手動構造閘門集的類型／權威規則、紫氣週期、七政四餘整盤）查不到逐例公開參考值，改測規則與內部一致性。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { FT } from "./platform.mjs";

const require = createRequire(import.meta.url);
const Astronomy = require("astronomy-engine");
require("../docs/assets/lib/qizheng.js");
require("../docs/assets/lib/humandesign.js");
FT.qizheng.use(Astronomy);
FT.humandesign.use(Astronomy);
const Q = FT.qizheng, H = FT.humandesign;
const DAY = 86400000;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ""} ${a} ≠ ${b} (±${tol})`);
const angDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/* ---------------- 人類圖：閘門輪 ---------------- */
test("閘門輪：64 個閘門各出現一次、寬度 5°37′30″", () => {
  assert.equal(H.WHEEL.length, 64);
  assert.equal(new Set(H.WHEEL).size, 64);
  for (let i = 1; i <= 64; i++) assert.ok(H.WHEEL.includes(i), `缺閘門 ${i}`);
  near(H.GATE_W * 64, 360, 1e-9);
  near(H.LINE_W * 6, H.GATE_W, 1e-9);
});

test("閘門輪邊界：黃經 302° 附近（41 號閘門起點）", () => {
  assert.deepEqual(pick(H.gateOf(301.9999)), { gate: 60, line: 6 });
  assert.deepEqual(pick(H.gateOf(302)), { gate: 41, line: 1 });
  assert.deepEqual(pick(H.gateOf(302 + 0.9375 - 1e-6)), { gate: 41, line: 1 });
  assert.deepEqual(pick(H.gateOf(302 + 0.9375)), { gate: 41, line: 2 });
  assert.deepEqual(pick(H.gateOf(302 + 5.625 - 1e-6)), { gate: 41, line: 6 });
  assert.deepEqual(pick(H.gateOf(302 + 5.625)), { gate: 19, line: 1 });
  assert.deepEqual(pick(H.gateOf(302 - 360)), { gate: 41, line: 1 }); // 負角度也要正規化
});

test("閘門輪：常見對照點（25 號起於雙魚 28°15′、17 號跨牡羊 0°、1 號起於天蠍 13°15′、10 號起於射手 28°15′）", () => {
  near(H.gateStart(25), 358.25, 1e-9);
  near(H.gateStart(17), 3.875, 1e-9);
  near(H.gateStart(1), 223.25, 1e-9);
  near(H.gateStart(10), 268.25, 1e-9);
  near(H.gateStart(27), 32, 1e-9);
  assert.equal(H.gateOf(0).gate, 25); // 春分點落在 25 號閘門第 2 爻
  assert.equal(H.gateOf(0).line, 2);
  assert.equal(H.gateOf(359.99).gate, 25);
});

/* ---------------- 人類圖：結構 ---------------- */
test("九個中心共 64 閘門、36 條通道且兩端在不同中心", () => {
  const all = H.CENTERS.flatMap((c) => c.gates);
  assert.equal(all.length, 64);
  assert.equal(new Set(all).size, 64);
  assert.equal(H.CHANNELS.length, 36);
  assert.equal(new Set(H.CHANNELS.map((c) => c.key)).size, 36);
  for (const c of H.CHANNELS) {
    assert.ok(c.ca && c.cb, c.key);
    assert.notEqual(c.ca, c.cb, `${c.key} 兩端在同一中心`);
  }
  // 每個中心連出的通道數
  const cnt = (k) => H.CHANNELS.filter((c) => c.ca === k || c.cb === k).length;
  assert.equal(cnt("head"), 3);
  assert.equal(cnt("throat"), 13); // 20 號閘門有三條通道
  assert.equal(cnt("root"), 9);
});

const A = (gates) => H.analyze(gates);
test("類型與權威：手動構造的閘門集", () => {
  const cases = [
    [[], "reflector", "lunar", 0],
    [[34, 20], "mg", "sacral", 1],
    [[5, 15], "generator", "sacral", 1],
    [[21, 45], "manifestor", "egoManifested", 1],
    [[25, 51], "projector", "egoProjected", 1],
    [[12, 22], "manifestor", "emotional", 1],
    [[19, 49, 12, 22], "manifestor", "emotional", 1], // 根部經情緒中心接到喉嚨
    [[1, 8], "projector", "selfProjected", 1],
    [[64, 47], "projector", "mental", 1],
    [[64, 47, 17, 62], "projector", "mental", 1],
    [[18, 58], "projector", "splenic", 1],
    [[59, 6], "generator", "emotional", 1],
    [[34, 20, 59, 6], "mg", "emotional", 1],
    [[34, 10, 20], "mg", "sacral", 1], // 薦骨經 G 中心連到喉嚨
    [[25, 51, 1, 8], "manifestor", "egoManifested", 1], // 意志力經 G 中心連到喉嚨
    [[64, 47, 59, 6], "generator", "emotional", 2],
    [[64, 47, 25, 51, 18, 58], "projector", "splenic", 3],
    [[64, 47, 25, 51, 18, 58, 59, 6], "generator", "emotional", 4],
    [[1, 8, 18, 58], "projector", "splenic", 2],
  ];
  for (const [g, type, auth, def] of cases) {
    const r = A(g);
    assert.equal(r.type, type, `${g} 類型`);
    assert.equal(r.authority, auth, `${g} 權威`);
    assert.equal(r.definition, def, `${g} 定義`);
  }
});

test("通道需兩端閘門都啟動，中心定義由通道決定", () => {
  const r = A([34, 20, 57, 1]);
  assert.deepEqual(r.channels.map((c) => c.key).sort(), ["20-34", "20-57", "34-57"]);
  assert.deepEqual(Object.keys(r.defined).sort(), ["sacral", "spleen", "throat"]);
  assert.equal(A([1]).channels.length, 0);
  assert.equal(A([1]).type, "reflector");
});

test("人生角色與輪迴交叉角度", () => {
  for (const k of ["1/3", "1/4", "2/4", "2/5", "3/5", "3/6", "4/6"]) assert.equal(H.crossAngle(+k[0], +k[2]).k, "right", k);
  assert.equal(H.crossAngle(4, 1).k, "juxta");
  for (const k of ["5/1", "5/2", "6/2", "6/3"]) assert.equal(H.crossAngle(+k[0], +k[2]).k, "left", k);
});

/* ---------------- 人類圖：時間 ---------------- */
const BIRTHS = [Date.UTC(1990, 4, 15, 6, 30), Date.UTC(1985, 0, 3, 22, 10), Date.UTC(2001, 6, 4, 3, 0), Date.UTC(1972, 9, 21, 15, 45), Date.UTC(2010, 2, 20, 12, 0)];
test("設計時刻：太陽回推 88°，與 astronomy-engine 的 SearchSunLongitude 相差小於 1 分鐘", () => {
  for (const ms of BIRTHS) {
    const d = H.designTime(ms);
    const days = (ms - d) / DAY;
    assert.ok(days > 84 && days < 94, `相隔 ${days} 天`);
    const target = H.norm(H.sunLon(ms) - 88);
    near(angDiff(H.sunLon(d), target), 0, 0.0007, "黃經誤差（1 分鐘約 0.0007°）");
    const ref = Astronomy.SearchSunLongitude(target, new Date(ms - 100 * DAY), 30).date.getTime();
    assert.ok(Math.abs(ref - d) < 60000, `誤差 ${(ref - d) / 1000} 秒`);
  }
});

test("整張盤：個性與設計各 13 個天體、地球與太陽對沖、南北交對沖、人生角色合法", () => {
  const legal = ["1/3", "1/4", "2/4", "2/5", "3/5", "3/6", "4/6", "4/1", "5/1", "5/2", "6/2", "6/3"];
  for (const ms of BIRTHS) {
    const c = H.chart(ms);
    assert.equal(c.personality.length, 13);
    assert.equal(c.design.length, 13);
    for (const side of [c.personality, c.design]) {
      near(angDiff(side[0].lon + 180, side[1].lon), 0, 1e-9);
      near(angDiff(side[3].lon + 180, side[4].lon), 0, 1e-9);
    }
    assert.ok(legal.includes(c.profile.key), c.profile.key);
    assert.equal(c.cross.gates.length, 4);
    assert.ok(c.gates.every((g) => g >= 1 && g <= 64));
  }
});

/* 外部比對：HD Genie 公開名人排盤頁（2026-12-06 以瀏覽器讀取）。只比對該頁有列出的項目。
 *  - Al Pacino https://www.hdgenie.app/celebrities/al-pacino
 *    頁面生辰：1940-04-25 11:02 am，New York（1940 年紐約 4 月 28 日才進夏令時間，故為 EST，UTC 16:02）。
 *    頁面結果：Manifestor、Ego Manifested authority、4/6、Right Angle Cross of The Unexpected（內文列交叉閘門 27、28、41、31）、
 *    Defined Centers：Throat、Heart；Defined channels：21-45；Activated gates：2 6 17 21 23 26 27 28 31 32 35 41 42 45 51 56 57 63。
 *  - Angela Merkel https://www.hdgenie.app/celebrities/angela-merkel
 *    頁面註明出生時間不詳、以當地中午 12:00 計算（Hamburg 1954-07-17，CET，UTC 11:00）。這組只當「排盤算法」的比對，不代表本人。
 *    頁面結果：Generator、Sacral、4/6、Split Definition、Right Angle Cross of Maya 2；
 *    Defined channels：17-62、28-38、32-54、42-53；Activated gates：2 4 10 11 12 17 19 28 32 38 39 42 48 52 53 54 59 61 62。 */
const HD_EXTERNAL = [
  { name: "Al Pacino", utc: Date.UTC(1940, 3, 25, 16, 2), type: "manifestor", authority: "egoManifested", profile: "4/6", angle: "right",
    crossGates: [27, 28, 41, 31], defined: ["heart", "throat"], channels: ["21-45"], definition: null,
    gates: "2 6 17 21 23 26 27 28 31 32 35 41 42 45 51 56 57 63" },
  { name: "Angela Merkel（中午盤）", utc: Date.UTC(1954, 6, 17, 11, 0), type: "generator", authority: "sacral", profile: "4/6", angle: "right",
    crossGates: null, defined: null, channels: ["17-62", "28-38", "32-54", "42-53"], definition: 2,
    gates: "2 4 10 11 12 17 19 28 32 38 39 42 48 52 53 54 59 61 62" },
];
for (const ex of HD_EXTERNAL) {
  test(`人類圖外部比對：${ex.name}（HD Genie 公開排盤）`, () => {
    const c = H.chart(ex.utc, { node: "true" }), a = c.analysis;
    assert.equal(a.type, ex.type, "類型");
    assert.equal(a.authority, ex.authority, "權威");
    assert.equal(c.profile.key, ex.profile, "人生角色");
    assert.equal(c.cross.angle, ex.angle, "交叉角度");
    if (ex.crossGates) assert.deepEqual(c.cross.gates, ex.crossGates, "交叉四閘門");
    assert.deepEqual(a.channels.map((x) => x.key).sort(), [...ex.channels].sort(), "通道");
    if (ex.defined) assert.deepEqual(Object.keys(a.defined).sort(), [...ex.defined].sort(), "定義中心");
    if (ex.definition != null) assert.equal(a.definition, ex.definition, "定義");
    assert.equal(c.gates.slice().sort((p, q) => p - q).join(" "), ex.gates, "啟動閘門");
  });
}

test("月交點設定：平均交點模式的南北交取 meanNode，真交點模式取 trueNode", () => {
  const ms = BIRTHS[1];
  const m = H.chart(ms, { node: "mean" }), t = H.chart(ms, { node: "true" });
  near(angDiff(m.personality[3].lon, H.meanNode(ms)), 0, 1e-9);
  near(angDiff(t.personality[3].lon, H.trueNode(ms)), 0, 1e-9);
  near(angDiff(m.personality[4].lon, H.meanNode(ms) + 180), 0, 1e-9);
  // 其他天體不受影響
  assert.equal(m.personality[0].gate, t.personality[0].gate);
  assert.equal(m.design[2].gate, t.design[2].gate);
});

test("真交點與平均交點相差不到 2°", () => {
  for (const ms of BIRTHS) assert.ok(angDiff(H.trueNode(ms), H.meanNode(ms)) < 2);
});

test("流日：新增通道至少有一端是行運閘門、且本命原本沒有", () => {
  const natal = H.chart(BIRTHS[0]);
  const t = H.transit(natal, Date.UTC(2026, 11, 6, 4));
  const tg = new Set(t.positions.map((x) => x.gate));
  const had = new Set(natal.analysis.channels.map((c) => c.key));
  for (const c of t.newChannels) {
    assert.ok(!had.has(c.key));
    assert.ok(tg.has(c.a) || tg.has(c.b));
  }
});

test("人生週期與太陽回歸：回到目標黃經", () => {
  const ms = BIRTHS[0], Y = 365.2422 * DAY;
  const cyc = H.cycles(ms);
  const sat = cyc.find((x) => x.k === "saturn"), ura = cyc.find((x) => x.k === "uranus"), chi = cyc.find((x) => x.k === "chiron");
  near(angDiff(H.bodyLon("saturn", sat.ms), H.bodyLon("saturn", ms)), 0, 0.001, "土星");
  near(angDiff(H.bodyLon("uranus", ura.ms), H.bodyLon("uranus", ms) + 180), 0, 0.001, "天王星");
  near(angDiff(H.chironLon(chi.ms), H.chironLon(ms)), 0, 0.001, "凱龍");
  assert.ok((sat.ms - ms) / Y > 27 && (sat.ms - ms) / Y < 31);
  assert.ok((ura.ms - ms) / Y > 37 && (ura.ms - ms) / Y < 45);
  assert.ok((chi.ms - ms) / Y > 47 && (chi.ms - ms) / Y < 54);
  const sr = H.solarReturn(ms, 2026);
  near(angDiff(H.sunLon(sr), H.sunLon(ms)), 0, 0.0005, "太陽回歸");
  assert.equal(new Date(sr).getUTCFullYear(), 2026);
});

/* ---------------- 七政四餘 ---------------- */
// Meeus 例 22.a：1987-04-10 0h TD，Ω = 11.2531°（ΔT 約 55 秒，影響小於 0.00001°）
test("羅計：平均月交點符合 Meeus 例 22.a", () => {
  near(Q.meanNode(Date.UTC(1987, 3, 10)), 11.2531, 0.001);
});
// Meeus 例 47.a：1992-04-12 0h TD，L′−M′ = 134.290182 − 5.150833 = 129.139349°
test("月孛：平均近地點符合 Meeus 例 47.a，月孛＝近地點＋180°", () => {
  near(Q.meanPerigee(Date.UTC(1992, 3, 12)), 129.139349, 0.001);
  near(Q.yuebei(Date.UTC(1992, 3, 12)), 309.139349, 0.001);
});

test("四餘週期一致性：紫氣 28 恆星年一周、月孛約 8.85 年一周、羅睺約 18.6 年逆行一周", () => {
  const t0 = Date.UTC(2000, 0, 1, 12);
  near(Q.ziqi(Q.ZIQI.epochMs), 230.5, 1e-9, "紫氣曆元");
  near(angDiff(Q.ziqi(t0 + Q.ZIQI.period * DAY), Q.ziqi(t0)), 0, 1e-6, "紫氣週期");
  near(Q.ZIQI.period / 365.25636, 28, 0.001, "28 恆星年");
  near(angDiff(Q.ziqi(t0 + 365.25 * DAY), Q.ziqi(t0)), 360 / 28 * 365.25 / 365.25636, 0.01, "紫氣每年約 12.86°");
  assert.ok(Q.ziqi(t0 + 100 * DAY) > Q.ziqi(t0), "預設順行");
  assert.ok(Q.ziqi(t0 + 100 * DAY, -1) < Q.ziqi(t0, -1), "逆行開關");
  const bp = 360 / 4069.0137287 * 36525; // 月孛週期（日）
  near(bp / 365.25, 8.85, 0.01);
  near(angDiff(Q.yuebei(t0 + bp * DAY), Q.yuebei(t0)), 0, 0.01, "月孛回到原位");
  assert.ok(angDiff(Q.yuebei(t0 + bp / 2 * DAY), Q.yuebei(t0)) > 179.9, "半週期對沖");
  const np = 360 / 1934.136261 * 36525;
  near(np / 365.25, 18.61, 0.01);
  near(angDiff(Q.meanNode(t0 + np * DAY), Q.meanNode(t0)), 0, 0.01);
  assert.ok(Q.meanNode(t0 + 10 * DAY) < Q.meanNode(t0), "羅睺逆行");
});

test("二十八宿古度：《漢書·律曆志》四方合計與 360° 換算", () => {
  const gu = Q.MANSIONS.map((m) => m.gu);
  assert.equal(gu.length, 28);
  const sum = (a, b) => gu.slice(a, b).reduce((x, y) => x + y, 0);
  assert.equal(sum(0, 7), 75);
  assert.equal(sum(7, 14), 98.25); // 北方 98 度＋斗分 ¼
  assert.equal(sum(14, 21), 80);
  assert.equal(sum(21, 28), 112);
  for (const mode of ["ancient", "equal"]) {
    const tb = Q.mansionTable(mode);
    near(tb[27].start + tb[27].width, 360, 1e-9, mode);
  }
  const J = Date.UTC(2000, 0, 1, 12);
  assert.equal(Q.mansionOf(Q.SPICA_J2000 + 0.01, J).n, "角");
  assert.equal(Q.mansionOf(Q.SPICA_J2000 - 0.01, J).n, "軫");
  // 歲差：50 年後宿界東移約 0.7°
  near(Q.spicaLon(J + 50 * 365.25 * DAY) - Q.SPICA_J2000, 0.6985, 0.001);
});

test("十二宮、時辰與命宮（太陽加時）", () => {
  assert.equal(Q.ZHI[Q.branchOf(0)], "戌");
  assert.equal(Q.ZHI[Q.branchOf(29.99)], "戌");
  assert.equal(Q.ZHI[Q.branchOf(30)], "酉");
  assert.equal(Q.ZHI[Q.branchOf(300)], "子");
  assert.equal(Q.ZHI[Q.branchOf(330)], "亥");
  for (let b = 0; b < 12; b++) assert.equal(Q.branchOf(Q.branchStart(b) + 1), b);
  assert.equal(Q.hourBranch(23), 0);
  assert.equal(Q.hourBranch(0), 0);
  assert.equal(Q.hourBranch(1), 1);
  assert.equal(Q.hourBranch(12), 6);
  // 卯時出生，太陽在東方地平：命宮＝太陽宮
  for (let s = 0; s < 12; s++) assert.equal(Q.mingBySun(s, 3), s);
  // 午時太陽在天頂：命宮在太陽之後第三宮（黃經多 90°，地支 −3）
  assert.equal(Q.mingBySun(9, 6), 6);
  // 每晚一個時辰，命宮往前移一宮
  assert.equal((Q.mingBySun(5, 4) - Q.mingBySun(5, 3) + 12) % 12, 11);
});

test("洞微大限：命宮年數＝10＋日數÷3，其餘共 85.5 年（合命宮 15 年為百年零六個月）、順序相貌→財帛", () => {
  const dw = Q.dongwei(5, 24.9, 1990);
  assert.equal(dw.length, 12);
  near(dw[0].years, 18.3, 1e-9);
  assert.deepEqual(dw.map((d) => d.palace), ["命宮", "相貌", "福德", "官祿", "遷移", "疾厄", "夫妻", "奴僕", "男女", "田宅", "兄弟", "財帛"]);
  near(dw.slice(1).reduce((a, d) => a + d.years, 0), 85.5, 1e-9);
  assert.equal(dw[1].branch, 6); // 相貌是第 12 宮：命宮地支＋1
  assert.equal(dw[11].branch, 4); // 財帛是第 2 宮：命宮地支−1
  for (let i = 1; i < 12; i++) near(dw[i].from, dw[i - 1].to, 1e-9);
});

test("七政盤：十一曜齊全、羅計對沖、恆星黃道與回歸黃道差一個歲差值", () => {
  const n = { utcMs: Date.UTC(1990, 4, 15, 6, 30), hh: 14, mm: 30, lat: 25.03, lon: 121.56, noTime: false, civil: { y: 1990 } };
  const c = Q.chart(n, {});
  assert.equal(c.stars.length, 11);
  const s = Object.fromEntries(c.stars.map((x) => [x.k, x]));
  near(angDiff(s.rahu.lon + 180, s.ketu.lon), 0, 1e-9);
  const south = Q.chart(n, { rahu: "south" });
  near(angDiff(south.stars.find((x) => x.k === "rahu").lon, s.ketu.lon), 0, 1e-9, "羅睺取南交");
  const sid = Q.chart(n, { zodiac: "sidereal" });
  near(angDiff(sid.stars[0].L + c.ayanamsa, c.stars[0].L), 0, 1e-9);
  near(c.ayanamsa, 23.85 + 1.397 * (-0.0963), 0.02, "歲差值約 23.7°");
  assert.equal(sid.stars[0].mansion.n, c.stars[0].mansion.n, "宿是恆星座標，兩種黃道結果相同");
  // 太陽 1990-05-15 在金牛（酉宮），時辰未 → 命宮巳
  assert.equal(c.stars[0].zhi, "酉");
  assert.equal(c.hourZhi, "未");
  assert.equal(c.mingZhi, "巳");
  near(c.daysSinceIngress, 24.9, 0.1, "距穀雨（太陽入金牛）");
  assert.equal(c.palaces.length, 12);
  assert.equal(new Set(c.palaces.map((p) => p.branch)).size, 12);
  assert.equal(c.palaces.reduce((a, p) => a + p.stars.length, 0), 11);
});

test("七政盤：命宮改取上升點所在宮；時間不詳時退回太陽加時", () => {
  const n = { utcMs: Date.UTC(1990, 4, 15, 6, 30), hh: 14, mm: 30, lat: 25.03, lon: 121.56, noTime: false, civil: { y: 1990 } };
  const c = Q.chart(n, { ming: "asc" });
  assert.ok(c.ascL != null);
  assert.equal(c.mingIdx, Q.branchOf(c.ascL));
  assert.equal(c.palaces[0].branch, c.mingIdx, "十二宮由命宮起");
  const nt = Q.chart({ ...n, noTime: true }, { ming: "asc" });
  assert.equal(nt.ascL, null);
  assert.equal(nt.mingIdx, Q.mingBySun(nt.stars[0].branch, Q.hourBranch(14)));
});

function pick(x) { return { gate: x.gate, line: x.line }; }
