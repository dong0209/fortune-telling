/* 奇門遁甲（時家轉盤）：定局（拆補、置閏、陰盤）、地盤三奇六儀、天盤、九星、八門、八神、值符值使、旬首、空亡、馬星。
 * 節氣與干支由 lunar-javascript 推算；排盤 chart() 只需陰陽遁、局數與時干支，可在 Node 測試直接呼叫。 */
(function(g){
var FT=g.FT=g.FT||{};
var GAN="甲乙丙丁戊己庚辛壬癸".split(""), ZHI="子丑寅卯辰巳午未申酉戌亥".split("");
var L=null;
function lib(){if(!L&&g.Solar)L={Solar:g.Solar};if(!L)throw new Error("曆法元件尚未載入");return L}
function m(n,k){return ((n%k)+k)%k}
/* 地盤三奇六儀的排列順序 */
var YI=["戊","己","庚","辛","壬","癸","丁","丙","乙"];
var XUN_YI="戊己庚辛壬癸".split("");
var PALACE={1:{gua:"坎",dir:"北"},2:{gua:"坤",dir:"西南"},3:{gua:"震",dir:"東"},4:{gua:"巽",dir:"東南"},5:{gua:"中",dir:"中"},6:{gua:"乾",dir:"西北"},7:{gua:"兌",dir:"西"},8:{gua:"艮",dir:"東北"},9:{gua:"離",dir:"南"}};
var STAR={1:"天蓬",2:"天芮",3:"天沖",4:"天輔",5:"天禽",6:"天心",7:"天柱",8:"天任",9:"天英"};
var DOOR={1:"休門",2:"死門",3:"傷門",4:"杜門",6:"開門",7:"驚門",8:"生門",9:"景門"};
var GODS=["值符","螣蛇","太陰","六合","白虎","玄武","九地","九天"];
/* 外圈八宮順時針：坎→艮→震→巽→離→坤→兌→乾 */
var RING=[1,8,3,4,9,2,7,6];
function ringIdx(p){return RING.indexOf(p)}
var ZHI_PALACE=[1,8,8,3,4,4,9,2,2,7,6,6];
var MA={0:2,4:2,8:2,2:8,6:8,10:8,5:11,9:11,1:11,11:5,3:5,7:5};
/* 節氣局數：上、中、下元 */
var JU={"冬至":[1,7,4],"小寒":[2,8,5],"大寒":[3,9,6],"立春":[8,5,2],"雨水":[9,6,3],"惊蛰":[1,7,4],"春分":[3,9,6],"清明":[4,1,7],"谷雨":[5,2,8],"立夏":[4,1,7],"小满":[5,2,8],"芒种":[6,3,9],
  "夏至":[9,3,6],"小暑":[8,2,5],"大暑":[7,1,4],"立秋":[2,5,8],"处暑":[1,4,7],"白露":[9,3,6],"秋分":[7,1,4],"寒露":[6,9,3],"霜降":[5,8,2],"立冬":[6,9,3],"小雪":[5,8,2],"大雪":[4,7,1]};
var YANG_QI=["冬至","小寒","大寒","立春","雨水","惊蛰","春分","清明","谷雨","立夏","小满","芒种"];
var PINYIN={DA_XUE:"大雪",DONG_ZHI:"冬至",XIAO_HAN:"小寒",DA_HAN:"大寒",LI_CHUN:"立春",YU_SHUI:"雨水",JING_ZHE:"惊蛰"};
var TW={"惊蛰":"驚蟄","谷雨":"穀雨","小满":"小滿","芒种":"芒種","处暑":"處暑"};
function twName(n){return TW[n]||n}
function normName(n){return PINYIN[n]||({"驚蟄":"惊蛰","穀雨":"谷雨","小滿":"小满","芒種":"芒种","處暑":"处暑"})[n]||n}
var YUAN=["上元","中元","下元"];
/* 儒略日數（整數日），干支日序 = (JDN+49) mod 60，0 為甲子 */
function jdn(y,mo,d){var a=Math.floor((14-mo)/12), yy=y+4800-a, mm=mo+12*a-3;return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045}
function dayGzIdx(N){return m(N+49,60)}
function gzIdx(gi,zi){return m(6*gi-5*zi,60)}
/* 指定年份範圍內的節氣（依時間排序） */
var JQ_CACHE={};
function jieqiList(y1,y2){
  var key=y1+"-"+y2;if(JQ_CACHE[key])return JQ_CACHE[key];
  var Lb=lib(), seen={}, out=[];
  for(var y=y1;y<=y2;y++){
    var t=Lb.Solar.fromYmd(y,6,1).getLunar().getJieQiTable();
    Object.keys(t).forEach(function(k){var s=t[k], n=normName(k), id=n+s.toYmd();if(seen[id])return;seen[id]=1;
      out.push({name:n,solar:s,jd:s.getJulianDay(),day:jdn(s.getYear(),s.getMonth(),s.getDay())})});
  }
  out.sort(function(a,b){return a.jd-b.jd});
  JQ_CACHE[key]=out;return out;
}
/* 置閏：超神超過此天數，於芒種、大雪置閏 */
var RUN_LIMIT=9;
/* 時刻資訊：干支、節氣、農曆 */
function timeInfo(t,opt){
  opt=opt||{};var Lb=lib();
  var sol=Lb.Solar.fromYmdHms(t.y,t.m,t.d,t.hh,t.mm||0,0), l=sol.getLunar();
  var late=t.hh>=23&&opt.ziChange!=="0";
  var dayN=jdn(t.y,t.m,t.d)+(late?1:0);
  var hg=l.getTimeGanIndex(), hz=l.getTimeZhiIndex();
  var dg=opt.ziChange==="0"?l.getDayGanIndexExact2():l.getDayGanIndexExact(), dz=opt.ziChange==="0"?l.getDayZhiIndexExact2():l.getDayZhiIndexExact();
  return {sol:sol,lunar:l,dayN:dayN,dayIdx:dayGzIdx(dayN),dayGan:dg,dayZhi:dz,hourGan:hg,hourZhi:hz,jd:sol.getJulianDay(),
    gz:{year:l.getYearInGanZhiExact(),month:l.getMonthInGanZhiExact(),day:GAN[dg]+ZHI[dz],hour:GAN[hg]+ZHI[hz]}};
}
/* 拆補法：節氣依交節時刻，元依當日符頭（甲己日）的地支：子午卯酉上元、寅申巳亥中元、辰戌丑未下元 */
function juChaibu(T){
  var list=jieqiList(T.sol.getYear()-1,T.sol.getYear()+1), cur=null;
  for(var i=0;i<list.length;i++){if(list[i].jd<=T.jd)cur=list[i];else break}
  var yuan=Math.floor(m(T.dayIdx,15)/5), fu=T.dayIdx-m(T.dayIdx,5);
  return {qi:cur.name,qiName:twName(cur.name),qiTime:cur.solar.toYmdHms(),yuan:yuan,yuanName:YUAN[yuan],yang:YANG_QI.indexOf(cur.name)>=0,ju:JU[cur.name][yuan],
    futou:GAN[fu%10]+ZHI[fu%12],method:"chaibu"};
}
/* 置閏法：上元符頭（甲子、己卯、甲午、己酉日）與節氣對齊；超神超過九天時在芒種或大雪重複一節（閏奇） */
function juZhirun(T){
  var y=T.sol.getYear(), list=jieqiList(y-4,y+1), target=T.dayN;
  var s=-1;
  for(var i=0;i<list.length;i++){if(list[i].name==="冬至"&&list[i].day<=target-730){s=i}}
  if(s<0)throw new Error("置閏推算範圍不足");
  var j=s, F=list[s].day-m(dayGzIdx(list[s].day),15), Fj=F, run=false, leapUsed=false;
  while(F+15<=target){
    var nm=list[j].name;
    if((nm==="芒种"||nm==="大雪")&&!leapUsed&&list[j].day-Fj>RUN_LIMIT){leapUsed=true;run=true;F+=15}
    else{j++;F+=15;Fj=F;run=false;leapUsed=false}
  }
  var q=list[j], yuan=Math.floor((target-F)/5), diff=q.day-Fj;
  return {qi:q.name,qiName:twName(q.name)+(run?"（閏）":""),qiTime:q.solar.toYmdHms(),yuan:yuan,yuanName:YUAN[yuan],yang:YANG_QI.indexOf(q.name)>=0,ju:JU[q.name][yuan],
    run:run,chaoshen:diff,state:run?"置閏":diff>0?"超神 "+diff+" 天":diff<0?"接氣 "+(-diff)+" 天":"正授",
    futou:GAN[dayGzIdx(F)%10]+ZHI[dayGzIdx(F)%12],method:"zhirun"};
}
/* 陰盤（王鳳麟派定局）：（年支數＋農曆月數＋農曆日數＋時支數）÷9 取餘，0 作 9；冬至後陽遁、夏至後陰遁 */
function juYinpan(T){
  var l=T.lunar, y=T.sol.getYear(), list=jieqiList(y-1,y+1), solst=null;
  for(var i=0;i<list.length;i++){if(list[i].jd>T.jd)break;if(list[i].name==="冬至"||list[i].name==="夏至")solst=list[i]}
  var yz=l.getYearZhiIndex()+1, mo=Math.abs(l.getMonth()), d=l.getDay(), hz=T.hourZhi+1;
  if(T.sol.getHour()>=23){var nl=T.sol.next(1).getLunar();mo=Math.abs(nl.getMonth());d=nl.getDay();yz=nl.getYearZhiIndex()+1}
  var sum=yz+mo+d+hz, ju=sum%9||9;
  var cur=null;for(i=0;i<list.length;i++){if(list[i].jd<=T.jd)cur=list[i];else break}
  return {qi:cur.name,qiName:twName(cur.name),qiTime:cur.solar.toYmdHms(),yang:solst.name==="冬至",ju:ju,sum:sum,
    formula:ZHI[yz-1]+"年 "+yz+" ＋ "+mo+" 月 ＋ "+d+" 日 ＋ "+ZHI[hz-1]+"時 "+hz+" ＝ "+sum+"，÷9 餘 "+(sum%9),method:"yinpan"};
}
/* 起盤。p: {yang, ju, hourGan, hourZhi, jiGong:"kun"|"genkun"} */
function chart(p){
  var yang=!!p.yang, ju=+p.ju, hg=+p.hourGan, hz=+p.hourZhi;
  if(!(ju>=1&&ju<=9))throw new Error("局數要在 1 到 9 之間");
  if(hg%2!==hz%2)throw new Error("時干與時支的陰陽不相配");
  var jiPalace=p.jiGong==="genkun"?(yang?8:2):2;
  function ji(pl){return pl===5?jiPalace:pl}
  /* 地盤 */
  var earth={}, stemAt={};
  YI.forEach(function(s,i){var pl=yang?m(ju-1+i,9)+1:m(ju-1-i,9)+1;earth[pl]=s;stemAt[s]=pl});
  /* 旬首 */
  var hIdx=gzIdx(hg,hz), xun=Math.floor(hIdx/10), xunYi=XUN_YI[xun], xunZhi=m(hIdx-hIdx%10,12);
  var S0=stemAt[xunYi], S0r=ji(S0);
  var zhiFu=STAR[S0], zhiShi=DOOR[S0r];
  /* 時干落宮（甲時用旬首儀） */
  var hStem=hg===0?xunYi:GAN[hg], T=ji(stemAt[hStem]);
  var off=m(ringIdx(T)-ringIdx(S0r),8);
  var P={};for(var n=1;n<=9;n++)P[n]={no:n,gua:PALACE[n].gua,dir:PALACE[n].dir,earth:[earth[n]],heaven:[],star:[],door:null,god:null,kong:false,ma:false};
  if(jiPalace!==5)P[jiPalace].earth.push(earth[5]);
  RING.forEach(function(src,r){
    var dst=RING[m(r+off,8)];
    P[dst].star.push(STAR[src]);P[dst].heaven.push(earth[src]);
    if(src===jiPalace){P[dst].star.push(STAR[5]);P[dst].heaven.push(earth[5])}
  });
  /* 值使：自旬首宮依時辰數順（陽）逆（陰）飛九宮 */
  var steps=hIdx-xun*10, Q=yang?m(S0-1+steps,9)+1:m(S0-1-steps,9)+1, Qr=ji(Q);
  var doff=m(ringIdx(Qr)-ringIdx(S0r),8);
  RING.forEach(function(src,r){P[RING[m(r+doff,8)]].door=DOOR[src]});
  /* 八神：值符隨值符星，陽遁順、陰遁逆 */
  var ti=ringIdx(T);
  GODS.forEach(function(gname,k){P[RING[m(ti+(yang?k:-k),8)]].god=gname});
  /* 空亡、馬星 */
  var kong=[m(xunZhi+10,12),m(xunZhi+11,12)];
  kong.forEach(function(z){P[ZHI_PALACE[z]].kong=true});
  var ma=MA[hz];P[ZHI_PALACE[ma]].ma=true;
  var list=[];for(n=1;n<=9;n++)list.push(P[n]);
  return {yang:yang,ju:ju,dunName:(yang?"陽遁":"陰遁")+["","一","二","三","四","五","六","七","八","九"][ju]+"局",
    hourGz:GAN[hg]+ZHI[hz],xunShou:"甲"+ZHI[xunZhi]+xunYi,xunYi:xunYi,
    zhiFu:{star:zhiFu,from:S0,palace:T,raw:stemAt[hStem]},zhiShi:{door:zhiShi,from:S0r,palace:Qr,raw:Q,steps:steps},
    kong:kong,kongName:kong.map(function(z){return ZHI[z]}).join(""),ma:ma,maName:ZHI[ma],maPalace:ZHI_PALACE[ma],
    center:earth[5],jiPalace:jiPalace,palaces:list,byNo:P};
}
function fromTime(t,opt){
  opt=opt||{};var T=timeInfo(t,opt);
  var J=opt.method==="zhirun"?juZhirun(T):opt.method==="yinpan"?juYinpan(T):juChaibu(T);
  var r=chart({yang:J.yang,ju:J.ju,hourGan:T.hourGan,hourZhi:T.hourZhi,jiGong:opt.jiGong});
  r.ding=J;r.gz=T.gz;r.time={y:t.y,m:t.m,d:t.d,hh:t.hh,mm:t.mm||0};
  r.lunarText=T.lunar.getYearInGanZhi()+"年"+(T.lunar.getMonth()<0?"閏":"")+Math.abs(T.lunar.getMonth())+"月"+T.lunar.getDay()+"日";
  return r;
}
/* 白話說明（原創，僅供參考） */
var TEXT={
  doors:{休門:"吉門。休息、修養、求見貴人，宜安頓與調養。",生門:"吉門。生財、置產、開創，利求財與經營。",傷門:"凶門。衝突、受傷、競爭，宜討債、捕捉而不宜求和。",杜門:"中平偏凶。閉塞、隱藏，適合躲避、保密與技術鑽研。",
    景門:"中平。文書、考試、宣傳與表現，利曝光，但易有虛浮。",死門:"凶門。停滯、終結，只宜弔喪、處理舊事。",驚門:"凶門。驚恐、口舌、訴訟，宜防是非。",開門:"吉門。開業、出行、求職、公開進取，凡事利於展開。"},
  stars:{天蓬:"大凶星，主冒險、盜失與智謀。",天任:"吉星，主穩重、勤懇與財富累積。",天沖:"中吉，主行動快、衝勁足。",天輔:"大吉，主文教、輔佐與學習。",天英:"中平，主光明、名聲與急躁。",
    天芮:"凶星，主疾病、問題與學習受教。",天柱:"凶星，主破損、口舌與突發狀況。",天心:"大吉，主謀略、醫藥與管理。",天禽:"大吉，居中央，主中正與統籌。"},
  gods:{值符:"八神之首，貴人與權威，所到之處有庇護。",螣蛇:"虛驚、怪異與糾纏。",太陰:"暗中助力、隱密計畫。",六合:"合作、婚姻與中介。",白虎:"凶險、強勢與傷災。",玄武:"盜失、欺瞞與暗昧。",九地:"穩固、守成與藏匿。",九天:"高遠、積極與遠行。"},
  general:"奇門以「天時（九星）、地利（九宮與奇儀）、人和（八門）、神助（八神）」四層看事。一般先找代表所問之事的用神落在哪一宮，再看該宮的門、星、神是否吉利，以及有沒有空亡、入墓或受剋。八門通論：開、休、生三門為吉，傷、杜、景為中平，死、驚為凶，但仍要看所問何事。"
};
FT.qimen={use:function(lb){L=lb},chart:chart,fromTime:fromTime,timeInfo:timeInfo,juChaibu:juChaibu,juZhirun:juZhirun,juYinpan:juYinpan,jdn:jdn,dayGzIdx:dayGzIdx,
  GAN:GAN,ZHI:ZHI,STAR:STAR,DOOR:DOOR,GODS:GODS,PALACE:PALACE,RING:RING,JU:JU,TEXT:TEXT,twName:twName,RUN_LIMIT:RUN_LIMIT};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
