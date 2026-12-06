// 萬年曆、風水羅盤、生命靈數進階（第二期 G）
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { FT } from "./platform.mjs";

const require = createRequire(import.meta.url);
const { Solar, LunarUtil } = require("lunar-javascript");
const Astronomy = require("astronomy-engine");
const tw = require("../docs/assets/vendor/lunar-tw.js");
const { almanac: Al, fengshui: F, numbers: N, iching: I } = FT;
const lunarOf = (y, m, d) => Solar.fromYmd(y, m, d).getLunar();

/* ---------------- 萬年曆 ---------------- */
test("交節時刻：每年 24 個節氣，二分二至與 astronomy-engine 相差 2 分鐘內", () => {
  for (const y of [1900, 1984, 2024, 2025, 2100]) {
    const list = Al.jieqiYear(y);
    assert.equal(list.length, 24, `${y} 年應有 24 個節氣`);
    assert.equal(list[0].name, "小寒");
    assert.equal(list[23].name, "冬至");
    for (let i = 1; i < 24; i++) assert.ok(list[i].at > list[i - 1].at, "依時間排序");
  }
  for (const y of [1990, 2024, 2025, 2050]) {
    const s = Astronomy.Seasons(y), list = Al.jieqiYear(y);
    const pick = (n) => list.find((x) => x.name === n).at;
    for (const [name, t] of [["春分", s.mar_equinox], ["夏至", s.jun_solstice], ["秋分", s.sep_equinox], ["冬至", s.dec_solstice]]) {
      const local = new Date(t.date.getTime() + 8 * 3600e3).toISOString().replace("T", " ").slice(0, 19); // UTC+8
      const diff = Math.abs(Date.parse(pick(name).replace(" ", "T") + "Z") - Date.parse(local.replace(" ", "T") + "Z")) / 60000;
      assert.ok(diff < 2, `${y} ${name} 相差 ${diff.toFixed(2)} 分`);
    }
  }
});

test("交節當日帶出精確時刻，與 lunar-javascript 節氣表一致", () => {
  const info = Al.dayInfo(new Date(2024, 1, 4));
  assert.equal(info.jieqi, "立春");
  assert.equal(info.jieqiAt, lunarOf(2024, 2, 4).getJieQiTable()["立春"].toYmdHms());
  assert.equal(info.jieqiAt.slice(0, 16), "2024-02-04 16:26"); // 中央氣象署公布 16:27（四捨五入到分）
  assert.equal(info.hou, "立春 初候");
  assert.equal(info.wuhou, "東風解凍");
  assert.equal(Al.dayInfo(new Date(2024, 1, 5)).jieqiAt, null);
});

test("胎神占方：與 lunar-javascript 相同，且 60 日一循環", () => {
  for (const [y, m, d] of [[2024, 2, 4], [2025, 1, 1], [1999, 12, 31], [2026, 12, 6]]) {
    const info = Al.dayInfo(new Date(y, m - 1, d)), l = lunarOf(y, m, d);
    assert.equal(info.taishen, tw(l.getDayPositionTai()));
    assert.equal(info.taishenMonth, tw(l.getMonthPositionTai()));
    assert.equal(Al.dayInfo(new Date(y, m - 1, d + 60)).taishen, info.taishen);
  }
});

test("彭祖百忌：甲子日為「甲不開倉」「子不問卜」（傳統口訣）", () => {
  // 找一個甲子日
  let d = new Date(2024, 0, 1);
  while (lunarOf(d.getFullYear(), d.getMonth() + 1, d.getDate()).getDayInGanZhi() !== "甲子") d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  const info = Al.dayInfo(d), l = lunarOf(d.getFullYear(), d.getMonth() + 1, d.getDate());
  assert.match(info.pengzu[0], /^甲不開倉/);
  assert.match(info.pengzu[1], /^子不問卜/);
  assert.deepEqual(info.pengzu, [tw(l.getPengZuGan()), tw(l.getPengZuZhi())]);
});

test("二十八宿：值日宿與吉凶對照 lunar-javascript，28 日一循環；羅盤宿表吉凶與 LunarUtil.XIU_LUCK 相同", () => {
  const info = Al.dayInfo(new Date(2024, 1, 4)), l = lunarOf(2024, 2, 4);
  assert.equal(info.xiuName, tw(l.getXiu()));
  assert.equal(info.xiuLuck, tw(l.getXiuLuck()));
  assert.equal(Al.dayInfo(new Date(2024, 1, 4 + 28)).xiuName, info.xiuName);
  const ref = {};
  for (const k of Object.keys(LunarUtil.XIU_LUCK)) ref[tw(k)] = tw(LunarUtil.XIU_LUCK[k]);
  F.XIU28.forEach((x, i) => assert.equal(F.XIU_LUCK[i], ref[x], `${x}宿吉凶`));
});

test("月曆：42 格、從星期日開始，含農曆初一與節氣", () => {
  const v = Al.monthView(2025, 2);
  assert.equal(v.cells.length, 42);
  assert.equal(v.cells[0].week, 0);
  const first = v.cells.find((c) => c.date === "2025-02-01");
  assert.ok(first && first.inMonth);
  assert.equal(v.cells.find((c) => c.date === "2025-02-03").jieqi, "立春");
  assert.ok(v.cells.find((c) => c.date === "2025-02-28").festivals.includes("和平紀念日"));
  assert.ok(Al.monthView(2025, 1).cells.find((c) => c.date === "2025-01-28").festivals.includes("除夕"));
  assert.ok(Al.monthView(2026, 5).cells.find((c) => c.date === "2026-05-10").festivals.includes("母親節"));
  // 閏月只標一次「閏」（2025-07-25 為閏六月初一）
  const leap = Al.dayInfo(new Date(2025, 6, 25));
  assert.equal(leap.lunar.month, "閏六月");
  assert.equal(leap.lunarText, "農曆閏六月初一");
  assert.equal(Al.monthView(2025, 7).cells.find((c) => c.date === "2025-07-25").lunarMonth, "閏六月");
});

test("提醒：初一十五、農曆小月 30 日改 29 日、國曆 2/29 平年改月底、閏月不算每年提醒", () => {
  const ev = Al.reminderEvents({ lunar1: true, lunar15: true }, new Date(2026, 11, 6), { months: 24 });
  assert.ok(ev.length >= 46 && ev.length <= 50, `24 個月約 48 次，得 ${ev.length}`);
  for (const e of ev) {
    const [y, m, d] = e.date.split("-").map(Number), ld = lunarOf(y, m, d).getDay();
    assert.equal(ld, e.ruleId === "lunar1" ? 1 : 15);
  }
  const cu = Al.reminderEvents({ custom: [{ id: "x", cal: "lunar", repeat: "year", month: 12, day: 30, title: "除夕" }, { id: "y", cal: "solar", repeat: "year", month: 2, day: 29, title: "生日" }] }, new Date(2026, 11, 6));
  assert.deepEqual(cu.filter((e) => e.ruleId === "cx").map((e) => e.date), ["2027-02-05", "2028-01-25"]); // 兩年臘月都只有 29 天
  assert.deepEqual(cu.filter((e) => e.ruleId === "cy").map((e) => e.date), ["2027-02-28", "2028-02-29"]);
  // 2025 年有閏六月：每年農曆六月初一只算一次
  const lp = Al.reminderEvents({ custom: [{ id: "z", cal: "lunar", repeat: "year", month: 6, day: 1, title: "t" }] }, new Date(2025, 0, 1), { months: 12 });
  assert.equal(lp.length, 1);
  // 每月提醒會包含閏月
  const lm = Al.reminderEvents({ lunar1: true }, new Date(2025, 0, 1), { months: 12 });
  assert.ok(lm.some((e) => e.lunar.indexOf("閏") >= 0));
  assert.equal(Al.reminderEvents({}, new Date(2026, 0, 1)).length, 0);
});

test(".ics：VCALENDAR 結構、DTSTART、UID 唯一、跨年、CRLF 與 75 位元組折行", () => {
  const ev = Al.reminderEvents({ lunar1: true, lunar15: true, lunar2: true, lunar16: true }, new Date(2026, 11, 6));
  const ics = Al.toICS(ev, { stamp: new Date(Date.UTC(2026, 11, 6, 1, 2, 3)) });
  assert.match(ics, /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.ok(!/[^\r]\n/.test(ics), "所有換行都是 CRLF");
  const lines = ics.split("\r\n");
  for (const ln of lines) assert.ok(Buffer.byteLength(ln, "utf8") <= 75, "每行不超過 75 位元組：" + ln);
  const uids = lines.filter((x) => x.startsWith("UID:"));
  assert.equal(uids.length, ev.length);
  assert.equal(new Set(uids).size, uids.length, "UID 不重複");
  assert.equal(lines.filter((x) => x === "BEGIN:VEVENT").length, ev.length);
  assert.ok(lines.includes("DTSTART;VALUE=DATE:20261209"));
  assert.ok(lines.some((x) => x.startsWith("DTSTART;VALUE=DATE:2027")), "跨年");
  assert.ok(lines.some((x) => x.startsWith("DTSTART;VALUE=DATE:2028")), "24 個月涵蓋到 2028");
  assert.ok(lines.includes("DTSTAMP:20261206T010203Z"));
  // 12/31 的全天事件，DTEND 要跨到隔年 1/1
  const ny = Al.toICS([{ date: "2026-12-31", title: "跨年", uid: "t@x" }], { stamp: new Date(0) });
  assert.ok(ny.includes("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101"));
  // 特殊字元跳脫與長行折行
  assert.equal(Al.icsEscape("a,b;c\\d\ne"), "a\\,b\\;c\\\\d\\ne");
  const long = Al.icsFold("SUMMARY:" + "萬象羅盤".repeat(20));
  long.split("\r\n").forEach((x, i) => { assert.ok(Buffer.byteLength(x, "utf8") <= 75); if (i) assert.equal(x[0], " "); });
  assert.equal(long.replace(/\r\n /g, ""), "SUMMARY:" + "萬象羅盤".repeat(20));
});

/* ---------------- 風水 ---------------- */
test("兼向判斷：中線 ±4.5° 為正向，超過即兼；騎線 0.5° 內標空亡", () => {
  assert.equal(F.orient(180).label, "子山午向");
  assert.equal(F.orient(184.5).jian, null);
  assert.equal(F.orient(184.6).label, "子山午向兼癸丁");
  assert.equal(F.orient(175.5).jian, null);
  assert.equal(F.orient(175.4).label, "子山午向兼壬丙");
  assert.equal(F.orient(186).kong, null);
  assert.equal(F.orient(187.2).kong, "小空亡");     // 午丁同屬離卦
  assert.equal(F.orient(202.4).kong, "大空亡");     // 丁未分屬離、坤
  assert.equal(F.orient(352.5).face, "子");
  assert.equal(F.orient(-7.4).jian.face, "壬");
  assert.equal(F.orient(185, { jian: 2 }).jian, null); // 自訂門檻
  assert.equal(F.orient(186, { jian: 2 }).jian.face, "丁");
  // 與舊版 mountain() 的山名一致
  for (let d = 0; d < 360; d += 2.5) assert.equal(F.orient(d).face, F.mountain(d).mountain);
});

test("真北：磁北讀數加磁偏角", () => {
  assert.equal(F.toTrue(0, -4.5), 355.5);
  assert.equal(F.toTrue(100, 2), 102);
  assert.equal(F.DECLINATION[0][0], "台灣");
});

test("八宅：命卦與宅卦（八宅明鏡通行表）", () => {
  assert.equal(F.kua(1984, "男").gua, "兌");
  assert.equal(F.kua(1984, "女").gua, "艮");
  assert.equal(F.kua(2001, "男").gua, "艮");
  assert.equal(F.kua(1990, "女").gua, "艮");   // (90-4)%9=5 寄艮
  const kan = F.houseBySit(0);               // 坐子
  assert.equal(kan.gua, "坎宅");
  assert.equal(kan.group, "東四宅");
  const star = (h, s) => h.stars.find((x) => x.star === s).dir;
  assert.deepEqual(["生氣", "天醫", "延年", "伏位", "禍害", "六煞", "五鬼", "絕命"].map((s) => star(kan, s)), ["東南", "東", "南", "北", "西", "西北", "東北", "西南"]);
  const li = F.houseBySit(12);               // 坐午
  assert.equal(li.gua, "離宅");
  assert.deepEqual(["生氣", "天醫", "延年", "絕命"].map((s) => star(li, s)), ["東", "東南", "北", "西北"]);
  assert.equal(F.houseBySit(23).gua, "坎宅"); // 壬山同屬坎
  assert.equal(F.houseBySit(15).group, "西四宅"); // 坤
});

test("玄空飛星：八運子山午向（雙星到向）山向盤", () => {
  const grid = (o) => [4, 9, 2, 3, 5, 7, 8, 1, 6].map((p) => o[p]).join(""); // 巽離坤／震中兌／艮坎乾（上南下北）
  const x = F.xuankong(8, 0);
  assert.equal(grid(x.yun), "735681249");
  assert.equal(grid(x.mountain), "381246795");
  assert.equal(grid(x.water), "486531972");
  assert.equal(x.pattern, "雙星到向");
  assert.equal(x.mountain[9], 8);
  assert.equal(x.water[9], 8);
  // 替卦：坐宮運星 4 → 巽（武曲 6）入中順飛；向宮運星 3 → 卯（巨門 2）入中逆飛
  const t = F.xuankong(8, 0, { replace: true });
  assert.equal(t.mountainStar.center, 6);
  assert.equal(t.mountainStar.forward, true);
  assert.equal(t.waterStar.center, 2);
  assert.equal(t.waterStar.forward, false);
  assert.equal(grid(t.yun), grid(x.yun));
});

test("玄空飛星：通行格局與排法一致性", () => {
  // 八運巽山乾向、巳山亥向為旺山旺向（網路通行說法）；九運沒有旺山旺向（通行說法）
  assert.equal(F.xuankong(8, 9).pattern, "旺山旺向");
  assert.equal(F.xuankong(8, 10).pattern, "旺山旺向");
  for (let i = 0; i < 24; i++) assert.notEqual(F.xuankong(9, i).pattern, "旺山旺向");
  for (let p = 1; p <= 9; p++) for (let i = 0; i < 24; i++) {
    const x = F.xuankong(p, i);
    assert.equal(x.yun[5], p);
    assert.equal(x.mountain[5], x.yun[x.sitPalace]);
    assert.equal(x.water[5], x.yun[x.facePalace]);
    for (const g of [x.yun, x.mountain, x.water]) assert.deepEqual(Object.values(g).sort(), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  }
  // 元運：1864 起每 20 年一運
  assert.equal(F.periodOf(2023), 8);
  assert.equal(F.periodOf(2024), 9);
  assert.equal(F.periodOf(2043), 9);
  assert.equal(F.periodOf(2044), 1);
  // 替星口訣共 24 山
  assert.equal(Object.keys(F.TIGUA).length, 24);
});

test("龍門八局：八個坐向對照表（論龍門八局系水法，cnddy.com/748.html）", () => {
  const table = {
    坎: "兌坤震乾巽坤離艮", 艮: "乾震坎巽離兌坤兌", 震: "艮離巽坎乾坤兌坤", 巽: "坤兌離艮坎兌乾震",
    離: "震乾兌坤艮乾坎巽", 坤: "坎巽乾震震坎艮離", 兌: "巽坎艮離艮巽震坤", 乾: "離艮坤兌震離巽坎",
  };
  const sitIndex = { 坎: 0, 艮: 3, 震: 6, 巽: 9, 離: 12, 坤: 15, 兌: 18, 乾: 21 };
  for (const k of Object.keys(table)) {
    const L = F.longmen(sitIndex[k]);
    assert.equal(L.roles.map((r) => r.gua).join(""), table[k], `坐${k}`);
  }
  assert.equal(F.longmen(0).yaoSha, "辰"); // 坎龍
  assert.equal(F.longmen(12).yaoSha, "亥"); // 離豬
});

test("十二長生：四大局長生、帝旺、墓位", () => {
  const at = (ju, stage) => F.changsheng(ju).find((x) => x.stage === stage).pair;
  assert.equal(at("木", "長生"), "乾亥"); assert.equal(at("木", "帝旺"), "甲卯"); assert.equal(at("木", "墓"), "丁未");
  assert.equal(at("火", "長生"), "艮寅"); assert.equal(at("火", "墓"), "辛戌");
  assert.equal(at("金", "長生"), "巽巳"); assert.equal(at("金", "帝旺"), "庚酉");
  assert.equal(at("水", "長生"), "坤申"); assert.equal(at("水", "墓"), "乙辰");
  assert.equal(F.wxOfMountain("壬"), "水");
  assert.equal(F.wxOfMountain("乾"), "木");
});

test("盤面圈層：六十四卦名與易經卦表一致；二十八宿四正宿落在子卯午酉", () => {
  const g = F.ring("gua64");
  assert.equal(g.length, 64);
  g.forEach((x, k) => {
    const u = F.XIAN_ORDER.indexOf(x.upper) + 1, lo = F.XIAN_ORDER.indexOf(x.lower);
    assert.equal(x.label, I.NAMES[I.KW[u][lo] - 1], `第 ${k} 卦`);
  });
  assert.ok(Math.abs(g[0].center - 177.1875) < 1e-9 && g[0].label === "乾");
  assert.equal(g[63].label, "坤");
  const x = F.ring("xiu28"), c = (n) => x.find((s) => s.label === n).center;
  assert.equal(c("虛"), 0); assert.equal(c("房"), 90); assert.equal(Math.round(c("星")), 180); assert.equal(Math.round(c("昴")), 270);
  assert.equal(F.ring("mountains").length, 24);
  assert.deepEqual(F.ring("xiantian").map((s) => s.label), ["坤", "震", "離", "兌", "乾", "巽", "坎", "艮"]);
  assert.equal(F.ring("bazhai", { sitIndex: 0 }).length, 8);
  assert.equal(F.ring("longmen", { sitIndex: 0 })[0].label, "坐山");
});

/* ---------------- 生命靈數 ---------------- */
test("生命靈數：逐位相加與年月日分別相加，大師數開關", () => {
  // 1953-01-03：逐位 1+9+5+3+0+1+0+3=22（大師數）；分別相加 1953→18→9、1、3 → 13 → 4
  assert.equal(N.numerology("1953-01-03", { method: "digits" }).life, 22);
  assert.equal(N.numerology("1953-01-03", { method: "digits", keepMaster: false }).life, 4);
  assert.equal(N.numerology("1953-01-03", { method: "parts" }).life, 4);
  // 1953-01-01：逐位 20 → 2；分別相加 9+1+1=11（大師數）
  assert.equal(N.numerology("1953-01-01", { method: "digits" }).life, 2);
  assert.equal(N.numerology("1953-01-01", { method: "parts" }).life, 11);
  assert.equal(N.numerology("1953-01-01", { method: "parts", keepMaster: false }).life, 2);
  // 1985-11-29：分別相加時月 11、日 29→11 都保留 → 5+11+11=27 → 9
  const p = N.numerology("1985-11-29", { method: "parts" });
  assert.deepEqual(p.parts, [5, 11, 11]);
  assert.equal(p.talent, 27);
  assert.equal(p.birthday, 11);
  assert.equal(N.numerology("1985-11-29", { method: "parts", keepMaster: false }).birthday, 2);
  // 不保留大師數時兩種算法必然相同（位數和保持除以 9 的餘數）
  for (let y = 1940; y < 2030; y += 3) for (let m = 1; m <= 12; m++) for (const d of [1, 9, 11, 22, 29]) {
    const s = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    assert.equal(N.numerology(s, { method: "digits", keepMaster: false }).life, N.numerology(s, { method: "parts", keepMaster: false }).life, s);
  }
  // 與舊版 lifePath 相容（逐位、保留大師數）
  for (const s of ["1990-08-12", "1992-09-29", "1965-12-31", "2000-02-09", "1953-01-03"]) assert.equal(N.numerology(s).life, N.lifePath(s).life);
});

test("生命靈數：天賦數、九宮格連線、流年流月", () => {
  const r = N.numerology("1990-08-12");
  assert.equal(r.talent, 30);
  assert.deepEqual(r.chain, [30, 3]);
  assert.equal(r.gridSource, "19900812303");          // 日期＋天賦數＋主命數
  assert.equal(r.counts[3], 2);
  assert.ok(r.lines.some((l) => l.name === "藝術線"));  // 1、2、3 都有
  const plain = N.numerology("1990-08-12", { gridExtra: false });
  assert.equal(plain.counts[3], undefined);
  assert.ok(!plain.lines.length);
  assert.equal(N.personalYear("1990-08-12", 2026), 3);     // 0+8+1+2+2+0+2+6=21→3
  assert.equal(N.personalMonth("1990-08-12", 2026, 1), 4);  // 3+1
  assert.equal(N.personalMonth("1990-08-12", 2026, 12), 6); // 3+12=15→6
});
