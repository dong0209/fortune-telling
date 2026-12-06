// 命例資料層（cases-store.js）與命例工具（cases-util.js）：用記憶體模擬 localStorage
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { FT } from "./platform.mjs";

const require = createRequire(import.meta.url);
class MemStorage {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
const store = new MemStorage();
Object.defineProperty(globalThis, "localStorage", { value: store, configurable: true, writable: true });
const CASES = require("../docs/assets/hub/cases-store.js");
globalThis.CASES = CASES;
const lunar = require("lunar-javascript");
require("../docs/assets/lib/cases-util.js");
const U = FT.casesUtil;
U.use({ Lunar: lunar.Lunar, LunarYear: lunar.LunarYear });
// app.js 的 HUB（profile／others）：在同一個全域環境執行
vm.runInThisContext(readFileSync(new URL("../docs/assets/hub/app.js", import.meta.url), "utf8"));
const HUB = globalThis.HUB;

beforeEach(() => store.clear());
const ids = (l) => l.map((c) => c.id).sort();

/* ---------- 資料層 ---------- */
test("舊資料遷移：profile 變成自己、others 變成親友命例，只做一次且不限 12 人", () => {
  store.setItem("wanxiang.profile", JSON.stringify({ date: "1990-05-01", time: "14:30", gender: "男", city: 0 }));
  const others = Array.from({ length: 13 }, (_, i) => ({ date: `1980-01-${String(i + 1).padStart(2, "0")}`, nick: "友" + i, gender: "女" }));
  store.setItem("wanxiang.others", JSON.stringify(others));
  const l = CASES.list();
  assert.equal(l.length, 14);
  const me = CASES.self();
  assert.equal(me.isSelf, true);
  assert.equal(me.nick, "我");
  assert.equal(me.date, "1990-05-01");
  assert.ok(l.filter((c) => !c.isSelf).every((c) => c.group[0] === "親友"));
  assert.equal(store.getItem("wanxiang.casesMigrated"), "1");
  store.setItem("wanxiang.others", JSON.stringify(others.concat(others)));
  assert.equal(CASES.list().length, 14, "第二次不再轉入");
  assert.equal(HUB.others().length, 13, "HUB.others 回傳非自己的命例，不再限制 12 人");
});

test("HUB.saveProfile 存成 isSelf 命例；clearProfile 移到最近刪除並清掉舊鍵", () => {
  HUB.saveProfile({ date: "1985-03-03", time: null, noTime: true, gender: "女", city: 0, solar: true, name: "", nick: "" });
  const me = CASES.self();
  assert.ok(me.id && me.isSelf);
  assert.deepEqual(HUB.profile().date, "1985-03-03");
  assert.equal(JSON.parse(store.getItem("wanxiang.profile")).id, me.id, "同步一份到 wanxiang.profile");
  HUB.saveProfile({ date: "1985-03-04", gender: "女", city: 0 });
  assert.equal(CASES.list().length, 1, "更新同一筆，不會多一筆");
  assert.equal(CASES.self().date, "1985-03-04");
  HUB.clearProfile();
  assert.equal(HUB.profile(), null);
  assert.equal(store.getItem("wanxiang.profile"), null);
  assert.equal(CASES.list({ onlyDeleted: true }).length, 1);
  CASES.restore(me.id);
  assert.equal(HUB.profile().id, me.id, "還原後又是自己");
});

test("HUB.saveOthers 只新增沒有 id 的新對象，重複的不再加", () => {
  HUB.saveProfile({ date: "1990-01-01", gender: "男", city: 0 });
  HUB.saveOthers([{ date: "1991-02-02", nick: "小美", gender: "女" }]);
  HUB.saveOthers([{ date: "1991-02-02", nick: "小美", gender: "女" }].concat(HUB.others()));
  assert.equal(HUB.others().length, 1);
  assert.equal(HUB.others()[0].group[0], "親友");
});

test("刪除、還原（含關係）與永久刪除", () => {
  const a = CASES.save({ name: "甲", date: "1970-01-01" });
  const b = CASES.save({ name: "乙", date: "1995-01-01" });
  CASES.relate(b.id, a.id, "父母"); // 甲是乙的父母
  assert.deepEqual(CASES.get(a.id).relations, [{ id: b.id, type: "子女" }]);
  CASES.remove(a.id);
  assert.deepEqual(ids(CASES.list()), [b.id]);
  assert.equal(CASES.relations(b.id).length, 0, "已刪除的關係對象不顯示");
  assert.equal(CASES.relations(b.id, { includeDeleted: true }).length, 1, "但關係資料還在");
  CASES.restore(a.id);
  assert.deepEqual(CASES.relations(b.id).map((r) => [r.id, r.type]), [[a.id, "父母"]]);
  CASES.purge(a.id);
  assert.equal(CASES.get(a.id), null);
  assert.deepEqual(CASES.get(b.id).relations, [], "永久刪除後拿掉指向它的關係");
});

test("超過 30 天的已刪除命例自動清除並清掉關係", () => {
  const old = new Date(Date.now() - 31 * 864e5).toISOString(), recent = new Date(Date.now() - 29 * 864e5).toISOString();
  store.setItem("wanxiang.casesMigrated", "1");
  store.setItem("wanxiang.cases", JSON.stringify([
    { id: "x", name: "舊", date: "1960-01-01", deletedAt: old, relations: [{ id: "y", type: "配偶" }] },
    { id: "y", name: "留", date: "1961-01-01", relations: [{ id: "x", type: "配偶" }] },
    { id: "z", name: "近", date: "1962-01-01", deletedAt: recent, relations: [] },
  ]));
  assert.deepEqual(ids(CASES.list({ includeDeleted: true })), ["y", "z"]);
  assert.deepEqual(CASES.get("y").relations, []);
  assert.deepEqual(ids(CASES.list({ onlyDeleted: true })), ["z"]);
});

test("親屬關係雙向：各種類型的反向與移除", () => {
  const p = CASES.save({ name: "本人", date: "1980-01-01" });
  const pairs = [["配偶", "配偶"], ["父母", "子女"], ["子女", "父母"], ["手足", "手足"], ["親戚", "親戚"], ["介紹人", "介紹對象"], ["介紹對象", "介紹人"]];
  for (const [t, inv] of pairs) {
    const o = CASES.save({ name: t, date: "1981-01-01" });
    CASES.relate(p.id, o.id, t);
    assert.deepEqual(CASES.get(o.id).relations, [{ id: p.id, type: inv }], t);
  }
  assert.equal(CASES.relations(p.id).length, pairs.length);
  const s = CASES.relations(p.id).find((r) => r.type === "配偶");
  CASES.relate(p.id, s.id, "手足"); // 同一對只保留一種關係
  assert.equal(CASES.get(p.id).relations.filter((r) => r.id === s.id).length, 1);
  assert.equal(CASES.get(s.id).relations[0].type, "手足");
  CASES.unrelate(s.id, p.id);
  assert.equal(CASES.get(p.id).relations.some((r) => r.id === s.id), false);
  assert.deepEqual(CASES.get(s.id).relations, []);
  assert.throws(() => CASES.relate(p.id, p.id, "配偶"));
});

test("整批改分組、加標籤、刪除與還原", () => {
  const l = ["一", "二", "三"].map((n, i) => CASES.save({ name: n, date: `1990-0${i + 1}-01`, tags: ["舊"] }));
  CASES.updateMany([l[0].id, l[1].id], (c) => { c.group = ["客戶", "2026"]; c.tags = [...new Set(c.tags.concat(["新"]))]; });
  assert.deepEqual(CASES.get(l[0].id).group, ["客戶", "2026"]);
  assert.deepEqual(CASES.get(l[1].id).tags, ["舊", "新"]);
  assert.deepEqual(CASES.groups(), { 客戶: { 2026: 1 } });
  assert.equal(CASES.list({ group: "2026" }).length, 2);
  CASES.removeMany([l[0].id, l[2].id]);
  assert.deepEqual(ids(CASES.list()), [l[1].id]);
  CASES.restoreMany([l[0].id]);
  assert.equal(CASES.list().length, 2);
});

test("年表事件新增與刪除", () => {
  const c = CASES.save({ name: "事", date: "1990-05-01" });
  let x = CASES.addEvent(c.id, { year: 2015, month: 6, text: "結婚" });
  x = CASES.addEvent(c.id, { year: 2020, text: "創業" });
  assert.equal(x.events.length, 2);
  assert.equal(x.events[1].month, null);
  CASES.removeEvent(c.id, x.events[0].id);
  assert.deepEqual(CASES.get(c.id).events.map((e) => e.text), ["創業"]);
  assert.throws(() => CASES.addEvent(c.id, { year: 0, text: "x" }));
});

test("匯入是合併：不刪現有、同 id 取較新並聯集標籤與事件、補反向關係、額外資料合併", () => {
  const a = CASES.save({ id: "a", name: "甲", date: "1990-01-01", tags: ["x"], events: [{ id: "e1", year: 2000, text: "畢業" }] });
  CASES.save({ id: "c", name: "丙", date: "1992-01-01" });
  store.setItem("wanxiang.notes", JSON.stringify([{ id: "n1", text: "舊筆記", updatedAt: "2026-01-01" }]));
  CASES.registerExport("wanxiang.notes");
  const later = new Date(Date.now() + 1000).toISOString();
  const n = CASES.importAll({
    cases: [
      { id: "a", name: "甲（改）", date: "1990-01-01", tags: ["y"], events: [{ id: "e2", year: 2010, text: "結婚" }], updatedAt: later },
      { id: "b", name: "乙", date: "1991-01-01", relations: [{ id: "a", type: "配偶" }], updatedAt: later },
      { name: "沒有生日" },
    ],
    readings: [{ id: "r1", type: "tarot", caseId: "b", createdAt: later }],
    extra: { "wanxiang.notes": JSON.stringify([{ id: "n2", text: "新筆記" }]), "wanxiang.cases": "[]" },
  });
  assert.equal(n, 2);
  assert.deepEqual(CASES.lastImport().added, 1);
  assert.deepEqual(CASES.lastImport().updated, 1);
  assert.deepEqual(ids(CASES.list()), ["a", "b", "c"]);
  const A = CASES.get("a");
  assert.equal(A.name, "甲（改）");
  assert.deepEqual(A.tags.sort(), ["x", "y"]);
  assert.deepEqual(A.events.map((e) => e.id).sort(), ["e1", "e2"]);
  assert.deepEqual(A.relations, [{ id: "b", type: "配偶" }], "補上反向關係");
  assert.equal(CASES.readings.list({ caseId: "b" }).length, 1);
  assert.deepEqual(JSON.parse(store.getItem("wanxiang.notes")).map((x) => x.id), ["n1", "n2"]);
  // 再匯入一次舊版本：不覆蓋較新的
  CASES.importAll({ cases: [{ id: "a", name: "甲（舊）", date: "1990-01-01", updatedAt: "2000-01-01T00:00:00Z" }] });
  assert.equal(CASES.get("a").name, "甲（改）");
  assert.ok(a.id);
  assert.throws(() => CASES.importAll({ foo: 1 }), /格式不對/);
});

test("匯出內容可以原樣匯入另一台裝置", () => {
  CASES.save({ name: "甲", date: "1990-01-01", isSelf: true });
  CASES.save({ name: "乙", date: "1991-01-01", isClient: true });
  CASES.registerExport("wanxiang.crm", (o, n) => JSON.stringify(U.mergeCrm(JSON.parse(o), JSON.parse(n))));
  store.setItem("wanxiang.crm", JSON.stringify({ plans: [{ id: "p1", name: "A", price: 1000 }] }));
  const dump = JSON.parse(JSON.stringify(CASES.exportAll()));
  store.clear();
  store.setItem("wanxiang.crm", JSON.stringify({ plans: [{ id: "p2", name: "B", price: 500 }] }));
  CASES.importAll(dump);
  assert.equal(CASES.list().length, 2);
  assert.equal(CASES.self().name, "甲");
  assert.deepEqual(JSON.parse(store.getItem("wanxiang.crm")).plans.map((p) => p.id), ["p2", "p1"]);
});

/* ---------- 搬家解析 ---------- */
test("國曆各種寫法", () => {
  const cases = [
    ["1990-05-01 14:30", "1990-05-01", "14:30"],
    ["1990/5/1", "1990-05-01", null],
    ["1990.5.1", "1990-05-01", null],
    ["19900501", "1990-05-01", null],
    ["1990年5月1日 下午2點半", "1990-05-01", "14:30"],
    ["1990年5月1日14時5分", "1990-05-01", "14:05"],
    ["國曆 1990-05-01 晚上11點", "1990-05-01", "23:00"],
    ["２０００／２／２９ ０８：１５", "2000-02-29", "08:15"],
  ];
  for (const [txt, d, t] of cases) {
    const r = U.parseDate(txt);
    assert.equal(r.error, null, txt);
    assert.equal(r.calendar, "solar", txt);
    assert.equal(r.date, d, txt);
    assert.equal(r.time, t, txt);
    assert.equal(r.noTime, !t, txt);
  }
  assert.match(U.parseDate("2001-02-29").error, /沒有這一天/);
  assert.match(U.parseDate("看不懂").error, /看不懂/);
});

test("民國年：民國 79 年＝1990 年", () => {
  for (const txt of ["民國79/5/1", "民國79年5月1日", "民79.5.1"]) {
    const r = U.parseDate(txt);
    assert.equal(r.date, "1990-05-01", txt);
    assert.equal(r.roc, true);
    assert.equal(r.rocGuess, false);
  }
  const g = U.parseDate("79/5/1 08:00");
  assert.equal(g.date, "1990-05-01");
  assert.equal(g.rocGuess, true, "沒寫民國但只有 2 位數年份，標示為推測");
  assert.equal(g.time, "08:00");
});

test("農曆轉國曆（換算結果以 lunar-javascript 交叉核對）", () => {
  // 1990 年農曆四月初一為 4 月 25 日，初七為 5 月 1 日；1990 年有閏五月
  const r = U.parseDate("農曆1990年四月初七 未時");
  assert.equal(r.calendar, "lunar");
  assert.equal(r.date, "1990-05-01");
  assert.equal(r.time, "14:00", "時辰取中間整點");
  assert.equal(r.shichen, "未");
  assert.equal(U.parseDate("農曆1990/4/7").date, "1990-05-01");
  assert.equal(U.parseDate("陰曆 1990年4月7日 子時").time, "00:00");
  assert.equal(U.parseDate("農曆1990年四月初七 晚子時").time, "23:30");
  assert.equal(U.parseDate("民國79年農曆四月初七").date, "1990-05-01");
  const leap = U.parseDate("農曆1990年閏五月初一");
  assert.equal(leap.leap, true);
  assert.equal(leap.date, lunar.Lunar.fromYmd(1990, -5, 1).getSolar().toYmd());
  assert.match(U.parseDate("農曆1990年閏四月初一").error, /沒有閏 4 月/);
  assert.match(U.parseDate("農曆1990年四月三十").error, /沒有 30 日/);
  assert.equal(U.parseDate("農曆1990年臘月廿九").date, lunar.Lunar.fromYmd(1990, 12, 29).getSolar().toYmd());
  assert.equal(U.parseDate("農曆2000年正月十五").date, lunar.Lunar.fromYmd(2000, 1, 15).getSolar().toYmd());
});

test("只有干支年：列出候選年份，預設最近的過去年份，可指定", () => {
  const r = U.parseDate("農曆庚午年四月初七 未時", { thisYear: 2026 });
  assert.equal(r.gz, "庚午");
  assert.equal(r.needYear, true);
  assert.deepEqual(r.candidates, [1930, 1990, 2050]);
  assert.equal(r.y, 1990);
  assert.equal(r.date, "1990-05-01");
  const r2 = U.parseDate("庚午年4月7日", { year: 1930 });
  assert.equal(r2.y, 1930);
  assert.equal(r2.date, lunar.Lunar.fromYmd(1930, 4, 7).getSolar().toYmd());
  // 今年本身的干支（2026 丙午）不當預設，避免排出還沒到的日期
  const r3 = U.parseDate("農曆丙午年正月十五 午時", { thisYear: 2026 });
  assert.deepEqual([r3.y, r3.date, r3.time], [1966, lunar.Lunar.fromYmd(1966, 1, 15).getSolar().toYmd(), "12:00"]);
  assert.deepEqual(U.gzYears("甲子", 1900, 2100), [1924, 1984, 2044]);
  assert.deepEqual(U.gzYears("甲丑", 1900, 2100), [], "不存在的干支");
});

test("一行一人：空白、Tab、|、逗號分隔，性別與備註", () => {
  const text = [
    "姓名 性別 生辰 備註",
    "王小明 男 1990-05-01 14:30 同事",
    "陳美麗,女,民國79/5/1,大學同學",
    "林大同|男|農曆1990年四月初七 未時|客戶",
    "張三\t乾造\t1985/10/10\t08:00\t介紹來的",
    "李四 坤 農曆 庚午年 四月初七 未時 老朋友",
    "趙五 1999-09-09",
    "",
    "錢六 女 不知道哪天",
  ].join("\n");
  const rows = U.parseList(text, { thisYear: 2026 });
  assert.equal(rows.length, 7, "表頭與空行略過");
  const [a, b, c, d, e, f, g] = rows;
  assert.deepEqual([a.name, a.gender, a.parsed.date, a.parsed.time, a.note], ["王小明", "男", "1990-05-01", "14:30", "同事"]);
  assert.deepEqual([b.name, b.gender, b.parsed.date, b.note], ["陳美麗", "女", "1990-05-01", "大學同學"]);
  assert.deepEqual([c.name, c.gender, c.parsed.date, c.parsed.time, c.note], ["林大同", "男", "1990-05-01", "14:00", "客戶"]);
  assert.deepEqual([d.name, d.gender, d.parsed.date, d.parsed.time, d.note], ["張三", "男", "1985-10-10", "08:00", "介紹來的"]);
  assert.deepEqual([e.name, e.gender, e.parsed.needYear, e.parsed.date, e.note], ["李四", "女", true, "1990-05-01", "老朋友"]);
  assert.equal(f.gender, "");
  assert.ok(f.warn.some((w) => /性別/.test(w)));
  assert.equal(f.parsed.date, "1999-09-09");
  assert.ok(g.error, "看不懂的日期要標出來");
  assert.equal(g.id, null);
  assert.equal(a.lineNo, 2);
});

test("試算表 CSV：雙引號欄位（內含逗號、跳脫引號）、英文表頭、空欄位", () => {
  const text = [
    "name,gender,birthday,note",
    '"王小明","男","1990-05-01 14:30","同事, 很會企劃"',
    '陳美麗,女,"民國79/5/1",',
    '"林大同",男,"農曆1990年四月初七 未時","綽號""阿同"""',
  ].join("\r\n");
  const rows = U.parseList(text, { thisYear: 2026 });
  assert.equal(rows.length, 3, "英文表頭略過");
  const [a, b, c] = rows;
  assert.deepEqual([a.name, a.gender, a.parsed.date, a.parsed.time, a.note], ["王小明", "男", "1990-05-01", "14:30", "同事, 很會企劃"]);
  assert.deepEqual([b.name, b.gender, b.parsed.date, b.note, b.error], ["陳美麗", "女", "1990-05-01", "", null]);
  assert.deepEqual([c.name, c.parsed.date, c.parsed.time, c.note], ["林大同", "1990-05-01", "14:00", '綽號"阿同"']);
  assert.equal(a.id, U.hashId("王小明", "1990-05-01", "14:30"), "和空白分隔匯入的是同一人");
});

test("雜湊 id：姓名＋生辰穩定，重複匯入更新同一人", () => {
  const id1 = U.hashId("王小明", "1990-05-01", "14:30");
  assert.equal(id1, U.hashId("王小明", "1990-05-01", "14:30"));
  assert.equal(id1, U.hashId(" 王 小明 ", "1990-05-01", "14:30"), "空白不影響");
  assert.match(id1, /^c[0-9a-z]{14}$/);
  assert.notEqual(id1, U.hashId("王小明", "1990-05-02", "14:30"));
  assert.notEqual(id1, U.hashId("王小明", "1990-05-01", null));
  assert.notEqual(id1, U.hashId("王小名", "1990-05-01", "14:30"));
  const row = U.parseLine("王小明 男 1990-05-01 14:30 同事");
  assert.equal(row.id, id1);
  const imp = (r, note) => CASES.upsert({ id: r.id, name: r.name, gender: r.gender, date: r.parsed.date, time: r.parsed.time, noTime: !r.parsed.time, note, group: ["匯入"] });
  imp(row, "第一次");
  CASES.updateMany([id1], (c) => { c.tags = ["手動"]; c.group = ["家人"]; });
  imp(row, "第二次");
  assert.equal(CASES.list().length, 1);
  const c = CASES.get(id1);
  assert.equal(c.note, "第二次");
  assert.deepEqual(c.tags, ["手動"], "保留手動加的標籤");
  assert.deepEqual(c.group, ["家人"], "已有分組不被覆蓋");
});

/* ---------- 年表 ---------- */
test("年表：每 10 年分段與八字大運、紫微大限分段", () => {
  const ev = [{ year: 2015, month: 6, text: "結婚" }, { year: 1995, text: "小學" }, { year: 1850, text: "錯誤年份" }];
  const T = U.timeline({ birthYear: 1990, mode: "decade", events: ev, endYear: 2036 });
  assert.equal(T.mode, "decade");
  assert.deepEqual(T.segments.filter((s) => !s.outside).map((s) => s.startYear), [1990, 2000, 2010, 2020, 2030]);
  assert.equal(T.segments[2].events[0].text, "結婚");
  assert.equal(T.segments.at(-1).outside, true);
  const B = U.timeline({ birthYear: 1990, mode: "bazi", dayun: [{ gz: "庚辰", startYear: 1996, endYear: 2005, startAge: 7, endAge: 16 }, { gz: "己卯", startYear: 2006, endYear: 2015, startAge: 17, endAge: 26 }], events: ev, endYear: 2010 });
  assert.deepEqual(B.segments.slice(0, 3).map((s) => s.label), ["起運前", "大運 庚辰", "大運 己卯"]);
  assert.equal(B.segments[0].events[0].text, "小學");
  assert.equal(B.segments[2].events[0].text, "結婚");
  const Z = U.timeline({ birthYear: 1990, mode: "ziwei", decadal: [{ name: "父母", range: [15, 24] }, { name: "命宮", range: [5, 14] }], events: [], endYear: 2010 });
  assert.deepEqual(Z.segments.map((s) => [s.label, s.startYear, s.endYear]), [["童限", 1990, 1993], ["大限 命宮", 1994, 2003], ["大限 父母", 2004, 2013]]);
  // 沒有大運資料時退回每 10 年
  assert.equal(U.timeline({ birthYear: 1990, mode: "bazi", events: [] }).mode, "decade");
});

test("八字大運可以直接接上年表（FT.bazi 的 dayun 結構）", () => {
  const n = FT.birth.normalize({ date: "1990-05-01", time: "14:30", gender: "男", city: 0 });
  const dy = FT.bazi.chart(n).dayun;
  const T = U.timeline({ birthYear: 1990, mode: "bazi", dayun: dy, events: [], endYear: 2040 });
  const segs = T.segments.filter((s) => s.label.startsWith("大運"));
  assert.ok(segs.length >= 5);
  for (let i = 1; i < segs.length; i++) assert.equal(segs[i].startYear, segs[i - 1].endYear + 1, "大運首尾相接");
});

/* ---------- 統計與檢定 ---------- */
test("卡方 p 值：對照卡方分布表臨界值（自由度 1）", () => {
  // 標準卡方表：df=1 時 3.841 對應 0.05、6.635 對應 0.01、10.828 對應 0.001
  assert.ok(Math.abs(U.chi2p1(3.841459) - 0.05) < 1e-5);
  assert.ok(Math.abs(U.chi2p1(6.634897) - 0.01) < 1e-5);
  assert.ok(Math.abs(U.chi2p1(10.82757) - 0.001) < 1e-5);
  assert.equal(U.chi2p1(0), 1);
  const X = U.chi2x2(10, 20, 30, 40);
  const expect = (100 * (10 * 40 - 20 * 30) ** 2) / (30 * 70 * 40 * 60);
  assert.ok(Math.abs(X.chi2 - expect) < 1e-12);
  assert.ok(Math.abs(X.expectedMin - 12) < 1e-12);
  assert.equal(U.chi2x2(0, 0, 3, 4).valid, false, "有一列全為 0 時無法計算");
});

test("Fisher 精確檢定：品茶實驗 3/1/1/3 雙尾 p＝34/70", () => {
  // 超幾何機率 [1,16,36,16,1]/70；觀察值 16/70，不大於它的有 1+16+16+1
  assert.ok(Math.abs(U.fisher2x2(3, 1, 1, 3) - 34 / 70) < 1e-12);
  assert.ok(Math.abs(U.fisher2x2(4, 0, 0, 4) - 2 / 70) < 1e-12);
  assert.ok(Math.abs(U.fisher2x2(2, 2, 2, 2) - 1) < 1e-12);
});

test("分布、條件比對與 2×2 列聯表", () => {
  const mk = (id, ming, dayGan, tags, zw = true) => ({
    id, c: { id, tags, group: [], events: [], gender: "男" },
    f: { zw: zw ? { palaces: { 命宮: ming, 遷移: [] }, ming: ming.join("") || "空宮", mingQian: "", sihua: { 忌: "夫妻" } } : null, bz: { dayGan, dayGanWx: dayGan + "木", monthZhi: "寅" }, num: { life: 7 } },
  });
  const items = [mk("1", ["天機"], "甲", ["企劃"]), mk("2", ["天機", "太陰"], "甲", ["企劃"]), mk("3", ["紫微"], "乙", []), mk("4", [], "乙", ["企劃"]), mk("5", ["天機"], "甲", [], false)];
  const d = U.distribution(items, U.STATS.find((s) => s.key === "zwMing").get);
  assert.deepEqual(d.map((x) => [x.value, x.n]), [["天機", 1], ["天機太陰", 1], ["空宮", 1], ["紫微", 1]].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
  const dg = U.distribution(items, U.STATS.find((s) => s.key === "dayGan").get, U.DAY_GAN);
  assert.deepEqual(dg.map((x) => x.value), ["甲木", "乙木"]);
  assert.ok(U.matchCond(items[3], { k: "zwStar", palace: "命宮", v: "空宮" }));
  assert.ok(U.matchCond(items[0], { k: "zwSihua", hua: "忌", v: "夫妻" }));
  assert.ok(U.matchAll(items[1], [{ k: "zwStar", palace: "命宮", v: "太陰" }, { k: "dayGan", v: "甲" }, { k: "tag", v: "企劃", not: false }]));
  assert.ok(!U.matchAll(items[2], [{ k: "tag", v: "企劃" }]));
  assert.ok(U.matchCond(items[0], { k: "event", v: "企" }), "關鍵字也比對標籤");
  const t = U.crosstab(items, [{ k: "zwStar", palace: "命宮", v: "天機" }], [{ k: "tag", v: "企劃" }]);
  assert.deepEqual([t.a, t.b, t.c, t.d, t.skipped], [2, 0, 1, 1, 1], "沒有紫微資料的不計入");
  assert.equal(U.condText({ k: "zwStar", palace: "命宮", v: "天機", not: true }), "不是：紫微命宮有天機");
});

/* ---------- 客戶收款 ---------- */
test("收款：分筆、手續費與退款分開，實收不是應收；改價不影響歷史快照", () => {
  const crm = {
    plans: [{ id: "p", name: "八字諮詢", price: 3000 }],
    services: [
      { id: "s1", caseId: "a", planId: "p", plan: { name: "八字諮詢", price: 2000 }, price: 2000, date: "2026-12-03", status: "完成" },
      { id: "s2", caseId: "b", planId: "p", plan: { name: "八字諮詢", price: 3000 }, price: 3000, date: "2026-12-10", status: "預約" },
      { id: "s3", caseId: "b", planId: null, plan: { name: "未指定方案", price: 0 }, price: 500, date: "2026-12-11", status: "取消" },
      { id: "s4", caseId: "a", planId: "p", plan: { name: "八字諮詢", price: 2000 }, price: 2000, date: "2026-11-20", status: "完成" },
    ],
    payments: [
      { id: "1", serviceId: "s1", caseId: "a", date: "2026-12-03", amount: 1000, fee: 30 },
      { id: "2", serviceId: "s1", caseId: "a", date: "2026-12-05", amount: 1000, fee: 0 },
      { id: "3", serviceId: "s4", caseId: "a", date: "2026-12-01", amount: 2000, fee: 60 },
    ],
    refunds: [{ id: "r", serviceId: "s1", caseId: "a", date: "2026-12-06", amount: 500 }],
  };
  assert.deepEqual(U.serviceTotals(crm, crm.services[0]), { due: 2000, paid: 2000, fee: 30, refund: 500, net: 1470, outstanding: 0 });
  assert.equal(U.serviceTotals(crm, crm.services[1]).outstanding, 3000);
  assert.equal(U.serviceTotals(crm, crm.services[2]).outstanding, 0, "取消的不算待收");
  const R = U.monthReport(crm, "2026-12");
  assert.equal(R.paid, 4000);
  assert.equal(R.net, 4000 - 90 - 500);
  assert.equal(R.outstanding, 3000);
  assert.equal(R.services, 3);
  assert.deepEqual(R.byPlan.find((p) => p.name === "八字諮詢"), { name: "八字諮詢", 預約: 1, 完成: 1, 未到: 0, 取消: 0, total: 2 });
  assert.equal(crm.services[0].plan.price, 2000, "方案現價 3000，歷史紀錄仍是 2000");
  const csv = U.toCSV([["名稱", "備註"], ["A,B", '說"好"']]);
  assert.equal(csv, '﻿名稱,備註\r\n"A,B","說""好"""');
});

test("客戶資料合併：陣列依 id 取較新、客戶欄位只補空白", () => {
  const o = { plans: [{ id: "p", name: "舊", updatedAt: "2026-01-01" }], clients: { a: { phone: "0911", job: "", custom: { f1: "x" } } } };
  const n = { plans: [{ id: "p", name: "新", updatedAt: "2026-02-01" }, { id: "q", name: "加" }], clients: { a: { phone: "0922", job: "工程師", custom: { f1: "y", f2: "z" } }, b: { phone: "1" } } };
  const m = U.mergeCrm(o, n);
  assert.deepEqual(m.plans.map((p) => p.name), ["新", "加"]);
  assert.equal(m.clients.a.phone, "0911", "不覆蓋現有");
  assert.equal(m.clients.a.job, "工程師", "補上空白欄位");
  assert.deepEqual(m.clients.a.custom, { f1: "x", f2: "z" });
  assert.equal(m.clients.b.phone, "1");
  assert.deepEqual(m.services, []);
});
