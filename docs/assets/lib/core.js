/* 萬象羅盤共用核心：亂數、日期、干支與生肖關係。瀏覽器與 Node 測試共用（掛在 globalThis.FT） */
(function(g){
var FT=g.FT=g.FT||{};
var GAN="甲乙丙丁戊己庚辛壬癸".split(""), ZHI="子丑寅卯辰巳午未申酉戌亥".split("");
var ANIMAL="鼠牛虎兔龍蛇馬羊猴雞狗豬".split("");
var WX=["木","火","土","金","水"];
var GAN_WX=[0,0,1,1,2,2,3,3,4,4];
var ZHI_WX=[4,2,0,0,2,1,1,2,3,3,2,4];
/* 六合、三合、六沖、六害、相刑（地支序號 0=子） */
var LIUHE={0:1,1:0,2:11,11:2,3:10,10:3,4:9,9:4,5:8,8:5,6:7,7:6};
var SANHE=[[8,0,4],[11,3,7],[2,6,10],[5,9,1]];
var SANHE_NAME=["申子辰水局","亥卯未木局","寅午戌火局","巳酉丑金局"];
var HAI={0:7,7:0,1:6,6:1,2:5,5:2,3:4,4:3,8:11,11:8,9:10,10:9};
var XING=[[2,5],[5,8],[8,2],[1,10],[10,7],[7,1],[0,3],[3,0]];
var ZIXING=[4,6,9,11];

function hashStr(s){var h=2166136261>>>0;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0}
/* 可重現的亂數（每日運勢、每日一牌用同一個種子，同一天看到的結果一樣） */
function seeded(seed){var a=typeof seed==="number"?seed>>>0:hashStr(seed);return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
/* 真正抽牌、擲筊用密碼學亂數；Node 測試可注入 rng */
function cryptoRand(){
  var c=g.crypto;
  if(c&&c.getRandomValues){var u=new Uint32Array(1);c.getRandomValues(u);return u[0]/4294967296}
  return Math.random();
}
function pick(arr,rng){return arr[Math.floor((rng||cryptoRand)()*arr.length)]}
function shuffle(arr,rng){var a=arr.slice();rng=rng||cryptoRand;for(var i=a.length-1;i>0;i--){var j=Math.floor(rng()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function pad2(n){return String(n).padStart(2,"0")}
function ymd(d){return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate())}
function parseYmd(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;var p=s.split("-").map(Number);var d=new Date(p[0],p[1]-1,p[2]);return isNaN(d)||d.getMonth()!==p[1]-1?null:d}
function addDays(d,n){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);return x}
/* 兩個地支的關係，回傳由重到輕的清單 */
function zhiRelation(a,b){
  var out=[];
  if(a===b)out.push(ZIXING.indexOf(a)>=0?"自刑":"比和");
  if(Math.abs(a-b)===6)out.push("六沖");
  if(LIUHE[a]===b)out.push("六合");
  for(var i=0;i<SANHE.length;i++)if(a!==b&&SANHE[i].indexOf(a)>=0&&SANHE[i].indexOf(b)>=0)out.push("三合");
  if(HAI[a]===b)out.push("六害");
  for(var j=0;j<XING.length;j++)if(XING[j][0]===a&&XING[j][1]===b||XING[j][0]===b&&XING[j][1]===a){out.push("相刑");break}
  return out;
}
/* 五行生剋：a 對 b 的關係 */
function wxRel(a,b){var d=(b-a+5)%5;return ["同","生","克","被克","被生"][d]}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}

FT.core={GAN:GAN,ZHI:ZHI,ANIMAL:ANIMAL,WX:WX,GAN_WX:GAN_WX,ZHI_WX:ZHI_WX,LIUHE:LIUHE,SANHE:SANHE,SANHE_NAME:SANHE_NAME,HAI:HAI,
  hashStr:hashStr,seeded:seeded,cryptoRand:cryptoRand,pick:pick,shuffle:shuffle,pad2:pad2,ymd:ymd,parseYmd:parseYmd,addDays:addDays,
  zhiRelation:zhiRelation,wxRel:wxRel,esc:esc};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
