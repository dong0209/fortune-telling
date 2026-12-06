/* 命例工具（純函式，瀏覽器與 Node 測試共用，掛在 FT.casesUtil）：
 *   搬家清單解析 parseDate / parseTime / parseLine / parseList、雜湊 id hashId
 *   年表分段 timeline、統計 distribution / matchCond / crosstab、檢定 chi2x2 / fisher2x2
 *   客戶收款 serviceTotals / monthReport / toCSV、匯入合併 mergeById / mergeCrm
 * 農曆換算需要 lunar-javascript（瀏覽器用全域 Lunar；Node 用 FT.casesUtil.use({Lunar,LunarYear}) 注入） */
(function(g){
var FT=g.FT=g.FT||{};
var L=null;
function lunarLib(){if(!L&&g.Lunar)L={Lunar:g.Lunar,LunarYear:g.LunarYear};return L}
var GAN="甲乙丙丁戊己庚辛壬癸", ZHI="子丑寅卯辰巳午未申酉戌亥";
function pad2(n){return (n<10?"0":"")+n}
function trim(s){return String(s==null?"":s).trim()}
function uniq(a){var o=[];(a||[]).forEach(function(x){if(x!==""&&x!=null&&o.indexOf(x)<0)o.push(x)});return o}

/* ---------- 雜湊 id：姓名＋生辰算出，同一人重複匯入會得到同一個 id ---------- */
function fnv(s,seed){var h=seed>>>0;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0}
function hashId(name,date,time){
  var s=String(name||"").replace(/\s+/g,"")+"|"+(date||"")+"|"+(time||"");
  var a=("000000"+fnv(s,2166136261).toString(36)).slice(-7), b=("000000"+fnv(s.split("").reverse().join(""),0x5bd1e995).toString(36)).slice(-7);
  return "c"+a+b;
}

/* ---------- 日期與時間解析 ---------- */
function toHalf(s){return String(s==null?"":s).replace(/[！-～]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-0xFEE0)}).replace(/　/g," ")}
var CN={"〇":0,"零":0,"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"十":10};
function cnNum(s){
  s=String(s);if(/^\d+$/.test(s))return +s;
  s=s.replace(/^初/,"").replace(/^廿/,"二十").replace(/^卅/,"三十");
  if(s==="十")return 10;
  var m=s.match(/^([一二三])?十([一二三四五六七八九])?$/);
  if(m)return (m[1]?CN[m[1]]:1)*10+(m[2]?CN[m[2]]:0);
  if(s.length===1&&CN[s]!=null)return CN[s];
  return NaN;
}
function cnMonth(s){if(s==="正")return 1;if(s==="冬")return 11;if(s==="臘"||s==="腊")return 12;return cnNum(s)}
/* 時辰取中間的整點（子時 0 點、丑時 2 點…亥時 22 點），避開時辰交界 */
var SHICHEN_HOUR={子:0,丑:2,寅:4,卯:6,辰:8,巳:10,午:12,未:14,申:16,酉:18,戌:20,亥:22};
function parseTime(s){
  s=toHalf(s).replace(/\s+/g,"").trim();
  if(!s)return null;
  if(/不詳|不知|未知|吉時|不清楚|^\?+$/.test(s))return {noTime:true};
  var ap=(s.match(/上午|早上|凌晨|清晨|中午|下午|傍晚|晚上|夜間|半夜/)||[])[0];
  var m=s.match(/(\d{1,2})[:時点點](\d{1,2})?/), hh, mm;
  if(m){hh=+m[1];mm=m[2]?+m[2]:0;if(!m[2]&&/半/.test(s.slice(m.index)))mm=30}
  else{
    var z=s.match(/([早晚夜])?([子丑寅卯辰巳午未申酉戌亥])時/);
    if(!z)return null;
    hh=SHICHEN_HOUR[z[2]];mm=0;
    if(z[2]==="子"&&(z[1]==="晚"||z[1]==="夜")){hh=23;mm=30}
    return {time:pad2(hh)+":"+pad2(mm),shichen:z[2]};
  }
  if(ap){
    if(/下午|傍晚|晚上|夜間/.test(ap)&&hh<12)hh+=12;
    else if(ap==="中午"&&hh<6)hh+=12;
    else if(/半夜|凌晨|上午|早上|清晨/.test(ap)&&hh===12)hh=0;
  }
  if(hh>23||mm>59)return {error:"時間格式不對"};
  return {time:pad2(hh)+":"+pad2(mm)};
}
function gzIndex(gz){var i=GAN.indexOf(gz.charAt(0)), j=ZHI.indexOf(gz.charAt(1));if(i<0||j<0||i%2!==j%2)return -1;for(var n=0;n<60;n++)if(n%10===i&&n%12===j)return n;return -1}
/* 某個干支年在範圍內對應的西元（農曆）年 */
function gzYears(gz,from,to){var n=gzIndex(gz), out=[];if(n<0)return out;for(var y=from;y<=to;y++)if(((y-4)%60+60)%60===n)out.push(y);return out}
var RE_NUM=/(\d{2,4})\s*[\/\-.年]\s*(閏|闰)?\s*(\d{1,2})\s*[\/\-.月]\s*(\d{1,2})\s*日?/;
var RE_8=/(?:^|\D)((?:19|20|21)\d{2})(\d{2})(\d{2})(?!\d)/;
var RE_CN=/(?:(\d{2,4})\s*年)?\s*(閏|闰)?\s*(正|冬|臘|腊|十[一二]|[一二三四五六七八九十])\s*月\s*(初[一二三四五六七八九十]|二十|廿[一二三四五六七八九]?|三十|卅|十[一二三四五六七八九]?|[一二三四五六七八九])\s*日?/;
var RE_MD=/(閏|闰)?\s*(\d{1,2})\s*[\/\-.月]\s*(\d{1,2})\s*日?/;
/* text：生辰文字；opt.year：干支年時使用者選的年份；opt.thisYear：預設年份的參考（預設今年）
 * 回傳 {calendar:"solar|lunar", roc, rocGuess, gz, candidates, needYear, y,m,d, leap, date:"YYYY-MM-DD"(國曆), time, noTime, lunarText, warn:[], error} */
function parseDate(text,opt){
  opt=opt||{};
  var s=toHalf(text).replace(/\s+/g," ").trim();
  var r={input:String(text==null?"":text),calendar:"solar",roc:false,rocGuess:false,gz:null,candidates:null,needYear:false,y:null,m:null,d:null,leap:false,date:null,time:null,noTime:true,lunarText:"",warn:[],error:null};
  if(!s){r.error="沒有生辰";return r}
  if(/農曆|陰曆|农历|阴历|舊曆/.test(s)){r.calendar="lunar";s=s.replace(/農曆|陰曆|农历|阴历|舊曆/g," ")}
  s=s.replace(/國曆|国历|陽曆|阳历|新曆|公曆|西元|公元/g," ");
  if(/民國|民国/.test(s)){r.roc=true;s=s.replace(/民國|民国/g," ")}
  else if(/^\s*民\s*\d/.test(s)){r.roc=true;s=s.replace(/^\s*民/," ")}
  var gm=s.match(/([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])\s*年/);
  if(gm&&gzIndex(gm[1])>=0){r.gz=gm[1];s=s.replace(gm[0]," ");r.calendar="lunar"}
  var m, y=null, mo=null, d=null, leap=false, rest=s;
  if((m=s.match(RE_NUM))){y=+m[1];leap=!!m[2];mo=+m[3];d=+m[4];rest=s.replace(m[0]," ")}
  else if((m=s.match(RE_8))){y=+m[1];mo=+m[2];d=+m[3];rest=s.replace(m[1]+m[2]+m[3]," ")}
  else if((m=s.match(RE_CN))){y=m[1]?+m[1]:null;leap=!!m[2];mo=cnMonth(m[3]);d=cnNum(m[4]);rest=s.replace(m[0]," ");r.calendar="lunar"}
  else if(r.gz&&(m=s.match(RE_MD))){leap=!!m[1];mo=+m[2];d=+m[3];rest=s.replace(m[0]," ")}
  else{r.error="看不懂這個日期";return r}
  if(leap)r.calendar="lunar";
  if(y!=null&&y<1000){y+=1911;if(!r.roc){r.rocGuess=true;r.warn.push("年份只有 2～3 位數，當作民國年")}r.roc=true}
  if(r.gz){
    r.candidates=gzYears(r.gz,1900,2100);
    if(y==null){
      r.needYear=true;
      var ty=opt.thisYear||new Date().getFullYear();
      if(opt.year&&r.candidates.indexOf(+opt.year)>=0)y=+opt.year;
      /* 預設取今年以前最近的一輪（今年的干支年多半還沒到或才剛出生，搬家名單裡很少見，需要時再手動選） */
      else{var past=r.candidates.filter(function(x){return x<ty});y=past.length?past[past.length-1]:r.candidates[0]}
    }else if(r.candidates.indexOf(y)<0)r.warn.push("干支年和數字年份對不上，以數字年份為準");
  }
  r.y=y;r.m=mo;r.d=d;r.leap=leap;
  if(!(mo>=1&&mo<=12&&d>=1&&d<=31)){r.error="月或日不正確";return r}
  if(!(y>=1900&&y<=2100)){r.error="年份需介於 1900 到 2100 年";return r}
  if(r.calendar==="lunar"){
    var lib=lunarLib();
    if(!lib){r.error="曆法元件尚未載入";return r}
    try{
      var lu=lib.Lunar.fromYmd(y,leap?-mo:mo,d);
      if(Math.abs(lu.getMonth())!==mo||lu.getDay()!==d||(lu.getMonth()<0)!==leap)throw new Error("x");
      var so=lu.getSolar();r.date=so.getYear()+"-"+pad2(so.getMonth())+"-"+pad2(so.getDay());
      r.lunarText="農曆"+y+"年"+(leap?"閏":"")+mo+"月"+d+"日";
    }catch(e){r.error=leap?"農曆 "+y+" 年沒有閏 "+mo+" 月":"農曆 "+y+" 年 "+mo+" 月沒有 "+d+" 日";return r}
  }else{
    var dt=new Date(Date.UTC(y,mo-1,d));
    if(dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d){r.error="國曆沒有這一天";return r}
    r.date=y+"-"+pad2(mo)+"-"+pad2(d);
  }
  var t=parseTime(rest);
  if(t&&t.time){r.time=t.time;r.noTime=false;if(t.shichen)r.shichen=t.shichen}
  else if(t&&t.error)r.warn.push(t.error+"，當作時間不詳");
  return r;
}

/* ---------- 一行一人：姓名、性別、生辰、備註 ---------- */
function genderOf(t){t=trim(t);if(/^(男|乾|乾造|男性|男生|m|male)$/i.test(t))return "男";if(/^(女|坤|坤造|女性|女生|f|female)$/i.test(t))return "女";return null}
function isTimeToken(t){
  t=toHalf(t).trim();
  return /^(上午|下午|晚上|中午|凌晨|早上|清晨|傍晚|夜間|半夜)?\d{1,2}[:時点點](\d{1,2}分?)?半?$/.test(t)||/^[早晚夜]?[子丑寅卯辰巳午未申酉戌亥]時$/.test(t)||
    /^(時辰不詳|時間不詳|不詳|吉時|未知)$/.test(t)||/^(上午|下午|晚上|中午|凌晨|早上|清晨|傍晚)$/.test(t);
}
function looksDate(t){return /\d/.test(t)||/農曆|陰曆|农历|國曆|陽曆|西元|民國|閏/.test(t)||/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]年/.test(t)||/[正一二三四五六七八九十冬臘腊]月/.test(t)}
/* 試算表匯出的 CSV：欄位可能用雙引號包住（裡面可以有逗號，"" 代表一個引號） */
function splitQuoted(s){
  var out=[], cur="", q=false;
  for(var i=0;i<s.length;i++){
    var ch=s.charAt(i);
    if(q){if(ch==='"'){if(s.charAt(i+1)==='"'){cur+='"';i++}else q=false}else cur+=ch}
    else if(ch==='"'&&!trim(cur))q=true;
    else if(/[\t|,;]/.test(ch)){out.push(cur);cur=""}
    else cur+=ch;
  }
  out.push(cur);return out;
}
function hasDate(txt,opt){var p=parseDate(txt,opt);return !!(p.date||(p.y&&p.m&&p.d))}
function parseLine(line,opt){
  var raw=String(line==null?"":line), s=toHalf(raw).trim();
  if(!s||/^#/.test(s))return null;
  if(/姓名|名字/.test(s)&&/性別|生日|生辰|出生/.test(s))return null;
  if(/\bname\b/i.test(s)&&/\b(birth|birthday|gender|sex)\b/i.test(s))return null;
  var delim=/[\t|,;]/.test(s);
  var tokens=(delim?(/"/.test(s)?splitQuoted(s):s.split(/\s*[\t|,;]\s*/)):s.split(/\s+/)).map(trim).filter(Boolean);
  var used={}, i, gender=null, name="", dateIdx=[];
  for(i=0;i<tokens.length;i++){var gg=genderOf(tokens[i]);if(gg){gender=gg;used[i]=1;break}}
  for(i=0;i<tokens.length;i++)if(!used[i]){name=tokens[i];used[i]=1;break}
  for(i=0;i<tokens.length;i++)if(!used[i]&&looksDate(tokens[i])){dateIdx.push(i);break}
  if(dateIdx.length){
    var j=dateIdx[0]+1, txt=tokens[dateIdx[0]];
    while(j<tokens.length&&!used[j]){
      var nx=tokens[j];
      if(isTimeToken(nx)||(!hasDate(txt,opt)&&txt.length<24&&!genderOf(nx))){txt+=" "+nx;dateIdx.push(j);j++}
      else break;
    }
    if(!hasDate(txt,opt))dateIdx=[dateIdx[0]];
    else{var t2=parseDate(txt,opt);if(!t2.time&&j<tokens.length&&!used[j]&&isTimeToken(tokens[j])){dateIdx.push(j)}}
    dateIdx.forEach(function(k){used[k]=1});
  }
  var dateText=dateIdx.map(function(k){return tokens[k]}).join(" ");
  var note=tokens.filter(function(t,k){return !used[k]}).join(delim?"，":" ");
  var parsed=parseDate(dateText,opt), row={line:raw,name:name,gender:gender||"",dateText:dateText,parsed:parsed,note:note,id:null,error:null,warn:parsed.warn.slice()};
  if(!gender)row.warn.push("沒寫性別");
  if(!name)row.error="缺姓名";
  else if(!dateText)row.error="找不到生辰";
  else if(parsed.error)row.error=parsed.error;
  if(parsed.date&&name)row.id=hashId(name,parsed.date,parsed.time);
  return row;
}
function parseList(text,opt){
  var out=[];String(text||"").split(/\r?\n/).forEach(function(ln,i){var r=parseLine(ln,opt);if(r){r.lineNo=i+1;out.push(r)}});
  return out;
}

/* ---------- 年表分段 ----------
 * opt：{birthYear, mode:"bazi|ziwei|decade", dayun:[{gz,startYear,endYear,startAge,endAge}], decadal:[{name,gz,range:[起,迄]}](虛歲), events:[{year,month,text}], endYear}
 * 回傳 [{label,sub,startYear,endYear,events:[...含原索引 idx]}] */
function timeline(opt){
  var by=+opt.birthYear, evs=(opt.events||[]).map(function(e,i){return Object.assign({idx:i},e)}).filter(function(e){return +e.year>0});
  evs.sort(function(a,b){return a.year-b.year||(a.month||0)-(b.month||0)});
  var maxEv=evs.length?+evs[evs.length-1].year:0, end=Math.max(+opt.endYear||0,maxEv,by+10), segs=[], mode=opt.mode;
  if(mode==="bazi"&&opt.dayun&&opt.dayun.length){
    var d0=opt.dayun[0];
    if(d0.startYear>by)segs.push({label:"起運前",sub:"出生到開始行大運",startYear:by,endYear:d0.startYear-1});
    opt.dayun.forEach(function(d){segs.push({label:"大運 "+d.gz,sub:d.startAge+"～"+d.endAge+" 歲（虛歲）",startYear:d.startYear,endYear:d.endYear})});
  }else if(mode==="ziwei"&&opt.decadal&&opt.decadal.length){
    var dl=opt.decadal.slice().sort(function(a,b){return a.range[0]-b.range[0]});
    if(dl[0].range[0]>1)segs.push({label:"童限",sub:"1～"+(dl[0].range[0]-1)+" 歲（虛歲）",startYear:by,endYear:by+dl[0].range[0]-2});
    dl.forEach(function(x){segs.push({label:"大限 "+x.name+(x.gz?"（"+x.gz+"）":""),sub:x.range[0]+"～"+x.range[1]+" 歲（虛歲）",startYear:by+x.range[0]-1,endYear:by+x.range[1]-1})});
  }else{
    mode="decade";
    for(var a=0;by+a<=end;a+=10)segs.push({label:a+"～"+(a+9)+" 歲",sub:"每 10 年一段（實歲）",startYear:by+a,endYear:by+a+9});
  }
  segs=segs.filter(function(s,i){return i===0||s.startYear<=end});
  segs.forEach(function(s){s.events=evs.filter(function(e){return e.year>=s.startYear&&e.year<=s.endYear})});
  var out=evs.filter(function(e){return !segs.some(function(s){return e.year>=s.startYear&&e.year<=s.endYear})});
  if(out.length)segs.push({label:"範圍外",sub:"不在上面任何一段的事件",startYear:null,endYear:null,events:out,outside:true});
  return {mode:mode,segments:segs};
}

/* ---------- 統計與篩選 ----------
 * item：{id, c:命例, f:特徵}；特徵 f：{zw:{palaces:{宮名:[主星]},ming,mingQian,sihua:{祿:宮名},sihuaStar,cls}, bz:{dayGan,dayGanWx,monthZhi,topWx,strong}, as:{sun,asc}, num:{life}} */
var PALACES=["命宮","兄弟","夫妻","子女","財帛","疾厄","遷移","僕役","官祿","田宅","福德","父母"];
var MAIN_STARS=["紫微","天機","太陽","武曲","天同","廉貞","天府","太陰","貪狼","巨門","天相","天梁","七殺","破軍"];
var HUA=["祿","權","科","忌"];
var SIGN_NAMES=["牡羊座","金牛座","雙子座","巨蟹座","獅子座","處女座","天秤座","天蠍座","射手座","摩羯座","水瓶座","雙魚座"];
var WX5=["木","火","土","金","水"];
var DAY_GAN=GAN.split("").map(function(x,i){return x+WX5[Math.floor(i/2)]});
var MONTH_ZHI="寅卯辰巳午未申酉戌亥子丑".split("");
var LIFE_NUMS=["1","2","3","4","5","6","7","8","9","11","22","33"];
function F(it){return it.f||{}}
var STATS=[
  {key:"zwMing",label:"紫微命宮主星",sys:"紫微",get:function(it){var z=F(it).zw;return z&&z.ming}},
  {key:"zwMingQian",label:"命遷組合（命宮／遷移宮主星）",sys:"紫微",get:function(it){var z=F(it).zw;return z&&z.mingQian}},
  {key:"zwLu",label:"生年化祿落在哪一宮",sys:"紫微",order:PALACES,get:function(it){var z=F(it).zw;return z&&z.sihua["祿"]}},
  {key:"zwQuan",label:"生年化權落在哪一宮",sys:"紫微",order:PALACES,get:function(it){var z=F(it).zw;return z&&z.sihua["權"]}},
  {key:"zwKe",label:"生年化科落在哪一宮",sys:"紫微",order:PALACES,get:function(it){var z=F(it).zw;return z&&z.sihua["科"]}},
  {key:"zwJi",label:"生年化忌落在哪一宮",sys:"紫微",order:PALACES,get:function(it){var z=F(it).zw;return z&&z.sihua["忌"]}},
  {key:"zwCls",label:"紫微五行局",sys:"紫微",get:function(it){var z=F(it).zw;return z&&z.cls}},
  {key:"dayGan",label:"八字日主",sys:"八字",order:DAY_GAN,get:function(it){var b=F(it).bz;return b&&b.dayGanWx}},
  {key:"monthZhi",label:"八字月令（月支）",sys:"八字",order:MONTH_ZHI,get:function(it){var b=F(it).bz;return b&&b.monthZhi}},
  {key:"topWx",label:"八字最旺的五行",sys:"八字",order:WX5,get:function(it){var b=F(it).bz;return b&&b.topWx}},
  {key:"strong",label:"八字身強／身弱",sys:"八字",order:["身強","身弱"],get:function(it){var b=F(it).bz;return b&&b.strong}},
  {key:"sun",label:"太陽星座",sys:"星座",order:SIGN_NAMES,get:function(it){var a=F(it).as;return a&&a.sun}},
  {key:"asc",label:"上升星座",sys:"星座",order:SIGN_NAMES,get:function(it){var a=F(it).as;return a&&a.asc}},
  {key:"life",label:"生命靈數主命數",sys:"數字",order:LIFE_NUMS,get:function(it){var n=F(it).num;return n&&n.life!=null?String(n.life):null}},
  {key:"gender",label:"性別",sys:"基本",order:["男","女"],get:function(it){return (it.c||{}).gender}}
];
function distribution(items,get,order){
  var m={};
  (items||[]).forEach(function(it){var v=get(it);if(v==null||v==="")return;(Array.isArray(v)?v:[v]).forEach(function(x){x=String(x);(m[x]=m[x]||[]).push(it.id)})});
  var out=Object.keys(m).map(function(k){return {value:k,n:m[k].length,ids:m[k]}});
  if(order)out.sort(function(a,b){var i=order.indexOf(a.value), j=order.indexOf(b.value);return (i<0?999:i)-(j<0?999:j)||b.n-a.n});
  else out.sort(function(a,b){return b.n-a.n||(a.value<b.value?-1:a.value>b.value?1:0)});
  return out;
}
/* 條件：{k:"zwStar",palace,v} {k:"zwSihua",hua,v(宮名)} {k:"dayGan",v} {k:"monthZhi",v} {k:"topWx",v} {k:"strong",v} {k:"sun",v} {k:"asc",v}
 *       {k:"life",v} {k:"tag",v} {k:"group",v} {k:"gender",v} {k:"event",v(關鍵字)}；not:true 表示「不符合」 */
var COND_SYS={zwStar:"zw",zwSihua:"zw",dayGan:"bz",monthZhi:"bz",topWx:"bz",strong:"bz",sun:"as",asc:"asc",life:"num"};
function evaluable(it,k){var s=COND_SYS[k.k], f=F(it);if(!s)return true;if(s==="asc")return !!(f.as&&f.as.asc);return !!f[s]}
function matchCond(it,k){
  var f=F(it), c=it.c||{}, v=k.v;
  switch(k.k){
    case "zwStar":if(!f.zw)return false;var st=f.zw.palaces[k.palace]||[];return v==="空宮"?st.length===0:st.indexOf(v)>=0;
    case "zwSihua":return !!f.zw&&f.zw.sihua[k.hua]===v;
    case "dayGan":return !!f.bz&&(f.bz.dayGan===v||f.bz.dayGanWx===v);
    case "monthZhi":return !!f.bz&&f.bz.monthZhi===v;
    case "topWx":return !!f.bz&&f.bz.topWx===v;
    case "strong":return !!f.bz&&f.bz.strong===v;
    case "sun":return !!f.as&&f.as.sun===v;
    case "asc":return !!f.as&&f.as.asc===v;
    case "life":return !!f.num&&String(f.num.life)===String(v);
    case "tag":return (c.tags||[]).indexOf(v)>=0;
    case "group":return (c.group||[]).indexOf(v)>=0;
    case "gender":return c.gender===v;
    case "event":var kw=trim(v).toLowerCase();if(!kw)return false;
      return (c.events||[]).some(function(e){return String(e.text||"").toLowerCase().indexOf(kw)>=0})||String(c.note||"").toLowerCase().indexOf(kw)>=0||(c.tags||[]).some(function(t){return String(t).toLowerCase().indexOf(kw)>=0});
  }
  return false;
}
function matchAll(it,conds){return (conds||[]).every(function(k){var r=matchCond(it,k);return k.not?!r:r})}
function condText(k){
  var t;
  switch(k.k){
    case "zwStar":t=k.v==="空宮"?"紫微"+k.palace+"空宮（沒有主星）":"紫微"+k.palace+"有"+k.v;break;
    case "zwSihua":t="生年化"+k.hua+"在"+k.v;break;
    case "dayGan":t="八字日主"+k.v;break;
    case "monthZhi":t="月令"+k.v+"月";break;
    case "topWx":t="八字五行最旺為"+k.v;break;
    case "strong":t="八字"+k.v;break;
    case "sun":t="太陽"+k.v;break;
    case "asc":t="上升"+k.v;break;
    case "life":t="生命靈數 "+k.v;break;
    case "tag":t="標籤「"+k.v+"」";break;
    case "group":t="分組「"+k.v+"」";break;
    case "gender":t="性別"+k.v;break;
    case "event":t="事件、備註或標籤含「"+k.v+"」";break;
    default:t="（未知條件）";
  }
  return (k.not?"不是：":"")+t;
}
/* 2×2 列聯表：A 為條件組（全部符合），B 為比對組。A 無法判斷（例如沒有出生時間排不出紫微）的命例不計入 */
function crosstab(items,A,B){
  var t={a:0,b:0,c:0,d:0,skipped:0,ids:{a:[],b:[],c:[],d:[]}};
  (items||[]).forEach(function(it){
    if(!(A||[]).every(function(k){return evaluable(it,k)})||!(B||[]).every(function(k){return evaluable(it,k)})){t.skipped++;return}
    var x=matchAll(it,A), y=matchAll(it,B), key=x?(y?"a":"b"):(y?"c":"d");t[key]++;t.ids[key].push(it.id);
  });
  return t;
}
/* ---------- 檢定 ---------- */
/* 互補誤差函數（Numerical Recipes erfcc，相對誤差 < 1.2e-7） */
function erfc(x){
  var z=Math.abs(x), t=1/(1+0.5*z);
  var r=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));
  return x>=0?r:2-r;
}
/* 自由度 1 的卡方右尾機率 */
function chi2p1(x){return !(x>0)?1:erfc(Math.sqrt(x/2))}
function chi2x2(a,b,c,d,yates){
  var n=a+b+c+d, r1=a+b, r2=c+d, c1=a+c, c2=b+d;
  if(!n||!r1||!r2||!c1||!c2)return {chi2:NaN,p:NaN,expectedMin:0,valid:false,n:n};
  var diff=Math.abs(a*d-b*c);if(yates)diff=Math.max(0,diff-n/2);
  var chi=n*diff*diff/(r1*r2*c1*c2), e=[r1*c1/n,r1*c2/n,r2*c1/n,r2*c2/n];
  return {chi2:chi,p:chi2p1(chi),expectedMin:Math.min.apply(null,e),valid:true,n:n};
}
var LF=[0];
function lnFact(n){for(var i=LF.length;i<=n;i++)LF[i]=LF[i-1]+Math.log(i);return LF[n]}
/* Fisher 精確檢定（雙尾：加總機率不大於觀察值的所有表） */
function fisher2x2(a,b,c,d){
  var r1=a+b, r2=c+d, c1=a+c, c2=b+d, n=r1+r2;
  if(!n)return NaN;
  var base=lnFact(r1)+lnFact(r2)+lnFact(c1)+lnFact(c2)-lnFact(n);
  function lp(x){return base-lnFact(x)-lnFact(r1-x)-lnFact(c1-x)-lnFact(r2-c1+x)}
  var p0=lp(a), lo=Math.max(0,c1-r2), hi=Math.min(r1,c1), p=0;
  for(var x=lo;x<=hi;x++){var v=lp(x);if(v<=p0+1e-7)p+=Math.exp(v)}
  return Math.min(1,p);
}

/* ---------- 客戶收款 ---------- */
function sum(arr,f){return arr.reduce(function(s,x){return s+(+f(x)||0)},0)}
function serviceTotals(crm,svc){
  var pays=(crm.payments||[]).filter(function(p){return p.serviceId===svc.id}), refs=(crm.refunds||[]).filter(function(r){return r.serviceId===svc.id});
  var due=+svc.price||0, paid=sum(pays,function(p){return p.amount}), fee=sum(pays,function(p){return p.fee}), refund=sum(refs,function(r){return r.amount});
  var counts=svc.status==="完成"||svc.status==="預約";
  return {due:due,paid:paid,fee:fee,refund:refund,net:paid-fee-refund,outstanding:counts?Math.max(0,due-paid):0};
}
function inMonth(date,ym){return String(date||"").slice(0,7)===ym}
/* 月報：本月實收＝本月收款金額−手續費−本月退款；待收＝本月服務（預約、完成）尚未收齊的金額 */
function monthReport(crm,ym){
  var pays=(crm.payments||[]).filter(function(p){return inMonth(p.date,ym)}), refs=(crm.refunds||[]).filter(function(r){return inMonth(r.date,ym)});
  var svcs=(crm.services||[]).filter(function(s){return inMonth(s.date,ym)}), byPlan={};
  svcs.forEach(function(s){var k=(s.plan&&s.plan.name)||"未指定方案";var o=byPlan[k]=byPlan[k]||{name:k,"預約":0,"完成":0,"未到":0,"取消":0,total:0};o[s.status]=(o[s.status]||0)+1;o.total++});
  var paid=sum(pays,function(p){return p.amount}), fee=sum(pays,function(p){return p.fee}), refund=sum(refs,function(r){return r.amount});
  return {ym:ym,paid:paid,fee:fee,refund:refund,net:paid-fee-refund,outstanding:sum(svcs,function(s){return serviceTotals(crm,s).outstanding}),
    services:svcs.length,done:svcs.filter(function(s){return s.status==="完成"}).length,byPlan:Object.keys(byPlan).map(function(k){return byPlan[k]})};
}
function csvCell(v){v=v==null?"":String(v);return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function toCSV(rows){return "﻿"+rows.map(function(r){return r.map(csvCell).join(",")}).join("\r\n")}

/* ---------- 匯入合併（不覆蓋：同 id 取較新的 updatedAt，時間相同或沒有時間時保留原本的） ---------- */
function mergeById(oldArr,newArr){
  var out=(oldArr||[]).slice(), idx={};
  out.forEach(function(x,i){if(x&&x.id)idx[x.id]=i});
  (newArr||[]).forEach(function(x){
    if(!x||!x.id){if(x&&out.indexOf(x)<0)out.push(x);return}
    if(idx[x.id]==null){idx[x.id]=out.length;out.push(x);return}
    var o=out[idx[x.id]];if((x.updatedAt||"")>(o.updatedAt||""))out[idx[x.id]]=x;
  });
  return out;
}
function mergeCrm(o,n){
  o=o||{};n=n||{};var r=Object.assign({},o);
  ["fields","plans","services","payments","refunds"].forEach(function(k){r[k]=mergeById(o[k],n[k])});
  r.clients=Object.assign({},o.clients||{});
  Object.keys(n.clients||{}).forEach(function(id){
    var a=r.clients[id], b=n.clients[id];
    if(!a){r.clients[id]=b;return}
    var m=Object.assign({},a);Object.keys(b||{}).forEach(function(k){if(m[k]==null||m[k]==="")m[k]=b[k]});
    if(a.custom||b.custom){m.custom=Object.assign({},b.custom||{},a.custom||{})}
    r.clients[id]=m;
  });
  r.version=o.version||n.version||1;
  return r;
}

FT.casesUtil={use:function(lib){L=lib},hashId:hashId,toHalf:toHalf,cnNum:cnNum,parseTime:parseTime,parseDate:parseDate,gzYears:gzYears,
  genderOf:genderOf,parseLine:parseLine,parseList:parseList,timeline:timeline,
  PALACES:PALACES,MAIN_STARS:MAIN_STARS,HUA:HUA,SIGN_NAMES:SIGN_NAMES,WX5:WX5,DAY_GAN:DAY_GAN,MONTH_ZHI:MONTH_ZHI,LIFE_NUMS:LIFE_NUMS,STATS:STATS,
  distribution:distribution,matchCond:matchCond,matchAll:matchAll,evaluable:evaluable,condText:condText,crosstab:crosstab,
  erfc:erfc,chi2p1:chi2p1,chi2x2:chi2x2,fisher2x2:fisher2x2,serviceTotals:serviceTotals,monthReport:monthReport,toCSV:toCSV,
  mergeById:mergeById,mergeCrm:mergeCrm,uniq:uniq};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
