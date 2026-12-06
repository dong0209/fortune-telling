/* 數字類：數字能量（八星磁場）、生命靈數、小六壬 */
(function(g){
var FT=g.FT=g.FT||{};
/* 坊間「數字易經」的八星對照：兩兩相鄰的數字組成一顆星；0 代表隱藏、5 代表加強 */
var STAR_PAIRS={天醫:["13","31","68","86","49","94","27","72"],生氣:["14","41","67","76","39","93","28","82"],延年:["19","91","78","87","34","43","26","62"],
  伏位:["11","22","33","44","66","77","88","99"],絕命:["12","21","69","96","48","84","37","73"],禍害:["17","71","89","98","46","64","23","32"],
  五鬼:["18","81","79","97","36","63","24","42"],六煞:["16","61","47","74","38","83","29","92"]};
var STAR_MEAN={天醫:{good:true,kw:"財富、婚姻、貴人",text:"主正財與好姻緣，心地善良、容易得到照顧，也代表付出能換來回報。"},
  生氣:{good:true,kw:"人緣、樂觀、轉機",text:"主好人緣與貴人，個性樂觀隨和，遇到困難容易逢凶化吉。"},
  延年:{good:true,kw:"專業、責任、領導",text:"主專業能力與擔當，做事有毅力，適合管理與帶領團隊；過多時容易太操勞。"},
  伏位:{good:true,kw:"穩定、等待、蓄勢",text:"主穩定與耐心，適合守成與累積；過多時容易保守、猶豫不決。"},
  絕命:{good:false,kw:"衝勁、極端、投資",text:"主衝勁與膽識，敢衝敢拚，但起伏大，容易因衝動在金錢或健康上吃虧。"},
  禍害:{good:false,kw:"口才、口舌、消耗",text:"主口才與表達，但也容易口舌是非、身體小病痛，說話宜三思。"},
  五鬼:{good:false,kw:"聰明、變動、不穩",text:"主聰明與創意，點子多，但變動也多，容易有意外支出或作息不穩。"},
  六煞:{good:false,kw:"人際、情緒、桃花",text:"主異性緣與審美，人際手腕好，但情緒起伏、容易為感情或人際煩心。"}};
var LOOKUP={};for(var s in STAR_PAIRS)STAR_PAIRS[s].forEach(function(p){LOOKUP[p]=s});
function numberEnergy(raw){
  var digits=String(raw||"").replace(/\D/g,"");
  if(digits.length<2)throw new Error("請輸入至少 2 位數字");
  var pairs=[], i=0;
  /* 依序找相鄰的非 0、非 5 數字配對；中間夾 0 記為隱藏、夾 5 記為加強 */
  var core=[];for(var k=0;k<digits.length;k++)core.push({d:digits[k],i:k});
  var prev=null, mods=[];
  core.forEach(function(c){
    if(c.d==="0"||c.d==="5"){if(prev)mods.push(c.d);return}
    if(prev){var key=prev.d+c.d, star=LOOKUP[key];
      pairs.push({pair:key,from:prev.i,to:c.i,star:star,good:STAR_MEAN[star].good,hidden:mods.indexOf("0")>=0,strong:mods.indexOf("5")>=0});}
    prev=c;mods=[];
  });
  var count={};pairs.forEach(function(p){count[p.star]=(count[p.star]||0)+1});
  var goodN=pairs.filter(function(p){return p.good&&!p.hidden}).length, badN=pairs.filter(function(p){return !p.good&&!p.hidden}).length;
  var score=pairs.length?Math.round(50+50*(goodN-badN)/pairs.length):50;
  var tail=pairs.length?pairs[pairs.length-1]:null;
  return {digits:digits,pairs:pairs,count:count,score:Math.max(0,Math.min(100,score)),tail:tail,
    summary:tail?"尾端的「"+tail.star+"」影響最大："+STAR_MEAN[tail.star].text:"數字太少，無法判讀"};
}
/* 生命靈數 */
function digitSum(s){return String(s).split("").reduce(function(a,c){return a+(+c||0)},0)}
function reduce(n,keepMaster){while(n>9&&!(keepMaster&&(n===11||n===22||n===33)))n=digitSum(n);return n}
var LIFE={1:"開創者：獨立、有主見，適合自己開路。",2:"協調者：細膩敏感，擅長合作與陪伴。",3:"表達者：創意與口才，適合溝通、創作與舞台。",
  4:"建造者：務實穩定，按部就班把事情做好。",5:"自由者：愛冒險與變化，適應力強。",6:"照顧者：有責任感，重視家庭與美感。",
  7:"探索者：愛思考與研究，需要獨處與深度。",8:"實踐者：重成就與資源，有商業頭腦與執行力。",9:"理想者：博愛包容，想為更多人做事。",
  11:"大師數 11：直覺與靈感強，是啟發他人的人，也要學會穩住情緒。",22:"大師數 22：能把理想落地的建造者，格局大、壓力也大。",33:"大師數 33：無私的療癒者，學會照顧自己才走得遠。"};
function lifePath(dateStr){
  var p=String(dateStr).split("-");if(p.length!==3)throw new Error("日期格式不正確");
  var n=reduce(digitSum(p[0]+p[1]+p[2]),true);
  var bday=reduce(+p[2],true), attitude=reduce(digitSum(p[1]+p[2]));
  var counts={};(p[0]+p[1]+p[2]).split("").forEach(function(c){if(c!=="0")counts[c]=(counts[c]||0)+1});
  var missing=[];for(var d=1;d<=9;d++)if(!counts[d])missing.push(d);
  return {life:n,lifeText:LIFE[n],birthday:bday,attitude:attitude,counts:counts,missing:missing};
}
/* 個人流年數：出生月日＋當年 */
function personalYear(dateStr,year){var p=String(dateStr).split("-");return reduce(digitSum(p[1]+p[2]+String(year)))}
var PY={1:"新循環的起點，適合開始新計畫",2:"放慢腳步、經營關係與合作",3:"表達與社交之年，創意大爆發",4:"打地基之年，努力會換來穩定",5:"變動與自由之年，適合嘗試新事物",
  6:"家庭與責任之年，照顧好身邊的人",7:"沉澱與學習之年，向內探索",8:"收成與權力之年，適合衝刺事業與財務",9:"結束與放下之年，為下個循環清出空間"};
/* 小六壬：以農曆月、日、時辰（子＝1）依序數過六神 */
var LIUREN=[{n:"大安",luck:"吉",text:"身不動時，平安穩定。事情進展慢但穩，失物在附近，求財可得。"},{n:"留連",luck:"凶",text:"事情拖延、反覆糾纏，宜耐心等待，不宜急進。"},
  {n:"速喜",luck:"吉",text:"喜事將近、消息快到，適合把握機會、主動出擊。"},{n:"赤口",luck:"凶",text:"容易口舌是非、爭執，說話要謹慎，避免與人衝突。"},
  {n:"小吉",luck:"吉",text:"小有收穫、人和事順，適合合作與求助。"},{n:"空亡",luck:"凶",text:"事情容易落空、計畫生變，宜保守觀望，不宜投入大筆資源。"}];
function xiaoLiuRen(lunarMonth,lunarDay,hourBranch){
  var a=(lunarMonth-1)%6, b=(a+lunarDay-1)%6, c=(b+hourBranch-1)%6;
  return {month:LIUREN[a],day:LIUREN[b],hour:LIUREN[c],result:LIUREN[c]};
}
/* ---------- 生命靈數進階（第二期） ----------
 * 兩種通行算法：
 *   digits：出生年月日每一位數字直接相加（例 1990-08-12 → 1+9+9+0+0+8+1+2=30 → 3）
 *   parts ：年、月、日先各自化簡（可保留大師數），再相加化簡（例 1985-11-29 → 5＋11＋11=27 → 9）
 * keepMaster：化簡過程遇到 11、22、33 是否停下來保留為大師數。
 * 天賦數：最後化簡前的那個總和（台灣常寫成「30/3」的 30）。 */
function reduceN(n,keep){var chain=[n];while(n>9&&!(keep&&(n===11||n===22||n===33))){n=digitSum(n);chain.push(n)}return {n:n,chain:chain}}
var GRID_LINES=[[1,2,3,"藝術線","感受力與美感強，適合創作、設計或需要品味的工作。"],[4,5,6,"組織線","擅長規劃與管理秩序，做事有條理。"],
  [7,8,9,"權力線","企圖心與影響力強，適合帶頭、爭取成果。"],[1,4,7,"物質線","務實、重視安全感，理財與執行力穩。"],
  [2,5,8,"感情線","重情義、人際溫暖，也容易為感情花心力。"],[3,6,9,"智慧線","思考與想像力強，學習快、點子多。"],
  [1,5,9,"事業線","目標清楚、有毅力，能一步一步把事做成。"],[3,5,7,"人緣線","親和力好，容易得到他人幫忙。"]];
var DIGIT={1:"自主、開創、領導",2:"合作、敏感、陪伴",3:"表達、創意、樂觀",4:"穩定、務實、紀律",5:"自由、變化、行動",
  6:"責任、照顧、美感",7:"思考、分析、獨處",8:"資源、權力、成就",9:"理想、包容、服務"};
var PM={1:"適合開始新的小計畫，先踏出第一步",2:"放慢節奏，多溝通、多傾聽",3:"適合社交、發表與創作",4:"把細節做好，整理財務與作息",5:"有變動或出遊機會，保持彈性",
  6:"家庭與人際的責任變多，記得也照顧自己",7:"適合學習、沉澱，少做衝動決定",8:"衝刺工作與財務，談條件的好時機",9:"收尾、斷捨離，為下個循環清出空間"};
function numerology(dateStr,opt){
  opt=opt||{};var method=opt.method==="parts"?"parts":"digits", keep=opt.keepMaster!==false, extra=opt.gridExtra!==false;
  var p=String(dateStr).split("-");if(p.length!==3||!/^\d{4}$/.test(p[0]))throw new Error("日期格式不正確");
  var parts=null, talent;
  if(method==="parts"){parts=[reduceN(digitSum(p[0]),keep).n,reduceN(+p[1],keep).n,reduceN(+p[2],keep).n];talent=parts[0]+parts[1]+parts[2]}
  else talent=digitSum(p[0]+p[1]+p[2]);
  var R=reduceN(talent,keep), life=R.n, bday=reduceN(+p[2],keep).n;
  /* 九宮格：出生日期的數字；可加入天賦數與主命數（台灣通行做法） */
  var src=p[0]+p[1]+p[2]+(extra?String(talent)+(talent!==life?String(life):""):"");
  var counts={};src.split("").forEach(function(c){if(c!=="0")counts[c]=(counts[c]||0)+1});
  var missing=[];for(var d=1;d<=9;d++)if(!counts[d])missing.push(d);
  var lines=GRID_LINES.filter(function(l){return counts[l[0]]&&counts[l[1]]&&counts[l[2]]}).map(function(l){return {nums:[l[0],l[1],l[2]],name:l[3],text:l[4]}});
  return {method:method,keepMaster:keep,life:life,master:life>9,lifeText:LIFE[life],talent:talent,chain:R.chain,parts:parts,birthday:bday,
    attitude:reduceN(digitSum(p[1]+p[2]),false).n,counts:counts,missing:missing,lines:lines,gridSource:src};
}
/* 流月數：個人流年數＋月份，化簡為個位數 */
function personalMonth(dateStr,year,month){return reduce(personalYear(dateStr,year)+month)}
FT.numbers={STAR_MEAN:STAR_MEAN,STAR_PAIRS:STAR_PAIRS,numberEnergy:numberEnergy,lifePath:lifePath,LIFE:LIFE,personalYear:personalYear,PY:PY,LIUREN:LIUREN,xiaoLiuRen:xiaoLiuRen,
  numerology:numerology,personalMonth:personalMonth,reduceN:reduceN,digitSum:digitSum,GRID_LINES:GRID_LINES,DIGIT:DIGIT,PM:PM};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
