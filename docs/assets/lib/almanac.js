/* 農民曆（黃曆）與擇日。資料由 lunar-javascript 推算，字串經 lunarTW 轉為台灣繁體
 * 瀏覽器：先載入 vendor/lunar.js、vendor/lunar-tw.js；Node：FT.almanac.use(require("lunar-javascript"), require(".../lunar-tw.js")) */
(function(g){
var FT=g.FT=g.FT||{};
var C=FT.core;
var L=null, tw=null;
function lib(){if(!L&&g.Solar&&g.Lunar)L={Solar:g.Solar,Lunar:g.Lunar,LunarUtil:g.LunarUtil};if(!L)throw new Error("曆法元件尚未載入");if(!tw)tw=g.lunarTW||function(s){return s};return L}
var ZX_GOOD={"建":1,"除":1,"滿":1,"平":0,"定":1,"執":1,"破":-2,"危":0,"成":2,"收":1,"開":2,"閉":-1};
/* 擇日常用事項：顯示名稱 → 黃曆用語（繁體） */
var EVENTS={
  "結婚":["嫁娶"],"訂婚提親":["訂盟","納采"],"搬家入厝":["移徙","入宅"],"開業開市":["開市"],"簽約交易":["立券","交易"],"買房置產":["置產"],
  "動土":["動土"],"裝修":["修造"],"安床":["安床"],"出行旅遊":["出行"],"求醫治療":["求醫","治病"],"祭祀拜拜":["祭祀"],"祈福":["祈福"],
  "理髮":["理髮"],"入學":["入學"],"納財收帳":["納財"],"安葬":["安葬"],"上樑":["上樑"],"安門":["安門"],"掛匾":["掛匾"],"開光":["開光"],"求嗣":["求嗣"],"裁衣":["裁衣"],"栽種":["栽種"]
};
function dayInfo(date){
  var Lb=lib(), sol=Lb.Solar.fromYmd(date.getFullYear(),date.getMonth()+1,date.getDate()), l=sol.getLunar();
  var times=l.getTimes().slice(0,12).map(function(t,i){
    return {zhi:C.ZHI[i],gz:tw(t.getGanZhi()),luck:tw(t.getTianShenLuck()),tianShen:tw(t.getTianShen()),
      yi:tw(t.getYi()),ji:tw(t.getJi()),chong:tw(t.getChongDesc()),range:(i===0?"23":C.pad2(i*2-1))+":00–"+C.pad2(i*2+1)+":00"};
  });
  var jq=l.getJieQi(), prev=l.getPrevJieQi(), next=l.getNextJieQi();
  var fest=[].concat(l.getFestivals(),sol.getFestivals()).map(tw);
  var other=[].concat(l.getOtherFestivals()).map(tw);
  var ydZhi=l.getDayZhiIndex();
  return {
    date:C.ymd(date),week:"日一二三四五六".charAt(date.getDay()),
    lunar:{year:tw(l.getYearInGanZhiByLiChun())+"年",animal:tw(l.getYearShengXiaoByLiChun()),month:tw(l.getMonthInChinese())+"月",day:tw(l.getDayInChinese()),
      monthGz:tw(l.getMonthInGanZhiExact()),dayGz:tw(l.getDayInGanZhi()),lm:Math.abs(l.getMonth()),ld:l.getDay()},
    jieqi:jq?tw(jq):null,prevJieqi:tw(prev.getName()),prevJieqiDate:prev.getSolar().toYmd(),nextJieqi:tw(next.getName()),nextJieqiDate:next.getSolar().toYmd(),
    festivals:fest,other:other,
    yi:tw(l.getDayYi()),ji:tw(l.getDayJi()),
    chong:tw(l.getDayChongDesc()),chongAnimal:tw(l.getDayChongShengXiao()),sha:tw(l.getDaySha()),dayZhi:ydZhi,
    pengzu:[tw(l.getPengZuGan()),tw(l.getPengZuZhi())],
    jishen:tw(l.getDayJiShen()),xiongsha:tw(l.getDayXiongSha()),
    tianShen:tw(l.getDayTianShen()),tianShenType:tw(l.getDayTianShenType()),tianShenLuck:tw(l.getDayTianShenLuck()),
    zhixing:tw(l.getZhiXing()),xiu:tw(l.getXiu())+tw(l.getZheng())+tw(l.getAnimal()),xiuLuck:tw(l.getXiuLuck()),
    taishen:tw(l.getDayPositionTai()),nayin:tw(l.getDayNaYin()),ninestar:tw(l.getDayNineStar().toString()),
    pos:{cai:tw(l.getDayPositionCaiDesc()),xi:tw(l.getDayPositionXiDesc()),fu:tw(l.getDayPositionFuDesc()),yanggui:tw(l.getDayPositionYangGuiDesc()),yingui:tw(l.getDayPositionYinGuiDesc())},
    wuhou:tw(l.getWuHou()),yuexiang:tw(l.getYueXiang()),
    xunkong:tw(l.getDayXunKong()),times:times,
    raw:{dayGan:l.getDayGanIndex(),dayZhi:l.getDayZhiIndex(),monthZhi:l.getMonthZhiIndexExact(),yearZhi:l.getYearZhiIndexByLiChun()},
    /* 第二期新增（萬年曆）：交節時刻、七十二候、月胎神、宿歌、九星細項、台灣節日 */
    jieqiAt:jq?jieqiTime(l,jq):null,prevJieqiAt:prev.getSolar().toYmdHms(),nextJieqiAt:next.getSolar().toYmdHms(),
    hou:tw(l.getHou()),taishenMonth:tw(l.getMonthPositionTai()),
    xiuName:tw(l.getXiu()),xiuSong:tw(l.getXiuSong()),xiuGong:tw(l.getGong()),xiuShou:tw(l.getShou()),
    nineStarInfo:nineStarInfo(l.getDayNineStar()),
    festivalsTW:twFestivals(sol,l),
    lunarText:"農曆"+tw(l.getMonthInChinese())+"月"+tw(l.getDayInChinese())
  };
}
/* 交節時刻：節氣表裡同名的那一筆（含時分秒，北京時間＝台灣時間 UTC+8） */
function jieqiTime(l,name){var t=l.getJieQiTable(), ymd=l.getSolar().toYmd(), hit=null;
  Object.keys(t).forEach(function(k){var s=t[k];if(s.toYmd()===ymd&&(tw(k)===name||!hit))hit=s});
  return hit?hit.toYmdHms():null}
function nineStarInfo(ns){
  function safe(f){try{return tw(f())}catch(e){return ""}}
  return {text:safe(function(){return ns.toString()}),number:safe(function(){return String(ns.getNumber())}),color:safe(function(){return ns.getColor()}),wx:safe(function(){return ns.getWuXing()}),
    pos:safe(function(){return ns.getPositionDesc()}),xuankong:safe(function(){return ns.getNameInXuanKong()+"（"+ns.getLuckInXuanKong()+"）"}),
    beidou:safe(function(){return ns.getNameInBeiDou()}),qimen:safe(function(){var bm=ns.getBaMenInQiMen();return ns.getNameInQiMen()+(bm?"・"+bm:"")+"（"+ns.getLuckInQiMen()+"）"}),
    taiyi:safe(function(){return ns.getNameInTaiYi()+"（"+ns.getTypeInTaiYi()+"）"})};
}
/* 台灣常用節日（國曆、農曆；閏月不算） */
var SOLAR_FEST={"1-1":"元旦","2-14":"情人節","2-28":"和平紀念日","3-8":"婦女節","3-12":"植樹節","3-29":"青年節","4-4":"兒童節","5-1":"勞動節","8-8":"父親節","9-3":"軍人節","9-28":"教師節","10-10":"國慶日","10-25":"光復節","12-25":"行憲紀念日・聖誕節"};
var LUNAR_FEST={"1-1":"春節","1-9":"天公生","1-15":"元宵節","2-2":"土地公生・頭牙","3-23":"媽祖生","5-5":"端午節","7-7":"七夕","7-15":"中元節","8-15":"中秋節","9-9":"重陽節","10-15":"下元節","12-8":"臘八","12-16":"尾牙","12-24":"送神"};
function twFestivals(sol,l){
  var out=[], m=sol.getMonth(), d=sol.getDay(), lm=l.getMonth(), ld=l.getDay();
  if(lm>0&&LUNAR_FEST[lm+"-"+ld])out.push(LUNAR_FEST[lm+"-"+ld]);
  if(lm===12&&l.next(1).getDay()===1)out.push("除夕");
  if(SOLAR_FEST[m+"-"+d])out.push(SOLAR_FEST[m+"-"+d]);
  if(m===5&&sol.getWeek()===0&&d>7&&d<=14)out.push("母親節");
  return out;
}
/* 某西曆年的二十四節氣與交節時刻（依時間排序） */
var JQ_KEY={DONG_ZHI:"冬至",XIAO_HAN:"小寒",DA_HAN:"大寒",LI_CHUN:"立春",YU_SHUI:"雨水",JING_ZHE:"驚蟄",DA_XUE:"大雪"};
function jieqiYear(y){
  var Lb=lib(), t=Lb.Solar.fromYmd(y,6,1).getLunar().getJieQiTable(), seen={}, out=[];
  Object.keys(t).forEach(function(k){var s=t[k];if(s.getYear()!==y)return;var at=s.toYmdHms();if(seen[at])return;seen[at]=1;
    out.push({name:JQ_KEY[k]||tw(k),at:at,date:s.toYmd(),time:at.slice(11,16)})});
  return out.sort(function(a,b){return a.at<b.at?-1:1});
}
/* 月曆：y 年 m 月（1–12），從星期日開始共 42 格 */
function monthView(y,m){
  var Lb=lib(), first=new Date(y,m-1,1), start=C.addDays(first,-first.getDay()), cells=[];
  for(var i=0;i<42;i++){
    var dt=C.addDays(start,i), sol=Lb.Solar.fromYmd(dt.getFullYear(),dt.getMonth()+1,dt.getDate()), l=sol.getLunar(), jq=l.getJieQi();
    cells.push({date:C.ymd(dt),day:dt.getDate(),inMonth:dt.getMonth()===m-1,week:dt.getDay(),
      lunarDay:tw(l.getDayInChinese()),lunarMonth:tw(l.getMonthInChinese())+"月",lm:l.getMonth(),ld:l.getDay(),
      jieqi:jq?tw(jq):null,festivals:twFestivals(sol,l),huangdao:tw(l.getDayTianShenType())==="黃道"});
  }
  return {year:y,month:m,cells:cells};
}
/* ---------- 提醒 ----------
 * 設定 set：{lunar1,lunar15,lunar2,lunar16:布林, custom:[{id,cal:"lunar"|"solar",repeat:"year"|"month",month,day,title}]}
 * 農曆 30 日遇小月（29 天）改在 29 日；國曆 29–31 日遇月份沒有這天改在月底；農曆每年的提醒不算閏月。 */
var PRESETS=[{key:"lunar1",day:1,title:"農曆初一",note:"初一拜拜、吃素祈福"},{key:"lunar15",day:15,title:"農曆十五",note:"十五拜拜、月圓"},
  {key:"lunar2",day:2,title:"農曆初二（做牙）",note:"商家初二拜土地公、犒賞員工"},{key:"lunar16",day:16,title:"農曆十六（做牙）",note:"商家十六拜土地公、犒賞員工"}];
function reminderRules(set){
  set=set||{};var rules=[];
  PRESETS.forEach(function(p){if(set[p.key])rules.push({id:p.key,cal:"lunar",repeat:"month",day:p.day,title:p.title,note:p.note})});
  (set.custom||[]).forEach(function(c){if(c&&c.day)rules.push({id:"c"+(c.id||rules.length),cal:c.cal==="solar"?"solar":"lunar",repeat:c.repeat==="month"?"month":"year",month:+c.month||1,day:+c.day,title:c.title||"自訂提醒",note:c.note||""})});
  return rules;
}
function ruleHit(r,dt,l){
  if(r.cal==="lunar"){
    var lm=l.getMonth(), ld=l.getDay(), last=l.next(1).getDay()===1;
    if(r.repeat==="year"&&lm!==r.month)return false; /* lm<0 為閏月，每年提醒不算 */
    return ld===r.day||(r.day===30&&ld===29&&last);
  }
  var d=dt.getDate(), dim=new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate();
  if(r.repeat==="year"&&dt.getMonth()+1!==r.month)return false;
  return d===r.day||(r.day>dim&&d===dim);
}
function compact(ymd){return ymd.replace(/-/g,"")}
/* 從 start 起算的提醒事件；opt.months（預設 24）或 opt.days */
function reminderEvents(set,start,opt){
  opt=opt||{};var Lb=lib(), rules=reminderRules(set), out=[];if(!rules.length)return out;
  var s=new Date(start.getFullYear(),start.getMonth(),start.getDate()), end=opt.days?C.addDays(s,opt.days):new Date(s.getFullYear(),s.getMonth()+(opt.months||24),s.getDate());
  for(var dt=s;dt<end;dt=C.addDays(dt,1)){
    var l=Lb.Solar.fromYmd(dt.getFullYear(),dt.getMonth()+1,dt.getDate()).getLunar(), ds=C.ymd(dt);
    rules.forEach(function(r){if(!ruleHit(r,dt,l))return;
      var lt="農曆"+tw(l.getMonthInChinese())+"月"+tw(l.getDayInChinese());
      out.push({date:ds,title:r.title,note:r.note,lunar:lt,ruleId:r.id,uid:r.id+"-"+compact(ds)+"@wanxiang"})});
  }
  return out;
}
/* iCalendar（RFC 5545）：全天事件、CRLF 換行、每行 75 位元組內折行 */
function icsEscape(s){return String(s==null?"":s).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n")}
function icsFold(line){
  var out=[], cur="", bytes=0;
  for(var i=0;i<line.length;i++){
    var ch=line.charAt(i), code=line.charCodeAt(i);
    if(code>=0xD800&&code<=0xDBFF&&i+1<line.length){ch+=line.charAt(++i)}
    var b=code<0x80?1:code<0x800?2:(code>=0xD800&&code<=0xDBFF?4:3);
    var limit=out.length?74:75; /* 續行開頭有一個空白 */
    if(bytes+b>limit){out.push(cur);cur="";bytes=0}
    cur+=ch;bytes+=b;
  }
  out.push(cur);
  return out.join("\r\n ");
}
function icsStamp(d){return d.getUTCFullYear()+C.pad2(d.getUTCMonth()+1)+C.pad2(d.getUTCDate())+"T"+C.pad2(d.getUTCHours())+C.pad2(d.getUTCMinutes())+C.pad2(d.getUTCSeconds())+"Z"}
function toICS(events,opt){
  opt=opt||{};var stamp=icsStamp(opt.stamp||new Date()), alarm=opt.alarm==null?"PT8H":opt.alarm;
  var L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Wanxiang//Almanac Reminders//ZH-TW","CALSCALE:GREGORIAN","METHOD:PUBLISH","X-WR-CALNAME:"+icsEscape(opt.name||"萬象羅盤提醒"),"X-WR-TIMEZONE:Asia/Taipei"];
  events.forEach(function(e){
    var p=e.date.split("-").map(Number), nx=new Date(p[0],p[1]-1,p[2]+1);
    L.push("BEGIN:VEVENT","UID:"+e.uid,"DTSTAMP:"+stamp,"DTSTART;VALUE=DATE:"+compact(e.date),"DTEND;VALUE=DATE:"+compact(C.ymd(nx)),
      "SUMMARY:"+icsEscape(e.title),"DESCRIPTION:"+icsEscape([e.lunar,e.note].filter(Boolean).join("\n")),"TRANSP:TRANSPARENT");
    if(alarm)L.push("BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+icsEscape(e.title),"TRIGGER:"+alarm,"END:VALARM");
    L.push("END:VEVENT");
  });
  L.push("END:VCALENDAR");
  return L.map(icsFold).join("\r\n")+"\r\n";
}
/* 擇日：events 為 EVENTS 的鍵；avoidZhi 為要避開相沖的生肖地支序號（本人、伴侶） */
function choose(eventName,start,days,opt){
  opt=opt||{};var want=EVENTS[eventName]||[eventName], out=[], Lb=lib();
  for(var i=0;i<days;i++){
    var dt=C.addDays(start,i), l=Lb.Solar.fromYmd(dt.getFullYear(),dt.getMonth()+1,dt.getDate()).getLunar();
    /* 先只看宜忌與沖，符合才算完整資料（整年掃描時快很多） */
    var yi=tw(l.getDayYi()), hit=yi.filter(function(x){return want.indexOf(x)>=0});
    if(!hit.length)continue;
    if(tw(l.getDayJi()).some(function(x){return want.indexOf(x)>=0}))continue;
    var dz=l.getDayZhiIndex(), clash=(opt.avoidZhi||[]).filter(function(z){return Math.abs(z-dz)===6});
    if(clash.length&&!opt.keepClash)continue;
    var info=dayInfo(dt);
    var score=50+(info.tianShenType==="黃道"?15:-10)+ (ZX_GOOD[info.zhixing]||0)*6 + Math.min(info.jishen.length,8)*2 - Math.min(info.xiongsha.length,8)*2 + (info.xiuLuck==="吉"?5:-3);
    var reasons=[];
    reasons.push(info.tianShen+"（"+info.tianShenType+"）");
    reasons.push("建除："+info.zhixing+"日");
    reasons.push("二十八宿："+info.xiu+"（"+info.xiuLuck+"）");
    if(clash.length)reasons.push("與 "+clash.map(function(z){return C.ANIMAL[z]}).join("、")+" 相沖");
    var goodHours=info.times.filter(function(t){return t.luck==="吉"}).map(function(t){return t.zhi+"時"});
    out.push({date:info.date,week:info.week,lunar:info.lunar.month+info.lunar.day,dayGz:info.lunar.dayGz,score:Math.max(0,Math.min(100,Math.round(score))),
      hit:hit,chong:info.chong,sha:info.sha,reasons:reasons,goodHours:goodHours,festivals:info.festivals});
  }
  return out.sort(function(a,b){return b.score-a.score||a.date.localeCompare(b.date)});
}
/* 生肖今日：流日地支與本命生肖的關係 */
var REL_TEXT={"六合":["吉","今天與流日六合，人緣好、合作順，適合談事情、約會。"],"三合":["吉","今天與流日三合，有助力、容易得到支持，適合推進計畫。"],
  "比和":["平","今天是本命日，自主性強，適合處理自己的事；注意固執。"],"自刑":["小凶","今天自刑，容易鑽牛角尖或自我消耗，放鬆一點。"],
  "六沖":["凶","今天沖本命生肖，情緒與計畫容易變動，重要決定與簽約可以改天。"],"六害":["小凶","今天與流日相害，留意小人與誤會，說話保守些。"],
  "相刑":["小凶","今天與流日相刑，容易有摩擦或規則上的麻煩，按流程走最安全。"]};
function animalToday(myZhi,date){
  var info=dayInfo(date), rel=C.zhiRelation(myZhi,info.dayZhi);
  var key=["六沖","六合","三合","相刑","六害","自刑","比和"].filter(function(k){return rel.indexOf(k)>=0})[0];
  var r=key?REL_TEXT[key]:["平","今天與流日沒有特別的沖合，照常安排即可。"];
  return {animal:C.ANIMAL[myZhi],dayGz:info.lunar.dayGz,relation:rel,level:r[0],text:r[1],info:info};
}
FT.almanac={use:function(lib,twFn){L=lib;tw=twFn||null},EVENTS:EVENTS,dayInfo:dayInfo,choose:choose,animalToday:animalToday,
  jieqiYear:jieqiYear,monthView:monthView,PRESETS:PRESETS,reminderRules:reminderRules,reminderEvents:reminderEvents,toICS:toICS,icsFold:icsFold,icsEscape:icsEscape,
  SOLAR_FEST:SOLAR_FEST,LUNAR_FEST:LUNAR_FEST};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
