/* 八字專業排盤（四柱、十神、藏干、納音、十二長生、大運、流年）與八字合婚。曆法由 lunar-javascript 推算 */
(function(g){
var FT=g.FT=g.FT||{};
var C=FT.core;
var L=null, tw=null;
function lib(){if(!L&&g.Solar)L={Solar:g.Solar};if(!L)throw new Error("曆法元件尚未載入");if(!tw)tw=g.lunarTW||function(s){return s};return L}
var SHISHEN_SHORT={"比肩":"比","劫財":"劫","食神":"食","傷官":"傷","偏財":"才","正財":"財","七殺":"殺","正官":"官","偏印":"梟","正印":"印"};
/* 本氣、中氣、餘氣的權重（簡化） */
var HIDE_W=[1,0.5,0.3];
/* opts（選填，不給就和舊版完全相同）：ziSect 1＝晚子時日柱算次日、2＝算當日（預設 2）；yunSect 1＝三天折一歲（預設）、2＝精確到分鐘 */
function chart(n,opts){
  opts=opts||{};
  var Lb=lib(), sol=Lb.Solar.fromYmdHms(n.y,n.m,n.d,n.hh,n.mm,0), l=sol.getLunar(), ec=l.getEightChar();
  if(opts.ziSect===1||opts.ziSect===2)ec.setSect(opts.ziSect);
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
  var yun=ec.getYun(n.gender==="男"?1:0,opts.yunSect===2?2:1), dayun=yun.getDaYun(10).slice(1).map(function(dy){
    return {gz:tw(dy.getGanZhi()),startYear:dy.getStartYear(),endYear:dy.getEndYear(),startAge:dy.getStartAge(),endAge:dy.getEndAge()};
  });
  var B={pillars:pillars,dayMaster:pillars[2].gan,dayMasterWx:C.WX[dm],power:power.map(function(v,i){return {wx:C.WX[i],v:Math.round(v*10)/10,pct:Math.round(v/total*100)}}),
    strong:strong,ratio:Math.round(ratio*100),fav:fav.map(function(i){return C.WX[i]}),useWx:C.WX[fav[0]],
    yunStart:{y:yun.getStartYear(),m:yun.getStartMonth(),d:yun.getStartDay(),forward:yun.isForward()},dayun:dayun,
    lunarText:tw(l.getYearInGanZhiByLiChun())+"年 "+(l.getMonth()<0?"閏":"")+tw(l.getMonthInChinese())+"月"+tw(l.getDayInChinese())+" "+tw(l.getTimeZhi())+"時",
    animal:tw(l.getYearShengXiaoByLiChun()),yearZhi:l.getYearZhiIndexByLiChun(),dayGanIdx:C.GAN.indexOf(pillars[2].gan),dayZhiIdx:C.ZHI.indexOf(pillars[2].zhi),
    mingGong:tw(ec.getMingGong()),shenGong:tw(ec.getShenGong()),taiYuan:tw(ec.getTaiYuan())};
  /* 以下為第二期新增欄位 */
  B.yunStart.h=yun.getStartHour?yun.getStartHour():0;B.yunSect=opts.yunSect===2?2:1;B.ziSect=ec.getSect?ec.getSect():2;
  B.lunar={yearGz:l.getYearInGanZhi(),month:l.getMonth(),day:l.getDay(),timeZhi:l.getTimeZhi()};
  B.ws=wangshuai(B);
  return B;
}
/* 十神與由來：dmGan 日干，gan 另一天干 */
var SS_NAME={同:["比肩","劫財"],生:["食神","傷官"],克:["偏財","正財"],被克:["七殺","正官"],被生:["偏印","正印"]};
var SS_WHY={同:"與日主同五行（同我者為比劫）",生:"日主生它（我生者為食傷）",克:"日主剋它（我剋者為財）",被克:"它剋日主（剋我者為官殺）",被生:"它生日主（生我者為印）"};
function shishen(dmGan,gan){
  var a=C.GAN.indexOf(dmGan), b=C.GAN.indexOf(gan);if(a<0||b<0)return null;
  var rel=C.wxRel(C.GAN_WX[a],C.GAN_WX[b]), same=a%2===b%2, name=SS_NAME[rel][same?0:1];
  var yy=function(i){return (i%2===0?"陽":"陰")+C.WX[C.GAN_WX[i]]};
  return {name:name,rel:rel,same:same,why:gan+"（"+yy(b)+"）對日主"+dmGan+"（"+yy(a)+"）："+SS_WHY[rel]+"；陰陽"+(same?"相同":"不同")+"，所以是"+name+"。"};
}
/* 旺衰：得令（月令旺相休囚死，0–40）、得地（地支藏干有根，0–30）、得勢（天干比劫印，0–30）。本站簡化計分 */
function wangshuai(B){
  var dm=C.GAN_WX[B.dayGanIdx], P=B.pillars;
  var mWx=C.ZHI_WX[C.ZHI.indexOf(P[1].zhi)], rel=C.wxRel(mWx,dm);
  var season={同:["旺",40],生:["相",30],被生:["休",10],被克:["囚",5],克:["死",0]}[rel];
  var root=0, posW=[0.8,1.2,1.2,1];
  P.forEach(function(p,i){if(p.unknown)return;p.hide.forEach(function(h,j){var w=C.GAN_WX[C.GAN.indexOf(h)];if(w===dm)root+=HIDE_W[j]*posW[i];else if(w===(dm+4)%5)root+=HIDE_W[j]*posW[i]*0.5})});
  var di=Math.min(30,Math.round(root/2.5*30));
  var shi=0, helpers=[];
  [0,1,3].forEach(function(i){var p=P[i];if(p.unknown)return;var w=C.GAN_WX[C.GAN.indexOf(p.gan)];if(w===dm){shi+=10;helpers.push(p.gan+"（比劫）")}else if(w===(dm+4)%5){shi+=8;helpers.push(p.gan+"（印）")}});
  shi=Math.min(30,shi);
  var total=season[1]+di+shi;
  var label=total>=65?"偏旺":total>=50?"中和偏強":total>=35?"中和偏弱":"偏弱";
  return {ling:{score:season[1],max:40,state:season[0],text:"月令"+P[1].zhi+"屬"+C.WX[mWx]+"，日主"+C.WX[dm]+"在此月為「"+season[0]+"」"},
    di:{score:di,max:30,text:root>0?"地支藏干有日主的根或印，根氣約 "+(Math.round(root*10)/10):"四支藏干沒有日主的根"},
    shi:{score:shi,max:30,text:helpers.length?"年月時天干有 "+helpers.join("、"):"年月時天干沒有比劫或印"},
    total:total,strong:total>=50,label:label};
}
/* 流月：某一年（立春起）十二個節令月的干支與十神 */
var JIE=["立春","惊蛰","清明","立夏","芒种","小暑","立秋","白露","寒露","立冬","大雪","XIAO_HAN","LI_CHUN"];
function pad(n){return (n<10?"0":"")+n}
function liuyue(B,year){
  var Lb=lib(), t=Lb.Solar.fromYmd(year,6,1).getLunar().getJieQiTable(), out=[];
  for(var k=0;k<12;k++){
    var s=t[JIE[k]], e=t[JIE[k+1]], nx=s.next(1), gz=nx.getLunar().getMonthInGanZhiExact(), gan=gz.charAt(0), zhi=gz.charAt(1);
    var ss=shishen(B.dayMaster,gan);
    out.push({k:k,gz:tw(gz),start:s.getYear()+"-"+pad(s.getMonth())+"-"+pad(s.getDay()),end:e.getYear()+"-"+pad(e.getMonth())+"-"+pad(e.getDay()),
      god:ss?ss.name:"",fav:B.fav.indexOf(C.WX[C.GAN_WX[C.GAN.indexOf(gan)]])>=0,dayRel:C.zhiRelation(B.dayZhiIdx,C.ZHI.indexOf(zhi))});
  }
  return out;
}
/* 四柱反查：gzs ["甲子","丙寅","戊辰","庚申"]，列出 from–to 年間所有符合的日期與時辰（時柱可省略） */
var HOURS=[[0,30,"子","早子時","00:00–00:59"],[2,0,"丑","丑時","01:00–02:59"],[4,0,"寅","寅時","03:00–04:59"],[6,0,"卯","卯時","05:00–06:59"],[8,0,"辰","辰時","07:00–08:59"],[10,0,"巳","巳時","09:00–10:59"],
  [12,0,"午","午時","11:00–12:59"],[14,0,"未","未時","13:00–14:59"],[16,0,"申","申時","15:00–16:59"],[18,0,"酉","酉時","17:00–18:59"],[20,0,"戌","戌時","19:00–20:59"],[22,0,"亥","亥時","21:00–22:59"],[23,30,"子","晚子時","23:00–23:59"]];
function validGz(s){if(typeof s!=="string"||s.length!==2)return false;var a=C.GAN.indexOf(s.charAt(0)), b=C.ZHI.indexOf(s.charAt(1));return a>=0&&b>=0&&a%2===b%2}
function reverse(gzs,opts){
  opts=opts||{};var from=opts.from||1800, to=opts.to||2100, sect=opts.ziSect===1?1:2, Lb=lib();
  gzs=(gzs||[]).map(function(x){return String(x||"").trim()}).filter(Boolean);
  if(gzs.length<3)throw new Error("至少要輸入年、月、日三柱");
  gzs.forEach(function(x){if(!validGz(x))throw new Error("「"+x+"」不是六十甲子裡的干支")});
  var Y=gzs[0], M=gzs[1], D=gzs[2], H=gzs[3]||null;
  var yi=(function(){for(var i=0;i<60;i++)if(C.GAN[i%10]+C.ZHI[i%12]===Y)return i})();
  var k=(C.ZHI.indexOf(M.charAt(1))-2+12)%12;
  /* 五虎遁：年干決定寅月天干 */
  if(C.GAN[((C.GAN.indexOf(Y.charAt(0))%5)*2+2+k)%10]!==M.charAt(0))return {list:[],note:Y+"年沒有"+M+"月（月干要依年干用五虎遁推出）"};
  /* 五鼠遁：日干決定子時天干。晚子時「日柱算當日」（sect 2）時，時柱已換成次日的子時，所以同一日柱另有一個子時干 */
  if(H){var hz=C.ZHI.indexOf(H.charAt(1)), dg=C.GAN.indexOf(D.charAt(0)), normal=C.GAN[((dg%5)*2+hz)%10]===H.charAt(0),
      late=hz===0&&C.GAN[(((dg+1)%10%5)*2)%10]===H.charAt(0);
    if(!normal&&!late)return {list:[],note:D+"日沒有"+H+"時（時干要依日干用五鼠遁推出）"};
    if(!normal&&late&&sect===1)return {list:[],note:D+"日的"+H+"時是晚子時；目前設定晚子時算次日，日柱會變成下一天，所以沒有這個組合（時干依五鼠遁推出）"}}
  var list=[];
  for(var y=from-1;y<=to;y++){
    if(((y-4)%60+60)%60!==yi)continue;
    var t=Lb.Solar.fromYmd(y,6,1).getLunar().getJieQiTable(), s=t[JIE[k]], e=t[JIE[k+1]];
    var cur=Lb.Solar.fromYmd(s.getYear(),s.getMonth(),s.getDay()), endYmd=e.toYmd();
    for(var guard=0;guard<40;guard++){
      var today=cur.getLunar().getDayInGanZhi(), tomorrow=cur.next(1).getLunar().getDayInGanZhi();
      if(today===D||tomorrow===D){
        HOURS.forEach(function(hr){
          if(H&&hr[2]!==H.charAt(1))return;
          var ec=Lb.Solar.fromYmdHms(cur.getYear(),cur.getMonth(),cur.getDay(),hr[0],hr[1],0).getLunar().getEightChar();ec.setSect(sect);
          if(ec.getYear()===Y&&ec.getMonth()===M&&ec.getDay()===D&&(!H||ec.getTime()===H)){
            var ymd=cur.toYmd();if(cur.getYear()<from||cur.getYear()>to)return;
            list.push({date:ymd,zhi:hr[2],label:hr[3],range:hr[4],jie:ymd===s.toYmd()||ymd===e.toYmd()});
          }
        });
      }
      if(cur.toYmd()===endYmd)break;
      cur=cur.next(1);
    }
  }
  /* 沒指定時柱時，同一天只列一次並列出可能的時辰 */
  if(!H){var m={},out=[];list.forEach(function(x){if(!m[x.date]){m[x.date]={date:x.date,zhi:"",label:"",range:"",hours:[],jie:x.jie};out.push(m[x.date])}m[x.date].hours.push(x.label)});list=out}
  return {list:list,note:""};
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
FT.bazi={use:function(lib,twFn){L=lib;tw=twFn||function(s){return s}},chart:chart,liunian:liunian,GOD_TEXT:GOD_TEXT,match:match,SHISHEN_SHORT:SHISHEN_SHORT,
  shishen:shishen,wangshuai:wangshuai,liuyue:liuyue,reverse:reverse,validGz:validGz};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
