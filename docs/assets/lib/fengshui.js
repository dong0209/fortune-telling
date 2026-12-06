/* 風水：八宅命卦、二十四山、羅盤讀數 */
(function(g){
var FT=g.FT=g.FT||{};
var GUA={1:{n:"坎",dir:"北",wx:"水",grp:"東"},2:{n:"坤",dir:"西南",wx:"土",grp:"西"},3:{n:"震",dir:"東",wx:"木",grp:"東"},4:{n:"巽",dir:"東南",wx:"木",grp:"東"},
  6:{n:"乾",dir:"西北",wx:"金",grp:"西"},7:{n:"兌",dir:"西",wx:"金",grp:"西"},8:{n:"艮",dir:"東北",wx:"土",grp:"西"},9:{n:"離",dir:"南",wx:"火",grp:"東"}};
var STARS=["生氣","天醫","延年","伏位","禍害","六煞","五鬼","絕命"];
var STAR_INFO={生氣:{good:true,use:"大門、書桌、辦公座位：主活力、升遷與財運"},天醫:{good:true,use:"臥室、廚房爐口：主健康、貴人與療癒"},
  延年:{good:true,use:"臥室、客廳：主人緣、婚姻與長久關係"},伏位:{good:true,use:"床頭、書房：主安穩、專注與守成"},
  禍害:{good:false,use:"適合放儲藏、廁所；避免久坐"},六煞:{good:false,use:"適合浴廁、雜物；避免臥室與財位"},
  五鬼:{good:false,use:"適合浴廁、儲藏；避免大門與臥室"},絕命:{good:false,use:"適合浴廁或壓制凶位；避免床位與大門"}};
var DIRS={1:["東南","東","南","北","西","西北","東北","西南"],2:["東北","西","西北","西南","東","南","東南","北"],3:["南","北","東南","東","西南","東北","西北","西"],
  4:["北","南","東","東南","西北","西","西南","東北"],6:["西","東北","西南","西北","東南","北","東","南"],7:["西北","西南","東北","西","北","東南","南","東"],
  8:["西南","西北","西","東北","南","東","北","東南"],9:["東","東南","北","南","東北","西南","西","西北"]};
/* 命卦：year 為以立春分界的出生年 */
function kua(year,gender){
  var y=year%100, n;
  if(gender==="男"){n=year<2000?(100-y)%9:(99-y)%9;if(n===0)n=9;if(n===5)n=2}
  else{n=year<2000?((y-4)%9+9)%9:(y+6)%9;if(n===0)n=9;if(n===5)n=8}
  var G=GUA[n], d=DIRS[n];
  return {num:n,gua:G.n,group:G.grp+"四命",wx:G.wx,stars:STARS.map(function(s,i){return {star:s,dir:d[i],good:STAR_INFO[s].good,use:STAR_INFO[s].use}})};
}
/* 宅卦：以「坐」方定宅，坐北朝南為坎宅 */
var SIT={北:1,西南:2,東:3,東南:4,西北:6,西:7,東北:8,南:9};
function house(sitDir){var n=SIT[sitDir];if(!n)return null;var G=GUA[n];return {num:n,gua:G.n+"宅",group:G.grp+"四宅",stars:STARS.map(function(s,i){return {star:s,dir:DIRS[n][i],good:STAR_INFO[s].good}})}}
var MOUNTAINS="子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬".split("");
var DIR8=["北","東北","東","東南","南","西南","西","西北"];
/* 方位角（0＝正北，順時針）→ 二十四山與八方 */
function mountain(deg){
  deg=((deg%360)+360)%360;
  var i=Math.floor(((deg+7.5)%360)/15), d8=Math.floor(((deg+22.5)%360)/45);
  var m=MOUNTAINS[i], opp=MOUNTAINS[(i+12)%24];
  return {deg:Math.round(deg*10)/10,mountain:m,dir8:DIR8[d8],facing:m+"向",sitting:opp+"山",label:"坐"+opp+"向"+m};
}
FT.fengshui={GUA:GUA,STARS:STARS,STAR_INFO:STAR_INFO,DIR8:DIR8,MOUNTAINS:MOUNTAINS,kua:kua,house:house,mountain:mountain};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
