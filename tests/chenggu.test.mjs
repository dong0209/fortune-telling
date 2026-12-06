// 稱骨歌訣資料（docs/assets/data/chenggu.js）：51 條齊全、重量不重複、與重量表可能的總和一一對應、差異欄位一致
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { FT } from "./platform.mjs";
const require = createRequire(import.meta.url);
require("../docs/assets/lib/shensha.js");
const CG = require("../docs/assets/data/chenggu.js");
const S = FT.shensha;
const len = (s) => Array.from(s).length;

test("稱骨歌訣：二兩一錢到七兩一錢共 51 條，重量不重複、依序排列", () => {
  assert.equal(CG.items.length, 51);
  const qs = CG.items.map((x) => x.qian);
  assert.equal(new Set(qs).size, 51, "重量不可重複");
  assert.deepEqual(qs, Array.from({ length: 51 }, (_, i) => 21 + i));
  for (const it of CG.items) assert.equal(it.weight, S.fmtWeight(it.qian), it.qian);
});

test("稱骨歌訣：每條四句七言、白話 30–60 字、白話不與歌訣相同", () => {
  for (const it of CG.items) {
    assert.equal(it.poem.length, 4, it.weight);
    for (const l of it.poem) {
      assert.equal(len(l), 7, `${it.weight}「${l}」`);
      assert.ok(/^\p{Script=Han}+$/u.test(l), `${it.weight}「${l}」只能有漢字`);
    }
    assert.ok(len(it.plain) >= 30 && len(it.plain) <= 60, `${it.weight} 白話 ${len(it.plain)} 字`);
    assert.ok(!it.plain.includes(it.poem.join("")), it.weight);
  }
  assert.equal(new Set(CG.items.map((x) => x.plain)).size, 51, "白話不可重複");
});

test("稱骨歌訣：版本差異的底本句與主文一致、只列真的不同的字句；至少兩個來源且都有網址", () => {
  const ids = CG.sources.map((s) => s.id);
  assert.ok(CG.sources.length >= 2);
  assert.ok(ids.includes(CG.base));
  for (const s of CG.sources) assert.match(s.url, /^https?:\/\//);
  let n = 0;
  for (const it of CG.items) {
    for (const d of it.diff || []) {
      n++;
      assert.ok(d.line >= 1 && d.line <= 4);
      assert.equal(d.base, it.poem[d.line - 1], `${it.weight} 第 ${d.line} 句`);
      const keys = Object.keys(d.readings);
      assert.ok(keys.length >= 1);
      for (const k of keys) {
        assert.ok(ids.includes(k) && k !== CG.base, k);
        assert.notEqual(d.readings[k], d.base);
      }
    }
    // 簡體原文與轉換後同樣是四句七字
    if (it.orig) { assert.equal(it.orig.length, 4); for (const l of it.orig) assert.equal(len(l), 7); }
  }
  assert.ok(n > 0, "應有版本差異");
  // 三兩六錢、三兩九錢：底本與雲水人間一致，紫微人生對調（列在差異中）
  const by = (q) => CG.items.find((x) => x.qian === q);
  assert.equal(by(36).poem[0], "不須勞碌過平生");
  assert.equal(by(39).poem[0], "此命終身運不通");
  assert.equal(by(36).diff.find((d) => d.line === 1).readings.A, "此命終身運不通");
});

test("稱骨歌訣：年月日時重量表所有可能的總和（最輕二兩一錢、最重七兩一錢）都查得到歌訣", () => {
  const GAN = "甲乙丙丁戊己庚辛壬癸", ZHI = "子丑寅卯辰巳午未申酉戌亥";
  const sums = new Set();
  for (let i = 0; i < 60; i++) {
    const gz = GAN[i % 10] + ZHI[i % 12];
    for (let m = 1; m <= 12; m++) for (let d = 1; d <= 30; d++) for (const h of ZHI) sums.add(S.chenggu(gz, m, d, h).qian);
  }
  assert.equal(Math.min(...sums), 21);
  assert.equal(Math.max(...sums), 71);
  const have = new Set(CG.items.map((x) => x.qian));
  for (const q of sums) assert.ok(have.has(q), `缺 ${S.fmtWeight(q)}`);
  // 1990-08-16 午時＝五兩三錢（與 ziwei-bazi.test 同例）
  assert.equal(CG.items.find((x) => x.qian === 53).poem[0], "此格推來福澤宏");
});
