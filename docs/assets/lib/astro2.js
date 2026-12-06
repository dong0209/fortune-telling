/* 西洋占星進階：宮位制、宮主飛入、阿拉伯點、恆星、推運、返照、行運、時間主星（小限、法達、黃道釋放）、比較盤與組合盤。
 * 純計算，瀏覽器與 Node 測試共用。行星位置由 astronomy-engine 計算（FT.astro2.use(Astronomy) 注入，瀏覽器可直接讀全域 Astronomy）。
 * 時間一律用 UTC 毫秒（ms）；角度一律用度，黃經 0～360。 */
(function(g){
var FT=g.FT=g.FT||{};
var A=null;
function lib(){if(!A&&g.Astronomy)A=g.Astronomy;if(!A)throw new Error("星曆元件尚未載入");return A}
var D2R=Math.PI/180, R2D=180/Math.PI, DAY=864e5, TROP_YEAR=365.24219;
function norm(x){x=x%360;return x<0?x+360:x}
function wrap180(x){x=norm(x);return x>=180?x-360:x}
function sind(x){return Math.sin(x*D2R)}function cosd(x){return Math.cos(x*D2R)}function tand(x){return Math.tan(x*D2R)}
function clamp1(x){return x>1?1:x<-1?-1:x}
/* 0°/360° 跨界也正確的中點：取兩點之間較短的那段弧的中間 */
function midpoint(a,b){return norm(a+wrap180(b-a)/2)}
/* 星曆可用範圍（本站開放的日期範圍；astronomy-engine 在此範圍可正常計算） */
var RANGE={from:1700,to:2200};
function inRange(ms){var y=new Date(ms).getUTCFullYear();return y>=RANGE.from&&y<=RANGE.to}

/* ---------- 行星 ---------- */
var BODIES=[{k:"sun",b:"Sun",n:"太陽",s:"☉︎"},{k:"moon",b:"Moon",n:"月亮",s:"☽︎"},{k:"mercury",b:"Mercury",n:"水星",s:"☿︎"},
  {k:"venus",b:"Venus",n:"金星",s:"♀︎"},{k:"mars",b:"Mars",n:"火星",s:"♂︎"},{k:"jupiter",b:"Jupiter",n:"木星",s:"♃︎"},
  {k:"saturn",b:"Saturn",n:"土星",s:"♄︎"},{k:"uranus",b:"Uranus",n:"天王星",s:"♅︎"},{k:"neptune",b:"Neptune",n:"海王星",s:"♆︎"},
  {k:"pluto",b:"Pluto",n:"冥王星",s:"♇︎"},{k:"node",b:null,n:"北交點",s:"☊︎"}];
var BODY={};BODIES.forEach(function(x){BODY[x.k]=x});
var NAMES={snode:"南交點",asc:"上升",mc:"天頂",dsc:"下降",ic:"天底"};
function nameOf(k){return BODY[k]?BODY[k].n:(NAMES[k]||k)}
function symOf(k){return BODY[k]?BODY[k].s:({snode:"☋︎",asc:"AC",mc:"MC",dsc:"DC",ic:"IC"}[k]||"")}
function T(time){return time.tt/36525}
/* 平均月交點（Meeus《天文算法》式 47.7） */
function meanNode(time){var t=T(time);return norm(125.0445479-1934.1362891*t+0.0020754*t*t+t*t*t/467441-t*t*t*t/60616000)}
function lonAt(k,time){
  var Ast=lib();
  if(k==="sun")return Ast.SunPosition(time).elon;
  if(k==="moon")return Ast.EclipticGeoMoon(time).lon;
  if(k==="node")return meanNode(time);
  return Ast.Ecliptic(Ast.GeoVector(BODY[k].b,time,true)).elon;
}
function timeOf(ms){return lib().MakeTime(new Date(ms))}
/* 某一刻所有行星：黃經、每日速度、是否逆行 */
function positions(ms,opt){
  opt=opt||{};var t0=timeOf(ms), t1=timeOf(ms-DAY/4), t2=timeOf(ms+DAY/4);
  return BODIES.filter(function(b){return opt.node!==false||b.k!=="node"}).map(function(b){
    var lon=norm(lonAt(b.k,t0)), sp=wrap180(lonAt(b.k,t2)-lonAt(b.k,t1))*2;
    return {key:b.k,name:b.n,sym:b.s,lon:lon,speed:sp,retro:b.k!=="sun"&&b.k!=="moon"&&sp<0,sign:Math.floor(lon/30),deg:lon%30};
  });
}

/* ---------- 軸點與宮位 ---------- */
function ascFromRamc(ramc,lat,eps){return norm(Math.atan2(cosd(ramc),-(sind(ramc)*cosd(eps)+tand(lat)*sind(eps)))*R2D)}
function raToLon(ra,eps){return norm(Math.atan2(sind(ra),cosd(ra)*cosd(eps))*R2D)}
function lonToRa(lon,eps){return norm(Math.atan2(sind(lon)*cosd(eps),cosd(lon))*R2D)}
/* lonE：東經為正 */
function angles(ms,lat,lonE){
  var Ast=lib(), time=timeOf(ms), eps=Ast.e_tilt(time).tobl, ramc=norm(Ast.SiderealTime(time)*15+lonE);
  return {ramc:ramc,eps:eps,asc:ascFromRamc(ramc,lat,eps),mc:raToLon(ramc,eps)};
}
var HOUSE_SYSTEMS=[{k:"P",n:"普拉西度制（Placidus）"},{k:"K",n:"柯赫制（Koch）"},{k:"W",n:"整宮制（Whole Sign）"},{k:"E",n:"等宮制（Equal）"},{k:"O",n:"波菲利制（Porphyry）"}];
/* Placidus：宮頭所在點走完自身晝（夜）半弧的 1/3、2/3 */
function placidusCusp(ramc,lat,eps,f,above){
  var ra=above?ramc+f*90:ramc+180-f*90;
  for(var i=0;i<100;i++){
    var lam=raToLon(ra,eps), dec=Math.asin(sind(eps)*sind(lam))*R2D, x=-tand(lat)*tand(dec);
    if(Math.abs(x)>1)return null;
    var sda=Math.acos(x)*R2D, ra2=above?ramc+f*sda:ramc+180-f*(180-sda);
    if(Math.abs(wrap180(ra2-ra))<1e-10){ra=ra2;break}
    ra=ra2;
  }
  return raToLon(ra,eps);
}
/* Koch：天頂度數從東升到中天所需時間（晝半弧）三等分，各取當時的上升點 */
function kochCusps(ramc,lat,eps,mc){
  var dec=Math.asin(sind(eps)*sind(mc))*R2D, x=tand(lat)*tand(dec);
  if(Math.abs(x)>1)return null;
  var sda=90+Math.asin(x)*R2D;
  function ascAt(r){return ascFromRamc(r,lat,eps)}
  return {c11:ascAt(ramc-2*sda/3),c12:ascAt(ramc-sda/3),c2:ascAt(ramc+sda/3),c3:ascAt(ramc+2*sda/3),sda:sda,ascAt:ascAt};
}
/* 回傳 12 個宮頭（cusps[0] 為第 1 宮）。高緯度無法計算 Placidus／Koch 時改用波菲利制並標示 fallback */
function houses(sys,ramc,lat,eps){
  var asc=ascFromRamc(ramc,lat,eps), mc=raToLon(ramc,eps), c=[], i, fallback=null;
  function fromQuad(c11,c12,c2,c3){return [asc,c2,c3,norm(mc+180),norm(c11+180),norm(c12+180),norm(asc+180),norm(c2+180),norm(c3+180),mc,c11,c12]}
  function porphyry(){var q1=norm(asc-mc), q2=norm(mc+180-asc);return fromQuad(norm(mc+q1/3),norm(mc+2*q1/3),norm(asc+q2/3),norm(asc+2*q2/3))}
  if(sys==="W"){var s0=Math.floor(asc/30)*30;for(i=0;i<12;i++)c.push(norm(s0+i*30))}
  else if(sys==="E"){for(i=0;i<12;i++)c.push(norm(asc+i*30))}
  else if(sys==="O")c=porphyry();
  else if(sys==="K"){var k=Math.abs(lat)<90-eps?kochCusps(ramc,lat,eps,mc):null;if(k)c=fromQuad(k.c11,k.c12,k.c2,k.c3);else{c=porphyry();fallback="O"}}
  else{var a=Math.abs(lat)<90-eps?[placidusCusp(ramc,lat,eps,1/3,true),placidusCusp(ramc,lat,eps,2/3,true),placidusCusp(ramc,lat,eps,2/3,false),placidusCusp(ramc,lat,eps,1/3,false)]:[null];
    if(a.indexOf(null)<0)c=fromQuad(a[0],a[1],a[2],a[3]);else{c=porphyry();fallback="O"}sys="P"}
  return {system:sys,cusps:c,asc:asc,mc:mc,fallback:fallback};
}
function houseOf(lon,cusps){
  for(var i=0;i<12;i++){var a=cusps[i], b=cusps[(i+1)%12], w=norm(b-a);if(w===0)continue;if(norm(lon-a)<w)return i+1}
  return 1;
}
/* 日夜盤：太陽在地平線上（第 7～12 宮那半邊）為日盤 */
function isDayChart(sunLon,asc){return norm(sunLon-asc)>=180}

/* ---------- 宮主星 ---------- */
var RULERS={classical:["mars","venus","mercury","moon","sun","mercury","venus","mars","jupiter","saturn","saturn","jupiter"],
  modern:["mars","venus","mercury","moon","sun","mercury","venus","pluto","jupiter","saturn","uranus","neptune"]};
/* mode：classical（古典）／modern（現代）／both（兩者，不同時兩顆都列，古典在前） */
function rulersOf(sign,mode){
  var c=RULERS.classical[sign], m=RULERS.modern[sign];
  if(mode==="modern")return [m];
  if(mode==="both")return c===m?[c]:[c,m];
  return [c];
}
/* 每宮宮頭星座的主星，以及主星落在（飛入）第幾宮 */
function houseRulers(ch,mode){
  var idx={};ch.planets.forEach(function(p){idx[p.key]=p});
  return ch.cusps.map(function(cu,i){
    var sign=Math.floor(cu/30);
    return {house:i+1,cusp:cu,sign:sign,rulers:rulersOf(sign,mode).map(function(k){var p=idx[k];return {key:k,name:nameOf(k),sym:symOf(k),lon:p?p.lon:null,house:p?houseOf(p.lon,ch.cusps):null}})};
  });
}

/* ---------- 一張完整的盤 ---------- */
/* n：{utcMs, lat, lon(東經), noTime}；opt.hs 宮位制 */
function chart(n,opt){
  opt=opt||{};
  var pl=positions(n.utcMs,opt), ch={ms:n.utcMs,lat:n.lat,lon:n.lon,noTime:!!n.noTime,planets:pl,asc:null,mc:null,cusps:null,isDay:null,houseSystem:null};
  if(!n.noTime){
    var an=angles(n.utcMs,n.lat,n.lon), H=houses(opt.hs||"P",an.ramc,n.lat,an.eps);
    ch.ramc=an.ramc;ch.eps=an.eps;ch.asc=an.asc;ch.mc=an.mc;ch.cusps=H.cusps;ch.houseSystem=H.system;ch.fallback=H.fallback;
    pl.forEach(function(p){p.house=houseOf(p.lon,H.cusps)});
    ch.isDay=isDayChart(pl[0].lon,an.asc);
  }
  return ch;
}
/* 盤上可拿來比相位的點：行星（含北交點）＋四軸 */
function points(ch,opt){
  opt=opt||{};var out=ch.planets.filter(function(p){return opt.node!==false||p.key!=="node"}).map(function(p){return {key:p.key,name:p.name,sym:p.sym,lon:p.lon,speed:p.speed}});
  if(ch.asc!=null&&opt.angles!==false){out.push({key:"asc",name:"上升",sym:"AC",lon:ch.asc,speed:0});out.push({key:"mc",name:"天頂",sym:"MC",lon:ch.mc,speed:0});
    if(opt.allAngles){out.push({key:"dsc",name:"下降",sym:"DC",lon:norm(ch.asc+180),speed:0});out.push({key:"ic",name:"天底",sym:"IC",lon:norm(ch.mc+180),speed:0})}}
  return out;
}

/* ---------- 相位 ---------- */
var ASPECTS=[{k:"conj",n:"合相",a:0,orb:8,tone:"融合"},{k:"sext",n:"六分相",a:60,orb:5,tone:"順暢"},{k:"sq",n:"四分相",a:90,orb:7,tone:"張力"},
  {k:"tri",n:"三分相",a:120,orb:7,tone:"和諧"},{k:"opp",n:"對分相",a:180,orb:8,tone:"拉扯"}];
/* A、B 兩組點的相位（B 省略時算 A 組內部）。opt.orb：固定容許度（行運、推運用）；否則用各相位預設容許度 × opt.scale */
function aspects(listA,listB,opt){
  opt=opt||{};var same=!listB, out=[];listB=listB||listA;
  for(var i=0;i<listA.length;i++)for(var j=same?i+1:0;j<listB.length;j++){
    var a=listA[i], b=listB[j];
    if(same&&(a.key==="asc"&&b.key==="mc"||a.key==="mc"&&b.key==="asc"))continue;
    var d=Math.abs(wrap180(a.lon-b.lon));
    for(var k=0;k<ASPECTS.length;k++){
      var x=ASPECTS[k], lim=opt.orb!=null?opt.orb:x.orb*(opt.scale||1), orb=Math.abs(d-x.a);
      if(orb>lim)continue;
      var h=0.01, d2=Math.abs(wrap180(a.lon+(a.speed||0)*h-(b.lon+(b.speed||0)*h))), orb2=Math.abs(d2-x.a);
      out.push({a:a.key,an:a.name,as:a.sym,b:b.key,bn:b.name,bs:b.sym,type:x.n,k:x.k,tone:x.tone,angle:x.a,orb:orb,applying:(a.speed||b.speed)?orb2<orb:null});
    }
  }
  return out.sort(function(x,y){return x.orb-y.orb});
}

/* ---------- 阿拉伯點（希臘點） ---------- */
/* 日盤公式：上升＋X－Y；夜盤反轉為 上升＋Y－X。採保羅（Paulus Alexandrinus）赫密士七點，另加多羅修斯的父親點、母親點 */
var LOTS=[
  {k:"fortune",n:"幸運點",x:"moon",y:"sun",d:"身體、健康與外在際遇，看「發生在你身上的事」。"},
  {k:"spirit",n:"精神點",x:"sun",y:"moon",d:"心智、意志與事業方向，看「你主動去做的事」。"},
  {k:"eros",n:"愛慾點",x:"venus",y:"spirit",d:"渴望與喜愛的人事物。"},
  {k:"necessity",n:"必然點",x:"fortune",y:"mercury",d:"限制、不得不面對的處境與掙扎。"},
  {k:"courage",n:"勇氣點",x:"fortune",y:"mars",d:"膽識、魄力，也包含衝動與冒險。"},
  {k:"victory",n:"勝利點",x:"jupiter",y:"spirit",d:"信念、成就與得到支持的領域。"},
  {k:"nemesis",n:"報應點",x:"fortune",y:"saturn",d:"潛藏的壓力、阻礙與要承擔的後果。"},
  {k:"father",n:"父親點",x:"saturn",y:"sun",d:"與父親、權威人物的關係。"},
  {k:"mother",n:"母親點",x:"moon",y:"venus",d:"與母親、照顧者的關係。"}
];
/* src：{asc, isDay, sun, moon, mercury, venus, mars, jupiter, saturn}（黃經）；opt.ptolemy：幸運點與精神點夜盤不反轉 */
function lots(src,opt){
  opt=opt||{};var v={}, out=[];
  Object.keys(src).forEach(function(k){v[k]=src[k]});
  LOTS.forEach(function(L){
    var rev=!src.isDay&&!(opt.ptolemy&&(L.k==="fortune"||L.k==="spirit"));
    var x=rev?L.y:L.x, y=rev?L.x:L.y, lon=norm(src.asc+v[x]-v[y]);
    v[L.k]=lon;
    out.push({key:L.k,name:L.n,lon:lon,sign:Math.floor(lon/30),deg:lon%30,formula:"上升＋"+nameOf2(x)+"－"+nameOf2(y),reversed:rev,desc:L.d});
  });
  return out;
}
function nameOf2(k){var L=LOTS.filter(function(x){return x.k===k})[0];return L?L.n:nameOf(k)}
function lotSource(ch){var s={asc:ch.asc,isDay:ch.isDay};ch.planets.forEach(function(p){s[p.key]=p.lon});return s}

/* ---------- 恆星 ---------- */
/* J2000 赤經（時）、赤緯（度）、視星等；取自依巴谷星表常用值。黃經用 astronomy-engine 的 J2000→真黃道（含歲差、章動）旋轉換算；未計自行 */
var STARS=[["畢宿五","Aldebaran",4.598678,16.509306,0.85],["參宿七","Rigel",5.242297,-8.201639,0.13],["五車二","Capella",5.278156,45.998000,0.08],
  ["參宿四","Betelgeuse",5.919531,7.407056,0.45],["天狼星","Sirius",6.752478,-16.716117,-1.46],["老人星","Canopus",6.399197,-52.695667,-0.74],
  ["北河二","Castor",7.576631,31.888278,1.58],["北河三","Pollux",7.755264,28.026194,1.14],["南河三","Procyon",7.655033,5.225000,0.34],
  ["軒轅十四","Regulus",10.139531,11.967222,1.35],["五帝座一","Denebola",11.817661,14.572056,2.13],["角宿一","Spica",13.419883,-11.161333,0.97],
  ["大角星","Arcturus",14.261019,19.182417,-0.05],["心宿二","Antares",16.490128,-26.432000,1.06],["織女星","Vega",18.615650,38.783694,0.03],
  ["河鼓二（牛郎）","Altair",19.846389,8.868333,0.76],["天津四","Deneb",20.690528,45.280278,1.25],["北落師門","Fomalhaut",22.960847,-29.622250,1.16],
  ["室宿一","Markab",23.079347,15.205278,2.49],["壁宿二","Alpheratz",0.139794,29.090444,2.06],["水委一","Achernar",1.628569,-57.236750,0.46],
  ["大陵五","Algol",3.136147,40.955639,2.1],["昴宿六","Alcyone",3.791411,24.105139,2.87]];
function fixedStars(ms){
  var Ast=lib(), t=timeOf(ms), rot=Ast.Rotation_EQJ_ECT(t);
  return STARS.map(function(s){
    var v=Ast.VectorFromSphere({lat:s[3],lon:s[2]*15,dist:1},t), e=Ast.SphereFromVector(Ast.RotateVector(rot,v)), lon=norm(e.lon);
    return {name:s[0],en:s[1],mag:s[4],lon:lon,lat:e.lat,sign:Math.floor(lon/30),deg:lon%30};
  });
}
/* 星體與點（行星、軸點）黃經差在 orb 度內的合相 */
function starContacts(stars,pts,orb){
  orb=orb==null?1:orb;var out=[];
  stars.forEach(function(s){pts.forEach(function(p){var d=Math.abs(wrap180(s.lon-p.lon));if(d<=orb)out.push({star:s.name,en:s.en,point:p.key,pointName:p.name,orb:d})})});
  return out.sort(function(a,b){return a.orb-b.orb});
}

/* ---------- 推運 ---------- */
function ageYears(birthMs,targetMs){return (targetMs-birthMs)/(TROP_YEAR*DAY)}
/* 次限推運：出生後第 N 天的天象對應人生第 N 年。軸點用太陽弧（sa，天頂加太陽弧）或 Naibod（天頂赤經每年 0.98565°） */
function secondary(natal,targetMs,opt){
  opt=opt||{};var age=ageYears(natal.ms,targetMs), pms=natal.ms+age*DAY, pl=positions(pms,opt);
  var arc=norm(pl[0].lon-natal.planets[0].lon), res={age:age,progMs:pms,planets:pl,arc:arc,asc:null,mc:null};
  if(natal.asc!=null){
    var ramc=opt.angles==="naibod"?norm(natal.ramc+age*0.98564733):lonToRa(norm(natal.mc+arc),natal.eps);
    res.mc=raToLon(ramc,natal.eps);res.asc=ascFromRamc(ramc,natal.lat,natal.eps);res.ramc=ramc;
    res.cusps=houses(opt.hs||"P",ramc,natal.lat,natal.eps).cusps;
    pl.forEach(function(p){p.house=houseOf(p.lon,natal.cusps)});
  }
  return res;
}
/* 太陽弧推運：本命所有點一起加上「推運太陽－本命太陽」的弧度 */
function solarArc(natal,targetMs,opt){
  var sp=secondary(natal,targetMs,{node:true,angles:"sa"}), arc=sp.arc;
  var pl=natal.planets.map(function(p){var lon=norm(p.lon+arc);return {key:p.key,name:p.name,sym:p.sym,lon:lon,speed:0,retro:false,sign:Math.floor(lon/30),deg:lon%30,house:natal.cusps?houseOf(lon,natal.cusps):null}});
  return {age:sp.age,arc:arc,planets:pl,asc:natal.asc==null?null:norm(natal.asc+arc),mc:natal.mc==null?null:norm(natal.mc+arc)};
}

/* ---------- 返照（二分搜尋精確時刻） ---------- */
/* f 在 [a,b] 兩端異號；tol 為毫秒 */
function bisect(f,a,b,tol){
  var fa=f(a), fb=f(b);if(fa===0)return a;if(fb===0)return b;
  if((fa<0)===(fb<0))return null;
  tol=tol||1;
  for(var i=0;i<200&&b-a>tol;i++){var m=(a+b)/2, fm=f(m);if(fm===0)return m;if((fm<0)===(fa<0)){a=m;fa=fm}else{b=m}}
  return (a+b)/2;
}
function sunLonMs(ms){return norm(lib().SunPosition(timeOf(ms)).elon)}
function moonLonMs(ms){return norm(lib().EclipticGeoMoon(timeOf(ms)).lon)}
/* 太陽回到本命太陽黃經的時刻（year 那一年、生日前後 ±5 天內） */
function solarReturn(natal,year){
  var target=natal.planets[0].lon, b=new Date(natal.ms), guess=Date.UTC(year,b.getUTCMonth(),b.getUTCDate(),b.getUTCHours(),b.getUTCMinutes());
  var f=function(ms){return wrap180(sunLonMs(ms)-target)};
  return bisect(f,guess-5*DAY,guess+5*DAY,1);
}
/* 月亮回到本命月亮黃經的所有時刻（UTC 的 year 年 month 月內；一個月可能 1～2 次） */
function lunarReturns(natal,year,month){
  var target=natal.planets[1].lon, start=Date.UTC(year,month-1,1), end=Date.UTC(year,month,1), step=DAY/4, out=[];
  var f=function(ms){return wrap180(moonLonMs(ms)-target)};
  var t0=start, f0=f(t0);
  while(t0<end){
    var t1=Math.min(t0+step,end), f1=f(t1);
    if(f0<0&&f1>=0&&f1-f0<90){var r=bisect(f,t0,t1,1);if(r!=null&&r>=start&&r<end)out.push(r)}
    t0=t1;f0=f1;
  }
  return out;
}

/* ---------- 時間主星 ---------- */
/* 小限：每過一歲，從上升星座往後推一個星座；該星座的古典主星是當年的年主星 */
function profections(natal,untilAge){
  var s0=Math.floor(natal.asc/30), b=new Date(natal.ms), out=[];
  for(var age=0;age<=untilAge;age++){
    var st=new Date(natal.ms);st.setUTCFullYear(b.getUTCFullYear()+age);
    var en=new Date(natal.ms);en.setUTCFullYear(b.getUTCFullYear()+age+1);
    var sign=(s0+age)%12;
    out.push({age:age,house:age%12+1,sign:sign,lord:RULERS.classical[sign],start:st.getTime(),end:en.getTime()});
  }
  return out;
}
var CHALDEAN=["saturn","jupiter","mars","sun","venus","mercury","moon"];
var FIRDARIA={day:[["sun",10],["venus",8],["mercury",13],["moon",9],["saturn",11],["jupiter",12],["mars",7],["node",3],["snode",2]],
  night:[["moon",9],["saturn",11],["jupiter",12],["mars",7],["sun",10],["venus",8],["mercury",13],["node",3],["snode",2]],
  /* 波納提（Bonatti）版：夜盤把交點放在火星之後 */
  nightBonatti:[["moon",9],["saturn",11],["jupiter",12],["mars",7],["node",3],["snode",2],["sun",10],["venus",8],["mercury",13]]};
/* 法達：主期依日夜盤順序，總長 75 年；七顆行星的主期再平分為 7 個子期，從主期主星起依迦勒底順序輪替；交點沒有子期 */
function firdaria(birthMs,isDay,opt){
  opt=opt||{};var seq=isDay?FIRDARIA.day:(opt.bonatti?FIRDARIA.nightBonatti:FIRDARIA.night), yd=(opt.yearDays||365.25)*DAY, cycles=opt.cycles||1, out=[], t=birthMs;
  for(var c=0;c<cycles;c++)seq.forEach(function(x){
    var len=x[1]*yd, subs=[];
    var ci=CHALDEAN.indexOf(x[0]);
    if(ci>=0)for(var j=0;j<7;j++){var sl=CHALDEAN[(ci+j)%7];subs.push({lord:sl,name:nameOf(sl),start:t+j*len/7,end:t+(j+1)*len/7,years:x[1]/7})}
    out.push({lord:x[0],name:nameOf(x[0]),years:x[1],start:t,end:t+len,subs:subs,cycle:c+1});
    t+=len;
  });
  return out;
}
/* 黃道釋放：各星座的期間年數（以星座主星的「小年」為準；摩羯 27、水瓶 30） */
var ZR_YEARS=[15,8,20,25,19,20,8,15,12,27,30,12];
/* 子期：從母期星座起依序輪替；12 個星座走完一輪仍未結束時，不回到起點，改跳到起點對面的星座（loosing of the bond，解除束縛） */
function zrSub(parentSign,start,end,unitMs,lotSign){
  var out=[], s=parentSign, t=start, n=0, loosed=false, lbNext=false;
  while(t<end-1){
    var len=ZR_YEARS[s]*unitMs, e=Math.min(t+len,end);
    out.push({sign:s,start:t,end:e,units:ZR_YEARS[s],truncated:e<t+len-1,lb:lbNext,rel:(s-lotSign+12)%12});
    lbNext=false;t+=len;n++;s=(s+1)%12;
    if(n===12&&!loosed){s=(parentSign+6)%12;loosed=true;lbNext=true}
  }
  return out;
}
/* lotSign：起算的點所在星座（幸運點或精神點）；fortuneSign：判斷高峰期用（與幸運點成角宮的星座）。
 * opt.yearDays：一年天數（瓦倫斯原法 360 天，L2 一單位 30 天）；opt.untilYears：列到幾歲 */
function zodiacalReleasing(lotSign,birthMs,opt){
  opt=opt||{};var yd=(opt.yearDays||360)*DAY, until=birthMs+(opt.untilYears||100)*TROP_YEAR*DAY, fs=opt.fortuneSign==null?lotSign:opt.fortuneSign;
  var out=[], s=lotSign, t=birthMs;
  while(t<until){
    var len=ZR_YEARS[s]*yd;
    out.push({sign:s,years:ZR_YEARS[s],start:t,end:t+len,rel:(s-fs+12)%12,subs:zrSub(s,t,t+len,yd/12,fs)});
    t+=len;s=(s+1)%12;
  }
  return out;
}

/* ---------- 關係盤 ---------- */
/* 比較盤：A 的點與 B 的點互相形成的相位，並列出 B 的行星落在 A 的哪一宮 */
function synastry(a,b,opt){
  opt=opt||{};
  /* 兩張都是固定的盤，沒有入相／出相之分，速度設為 0 */
  var still=function(p){p.speed=0;return p}, pa=points(a,{node:opt.node}).map(still), pb=points(b,{node:opt.node}).map(still);
  return {aspects:aspects(pa,pb,{scale:opt.scale||0.75}),
    bInA:a.cusps?b.planets.map(function(p){return {key:p.key,name:p.name,sym:p.sym,house:houseOf(p.lon,a.cusps)}}):null,
    aInB:b.cusps?a.planets.map(function(p){return {key:p.key,name:p.name,sym:p.sym,house:houseOf(p.lon,b.cusps)}}):null};
}
/* 組合盤（中點法）：每顆行星取兩人位置的較近中點；天頂取中點，上升由組合天頂配合兩人緯度平均推得 */
function composite(a,b,opt){
  opt=opt||{};
  var pl=a.planets.map(function(p,i){var q=b.planets[i], lon=midpoint(p.lon,q.lon);return {key:p.key,name:p.name,sym:p.sym,lon:lon,speed:0,retro:false,sign:Math.floor(lon/30),deg:lon%30}});
  var ch={planets:pl,asc:null,mc:null,cusps:null,noTime:a.asc==null||b.asc==null};
  if(!ch.noTime){
    var eps=(a.eps+b.eps)/2, lat=(a.lat+b.lat)/2, mc=midpoint(a.mc,b.mc), ramc=lonToRa(mc,eps), H=houses(opt.hs||"P",ramc,lat,eps);
    ch.mc=H.mc;ch.asc=H.asc;ch.cusps=H.cusps;ch.lat=lat;ch.eps=eps;ch.ramc=ramc;ch.houseSystem=H.system;
    pl.forEach(function(p){p.house=houseOf(p.lon,H.cusps)});
  }
  return ch;
}

FT.astro2={use:function(a){A=a},RANGE:RANGE,inRange:inRange,norm:norm,wrap180:wrap180,midpoint:midpoint,BODIES:BODIES,nameOf:nameOf,symOf:symOf,
  positions:positions,meanNode:meanNode,angles:angles,ascFromRamc:ascFromRamc,raToLon:raToLon,lonToRa:lonToRa,HOUSE_SYSTEMS:HOUSE_SYSTEMS,houses:houses,houseOf:houseOf,
  kochCusps:kochCusps,isDayChart:isDayChart,RULERS:RULERS,rulersOf:rulersOf,houseRulers:houseRulers,chart:chart,points:points,ASPECTS:ASPECTS,aspects:aspects,
  LOTS:LOTS,lots:lots,lotSource:lotSource,STARS:STARS,fixedStars:fixedStars,starContacts:starContacts,TROP_YEAR:TROP_YEAR,ageYears:ageYears,secondary:secondary,solarArc:solarArc,
  bisect:bisect,sunLon:sunLonMs,moonLon:moonLonMs,solarReturn:solarReturn,lunarReturns:lunarReturns,profections:profections,CHALDEAN:CHALDEAN,FIRDARIA:FIRDARIA,firdaria:firdaria,
  ZR_YEARS:ZR_YEARS,zodiacalReleasing:zodiacalReleasing,synastry:synastry,composite:composite};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
