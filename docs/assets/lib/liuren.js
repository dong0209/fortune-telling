/* 大六壬起課：月將加占時排天地盤，四課、三傳（九宗門）、十二天將、遁干、六親、旬空與常用神煞。
 * 曆法（中氣換將、日時干支）由 lunar-javascript 推算；排盤本身只需要日干支、月將、占時，可在 Node 測試直接呼叫 chart()。 */
(function(g){
var FT=g.FT=g.FT||{};
var GAN="甲乙丙丁戊己庚辛壬癸".split(""), ZHI="子丑寅卯辰巳午未申酉戌亥".split("");
var GAN_WX=[0,0,1,1,2,2,3,3,4,4], ZHI_WX=[4,2,0,0,2,1,1,2,3,3,2,4], WX=["木","火","土","金","水"];
var L=null;
function lib(){if(!L&&g.Solar)L={Solar:g.Solar};if(!L)throw new Error("曆法元件尚未載入");return L}
function m12(n){return ((n%12)+12)%12}
/* a 剋 b（五行序：木火土金水） */
function wxKe(a,b){return (b-a+5)%5===2}
/* 十天干寄宮：甲寅、乙辰、丙戊巳、丁己未、庚申、辛戌、壬亥、癸丑 */
var GAN_JI=[2,4,5,7,5,7,8,10,11,1];
var JI_GAN={2:[0],4:[1],5:[2,4],7:[3,5],8:[6],10:[7],11:[8],1:[9]};
/* 十二月將名 */
var JIANG_NAME=["神后","大吉","功曹","太衝","天罡","太乙","勝光","小吉","傳送","從魁","河魁","登明"];
/* 中氣換將：雨水後亥將…大寒後子將（同時收簡繁名稱） */
var QI_JIANG={"雨水":11,"春分":10,"穀雨":9,"谷雨":9,"小滿":8,"小满":8,"夏至":7,"大暑":6,"處暑":5,"处暑":5,"秋分":4,"霜降":3,"小雪":2,"冬至":1,"大寒":0};
var QI_TW={"谷雨":"穀雨","小满":"小滿","处暑":"處暑"};
/* 十二天將（貴人起，順逆依貴人所臨地盤） */
var GENERALS=["貴人","螣蛇","朱雀","六合","勾陳","青龍","天空","白虎","太常","玄武","太陰","天后"];
var GEN_SHORT=["貴","蛇","雀","合","勾","龍","空","虎","常","玄","陰","后"];
/* 晝夜貴人流派（晝, 夜） */
var GUIREN={
  common:{n:"甲戊庚牛羊（通行，前晝後夜）",day:[1,0,11,11,1,0,1,6,3,3],night:[7,8,9,9,7,8,7,2,5,5],
    verse:"甲戊庚牛羊，乙己鼠猴鄉，丙丁豬雞位，壬癸兔蛇藏，六辛逢馬虎（每句前者為晝貴、後者為夜貴）"},
  gengxin:{n:"甲戊兼牛羊、庚辛逢馬虎",day:[1,0,11,11,1,0,6,6,3,3],night:[7,8,9,9,7,8,2,2,5,5],
    verse:"甲戊兼牛羊，乙己鼠猴鄉，丙丁豬雞位，壬癸兔蛇藏，庚辛逢馬虎（見《淵海子平》；前晝後夜）"},
  liuren:{n:"甲羊戊庚牛（六壬陰陽貴）",day:[7,8,9,11,1,0,1,2,3,5],night:[1,0,11,9,7,8,7,6,5,3],
    verse:"陽貴（晝）：甲羊戊庚牛，己鼠乙居猴，丙雞丁豬位，壬兔癸蛇遊，六辛騎虎行；陰貴（夜）：甲牛戊庚羊，乙鼠己猴鄉，丙豬丁雞位，壬蛇癸兔藏，六辛逢離馬"}
};
var XING={0:3,3:0,2:5,5:8,8:2,1:10,10:7,7:1,4:4,6:6,9:9,11:11};
var MA={0:2,4:2,8:2,2:8,6:8,10:8,5:11,9:11,1:11,11:5,3:5,7:5};
var LIUQIN=["兄弟","子孫","妻財","官鬼","父母"];
/* 以日干為我：同我兄弟、我生子孫、我剋妻財、剋我官鬼、生我父母 */
function liuqin(dayGan,z){return LIUQIN[(ZHI_WX[z]-GAN_WX[dayGan]+5)%5]}
function yang(i){return i%2===0}
function meng(z){return [2,5,8,11].indexOf(z)>=0?0:[0,3,6,9].indexOf(z)>=0?1:2}

/* ---------- 月將與晝夜 ---------- */
function monthGeneral(y,m,d,hh,mm,exact){
  var Lb=lib(), l=Lb.Solar.fromYmdHms(y,m,d,hh||0,mm||0,0).getLunar();
  var q=l.getPrevQi(!exact), name=q.getName();
  return {zhi:QI_JIANG[name],qi:QI_TW[name]||name,qiTime:q.getSolar().toYmdHms()};
}
/* 簡化日出日落（NOAA 公式，誤差數分鐘內）；預設台北 */
function sunTimes(y,m,d,lat,lon,tz){
  lat=lat==null?25.04:lat;lon=lon==null?121.56:lon;tz=tz==null?8:tz;
  var N=Math.floor(275*m/9)-Math.floor((m+9)/12)*(1+Math.floor((y-4*Math.floor(y/4)+2)/3))+d-30;
  function calc(rise){
    var lh=lon/15, t=N+((rise?6:18)-lh)/24, M=0.9856*t-3.289;
    var Ls=M+1.916*Math.sin(M*Math.PI/180)+0.020*Math.sin(2*M*Math.PI/180)+282.634;Ls=((Ls%360)+360)%360;
    var RA=Math.atan(0.91764*Math.tan(Ls*Math.PI/180))*180/Math.PI;RA=((RA%360)+360)%360;
    RA=(RA+(Math.floor(Ls/90)*90-Math.floor(RA/90)*90))/15;
    var sd=0.39782*Math.sin(Ls*Math.PI/180), cd=Math.cos(Math.asin(sd));
    var ch=(Math.cos(90.833*Math.PI/180)-sd*Math.sin(lat*Math.PI/180))/(cd*Math.cos(lat*Math.PI/180));
    if(ch>1||ch<-1)return null;
    var H=rise?360-Math.acos(ch)*180/Math.PI:Math.acos(ch)*180/Math.PI;H/=15;
    var T=H+RA-0.06571*t-6.622, UT=((T-lh)%24+24)%24;
    return ((UT+tz)%24+24)%24;
  }
  return {rise:calc(true),set:calc(false)};
}
function isDaytime(opt){
  if(opt.dayNight==="sun"&&opt.y){var s=sunTimes(opt.y,opt.m,opt.d,opt.lat,opt.lon,opt.tz),h=opt.hh+(opt.mm||0)/60;
    if(s.rise!=null&&s.set!=null)return h>=s.rise&&h<s.set}
  return opt.shi>=3&&opt.shi<=8;   /* 卯至申為晝，酉至寅為夜 */
}

/* ---------- 排盤 ---------- */
/* p: {dayGan,dayZhi,jiang,shi,day(true晝/false夜),guiren(流派),monthZhi(月建，供天喜)} */
function chart(p){
  var dg=p.dayGan, dz=p.dayZhi, J=p.jiang, S=p.shi;
  if(!(dg>=0&&dg<10&&dz>=0&&dz<12&&J>=0&&J<12&&S>=0&&S<12))throw new Error("日干支、月將或占時不正確");
  if(dg%2!==dz%2)throw new Error("日干與日支的陰陽不相配（"+GAN[dg]+ZHI[dz]+"不是干支組合）");
  var tian=[],di=[];for(var q=0;q<12;q++){tian[q]=m12(J+q-S)}
  for(q=0;q<12;q++)di[tian[q]]=q;           /* di[天盤支] = 所臨地盤 */
  var ji=GAN_JI[dg];
  /* 四課 */
  var u1=tian[ji], u2=tian[u1], u3=tian[dz], u4=tian[u3];
  var ke=[{up:u1,down:ji,downGan:dg},{up:u2,down:u1},{up:u3,down:dz},{up:u4,down:u3}];
  ke.forEach(function(k,i){
    var dw=i===0?GAN_WX[dg]:ZHI_WX[k.down], uw=ZHI_WX[k.up];
    k.rel=wxKe(dw,uw)?"賊":wxKe(uw,dw)?"剋":null;k.idx=i;k.pos=i===0?ji:k.down;
  });
  /* 寄宮與支同位時（甲寅等），第一課與第三課視為同一課 */
  var keySet={};ke.forEach(function(k){keySet[k.up+"-"+k.pos]=1});
  var nDistinct=Object.keys(keySet).length;
  var res=sanchuan(p,tian,di,ke,ji,nDistinct);
  /* 天將 */
  var gStyle=GUIREN[p.guiren]||GUIREN.common, isDay=p.day!==false;
  var gz=(isDay?gStyle.day:gStyle.night)[dg], P=di[gz], dir=[11,0,1,2,3,4].indexOf(P)>=0?1:-1;
  var genAt=[], genOf=[];
  for(q=0;q<12;q++){var k=m12(dir*(q-P));genAt[q]=k;genOf[tian[q]]=k}
  /* 旬、遁干、旬空 */
  var xs=m12(dz-dg), kong=[m12(xs+10),m12(xs+11)];
  function dun(z){var o=m12(z-xs);return o<10?GAN[o]:null}
  var ss=shensha(dg,dz,p.monthZhi==null?null:p.monthZhi,xs);
  function info(z){return {zhi:z,name:ZHI[z],jiang:JIANG_NAME[z],general:GENERALS[genOf[z]],genShort:GEN_SHORT[genOf[z]],dun:dun(z),liuqin:liuqin(dg,z),kong:kong.indexOf(z)>=0,wx:WX[ZHI_WX[z]]}}
  return {
    input:{dayGan:dg,dayZhi:dz,jiang:J,shi:S,day:isDay,guiren:p.guiren||"common",monthZhi:p.monthZhi==null?null:p.monthZhi},
    dayGz:GAN[dg]+ZHI[dz],jiangName:ZHI[J]+"將（"+JIANG_NAME[J]+"）",shiName:ZHI[S]+"時",
    tian:tian,
    plate:tian.map(function(t,q){return {earth:q,heaven:t,heavenName:ZHI[t],earthName:ZHI[q],general:GENERALS[genAt[q]],genShort:GEN_SHORT[genAt[q]],dun:dun(t),kong:kong.indexOf(t)>=0}}),
    ke:ke.map(function(k){return {up:k.up,upName:ZHI[k.up],down:k.down,downName:k.idx===0?GAN[dg]:ZHI[k.down],rel:k.rel,upInfo:info(k.up)}}),
    nKe:nDistinct,
    chuan:res.chuan.map(info),chuanZhi:res.chuan,method:res.method,keName:res.name,note:res.note,
    keti:keti(res,tian,dg,dz),
    guiren:{zhi:gz,name:ZHI[gz],earth:P,dir:dir>0?"順":"逆",style:gStyle.n},
    xun:"甲"+ZHI[xs]+"旬",kong:kong,kongName:kong.map(function(z){return ZHI[z]}).join(""),
    shensha:ss
  };
}

/* 取三傳（九宗門）。回傳 {chuan:[初,中,末], method, name, note} */
function sanchuan(p,tian,di,ke,ji,nDistinct){
  var dg=p.dayGan, dz=p.dayZhi, J=p.jiang, S=p.shi, yangDay=yang(dg);
  var gUp=tian[ji], zUp=tian[dz];
  function follow(c){return [c,tian[c],tian[tian[c]]]}
  var hasZei=ke.filter(function(k){return k.rel==="賊"}), hasKe=ke.filter(function(k){return k.rel==="剋"});
  /* 伏吟：月將加本時 */
  if(J===S){
    var first, fromGan=yangDay||ke[0].rel!==null;
    first=fromGan?ji:dz;
    var mid=XING[first], note="";
    if(mid===first){mid=fromGan?dz:ji;note="初傳自刑，改取"+(fromGan?"支":"干")+"上神為中傳（杜傳）"}
    var last=XING[mid];
    if(last===mid||last===first){last=m12(mid+6);note+=(note?"；":"")+"中傳"+(XING[mid]===mid?"自刑":"刑回初傳")+"，末傳取中傳之沖"}
    return {chuan:[first,mid,last],method:"伏吟",name:"伏吟・"+(fromGan?(yangDay?"自任":"自任（有剋取干上）"):"自信"),
      note:(fromGan?"取干上神為初傳":"陰日無剋，取支上神為初傳")+"，中末取刑"+(note?"；"+note:"")};
  }
  var fanyin=m12(J-S)===6;
  /* 賊剋：先下賊上，無則上剋下 */
  if(hasZei.length||hasKe.length){
    var pool=hasZei.length?hasZei:hasKe, kind=hasZei.length?"重審":"元首";
    var r=pickAmong(pool,dg,tian,di,yangDay);
    var nm=r.how==="single"?kind:r.how==="bi"?"知一（比用）":r.how;
    var meth=r.how==="single"?"賊剋":r.how==="bi"?"比用":"涉害";
    return {chuan:follow(r.zhi),method:fanyin?"返吟":meth,name:(fanyin?"返吟・無依／":"")+nm,
      note:(hasZei.length?"有下賊上（"+hasZei.length+" 課）":"無下賊上，取上剋下（"+hasKe.length+" 課）")+"；"+r.note};
  }
  /* 返吟無剋：井欄射 */
  if(fanyin){
    return {chuan:[MA[dz],zUp,gUp],method:"返吟",name:"返吟・井欄射（無親）",note:"四課無剋，取日支驛馬為初傳，中傳支上神，末傳干上神"};
  }
  /* 八專：干支同位 */
  if(GAN_JI[dg]===dz){
    var c0=yangDay?m12(gUp+2):m12(ke[3].up-2);
    return {chuan:[c0,gUp,gUp],method:"八專",name:"八專",note:(yangDay?"陽日自干上神順數三位":"陰日自第四課上神逆數三位")+"為初傳，中末皆取干上神"};
  }
  /* 遙剋：二三四課上神與日干 */
  var gw=GAN_WX[dg], seen={}, hao=[], dan=[];
  for(var i=1;i<4;i++){var u=ke[i].up;if(seen[u])continue;seen[u]=1;
    if(wxKe(ZHI_WX[u],gw))hao.push(ke[i]);else if(wxKe(gw,ZHI_WX[u]))dan.push(ke[i])}
  if(hao.length||dan.length){
    var yp=hao.length?hao:dan, nm2=hao.length?"蒿矢":"彈射", pick=yp[0], how="";
    if(yp.length>1){var bi=yp.filter(function(k){return yang(k.up)===yangDay});if(bi.length>=1){pick=bi[0];how="，多課遙剋取與日干陰陽相同者"+(bi.length>1?"（仍多課，依課序取前者）":"")}else how="，多課遙剋皆不比，依課序取前者"}
    return {chuan:follow(pick.up),method:"遙剋",name:nm2,note:(hao.length?"四課無上下剋，取上神遙剋日干者":"四課無上下剋，亦無神剋日，取日干遙剋之神")+how};
  }
  /* 四課不備：別責 */
  if(nDistinct<4){
    var c1;
    if(yangDay){var he=(dg+5)%10;c1=tian[GAN_JI[he]]}
    else{c1=m12(dz+4)}
    return {chuan:[c1,gUp,gUp],method:"別責",name:"別責（蕪淫）",note:(yangDay?"陽日取干合（"+GAN[(dg+5)%10]+"）寄宮上神":"陰日取支三合前一辰")+"為初傳，中末皆取干上神"};
  }
  /* 昂星 */
  if(yangDay)return {chuan:[tian[9],zUp,gUp],method:"昂星",name:"昂星・虎視轉蓬",note:"四課全備而無剋，陽日取地盤酉上神為初傳，中傳支上神，末傳干上神"};
  return {chuan:[di[9],gUp,zUp],method:"昂星",name:"昂星・冬蛇掩目",note:"四課全備而無剋，陰日取天盤酉下神為初傳，中傳干上神，末傳支上神"};
}
/* 多課同剋時：比用 → 涉害（受剋深者；同深取孟、仲，再同則陽日干上、陰日支上） */
function pickAmong(pool,dg,tian,di,yangDay){
  var seen={}, c=[];pool.forEach(function(k){if(!seen[k.up]){seen[k.up]=1;c.push(k)}});
  if(c.length===1)return {zhi:c[0].up,how:"single",note:"只有一課相剋，取其上神為初傳"};
  var bi=c.filter(function(k){return yang(k.up)===yangDay});
  if(bi.length===1)return {zhi:bi[0].up,how:"bi",note:"多課相剋，取與日干陰陽相同（"+(yangDay?"陽":"陰")+"）者"};
  var cand=bi.length>=2?bi:c;
  cand.forEach(function(k){k.depth=sheHai(k.up,k.pos)});
  var max=Math.max.apply(null,cand.map(function(k){return k.depth}));
  var deep=cand.filter(function(k){return k.depth===max});
  var dtext="涉害深度 "+cand.map(function(k){return ZHI[k.up]+" "+k.depth}).join("、");
  if(deep.length===1)return {zhi:deep[0].up,how:"涉害",note:(bi.length>=2?"俱比":"俱不比")+"，"+dtext+"，取受剋最深者"};
  var mm=Math.min.apply(null,deep.map(function(k){return meng(k.pos)}));
  var mk=deep.filter(function(k){return meng(k.pos)===mm});
  if(mk.length===1&&mm<2)return {zhi:mk[0].up,how:mm===0?"涉害・見機":"涉害・察微",note:dtext+"，深度相同，取臨"+(mm===0?"孟":"仲")+"位者"};
  var side=mk.filter(function(k){return yangDay?k.idx<2:k.idx>=2});
  var pk=(side.length?side:mk)[0];
  return {zhi:pk.up,how:"涉害・綴瑕",note:dtext+"，深度與孟仲皆同，"+(yangDay?"陽日取干上":"陰日取支上")+"之神"};
}
/* 涉害深度：自所臨地盤往前數至本家止（所臨之位與本家都不計），計地盤支與寄干剋此神者之數。
 * 依《六壬大全》卷五：「丑加卯前行只歷辰中乙木一重歸本家丑位，以亥加丑前行辰戊未己戌土位五重歸本家亥位」 */
function sheHai(z,pos){
  var n=0, w=ZHI_WX[z];
  for(var q=m12(pos+1);q!==z&&q!==pos;q=m12(q+1)){
    if(wxKe(ZHI_WX[q],w))n++;
    (JI_GAN[q]||[]).forEach(function(gi){if(wxKe(GAN_WX[gi],w))n++});
  }
  return n;
}
/* 常見課體（依三傳形態，另列於主課名之外） */
function keti(res,tian,dg,dz){
  var c=res.chuan, out=[res.name];
  var set=c.slice().sort().join(",");
  var SAN={"0,4,8":"潤下（三傳水局）","2,6,10":"炎上（三傳火局）","3,7,11":"曲直（三傳木局）","1,5,9":"從革（三傳金局）"};
  if(SAN[set])out.push(SAN[set]);
  if(c.every(function(z){return ZHI_WX[z]===2}))out.push("稼穡（三傳皆土）");
  if(c.every(function(z){return meng(z)===0})&&c[0]!==c[1]&&c[1]!==c[2]&&c[0]!==c[2])out.push("元胎（三傳皆孟）");
  if(m12(c[1]-c[0])===1&&m12(c[2]-c[1])===1)out.push("進茹（連珠順進）");
  if(m12(c[0]-c[1])===1&&m12(c[1]-c[2])===1)out.push("退茹（連珠逆退）");
  if(m12(c[1]-c[0])===2&&m12(c[2]-c[1])===2)out.push("間傳順進");
  if(m12(c[0]-c[1])===2&&m12(c[1]-c[2])===2)out.push("間傳逆退");
  return out;
}
/* 常用神煞（以日干、日支、月建、旬為準） */
function shensha(dg,dz,mz,xs){
  var DE=[2,8,5,11,5,2,8,5,11,5], LU=[2,3,5,6,5,6,8,9,11,0];
  var HUAGAI={0:4,4:4,8:4,2:10,6:10,10:10,5:1,9:1,1:1,11:7,3:7,7:7};
  var TAOHUA={0:9,4:9,8:9,2:3,6:3,10:3,5:6,9:6,1:6,11:0,3:0,7:0};
  var out=[
    {name:"日德",zhi:DE[dg],by:"日干"},
    {name:"日祿",zhi:LU[dg],by:"日干"},
    {name:"羊刃",zhi:m12(LU[dg]+1),by:"日干（祿前一位）"},
    {name:"驛馬",zhi:MA[dz],by:"日支"},
    {name:"丁馬",zhi:m12(xs+3),by:"旬中丁神"},
    {name:"華蓋",zhi:HUAGAI[dz],by:"日支"},
    {name:"桃花",zhi:TAOHUA[dz],by:"日支（咸池）"}
  ];
  if(mz!=null){var season=Math.floor(m12(mz-2)/3);out.push({name:"天喜",zhi:[10,1,4,7][season],by:"月建（春戌夏丑秋辰冬未）"})}
  return out.map(function(s){s.zhiName=ZHI[s.zhi];return s});
}
/* 依時間起課 */
function fromTime(t,opt){
  opt=opt||{};var Lb=lib();
  var sol=Lb.Solar.fromYmdHms(t.y,t.m,t.d,t.hh,t.mm||0,0), l=sol.getLunar();
  var dg=opt.ziChange==="0"?l.getDayGanIndexExact2():l.getDayGanIndexExact(), dz=opt.ziChange==="0"?l.getDayZhiIndexExact2():l.getDayZhiIndexExact();
  var shi=opt.shi!=null?opt.shi:Math.floor(((t.hh+1)%24)/2);
  var mg=monthGeneral(t.y,t.m,t.d,t.hh,t.mm||0,opt.exact!==false);
  /* 手動改了占時就以占時判斷晝夜，否則依設定（卯酉或日出日落） */
  var day=opt.forceDay==="day"?true:opt.forceDay==="night"?false:isDaytime({dayNight:opt.shi!=null?"maoyou":opt.dayNight,y:t.y,m:t.m,d:t.d,hh:t.hh,mm:t.mm||0,shi:shi,lat:opt.lat,lon:opt.lon});
  var r=chart({dayGan:dg,dayZhi:dz,jiang:opt.jiang!=null?opt.jiang:mg.zhi,shi:shi,day:day,guiren:opt.guiren,monthZhi:l.getMonthZhiIndexExact()});
  r.time={y:t.y,m:t.m,d:t.d,hh:t.hh,mm:t.mm||0,qi:mg.qi,qiTime:mg.qiTime,yearGz:l.getYearInGanZhiExact(),monthGz:l.getMonthInGanZhiExact(),hourGz:l.getTimeInGanZhi()};
  return r;
}
/* 白話說明（原創，僅供參考） */
var TEXT={
  generals:{貴人:"十二天將之首，代表貴人、長官與正面的助力。",螣蛇:"主驚恐、怪異、虛驚與糾纏不清的事。",朱雀:"主文書、消息、口舌與言語是非。",六合:"主合作、媒介、交易與婚姻和合。",
    勾陳:"主爭執、訴訟、拖延與田土事務。",青龍:"主財喜、升遷與吉慶，多為好消息。",天空:"主虛詐、落空與不實之言，也代表僕役。",白虎:"主凶險、傷病、喪事與道路奔波。",
    太常:"主飲食、衣物、宴會與穩定的收入。",玄武:"主暗昧、盜失、私下與不明朗的事。",太陰:"主隱私、陰密、女性助力與暗中籌劃。",天后:"主恩澤、女性長輩、婚姻與內宅之事。"},
  liuqin:{兄弟:"同輩、朋友與競爭者，也代表耗財。",子孫:"晚輩、福神，能解官鬼之憂。",妻財:"錢財、物資，也代表妻子。",官鬼:"官職、壓力、疾病與小人。",父母:"長輩、文書、房屋與庇護。"},
  chuan:["初傳（發用）：事情的起因與開端，看問題是怎麼引起的。","中傳：事情的經過與轉折，看中途會遇到什麼。","末傳：事情的歸結，看最後落在哪裡。"],
  method:{賊剋:"四課中只有一課上下相剋，以它為發用，事情的頭緒明確。",比用:"多課相剋時，取與日干陰陽相同者，代表在幾個可能中選擇最貼近自己的一個。",
    涉害:"多課相剋又難分輕重，比較誰受剋較深，代表事情經歷波折才見分曉。",遙剋:"四課沒有直接相剋，改看課神與日干的遠距離相剋，事情多半力量較弱或從遠方而來。",
    昂星:"四課全無剋，取酉位為用，象徵事情停滯觀望，宜守不宜進。",別責:"四課不全又無剋，從干合或支三合借取發用，事情多有依附他人的意味。",
    八專:"干支同位，四課只剩兩課，代表內外一體、彼此糾纏。",伏吟:"天地盤同位不動，象徵事情停滯、原地打轉，宜靜守。",返吟:"天盤與地盤相沖，象徵反覆、往返與變動。"}
};
FT.liuren={use:function(lb){L=lb},chart:chart,fromTime:fromTime,monthGeneral:monthGeneral,sunTimes:sunTimes,isDaytime:isDaytime,sheHai:sheHai,
  GAN:GAN,ZHI:ZHI,JIANG_NAME:JIANG_NAME,GENERALS:GENERALS,GUIREN:GUIREN,GAN_JI:GAN_JI,TEXT:TEXT};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
