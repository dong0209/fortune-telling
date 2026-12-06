/* 八字專業排盤（四柱、十神、藏干、納音、十二長生、大運、流年）與八字合婚。曆法由 lunar-javascript 推算 */
(function(g){
var FT=g.FT=g.FT||{};
var C=FT.core;
var L=null, tw=null;
function lib(){if(!L&&g.Solar)L={Solar:g.Solar};if(!L)throw new Error("曆法元件尚未載入");if(!tw)tw=g.lunarTW||function(s){return s};return L}
var SHISHEN_SHORT={"比肩":"比","劫財":"劫","食神":"食","傷官":"傷","偏財":"才","正財":"財","七殺":"殺","正官":"官","偏印":"梟","正印":"印"};
/* 本氣、中氣、餘氣的權重（簡化） */
var HIDE_W=[1,0.5,0.3];
function chart(n){
  var Lb=lib(), sol=Lb.Solar.fromYmdHms(n.y,n.m,n.d,n.hh,n.mm,0), l=sol.getLunar(), ec=l.getEightChar();
  var keys=["Year","Month","Day","Time"], label=["年柱","月柱","日柱","時柱"];
  var pillars=keys.map(function(k,i){
    var gan=ec["get"+k+"Gan"](), zhi=ec["get"+k+"Zhi"]();
    return {label:label[i],gan:gan,zhi:zhi,ganWx:C.WX[C.GAN_WX[C.GAN.indexOf(gan)]],zhiWx:C.WX[C.ZHI_WX[C.ZHI.indexOf(zhi)]],
      ganGod:i===2?"日主":tw(ec["get"+k+"ShiShenGan"]()),hide:ec["get"+k+"HideGan"](),hideGod:tw(ec["get"+k+"ShiShenZhi"]()),
      nayin:tw(ec["get"+k+"NaYin"]()),dishi:tw(ec["get"+k+"DiShi"]()),xunkong:tw(ec["get"+k+"XunKong"]())};
  });
  if(n.noTime)pillars[3].unknown=true;
  /* 五行力量：天干 1、地支藏干依本中餘氣，月令加倍 */
  var power=[0,0,0,0,0];
  pillars.forEach(function(p,i){
    if(p.unknown)return;
    power[C.GAN_WX[C.GAN.indexOf(p.gan)]]+=1;
    p.hide.forEach(function(h,j){power[C.GAN_WX[C.GAN.indexOf(h)]]+=HIDE_W[j]*(i===1?2:1)});
  });
  var dm=C.GAN_WX[C.GAN.indexOf(pillars[2].gan)];
  var support=power[dm]+power[(dm+4)%5], total=power.reduce(function(a,b){return a+b},0);
  var ratio=support/total, strong=ratio>=0.5;
  /* 身強喜剋洩耗（食傷、財、官殺），身弱喜生扶（印、比劫） */
  var fav=strong?[(dm+1)%5,(dm+2)%5,(dm+3)%5]:[(dm+4)%5,dm];
  fav.sort(function(a,b){return power[a]-power[b]});
  var yun=ec.getYun(n.gender==="男"?1:0), dayun=yun.getDaYun(10).slice(1).map(function(dy){
    return {gz:tw(dy.getGanZhi()),startYear:dy.getStartYear(),endYear:dy.getEndYear(),startAge:dy.getStartAge(),endAge:dy.getEndAge()};
  });
  return {pillars:pillars,dayMaster:pillars[2].gan,dayMasterWx:C.WX[dm],power:power.map(function(v,i){return {wx:C.WX[i],v:Math.round(v*10)/10,pct:Math.round(v/total*100)}}),
    strong:strong,ratio:Math.round(ratio*100),fav:fav.map(function(i){return C.WX[i]}),useWx:C.WX[fav[0]],
    yunStart:{y:yun.getStartYear(),m:yun.getStartMonth(),d:yun.getStartDay(),forward:yun.isForward()},dayun:dayun,
    lunarText:tw(l.getYearInGanZhiByLiChun())+"年 "+(l.getMonth()<0?"閏":"")+tw(l.getMonthInChinese())+"月"+tw(l.getDayInChinese())+" "+tw(l.getTimeZhi())+"時",
    animal:tw(l.getYearShengXiaoByLiChun()),yearZhi:l.getYearZhiIndexByLiChun(),dayGanIdx:C.GAN.indexOf(pillars[2].gan),dayZhiIdx:C.ZHI.indexOf(pillars[2].zhi),
    mingGong:tw(ec.getMingGong()),shenGong:tw(ec.getShenGong()),taiYuan:tw(ec.getTaiYuan())};
}
/* 流年：某一年與日主的十神關係 */
function liunian(B,year){
  var Lb=lib(), l=Lb.Solar.fromYmd(year,6,1).getLunar(), gz=l.getYearInGanZhiByLiChun(), gan=C.GAN.indexOf(gz.charAt(0)), zhi=C.ZHI.indexOf(gz.charAt(1));
  var dm=C.GAN_WX[B.dayGanIdx], rel=C.wxRel(dm,C.GAN_WX[gan]);
  var god={"同":"比劫","生":"食傷","克":"財星","被克":"官殺","被生":"印星"}[rel];
  var zr=C.zhiRelation(B.dayZhiIdx,zhi), yr=C.zhiRelation(B.yearZhi,zhi);
  return {year:year,gz:tw(gz),god:god,fav:B.fav.indexOf(C.WX[C.GAN_WX[gan]])>=0,dayRel:zr,yearRel:yr};
}
var GOD_TEXT={比劫:"同輩與競爭變多，適合合作與自我主張，留意破財與意見不合。",食傷:"表達與創意旺，適合作品、教學、轉換跑道；留意口舌。",
  財星:"財務與實務機會多，適合投資理財、談條件；男命也主感情。",官殺:"責任與壓力增加，有升遷或規範考驗；女命也主感情。",印星:"貴人與學習運佳，適合進修、考證、得到長輩支持。"};
/* 八字合婚：生肖、日柱天干五合、日支、五行互補、納音 */
var GAN_HE={"甲己":"土","乙庚":"金","丙辛":"水","丁壬":"木","戊癸":"火"};
function ganHe(a,b){return GAN_HE[a+b]||GAN_HE[b+a]||null}
function match(A,B){
  var items=[], score=60;
  function add(name,delta,text){score+=delta;items.push({name:name,delta:delta,text:text})}
  var yr=C.zhiRelation(A.yearZhi,B.yearZhi);
  if(yr.indexOf("六合")>=0)add("生肖",10,A.animal+"與"+B.animal+"六合，個性互補、相處默契。");
  else if(yr.indexOf("三合")>=0)add("生肖",8,A.animal+"與"+B.animal+"三合，目標一致、能互相支持。");
  else if(yr.indexOf("六沖")>=0)add("生肖",-8,A.animal+"與"+B.animal+"相沖，步調與想法差異大，需要多溝通。");
  else if(yr.indexOf("六害")>=0)add("生肖",-5,A.animal+"與"+B.animal+"相害，容易誤會，凡事說清楚。");
  else if(yr.indexOf("相刑")>=0)add("生肖",-4,A.animal+"與"+B.animal+"相刑，容易有摩擦，學會讓步。");
  else add("生肖",0,A.animal+"與"+B.animal+"沒有明顯沖合。");
  var a=A.pillars[2], b=B.pillars[2], he=ganHe(a.gan,b.gan);
  if(he)add("日干",10,"日主"+a.gan+b.gan+"相合（化"+he+"），彼此吸引、心意相通。");
  else{var r=C.wxRel(C.GAN_WX[C.GAN.indexOf(a.gan)],C.GAN_WX[C.GAN.indexOf(b.gan)]);
    if(r==="生"||r==="被生")add("日干",5,"日主"+a.gan+"與"+b.gan+"五行相生，一方能滋養另一方。");
    else if(r==="克"||r==="被克")add("日干",-3,"日主"+a.gan+"與"+b.gan+"五行相剋，主導權容易拉扯。");
    else add("日干",2,"日主同五行，價值觀接近，也容易互不相讓。");}
  var dz=C.zhiRelation(A.dayZhiIdx,B.dayZhiIdx);
  if(dz.indexOf("六合")>=0||dz.indexOf("三合")>=0)add("日支（夫妻宮）",8,"夫妻宮相合，生活習慣與相處節奏合得來。");
  else if(dz.indexOf("六沖")>=0)add("日支（夫妻宮）",-8,"夫妻宮相沖，同住後生活細節容易起衝突，需要彼此空間。");
  else if(dz.length&&dz[0]!=="比和")add("日支（夫妻宮）",-3,"夫妻宮有"+dz.join("、")+"，磨合期較長。");
  else add("日支（夫妻宮）",0,"夫妻宮平穩。");
  /* 五行互補：對方最旺的五行剛好是自己的喜用 */
  var aTop=B.power.slice().sort(function(x,y){return y.v-x.v})[0].wx, bTop=A.power.slice().sort(function(x,y){return y.v-x.v})[0].wx;
  var comp=0;if(A.fav.indexOf(aTop)>=0)comp++;if(B.fav.indexOf(bTop)>=0)comp++;
  add("五行互補",comp*6-2,comp===2?"雙方最旺的五行正好是對方需要的，互相補足。":comp===1?"其中一方的五行能補足另一方。":"五行互補程度普通，需要靠其他方面經營。");
  return {score:Math.max(0,Math.min(100,score)),items:items};
}
FT.bazi={use:function(lib,twFn){L=lib;tw=twFn||function(s){return s}},chart:chart,liunian:liunian,GOD_TEXT:GOD_TEXT,match:match,SHISHEN_SHORT:SHISHEN_SHORT};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
