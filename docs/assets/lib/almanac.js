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
    lunar:{year:tw(l.getYearInGanZhiByLiChun())+"年",animal:tw(l.getYearShengXiaoByLiChun()),month:(l.getMonth()<0?"閏":"")+tw(l.getMonthInChinese())+"月",day:tw(l.getDayInChinese()),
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
    raw:{dayGan:l.getDayGanIndex(),dayZhi:l.getDayZhiIndex(),monthZhi:l.getMonthZhiIndexExact(),yearZhi:l.getYearZhiIndexByLiChun()}
  };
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
FT.almanac={use:function(lib,twFn){L=lib;tw=twFn||null},EVENTS:EVENTS,dayInfo:dayInfo,choose:choose,animalToday:animalToday};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
