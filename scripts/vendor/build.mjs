// 產生前端用的曆法函式庫與繁體對照表
//   docs/assets/vendor/lunar.js     lunar-javascript 原檔（MIT），前端與 app 離線可用
//   docs/assets/vendor/lunar-tw.js  lunar-javascript 輸出字串的簡→繁對照（OpenCC 詞組轉換，建置時產生）
// 用法：cd scripts/vendor && npm install && node build.mjs
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import * as OpenCC from "opencc-js";

const require = createRequire(import.meta.url);
const src = require.resolve("lunar-javascript/lunar.js");
const out = new URL("../../docs/assets/vendor/", import.meta.url);
mkdirSync(out, { recursive: true });
copyFileSync(src, new URL("lunar.js", out));
copyFileSync(require.resolve("lunar-javascript/LICENSE"), new URL("lunar-LICENSE.txt", out));
// 紫微斗數（iztro，MIT）與行星位置（astronomy-engine，MIT）的瀏覽器版
copyFileSync(require.resolve("iztro/dist/iztro.min.js"), new URL("iztro.min.js", out));
copyFileSync(new URL("node_modules/iztro/LICENSE", import.meta.url), new URL("iztro-LICENSE.txt", out));
copyFileSync(new URL("node_modules/astronomy-engine/astronomy.browser.min.js", import.meta.url), new URL("astronomy.browser.min.js", out));
// npm 套件沒有附 LICENSE 檔，依 package.json 標示的 MIT 授權記錄出處
writeFileSync(new URL("astronomy-LICENSE.txt", out), "astronomy-engine 2.1.19 — MIT License\nCopyright (c) 2019-2023 Don Cross <cosinekitty@gmail.com>\nhttps://github.com/cosinekitty/astronomy/blob/master/LICENSE\n");
// 出生地（含經緯度與時區）：與伺服器同一份，前端的本機排盤用
copyFileSync(new URL("../../supabase/functions/_shared/cities.js", import.meta.url), new URL("../data/cities-geo.js", out));

const conv = OpenCC.Converter({ from: "cn", to: "tw" });
const text = readFileSync(src, "utf8");
const CJK = /[一-鿿]/;
const tokens = new Set();
for (const m of text.matchAll(/'([^'\n]*)'|"([^"\n]*)"/g)) {
  const s = m[1] ?? m[2];
  if (!CJK.test(s)) continue;
  tokens.add(s);
  for (const part of s.split(/[,，、\s]+/)) if (CJK.test(part)) tokens.add(part);
}
// 傳統術語在台灣也用原字，不能照一般用語轉換
const KEEP = { "干": "干", "天干": "天干", "后土": "后土", "皇后": "皇后", "里": "里", "尽": "盡", "上梁": "上樑", "作梁": "作樑" };
// 曆法用字修正：一般用語的轉換在術語裡是錯的
//   天干、干支的「干」；胎神「占門」；吉凶的「凶」；地支「丑」（不是醜）；斗宿、北斗的「斗」（不是鬥）
function fix(v) {
  return v.replace(/天乾/g, "天干").replace(/乾支/g, "干支").replace(/幹支/g, "干支").replace(/佔/g, "占").replace(/兇/g, "凶").replace(/醜/g, "丑").replace(/鬥/g, "斗");
}
const dict = {};
for (const t of [...tokens].sort()) {
  const v = fix(KEEP[t] ?? conv(t));
  if (v !== t) dict[t] = v;
}
const chars = {};
for (const t of tokens) for (const c of t) {
  if (!CJK.test(c) || chars[c] !== undefined) continue;
  const v = fix(KEEP[c] ?? conv(c));
  if (v !== c && v.length === 1) chars[c] = v;
}
// 「干」「后」不做單字轉換（天干、后土）
delete chars["干"]; delete chars["后"];
const keys = Object.keys(dict).sort((a, b) => b.length - a.length);
const js = `/* 由 scripts/vendor/build.mjs 產生，請勿手改。lunar-javascript 輸出字串的簡體→台灣繁體對照（OpenCC，Apache-2.0） */
(function(g){
var D=${JSON.stringify(dict)};
var C=${JSON.stringify(chars)};
var K=${JSON.stringify(keys.filter((k) => k.length > 1 && k.length <= 8))};
function tw(s){
  if(s==null)return s;
  if(Array.isArray(s))return s.map(tw);
  s=String(s);
  if(D[s]!==undefined)return D[s];
  var out="",i=0;
  outer:while(i<s.length){
    for(var j=0;j<K.length;j++){var k=K[j];if(s.substr(i,k.length)===k){out+=D[k];i+=k.length;continue outer}}
    var c=s.charAt(i);out+=C[c]!==undefined?C[c]:c;i++;
  }
  return out;
}
g.lunarTW=tw;
if(typeof module!=="undefined"&&module.exports)module.exports=tw;
})(typeof globalThis!=="undefined"?globalThis:this);
`;
writeFileSync(new URL("lunar-tw.js", out), js);
console.log(`lunar.js 已複製；對照表 ${Object.keys(dict).length} 個詞、${Object.keys(chars).length} 個字`);
