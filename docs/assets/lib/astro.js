/* 西洋占星：太陽星座、本命盤（行星位置、上升、天頂、整宮制宮位、相位）、星座配對與每日運勢。行星位置由 astronomy-engine 計算 */
(function(g){
var FT=g.FT=g.FT||{};
var C=FT.core;
var A=null;
function lib(){if(!A&&g.Astronomy)A=g.Astronomy;if(!A)throw new Error("星曆元件尚未載入");return A}
var SIGNS=[{k:"aries",n:"牡羊座",s:"♈\uFE0E",el:"火",mode:"本位",kw:"衝勁、開創、直接"},{k:"taurus",n:"金牛座",s:"♉\uFE0E",el:"土",mode:"固定",kw:"穩定、感官、務實"},
  {k:"gemini",n:"雙子座",s:"♊\uFE0E",el:"風",mode:"變動",kw:"好奇、溝通、靈活"},{k:"cancer",n:"巨蟹座",s:"♋\uFE0E",el:"水",mode:"本位",kw:"照顧、情感、安全感"},
  {k:"leo",n:"獅子座",s:"♌\uFE0E",el:"火",mode:"固定",kw:"自信、表現、熱情"},{k:"virgo",n:"處女座",s:"♍\uFE0E",el:"土",mode:"變動",kw:"細心、分析、服務"},
  {k:"libra",n:"天秤座",s:"♎\uFE0E",el:"風",mode:"本位",kw:"平衡、美感、關係"},{k:"scorpio",n:"天蠍座",s:"♏\uFE0E",el:"水",mode:"固定",kw:"深度、洞察、執著"},
  {k:"sagittarius",n:"射手座",s:"♐\uFE0E",el:"火",mode:"變動",kw:"自由、探索、樂觀"},{k:"capricorn",n:"摩羯座",s:"♑\uFE0E",el:"土",mode:"本位",kw:"目標、紀律、責任"},
  {k:"aquarius",n:"水瓶座",s:"♒\uFE0E",el:"風",mode:"固定",kw:"獨立、創新、群體"},{k:"pisces",n:"雙魚座",s:"♓\uFE0E",el:"水",mode:"變動",kw:"想像、同理、直覺"}];
/* 太陽星座的日期邊界（每年會差一天，精確請用本命盤） */
var EDGES=[[1,20,10],[2,19,11],[3,21,0],[4,20,1],[5,21,2],[6,21,3],[7,23,4],[8,23,5],[9,23,6],[10,23,7],[11,22,8],[12,22,9]];
function sunSign(m,d){var e=EDGES[m-1];return SIGNS[d>=e[1]?e[2]:(e[2]+11)%12]}
var PLANETS=[{b:"Sun",n:"太陽",s:"☉\uFE0E",kw:"核心自我與生命力"},{b:"Moon",n:"月亮",s:"☽\uFE0E",kw:"情緒與安全感"},{b:"Mercury",n:"水星",s:"☿\uFE0E",kw:"思考與溝通"},
  {b:"Venus",n:"金星",s:"♀\uFE0E",kw:"愛情、品味與價值"},{b:"Mars",n:"火星",s:"♂\uFE0E",kw:"行動力與慾望"},{b:"Jupiter",n:"木星",s:"♃\uFE0E",kw:"成長與幸運"},
  {b:"Saturn",n:"土星",s:"♄\uFE0E",kw:"責任、限制與考驗"},{b:"Uranus",n:"天王星",s:"♅\uFE0E",kw:"突破與變革"},{b:"Neptune",n:"海王星",s:"♆\uFE0E",kw:"夢想與靈性"},{b:"Pluto",n:"冥王星",s:"♇\uFE0E",kw:"轉化與深層力量"}];
var HOUSES=["自我與外在形象","金錢與價值觀","學習、溝通與手足","家庭與內心根基","戀愛、創作與娛樂","工作、健康與日常","伴侶與合作","共享資源與深層連結","遠行、信仰與高等教育","事業與社會地位","朋友、社群與願景","潛意識、獨處與療癒"];
var ASPECTS=[{n:"合相",a:0,orb:8,tone:"融合"},{n:"六分相",a:60,orb:5,tone:"順暢"},{n:"四分相",a:90,orb:7,tone:"張力"},{n:"三分相",a:120,orb:7,tone:"和諧"},{n:"對分相",a:180,orb:8,tone:"拉扯"}];
function norm(x){return ((x%360)+360)%360}
function lonOf(body,time){var Ast=lib();if(body==="Sun")return Ast.SunPosition(time).elon;if(body==="Moon")return Ast.EclipticGeoMoon(time).lon;return Ast.Ecliptic(Ast.GeoVector(body,time,true)).elon}
/* n：birth.normalize 的結果（需要 utcMs、lat、lon、noTime） */
function natal(n){
  var Ast=lib(), date=new Date(n.utcMs), time=Ast.MakeTime(date);
  var pl=PLANETS.map(function(p){
    var lon=norm(lonOf(p.b,time)), lon2=norm(lonOf(p.b,Ast.MakeTime(new Date(n.utcMs+86400000))));
    var retro=p.b!=="Sun"&&p.b!=="Moon"&&norm(lon2-lon+180)-180<0;
    return {key:p.b,name:p.n,sym:p.s,kw:p.kw,lon:lon,sign:SIGNS[Math.floor(lon/30)],deg:lon%30,retro:retro};
  });
  var asc=null,mc=null;
  if(!n.noTime){
    var gst=Ast.SiderealTime(time), ramc=norm((gst*15)+n.lon)*Math.PI/180, eps=23.4392911*Math.PI/180, lat=n.lat*Math.PI/180;
    asc=norm(Math.atan2(Math.cos(ramc),-(Math.sin(ramc)*Math.cos(eps)+Math.tan(lat)*Math.sin(eps)))*180/Math.PI);
    mc=norm(Math.atan2(Math.sin(ramc),Math.cos(ramc)*Math.cos(eps))*180/Math.PI);
    var ascSign=Math.floor(asc/30);
    pl.forEach(function(p){p.house=((Math.floor(p.lon/30)-ascSign+12)%12)+1});
  }
  var aspects=[];
  for(var i=0;i<pl.length;i++)for(var j=i+1;j<pl.length;j++){
    var d=Math.abs(norm(pl[i].lon-pl[j].lon+180)-180);
    ASPECTS.forEach(function(a){var orb=Math.abs(d-a.a);if(orb<=a.orb)aspects.push({a:pl[i].name,b:pl[j].name,type:a.n,tone:a.tone,orb:Math.round(orb*10)/10})});
  }
  aspects.sort(function(x,y){return x.orb-y.orb});
  var el={火:0,土:0,風:0,水:0}, mode={本位:0,固定:0,變動:0};
  pl.forEach(function(p,i){var w=i<2?2:1;el[p.sign.el]+=w;mode[p.sign.mode]+=w});
  return {planets:pl,asc:asc==null?null:{lon:asc,sign:SIGNS[Math.floor(asc/30)],deg:asc%30},mc:mc==null?null:{lon:mc,sign:SIGNS[Math.floor(mc/30)],deg:mc%30},
    aspects:aspects,elements:el,modes:mode};
}
function describe(p){
  var s=p.name+"在"+p.sign.n+"："+p.kw+"帶有"+p.sign.kw+"的色彩";
  if(p.house)s+="，主要表現在第 "+p.house+" 宮（"+HOUSES[p.house-1]+"）";
  if(p.retro)s+="；逆行，這股能量較向內、需要時間成熟";
  return s+"。";
}
/* 星座配對：同元素最合拍；火風、土水互補；其他需要磨合 */
function signMatch(a,b){
  var A1=SIGNS.indexOf(a), B1=SIGNS.indexOf(b), dist=Math.min((A1-B1+12)%12,(B1-A1+12)%12);
  var table={0:[85,"同星座：太懂彼此，也容易放大同樣的缺點。"],1:[55,"相鄰星座：個性差異大，但能學到對方的長處。"],2:[80,"六分相位：互相欣賞、相處輕鬆，像朋友般的伴侶。"],
    3:[50,"四分相位：火花多也摩擦多，需要練習溝通。"],4:[90,"三分相位：同元素，價值觀相近、默契十足。"],5:[60,"十二分之五：需要不斷調整，學會包容差異。"],6:[75,"對宮：互相吸引、互補，但要找到平衡點。"]};
  var t=table[dist];return {score:t[0],text:t[1],a:a.n,b:b.n,elements:a.el+"×"+b.el};
}
/* 每日星座運勢：以「日期＋星座」為種子，從句庫挑句子並給分。屬娛樂性質 */
function daily(signKey,date,tips){
  var rng=C.seeded("zodiac|"+signKey+"|"+C.ymd(date)), cats=["general","love","career","money","health"], out={stars:{},text:{}};
  cats.forEach(function(c){out.stars[c]=1+Math.floor(rng()*5);var list=(tips&&tips[c])||[];out.text[c]=list.length?list[Math.floor(rng()*list.length)]:""});
  out.luckyNumber=1+Math.floor(rng()*9);out.luckyColor=["紅","橙","黃","綠","藍","紫","白","金","銀","粉"][Math.floor(rng()*10)];
  out.bestMatch=SIGNS[Math.floor(rng()*12)].n;
  return out;
}
FT.astro={use:function(a){A=a},SIGNS:SIGNS,PLANETS:PLANETS,HOUSES:HOUSES,sunSign:sunSign,natal:natal,describe:describe,signMatch:signMatch,daily:daily};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
