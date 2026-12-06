// 大六壬、奇門遁甲：用古籍課例與通行排盤網站的結果驗證
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { FT } from "./platform.mjs";

const require = createRequire(import.meta.url);
const lunar = require("lunar-javascript");
require("../docs/assets/lib/liuren.js");
require("../docs/assets/lib/qimen.js");
FT.liuren.use({ Solar: lunar.Solar });
FT.qimen.use({ Solar: lunar.Solar });
const LR = FT.liuren, QM = FT.qimen;

const GAN = "甲乙丙丁戊己庚辛壬癸", ZHI = "子丑寅卯辰巳午未申酉戌亥";
const z = (c) => ZHI.indexOf(c);
// 依「某日某將加某時」起課
function ke(dayGz, jiang, shi) {
  return LR.chart({ dayGan: GAN.indexOf(dayGz[0]), dayZhi: z(dayGz[1]), jiang: z(jiang), shi: z(shi), day: true });
}
const chuan = (r) => r.chuanZhi.map((i) => ZHI[i]).join("");
const sike = (r) => r.ke.map((k) => k.upName + "/" + k.downName).join(" ");

/* ---------------- 大六壬 ----------------
 * 參考例出處：《六壬大全》卷五（明 郭載騋 輯，四庫全書本，維基文庫：
 *   https://zh.wikisource.org/wiki/六壬大全_(四庫全書本)/卷05 ）各課式原例。
 * 四課以「上神/下神」書寫，順序為第一課到第四課。 */
const LIUREN_CASES = [
  // [課體, 日干支, 月將, 占時, 四課（null 表示原文只錄三傳）, 三傳, 取法]
  ["元首", "甲子", "子", "卯", "亥/甲 申/亥 酉/子 午/酉", "午卯子", "賊剋"],
  ["元首", "丁丑", "申", "子", "卯/丁 亥/卯 酉/丑 巳/酉", "巳丑酉", "賊剋"],
  ["重審", "丙戌", "申", "巳", "申/丙 亥/申 丑/戌 辰/丑", "申亥寅", "賊剋"],
  ["重審", "乙亥", "酉", "辰", "酉/乙 寅/酉 辰/亥 酉/辰", "寅未子", "賊剋"],
  ["知一", "壬辰", "辰", "巳", "戌/壬 酉/戌 卯/辰 寅/卯", "戌酉申", "比用"],
  ["涉害", "丁卯", "亥", "丑", "巳/丁 卯/巳 丑/卯 亥/丑", "亥酉未", "涉害"],
  ["涉害（受剋深者）", "乙卯", "子", "寅", "寅/乙 子/寅 丑/卯 亥/丑", "亥酉未", "涉害"],
  ["見機", "庚子", "申", "戌", "午/庚 辰/午 戌/子 申/戌", "午辰寅", "涉害"],
  ["察微", "庚戌", "申", "辰", "子/庚 辰/子 寅/戌 午/寅", "辰申子", "涉害"],
  ["綴瑕", "甲午", "午", "辰", "辰/甲 午/辰 申/午 戌/申", "辰午申", "涉害"],
  ["蒿矢", "壬辰", "申", "巳", "寅/壬 巳/寅 未/辰 戌/未", "戌丑辰", "遙剋"],
  ["彈射", "壬申", "亥", "申", "寅/壬 巳/寅 亥/申 寅/亥", "巳申亥", "遙剋"],
  ["虎視轉蓬", "戊申", "辰", "卯", "午/戊 未/午 酉/申 戌/酉", "戌酉午", "昂星"],
  ["冬蛇掩目", "丁丑", "丑", "辰", "辰/丁 丑/辰 戌/丑 未/戌", "子辰戌", "昂星"],
  ["冬蛇掩目（觀月經注）", "乙未", "寅", "辰", null, "亥寅巳", "昂星"],
  ["別責", "丙辰", "辰", "卯", "午/丙 未/午 巳/辰 午/巳", "亥午午", "別責"],
  ["八專", "甲寅", "丑", "辰", null, "丑亥亥", "八專"],
  ["八專（帷簿不修）", "丁未", "辰", "丑", null, "亥戌戌", "八專"],
  ["八專（獨足）", "己未", "酉", "未", null, "酉酉酉", "八專"],
  ["八專（注文）", "庚申", "亥", "申", null, "丑亥亥", "八專"],
  ["伏吟（有剋取干上）", "癸巳", "午", "午", null, "丑戌未", "伏吟"],
  ["伏吟・自任", "丙辰", "申", "申", null, "巳申寅", "伏吟"],
  ["伏吟・自信", "丁丑", "未", "未", null, "丑戌未", "伏吟"],
  ["伏吟・杜傳", "壬辰", "酉", "酉", null, "亥辰戌", "伏吟"],
  ["返吟", "庚戌", "申", "寅", "寅/庚 申/寅 辰/戌 戌/辰", "寅申寅", "返吟"],
  ["返吟・井欄射", "辛丑", "亥", "巳", "辰/辛 戌/辰 未/丑 丑/未", "亥未辰", "返吟"],
];
for (const [name, gz, jiang, shi, four, three, method] of LIUREN_CASES) {
  test(`大六壬 ${name}：${gz}日${jiang}將加${shi}時`, () => {
    const r = ke(gz, jiang, shi);
    if (four) assert.equal(sike(r), four, "四課");
    assert.equal(chuan(r), three, "三傳");
    assert.equal(r.method, method, "取傳門類");
  });
}

// 涉害細目（見機、察微、綴瑕）的命名，原書各例所依的判準不一致，這裡只驗證屬於涉害；三傳已在上面逐例驗證
test("大六壬 課體名稱：元首、重審、知一、涉害、井欄射、杜傳", () => {
  assert.match(ke("甲子", "子", "卯").keName, /元首/);
  assert.match(ke("丙戌", "申", "巳").keName, /重審/);
  assert.match(ke("壬辰", "辰", "巳").keName, /知一/);
  assert.match(ke("庚子", "申", "戌").keName, /涉害/);
  assert.match(ke("庚戌", "申", "辰").keName, /涉害/);
  assert.match(ke("甲午", "午", "辰").keName, /涉害/);
  assert.match(ke("辛丑", "亥", "巳").keName, /井欄射/);
  assert.match(ke("壬辰", "酉", "酉").note, /杜傳/);
});

test("大六壬 涉害深度計數（《六壬大全》卷五原文：丑加卯一重、亥加丑五重；觀月經注：子加辰四重）", () => {
  assert.equal(LR.sheHai(z("丑"), z("卯")), 1);
  assert.equal(LR.sheHai(z("亥"), z("丑")), 5);
  assert.equal(LR.sheHai(z("子"), z("辰")), 4);
  // 綴瑕例：「辰加寅卯木一重…申加午歷丁火一重」
  assert.equal(LR.sheHai(z("辰"), z("寅")), 1);
  assert.equal(LR.sheHai(z("申"), z("午")), 1);
});

test("大六壬 天地盤：月將加占時，天盤依序順佈", () => {
  const r = ke("甲子", "子", "卯");
  // 子將加卯：地盤卯上為子，辰上丑……
  assert.equal(r.plate[z("卯")].heavenName, "子");
  assert.equal(r.plate[z("辰")].heavenName, "丑");
  assert.equal(r.plate[z("寅")].heavenName, "亥");
  for (let q = 0; q < 12; q++) assert.equal(r.plate[q].heaven, (q - 3 + 12) % 12);
});

test("大六壬 十二天將：貴人臨亥至辰順佈、臨巳至戌逆佈，十二將各一", () => {
  // 甲日晝貴（甲戊庚牛羊）在丑；子將加卯時，天盤丑臨地盤辰 → 順行
  const r = ke("甲子", "子", "卯");
  assert.equal(r.guiren.name, "丑");
  assert.equal(r.guiren.dir, "順");
  assert.equal(r.plate[z("辰")].general, "貴人");
  assert.equal(r.plate[z("巳")].general, "螣蛇");
  assert.equal(r.plate[z("卯")].general, "天后");
  assert.equal(new Set(r.plate.map((c) => c.general)).size, 12);
  // 子將加酉：天盤丑臨地盤戌 → 逆行
  const r2 = ke("甲子", "子", "酉");
  assert.equal(r2.guiren.dir, "逆");
  assert.equal(r2.plate[z("戌")].general, "貴人");
  assert.equal(r2.plate[z("酉")].general, "螣蛇");
});

test("大六壬 貴人流派：六壬陰陽貴（甲羊戊庚牛）甲日晝貴在未、夜貴在丑", () => {
  const d = LR.chart({ dayGan: 0, dayZhi: 0, jiang: 0, shi: 3, day: true, guiren: "liuren" });
  const n = LR.chart({ dayGan: 0, dayZhi: 0, jiang: 0, shi: 3, day: false, guiren: "liuren" });
  assert.equal(d.guiren.name, "未");
  assert.equal(n.guiren.name, "丑");
  const g = LR.chart({ dayGan: 6, dayZhi: 0, jiang: 0, shi: 3, day: true, guiren: "gengxin" });
  assert.equal(g.guiren.name, "午", "庚辛逢馬虎：庚日晝貴在午");
});

test("大六壬 遁干、旬空、六親", () => {
  const r = ke("甲子", "子", "卯"); // 甲子旬：戌亥空
  assert.equal(r.kongName, "戌亥");
  assert.equal(r.xun, "甲子旬");
  const c = r.chuan; // 三傳 午卯子
  assert.deepEqual(c.map((x) => x.dun), ["庚", "丁", "甲"]);
  assert.deepEqual(c.map((x) => x.liuqin), ["子孫", "兄弟", "父母"]);
  const r2 = ke("庚戌", "申", "寅"); // 甲辰旬：寅卯空
  assert.equal(r2.kongName, "寅卯");
  assert.equal(r2.chuan[0].dun, null);
  assert.equal(r2.chuan[0].kong, true);
});

test("大六壬 神煞：日德、日祿、驛馬、天喜", () => {
  const r = LR.chart({ dayGan: 0, dayZhi: 0, jiang: 0, shi: 3, monthZhi: 2 });
  const s = Object.fromEntries(r.shensha.map((x) => [x.name, x.zhiName]));
  assert.equal(s["日德"], "寅");
  assert.equal(s["日祿"], "寅");
  assert.equal(s["驛馬"], "寅"); // 申子辰馬在寅
  assert.equal(s["天喜"], "戌"); // 春月天喜在戌
});

test("大六壬 中氣換將：雨水後用亥將、春分後用戌將；精確時刻與整日的差別", () => {
  // 2026 年雨水（北京時間 2026-02-18 23:52 左右，以 lunar-javascript 為準）
  const t = LR.monthGeneral(2026, 2, 18, 12, 0, true);
  assert.equal(t.zhi, 0, "雨水交節前仍是子將");
  assert.equal(LR.monthGeneral(2026, 2, 18, 12, 0, false).zhi, 11, "整日換將：雨水當天即用亥將");
  assert.equal(LR.monthGeneral(2026, 3, 1, 12, 0, true).zhi, 11);
  assert.equal(LR.monthGeneral(2026, 4, 1, 12, 0, true).zhi, 10);
});

/* 晝夜分界兩種設定（內部一致性；日出日落為 NOAA 簡化公式，只檢查合理範圍） */
test("大六壬 晝夜分界：卯酉法與日出日落法在夏至傍晚結果不同", () => {
  const s = LR.sunTimes(2026, 6, 21); // 台北
  assert.ok(s.rise > 4.8 && s.rise < 5.4, `日出 ${s.rise}`);
  assert.ok(s.set > 18.5 && s.set < 19.1, `日落 ${s.set}`);
  const w = LR.sunTimes(2026, 12, 21);
  assert.ok(w.set - w.rise < s.set - s.rise, "冬至白天比夏至短");
  // 18:20 屬酉時：卯酉法算夜，但夏至此時太陽還沒下山
  const base = { y: 2026, m: 6, d: 21, hh: 18, mm: 20, shi: 9 };
  assert.equal(LR.isDaytime({ ...base, dayNight: "maoyou" }), false);
  assert.equal(LR.isDaytime({ ...base, dayNight: "sun" }), true);
  const t = { y: 2026, m: 6, d: 21, hh: 18, mm: 20 };
  assert.equal(LR.fromTime(t, { dayNight: "maoyou" }).input.day, false);
  assert.equal(LR.fromTime(t, { dayNight: "sun" }).input.day, true);
  assert.equal(LR.fromTime(t, { dayNight: "sun", forceDay: "night" }).input.day, false, "強制夜貴");
});

test("大六壬 換日時刻：23:30 子初換日算次日，子正換日仍算當日", () => {
  const t = { y: 2026, m: 12, d: 6, hh: 23, mm: 30 };
  const a = LR.fromTime(t, { ziChange: "23" }), b = LR.fromTime(t, { ziChange: "0" });
  assert.equal(b.dayGz, "甲寅");
  assert.equal(a.dayGz, "乙卯");
  assert.equal(a.shiName, "子時");
});

test("大六壬 依時間起課回傳四柱與日干支", () => {
  const r = LR.fromTime({ y: 2026, m: 12, d: 6, hh: 15, mm: 0 }, {});
  assert.equal(r.dayGz, "甲寅");
  assert.equal(r.shiName, "申時");
  assert.equal(r.time.hourGz, "壬申");
  assert.equal(r.input.jiang, 2, "小雪後寅將");
});

test("大六壬 720 課全部可排、三傳都在十二支內", () => {
  for (let n = 0; n < 60; n++)
    for (let off = 0; off < 12; off++) {
      const r = LR.chart({ dayGan: n % 10, dayZhi: n % 12, jiang: off, shi: 0, day: true });
      assert.equal(r.chuanZhi.length, 3);
      r.chuanZhi.forEach((c) => assert.ok(c >= 0 && c < 12));
    }
});

/* ---------------- 奇門遁甲 ----------------
 * 參考例出處：china95 奇門排盤（https://www.china95.net/paipan/qimen/qimen.asp ，轉盤，
 *   PPfanghua=0 拆補、1 置閏）；例 A 的拆補陽四、置閏陽五另見知乎專欄
 *   https://zhuanlan.zhihu.com/p/2036152498474447007 。
 *   宮位以洛書數表示；「值使落五宮」指寄宮前的原始宮位（raw）。 */
const qm = (t, method) => QM.fromTime(t, { method });

test("奇門 例A 2026-04-20 02:16 拆補：清明上元陽遁四局，值符天輔落三宮，值使杜門落五宮", () => {
  const r = qm({ y: 2026, m: 4, d: 20, hh: 2, mm: 16 }, "chaibu");
  assert.equal(r.gz.day + r.gz.hour, "甲子乙丑");
  assert.equal(r.ding.qiName, "清明");
  assert.equal(r.ding.yuanName, "上元");
  assert.equal(r.dunName, "陽遁四局");
  assert.equal(r.xunYi, "戊");
  assert.equal(r.zhiFu.star, "天輔");
  assert.equal(r.zhiFu.palace, 3);
  assert.equal(r.zhiShi.door, "杜門");
  assert.equal(r.zhiShi.raw, 5);
});
test("奇門 例A 2026-04-20 02:16 置閏：穀雨上元陽遁五局，值符天禽落四宮，值使死門落六宮", () => {
  const r = qm({ y: 2026, m: 4, d: 20, hh: 2, mm: 16 }, "zhirun");
  assert.equal(r.ding.qiName, "穀雨");
  assert.equal(r.ding.yuanName, "上元");
  assert.equal(r.dunName, "陽遁五局");
  assert.equal(r.zhiFu.star, "天禽");
  assert.equal(r.zhiFu.palace, 4);
  assert.equal(r.zhiShi.door, "死門");
  assert.equal(r.zhiShi.palace, 6);
});
test("奇門 例B 2024-12-22 12:00 拆補：冬至下元陽遁四局，旬首己，天禽落八宮，死門落四宮", () => {
  const r = qm({ y: 2024, m: 12, d: 22, hh: 12 }, "chaibu");
  assert.equal(r.gz.day + r.gz.hour, "庚申壬午");
  assert.equal(r.ding.qiName + r.ding.yuanName, "冬至下元");
  assert.equal(r.dunName, "陽遁四局");
  assert.equal(r.xunShou, "甲戌己");
  assert.equal(r.zhiFu.star, "天禽");
  assert.equal(r.zhiFu.palace, 8);
  assert.equal(r.zhiShi.door, "死門");
  assert.equal(r.zhiShi.palace, 4);
});
test("奇門 例B 2024-12-22 12:00 置閏：大雪（閏）下元陰遁一局，天英落六宮，景門落一宮", () => {
  const r = qm({ y: 2024, m: 12, d: 22, hh: 12 }, "zhirun");
  assert.equal(r.ding.qi, "大雪");
  assert.equal(r.ding.run, true);
  assert.equal(r.ding.yuanName, "下元");
  assert.equal(r.dunName, "陰遁一局");
  assert.equal(r.zhiFu.star, "天英");
  assert.equal(r.zhiFu.palace, 6);
  assert.equal(r.zhiShi.door, "景門");
  assert.equal(r.zhiShi.palace, 1);
});
test("奇門 例C 2024-12-12 12:00 拆補與置閏相同：陰遁四局，天沖落九宮，傷門落四宮", () => {
  for (const m of ["chaibu", "zhirun"]) {
    const r = qm({ y: 2024, m: 12, d: 12, hh: 12 }, m);
    assert.equal(r.dunName, "陰遁四局", m);
    assert.equal(r.zhiFu.star, "天沖", m);
    assert.equal(r.zhiFu.palace, 9, m);
    assert.equal(r.zhiShi.door, "傷門", m);
    assert.equal(r.zhiShi.palace, 4, m);
  }
});
test("奇門 陰盤（王鳳麟派）2023-04-06 20:00：4+2+16+11=33，陽遁六局，旬首甲戌己，值符天柱，值使驚門", () => {
  // 出處：知乎專欄 https://zhuanlan.zhihu.com/p/675536607
  const r = qm({ y: 2023, m: 4, d: 6, hh: 20 }, "yinpan");
  assert.equal(r.ding.sum, 33);
  assert.equal(r.dunName, "陽遁六局");
  assert.equal(r.xunShou, "甲戌己");
  assert.equal(r.zhiFu.star, "天柱");
  assert.equal(r.zhiShi.door, "驚門");
});

/* 九宮完整比對：china95 轉盤奇門（https://www.china95.net/paipan/qimen/qimen.asp ，POST y,m,d,h,min、mod=1、
 *   PPfangshi=1、PPfanghua=0 拆補／1 置閏），2026-12-06 抓取，逐宮抄錄八神、八門、九星（含寄宮的天禽）、
 *   天盤干（寄宮時含中五宮的干）與地盤干。格式「宮:八神 八門 九星(天盤干)地盤干」，天盤干與九星依字碼排序。 */
const QM_FULL = [
  ["A 拆補", [2026, 4, 20, 2, 16], "chaibu", "己", "1:九地驚門天任(壬)丁 2:六合杜門天柱(辛)丙 3:值符休門天輔(戊)乙 4:螣蛇生門天英(癸)戊 6:玄武死門天蓬(丁)庚 7:白虎景門天心(庚)辛 8:九天開門天沖(乙)壬 9:太陰傷門天禽天芮(丙己)癸"],
  ["A 置閏", [2026, 4, 20, 2, 16], "zhirun", "戊", "1:玄武驚門天沖(丙)癸 2:太陰杜門天心(己)丁 3:九天休門天英(壬)丙 4:值符生門天禽天芮(丁戊)乙 6:白虎死門天任(辛)己 7:六合景門天蓬(癸)庚 8:九地開門天輔(乙)辛 9:螣蛇傷門天柱(庚)壬"],
  ["B 拆補", [2024, 12, 22, 12, 0], "chaibu", "己", "1:九天傷門天英(癸)丁 2:白虎開門天任(壬)丙 3:螣蛇景門天柱(辛)乙 4:太陰死門天心(庚)戊 6:九地生門天輔(戊)庚 7:玄武休門天沖(乙)辛 8:值符杜門天禽天芮(丙己)壬 9:六合驚門天蓬(丁)癸"],
  ["B 置閏", [2024, 12, 22, 12, 0], "zhirun", "癸", "1:九天景門天禽天芮(乙癸)戊 2:太陰生門天沖(丙)乙 3:玄武驚門天心(壬)丙 4:白虎開門天蓬(戊)丁 6:值符杜門天英(己)壬 7:螣蛇傷門天輔(丁)辛 8:九地死門天柱(辛)庚 9:六合休門天任(庚)己"],
  ["C 拆補", [2024, 12, 12, 12, 0], "chaibu", "乙", "1:白虎開門天柱(丁)辛 2:九天景門天輔(戊)庚 3:太陰生門天蓬(辛)己 4:螣蛇傷門天任(癸)戊 6:玄武驚門天禽天芮(乙庚)丙 7:九地死門天英(壬)丁 8:六合休門天心(丙)癸 9:值符杜門天沖(己)壬"],
  ["D 拆補", [2025, 7, 15, 9, 30], "chaibu", "丁", "1:螣蛇驚門天心(癸)己 2:白虎杜門天英(庚)戊 3:九天休門天任(辛)乙 4:九地生門天沖(乙)丙 6:太陰死門天柱(壬)癸 7:六合景門天禽天芮(丁戊)壬 8:值符開門天蓬(己)辛 9:玄武傷門天輔(丙)庚"],
  ["E 拆補", [2023, 10, 3, 18, 45], "chaibu", "庚", "1:玄武休門天任(乙)丁 2:值符死門天柱(戊)癸 3:六合傷門天輔(辛)壬 4:太陰杜門天英(丙)辛 6:九地開門天蓬(丁)己 7:九天驚門天心(己)戊 8:白虎生門天沖(壬)乙 9:螣蛇景門天禽天芮(庚癸)丙"],
];
const srt = (a) => [...a].sort().join("");
for (const [name, [y, m, d, hh, mm], method, center, grid] of QM_FULL) {
  test(`奇門 九宮完整比對 例${name} ${y}-${m}-${d} ${hh}:${String(mm).padStart(2, "0")}（china95）`, () => {
    const r = qm({ y, m, d, hh, mm }, method);
    assert.equal(r.byNo[5].earth[0], center, "中五宮地盤干");
    const mine = [1, 2, 3, 4, 6, 7, 8, 9].map((n) => {
      const p = r.byNo[n];
      return `${n}:${p.god}${p.door}${srt(p.star)}(${srt(p.heaven)})${p.earth[0]}`;
    }).join(" ");
    assert.equal(mine, grid);
  });
}

/* 以下為內部一致性檢查（無外部參考值） */
test("奇門 轉盤一致性：九星八門八神各一、值符星落時干宮、值符神與值符星同宮", () => {
  for (const yang of [true, false])
    for (let ju = 1; ju <= 9; ju++)
      for (let h = 0; h < 60; h++) {
        const r = QM.chart({ yang, ju, hourGan: h % 10, hourZhi: h % 12 });
        const outer = r.palaces.filter((p) => p.no !== 5);
        assert.equal(new Set(outer.flatMap((p) => p.star)).size, 9);
        assert.equal(new Set(outer.map((p) => p.door)).size, 8);
        assert.equal(new Set(outer.map((p) => p.god)).size, 8);
        assert.ok(r.byNo[r.zhiFu.palace].star.includes(r.zhiFu.star));
        assert.equal(r.byNo[r.zhiFu.palace].god, "值符");
        assert.equal(r.byNo[r.zhiShi.palace].door, r.zhiShi.door);
        // 天盤干：值符星帶著旬首儀到時干宮
        assert.ok(r.byNo[r.zhiFu.palace].heaven.includes(r.xunYi));
      }
});
test("奇門 地盤：陽遁戊起局數順佈、陰遁逆佈", () => {
  const y = QM.chart({ yang: true, ju: 1, hourGan: 0, hourZhi: 0 });
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => y.byNo[n].earth[0]), ["戊", "己", "庚", "辛", "壬", "癸", "丁", "丙", "乙"]);
  const n = QM.chart({ yang: false, ju: 9, hourGan: 0, hourZhi: 0 });
  assert.deepEqual([9, 8, 7, 6, 5, 4, 3, 2, 1].map((k) => n.byNo[k].earth[0]), ["戊", "己", "庚", "辛", "壬", "癸", "丁", "丙", "乙"]);
});
test("奇門 中五寄宮設定：一律寄坤二，或陽遁寄艮八、陰遁寄坤二", () => {
  for (const yang of [true, false])
    for (let ju = 1; ju <= 9; ju++) {
      const kun = QM.chart({ yang, ju, hourGan: 0, hourZhi: 0, jiGong: "kun" });
      const gk = QM.chart({ yang, ju, hourGan: 0, hourZhi: 0, jiGong: "genkun" });
      assert.equal(kun.jiPalace, 2);
      assert.equal(gk.jiPalace, yang ? 8 : 2);
      assert.ok(kun.byNo[2].earth.includes(kun.center));
      assert.ok(gk.byNo[gk.jiPalace].earth.includes(gk.center));
      // 天禽永遠跟著寄宮的星走
      const qin = gk.palaces.find((p) => p.star.includes("天禽"));
      assert.ok(qin.star.includes(QM.STAR[gk.jiPalace]));
    }
  // 陰遁兩種設定結果完全相同
  const a = QM.chart({ yang: false, ju: 4, hourGan: 2, hourZhi: 6, jiGong: "kun" });
  const b = QM.chart({ yang: false, ju: 4, hourGan: 2, hourZhi: 6, jiGong: "genkun" });
  assert.deepEqual(a.palaces, b.palaces);
});

test("奇門 換日時刻：23:30 子初換日時日柱為次日，子正換日仍為當日；時柱相同", () => {
  const t = { y: 2024, m: 12, d: 22, hh: 23, mm: 30 };
  const a = QM.timeInfo(t, { ziChange: "23" }), b = QM.timeInfo(t, { ziChange: "0" });
  assert.equal(b.gz.day, "庚申");
  assert.equal(a.gz.day, "辛酉");
  assert.equal(a.gz.hour.charAt(1), "子");
  assert.equal(a.dayN - b.dayN, 1);
});

test("奇門 手動起盤：時干與時支陰陽不配要報錯、局數範圍檢查", () => {
  assert.throws(() => QM.chart({ yang: true, ju: 1, hourGan: 0, hourZhi: 1 }), /陰陽/);
  assert.throws(() => QM.chart({ yang: true, ju: 0, hourGan: 0, hourZhi: 0 }), /局數/);
});

test("奇門 置閏：芒種、大雪才會置閏，且每次間隔約兩年半到三年", () => {
  const ev = [];
  let prev = null;
  for (let i = 0; i < 365 * 12; i += 1) {
    const dt = new Date(Date.UTC(2014, 0, 1) + i * 864e5);
    const T = QM.timeInfo({ y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), hh: 12 });
    const J = QM.juZhirun(T);
    if (J.run && !prev) ev.push({ day: i, qi: J.qi });
    prev = J.run;
  }
  assert.ok(ev.length >= 3);
  ev.forEach((e) => assert.ok(e.qi === "芒种" || e.qi === "大雪"));
  for (let k = 1; k < ev.length; k++) {
    const gap = ev[k].day - ev[k - 1].day;
    assert.ok(gap > 700 && gap < 1200, `閏間隔 ${gap} 天`);
  }
});
