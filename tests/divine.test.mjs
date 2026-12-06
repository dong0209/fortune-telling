// 占卜類進階：六爻（大衍、各起卦法、伏神、六獸、旺衰、進退）、梅花（錯綜、體用、卦氣）、塔羅洗切挑牌
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { FT } from "./platform.mjs";

const require = createRequire(import.meta.url);
const { Solar } = require("lunar-javascript");
const { core: C, iching: I, draw: D } = FT;
const ctx = (dayGz, monthZhi) => ({ dayGan: C.GAN.indexOf(dayGz[0]), dayZhi: C.ZHI.indexOf(dayGz[1]), monthZhi: C.ZHI.indexOf(monthZhi) });
const Z = (ch) => C.ZHI.indexOf(ch);
const byName = (full) => { for (let n = 1; n <= 64; n++) { const h = I.hexByNo(n); if (h.full === full) return h; } return null; };

test("大衍筮法：大量模擬 9/6/7/8 的機率接近 3/16、1/16、5/16、7/16（1:5:7:3）", () => {
  const rng = C.seeded("dayan-test"), N = 160000, cnt = { 6: 0, 7: 0, 8: 0, 9: 0 };
  for (let i = 0; i < N; i++) {
    const r = I.dayanLine(rng);
    cnt[r.value]++;
    // 三變的規則：第一變去 5 或 9 根，第二、三變去 4 或 8 根
    assert.ok([5, 9].includes(r.steps[0].removed));
    assert.ok([4, 8].includes(r.steps[1].removed) && [4, 8].includes(r.steps[2].removed));
    assert.equal(r.steps[0].total, 49);
  }
  const p = (v) => cnt[v] / N;
  assert.ok(Math.abs(p(9) - 3 / 16) < 0.006, `9=${p(9)}`);
  assert.ok(Math.abs(p(6) - 1 / 16) < 0.006, `6=${p(6)}`);
  assert.ok(Math.abs(p(7) - 5 / 16) < 0.006, `7=${p(7)}`);
  assert.ok(Math.abs(p(8) - 7 / 16) < 0.006, `8=${p(8)}`);
  assert.equal(I.dayanCast(rng).length, 6);
});

test("三枚錢搖卦：6/7/8/9 機率接近 1:3:3:1", () => {
  const rng = C.seeded("coin-test"), N = 80000, cnt = { 6: 0, 7: 0, 8: 0, 9: 0 };
  for (let i = 0; i < N; i++) cnt[I.tossCoins(rng).value]++;
  [[6, 1 / 8], [7, 3 / 8], [8, 3 / 8], [9, 1 / 8]].forEach(([v, e]) => assert.ok(Math.abs(cnt[v] / N - e) < 0.008));
});

test("時間起卦（年支數＋月＋日為上卦，加時為下卦與動爻）：《梅花易數》牡丹占 巳年三月十六日卯時得姤之鼎", () => {
  const R = I.meihuaByTime(Z("巳"), 3, 16, Z("卯"));
  assert.equal(R.hex.full, "天風姤");
  assert.equal(R.moving, 5);
  assert.equal(R.changed.full, "火風鼎");
  assert.equal(R.ti.n, "巽"); assert.equal(R.yong.n, "乾");
  assert.equal(R.relName, "用剋體");
  // 換成六爻的數值：初爻陰、五爻老陽
  assert.deepEqual(I.valuesFromCast(R.hex.lines, R.moving), [8, 7, 7, 7, 9, 7]);
});

test("時間起卦接上農曆：2024-02-10 午時（甲辰年正月初一）→ 上艮下坎，二爻動", () => {
  const l = Solar.fromYmdHms(2024, 2, 10, 12, 0, 0).getLunar();
  assert.equal(C.ZHI[l.getYearZhiIndex()], "辰");
  const R = I.meihuaByTime(l.getYearZhiIndex(), Math.abs(l.getMonth()), l.getDay(), l.getTimeZhiIndex());
  // (5+1+1)=7 艮；7+7=14 → 6 坎；14 % 6 = 2
  assert.equal(R.hex.full, "山水蒙");
  assert.equal(R.moving, 2);
});

test("報數、字數、類象方位、手動起卦的卦象計算", () => {
  // 一個數 10、子時：上卦 10→2 兌，下卦 11→3 離，動爻 11→5
  let R = I.meihuaByNumbers([10], Z("子"));
  assert.equal(R.hex.full, "澤火革"); assert.equal(R.moving, 5);
  // 兩個數 7、15、子時：上 7 艮、下 15→7 艮、動爻 7+15+1=23→5
  R = I.meihuaByNumbers([7, 15], Z("子"));
  assert.equal(R.hex.full, "艮為山"); assert.equal(R.moving, 5);
  // 兩數不加時：7+15=22→4
  assert.equal(I.meihuaByNumbers([7, 15], Z("子"), { addHour: false }).moving, 4);
  // 三個數 3、8、6：上 3 離、下 8 坤、動爻 17→5
  R = I.meihuaByNumbers([3, 8, 6], Z("午"));
  assert.equal(R.hex.full, "火地晉"); assert.equal(R.moving, 5);
  assert.throws(() => I.meihuaByNumbers([], 0));
  // 字數 5：上卦少一字 2 兌、下卦 3 離、動爻 5
  R = I.meihuaByChars(5, 0);
  assert.equal(R.hex.full, "澤火革"); assert.equal(R.moving, 5);
  assert.equal(I.meihuaByChars(5, Z("丑"), { addHour: true }).moving, 1); // 5+2=7→1
  assert.throws(() => I.meihuaByChars(1, 0));
  // 類象方位：老人（乾 1）從西南（坤 8）來，辰時（5）：動爻 1+8+5=14→2
  R = I.meihuaByImage(1, 8, Z("辰"));
  assert.equal(R.hex.full, "天地否"); assert.equal(R.moving, 2);
  assert.equal(I.TRI_DIR[8], "西南");
  // 手動：選本卦乾、變卦姤 → 初爻老陽
  assert.deepEqual(I.valuesFromPair(byName("乾為天").lines, byName("天風姤").lines), [9, 7, 7, 7, 7, 7]);
  assert.deepEqual(I.valuesFromCast([1, 0, 1, 0, 1, 0], [2, 6]), [7, 6, 7, 8, 7, 6]);
});

/* ---------------- 筆畫起卦（vendor/strokes.js，取自 Unicode Unihan） ---------------- */
const STK = require("../docs/assets/vendor/strokes.js");
I.useStrokes(STK);
const strokesOf = (s, opt) => Array.from(s).map((ch) => I.strokesOf(ch, opt).n);

test("筆畫資料：編碼完整、收常用繁簡字", () => {
  const un = (s) => s.replace(/~([0-9a-z]+)\./g, (m, l) => "0".repeat(parseInt(l, 36)));
  assert.equal(STK.base, 0x4e00);
  assert.equal(un(STK.m).length, 0x9fff - 0x4e00 + 1);
  assert.equal(un(STK.k).length, 0x9fff - 0x4e00 + 1);
  const n = [...un(STK.m)].filter((c) => c !== "0").length;
  assert.ok(n >= 15000 && n <= 17000, `收字 ${n}`);
  // 常用繁體、簡體字都要查得到
  for (const ch of "的一是不了人我在有他這個們中來上大為和國地到以說時要就出會可也你對生能而子那得於著下自之年過發後作里用道行所然家種事成方多經麼去法學如都同現當沒動面起看定天分還進好小部其些主樣理心她本前開但因只從想實日军这个们说时后发经么学") assert.ok(I.strokesOf(ch).n > 0, ch);
  // 非 CJK 基本區或罕用字回傳 null
  assert.equal(I.strokesOf("A").n, null);
  assert.equal(I.strokesOf("𠀀").n, null);
});

test("現代筆畫依 Unihan 18.0 kTotalStrokes：國 11、龍 16、水 4、明 8、草 10、花 8、骨 10", () => {
  assert.deepEqual(strokesOf("國龍水明草花骨"), [11, 16, 4, 8, 10, 8, 10]);
  assert.deepEqual(strokesOf("国龙"), [8, 5]); // 簡體字用自己的筆畫
  assert.equal(I.strokesOf("國").src, "modern");
});

test("康熙筆畫：康熙部首原形筆畫＋kRSKangXi 部外筆畫（Unihan 15.0：江 85.3、陳 170.8、郭 163.8、草 140.6、王 96.-1、國 31.8）", () => {
  const kx = { mode: "kangxi" };
  // 水 4＋3、阜 8＋8、邑 7＋8、艸 6＋6、玉 5－1、囗 3＋8
  assert.deepEqual(strokesOf("江陳郭草王國", kx), [7, 16, 15, 12, 4, 11]);
  // 簡化字改取繁體字的康熙筆畫
  assert.equal(I.strokesOf("陈", kx).n, 16);
  assert.equal(I.strokesOf("陈", kx).src, "kangxi");
  // 數字預設依字義計，可關閉
  assert.deepEqual(strokesOf("四五六七八九十", kx), [4, 5, 6, 7, 8, 9, 10]);
  assert.equal(I.strokesOf("四", kx).src, "numeral");
  assert.equal(I.strokesOf("四", { mode: "kangxi", numerals: false }).n, 5); // 囗 3＋2
  assert.equal(I.strokesOf("四").n, 5); // 現代筆畫不受影響
});

test("梅花筆畫起卦：《梅花易數》卷一西林寺牌額占（西 7 畫、林 8 畫得山地剝三爻動；林添兩勾 10 畫得山澤損五爻動變中孚）", () => {
  let R = I.meihuaByStrokes([7, 8], Z("子"));
  assert.equal(R.hex.full, "山地剝"); assert.equal(R.moving, 3); assert.equal(R.changed.full, "艮為山");
  assert.deepEqual(R.strokes, { rule: "halves", split: 1, up: 7, lo: 8, total: 15, mv: 15 });
  R = I.meihuaByStrokes([7, 10], Z("子"));
  assert.equal(R.hex.full, "山澤損"); assert.equal(R.moving, 5); assert.equal(R.changed.full, "風澤中孚");
  // 動爻加時辰（選項）：15＋申時 9＝24→6
  assert.equal(I.meihuaByStrokes([7, 8], Z("申"), { addHour: true }).moving, 6);
});

test("梅花筆畫起卦：兩字上下、三字一上二下、多字平分上少下多；一字左右分或比照報一數（正推）", () => {
  // 「國龍」現代筆畫 11、16：上 11→3 離、下 16→8 坤、動爻 27→3
  let R = I.meihuaByStrokes(strokesOf("國龍"), Z("子"));
  assert.equal(R.hex.full, "火地晉"); assert.equal(R.moving, 3);
  assert.equal(I.meihuaByStrokes(strokesOf("國龍"), Z("子"), { addHour: true }).moving, 4); // 27＋1
  // 三字 3、4、5：上卦一字 3 離、下卦二字 9→1 乾、動爻 12→6
  R = I.meihuaByStrokes([3, 4, 5], 0);
  assert.equal(R.hex.full, "火天大有"); assert.equal(R.moving, 6); assert.equal(R.strokes.split, 1);
  // 四字 1、2、3、4：上 3 離、下 7 艮、動爻 10→4
  R = I.meihuaByStrokes([1, 2, 3, 4], 0);
  assert.equal(R.hex.full, "火山旅"); assert.equal(R.moving, 4);
  // 五字各 1 畫：上二字 2 兌、下三字 3 離、動爻 5（與字數起卦五字一致）
  R = I.meihuaByStrokes([1, 1, 1, 1, 1], 0);
  assert.equal(R.hex.full, "澤火革"); assert.equal(R.moving, 5);
  // 一字 8 畫、子時：上 8 坤、下 8＋1＝9→1 乾、動爻 9→3
  R = I.meihuaByStrokes([8], Z("子"));
  assert.equal(R.hex.full, "地天泰"); assert.equal(R.moving, 3); assert.equal(R.strokes.rule, "single");
  // 一字古法：「明」左半 4、右半 4 → 震為雷，全字 8 畫動二爻
  R = I.meihuaByStrokes([8], Z("子"), { left: 4 });
  assert.equal(R.hex.full, "震為雷"); assert.equal(R.moving, 2); assert.equal(R.strokes.rule, "leftRight");
  assert.throws(() => I.meihuaByStrokes([], 0));
  assert.throws(() => I.meihuaByStrokes([0, 3], 0));
  assert.throws(() => I.meihuaByStrokes([8], 0, { left: 8 }));
  // 存成六爻：本卦＋動爻轉 6/7/8/9
  R = I.meihuaByStrokes([7, 8], 0);
  assert.deepEqual(I.valuesFromCast(R.hex.lines, R.moving), [8, 8, 6, 8, 8, 7]);
});

test("伏神：本宮首卦取伏——天風姤妻財寅木伏二爻亥水下、地天泰父母巳火伏二爻寅木下", () => {
  const gou = I.liuyao([8, 7, 7, 7, 7, 7], ctx("甲子", "寅"));
  assert.equal(gou.fushen.length, 1);
  const f = gou.fushen[0];
  assert.equal(f.qin + f.gan + f.zhi + f.wx, "妻財甲寅木");
  assert.equal(f.pos, 2);
  assert.equal(gou.lines[1].zhi, "亥");
  assert.equal(f.feiRel, "飛神生伏神"); // 亥水生寅木
  const tai = I.liuyao([7, 7, 7, 8, 8, 8], ctx("甲子", "寅"));
  assert.equal(tai.fushen.length, 1);
  assert.equal(tai.fushen[0].qin + tai.fushen[0].gan + tai.fushen[0].zhi, "父母乙巳");
  assert.equal(tai.fushen[0].pos, 2);
  assert.equal(tai.pure.full, "坤為地");
  // 八純卦六親俱全，沒有伏神
  assert.equal(I.liuyao([7, 7, 7, 7, 7, 7], ctx("甲子", "寅")).fushen.length, 0);
  // 用神不上卦時，判斷會指出伏神位置
  const j = I.liuyao([8, 7, 7, 7, 7, 7], ctx("甲子", "寅"), "wealth").judge;
  assert.equal(j.line, null); assert.equal(j.fu.zhi, "寅");
});

test("六獸依日干：甲乙青龍、丙丁朱雀、戊勾陳、己螣蛇、庚辛白虎、壬癸玄武（由初爻起）", () => {
  const start = { 甲: "青龍", 乙: "青龍", 丙: "朱雀", 丁: "朱雀", 戊: "勾陳", 己: "螣蛇", 庚: "白虎", 辛: "白虎", 壬: "玄武", 癸: "玄武" };
  C.GAN.forEach((g, gi) => {
    const R = I.liuyao([7, 7, 7, 7, 7, 7], { dayGan: gi, dayZhi: gi % 12, monthZhi: 2 });
    assert.equal(R.lines[0].shen, start[g], g);
    const k = I.LIUSHEN.indexOf(start[g]);
    assert.deepEqual(R.lines.map((l) => l.shen), [0, 1, 2, 3, 4, 5].map((i) => I.LIUSHEN[(k + i) % 6]));
  });
});

test("旺相休囚死：當令者旺、令生者相、生令者休、剋令者囚、令剋者死；月與日分別計算", () => {
  const W = (z, wx) => I.wangShuai(C.ZHI_WX[Z(z)], C.WX.indexOf(wx));
  assert.deepEqual(["木", "火", "水", "金", "土"].map((w) => W("寅", w)), ["旺", "相", "休", "囚", "死"]);
  assert.deepEqual(["金", "水", "土", "火", "木"].map((w) => W("酉", w)), ["旺", "相", "休", "囚", "死"]);
  assert.equal(W("辰", "土"), "旺"); assert.equal(W("辰", "金"), "相");
  const R = I.liuyao([7, 7, 7, 7, 7, 7], ctx("丙午", "寅"));
  // 乾為天：子水 寅木 辰土 午火 申金 戌土
  assert.deepEqual(R.lines.map((l) => l.season), ["休", "旺", "死", "相", "囚", "死"]);
  assert.deepEqual(R.lines.map((l) => l.riSeason), ["囚", "休", "相", "旺", "死", "相"]);
});

test("動爻化進化退、回頭生剋、十二長生與暗動日破", () => {
  assert.equal(I.jinTui(Z("寅"), Z("卯")), "進");
  assert.equal(I.jinTui(Z("卯"), Z("寅")), "退");
  assert.equal(I.jinTui(Z("戌"), Z("丑")), "進");
  assert.equal(I.jinTui(Z("未"), Z("辰")), "退");
  assert.equal(I.jinTui(Z("子"), Z("午")), null);
  assert.equal(I.changSheng(0, Z("未")), "墓"); assert.equal(I.changSheng(0, Z("申")), "絕");
  assert.equal(I.changSheng(4, Z("辰")), "墓"); assert.equal(I.changSheng(3, Z("巳")), "長生");
  // 乾為天初爻動 → 姤：子水化丑土，回頭剋
  const R = I.liuyao([9, 7, 7, 7, 7, 7], ctx("甲子", "寅"), "wealth");
  assert.equal(R.lines[0].change.zhi, "丑");
  assert.equal(R.lines[0].change.rel, "回頭剋");
  // 甲子日：子水生二爻寅木妻財（用神），應記為日辰扶助
  assert.ok(R.judge.notes.some((n) => n.includes("日辰甲子扶助用神")));
  // 午日沖子：乾為天子水在寅月休 → 日破；申月子水相 → 暗動
  assert.equal(I.liuyao([7, 7, 7, 7, 7, 7], ctx("丙午", "寅")).lines[0].riPo, true);
  assert.equal(I.liuyao([7, 7, 7, 7, 7, 7], ctx("丙午", "申")).lines[0].anDong, true);
  // 逐爻直指：每爻一句，提到爻位、六親與六獸
  R.lines.forEach((l, i) => { const s = I.lineReading(R, i); assert.ok(s.startsWith(I.POS_NAME[i])); assert.ok(s.includes(l.qin) && s.includes(l.shen)); });
});

test("錯卦、綜卦：乾錯坤、屯綜蒙、泰綜否、既濟錯綜皆為未濟", () => {
  const cuo = (full) => I.hexByLines(I.cuoLines(byName(full).lines)).full;
  const zong = (full) => I.hexByLines(I.zongLines(byName(full).lines)).full;
  assert.equal(cuo("乾為天"), "坤為地");
  assert.equal(zong("水雷屯"), "山水蒙");
  assert.equal(zong("地天泰"), "天地否");
  assert.equal(cuo("水火既濟"), "火水未濟");
  assert.equal(zong("水火既濟"), "火水未濟");
  const R = I.meihuaByTime(Z("辰"), 12, 17, Z("申")); // 觀梅占 澤火革
  assert.equal(R.cuo.full, "山水蒙");
  assert.equal(R.zong.full, "火風鼎");
});

test("體用：動爻所在為用、另一卦為體；體用生剋與卦氣旺衰", () => {
  // 觀梅占：革卦初爻動，下卦離為用、上卦兌為體，火剋金 → 用剋體
  const R = I.meihuaByTime(Z("辰"), 12, 17, Z("申"), { monthZhi: Z("丑") });
  assert.equal(R.ti.n, "兌"); assert.equal(R.yong.n, "離"); assert.equal(R.relName, "用剋體");
  assert.equal(R.qi.ti, "相"); // 丑土月，土生金
  assert.equal(R.qi.yong, "休"); // 火生土
  // 動在上卦 → 體在下卦
  const S = I.meihua(1, 8, 4); // 天地否，四爻動：用乾、體坤，土生金 → 體生用
  assert.equal(S.ti.n, "坤"); assert.equal(S.yong.n, "乾"); assert.equal(S.relName, "體生用");
  assert.equal(I.meihua(8, 1, 1).relName, "體生用"); // 地天泰，初爻動：用乾、體坤
  assert.equal(I.meihua(2, 1, 1).relName, "體用比和"); // 澤天夬：兌金、乾金
  assert.equal(I.meihua(6, 1, 1).relName, "用生體"); // 水天需初爻動：體坎水、用乾金，金生水
  assert.equal(I.meihua(1, 4, 1).relName, "體剋用"); // 天雷無妄初爻動：體乾金、用震木，金剋木
  assert.equal(I.meihua(3, 6, 1).relName, "用剋體"); // 火水未濟初爻動：體離火、用坎水，水剋火
});

test("塔羅：牌陣齊全、親手洗牌切牌挑牌可重現、存檔可還原", () => {
  const deck = Array.from({ length: 78 }, (_, i) => ({ id: "c" + i, arcana: i < 22 ? "major" : "minor" }));
  ["one", "three", "triangle", "choice", "celtic", "love", "year"].forEach((k) => assert.ok(D.SPREADS[k], k));
  assert.equal(D.SPREADS.year.pos.length, 13);
  assert.equal(D.SPREADS.celtic.pos.length, 10);
  const rng = C.seeded(7);
  let st = D.newDeck(deck);
  st = D.shuffleDeck(st, { rng });
  assert.equal(st.length, 78);
  assert.equal(new Set(st.map((x) => x.card.id)).size, 78);
  const off = D.shuffleDeck(D.newDeck(deck), { rng, reversed: false });
  assert.ok(off.every((x) => !x.rev));
  const sizes = D.cutPiles(78, rng);
  assert.equal(sizes.reduce((a, b) => a + b, 0), 78);
  assert.ok(sizes.every((n) => n >= 14));
  const cut = D.cutDeck(st, 2, sizes);
  assert.equal(cut[0].card.id, st[sizes[0] + sizes[1]].card.id); // 第三疊放到最上面
  assert.equal(cut.length, 78);
  const R = D.pickCards(cut, [5, 0, 40], "three");
  assert.deepEqual(R.cards.map((x) => x.pos), ["過去", "現在", "未來"]);
  assert.equal(R.cards[0].card.id, cut[5].card.id);
  const back = D.unpackCards(deck, "three", D.packCards(R));
  assert.deepEqual(back.cards.map((x) => [x.card.id, x.rev]), R.cards.map((x) => [x.card.id, x.rev]));
  assert.equal(D.newDeck(deck, { majorOnly: true }).length, 22);
});

/* ---------------- 周易原文資料（docs/assets/data/zhouyi.js）與畫面接法 ---------------- */
// 參考：維基文庫《周易》（資料檔 source 欄）。這裡驗證資料與本站卦序、爻象一致，以及版本差異、用九用六的取用規則。
require("../docs/assets/data/zhouyi.js");
const ZY = globalThis.FT_DATA.zhouyi;

test("周易原文：64 卦卦序、爻象、卦名與本站一致，每卦 6 爻辭、6 小象、6 則白話", () => {
  assert.equal(ZY.length, 64);
  for (let n = 1; n <= 64; n++) {
    const h = I.hexByNo(n), e = I.zhouyiFind(ZY, h);
    assert.ok(e, `第 ${n} 卦找不到原文`);
    assert.equal(e.no, n);
    assert.equal(e.lines, h.lines.join(""), `第 ${n} 卦爻象`);
    assert.equal(e.full, h.full, `第 ${n} 卦卦名`);
    assert.ok(e.judgment && e.tuan && e.xiang && e.plain, `第 ${n} 卦卦辭／彖／象／白話`);
    assert.equal(e.yao.length, 6); assert.equal(e.yaoXiang.length, 6); assert.equal(e.yaoPlain.length, 6);
    // 爻題：初爻「初X」、上爻「上X」、中間「X二～X五」，九／六要和爻的陰陽相符
    e.yao.forEach((y, i) => {
      const t = I.yaoTitle(y);
      const want = (h.lines[i] ? "九" : "六");
      assert.equal(t, i === 0 ? "初" + want : i === 5 ? "上" + want : want + "二三四五"[i - 1], `第 ${n} 卦第 ${i + 1} 爻：${y}`);
    });
  }
  // 否卦底本爻題後接逗號，也要取得到爻題；取不到時用爻位名
  assert.equal(I.yaoTitle("初六，拔茅茹以其彙"), "初六");
  assert.equal(I.yaoTitle("用九：見羣龍無首"), "用九");
  assert.equal(I.yaoTitle("", 3), "四爻");
  // 卦序對不上時用爻象找
  assert.equal(I.zhouyiFind(ZY, { no: 99, lines: [1, 1, 1, 1, 1, 1] }).name, "乾");
  assert.equal(I.zhouyiFind(null, I.hexByNo(1)), null);
});

test("周易原文：只有乾坤有用九、用六，且只在六爻皆動時取用", () => {
  const withExtra = ZY.filter((e) => e.extra).map((e) => e.no);
  assert.deepEqual(withExtra, [1, 2]);
  assert.ok(ZY[0].extra.startsWith("用九：") && ZY[1].extra.startsWith("用六："));
  const qian = I.zhouyiFind(ZY, I.hexByNo(1)), kun = I.zhouyiFind(ZY, I.hexByNo(2)), tun = I.zhouyiFind(ZY, I.hexByNo(3));
  const all = [0, 1, 2, 3, 4, 5];
  assert.equal(I.zhouyiFields(qian, all).useExtra, true);
  assert.equal(I.zhouyiFields(kun, all).useExtra, true);
  assert.equal(I.zhouyiFields(qian, [0, 2]).useExtra, false);
  assert.equal(I.zhouyiFields(tun, all).useExtra, false);
  const f = I.zhouyiFields(qian, [3]).fields;
  assert.ok(f.judgment && f.tuan && f.xiang && f["yao[3]"] && f["yaoXiang[3]"] && !f["yao[0]"] && !f.extra);
});

test("周易原文：版本差異（物件陣列）只列畫面顯示的欄位，標出爻題與底本／校對本用字", () => {
  const qian = I.zhouyiFind(ZY, I.hexByNo(1));
  // 乾九四小象：底本「無」、校對本「无」；用九同
  assert.deepEqual(I.zhouyiDiffs(qian, I.zhouyiFields(qian, [3]).fields), ["九四小象：底本「無」、校對本作「无」"]);
  assert.deepEqual(I.zhouyiDiffs(qian, I.zhouyiFields(qian, [0]).fields), []);
  const allQ = I.zhouyiDiffs(qian, I.zhouyiFields(qian, [0, 1, 2, 3, 4, 5]).fields);
  assert.ok(allQ.includes("用九：底本「無」、校對本作「无」"), allQ.join("；"));
  // 多字、缺字的情況
  const lv = I.zhouyiFind(ZY, I.hexByNo(10)); // 履：卦辭底本多「履」
  assert.ok(I.zhouyiDiffs(lv, { judgment: 1 }).some((s) => s.startsWith("卦辭：") && s.includes("底本多「履」")));
  assert.ok(I.zhouyiDiffs(lv, { judgment: 1 }, "變卦")[0].startsWith("變卦卦辭："));
  // 每筆 diff 的欄位都對得到資料欄位，且 base 與資料內文相同
  ZY.forEach((e) => (e.diff || []).forEach((x) => {
    const m = /^(\w+)\[(\d+)\]$/.exec(x.field), v = m ? e[m[1]][+m[2]] : e[x.field];
    assert.equal(v, x.base, `第 ${e.no} 卦 ${x.field}`);
    assert.ok(Array.isArray(x.changes) && x.changes.length > 0);
  }));
  // 舊格式（字串）照原樣
  assert.deepEqual(I.zhouyiDiffs({ diff: "某本作某" }, {}), ["某本作某"]);
});
