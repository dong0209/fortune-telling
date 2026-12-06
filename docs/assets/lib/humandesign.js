/* 人類圖：閘門輪、通道、中心定義、類型、內在權威、人生角色、定義、輪迴交叉與時間層。
 * 行星位置由 astronomy-engine 計算（FT.humandesign.use(Astronomy) 注入；瀏覽器自動抓 window.Astronomy）。
 * 結構表（閘門順序、中心、通道）都在本檔，不依賴解說資料檔。 */
(function(g){
var FT=g.FT=g.FT||{};
var A=null;
function lib(){if(!A&&g.Astronomy)A=g.Astronomy;if(!A)throw new Error("星曆元件尚未載入");return A}
function norm(x){x=x%360;return x<0?x+360:x}
function wrap180(x){x=norm(x);return x>=180?x-360:x}
var DAY=86400000;

/* ---------- 閘門輪：41 號閘門起於水瓶 2°00'00"（回歸黃經 302°），每閘 5°37'30"，每爻 0°56'15" ---------- */
var WHEEL=[41,19,13,49,30,55,37,63,22,36,25,17,21,51,42,3,27,24,2,23,8,20,16,35,45,12,15,52,39,53,62,56,
  31,33,7,4,29,59,40,64,47,6,46,18,48,57,32,50,28,44,1,43,14,34,9,5,26,11,10,58,38,54,61,60];
var WHEEL_START=302, GATE_W=5.625, LINE_W=0.9375;
function gateOf(lon){
  var x=norm(lon-WHEEL_START), i=Math.floor(x/GATE_W);if(i>63)i=63;
  var rem=x-i*GATE_W, line=Math.floor(rem/LINE_W)+1;if(line>6)line=6;
  return {gate:WHEEL[i],line:line,lon:norm(lon),inGate:rem};
}
function gateStart(gate){var i=WHEEL.indexOf(gate);return i<0?null:norm(WHEEL_START+i*GATE_W)}

/* ---------- 九個中心與所屬閘門 ---------- */
var CENTERS=[
  {k:"head",n:"頭頂中心",short:"頭頂",gates:[64,61,63],motor:false},
  {k:"ajna",n:"邏輯中心",short:"邏輯",gates:[47,24,4,17,43,11],motor:false},
  {k:"throat",n:"喉嚨中心",short:"喉嚨",gates:[62,23,56,35,12,45,33,8,31,20,16],motor:false},
  {k:"g",n:"G 中心（自我）",short:"G",gates:[7,1,13,10,25,46,2,15],motor:false},
  {k:"heart",n:"意志力中心（心）",short:"意志力",gates:[21,40,26,51],motor:true},
  {k:"sacral",n:"薦骨中心",short:"薦骨",gates:[34,5,14,29,59,9,3,42,27],motor:true},
  {k:"spleen",n:"直覺中心（脾）",short:"直覺",gates:[48,57,44,50,32,28,18],motor:false},
  {k:"solar",n:"情緒中心（太陽神經叢）",short:"情緒",gates:[6,37,22,36,30,55,49],motor:true},
  {k:"root",n:"根部中心",short:"根部",gates:[53,60,52,19,39,41,58,38,54],motor:true}
];
var CENTER_OF={};CENTERS.forEach(function(c){c.gates.forEach(function(x){CENTER_OF[x]=c.k})});
function centerName(k){for(var i=0;i<CENTERS.length;i++)if(CENTERS[i].k===k)return CENTERS[i].n;return k}

/* ---------- 36 條通道 ---------- */
var CHANNEL_PAIRS=[[64,47],[61,24],[63,4],[17,62],[43,23],[11,56],[7,31],[1,8],[13,33],[10,20],[21,45],[20,34],[12,22],[35,36],
  [16,48],[20,57],[25,51],[5,15],[2,14],[29,46],[10,34],[10,57],[26,44],[37,40],[6,59],[27,50],[34,57],[42,53],[3,60],[9,52],
  [19,49],[39,55],[30,41],[18,58],[28,38],[32,54]];
var CHANNELS=CHANNEL_PAIRS.map(function(p){var a=Math.min(p[0],p[1]),b=Math.max(p[0],p[1]);
  return {key:a+"-"+b,a:a,b:b,ca:CENTER_OF[a],cb:CENTER_OF[b]}});

var TYPES={
  manifestor:{n:"顯示者",strategy:"告知後再行動",signature:"平靜",notSelf:"憤怒"},
  generator:{n:"生產者",strategy:"等待回應",signature:"滿足",notSelf:"挫折"},
  mg:{n:"顯示生產者",strategy:"等待回應，回應後告知",signature:"滿足",notSelf:"挫折與憤怒"},
  projector:{n:"投射者",strategy:"等待邀請",signature:"成功",notSelf:"苦澀"},
  reflector:{n:"反映者",strategy:"等待一個月亮週期（約 28 天）",signature:"驚喜",notSelf:"失望"}
};
var AUTHORITIES={
  emotional:"情緒權威",sacral:"薦骨權威",splenic:"直覺權威（脾）",egoManifested:"意志力權威（顯示型）",
  egoProjected:"意志力權威（投射型）",selfProjected:"自我投射權威（G 中心）",mental:"環境權威（無內在權威，心智型投射者）",lunar:"月亮週期（反映者）"
};
var DEFINITIONS={0:"無定義",1:"一分人",2:"二分人",3:"三分人",4:"四分人"};

/* gates：閘門號碼陣列（任何來源的啟動都算）。回傳通道、中心定義、類型、權威、定義 */
function analyze(gates){
  var on={};(gates||[]).forEach(function(x){on[+x]=true});
  var channels=CHANNELS.filter(function(c){return on[c.a]&&on[c.b]});
  var defined={};channels.forEach(function(c){defined[c.ca]=true;defined[c.cb]=true});
  var adj={};CENTERS.forEach(function(c){adj[c.k]=[]});
  channels.forEach(function(c){adj[c.ca].push(c.cb);adj[c.cb].push(c.ca)});
  function reach(start){var seen={},q=[start];seen[start]=true;while(q.length){var x=q.shift();adj[x].forEach(function(y){if(!seen[y]){seen[y]=true;q.push(y)}})}return seen}
  /* 定義：被定義中心之間的連通塊數 */
  var comp=[],done={};
  CENTERS.forEach(function(c){if(!defined[c.k]||done[c.k])return;var r=reach(c.k), grp=[];Object.keys(r).forEach(function(k){done[k]=true;grp.push(k)});comp.push(grp)});
  var throatReach=defined.throat?reach("throat"):{};
  var motorToThroat=["sacral","solar","heart","root"].some(function(m){return throatReach[m]});
  var type;
  if(!channels.length)type="reflector";
  else if(defined.sacral)type=motorToThroat?"mg":"generator";
  else type=["solar","heart","root"].some(function(m){return throatReach[m]})?"manifestor":"projector";
  var auth;
  if(type==="reflector")auth="lunar";
  else if(defined.solar)auth="emotional";
  else if(defined.sacral)auth="sacral";
  else if(defined.spleen)auth="splenic";
  else if(defined.heart)auth=type==="manifestor"?"egoManifested":"egoProjected";
  else if(defined.g&&throatReach.g)auth="selfProjected";
  else auth="mental";
  var n=Math.min(comp.length,4);
  return {channels:channels,defined:defined,components:comp,definition:n,definitionName:DEFINITIONS[n],
    type:type,typeInfo:TYPES[type],authority:auth,authorityName:AUTHORITIES[auth],motorToThroat:motorToThroat};
}

/* 人生角色 → 輪迴交叉角度 */
function crossAngle(pLine,dLine){
  var k=pLine+"/"+dLine;
  if(k==="4/1")return {k:"juxta",n:"並列交叉"};
  if(pLine===5||pLine===6)return {k:"left",n:"左角度交叉"};
  return {k:"right",n:"右角度交叉"};
}
var PROFILE_NAMES={1:"研究者",2:"隱士",3:"烈士",4:"機會主義者",5:"異端者",6:"人生典範"};

/* ---------- 天體位置 ---------- */
var BODIES=[{k:"sun",n:"太陽",s:"☉︎"},{k:"earth",n:"地球",s:"⊕︎"},{k:"moon",n:"月亮",s:"☽︎"},{k:"nnode",n:"北交點",s:"☊︎"},
  {k:"snode",n:"南交點",s:"☋︎"},{k:"mercury",n:"水星",s:"☿︎",b:"Mercury"},{k:"venus",n:"金星",s:"♀︎",b:"Venus"},{k:"mars",n:"火星",s:"♂︎",b:"Mars"},
  {k:"jupiter",n:"木星",s:"♃︎",b:"Jupiter"},{k:"saturn",n:"土星",s:"♄︎",b:"Saturn"},{k:"uranus",n:"天王星",s:"♅︎",b:"Uranus"},
  {k:"neptune",n:"海王星",s:"♆︎",b:"Neptune"},{k:"pluto",n:"冥王星",s:"♇︎",b:"Pluto"}];
function T2000(ms){return (ms-Date.UTC(2000,0,1,12))/DAY/36525}
/* 月交點：平均（Meeus《天文算法》式 47.7）；真交點用月球瞬時軌道（位置 × 速度）求升交點 */
function meanNode(ms){var T=T2000(ms);return norm(125.04452-1934.136261*T+0.0020708*T*T+T*T*T/450000)}
function trueNode(ms){
  var Ast=lib(), s=Ast.GeoMoonState(new Date(ms));
  var hx=s.y*s.vz-s.z*s.vy, hy=s.z*s.vx-s.x*s.vz, hz=s.x*s.vy-s.y*s.vx;
  return norm(Ast.Ecliptic(new Ast.Vector(hx,hy,hz,s.t)).elon+90);
}
function sunLon(ms){return norm(lib().SunPosition(new Date(ms)).elon)}
function bodyLon(key,ms,opt){
  var Ast=lib(), d=new Date(ms);
  if(key==="sun")return sunLon(ms);
  if(key==="earth")return norm(sunLon(ms)+180);
  if(key==="moon")return norm(Ast.EclipticGeoMoon(d).lon);
  if(key==="nnode"||key==="snode"){var nn=opt&&opt.node==="mean"?meanNode(ms):trueNode(ms);return key==="nnode"?nn:norm(nn+180)}
  if(key==="chiron")return chironLon(ms);
  var b=null;BODIES.forEach(function(x){if(x.k===key)b=x.b});
  return norm(Ast.Ecliptic(Ast.GeoVector(b||key,d,true)).elon);
}
function positions(ms,opt){
  return BODIES.map(function(b){var lon=bodyLon(b.k,ms,opt), gl=gateOf(lon);
    return {k:b.k,n:b.n,s:b.s,lon:lon,gate:gl.gate,line:gl.line}});
}
/* 設計時刻：太陽黃經比出生時少 88° 的時刻（二分搜尋到 1 秒內） */
function designTime(ms){
  var target=norm(sunLon(ms)-88), lo=ms-96*DAY, hi=ms-80*DAY;
  for(var i=0;i<80&&hi-lo>500;i++){var mid=(lo+hi)/2;if(wrap180(sunLon(mid)-target)<0)lo=mid;else hi=mid}
  return Math.round((lo+hi)/2);
}
/* 一般搜尋：在 [from,to] 內找第一次 lonFn(t) 經過 target 的時刻（步進後二分） */
function findCrossing(lonFn,target,from,to,stepDays){
  var step=(stepDays||2)*DAY, t0=from, f0=wrap180(lonFn(t0)-target);
  for(var t=from+step;t<=to+step;t+=step){
    var t1=Math.min(t,to), f1=wrap180(lonFn(t1)-target);
    if(f0===0)return t0;
    if((f0<0&&f1>=0)||(f0>0&&f1<=0)){
      if(Math.abs(f0-f1)<90){var lo=t0,hi=t1,flo=f0;
        for(var i=0;i<60&&hi-lo>1000;i++){var mid=(lo+hi)/2,fm=wrap180(lonFn(mid)-target);if((flo<0&&fm<0)||(flo>0&&fm>0)){lo=mid;flo=fm}else hi=mid}
        return Math.round((lo+hi)/2)}
    }
    if(t1>=to)break;t0=t1;f0=f1;
  }
  return null;
}
/* 凱龍星：astronomy-engine 沒有凱龍，用二體軌道估算。軌道根數取自 2060 Chiron 公開資料（曆元 JD 2459396.5，J2000 黃道）
 * a=13.70 AU、e=0.3772、i=6.9299°、Ω=209.27°、ω=339.71°、M=180.70°、週期 18523 日。只用來估回歸日期 */
var CHIRON={jd:2459396.5,a:13.70,e:0.3772,i:6.9299,node:209.27,peri:339.71,M:180.70,P:18523};
function chironLon(ms){
  var Ast=lib(), r=Math.PI/180, jd=ms/DAY+2440587.5, el=CHIRON;
  var M=norm(el.M+360*(jd-el.jd)/el.P)*r, E=M;
  for(var k=0;k<30;k++)E=E-(E-el.e*Math.sin(E)-M)/(1-el.e*Math.cos(E));
  var xv=el.a*(Math.cos(E)-el.e), yv=el.a*Math.sqrt(1-el.e*el.e)*Math.sin(E), v=Math.atan2(yv,xv), rad=Math.sqrt(xv*xv+yv*yv);
  var O=el.node*r, w=el.peri*r, inc=el.i*r, u=v+w;
  var x=rad*(Math.cos(O)*Math.cos(u)-Math.sin(O)*Math.sin(u)*Math.cos(inc)),
      y=rad*(Math.sin(O)*Math.cos(u)+Math.cos(O)*Math.sin(u)*Math.cos(inc)),
      z=rad*Math.sin(u)*Math.sin(inc);
  var ev=Ast.HelioVector(Ast.Body.Earth,new Date(ms)), eps=23.4392911*r;
  var ex=ev.x, ey=ev.y*Math.cos(eps)+ev.z*Math.sin(eps);
  return norm(Math.atan2(y-ey,x-ex)/r+1.3969713*T2000(ms));
}

/* 整張盤：ms = 出生 UTC 毫秒 */
function chart(ms,opt){
  opt=opt||{};
  var dms=designTime(ms), P=positions(ms,opt), D=positions(dms,opt);
  var act={};
  function add(list,side){list.forEach(function(x){var a=act[x.gate]=act[x.gate]||{p:false,d:false,by:[]};a[side]=true;a.by.push({side:side,k:x.k,n:x.n,line:x.line})})}
  add(P,"p");add(D,"d");
  var gates=Object.keys(act).map(Number);
  var an=analyze(gates), ps=P[0], pe=P[1], ds=D[0], de=D[1];
  var ang=crossAngle(ps.line,ds.line);
  return {ms:ms,designMs:dms,personality:P,design:D,activations:act,gates:gates,analysis:an,
    profile:{p:ps.line,d:ds.line,key:ps.line+"/"+ds.line,name:PROFILE_NAMES[ps.line]+"／"+PROFILE_NAMES[ds.line]},
    cross:{angle:ang.k,angleName:ang.n,gates:[ps.gate,pe.gate,ds.gate,de.gate],label:ps.gate+"/"+pe.gate+" | "+ds.gate+"/"+de.gate}};
}
/* 流日：某時刻的行運閘門疊到本命，列出新增通道 */
function transit(natal,ms,opt){
  var T=positions(ms,opt), tg={};T.forEach(function(x){tg[x.gate]=true});
  var all=natal.gates.concat(Object.keys(tg).map(Number));
  var an=analyze(all), had={};natal.analysis.channels.forEach(function(c){had[c.key]=true});
  return {ms:ms,positions:T,analysis:an,newChannels:an.channels.filter(function(c){return !had[c.key]}),
    newCenters:Object.keys(an.defined).filter(function(k){return !natal.analysis.defined[k]})};
}
/* 人生週期：土星回歸（約 29 歲）、天王星對分（約 40 歲）、凱龍回歸（約 50 歲） */
function cycles(ms,opt){
  var Y=365.2422*DAY, out=[];
  var sat=bodyLon("saturn",ms), ura=bodyLon("uranus",ms), chi=chironLon(ms);
  out.push({k:"saturn",n:"土星回歸",age:29,ms:findCrossing(function(t){return bodyLon("saturn",t)},sat,ms+26*Y,ms+32*Y,3),approx:false});
  out.push({k:"uranus",n:"天王星對分",age:40,ms:findCrossing(function(t){return bodyLon("uranus",t)},norm(ura+180),ms+35*Y,ms+46*Y,4),approx:false});
  out.push({k:"chiron",n:"凱龍回歸",age:50,ms:findCrossing(chironLon,chi,ms+46*Y,ms+55*Y,4),approx:true});
  return out;
}
/* 太陽回歸：指定西元年太陽回到出生黃經的時刻 */
function solarReturn(ms,year){
  var target=sunLon(ms), b=new Date(ms), guess=Date.UTC(year,b.getUTCMonth(),b.getUTCDate(),b.getUTCHours(),b.getUTCMinutes());
  return findCrossing(sunLon,target,guess-4*DAY,guess+4*DAY,0.5);
}

FT.humandesign={use:function(a){A=a},WHEEL:WHEEL,WHEEL_START:WHEEL_START,GATE_W:GATE_W,LINE_W:LINE_W,CENTERS:CENTERS,CENTER_OF:CENTER_OF,
  CHANNELS:CHANNELS,TYPES:TYPES,AUTHORITIES:AUTHORITIES,DEFINITIONS:DEFINITIONS,BODIES:BODIES,PROFILE_NAMES:PROFILE_NAMES,
  gateOf:gateOf,gateStart:gateStart,analyze:analyze,crossAngle:crossAngle,centerName:centerName,meanNode:meanNode,trueNode:trueNode,
  sunLon:sunLon,bodyLon:bodyLon,positions:positions,designTime:designTime,findCrossing:findCrossing,chironLon:chironLon,
  chart:chart,transit:transit,cycles:cycles,solarReturn:solarReturn,norm:norm,wrap180:wrap180};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
