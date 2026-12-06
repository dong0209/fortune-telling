/* 命例研究：一鍵統計分布、跨學派條件篩選、學理驗證（2×2 列聯表與檢定）。全部在這台裝置計算 */
(function(){
var esc=HUB.esc, NKEY="wanxiang.notes";
CASES.registerExport(NKEY);
function util(){return (FT.casesUtil?Promise.resolve():HUB.load(window.CASES_UTIL_SRC||"assets/lib/cases-util.js")).then(function(){return FT.casesUtil})}
function enc(s){return encodeURIComponent(s)}
function nm(c){return c.name||c.nick||"未命名"}
function hourIndex(hh,noTime){if(noTime)return 6;return hh===23?12:Math.floor((hh+1)/2)}
function readNotes(){try{var v=JSON.parse(localStorage.getItem(NKEY));return Array.isArray(v)?v:[]}catch(e){return []}}
function writeNotes(l){localStorage.setItem(NKEY,JSON.stringify(l))}

/* ---------- 每位命例的特徵（記憶體快取，資料有改才重算） ---------- */
var cache={};
function features(c){
  var key=c.id+"|"+c.updatedAt;if(cache[key])return cache[key];
  var f={}, n;
  try{n=FT.birth.normalize(c,window.CITY_DATA)}catch(e){f.err=e.message;return (cache[key]=f)}
  f.noTime=n.noTime;
  try{var B=FT.bazi.chart(n), top=B.power.slice().sort(function(a,b){return b.v-a.v})[0];
    f.bz={dayGan:B.dayMaster,dayGanWx:B.dayMaster+B.dayMasterWx,monthZhi:B.pillars[1].zhi,topWx:top.wx,strong:B.strong?"身強":"身弱"}}catch(e){}
  if(!n.noTime&&window.iztro){try{
    var a=iztro.astro.bySolar(n.y+"-"+n.m+"-"+n.d,hourIndex(n.hh,false),n.gender,true,"zh-TW"), pal={}, sihua={}, sihuaStar={};
    a.palaces.forEach(function(p){pal[p.name]=p.majorStars.map(function(s){return s.name});
      p.majorStars.concat(p.minorStars).forEach(function(s){if(s.mutagen){sihua[s.mutagen]=p.name;sihuaStar[s.mutagen]=s.name}})});
    var ming=(pal["命宮"]||[]).join("")||"空宮", qian=(pal["遷移"]||[]).join("")||"空宮";
    f.zw={palaces:pal,ming:ming,mingQian:ming+"／"+qian,sihua:sihua,sihuaStar:sihuaStar,cls:a.fiveElementsClass};
  }catch(e){}}
  try{if(window.Astronomy){var R=FT.astro.natal(n);f.as={sun:R.planets[0].sign.n,asc:R.asc?R.asc.sign.n:null}}
    else f.as={sun:FT.astro.sunSign(n.civil.m,n.civil.d).n,asc:null}}catch(e){}
  try{f.num={life:FT.numbers.lifePath(c.date).life}}catch(e){}
  return (cache[key]=f);
}
async function prepare(){
  await HUB.need([HUB.DATA_FILES.cities]);
  await Promise.all([HUB.load(HUB.DATA_FILES.iztro).catch(function(){}),HUB.load(HUB.DATA_FILES.astronomy).catch(function(){})]);
  return util();
}
/* 分批計算，不卡畫面 */
function computeAll(list,onProgress,alive){
  return new Promise(function(res){
    var i=0, out=[];
    (function step(){
      if(alive&&!alive())return res(null);
      var t0=Date.now();
      while(i<list.length&&Date.now()-t0<30){out.push({id:list[i].id,c:list[i],f:features(list[i])});i++}
      onProgress(i,list.length);
      if(i<list.length)setTimeout(step,0);else res(out);
    })();
  });
}

HUB.register("research",{title:"命例研究",cat:"life",icon:"研",isNew:true,desc:"用自己的命例做統計：主星、日主、星座分布與學理驗證",render:async function(el,params){
  el.innerHTML=HUB.pageHead("命例研究","把你存的命例拿來做統計：各種命盤特徵的分布、跨學派條件篩選，以及「某個說法在我的命例裡有沒有關聯」的簡單檢定。全部在這台裝置計算，不會上傳。","life");
  var tab=params.tab||"stats";
  el.insertAdjacentHTML("beforeend",'<nav class="cs-tabs" aria-label="命例研究">'+[["stats","分布統計"],["filter","條件篩選"],["verify","學理驗證"]].map(function(t){return '<a href="#/research?tab='+t[0]+'"'+(t[0]===tab?' class="on" aria-current="page"':"")+'>'+t[1]+'</a>'}).join("")+'<a href="#/cases">命例管理</a></nav>');
  var list=CASES.list();
  if(list.length<1){el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><div class="profile-cta"><span>還沒有命例可以統計。先新增或從舊軟體搬入一些命例吧。</span><a class="btn-gold" href="#/cases">前往命例管理</a></div></section>');return}
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad" id="rsBox"><p class="loading" id="rsProg" role="status">準備計算元件…</p><div class="rs-bar"><i id="rsBarIn"></i></div></section><div id="rsMain"></div>');
  var U=await prepare(), alive=function(){return document.body.contains(el)&&document.getElementById("rsMain")};
  var prog=document.getElementById("rsProg"), barIn=document.getElementById("rsBarIn");
  var items=await computeAll(list,function(i,n){if(prog){prog.textContent="計算中 "+i+" / "+n+" 位…";barIn.style.width=Math.round(i/n*100)+"%"}},alive);
  if(!items)return;
  var noTime=items.filter(function(it){return it.f.noTime}).length;
  document.getElementById("rsBox").innerHTML='<p class="small" style="margin:0">共 '+items.length+' 位命例'+(noTime?'，其中 '+noTime+' 位沒有出生時間（紫微與上升星座不計入）':"")+'。'+(items.length<30?'<span class="cs-amber">樣本不多，看到的分布容易受偶然影響。</span>':"")+'</p>';
  var main=document.getElementById("rsMain");
  if(tab==="filter")return filterView(main,items,U);
  if(tab==="verify")return verifyView(main,items,U);
  statsView(main,items,U);
}});

function pickList(items,ids,title){
  var map={};items.forEach(function(it){map[it.id]=it.c});
  return '<h3 style="font-size:16px;margin-bottom:6px">'+esc(title)+'（'+ids.length+' 位）</h3><div class="rs-people">'+ids.map(function(id){var c=map[id];return c?'<a class="tag" href="#/case?id='+enc(id)+'">'+esc(nm(c))+'</a>':""}).join("")+'</div>';
}
/* ---------- 分布統計 ---------- */
function statsView(main,items,U){
  var groups={};U.STATS.forEach(function(s){(groups[s.sys]=groups[s.sys]||[]).push(s)});
  var html='<p class="small muted">點任一長條可以看是哪些人。長條長度是人數，旁邊是人數與占「有資料者」的比例。</p>';
  Object.keys(groups).forEach(function(sys){
    html+='<div class="cat-head"><h2>'+esc(sys)+'</h2></div><div class="rs-grid">'+groups[sys].map(function(s){
      var d=U.distribution(items,s.get,s.order), tot=d.reduce(function(a,x){return a+x.n},0), max=d.reduce(function(a,x){return Math.max(a,x.n)},0);
      return '<section class="panel-box pad rs-card"><h3>'+esc(s.label)+'</h3><p class="small muted" style="margin:0 0 6px">有資料 '+(s.key==="zwLu"||s.key==="zwQuan"||s.key==="zwKe"||s.key==="zwJi"?items.filter(function(it){return it.f.zw}).length:tot)+' 位</p>'+
        (d.length?'<div class="rs-bars">'+d.map(function(x){return '<button type="button" class="rs-row" data-s="'+s.key+'" data-v="'+esc(x.value)+'"><span class="lb">'+esc(x.value)+'</span><span class="bar"><i style="width:'+(max?x.n/max*100:0).toFixed(1)+'%"></i></span><span class="n">'+x.n+'<small>'+Math.round(x.n/tot*100)+'%</small></span></button>'}).join("")+'</div>':'<p class="small muted">沒有可統計的資料。</p>')+'</section>'}).join("")+'</div>';
  });
  main.innerHTML='<section class="panel-box pad" id="rsPick" hidden></section>'+html;
  var pick=document.getElementById("rsPick");
  main.querySelectorAll(".rs-row").forEach(function(b){b.onclick=function(){
    var s=U.STATS.filter(function(x){return x.key===b.dataset.s})[0], d=U.distribution(items,s.get,s.order).filter(function(x){return x.value===b.dataset.v})[0];
    pick.hidden=false;pick.innerHTML=pickList(items,d?d.ids:[],s.label+"："+b.dataset.v)+'<p style="margin:10px 0 0"><button class="btn-text" id="rsPickX">關閉</button></p>';
    document.getElementById("rsPickX").onclick=function(){pick.hidden=true};
    pick.scrollIntoView({behavior:"smooth",block:"start"});
  }});
}

/* ---------- 條件編輯器（篩選與驗證共用） ---------- */
var COND_TYPES=[["zwStar","紫微：某宮主星"],["zwSihua","紫微：生年四化落宮"],["dayGan","八字：日主"],["monthZhi","八字：月令"],["topWx","八字：最旺五行"],["strong","八字：身強弱"],
  ["sun","星座：太陽"],["asc","星座：上升"],["life","生命靈數"],["tag","標籤"],["group","分組"],["gender","性別"],["event","事件／備註關鍵字"]];
function opts(list,v){return list.map(function(x){var val=Array.isArray(x)?x[0]:x, lab=Array.isArray(x)?x[1]:x;return '<option value="'+esc(val)+'"'+(String(val)===String(v)?" selected":"")+'>'+esc(lab)+'</option>'}).join("")}
function condRow(k,U){
  var T=Object.keys(CASES.tags()).sort(), G=Object.keys(CASES.groups()).sort(), p="";
  switch(k.k){
    case "zwStar":p='<select data-p="palace">'+opts(U.PALACES,k.palace)+'</select><select data-p="v">'+opts(U.MAIN_STARS.concat(["空宮"]),k.v)+'</select>';break;
    case "zwSihua":p='<select data-p="hua">'+opts(U.HUA.map(function(h){return [h,"化"+h]}),k.hua)+'</select><span class="small muted">在</span><select data-p="v">'+opts(U.PALACES,k.v)+'</select>';break;
    case "dayGan":p='<select data-p="v">'+opts(U.DAY_GAN.map(function(x){return [x.charAt(0),x]}),k.v)+'</select>';break;
    case "monthZhi":p='<select data-p="v">'+opts(U.MONTH_ZHI.map(function(x){return [x,x+"月"]}),k.v)+'</select>';break;
    case "topWx":p='<select data-p="v">'+opts(U.WX5,k.v)+'</select>';break;
    case "strong":p='<select data-p="v">'+opts(["身強","身弱"],k.v)+'</select>';break;
    case "sun":case "asc":p='<select data-p="v">'+opts(U.SIGN_NAMES,k.v)+'</select>';break;
    case "life":p='<select data-p="v">'+opts(U.LIFE_NUMS,k.v)+'</select>';break;
    case "tag":p=T.length?'<select data-p="v">'+opts(T,k.v)+'</select>':'<span class="small muted">還沒有任何標籤</span>';break;
    case "group":p=G.length?'<select data-p="v">'+opts(G,k.v)+'</select>':'<span class="small muted">還沒有任何分組</span>';break;
    case "gender":p='<select data-p="v">'+opts(["男","女"],k.v)+'</select>';break;
    case "event":p='<input data-p="v" value="'+esc(k.v||"")+'" placeholder="例如 企劃、創業" style="max-width:180px">';break;
  }
  return '<div class="rs-cond"><select data-p="k" aria-label="條件類型">'+opts(COND_TYPES,k.k)+'</select>'+p+'<label class="small"><input type="checkbox" data-p="not"'+(k.not?" checked":"")+' style="width:auto">不符合</label><button type="button" class="btn-text" data-rm aria-label="移除條件">✕</button></div>';
}
function condEditor(box,conds,U,onChange){
  function draw(){box.innerHTML=conds.map(function(k){return condRow(k,U)}).join("")+'<button type="button" class="btn-line" data-add>＋ 加一個條件</button>';
    box.querySelectorAll(".rs-cond").forEach(function(row,i){
      row.querySelectorAll("[data-p]").forEach(function(inp){inp.onchange=inp.oninput=function(){
        var p=inp.dataset.p;
        if(p==="k"){conds[i]={k:inp.value};fill(conds[i]);draw()}
        else if(p==="not")conds[i].not=inp.checked;
        else conds[i][p]=inp.value;
        if(onChange)onChange();
      }});
      row.querySelector("[data-rm]").onclick=function(){conds.splice(i,1);draw();if(onChange)onChange()};
    });
    box.querySelector("[data-add]").onclick=function(){var k={k:"zwStar"};fill(k);conds.push(k);draw();if(onChange)onChange()};
  }
  function fill(k){var tmp=document.createElement("div");tmp.innerHTML=condRow(k,U);tmp.querySelectorAll("select[data-p]").forEach(function(s){var p=s.dataset.p;if(p!=="k"&&k[p]==null)k[p]=s.value})}
  conds.forEach(fill);draw();
  return {fill:fill,draw:draw};
}

/* ---------- 條件篩選 ---------- */
function filterView(main,items,U){
  var conds=[{k:"zwStar",palace:"命宮",v:"天機"}];
  main.innerHTML='<section class="panel-box pad"><h2 style="font-size:18px">跨學派條件篩選</h2><p class="small muted">可以疊多個條件（紫微、八字、星座、數字、標籤、分組），找出同時符合全部條件的命例。勾「不符合」代表排除。</p><div id="rfConds"></div>'+
    '<p style="margin:12px 0 0"><button class="btn-gold" id="rfRun">找出符合的命例</button></p><div id="rfOut" class="result"></div></section>';
  condEditor(document.getElementById("rfConds"),conds,U);
  document.getElementById("rfRun").onclick=function(){
    var ev=items.filter(function(it){return conds.every(function(k){return U.evaluable(it,k)})}), hit=ev.filter(function(it){return U.matchAll(it,conds)});
    var out=document.getElementById("rfOut");
    out.innerHTML='<p class="small">條件：'+conds.map(function(k){return esc(U.condText(k))}).join(" 而且 ")+'</p>'+
      '<p>符合 <b class="num">'+hit.length+'</b> 位（可判斷的 '+ev.length+' 位中'+(ev.length?'占 '+Math.round(hit.length/ev.length*100)+'%':'')+'）'+(items.length-ev.length?'<span class="small muted">；'+(items.length-ev.length)+' 位因缺出生時間等原因無法判斷</span>':"")+'</p>'+
      (hit.length?pickList(items,hit.map(function(it){return it.id}),"符合的命例"):"");
  };
}

/* ---------- 學理驗證 ---------- */
function fmtP(p){return isNaN(p)?"—":p<0.001?"< 0.001":p.toFixed(3)}
function verifyView(main,items,U){
  var notes=readNotes(), condA=[{k:"zwStar",palace:"命宮",v:"天機"}], condB=[{k:"event",v:""}];
  main.innerHTML='<section class="panel-box pad"><h2 style="font-size:18px">記下一個說法來驗證</h2>'+
    '<p class="notice soft small">這裡只看「條件 A」和「特徵 B」在你的命例裡<b>有沒有關聯</b>，<b>不判定說法是否成立</b>；樣本少時結果不可靠，命例的收集方式（例如多半是來問事業的客戶）也會造成偏差。</p>'+
    '<div class="field"><label for="vfText">說法</label><input id="vfText" maxlength="120" placeholder="例如：命宮天機的人多從事企劃"></div>'+
    '<p class="lab" style="margin:8px 0 4px">條件 A（命盤特徵）</p><div id="vfA"></div>'+
    '<p class="lab" style="margin:12px 0 4px">要比對的 B（通常是標籤或事件關鍵字）</p><div id="vfB"></div>'+
    '<p style="margin:12px 0 0"><button class="btn-line" id="vfTry">先算算看</button> <button class="btn-gold" id="vfSave">存成筆記並計算</button></p><div id="vfOut" class="result"></div></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">我的學理筆記</h2><div id="vfNotes"></div></section>';
  condEditor(document.getElementById("vfA"),condA,U);
  condEditor(document.getElementById("vfB"),condB,U);
  function clone(x){return JSON.parse(JSON.stringify(x))}
  document.getElementById("vfTry").onclick=function(){document.getElementById("vfOut").innerHTML=resultHTML(items,U,condA,condB)};
  document.getElementById("vfSave").onclick=function(){
    var text=document.getElementById("vfText").value.trim()||U.condText(condA[0]||{})+" 與 "+U.condText(condB[0]||{});
    var t=U.crosstab(items,condA,condB), now=new Date().toISOString();
    notes.unshift({id:CASES.uid(),text:text,condA:clone(condA),condB:clone(condB),createdAt:now,updatedAt:now,last:{a:t.a,b:t.b,c:t.c,d:t.d,p:U.fisher2x2(t.a,t.b,t.c,t.d),at:now}});
    writeNotes(notes);document.getElementById("vfOut").innerHTML=resultHTML(items,U,condA,condB);drawNotes();
  };
  function drawNotes(){
    var box=document.getElementById("vfNotes");
    /* 匯入的筆記可能缺欄位（舊版或手改的備份），顯示時一律補預設值 */
    notes.forEach(function(n){if(!Array.isArray(n.condA))n.condA=[];if(!Array.isArray(n.condB))n.condB=[]});
    box.innerHTML=notes.length?notes.map(function(n,i){return '<div class="rs-note"><div class="rs-note-h"><b>'+esc(n.text||"（未命名說法）")+'</b><span class="small muted">'+esc(String(n.createdAt||n.updatedAt||"").slice(0,10))+'</span></div>'+
      '<p class="small muted" style="margin:2px 0">A：'+(n.condA.map(function(k){return esc(U.condText(k))}).join(" 而且 ")||"（未設定）")+'　B：'+(n.condB.map(function(k){return esc(U.condText(k))}).join(" 而且 ")||"（未設定）")+'</p>'+
      (n.last?'<p class="small" style="margin:2px 0">上次計算（'+esc(String(n.last.at).slice(0,10))+'）：A 且 B '+n.last.a+' 位、Fisher p '+fmtP(n.last.p)+'</p>':"")+
      '<p style="margin:4px 0 0"><button class="btn-line" data-run="'+i+'">用目前命例重算</button> <button class="btn-text cs-danger" data-del="'+i+'">刪除</button></p><div class="result" id="vfR'+i+'"></div></div>'}).join("")
      :'<p class="small muted">還沒有筆記。</p>';
    box.querySelectorAll("[data-run]").forEach(function(b){b.onclick=function(){var n=notes[+b.dataset.run], t=U.crosstab(items,n.condA,n.condB), now=new Date().toISOString();
      n.last={a:t.a,b:t.b,c:t.c,d:t.d,p:U.fisher2x2(t.a,t.b,t.c,t.d),at:now};n.updatedAt=now;writeNotes(notes);
      document.getElementById("vfR"+b.dataset.run).innerHTML=resultHTML(items,U,n.condA,n.condB)}});
    box.querySelectorAll("[data-del]").forEach(function(b){b.onclick=function(){if(!confirm("刪除這則筆記？"))return;notes.splice(+b.dataset.del,1);writeNotes(notes);drawNotes()}});
  }
  drawNotes();
}
function resultHTML(items,U,A,B){
  if(!A.length||!B.length)return '<p class="small cs-amber">A 和 B 都至少要有一個條件。</p>';
  if(B.some(function(k){return k.k==="event"&&!String(k.v||"").trim()}))return '<p class="small cs-amber">請填寫 B 的關鍵字。</p>';
  var t=U.crosstab(items,A,B), n=t.a+t.b+t.c+t.d, X=U.chi2x2(t.a,t.b,t.c,t.d), fp=U.fisher2x2(t.a,t.b,t.c,t.d);
  var pA=t.a+t.b?t.a/(t.a+t.b):NaN, pN=t.c+t.d?t.c/(t.c+t.d):NaN;
  function pct(x){return isNaN(x)?"—":Math.round(x*100)+"%"}
  var small=!X.valid||X.expectedMin<5||n<20;
  var verdict=isNaN(fp)?"資料不足，無法計算。":fp<0.05?"在你的命例裡，A 和 B 看起來有關聯（p < 0.05）。這只代表數字上不太像純屬巧合，不代表說法成立，也不代表因果。":"在你的命例裡，看不出 A 和 B 有明顯關聯（p ≥ 0.05）。這不代表說法錯誤，可能只是樣本不夠。";
  return '<div class="tscroll"><table class="rs-ct"><thead><tr><th></th><th>有 B</th><th>沒有 B</th><th>合計</th><th>有 B 的比例</th></tr></thead><tbody>'+
    '<tr><th>符合 A</th><td class="num">'+t.a+'</td><td class="num">'+t.b+'</td><td class="num">'+(t.a+t.b)+'</td><td class="num">'+pct(pA)+'</td></tr>'+
    '<tr><th>不符合 A</th><td class="num">'+t.c+'</td><td class="num">'+t.d+'</td><td class="num">'+(t.c+t.d)+'</td><td class="num">'+pct(pN)+'</td></tr>'+
    '<tr><th>合計</th><td class="num">'+(t.a+t.c)+'</td><td class="num">'+(t.b+t.d)+'</td><td class="num">'+n+'</td><td class="num">'+pct(n?(t.a+t.c)/n:NaN)+'</td></tr></tbody></table></div>'+
    '<p class="small" style="margin:8px 0 2px">符合 A 的人當中 <b>'+pct(pA)+'</b> 有 B；不符合 A 的人當中 <b>'+pct(pN)+'</b> 有 B。'+(t.skipped?'（'+t.skipped+' 位因缺出生時間等原因無法判斷，未計入）':"")+'</p>'+
    '<div class="mini-kv" style="margin:8px 0"><div><span>卡方值（自由度 1）</span>'+(X.valid?X.chi2.toFixed(3):"—")+'</div><div><span>卡方檢定 p 值</span>'+fmtP(X.p)+'</div><div><span>Fisher 精確檢定 p 值</span>'+fmtP(fp)+'</div></div>'+
    (small?'<p class="small cs-amber">樣本少（有格子的期望人數小於 5 或總數不到 20），請以 Fisher 精確檢定為主，而且結果很不穩定。</p>':"")+
    '<p class="small">'+esc(verdict)+'</p><p class="small muted">提醒：只看有沒有關聯，不判定說法是否成立，樣本少時不可靠。</p>'+
    (t.a?'<details><summary class="small">看「符合 A 且有 B」的 '+t.a+' 位</summary>'+pickList(items,t.ids.a,"符合 A 且有 B")+'</details>':"");
}
})();
