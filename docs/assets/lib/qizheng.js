/* 七政四餘：十一曜（日月金木水火土＋羅睺、計都、月孛、紫氣）、二十八宿、十二宮、命宮、洞微大限。
 * 七政位置由 astronomy-engine 計算（FT.qizheng.use(Astronomy) 注入；瀏覽器自動抓 window.Astronomy）。四餘用平均運動公式，純函式可單獨測試。 */
(function(g){
var FT=g.FT=g.FT||{};
var A=null;
function lib(){if(!A&&g.Astronomy)A=g.Astronomy;if(!A)throw new Error("星曆元件尚未載入");return A}
function norm(x){x=x%360;return x<0?x+360:x}
function wrap180(x){x=norm(x);return x>=180?x-360:x}
var DAY=86400000, J2000_MS=Date.UTC(2000,0,1,12);
function T2000(ms){return (ms-J2000_MS)/DAY/36525}

/* ---------- 四餘 ---------- */
/* 月交點平均位置（Meeus《天文算法》第 47 章） */
function meanNode(ms){var T=T2000(ms);return norm(125.04452-1934.136261*T+0.0020708*T*T+T*T*T/450000)}
/* 月球平均近地點黃經（Meeus 第 47 章 L′−M′ 多項式）；月孛＝平均遠地點＝近地點＋180°，約 8.85 年一周 */
function meanPerigee(ms){var T=T2000(ms);return norm(83.3532465+4069.0137287*T-0.01032*T*T-T*T*T/80053+T*T*T*T/18999000)}
function yuebei(ms){return norm(meanPerigee(ms)+180)}
/* 紫氣：古書「起於閏法，約二十八年而周天」（趙友欽《革象新書》）。本站採平均運動：
 * 週期 28 恆星年＝10227.1792 日；曆元 1975-03-13 16:00 UT 位於黃經 230.5°（網路公開的排盤程式參數，古籍未載曆元，僅供參考）。
 * 方向預設順行（傳統「炁孛順行」），可在設定改為逆行。 */
var ZIQI={epochMs:Date.UTC(1975,2,13,16,0),lon:230.5,period:10227.1792};
function ziqi(ms,dir){return norm(ZIQI.lon+(dir===-1?-1:1)*360*(ms-ZIQI.epochMs)/DAY/ZIQI.period)}
function trueNode(ms){
  var Ast=lib(), s=Ast.GeoMoonState(new Date(ms));
  var hx=s.y*s.vz-s.z*s.vy, hy=s.z*s.vx-s.x*s.vz, hz=s.x*s.vy-s.y*s.vx;
  return norm(Ast.Ecliptic(new Ast.Vector(hx,hy,hz,s.t)).elon+90);
}

/* ---------- 二十八宿 ---------- */
/* 古度：《漢書·律曆志下》「角十二。亢九。氐十五。房五。心五。尾十八。箕十一。東七十五度。斗二十六。牛八。女十二。虛十。危十七。營室十六。壁九。北九十八度。
 * 奎十六。婁十二。胃十四。昴十一。畢十六。觜二。參九。西八十度。井三十三。鬼四。柳十五。星七。張十八。翼十八。軫十七。南百一十二度。」
 * 共 365 度，另依四分曆把 ¼ 度斗分加在斗宿，合 365¼ 古度＝360°。 */
var MANSIONS=[["角",12,"木"],["亢",9,"金"],["氐",15,"土"],["房",5,"日"],["心",5,"月"],["尾",18,"火"],["箕",11,"水"],
  ["斗",26.25,"木"],["牛",8,"金"],["女",12,"土"],["虛",10,"日"],["危",17,"月"],["室",16,"火"],["壁",9,"水"],
  ["奎",16,"木"],["婁",12,"金"],["胃",14,"土"],["昴",11,"日"],["畢",16,"月"],["觜",2,"火"],["參",9,"水"],
  ["井",33,"木"],["鬼",4,"金"],["柳",15,"土"],["星",7,"日"],["張",18,"月"],["翼",18,"火"],["軫",17,"水"]].map(function(m){return {n:m[0],gu:m[1],qi:m[2]}});
/* 起點：角宿距星角宿一（Spica，α Vir）。J2000 赤經 13h25m11.58s、赤緯 −11°09′40.8″（依依巴谷星表）換成 J2000 黃經約 203.84° */
var SPICA_J2000=203.841, PREC=1.3969713; /* 歲差：每世紀 5028.8″ */
function spicaLon(ms){return norm(SPICA_J2000+PREC*T2000(ms))}
/* 宿界（相對角宿一的度數） */
function mansionTable(mode){
  var out=[], acc=0;
  MANSIONS.forEach(function(m){var w=mode==="equal"?360/28:m.gu*360/365.25;out.push({n:m.n,qi:m.qi,gu:m.gu,start:acc,width:w});acc+=w});
  return out;
}
/* lon：回歸黃經（當日分點） */
function mansionOf(lon,ms,mode){
  var tb=mansionTable(mode), rel=norm(lon-spicaLon(ms));
  for(var i=tb.length-1;i>=0;i--)if(rel>=tb[i].start-1e-9){var m=tb[i];return {i:i,n:m.n,qi:m.qi,deg:rel-m.start,gu:(rel-m.start)*365.25/360,width:m.width}}
  return {i:0,n:tb[0].n,qi:tb[0].qi,deg:rel,gu:rel*365.25/360,width:tb[0].width};
}

/* ---------- 十二宮 ---------- */
var ZHI="子丑寅卯辰巳午未申酉戌亥";
/* 地支宮的星座名與十二次（子宮＝寶瓶＝玄枵…），宮主依傳統 */
var SIGNS=[{z:"子",n:"寶瓶",ci:"玄枵",lord:"土"},{z:"丑",n:"磨羯",ci:"星紀",lord:"土"},{z:"寅",n:"人馬",ci:"析木",lord:"木"},{z:"卯",n:"天蠍",ci:"大火",lord:"火"},
  {z:"辰",n:"天秤",ci:"壽星",lord:"金"},{z:"巳",n:"雙女",ci:"鶉尾",lord:"水"},{z:"午",n:"獅子",ci:"鶉火",lord:"日"},{z:"未",n:"巨蟹",ci:"鶉首",lord:"月"},
  {z:"申",n:"陰陽",ci:"實沈",lord:"水"},{z:"酉",n:"金牛",ci:"大梁",lord:"金"},{z:"戌",n:"白羊",ci:"降婁",lord:"火"},{z:"亥",n:"雙魚",ci:"娵訾",lord:"木"}];
/* 宮位黃經 L（已換成所選黃道）→ 地支宮索引（子=0）。子宮＝300°–330° */
/* 戌(10)=0–30°（白羊），酉(9)=30–60°…子(0)=300–330°，亥(11)=330–360° */
function branchOf(L){var s=Math.floor(norm(L)/30)%12;return ((10-s)%12+12)%12}
function branchStart(b){return norm(300-30*b)}
var PALACES=["命宮","財帛","兄弟","田宅","男女","奴僕","夫妻","疾厄","遷移","官祿","福德","相貌"];
/* 洞微大限：命宮管年數由出生到太陽交入本宮（中氣）的時間推得（三日一年、一日四個月、一時辰十日，外加十年）；
 * 其餘依序 相貌十、福德十一、官祿十五、遷移八、疾厄七、夫妻十一、奴僕四年半、男女四年半、田宅四年半、兄弟五、財帛五（共約百年零六個月，「百六大限」） */
var DONGWEI=[["相貌",10],["福德",11],["官祿",15],["遷移",8],["疾厄",7],["夫妻",11],["奴僕",4.5],["男女",4.5],["田宅",4.5],["兄弟",5],["財帛",5]];
/* 時辰：子時 23:00–01:00 → 0 */
function hourBranch(hh){return Math.floor(((hh+1)%24)/2)}
/* 命宮（太陽加時）：把出生時辰加在太陽所在宮，順數到卯時所落之宮。等同 (太陽宮 + 3 − 時辰) mod 12 */
function mingBySun(sunBranch,hb){return ((sunBranch+3-hb)%12+12)%12}

/* ---------- 黃道換算 ---------- */
/* 恆星黃道：以角宿一定在辰宮（秤量）0°＝180° 的恆星黃道（與印度 Lahiri 制相近），歲差用每世紀 5028.8″ */
function ayanamsa(ms){return norm(spicaLon(ms)-180)}
function toFrame(lon,ms,zodiac){return zodiac==="sidereal"?norm(lon-ayanamsa(ms)):norm(lon)}

/* ---------- 天體 ---------- */
var BODIES=[{k:"sun",n:"太陽",short:"日",b:"Sun",wx:"日"},{k:"moon",n:"太陰",short:"月",b:"Moon",wx:"月"},{k:"venus",n:"金星",short:"金",b:"Venus",wx:"金"},
  {k:"jupiter",n:"木星",short:"木",b:"Jupiter",wx:"木"},{k:"mercury",n:"水星",short:"水",b:"Mercury",wx:"水"},{k:"mars",n:"火星",short:"火",b:"Mars",wx:"火"},
  {k:"saturn",n:"土星",short:"土",b:"Saturn",wx:"土"},{k:"rahu",n:"羅睺",short:"羅",wx:"火餘"},{k:"ketu",n:"計都",short:"計",wx:"土餘"},
  {k:"yuebei",n:"月孛",short:"孛",wx:"水餘"},{k:"ziqi",n:"紫氣",short:"炁",wx:"木餘"}];
function rawLon(k,ms,opt){
  opt=opt||{};var Ast=lib(), d=new Date(ms);
  if(k==="sun")return norm(Ast.SunPosition(d).elon);
  if(k==="moon")return norm(Ast.EclipticGeoMoon(d).lon);
  if(k==="rahu"||k==="ketu"){var nn=opt.node==="true"?trueNode(ms):meanNode(ms), north=opt.rahu!=="south";
    return (k==="rahu")===north?nn:norm(nn+180)}
  if(k==="yuebei")return yuebei(ms);
  if(k==="ziqi")return ziqi(ms,opt.ziqiDir);
  var b=null;BODIES.forEach(function(x){if(x.k===k)b=x.b});
  return norm(Ast.Ecliptic(Ast.GeoVector(b,d,true)).elon);
}
/* 太陽交入目前所在宮（所選黃道）的時刻：往回二分搜尋 */
function sunIngressBefore(ms,zodiac){
  var L=toFrame(rawLon("sun",ms),ms,zodiac), edge=Math.floor(L/30)*30;
  function f(t){return wrap180(toFrame(rawLon("sun",t),t,zodiac)-edge)}
  var lo=ms-33*DAY, hi=ms;
  if(f(lo)>=0)lo=ms-40*DAY;
  for(var i=0;i<60&&hi-lo>1000;i++){var mid=(lo+hi)/2;if(f(mid)<0)lo=mid;else hi=mid}
  return (lo+hi)/2;
}
/* 上升點（東升黃經），與 astro.js 相同算法 */
function ascendant(ms,lat,lon){
  var Ast=lib(), gst=Ast.SiderealTime(new Date(ms)), r=Math.PI/180, ramc=norm(gst*15+lon)*r, eps=23.4392911*r, la=lat*r;
  return norm(Math.atan2(Math.cos(ramc),-(Math.sin(ramc)*Math.cos(eps)+Math.tan(la)*Math.sin(eps)))/r);
}
/* 洞微大限：daysSinceIngress＝出生距太陽交入本宮的日數 */
function dongwei(mingIdx,daysSinceIngress,birthYear){
  var first=10+daysSinceIngress/3, list=[{palace:"命宮",years:first}];
  DONGWEI.forEach(function(x){list.push({palace:x[0],years:x[1]})});
  var age=0;
  return list.map(function(x,i){
    var b=(mingIdx+i)%12; /* 命宮之後逆行：相貌（第 12 宮，地支＋1）、福德（第 11 宮）… */
    var o={palace:x.palace,branch:b,zhi:ZHI[b],years:x.years,from:age,to:age+x.years};
    if(birthYear)o.fromYear=birthYear+o.from;
    age+=x.years;return o;
  });
}

/* n：birth.normalize 的結果（utcMs、hh、mm、lat、lon、noTime、civil）
 * opt：{rahu:"north"|"south", node:"mean"|"true", zodiac:"tropical"|"sidereal", mansion:"ancient"|"equal", ming:"sun"|"asc", ziqiDir:1|-1} */
function chart(n,opt){
  opt=opt||{};var ms=n.utcMs, Z=opt.zodiac==="sidereal"?"sidereal":"tropical", MM=opt.mansion==="equal"?"equal":"ancient";
  var stars=BODIES.map(function(b){
    var lon=rawLon(b.k,ms,opt), L=toFrame(lon,ms,Z), br=branchOf(L);
    var retro=false;
    if(["sun","moon","rahu","ketu","yuebei","ziqi"].indexOf(b.k)<0){var l2=rawLon(b.k,ms+DAY,opt);retro=wrap180(l2-lon)<0}
    else if(b.k==="rahu"||b.k==="ketu")retro=true;
    else if(b.k==="ziqi")retro=opt.ziqiDir===-1;
    return {k:b.k,n:b.n,short:b.short,wx:b.wx,lon:lon,L:L,branch:br,zhi:ZHI[br],sign:SIGNS[br],deg:norm(L)%30,mansion:mansionOf(lon,ms,MM),retro:retro};
  });
  var sun=stars[0], hb=hourBranch(n.hh), asc=null, ascL=null;
  if(!n.noTime&&n.lat!=null){asc=ascendant(ms,n.lat,n.lon);ascL=toFrame(asc,ms,Z)}
  var mingIdx=(opt.ming==="asc"&&ascL!=null)?branchOf(ascL):mingBySun(sun.branch,hb);
  var palaces=PALACES.map(function(p,i){var b=((mingIdx-i)%12+12)%12;
    return {name:p,branch:b,zhi:ZHI[b],sign:SIGNS[b],start:branchStart(b),stars:stars.filter(function(s){return s.branch===b})}});
  var ing=sunIngressBefore(ms,Z), days=(ms-ing)/DAY;
  var by=n.civil?n.civil.y:new Date(ms).getUTCFullYear();
  var dw=dongwei(mingIdx,days,by);
  palaces.forEach(function(p){dw.forEach(function(d){if(d.branch===p.branch)p.limit=d})});
  var mt=mansionTable(MM), base=Z==="sidereal"?180:spicaLon(ms);
  return {stars:stars,palaces:palaces,mingIdx:mingIdx,mingZhi:ZHI[mingIdx],hourBranch:hb,hourZhi:ZHI[hb],asc:asc,ascL:ascL,
    ascMansion:asc==null?null:mansionOf(asc,ms,MM),dongwei:dw,daysSinceIngress:days,ayanamsa:ayanamsa(ms),zodiac:Z,mansionMode:MM,
    mansions:mt.map(function(m){return {n:m.n,qi:m.qi,gu:m.gu,width:m.width,start:norm(base+m.start)}})};
}

FT.qizheng={use:function(a){A=a},BODIES:BODIES,MANSIONS:MANSIONS,SIGNS:SIGNS,PALACES:PALACES,DONGWEI:DONGWEI,ZHI:ZHI,ZIQI:ZIQI,
  SPICA_J2000:SPICA_J2000,PREC:PREC,meanNode:meanNode,trueNode:trueNode,meanPerigee:meanPerigee,yuebei:yuebei,ziqi:ziqi,
  spicaLon:spicaLon,mansionTable:mansionTable,mansionOf:mansionOf,branchOf:branchOf,branchStart:branchStart,hourBranch:hourBranch,
  mingBySun:mingBySun,ayanamsa:ayanamsa,toFrame:toFrame,ascendant:ascendant,dongwei:dongwei,sunIngressBefore:sunIngressBefore,rawLon:rawLon,chart:chart,norm:norm};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
