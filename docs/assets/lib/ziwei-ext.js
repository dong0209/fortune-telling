/* 紫微斗數擴充（FT.ziwei）：安星規則設定、把 iztro 排出的盤整理成純資料、三方四正、立太極、自化、運限四化、格局判斷。
 * 瀏覽器與 Node 測試共用。iztro 由呼叫端傳入（瀏覽器是全域 iztro，Node 是 require("iztro")）。
 *
 * 宮位索引一律沿用 iztro：idx 0=寅、1=卯 … 11=丑（地支遞增＝盤面順時針）。兄弟宮在命宮 idx-1。
 *
 * 格局 rule 語法（HUB.data("geju") 的 rule 欄位，也用於本檔內建格局）：
 *   palace     要檢查的宮位，預設 "命宮"；可給陣列（任一宮成立即可）或 "*"（任一宮）。可寫簡稱「命」「官」，交友＝僕役。
 *   branch     該宮地支必須是其中之一，例如 ["子","午"]
 *   in         這些星全部在該宮（同宮）
 *   any        這些星至少一顆在該宮；也可寫 [["地空","地劫"],["擎羊"]]（每組至少一顆）
 *   sfsz       這些星全部在該宮的三方四正（本宮、對宮、兩個三合宮）；也可寫 {all:[],any:[],min:n,of:[]}
 *   opp        這些星全部在對宮
 *   empty      true＝該宮沒有主星（空宮）；false＝必須有主星
 *   flank      夾宮：["左輔","右弼"] 表示左右兩鄰宮各有其一；也可給多組 [["左輔","右弼"],["文昌","文曲"]]（任一組成立）
 *   brightness {"太陽":["廟","旺"]}：該星（不論在哪一宮）的亮度須在清單內
 *   sihua      生年四化。陣列 ["祿","權"] 表示這些化星都在三方四正；物件 {in:[],sfsz:[],opp:[],flank:[],star:{"太陽":"忌"}}；
 *              格局資料的寫法 {"祿":"sfsz","忌":"self"}：化星所在的星曜在三方四正（sfsz）、本宮（self）或對宮（opp）
 *   not        陣列：這些星都不可出現在該宮三方四正；物件：子規則（同樣語法），成立時本規則不成立
 *   yearGan    生年天干須在清單內，例如 ["甲","庚"]
 *   or         子規則陣列，至少一條成立（子規則沿用同一宮位）
 * 所有條件同時成立才算入格。化星可寫「祿」或「化祿」。
 */
(function(g){
var FT=g.FT=g.FT||{};
var GAN="甲乙丙丁戊己庚辛壬癸".split(""), ZHI="子丑寅卯辰巳午未申酉戌亥".split("");
var PALACES=["命宮","兄弟","夫妻","子女","財帛","疾厄","遷移","僕役","官祿","田宅","福德","父母"];
var SHORT=["命","兄","夫","子","財","疾","遷","僕","官","田","福","父"];
var ALIAS={命:"命宮",兄:"兄弟",夫:"夫妻",子:"子女",財:"財帛",疾:"疾厄",遷:"遷移",僕:"僕役",友:"僕役",交友:"僕役",奴僕:"僕役",官:"官祿",事業:"官祿",田:"田宅",福:"福德",父:"父母",
  命宫:"命宮",官禄:"官祿",财帛:"財帛",迁移:"遷移",仆役:"僕役",田宅:"田宅",福德:"福德",父母:"父母",兄弟:"兄弟",夫妻:"夫妻",子女:"子女",疾厄:"疾厄"};
var HUA=["祿","權","科","忌"];
var LEVEL_NAME={decadal:"大限",age:"小限",yearly:"流年",monthly:"流月",daily:"流日",hourly:"流時"};
var LEVEL_SHORT={decadal:"限",age:"小",yearly:"年",monthly:"月",daily:"日",hourly:"時"};
var CATS=[["major","主星"],["minor","輔星（六吉六煞、祿存天馬）"],["adj","雜曜"],["cs12","長生十二神"],["bs12","博士十二神"],["jq12","將前十二神"],["sq12","歲前十二神"],["flow","運限星（流祿、流羊等）"]];

function mod(n,m){return ((n%m)+m)%m}
function branchOf(idx){return ZHI[mod(idx+2,12)]}
function idxOfBranch(b){return mod(ZHI.indexOf(b)-2,12)}
function palaceName(s){s=String(s||"").trim();return ALIAS[s]||s}
function huaName(s){return String(s||"").replace(/^化/,"")}
function sanfang(i){return [i,mod(i+4,12),mod(i+8,12),mod(i+6,12)]}

/* ---------- 四化表 ---------- */
var SIHUA_BASE={甲:["廉貞","破軍","武曲","太陽"],乙:["天機","天梁","紫微","太陰"],丙:["天同","天機","文昌","廉貞"],丁:["太陰","天同","天機","巨門"],
  戊:["貪狼","太陰","右弼","天機"],己:["武曲","貪狼","天梁","文曲"],庚:["太陽","武曲","太陰","天同"],辛:["巨門","太陽","文曲","文昌"],
  壬:["天梁","紫微","左輔","武曲"],癸:["破軍","巨門","太陰","貪狼"]};
var SIHUA_VAR={
  sihuaGeng:{yinTong:["太陽","武曲","太陰","天同"],tongYin:["太陽","武曲","天同","太陰"],fuTong:["太陽","武曲","天府","天同"]},
  sihuaRen:{zuofu:["天梁","紫微","左輔","武曲"],tianfu:["天梁","紫微","天府","武曲"]}
};
function sihuaTable(rules){
  rules=rules||{};var t={};Object.keys(SIHUA_BASE).forEach(function(k){t[k]=SIHUA_BASE[k].slice()});
  if(SIHUA_VAR.sihuaGeng[rules.sihuaGeng])t["庚"]=SIHUA_VAR.sihuaGeng[rules.sihuaGeng].slice();
  if(SIHUA_VAR.sihuaRen[rules.sihuaRen])t["壬"]=SIHUA_VAR.sihuaRen[rules.sihuaRen].slice();
  return t;
}

/* ---------- 安星規則（存 localStorage wanxiang.rules.ziwei） ---------- */
var RULES=[
  {key:"yearDivide",label:"年分界（生年干支）",via:"iztro",def:"normal",opts:[["normal","正月初一（紫微通行）"],["exact","立春"]],desc:"生年天干地支以農曆新年還是立春為準。紫微斗數傳統用農曆年。"},
  {key:"horoscopeDivide",label:"運限年分界",via:"iztro",def:"normal",opts:[["normal","正月初一"],["exact","立春"]],desc:"看流年、流年神煞時，一年從哪一天開始算。"},
  {key:"fixLeap",label:"閏月處理",via:"iztro",def:"half",opts:[["half","以十五日分界：上半月算本月、下半月算下個月（通行）"],["whole","整個閏月都算本月"]],desc:"閏月出生時，安命宮與諸星用哪一個月。"},
  {key:"dayDivide",label:"晚子時（23:00–24:00）",via:"iztro",def:"forward",opts:[["forward","算次日（通行）"],["current","算當日"]],desc:"晚上 11 點後出生，日數用當天還是隔天。"},
  {key:"algorithm",label:"安星派別",via:"iztro",def:"default",opts:[["default","《紫微斗數全書》通行安星"],["zhongzhou","中州派（命主依年支，少數雜曜不同）"]],desc:"影響命主、天傷天使與少數雜曜。"},
  {key:"sihuaGeng",label:"庚年四化",via:"ext",def:"yinTong",opts:[["yinTong","太陽祿、武曲權、太陰科、天同忌（通行）"],["tongYin","太陽祿、武曲權、天同科、太陰忌（中州派）"],["fuTong","太陽祿、武曲權、天府科、天同忌（另一說）"]],desc:"庚干四化是最常見的爭議。"},
  {key:"sihuaRen",label:"壬年四化",via:"ext",def:"zuofu",opts:[["zuofu","天梁祿、紫微權、左輔科、武曲忌（通行）"],["tianfu","天梁祿、紫微權、天府科、武曲忌（中州派）"]],desc:"壬干化科用左輔或天府。"},
  {key:"huoling",label:"火星鈴星起法",via:"ext",def:"quanshu",opts:[["quanshu","依生年地支定起點，都順數到生時（全書通行）"],["yinyang","起點相同，陽男陰女順數、陰男陽女逆數（部分流派）"]],desc:"寅午戌年火丑鈴卯、申子辰年火寅鈴戌、巳酉丑年火卯鈴戌、亥卯未年火酉鈴戌。"},
  {key:"tianma",label:"天馬",via:"ext",def:"year",opts:[["year","依生年地支（通行）"],["month","依生月（月馬，部分流派）"]],desc:"寅午戌在申、申子辰在寅、巳酉丑在亥、亥卯未在巳；月馬用生月的地支查同一張表。"},
  {key:"ageDivide",label:"小限換歲",via:"iztro",def:"normal",opts:[["normal","過農曆年就加一歲（虛歲）"],["birthday","過了生日才加一歲"]],desc:"看小限時，年齡怎麼算。"},
  {key:"xiaoxian",label:"小限起法",via:"ext",def:"sanhe",opts:[["sanhe","依生年地支三合起一歲，男順女逆（全書通行）"],["child","起大限之前改用童限：一歲命、二歲財帛、三歲疾厄、四歲夫妻、五歲福德、六歲官祿"]],desc:"寅午戌年辰宮、申子辰年戌宮、巳酉丑年未宮、亥卯未年丑宮起一歲。"},
  {key:"daxian",label:"大限起法",via:"ext",def:"soul",opts:[["soul","由命宮起，陽男陰女順行、陰男陽女逆行（通行）"],["next","命宮不行限，由命宮的下一宮起（部分論者主張）"]],desc:"大限每十年一宮，起運歲數等於五行局數。"}
];
function defaults(){var o={show:{}};RULES.forEach(function(r){o[r.key]=r.def});CATS.forEach(function(c){o.show[c[0]]=true});return o}
var RKEY="wanxiang.rules.ziwei";
function getRules(){
  var o=defaults();
  try{var s=g.localStorage&&JSON.parse(g.localStorage.getItem(RKEY));if(s&&typeof s==="object"){Object.keys(s).forEach(function(k){if(k==="show"&&s.show)Object.assign(o.show,s.show);else if(k in o)o[k]=s[k]})}}catch(e){}
  return o;
}
function saveRules(r){if(g.localStorage)g.localStorage.setItem(RKEY,JSON.stringify(r))}
/* 給 iztro.astro.config 的設定；四化表每次都完整送出，避免上一次的設定殘留 */
function iztroConfig(rules){
  rules=rules||defaults();
  return {yearDivide:rules.yearDivide,horoscopeDivide:rules.horoscopeDivide,ageDivide:rules.ageDivide,dayDivide:rules.dayDivide,algorithm:rules.algorithm,mutagens:sihuaTable(rules)};
}
function hourIndex(hh,noTime){if(noTime)return 6;return hh===23?12:Math.floor((hh+1)/2)}
/* 排盤：input {date:"Y-M-D",timeIndex,gender:"男|女"}；board："heaven"（天盤）、"earth"（以身宮為命重排）、"human"（以福德為命重排） */
function makeAstrolabe(iz,input,rules,board){
  rules=rules||defaults();
  iz.astro.config(iztroConfig(rules));
  var fix=rules.fixLeap!=="whole";
  if((board==="earth"||board==="human")&&iz.astro.withOptions)
    return iz.astro.withOptions({type:"solar",dateStr:input.date,timeIndex:input.timeIndex,gender:input.gender,fixLeap:fix,language:"zh-TW",astroType:board});
  return iz.astro.bySolar(input.date,input.timeIndex,input.gender,fix,"zh-TW");
}

/* ---------- 星曜五行與亮度說明（教學盤） ---------- */
var STAR_WX={紫微:"土",天機:"木",太陽:"火",武曲:"金",天同:"水",廉貞:"火",天府:"土",太陰:"水",貪狼:"木",巨門:"水",天相:"水",天梁:"土",七殺:"金",破軍:"水",
  文昌:"金",文曲:"水",左輔:"土",右弼:"水",天魁:"火",天鉞:"火",祿存:"土",天馬:"火",擎羊:"金",陀羅:"金",火星:"火",鈴星:"火",地空:"火",地劫:"火",
  紅鸞:"水",天喜:"水",天姚:"水",天刑:"火"};
var STAR_WX_NOTE={貪狼:"木（亦有屬水之說）",七殺:"金（亦有帶火之說）",廉貞:"火（亦有屬木之說）"};
var BRIGHT_TEXT={廟:"最得力的位置，本性發揮得最完整。",旺:"力量充足，表現積極。",得:"得地，力量中上。",利:"有助力，表現平穩。",平:"力量普通，好壞看搭配。",不:"不太得力，優點打折。",陷:"落陷，力量最弱，缺點容易浮現。"};
/* 火鈴亮度（由寅宮起），移動火鈴時重新查 */
var HUOLING_BRIGHT=["廟","利","陷","得","廟","利","陷","得","廟","利","陷","得"];

/* ---------- 整理成純資料盤 ---------- */
function fiveNum(cls){var m=String(cls||"").match(/[二三四五六]/);return m?"二三四五六".indexOf(m[0])+2:0}
function sanheGroup(z){/* 0 申子辰 1 寅午戌 2 巳酉丑 3 亥卯未 */var i=ZHI.indexOf(z);return [0,2,1,3,0,2,1,3,0,2,1,3][i]}
function toStar(s,cat){return {name:s.name,cat:cat,brightness:s.brightness||"",wx:STAR_WX[s.name]||""}}
function build(a,rules,opt){
  rules=rules||defaults();opt=opt||{};
  var raw=a.rawDates||{}, cd=raw.chineseDate||{}, yearly=cd.yearly||[];
  var yearGan=yearly[0], yearZhi=yearly[1], gender=a.gender==="男"||a.gender==="male"?"男":"女";
  var yang=GAN.indexOf(yearGan)%2===0, forward=(yang&&gender==="男")||(!yang&&gender==="女");
  var tIndex=opt.timeIndex==null?6:opt.timeIndex;
  var palaces=a.palaces.map(function(p,i){
    var stars=[];
    p.majorStars.forEach(function(s){stars.push(toStar(s,"major"))});
    p.minorStars.forEach(function(s){stars.push(toStar(s,"minor"))});
    p.adjectiveStars.forEach(function(s){stars.push(toStar(s,"adj"))});
    if(p.changsheng12)stars.push({name:p.changsheng12,cat:"cs12"});
    if(p.boshi12)stars.push({name:p.boshi12,cat:"bs12"});
    if(p.jiangqian12)stars.push({name:p.jiangqian12,cat:"jq12"});
    if(p.suiqian12)stars.push({name:p.suiqian12,cat:"sq12"});
    return {idx:i,branch:p.earthlyBranch,stem:p.heavenlyStem,name:p.name,isBody:!!p.isBodyPalace,stars:stars,decadal:null,ages:[]};
  });
  var C={gender:gender,yearGan:yearGan,yearZhi:yearZhi,yinyang:yang?"陽":"陰",forward:forward,fiveClass:a.fiveElementsClass,fiveNum:fiveNum(a.fiveElementsClass),
    soul:a.soul,body:a.body,lunarDate:a.lunarDate,chineseDate:a.chineseDate,time:a.time,solarDate:a.solarDate,timeIndex:tIndex,
    rawLunar:raw.lunarDate||null,palaces:palaces,rules:rules};
  C.soulIdx=palaces.findIndex(function(p){return p.name==="命宮"});
  C.bodyIdx=palaces.findIndex(function(p){return p.isBody});
  fixHuoLing(C,rules);fixTianma(C,rules);
  applySihua(C,sihuaTable(rules));
  decadals(C,rules);smallLimits(C,rules);
  return C;
}
function moveStar(C,name,to,brightness){
  C.palaces.forEach(function(p){p.stars=p.stars.filter(function(s){return s.name!==name})});
  C.palaces[to].stars.push({name:name,cat:"minor",brightness:brightness||"",wx:STAR_WX[name]||""});
}
function fixHuoLing(C,rules){
  if(rules.huoling!=="yinyang"||C.forward)return;
  var start={0:["寅","戌"],1:["丑","卯"],2:["卯","戌"],3:["酉","戌"]}[sanheGroup(C.yearZhi)], t=C.timeIndex%12;
  var h=mod(idxOfBranch(start[0])-t,12), l=mod(idxOfBranch(start[1])-t,12);
  moveStar(C,"火星",h,HUOLING_BRIGHT[h]);moveStar(C,"鈴星",l,HUOLING_BRIGHT[l]);
}
function fixTianma(C,rules){
  if(rules.tianma!=="month"||!C.rawLunar)return;
  var m=C.rawLunar.lunarMonth;if(C.rawLunar.isLeap&&rules.fixLeap!=="whole"&&C.rawLunar.lunarDay>15)m=m%12+1;
  var mz=ZHI[mod(m+1,12)], to=["寅","申","亥","巳"][sanheGroup(mz)];
  moveStar(C,"天馬",idxOfBranch(to),"");
}
function findStar(C,name){for(var i=0;i<12;i++)for(var j=0;j<C.palaces[i].stars.length;j++){var s=C.palaces[i].stars[j];if(s.name===name&&(s.cat==="major"||s.cat==="minor"))return {idx:i,star:s}}return null}
/* 生年四化、各宮飛化、離心自化（本宮宮干化本宮星）、向心自化（對宮宮干化入本宮星） */
function applySihua(C,table){
  C.table=table;
  C.palaces.forEach(function(p){p.fly=[];p.selfOut=[];p.selfIn=[];p.stars.forEach(function(s){delete s.sihua;s.selfOut=[];s.selfIn=[]})});
  (table[C.yearGan]||[]).forEach(function(nm,k){var f=findStar(C,nm);if(f)f.star.sihua=HUA[k]});
  C.palaces.forEach(function(p){
    (table[p.stem]||[]).forEach(function(nm,k){
      var f=findStar(C,nm);if(!f){p.fly.push({hua:HUA[k],star:nm,to:-1});return}
      p.fly.push({hua:HUA[k],star:nm,to:f.idx});
      if(f.idx===p.idx){p.selfOut.push({hua:HUA[k],star:nm});f.star.selfOut.push(HUA[k])}
      else if(f.idx===mod(p.idx+6,12)){var q=C.palaces[f.idx];q.selfIn.push({hua:HUA[k],star:nm,from:p.idx});f.star.selfIn.push(HUA[k])}
    });
  });
}
function decadals(C,rules){
  var dir=C.forward?1:-1, start=C.soulIdx+(rules.daxian==="next"?dir:0), n=C.fiveNum;
  C.palaces.forEach(function(p){p.decadal=null});
  for(var k=0;k<12;k++){var i=mod(start+dir*k,12);C.palaces[i].decadal=[n+10*k,n+10*k+9]}
}
var CHILD_LIMIT=["命宮","財帛","疾厄","夫妻","福德","官祿"];
function smallLimits(C,rules){
  var startB=["戌","辰","未","丑"][sanheGroup(C.yearZhi)], s=idxOfBranch(startB), dir=C.gender==="男"?1:-1;
  C.palaces.forEach(function(p){p.ages=[]});
  for(var age=1;age<=120;age++){
    var i=mod(s+dir*(age-1),12);
    if(rules.xiaoxian==="child"&&age<C.fiveNum&&age<=6){var nm=CHILD_LIMIT[age-1];i=C.palaces.findIndex(function(p){return p.name===nm})}
    C.palaces[i].ages.push(age);
  }
}
function smallLimitIdx(C,age){for(var i=0;i<12;i++)if(C.palaces[i].ages.indexOf(age)>=0)return i;return -1}
function decadalIdx(C,age){for(var i=0;i<12;i++){var d=C.palaces[i].decadal;if(d&&age>=d[0]&&age<=d[1])return i}return -1}

/* ---------- 宮名：以某宮為命重新命名（立太極、雙胞胎、運限） ---------- */
function seqOf(C,i){return PALACES.indexOf(C.palaces[i].name)}
/* 以 idx 為命宮時，第 i 宮的宮名（兄弟在命宮 idx-1） */
function nameFrom(soulIdx,i){return PALACES[mod(soulIdx-i,12)]}
function rotateNames(soulIdx){var out=[];for(var i=0;i<12;i++)out.push(nameFrom(soulIdx,i));return out}
/* 立太極：以 t 宮為命，各宮讀作「父之兄」「父之父」；t 為命宮時就是原宮名 */
function taijiNames(C,t){
  var base=seqOf(C,t);
  return C.palaces.map(function(p,i){
    if(base===0)return p.name;
    var r=mod(seqOf(C,i)-base,12);
    return SHORT[base]+"之"+SHORT[r];
  });
}

/* ---------- 運限 ---------- */
/* h 為 iztro 的 horoscope 物件；level：decadal／age／yearly／monthly／daily／hourly */
function layer(C,h,level){
  var age=h&&h.age?h.age.nominalAge:null, idx=-1, stem, branch, extra={};
  if(level==="decadal"){idx=decadalIdx(C,age);if(idx<0)return {level:level,label:"大限",none:true,note:"尚未起大限（"+C.fiveNum+" 歲起運）",age:age};var p=C.palaces[idx];stem=p.stem;branch=p.branch;extra.range=p.decadal}
  else if(level==="age"){idx=smallLimitIdx(C,age);if(idx<0)return {level:level,label:"小限",none:true,age:age};stem=C.palaces[idx].stem;branch=C.palaces[idx].branch}
  else{var x=h[level];if(!x)return null;branch=x.earthlyBranch;stem=x.heavenlyStem;idx=level==="yearly"?idxOfBranch(branch):x.index}
  var names=rotateNames(idx), sihua=[];
  (C.table[stem]||[]).forEach(function(nm,k){var f=findStar(C,nm);sihua.push({hua:HUA[k],star:nm,idx:f?f.idx:-1})});
  var stars=null, useIztroStars=!(level==="decadal"&&C.rules.daxian==="next");
  if(h[level]&&h[level].stars&&useIztroStars&&level!=="age")stars=h[level].stars.map(function(arr){return (arr||[]).map(function(s){return {name:s.name,cat:"flow"}})});
  return Object.assign({level:level,label:LEVEL_NAME[level],short:LEVEL_SHORT[level],stem:stem,branch:branch,gz:stem+branch,idx:idx,names:names,sihua:sihua,stars:stars,age:age},extra);
}

/* ---------- 格局判斷 ---------- */
function namesAt(C,i){return C.palaces[i].stars.filter(function(s){return s.cat==="major"||s.cat==="minor"||s.cat==="adj"}).map(function(s){return s.name})}
function huaAt(C,i){var o=[];C.palaces[i].stars.forEach(function(s){if(s.sihua)o.push(s.sihua)});return o}
function hasAll(have,list){return list.every(function(x){return have.indexOf(x)>=0})}
function arr(x){return x==null?[]:Array.isArray(x)?x:[x]}
function union(C,list,fn){var o=[];list.forEach(function(i){o=o.concat(fn(C,i))});return o}
function targets(C,palace){
  if(palace==="*")return [0,1,2,3,4,5,6,7,8,9,10,11];
  var list=arr(palace||"命宮").map(palaceName), out=[];
  list.forEach(function(nm){
    if(nm==="身宮"){if(C.bodyIdx>=0)out.push(C.bodyIdx);return}
    var i=C.palaces.findIndex(function(p){return p.name===nm});if(i>=0)out.push(i);
  });
  return out;
}
function flankOk(C,i,pairs){
  if(!Array.isArray(pairs[0]))pairs=[pairs];
  var L=namesAt(C,mod(i-1,12)).concat(huaAt(C,mod(i-1,12)).map(function(h){return "化"+h})), R=namesAt(C,mod(i+1,12)).concat(huaAt(C,mod(i+1,12)).map(function(h){return "化"+h}));
  return pairs.some(function(pr){var a=pr[0],b=pr[1];return (L.indexOf(a)>=0&&R.indexOf(b)>=0)||(L.indexOf(b)>=0&&R.indexOf(a)>=0)});
}
function evalAt(C,i,rule){
  if(!rule)return false;
  var here=namesAt(C,i), sf=sanfang(i), sfNames=union(C,sf,namesAt), opp=mod(i+6,12);
  if(rule.branch&&arr(rule.branch).indexOf(C.palaces[i].branch)<0)return false;
  if(rule.yearGan&&arr(rule.yearGan).indexOf(C.yearGan)<0)return false;
  if(rule.in&&!hasAll(here,arr(rule.in)))return false;
  if(rule.any&&!anyGroups(rule.any).every(function(gp){return gp.some(function(x){return here.indexOf(x)>=0})}))return false;
  if(rule.sfsz){
    var s=rule.sfsz;
    if(Array.isArray(s)){if(!hasAll(sfNames,s))return false}
    else{
      if(s.all&&!hasAll(sfNames,s.all))return false;
      if(s.any&&!s.any.some(function(x){return sfNames.indexOf(x)>=0}))return false;
      if(s.min&&s.of&&s.of.filter(function(x){return sfNames.indexOf(x)>=0}).length<s.min)return false;
    }
  }
  if(rule.opp&&!hasAll(namesAt(C,opp),arr(rule.opp)))return false;
  if(rule.empty===true&&C.palaces[i].stars.some(function(s){return s.cat==="major"}))return false;
  if(rule.empty===false&&!C.palaces[i].stars.some(function(s){return s.cat==="major"}))return false;
  if(rule.flank&&!flankOk(C,i,rule.flank))return false;
  if(rule.brightness){
    var bk=Object.keys(rule.brightness);
    for(var b=0;b<bk.length;b++){var f=findStar(C,bk[b]);if(!f||arr(rule.brightness[bk[b]]).indexOf(f.star.brightness)<0)return false}
  }
  if(rule.sihua){
    var sh=rule.sihua, sfHua=union(C,sf,huaAt);
    if(Array.isArray(sh)){if(!hasAll(sfHua,sh.map(huaName)))return false}
    else{
      /* 格局資料的寫法：{"祿":"sfsz","忌":"self"}，鍵是化星、值是位置（self／in＝本宮，sfsz＝三方四正，opp＝對宮） */
      var hk=Object.keys(sh).filter(function(k){return HUA.indexOf(huaName(k))>=0});
      for(var z=0;z<hk.length;z++){
        var where=sh[hk[z]], pool=where==="self"||where==="in"?huaAt(C,i):where==="sfsz"?sfHua:where==="opp"?huaAt(C,opp):null;
        if(!pool||pool.indexOf(huaName(hk[z]))<0)return false;
      }
      if(sh.in&&!hasAll(huaAt(C,i),arr(sh.in).map(huaName)))return false;
      if(sh.sfsz&&!hasAll(sfHua,arr(sh.sfsz).map(huaName)))return false;
      if(sh.opp&&!hasAll(huaAt(C,opp),arr(sh.opp).map(huaName)))return false;
      if(sh.flank){var hp=arr(sh.flank).map(function(x){return "化"+huaName(x)});if(!flankOk(C,i,hp.length===1?[hp[0],hp[0]]:hp))return false}
      if(sh.star){var ks=Object.keys(sh.star);for(var q=0;q<ks.length;q++){var fs=findStar(C,ks[q]);if(!fs||fs.star.sihua!==huaName(sh.star[ks[q]]))return false}}
    }
  }
  if(rule.not){
    if(Array.isArray(rule.not)){if(rule.not.some(function(x){return sfNames.indexOf(x)>=0}))return false}
    else if(evalAt(C,i,rule.not))return false;
  }
  if(rule.or&&!rule.or.some(function(r){return evalAt(C,i,r)}))return false;
  return true;
}
/* any 可寫 ["甲","乙"]（一組）或 [["甲","乙"],["丙"]]（每組至少一顆） */
function anyGroups(a){a=arr(a);return a.some(Array.isArray)?a.map(arr):[a]}
/* 檢查 rule 是否都是引擎看得懂的寫法；回傳問題清單（空陣列＝可用） */
var MAJOR=["紫微","天機","太陽","武曲","天同","廉貞","天府","太陰","貪狼","巨門","天相","天梁","七殺","破軍"];
var MINOR=["左輔","右弼","文昌","文曲","天魁","天鉞","祿存","天馬","擎羊","陀羅","火星","鈴星","地空","地劫"];
var KNOWN_STARS=MAJOR.concat(MINOR,["紅鸞","天喜","天姚","天刑","天空","旬空","截路","空亡","華蓋","咸池","天哭","天虛","龍池","鳳閣","三台","八座","恩光","天貴","台輔","封誥","天巫","天月","陰煞","解神","天官","天福","天才","天壽","孤辰","寡宿","蜚廉","破碎","天廚","天德","月德","年解","天傷","天使"]);
var RULE_KEYS=["palace","branch","in","any","sfsz","opp","empty","flank","brightness","sihua","not","yearGan","or"];
var BRIGHT=["廟","旺","得","利","平","不","陷"];
function validateRule(rule,path){
  var out=[];path=path||"rule";
  if(rule==null)return out;
  if(typeof rule!=="object"||Array.isArray(rule))return [path+" 不是物件"];
  function stars(list,p){arr(list).forEach(function(x){if(Array.isArray(x))stars(x,p);else if(KNOWN_STARS.indexOf(x)<0)out.push(p+" 不認得的星名："+x)})}
  Object.keys(rule).forEach(function(k){if(RULE_KEYS.indexOf(k)<0)out.push(path+" 不認得的欄位："+k)});
  if(rule.palace!=null&&rule.palace!=="*")arr(rule.palace).forEach(function(p){var n=palaceName(p);if(PALACES.indexOf(n)<0&&n!=="身宮")out.push(path+".palace 不認得的宮名："+p)});
  if(rule.branch)arr(rule.branch).forEach(function(b){if(ZHI.indexOf(b)<0)out.push(path+".branch 不是地支："+b)});
  ["in","any","opp"].forEach(function(k){if(rule[k])stars(rule[k],path+"."+k)});
  if(rule.sfsz){if(Array.isArray(rule.sfsz))stars(rule.sfsz,path+".sfsz");else ["all","any","of"].forEach(function(k){if(rule.sfsz[k])stars(rule.sfsz[k],path+".sfsz."+k)})}
  if(rule.empty!=null&&typeof rule.empty!=="boolean")out.push(path+".empty 要是 true 或 false");
  if(rule.flank){var fp=Array.isArray(rule.flank[0])?rule.flank:[rule.flank];fp.forEach(function(pr){if(!Array.isArray(pr)||pr.length!==2)out.push(path+".flank 每組要兩顆星");else stars(pr,path+".flank")})}
  if(rule.brightness)Object.keys(rule.brightness).forEach(function(s){stars([s],path+".brightness");arr(rule.brightness[s]).forEach(function(b){if(BRIGHT.indexOf(b)<0)out.push(path+".brightness 不認得的亮度："+b)})});
  if(rule.sihua){
    var sh=rule.sihua;
    if(Array.isArray(sh))sh.forEach(function(h){if(HUA.indexOf(huaName(h))<0)out.push(path+".sihua 不認得的化星："+h)});
    else Object.keys(sh).forEach(function(k){
      if(HUA.indexOf(huaName(k))>=0){if(["self","in","sfsz","opp"].indexOf(sh[k])<0)out.push(path+".sihua."+k+" 位置要是 self／sfsz／opp：" +sh[k])}
      else if(k==="star")Object.keys(sh.star).forEach(function(s){stars([s],path+".sihua.star");if(HUA.indexOf(huaName(sh.star[s]))<0)out.push(path+".sihua.star 不認得的化星："+sh.star[s])});
      else if(["in","sfsz","opp","flank"].indexOf(k)>=0)arr(sh[k]).forEach(function(h){if(HUA.indexOf(huaName(h))<0)out.push(path+".sihua."+k+" 不認得的化星："+h)});
      else out.push(path+".sihua 不認得的欄位："+k);
    });
  }
  if(rule.not){if(Array.isArray(rule.not))stars(rule.not,path+".not");else out=out.concat(validateRule(rule.not,path+".not"))}
  if(rule.yearGan)arr(rule.yearGan).forEach(function(x){if(GAN.indexOf(x)<0)out.push(path+".yearGan 不是天干："+x)});
  if(rule.or){if(!Array.isArray(rule.or))out.push(path+".or 要是陣列");else rule.or.forEach(function(r,i){out=out.concat(validateRule(r,path+".or["+i+"]"))})}
  return out;
}
/* 雙胞胎盤：星曜位置不變，改以兄弟宮（sib）或遷移宮（qianyi）為命宮，重排宮名並依新命宮起大限（五行局沿用本命） */
function twin(C,mode){
  var s=mode==="sib"?mod(C.soulIdx-1,12):mode==="qianyi"?mod(C.soulIdx+6,12):-1;
  if(s<0)return C;
  var names=rotateNames(s), D=Object.assign({},C);
  D.palaces=C.palaces.map(function(p,i){return Object.assign({},p,{name:names[i],origName:p.name})});
  D.soulIdx=s;D.twin=mode;decadals(D,C.rules||defaults());
  return D;
}
function evalRule(C,rule){
  if(!rule)return {ok:false,palaces:[]};
  var hit=targets(C,rule.palace).filter(function(i){return evalAt(C,i,rule)});
  return {ok:hit.length>0,palaces:hit};
}
function matchGeju(C,list){
  return (list||[]).filter(function(x){return x&&x.rule}).map(function(x){var r=evalRule(C,x.rule);return r.ok?Object.assign({},x,{hit:r.palaces}):null}).filter(Boolean);
}

/* 內建常見格局（條件為通行的簡化寫法，未納入全部破格條件）；格局資料庫到位後以資料為準 */
var SHA=["擎羊","陀羅","火星","鈴星","地空","地劫"];
var BUILTIN_GEJU=[
  {id:"zifu-tonggong",name:"紫府同宮格",kind:"吉",cond:"紫微、天府同在寅或申宮坐命。",rule:{in:["紫微","天府"],branch:["寅","申"]},plain:"帝星與庫星同坐，穩重有格局，既能決策也能守成。"},
  {id:"junchen",name:"君臣慶會格",kind:"吉",cond:"紫微坐命，三方四正會左輔、右弼。",rule:{in:["紫微"],sfsz:["左輔","右弼"]},plain:"領導者身邊有得力助手，做事容易得到支持。"},
  {id:"fuxiang",name:"府相朝垣格",kind:"吉",cond:"命宮三方四正會天府、天相。",rule:{sfsz:["天府","天相"]},plain:"資源與協調力同時到位，適合在組織中穩步上升。"},
  {id:"jiyue",name:"機月同梁格",kind:"中",cond:"命宮三方四正會齊天機、太陰、天同、天梁。",rule:{sfsz:["天機","太陰","天同","天梁"]},plain:"擅長規劃與服務，適合穩定的專業或幕僚工作。"},
  {id:"shapolang",name:"殺破狼格",kind:"中",cond:"七殺、破軍、貪狼其中之一坐命（三顆星必在三方四正相會）。",rule:{any:["七殺","破軍","貪狼"]},plain:"人生變動大、開創力強，敢衝敢改變。"},
  {id:"rizhao",name:"日照雷門格",kind:"吉",cond:"太陽在卯宮坐命。",rule:{in:["太陽"],branch:["卯"]},plain:"旭日東升，熱情有活力，名聲容易打開。"},
  {id:"yuelang",name:"月朗天門格",kind:"吉",cond:"太陰在亥宮坐命。",rule:{in:["太陰"],branch:["亥"]},plain:"月亮最明亮的位置，細膩有福氣，善於累積。"},
  {id:"jincan",name:"金燦光輝格",kind:"吉",cond:"太陽在午宮坐命。",rule:{in:["太陽"],branch:["午"]},plain:"太陽在正中天，光芒最盛，有領袖氣質。"},
  {id:"shuicheng",name:"水澄桂萼格",kind:"吉",cond:"太陰在子宮坐命。",rule:{in:["太陰"],branch:["子"]},plain:"月入水鄉，清秀聰慧，感受力強。"},
  {id:"mingzhu",name:"明珠出海格",kind:"吉",cond:"命宮在未宮無主星，三方會太陽（卯）、太陰（亥）。",rule:{branch:["未"],empty:true,sfsz:["太陽","太陰"]},plain:"命宮雖空，卻得日月從三方照亮，越活越有光彩。"},
  {id:"shizhong",name:"石中隱玉格",kind:"吉",cond:"巨門在子或午宮坐命。",rule:{in:["巨門"],branch:["子","午"]},plain:"才華內藏，需要時間打磨，大器晚成。"},
  {id:"yingxing",name:"英星入廟格",kind:"吉",cond:"破軍在子或午宮坐命。",rule:{in:["破軍"],branch:["子","午"]},plain:"開創力在最佳位置，敢於破舊立新。"},
  {id:"qisha-chaodou",name:"七殺朝斗格",kind:"吉",cond:"七殺在寅或申宮坐命，對宮紫微、天府。",rule:{in:["七殺"],branch:["寅","申"],opp:["紫微","天府"]},plain:"將星對著帝星，有魄力也有人支持，適合帶兵打仗型的工作。"},
  {id:"xiongsu",name:"雄宿朝垣格",kind:"吉",cond:"廉貞在寅或申宮坐命。",rule:{in:["廉貞"],branch:["寅","申"]},plain:"廉貞在得力之地，聰明有手腕，能掌權。"},
  {id:"jixiang",name:"極向離明格",kind:"吉",cond:"紫微在午宮坐命。",rule:{in:["紫微"],branch:["午"]},plain:"帝星居正南最尊之位，自尊心強，有領導格局。"},
  {id:"shouxing",name:"壽星入廟格",kind:"吉",cond:"天梁在午宮坐命。",rule:{in:["天梁"],branch:["午"]},plain:"蔭星得位，有長者風範，遇事常能化險為夷。"},
  {id:"juri",name:"巨日同宮格",kind:"吉",cond:"巨門、太陽同在寅宮坐命。",rule:{in:["巨門","太陽"],branch:["寅"]},plain:"口才與熱情兼具，適合需要表達與說服的舞台。"},
  {id:"shanyin",name:"善蔭朝綱格",kind:"吉",cond:"天機、天梁同在辰或戌宮坐命。",rule:{in:["天機","天梁"],branch:["辰","戌"]},plain:"智慧與照顧人的心兼具，適合顧問、教學、企劃。"},
  {id:"tanwu",name:"貪武同行格",kind:"吉",cond:"貪狼、武曲同在丑或未宮坐命。",rule:{in:["貪狼","武曲"],branch:["丑","未"]},plain:"先苦後甘，耐得住就能致富，常說「三十才發」。"},
  {id:"huotan",name:"火貪格",kind:"吉",cond:"貪狼與火星同宮坐命。",rule:{in:["貪狼","火星"]},plain:"機會來得快又猛，容易有突然的好運，也要防來去匆匆。"},
  {id:"lingtan",name:"鈴貪格",kind:"吉",cond:"貪狼與鈴星同宮坐命。",rule:{in:["貪狼","鈴星"]},plain:"與火貪相近，爆發力強，宜把握時機。"},
  {id:"wengui",name:"文桂文華格",kind:"吉",cond:"文昌、文曲同在丑或未宮坐命。",rule:{in:["文昌","文曲"],branch:["丑","未"]},plain:"文采與才藝出眾，適合文字、設計、學術。"},
  {id:"wenliang",name:"文梁振紀格",kind:"吉",cond:"天梁、文昌同宮坐命。",rule:{in:["天梁","文昌"]},plain:"有原則又有文才，適合管理規範、教育、公職。"},
  {id:"yangliang",name:"陽梁昌祿格",kind:"吉",cond:"命宮三方四正會太陽、天梁、文昌，並見祿存或化祿。",rule:{sfsz:["太陽","天梁","文昌"],or:[{sfsz:["祿存"]},{sihua:{sfsz:["祿"]}}]},plain:"傳統上利考試與功名，讀書、考證容易有成果。"},
  {id:"zuoyou-jia",name:"左右夾命格",kind:"吉",cond:"命宮兩鄰宮分別有左輔、右弼。",rule:{flank:["左輔","右弼"]},plain:"左右都有人幫，人緣與助力好。"},
  {id:"changqu-jia",name:"昌曲夾命格",kind:"吉",cond:"命宮兩鄰宮分別有文昌、文曲。",rule:{flank:["文昌","文曲"]},plain:"身邊多才子，學習與表達環境好。"},
  {id:"kuiyue-jia",name:"魁鉞夾命格",kind:"吉",cond:"命宮兩鄰宮分別有天魁、天鉞。",rule:{flank:["天魁","天鉞"]},plain:"貴人在旁，關鍵時刻常有人提拔。"},
  {id:"riyue-jia",name:"日月夾命格",kind:"吉",cond:"命宮兩鄰宮分別有太陽、太陰。",rule:{flank:["太陽","太陰"]},plain:"日月相夾，得父母長輩或異性助力。"},
  {id:"zuogui",name:"坐貴向貴格",kind:"吉",cond:"天魁、天鉞一在命宮、一在遷移宮。",rule:{or:[{in:["天魁"],opp:["天鉞"]},{in:["天鉞"],opp:["天魁"]}]},plain:"內外都有貴人，出外發展也受照顧。"},
  {id:"luma",name:"祿馬交馳格",kind:"吉",cond:"天馬與祿存或化祿同在命宮。",rule:{in:["天馬"],or:[{in:["祿存"]},{sihua:{in:["祿"]}}]},plain:"越動越有財，適合外勤、貿易、跨地區發展。"},
  {id:"sanqi",name:"三奇加會格",kind:"吉",cond:"生年化祿、化權、化科都在命宮三方四正。",rule:{sihua:["祿","權","科"]},plain:"資源、權力、名聲三方面都有加分。"},
  {id:"shuanglu",name:"雙祿朝垣格",kind:"吉",cond:"祿存與化祿都在命宮三方四正。",rule:{sfsz:["祿存"],sihua:{sfsz:["祿"]}},plain:"財源不只一條，理財與收入機會多。"},
  {id:"quanlu",name:"權祿巡逢格",kind:"吉",cond:"命宮同時有化祿與化權。",rule:{sihua:{in:["祿","權"]}},plain:"有資源又有主導權，做事能掌握局面。"},
  {id:"matou",name:"馬頭帶劍格",kind:"中",cond:"擎羊在午宮坐命。",rule:{in:["擎羊"],branch:["午"]},plain:"剛強果決，適合武職或高壓競爭的環境，宜修身養性。"},
  {id:"wuzheng",name:"命無正曜格",kind:"中",cond:"命宮沒有十四主星（借對宮主星看）。",rule:{empty:true},plain:"可塑性高，容易受環境影響，看對宮與三方來判斷。"},
  {id:"yangtuo-jiaji",name:"羊陀夾忌格",kind:"凶",cond:"命宮有生年化忌，兩鄰宮分別有擎羊、陀羅。",rule:{flank:["擎羊","陀羅"],sihua:{in:["忌"]}},plain:"壓力從兩邊來，做事容易卡關，宜放慢腳步、少衝動。"},
  {id:"huoling-jia",name:"火鈴夾命格",kind:"凶",cond:"命宮兩鄰宮分別有火星、鈴星。",rule:{flank:["火星","鈴星"]},plain:"環境常有突發狀況，要練習穩定情緒。"},
  {id:"kongjie-jia",name:"空劫夾命格",kind:"凶",cond:"命宮兩鄰宮分別有地空、地劫。",rule:{flank:["地空","地劫"]},plain:"想法多但落地難，理財要保守。"},
  {id:"xingqiu",name:"刑囚夾印格",kind:"凶",cond:"廉貞、天相、擎羊同宮坐命。",rule:{in:["廉貞","天相","擎羊"]},plain:"容易捲入是非或規範糾紛，做事守法守分最重要。"}
];
BUILTIN_GEJU.forEach(function(x){x.text=null;x.source="本站內建（簡化條件）";x.views=null});

FT.ziwei={PALACES:PALACES,SHORT:SHORT,HUA:HUA,CATS:CATS,RULES:RULES,LEVEL_NAME:LEVEL_NAME,LEVEL_SHORT:LEVEL_SHORT,SIHUA_BASE:SIHUA_BASE,SIHUA_VAR:SIHUA_VAR,
  STAR_WX:STAR_WX,STAR_WX_NOTE:STAR_WX_NOTE,BRIGHT_TEXT:BRIGHT_TEXT,BUILTIN_GEJU:BUILTIN_GEJU,SHA:SHA,RKEY:RKEY,
  defaults:defaults,getRules:getRules,saveRules:saveRules,iztroConfig:iztroConfig,sihuaTable:sihuaTable,hourIndex:hourIndex,makeAstrolabe:makeAstrolabe,
  build:build,applySihua:applySihua,sanfang:sanfang,branchOf:branchOf,idxOfBranch:idxOfBranch,palaceName:palaceName,rotateNames:rotateNames,nameFrom:nameFrom,taijiNames:taijiNames,
  layer:layer,decadalIdx:decadalIdx,smallLimitIdx:smallLimitIdx,findStar:findStar,evalRule:evalRule,matchGeju:matchGeju,
  validateRule:validateRule,twin:twin,MAJOR:MAJOR,MINOR:MINOR,KNOWN_STARS:KNOWN_STARS};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
