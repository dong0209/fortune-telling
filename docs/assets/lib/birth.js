/* 生辰換算：出生地鐘錶時間 → UTC（含夏令與歷史時區）→ 真太陽時。邏輯與伺服器 engine.js 的 normInput 相同
 * 需要 CITY_DATA（assets/data/cities-geo.js，與 supabase/functions/_shared/cities.js 同一份） */
(function(g){
var FT=g.FT=g.FT||{};
function pad2(n){return String(n).padStart(2,"0")}
function zoneOffsetMin(tz,utcMs){
  var p={};new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"})
    .formatToParts(new Date(utcMs)).forEach(function(x){p[x.type]=x.value});
  return Math.round((Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute)-Math.floor(utcMs/60000)*60000)/60000);
}
function zonedToUtc(y,m,d,hh,mm,tz){
  var guess=Date.UTC(y,m-1,d,hh,mm), off=zoneOffsetMin(tz,guess), utc=guess-off*60000, off2=zoneOffsetMin(tz,utc);
  if(off2!==off){utc=guess-off2*60000;off=off2}
  return {utc:utc,off:off};
}
function eotMinutes(utcMs){
  var dt=new Date(utcMs), N=Math.floor((utcMs-Date.UTC(dt.getUTCFullYear(),0,0))/86400000), B=2*Math.PI*(N-81)/365;
  return 9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
}
/* p：{date:"YYYY-MM-DD", time:"HH:MM"|null, noTime, gender, city(編號), solar(預設 true), name} */
function normalize(p,cities){
  cities=cities||g.CITY_DATA;
  if(!p||!p.date)throw new Error("請先輸入出生日期");
  var a=String(p.date).split("-").map(Number), y=a[0], m=a[1], d=a[2];
  if(!(y>=1900&&y<=2100&&m>=1&&m<=12&&d>=1&&d<=31))throw new Error("出生日期需介於 1900 到 2100 年之間");
  if(new Date(y,m-1,d).getMonth()!==m-1)throw new Error("出生日期不存在");
  var noTime=!!p.noTime||!p.time, t=String(p.time||"12:00").split(":").map(Number), hh=noTime?12:t[0], mm=noTime?0:t[1];
  if(!(hh>=0&&hh<=23&&mm>=0&&mm<=59))throw new Error("出生時間格式錯誤");
  var c=(cities&&cities[+p.city])||(cities&&cities[0])||["台北",25.03,121.56,8,"Asia/Taipei"];
  var z=zonedToUtc(y,m,d,hh,mm,c[4]), solar=!noTime&&p.solar!==false, calcMs, note;
  if(noTime){calcMs=Date.UTC(y,m-1,d,12,0);note="出生時間不詳，以正午排盤，時柱與時辰相關內容僅供參考"}
  else if(solar){var eot=eotMinutes(z.utc);calcMs=z.utc+c[2]*240000+eot*60000;var k0=new Date(calcMs);
    note="真太陽時 "+pad2(k0.getUTCHours())+":"+pad2(k0.getUTCMinutes())+"（經度修正 "+Math.round(c[2]*4-c[3]*60)+" 分、均時差 "+Math.round(eot)+" 分）"}
  else{calcMs=z.utc+c[3]*3600000;note="標準時間（未做真太陽時校正）"}
  if(!noTime&&z.off!==c[3]*60)note+="；出生時當地實施夏令時間，已換算";
  var k=new Date(calcMs);
  return {y:k.getUTCFullYear(),m:k.getUTCMonth()+1,d:k.getUTCDate(),hh:k.getUTCHours(),mm:k.getUTCMinutes(),utcMs:noTime?Date.UTC(y,m-1,d,12-c[3],0):z.utc,
    noTime:noTime,gender:p.gender==="男"?"男":"女",city:c[0],lat:c[1],lon:c[2],tz:c[3],iana:c[4],note:note,name:(p.name||"").trim(),civil:{y:y,m:m,d:d,hh:hh,mm:mm}};
}
FT.birth={normalize:normalize,zonedToUtc:zonedToUtc,eotMinutes:eotMinutes,zoneOffsetMin:zoneOffsetMin};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
