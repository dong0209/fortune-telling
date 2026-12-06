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
/* ================= 第二期：坐向兼線、真北、九種盤 ================= */
function norm(d){d=d%360;return (d<0?d+360:d)+0}
function r1(x){return Math.round(x*10)/10}
/* 二十四山所屬的八卦宮（洛書數）：子山 index 0，壬 23、子 0、癸 1 屬坎 */
var PAL_ORDER=[1,8,3,4,9,2,7,6];                 /* 由北順時針：坎艮震巽離坤兌乾 */
var PAL_NAME={1:"坎",2:"坤",3:"震",4:"巽",5:"中",6:"乾",7:"兌",8:"艮",9:"離"};
var PAL_DIR={1:"北",2:"西南",3:"東",4:"東南",5:"中",6:"西北",7:"西",8:"東北",9:"南"};
function palaceOf(i){return PAL_ORDER[Math.floor(((i+1)%24)/3)]}
function yuanOf(i){return (i+1)%3}                /* 0 地元、1 天元、2 人元 */
var YUAN_NAME=["地元","天元","人元"];
/* 陰陽：四正宮（坎震兌離）地元陽、天人元陰；四隅宮（艮巽坤乾）地元陰、天人元陽 */
function yangOf(i){var p=palaceOf(i), k=yuanOf(i), zheng=(p===1||p===3||p===7||p===9);return zheng?k===0:k!==0}
function mountainIn(palace,k){var p=PAL_ORDER.indexOf(palace);return (p*3-1+k+24)%24}
/* 磁偏角（東偏為正、西偏為負）。約略值，約 2025 年，誤差可能到 1°，正式用途請以 NOAA 等磁偏角計算器為準 */
var DECLINATION=[["台灣",-4.5],["香港",-3.3],["上海",-6.4],["北京",-7.5],["新加坡",0.1],["吉隆坡",-0.2],["東京",-7.8],["首爾",-9.0],["雪梨",12.8],["倫敦",1.0],["紐約",-12.8],["洛杉磯",11.4]];
/* 磁北讀數 → 真北方位：真北 = 磁北讀數 + 磁偏角 */
function toTrue(mag,decl){return norm(mag+(+decl||0))}
/* 坐山向首與兼向：deg 為「向」的方位角。每山 15°，中線左右 4.5° 內為正向；
 * 離分界不到 jian 度（預設 3°）為兼向；離分界 kong 度（預設 0.5°）內為騎線（同卦內小空亡、出卦大空亡） */
function orient(deg,opt){
  opt=opt||{};var J=opt.jian!=null?+opt.jian:3, K=opt.kong!=null?+opt.kong:0.5;
  var d=norm(+deg), i=Math.floor(((d+7.5)%360)/15), off=d-i*15;if(off>180)off-=360;
  var edge=7.5-Math.abs(off), si=(i+12)%24, M=MOUNTAINS;
  var ni=off>0?(i+1)%24:(i+23)%24, jian=null, kong=null;
  if(edge<J&&off!==0)jian={face:M[ni],sit:M[(ni+12)%24],faceIndex:ni,toward:off>0?"順時針":"逆時針"};
  if(edge<=K)kong=palaceOf(i)!==palaceOf(ni)?"大空亡":"小空亡";
  var label=M[si]+"山"+M[i]+"向"+(jian?"兼"+jian.sit+jian.face:"");
  return {faceDeg:r1(d),sitDeg:r1(norm(d+180)),face:M[i],sit:M[si],faceIndex:i,sitIndex:si,offset:r1(off),edge:r1(edge),jian:jian,kong:kong,label:label,
    facePalace:palaceOf(i),sitPalace:palaceOf(si),faceGua:PAL_NAME[palaceOf(i)],sitGua:PAL_NAME[palaceOf(si)],yuan:YUAN_NAME[yuanOf(si)]};
}
/* ---------- 玄空飛星 ----------
 * 洛書順飛路線：中5→乾6→兌7→艮8→離9→坎1→坤2→震3→巽4。
 * 運盤：運星入中順飛。山盤：坐宮運星入中；向盤：向宮運星入中。
 * 順逆：取入中星數所在宮、與坐（向）同元龍的那一山，陽順陰逆；五黃入中時以當運之宮論。
 * 替卦（起星）：入中星改用「替星」，順逆仍依原山陰陽。替星口訣：子癸甲申貪狼（1）；壬卯乙未坤巨門（2）；
 * 乾亥辰巽巳戌武曲（6）；酉辛丑艮丙破軍（7）；寅午庚丁右弼（9）。 */
var FLY=[5,6,7,8,9,1,2,3,4];
var TIGUA={};[["子癸甲申",1],["壬卯乙未坤",2],["乾亥辰巽巳戌",6],["酉辛丑艮丙",7],["寅午庚丁",9]].forEach(function(x){x[0].split("").forEach(function(m){TIGUA[m]=x[1]})});
function wrap9(n){return ((n-1)%9+9)%9+1}
function fly(center,forward){var g={};for(var k=0;k<9;k++)g[FLY[k]]=wrap9(forward?center+k:center-k);return g}
function periodOf(year){return ((Math.floor((year-1864)/20)%9)+9)%9+1}  /* 1864 上元一運起，每運 20 年 */
function xuankong(period,sitIndex,opt){
  opt=opt||{};period=+period;var si=((+sitIndex%24)+24)%24, fi=(si+12)%24;
  var yun=fly(period,true), sp=palaceOf(si), fp=palaceOf(fi);
  function enter(n,mi){
    var ref=n===5?period:n, k=yuanOf(mi), rm=mountainIn(ref,k), fwd=yangOf(rm), c=n;
    if(opt.replace&&TIGUA[MOUNTAINS[rm]])c=TIGUA[MOUNTAINS[rm]];
    return {star:n,center:c,forward:fwd,ref:MOUNTAINS[rm],replaced:c!==n};
  }
  var ms=enter(yun[sp],si), ws=enter(yun[fp],fi), mg=fly(ms.center,ms.forward), wg=fly(ws.center,ws.forward);
  var pattern="";
  if(mg[sp]===period&&wg[fp]===period)pattern="旺山旺向";
  else if(mg[fp]===period&&wg[sp]===period)pattern="上山下水";
  else if(mg[fp]===period&&wg[fp]===period)pattern="雙星到向";
  else if(mg[sp]===period&&wg[sp]===period)pattern="雙星到坐";
  var flags=[];   /* 五入中順飛＝各宮與洛書本宮同數（伏吟）；逆飛＝與本宮合十（反吟） */
  if(ms.center===5&&ms.forward||ws.center===5&&ws.forward)flags.push("伏吟");
  if(ms.center===5&&!ms.forward||ws.center===5&&!ws.forward)flags.push("反吟");
  if([1,2,3,4,6,7,8,9].every(function(p){return mg[p]+yun[p]===10}))flags.push("山星合十");
  if([1,2,3,4,6,7,8,9].every(function(p){return wg[p]+yun[p]===10}))flags.push("向星合十");
  return {period:period,sit:MOUNTAINS[si],face:MOUNTAINS[fi],sitPalace:sp,facePalace:fp,replace:!!opt.replace,
    yun:yun,mountain:mg,water:wg,mountainStar:ms,waterStar:ws,pattern:pattern,flags:flags};
}
/* ---------- 八宅：依坐山（二十四山）定宅卦 ---------- */
function houseBySit(sitIndex){var p=palaceOf(((+sitIndex%24)+24)%24);return house(PAL_DIR[p])}
/* ---------- 龍門八局（以坐山卦論） ----------
 * 先天位：坐卦在先天八卦的方位；後天位：坐山方位上的先天卦，回到它的後天方位；
 * 賓位、客位：向卦的先天位、後天位；案劫：向首本身；
 * 天劫：坐兌乾坎艮者在向首左方 45°，坐震巽離坤者在向首右方 45°；地刑在向首另一側 45°；
 * 正竅：案劫與天劫之間的天干位；曜煞：八煞黃泉（坎龍坤兔震山猴，巽雞乾馬兌蛇頭，艮虎離豬）。
 * 輔卦取其餘未用之卦，各坐向對照表依通行資料（蔣大鴻系龍門八局水法整理）。 */
var XIAN_AT={1:"西",8:"西北",3:"東北",4:"西南",9:"東",2:"北",7:"東南",6:"南"};   /* 某卦在先天八卦中的方位 */
var XIAN_DIR={北:2,東北:3,東:9,東南:7,南:6,西南:4,西:1,西北:8};                    /* 先天八卦：方位上是哪一卦 */
var HOU_DIR={北:1,東北:8,東:3,東南:4,南:9,西南:2,西:7,西北:6};
var FU_GUA={1:8,8:7,3:2,4:3,9:4,2:9,7:2,6:1};
var YAO_SHA={1:"辰",2:"卯",3:"申",4:"酉",6:"午",7:"巳",8:"寅",9:"亥"};
function dirOfPal(p){return PAL_DIR[p]}
function palAtDeg(deg){return PAL_ORDER[Math.floor(((norm(deg)+22.5)%360)/45)]}
function longmen(sitIndex){
  var si=((+sitIndex%24)+24)%24, sp=palaceOf(si), fp=palaceOf((si+12)%24), fd=PAL_ORDER.indexOf(fp)*45;
  var leftFirst=[7,6,1,8].indexOf(sp)>=0;
  var left=palAtDeg(fd-45), right=palAtDeg(fd+45);   /* 人站在屋內面向向首：左手邊為逆時針方向 */
  var jie=leftFirst?left:right, xing=leftFirst?right:left;
  /* 正竅：向宮與天劫宮分界兩側的山，取天干那一山 */
  var bd=jie===left?fd-22.5:fd+22.5, a=Math.floor(((norm(bd-1)+7.5)%360)/15), b=Math.floor(((norm(bd+1)+7.5)%360)/15);
  var zq=/[甲乙丙丁庚辛壬癸]/.test(MOUNTAINS[a])?MOUNTAINS[a]:MOUNTAINS[b];
  var roles=[
    {key:"xian",name:"先天位",pal:HOU_DIR[XIAN_AT[sp]],text:"管人丁。來水旺丁，去水損丁。"},
    {key:"hou",name:"後天位",pal:XIAN_DIR[dirOfPal(sp)],text:"管財祿。來水進財，去水破財。"},
    {key:"bin",name:"賓位",pal:HOU_DIR[XIAN_AT[fp]],text:"向卦的先天位。來水利外姓、晚輩。"},
    {key:"ke",name:"客位",pal:XIAN_DIR[dirOfPal(fp)],text:"向卦的後天位。來水利女兒、外家。"},
    {key:"jie",name:"天劫位",pal:jie,text:"凶位，宜出水，忌來水沖射。"},
    {key:"xing",name:"地刑位",pal:xing,text:"喜來水，忌去水。"},
    {key:"an",name:"案劫位",pal:fp,text:"向首明堂，宜去水，忌直沖。"},
    {key:"fu",name:"輔卦位",pal:FU_GUA[sp],text:"輔助之位，宜來水或平穩。"}
  ];
  return {sit:MOUNTAINS[si],sitGua:PAL_NAME[sp],faceGua:PAL_NAME[fp],roles:roles.map(function(r){r.gua=PAL_NAME[r.pal];r.dir=PAL_DIR[r.pal];return r}),
    zhengQiao:zq,yaoSha:YAO_SHA[sp]};
}
/* ---------- 十二長生（三合水法，雙山五行） ----------
 * 雙山：壬子、癸丑、艮寅、甲卯、乙辰、巽巳、丙午、丁未、坤申、庚酉、辛戌、乾亥。
 * 四大局長生：木局長生在亥、火局在寅、金局在巳、水局在申，十二位順排。
 * 局可由坐山、向首或水口（出水方）決定，三派各有用法，做成設定。 */
var STAGES=["長生","沐浴","冠帶","臨官","帝旺","衰","病","死","墓","絕","胎","養"];
var SHUANG=["壬子","癸丑","艮寅","甲卯","乙辰","巽巳","丙午","丁未","坤申","庚酉","辛戌","乾亥"];   /* 每組跨兩山 30°，中心在地支中線前 7.5° */
var JU_WX={木:"乾甲丁亥卯未",水:"坤壬乙申子辰",火:"艮丙辛寅午戌",金:"巽庚癸巳酉丑"};
var JU_START={木:11,火:2,金:5,水:8};               /* 長生所在雙山（地支序：子0…亥11） */
var KU_JU={辰:"水",戌:"火",丑:"金",未:"木"};
function wxOfMountain(m){for(var k in JU_WX)if(JU_WX[k].indexOf(m)>=0)return k;return null}
function changsheng(ju){
  var s=JU_START[ju];if(s==null)return null;
  return SHUANG.map(function(name,z){return {pair:name,zhi:z,center:norm(z*30-7.5),stage:STAGES[((z-s)%12+12)%12]}});
}
/* ---------- 盤面圈層資料（給畫圖用；center 為中心方位角，width 為寬度） ---------- */
var TRI_SYM={乾:"☰",兌:"☱",離:"☲",震:"☳",巽:"☴",坎:"☵",艮:"☶",坤:"☷"};
var HOUTIAN=["坎","艮","震","巽","離","坤","兌","乾"], XIANTIAN=["坤","震","離","兌","乾","巽","坎","艮"];
var XIU28="角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫".split("");
var XIU_LUCK=("吉凶凶吉凶吉吉吉凶凶凶凶吉吉凶吉吉凶吉凶吉吉凶凶凶吉凶吉").split("");
/* 伏羲先天六十四卦次序（下卦依乾兌離震巽坎艮坤、上卦同序），圓圖乾在正南偏東、姤在正南偏西，復、坤夾正北 */
var GUA64="乾 夬 大有 大壯 小畜 需 大畜 泰 履 兌 睽 歸妹 中孚 節 損 臨 同人 革 離 豐 家人 既濟 賁 明夷 無妄 隨 噬嗑 震 益 屯 頤 復 姤 大過 鼎 恆 巽 井 蠱 升 訟 困 未濟 解 渙 坎 蒙 師 遯 咸 旅 小過 漸 蹇 艮 謙 否 萃 晉 豫 觀 比 剝 坤".split(" ");
var XIAN_ORDER=["乾","兌","離","震","巽","坎","艮","坤"];
function gua64Center(k){return k<32?norm(180-5.625*(k+0.5)):norm(180+5.625*(k-32+0.5))}
function ring(name,ctx){
  ctx=ctx||{};
  switch(name){
  case "mountains":return MOUNTAINS.map(function(m,i){return {label:m,center:i*15,width:15,kind:/[子丑寅卯辰巳午未申酉戌亥]/.test(m)?"zhi":/[乾坤艮巽]/.test(m)?"gua":"gan"}});
  case "houtian":return HOUTIAN.map(function(g,i){return {label:g,sym:TRI_SYM[g],center:i*45,width:45}});
  case "xiantian":return XIANTIAN.map(function(g,i){return {label:g,sym:TRI_SYM[g],center:i*45,width:45}});
  case "xiu28":return XIU28.map(function(x,j){return {label:x,center:norm(-(j-10)*360/28),width:360/28,luck:XIU_LUCK[j]}});
  case "gua64":return GUA64.map(function(n,k){return {label:n,center:gua64Center(k),width:5.625,lower:XIAN_ORDER[Math.floor(k/8)],upper:XIAN_ORDER[k%8]}});
  case "changsheng":return (changsheng(ctx.ju||"水")||[]).map(function(x){return {label:x.stage,sub:x.pair,center:x.center,width:30,good:["長生","冠帶","臨官","帝旺"].indexOf(x.stage)>=0}});
  case "bazhai":var H=houseBySit(ctx.sitIndex||0);return H.stars.map(function(s){return {label:s.star,center:DIR8.indexOf(s.dir)*45,width:45,good:s.good}});
  case "longmen":var LM=longmen(ctx.sitIndex||0), by={}, sp=palaceOf(((ctx.sitIndex||0)%24+24)%24);by[sp]=["坐山"];
    LM.roles.forEach(function(r){(by[r.pal]=by[r.pal]||[]).push(r.name.replace("位",""))});
    return PAL_ORDER.map(function(p,i){return {label:(by[p]||["—"]).join("・"),center:i*45,width:45}});
  }
  return [];
}
FT.fengshui={GUA:GUA,STARS:STARS,STAR_INFO:STAR_INFO,DIR8:DIR8,MOUNTAINS:MOUNTAINS,kua:kua,house:house,mountain:mountain,
  PAL_ORDER:PAL_ORDER,PAL_NAME:PAL_NAME,PAL_DIR:PAL_DIR,palaceOf:palaceOf,yuanOf:yuanOf,yangOf:yangOf,mountainIn:mountainIn,
  DECLINATION:DECLINATION,toTrue:toTrue,orient:orient,FLY:FLY,TIGUA:TIGUA,fly:fly,periodOf:periodOf,xuankong:xuankong,houseBySit:houseBySit,
  longmen:longmen,STAGES:STAGES,SHUANG:SHUANG,JU_WX:JU_WX,KU_JU:KU_JU,wxOfMountain:wxOfMountain,changsheng:changsheng,
  TRI_SYM:TRI_SYM,HOUTIAN:HOUTIAN,XIANTIAN:XIANTIAN,XIU28:XIU28,XIU_LUCK:XIU_LUCK,GUA64:GUA64,XIAN_ORDER:XIAN_ORDER,gua64Center:gua64Center,ring:ring};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
