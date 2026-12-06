// 載入萬象羅盤的前端函式庫（docs/assets/lib），讓 Node 測試與瀏覽器跑同一份程式
import { createRequire } from "node:module";
process.env.TZ = "UTC";
const require = createRequire(import.meta.url);
const lunar = require("lunar-javascript");
const Astronomy = require("astronomy-engine");
const tw = require("../docs/assets/vendor/lunar-tw.js");
require("../docs/assets/data/cities-geo.js");
for (const f of ["core", "iching", "fengshui", "numbers", "birth", "almanac", "bazi", "astro", "draw"]) require(`../docs/assets/lib/${f}.js`);
export const FT = globalThis.FT;
FT.almanac.use({ Solar: lunar.Solar, Lunar: lunar.Lunar, LunarUtil: lunar.LunarUtil }, tw);
FT.bazi.use({ Solar: lunar.Solar }, tw);
FT.astro.use(Astronomy);
export const CITY_DATA = globalThis.CITY_DATA;
export const cityIdx = (name) => CITY_DATA.findIndex((c) => c[0] === name);
