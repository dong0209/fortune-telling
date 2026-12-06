/* 命盤：八字（第二期）
 * 四柱、十神、藏干、納音、十二長生、神煞（點開看查法）、旺衰分數、大運流年流月、四柱反查、流派設定、教學盤、稱骨、看紫微。
 * 網址參數：case（命例）、d／t／g（臨時生辰，不存檔）、year（流年）、view=teach、settings=1、gz（反查的四柱） */
(function(){
var C=FT.core, esc=HUB.esc, S=FT.shensha;
var WX_COLOR={木:"#62C6A2",火:"#D9644B",土:"#C9A15A",金:"#E8E2CF",水:"#5B8FE0"};
var RKEY="wanxiang.rules.bazi";
var RULES=[
  {key:"ziSect",label:"晚子時（23:00–24:00）的日柱",def:"2",opts:[["2","日柱算當日，時柱用次日的子時（通行，本站預設）"],["1","日柱算次日（夜子時換日）"]],desc:"晚上 11 點後出生，日柱要不要換成隔天。兩派都很常見。"},
  {key:"solar",label:"真太陽時",def:"profile",opts:[["profile","依生辰資料裡的勾選"],["on","一律換算成真太陽時"],["off","一律用鐘錶時間"]],desc:"真太陽時依出生地經度與均時差修正，時辰交界附近出生的人差別最大。"},
  {key:"yunSect",label:"起運歲數算法",def:"1",opts:[["1","三天折一歲、一天折四個月（傳統）"],["2","精確換算到分鐘（一個時辰折十天）"]],desc:"從出生到下一個（或上一個）節氣的時間換算成起運歲數。"},
  {key:"order",label:"四柱顯示順序",def:"ymdh",opts:[["ymdh","年 月 日 時（由左到右）"],["hdmy","時 日 月 年（傳統直書由右到左）"]],desc:"只影響顯示，不影響計算。"}
];
function getRules(){var o={};RULES.forEach(function(r){o[r.key]=r.def});try{var s=JSON.parse(localStorage.getItem(RKEY));if(s&&typeof s==="object")RULES.forEach(function(r){if(s[r.key]!=null&&r.opts.some(function(x){return x[0]===String(s[r.key])}))o[r.key]=String(s[r.key])})}catch(e){}return o}
function saveRules(o){localStorage.setItem(RKEY,JSON.stringify(o))}
if(typeof CASES!=="undefined"&&CASES.registerExport){CASES.registerExport(RKEY);if(FT.ziwei)CASES.registerExport(FT.ziwei.RKEY)}
var HOUR_TIME={早子時:"00:30",丑時:"02:00",寅時:"04:00",卯時:"06:00",辰時:"08:00",巳時:"10:00",午時:"12:00",未時:"14:00",申時:"16:00",酉時:"18:00",戌時:"20:00",亥時:"22:00",晚子時:"23:30"};
var MONTH_NAME=["正月（寅）","二月（卯）","三月（辰）","四月（巳）","五月（午）","六月（未）","七月（申）","八月（酉）","九月（戌）","十月（亥）","冬月（子）","臘月（丑）"];
function $(id){return document.getElementById(id)}
function yy(ch){var g=C.GAN.indexOf(ch);if(g>=0)return (g%2?"陰":"陽")+C.WX[C.GAN_WX[g]];var z=C.ZHI.indexOf(ch);return z>=0?(z%2?"陰":"陽")+C.WX[C.ZHI_WX[z]]:""}
function pad2(n){return (n<10?"0":"")+n}

/* ---------- 排誰的盤 ---------- */
function subjectOf(params){
  if(/^\d{4}-\d{1,2}-\d{1,2}$/.test(params.d||"")){
    var me=HUB.profile(), ok=/^\d{1,2}:\d{2}$/.test(params.t||"");
    return {temp:true,date:params.d,time:ok?params.t:null,noTime:!ok,gender:params.g==="男"?"男":"女",city:me?+me.city||0:0,solar:false,nick:"臨時生辰"};
  }
  return typeof CASES!=="undefined"?CASES.subject(params):HUB.profile();
}
function whoOf(s){return s?(s.temp?"臨時生辰":s.isSelf?"我":(s.nick||s.name||"命例")):"我"}
function normDate(s){var a=String(s).split("-").map(Number);return a.length===3?a[0]+"-"+pad2(a[1])+"-"+pad2(a[2]):""}
function caseBar(params){
  var list=typeof CASES!=="undefined"?CASES.list().filter(function(c){return c.date}):[];
  var self=typeof CASES!=="undefined"?CASES.self():null, cur=params.d?"__temp":(params.case||(self&&self.id)||"");
  var g=params.g==="男"?"男":"女";
  return '<div class="toolbar zw-case"><label class="small muted" for="bzCase">排誰的盤</label><select id="bzCase" style="max-width:240px">'+(self&&self.id?"":'<option value="">我</option>')+
    list.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===cur?" selected":"")+'>'+esc(c.nick||c.name||c.date)+(c.isSelf?"（我）":"")+'</option>'}).join("")+
    '<option value="__temp"'+(cur==="__temp"?" selected":"")+'>臨時輸入生辰…</option></select>'+
    '<form id="bzTmp" class="zw-tmp"'+(cur==="__temp"?"":" hidden")+'><input type="date" id="bzTmpD" min="1900-01-01" max="2100-12-31" value="'+esc(params.d?normDate(params.d):"")+'" aria-label="出生日期（國曆）">'+
    '<input type="time" id="bzTmpT" value="'+esc(params.t||"")+'" aria-label="出生時間（鐘錶時間）"><select id="bzTmpG" aria-label="性別"><option'+(g==="女"?" selected":"")+'>女</option><option'+(g==="男"?" selected":"")+'>男</option></select>'+
    '<button class="btn-line" type="submit">排盤</button><span class="small muted">不存檔；以鐘錶時間排盤</span></form></div>';
}
function bindCaseBar(){
  var sel=$("bzCase"), f=$("bzTmp");if(!sel)return;
  sel.addEventListener("change",function(){if(sel.value==="__temp"){f.hidden=false;$("bzTmpD").focus();return}location.hash="#/bazi"+(sel.value?"?case="+encodeURIComponent(sel.value):"")});
  f.addEventListener("submit",function(e){e.preventDefault();var d=$("bzTmpD").value, t=$("bzTmpT").value;if(!d){$("bzTmpD").focus();return}
    location.hash="#/bazi?d="+d+(t?"&t="+encodeURIComponent(t):"")+"&g="+encodeURIComponent($("bzTmpG").value)});
}
function sameSubject(mod,params,extra){
  var q=[];if(params.case)q.push("case="+encodeURIComponent(params.case));
  if(params.d){q.push("d="+encodeURIComponent(params.d));if(params.t)q.push("t="+encodeURIComponent(params.t));if(params.g)q.push("g="+encodeURIComponent(params.g))}
  Object.keys(extra||{}).forEach(function(k){if(extra[k]!=null&&extra[k]!=="")q.push(k+"="+encodeURIComponent(extra[k]))});
  return "#/"+mod+(q.length?"?"+q.join("&"):"");
}

/* ---------- 頁面 ---------- */
HUB.register("bazi",{title:"八字排盤",cat:"chart",icon:"八",isNew:true,desc:"四柱、十神、神煞、旺衰、大運流年流月、四柱反查、稱骨",render:async function(el,params){
  el.innerHTML=HUB.pageHead("八字排盤","依出生地真太陽時排出四柱八字，列出十神、藏干、納音、十二長生、神煞、旺衰、大運流年與流月；也可以用四柱反查出生日期。","chart");
  var R=getRules(), subj=subjectOf(params);
  el.insertAdjacentHTML("beforeend",caseBar(params));bindCaseBar();
  if(!subj){HUB.needProfile(el,"八字排盤需要出生日期、時間與出生地。");el.insertAdjacentHTML("beforeend",revHTML(params));bindRev(el,params,R,null);return}
  var p=Object.assign({},subj);if(R.solar==="on")p.solar=true;else if(R.solar==="off")p.solar=false;
  var n=await HUB.normalized(p), B=FT.bazi.chart(n,{ziSect:+R.ziSect,yunSect:+R.yunSect});
  var thisYear=new Date().getFullYear(), yr=+(params.year||0);if(!(yr>=1800&&yr<=2200))yr=thisYear;
  var st={el:el,params:params,subj:subj,n:n,B:B,R:R,year:yr,teach:params.view==="teach",ss:S.compute(B.pillars)};
  var isCase=!!params.case&&subj.id===params.case;
  el.insertAdjacentHTML("beforeend",
    '<p class="small muted" style="margin:0 0 10px">'+esc(whoOf(subj))+'・'+HUB.profileSummary(subj)+(subj.temp?"":'　<a href="'+(isCase?"#/case?id="+encodeURIComponent(subj.id):"#/me")+'">修改生辰</a>')+'<br>'+esc(B.lunarText)+'・屬'+esc(B.animal)+'・'+esc(n.note)+'</p>'+
    '<div class="zw-bar"><div class="tabs" role="tablist" aria-label="看盤方式"><button type="button" role="tab" data-v="std" aria-selected="'+!st.teach+'">標準盤</button><button type="button" role="tab" data-v="teach" aria-selected="'+st.teach+'">教學盤</button></div>'+
    '<div class="zw-opts"><a class="btn-line" href="'+esc(sameSubject("ziwei",params))+'">看紫微</a><button type="button" class="btn-line" id="bzGear" aria-expanded="false" aria-controls="bzSet">⚙ 流派設定</button><button type="button" class="btn-gold" id="bzShot">存成圖片</button></div></div>'+
    '<section class="panel-box pad" id="bzSet" hidden></section>'+
    '<section class="panel-box pad" id="bzMain" data-share></section>'+
    '<section class="panel-box pad" id="bzTeach"'+(st.teach?"":" hidden")+'></section>'+
    '<div class="grid2"><section class="panel-box pad bz-ws" id="bzWs"></section><section class="panel-box pad" id="bzPow"></section></div>'+
    '<section class="panel-box pad" id="bzSs"></section>'+
    '<section class="panel-box pad" id="bzYun"></section>'+
    '<div class="grid2"><section class="panel-box pad" id="bzCg"></section><section class="panel-box pad" id="bzLink"></section></div>'+
    revHTML(params)+'<dialog id="bzDlg" class="bz-dlg"></dialog>');
  el.querySelectorAll(".zw-bar [data-v]").forEach(function(b){b.addEventListener("click",function(){st.teach=b.dataset.v==="teach";el.querySelectorAll(".zw-bar [data-v]").forEach(function(x){x.setAttribute("aria-selected",String(x===b))});syncUrl(st);drawMain(st);drawTeach(st)})});
  $("bzGear").addEventListener("click",function(){var s=$("bzSet");s.hidden=!s.hidden;this.setAttribute("aria-expanded",String(!s.hidden));if(!s.hidden)drawSettings(st)});
  $("bzShot").addEventListener("click",function(){var b=this;if(typeof HUB.shareImage!=="function"){alert("分享圖功能尚未載入");return}b.disabled=true;HUB.shareImage($("bzMain"),{title:"八字・"+whoOf(subj),filename:"萬象羅盤-八字"}).catch(function(e){alert(e.message)}).then(function(){b.disabled=false})});
  el.addEventListener("click",function(e){var b=e.target.closest("[data-ss]");if(b)showSs(st,b.dataset.ss)});
  if(params.settings==="1"){$("bzSet").hidden=false;$("bzGear").setAttribute("aria-expanded","true");drawSettings(st)}
  drawMain(st);drawTeach(st);drawWs(st);drawPow(st);drawSs(st);drawYun(st);drawCg(st);drawLink(st);
  bindRev(el,params,R,subj);
}});
function syncUrl(st){
  var P=st.params, q=[];["case","d","t","g"].forEach(function(k){if(P[k])q.push(k+"="+encodeURIComponent(P[k]))});
  if(st.teach)q.push("view=teach");if(st.year!==new Date().getFullYear())q.push("year="+st.year);if(P.embed)q.push("embed="+P.embed);
  try{history.replaceState(null,"","#/bazi"+(q.length?"?"+q.join("&"):""))}catch(e){}
}
function order(st,arr){return st.R.order==="hdmy"?arr.slice().reverse():arr}
function drawMain(st){
  var B=st.B, idx=order(st,[0,1,2,3]);
  var pill=idx.map(function(i){var x=B.pillars[i];
    var ss=st.ss.byPillar[i].map(function(s){return '<button type="button" class="'+s.kind+'" data-ss="'+s.key+'" title="由'+esc(s.by)+'查得">'+esc(s.name)+'</button>'}).join("");
    return '<div class="pillar'+(i===2?" day":"")+'"><div class="pos">'+x.label+'</div><div class="god">'+esc(x.ganGod)+'</div><div class="gz">'+(x.unknown?"？":esc(x.gan)+(st.teach?'<span class="bz-yy">'+yy(x.gan)+'</span>':"")+'<br>'+esc(x.zhi)+(st.teach?'<span class="bz-yy">'+yy(x.zhi)+'</span>':""))+'</div>'+
      '<div class="small muted">'+(x.unknown?"時間不詳":esc(x.hide.join(" ")))+'</div><div class="god">'+(x.unknown?"":esc(x.hideGod.join(" ")))+'</div><div class="bz-ss">'+ss+'</div></div>'}).join("");
  var rows=idx.map(function(i){var x=B.pillars[i];return '<tr><td>'+x.label+'</td><td>'+(x.unknown?"—":x.gan+x.zhi)+'</td><td>'+(x.unknown?"—":x.ganWx+x.zhiWx)+'</td><td>'+(x.unknown?"—":esc(x.nayin))+'</td><td>'+(x.unknown?"—":esc(x.dishi))+'</td><td>'+(x.unknown?"—":esc(x.xunkong))+'</td></tr>'}).join("");
  var ys=B.yunStart;
  $("bzMain").className="panel-box pad"+(st.teach?" bz-teach":"");
  $("bzMain").innerHTML='<p class="eyebrow"><span>四柱</span>Four Pillars</p><div class="pillars">'+pill+'</div>'+
    '<p class="small muted" style="margin:4px 0 0">柱下方的小標籤是神煞，點一下看查法。</p>'+
    '<div class="tscroll" style="margin-top:10px"><table><thead><tr><th>柱</th><th>干支</th><th>五行</th><th>納音</th><th>十二長生</th><th>旬空</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<div class="mini-kv" style="margin-top:10px"><div><span>命宮</span>'+esc(B.mingGong)+'</div><div><span>身宮</span>'+esc(B.shenGong)+'</div><div><span>胎元</span>'+esc(B.taiYuan)+'</div><div><span>起運</span>'+ys.y+' 年 '+ys.m+' 個月'+(ys.d?" "+ys.d+" 天":"")+(B.yunSect===2&&ys.h?" "+ys.h+" 小時":"")+'後（'+(ys.forward?"順":"逆")+'行）</div></div>';
}
function drawTeach(st){
  var box=$("bzTeach");box.hidden=!st.teach;if(!st.teach)return;
  var B=st.B, dm=B.dayMaster;
  var items=order(st,[0,1,2,3]).map(function(i){var x=B.pillars[i];if(x.unknown)return '<li><b>'+x.label+'</b>：時間不詳</li>';
    var g=i===2?"日干「"+dm+"」（"+yy(dm)+"）就是日主，代表自己，其他字都拿來和它比較。":FT.bazi.shishen(dm,x.gan).why;
    var hid=x.hide.map(function(h){var s=FT.bazi.shishen(dm,h);return h+"＝"+s.name}).join("、");
    return '<li><b>'+x.label+' '+esc(x.gan+x.zhi)+'</b>　天干 '+esc(x.gan)+'（'+yy(x.gan)+'）、地支 '+esc(x.zhi)+'（'+yy(x.zhi)+'）<br><span class="small">'+esc(g)+'</span><br><span class="small muted">地支藏干：'+esc(hid)+'（藏干依本氣、中氣、餘氣排列，十神同樣用日主比較）</span></li>'}).join("");
  box.innerHTML='<p class="eyebrow"><span>教學盤</span>How It Works</p><h2 style="font-size:18px">每個字的五行陰陽與十神由來</h2>'+
    '<p class="small muted">十神口訣：同我者比劫、我生者食傷、我剋者財、剋我者官殺、生我者印；五行相同陰陽也相同取「偏」的一個（比肩、食神、偏財、七殺、偏印），陰陽不同取另一個。</p><ul class="notes bz-why">'+items+'</ul>';
}
function drawWs(st){
  var w=st.B.ws;
  function row(lb,o){return '<div class="meter-row"><span>'+lb+'</span><div class="bar"><i style="width:'+Math.round(o.score/o.max*100)+'%;background:var(--gold)"></i></div><span class="num">'+o.score+' / '+o.max+'</span></div><p class="small muted" style="margin:-4px 0 8px">'+esc(o.text)+'</p>'}
  $("bzWs").innerHTML='<p class="eyebrow"><span>旺衰</span>Strength</p><h2 style="font-size:18px;margin-bottom:8px">日主'+esc(st.B.dayMaster+st.B.dayMasterWx)+'：'+esc(w.label)+'（'+w.total+' 分）</h2>'+
    row("得令（月令）",w.ling)+row("得地（通根）",w.di)+row("得勢（幫扶）",w.shi)+
    '<p class="small muted">50 分以上偏強、以下偏弱。本站簡化計分：得令看月支五行對日主是旺相休囚死，得地看四支藏干有沒有日主的根，得勢看年月時天干的比劫與印。格局與調候沒有納入。</p>';
}
function drawPow(st){
  var B=st.B;
  var power=B.power.map(function(w){return '<div class="meter-row"><span>'+w.wx+'</span><div class="bar"><i style="width:'+w.pct+'%;background:'+WX_COLOR[w.wx]+'"></i></div><span class="num">'+w.pct+'%</span></div>'}).join("");
  $("bzPow").innerHTML='<p class="eyebrow"><span>五行</span>Elements</p><h2 style="font-size:18px;margin-bottom:8px">五行力量（同黨 '+B.ratio+'%）</h2>'+power+
    '<p class="read" style="margin:10px 0 0">喜用五行：<b style="color:var(--gold-bright)">'+B.fav.join("、")+'</b>。'+(B.strong?"日主力量足，喜歡能發揮、消耗與約束自己的五行（食傷、財、官殺）。":"日主力量偏弱，喜歡生扶自己的五行（印、比劫）。")+'</p><p class="small muted">採簡化權重（天干 1、地支藏干依本中餘氣、月令加倍），僅供參考。</p>';
}
function drawSs(st){
  var items=st.ss.items, POS=["年柱","月柱","日柱","時柱"];
  var list=items.map(function(x){return '<button type="button" class="'+x.kind+'" data-ss="'+x.key+'">'+esc(x.name)+'<small>'+esc(x.hits.map(function(h){return POS[h.pos]}).join("、"))+'</small></button>'}).join("");
  $("bzSs").innerHTML='<p class="eyebrow"><span>神煞</span>Symbolic Stars</p><h2 style="font-size:18px;margin-bottom:8px">命局神煞 '+items.length+' 個</h2>'+
    (list?'<div class="bz-sslist">'+list+'</div>':'<p class="small">命局沒有查到清單內的神煞。</p>')+
    '<p class="small muted" style="margin:8px 0 0">神煞是古人用來提示某些特質的記號，吉神不代表一定好、凶煞也不代表一定壞，要配合五行喜忌與十神來看。</p>'+
    '<details style="margin-top:8px"><summary class="small">全部 '+S.LIST.length+' 個神煞的查法</summary><ul class="notes">'+S.LIST.map(function(x){return '<li><button type="button" class="btn-text" data-ss="'+x.key+'">'+esc(x.name)+'</button>（'+esc(x.kind)+'）'+esc(x.rule)+'</li>'}).join("")+'</ul></details>';
}
function showSs(st,key){
  var x=S.BY_KEY[key];if(!x)return;
  var it=st.ss.items.filter(function(i){return i.key===key})[0], POS=["年柱","月柱","日柱","時柱"], d=$("bzDlg");
  d.innerHTML='<div class="dlg-head"><h3>'+esc(x.name)+' <span class="tag">'+esc(x.kind)+'</span></h3><button type="button" class="btn-text" data-x>關閉</button></div>'+
    '<h4>查法</h4><p class="read">'+esc(x.rule)+'</p><h4>白話</h4><p class="read">'+esc(x.plain)+'</p>'+
    '<h4>你的命局</h4><p class="read">'+(it?it.hits.map(function(h){var p=st.B.pillars[h.pos];return POS[h.pos]+" "+p.gan+p.zhi+"（由"+h.by+"查得）"}).join("；"):"命局沒有這個神煞。")+'</p>';
  d.querySelector("[data-x]").onclick=function(){d.close()};
  if(d.showModal)d.showModal();else d.setAttribute("open","");
}
function drawYun(st){
  var B=st.B, yr=st.year, now=new Date().getFullYear();
  var cur=B.dayun.filter(function(x){return yr>=x.startYear&&yr<=x.endYear})[0];
  var dy=B.dayun.map(function(x,k){var on=x===cur;return '<div role="button" tabindex="0" data-dy="'+k+'" aria-pressed="'+on+'" class="'+(now>=x.startYear&&now<=x.endYear?"now":"")+'"><b>'+esc(x.gz)+'</b>'+x.startAge+'–'+x.endAge+' 歲<br><span class="small muted">'+x.startYear+'–'+x.endYear+'</span></div>'}).join("");
  var from=cur?cur.startYear:yr-4, to=cur?cur.endYear:yr+5, rows=[];
  for(var y=from;y<=to;y++){var x=FT.bazi.liunian(B,y), ss=S.forGz(B.pillars,x.gz).map(function(s){return s.name}), sh=FT.bazi.shishen(B.dayMaster,x.gz.charAt(0));
    rows.push('<tr data-year="'+y+'" class="'+(y===yr?"on":"")+'"><td>'+y+'</td><td>'+esc(x.gz)+'</td><td>'+(sh?sh.name:x.god)+(x.fav?' <span class="saved-pill">喜</span>':"")+'</td><td style="white-space:normal">'+esc(FT.bazi.GOD_TEXT[x.god])+(x.dayRel.indexOf("六沖")>=0?"　流年沖日支，生活與感情變動較大。":"")+(x.yearRel.indexOf("六沖")>=0?"　沖太歲。":"")+'</td><td style="white-space:normal" class="small">'+esc(ss.join("、"))+'</td></tr>')}
  var lm=FT.bazi.liuyue(B,yr).map(function(m){return '<tr><td>'+MONTH_NAME[m.k]+'</td><td>'+esc(m.gz)+'</td><td>'+esc(m.god)+(m.fav?' <span class="saved-pill">喜</span>':"")+'</td><td>'+m.start+' 起</td><td>'+esc((m.dayRel||[]).join("、"))+'</td></tr>'}).join("");
  $("bzYun").innerHTML='<p class="eyebrow"><span>大運流年</span>Decades &amp; Years</p><div class="yun bz-yun">'+dy+'</div>'+
    '<p class="small muted" style="margin:6px 0 0">點大運看那十年的流年；點流年看該年十二個月。'+(cur?"":"（"+yr+" 年在起運之前）")+'</p>'+
    '<div class="grid2" style="margin-top:10px"><div><h3 style="font-size:15px;margin:0 0 4px">流年 '+from+'–'+to+'</h3><div class="tscroll"><table class="bz-rows"><thead><tr><th>年</th><th>干支</th><th>十神</th><th>重點</th><th>神煞</th></tr></thead><tbody>'+rows.join("")+'</tbody></table></div></div>'+
    '<div><h3 style="font-size:15px;margin:0 0 4px">'+yr+' 年流月（以節氣分月）</h3><div class="tscroll"><table><thead><tr><th>月</th><th>干支</th><th>十神</th><th>節氣</th><th>與日支</th></tr></thead><tbody>'+lm+'</tbody></table></div>'+
    '<p class="small muted">流月從每月的「節」開始（例如立春起寅月），不是農曆初一。</p></div></div>'+
    '<p style="margin:14px 0 0"><a class="btn-line" href="career.html">用八字看職涯：前往職運羅盤</a></p>';
  var box=$("bzYun");
  box.onclick=function(e){
    var d=e.target.closest("[data-dy]");if(d){var x=B.dayun[+d.dataset.dy];st.year=now>=x.startYear&&now<=x.endYear?now:x.startYear;syncUrl(st);drawYun(st);return}
    var r=e.target.closest("tr[data-year]");if(r){st.year=+r.dataset.year;syncUrl(st);drawYun(st)}
  };
  box.onkeydown=function(e){if((e.key==="Enter"||e.key===" ")&&e.target.closest("[data-dy]")){e.preventDefault();e.target.click()}};
}
function drawCg(st){
  var B=st.B, box=$("bzCg");
  if(B.pillars[3].unknown){box.innerHTML='<p class="eyebrow"><span>稱骨</span>Bone Weight</p><p class="small">稱骨需要出生時辰，時間不詳時無法計算。</p>';return}
  var c=S.chenggu(B.lunar.yearGz,B.lunar.month,B.lunar.day,B.lunar.timeZhi);
  if(!c){box.innerHTML='<p class="eyebrow"><span>稱骨</span>Bone Weight</p><p class="small">這個生辰查不到稱骨重量。</p>';return}
  box.innerHTML='<p class="eyebrow"><span>稱骨</span>Bone Weight</p><h2 style="font-size:18px;margin:0 0 4px">袁天罡稱骨</h2><div class="bz-cg"><b>'+esc(c.text)+'</b><span class="small muted">（'+c.qian+' 錢）</span></div>'+
    '<p class="small">農曆 '+esc(B.lunar.yearGz)+'年 '+(B.lunar.month<0?"閏":"")+Math.abs(B.lunar.month)+' 月 '+B.lunar.day+' 日 '+esc(B.lunar.timeZhi)+'時：年 '+c.parts.year+'＋月 '+c.parts.month+'＋日 '+c.parts.day+'＋時 '+c.parts.hour+' 錢</p>'+
    '<div id="bzCgVerse"><p class="small muted">歌訣載入中…</p></div>'+
    '<p class="small muted">稱骨是民間流傳的簡易算法，以農曆年月日時查表加總，僅供參考。閏月依月份數字查表。</p>';
  chengguData().then(function(d){var host=$("bzCgVerse");if(host&&st.B===B)host.innerHTML=cgVerseHTML(d,c.qian)});
}
/* 稱骨歌訣：assets/data/chenggu.js（底本＋校對本逐句差異＋原創白話），延遲載入 */
var CG_FILE="assets/data/chenggu.js", CG_DATA=null;
function chengguData(){
  if(CG_DATA)return Promise.resolve(CG_DATA);
  return HUB.load(CG_FILE).then(function(){CG_DATA=(window.FT_DATA||{}).chenggu||null;return CG_DATA},function(){return null});
}
function cgVerseHTML(d,qian){
  var it=d&&d.items?d.items.filter(function(x){return x.qian===qian})[0]:null;
  if(!it)return '<p class="small muted">稱骨歌訣準備中。</p>';
  var src={};(d.sources||[]).forEach(function(s){src[s.id]=s});
  var link=function(s){return s?(s.url?'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.name)+'</a>':esc(s.name)):""};
  var short={A:"紫微人生",C:"雲水人間"}, base=src[d.base];
  var p=it.poem.map(esc);
  var h='<blockquote class="zw-quote">'+p[0]+'，'+p[1]+'。<br>'+p[2]+'，'+p[3]+'。</blockquote>'+
    '<p class="small"><b>白話：</b>'+esc(it.plain)+'</p>';
  if(it.diff&&it.diff.length)h+='<p class="small muted">版本差異：'+it.diff.map(function(x){
    return '第 '+x.line+' 句底本「'+esc(x.base)+'」，'+Object.keys(x.readings).map(function(k){return esc(short[k]||(src[k]&&src[k].name)||k)+'作「'+esc(x.readings[k])+'」'}).join("、");
  }).join("；")+'。主文依底本，不混合改字。</p>';
  if(it.note)h+='<p class="small muted">'+esc(it.note)+'</p>';
  return h+'<p class="small muted">歌訣為民間流傳的公有領域文本，底本'+link(base)+'（簡體，本站轉為繁體字），校對本'+link(src.A)+'（男命歌訣）、'+link(src.C)+'；白話為本站原創說明。</p>';
}
function drawLink(st){
  var p=st.params;
  $("bzLink").innerHTML='<p class="eyebrow"><span>合參</span>Cross-check</p><h2 style="font-size:18px;margin:0 0 6px">紫微與八字合參</h2>'+
    '<p class="small">同一份生辰也可以排紫微斗數，紫微盤中宮會列出同樣的四柱，可以對照十年大運與大限的起落。</p>'+
    '<p style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 0"><a class="btn-gold" href="'+esc(sameSubject("ziwei",p,{y:st.year!==new Date().getFullYear()?st.year:""}))+'">看紫微斗數</a>'+(HUB.MODS.wiki?'<a class="btn-line" href="'+esc(sameSubject("wiki",p,{from:"bazi"}))+'">小百科：我的八字</a>':"")+'</p>';
}
function drawSettings(st){
  var R=st.R;
  $("bzSet").innerHTML='<div class="dlg-head"><h2 style="font-size:18px;margin:0">八字流派設定</h2><button type="button" class="btn-text" id="bzSetX">收起</button></div>'+
    '<p class="small muted">設定存在這台裝置，所有八字盤共用（四柱反查也依晚子時設定）。</p><div class="zw-rules">'+
    RULES.map(function(r){return '<div class="field"><label for="br-'+r.key+'">'+esc(r.label)+'</label><select id="br-'+r.key+'" data-rule="'+r.key+'">'+r.opts.map(function(o){return '<option value="'+o[0]+'"'+(R[r.key]===o[0]?" selected":"")+'>'+esc(o[1])+'</option>'}).join("")+'</select><p class="small muted" style="margin:2px 0 0">'+esc(r.desc)+'</p></div>'}).join("")+'</div>'+
    '<p style="margin:10px 0 0"><button type="button" class="btn-line" id="bzRuleReset">恢復預設</button></p>';
  var box=$("bzSet");
  box.onchange=function(e){var k=e.target.dataset.rule;if(!k)return;R[k]=e.target.value;saveRules(R);rerender(st)};
  box.onclick=function(e){if(e.target.id==="bzSetX"){box.hidden=true;$("bzGear").setAttribute("aria-expanded","false")}if(e.target.id==="bzRuleReset"){localStorage.removeItem(RKEY);rerender(st)}};
}
function rerender(st){var q=Object.assign({},st.params,{settings:"1",focus:"no"});if(st.teach)q.view="teach";if(st.year!==new Date().getFullYear())q.year=st.year;
  HUB.go("#/bazi?"+Object.keys(q).filter(function(k){return q[k]!==""&&q[k]!=null}).map(function(k){return encodeURIComponent(k)+"="+encodeURIComponent(q[k])}).join("&"))}

/* ---------- 四柱反查 ---------- */
function revHTML(params){
  return '<section class="panel-box pad bz-rev" id="bzRev"><p class="eyebrow"><span>四柱反查</span>Reverse Lookup</p><h2 style="font-size:18px;margin:0 0 4px">由四柱查出生日期</h2>'+
    '<p class="small muted" style="margin:0 0 8px">輸入年、月、日、時四柱干支（時柱可省略），列出 1800–2100 年間所有符合的國曆日期與時辰。年柱以立春分年、月柱以節氣分月；晚子時依流派設定。</p>'+
    '<form id="bzRevF"><input id="bzRevQ" placeholder="例：甲子 丙寅 戊辰 庚申" value="'+esc(params.gz||"")+'" aria-label="四柱干支"><button class="btn-gold" type="submit">反查</button></form><div id="bzRevOut" style="margin-top:10px"></div></section>';
}
function parseGz(s){
  s=String(s||"").replace(/[\s,，、/|．.]+/g,"");
  var out=[];for(var i=0;i+1<s.length;i+=2)out.push(s.substr(i,2));
  return s.length%2?null:out;
}
function bindRev(el,params,R,subj){
  var f=$("bzRevF"), out=$("bzRevOut");if(!f)return;
  function run(){
    var gz=parseGz($("bzRevQ").value);
    if(!gz||gz.length<3||gz.length>4){out.innerHTML='<p class="notice">請輸入三柱或四柱，每柱兩個字，例如「甲子 丙寅 戊辰 庚申」。</p>';return}
    out.innerHTML='<p class="loading">查詢中…</p>';
    setTimeout(function(){
      var r;try{r=FT.bazi.reverse(gz,{ziSect:+R.ziSect})}catch(e){out.innerHTML='<p class="notice">'+esc(e.message)+'</p>';return}
      var g=subj&&subj.gender==="男"?"男":"女";
      if(!r.list.length){out.innerHTML='<p class="notice">1800–2100 年間沒有符合的日期。'+esc(r.note||"")+'</p>';return}
      var rows=r.list.map(function(x){
        var hours=x.hours?x.hours:[x.label], t=HOUR_TIME[hours[0]]||"12:00";
        return '<tr><td>'+x.date+'</td><td style="white-space:normal">'+(x.hours?esc(x.hours.length>=12?"全天都符合（未指定時柱）":x.hours.join("、")):esc(x.label)+' <span class="small muted">'+esc(x.range)+'</span>')+(x.jie?' <span class="tag">交節日</span>':"")+'</td>'+
          '<td><a href="#/bazi?d='+x.date+'&t='+encodeURIComponent(t)+'&g='+g+'">排這個時間</a></td></tr>'}).join("");
      out.innerHTML='<p class="small">共 '+r.list.length+' 筆（'+esc(gz.join(" "))+'）。</p><div class="tscroll"><table><thead><tr><th>國曆日期</th><th>時辰</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
        '<p class="small muted">「交節日」表示這天剛好換月，月柱以交節的時刻為準，請核對實際出生時間。「排這個時間」以鐘錶時間、該時辰中段臨時排盤。</p>';
      try{var P=HUB.parse();if(P.path==="bazi"){P.params.gz=gz.join(" ");history.replaceState(null,"","#/bazi?"+Object.keys(P.params).map(function(k){return encodeURIComponent(k)+"="+encodeURIComponent(P.params[k])}).join("&"))}}catch(e){}
    },20);
  }
  f.addEventListener("submit",function(e){e.preventDefault();run()});
  if(params.gz)run();
}
})();
