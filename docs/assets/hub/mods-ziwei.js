/* 命盤：紫微斗數（第二期）
 * 十二宮直排盤（全部星曜）、點宮位看三方四正、再點一次立太極、運限疊盤（大限小限流年流月流日流時）與運限四化、
 * 三合盤／自化盤／教學盤、天地人盤、雙胞胎盤、安星規則開關、本命格局、存成圖片。
 * 計算在 assets/lib/ziwei-ext.js（FT.ziwei），排盤元件為 iztro。
 * 網址參數：case（命例）、d／t／g（臨時生辰，不存檔）、y 或 year（流年）、view、board、twin、lv、settings=1 */
(function(){
var esc=HUB.esc, Z=FT.ziwei;
var GAN="甲乙丙丁戊己庚辛壬癸".split(""), ZHI="子丑寅卯辰巳午未申酉戌亥".split("");
var LAYOUT={巳:[1,1],午:[1,2],未:[1,3],申:[1,4],辰:[2,1],酉:[2,4],卯:[3,1],戌:[3,4],寅:[4,1],丑:[4,2],子:[4,3],亥:[4,4]};
var ZW={紫微:"帝王星，有主見、重面子，適合掌舵與決策，需要被尊重的舞台。",天機:"智慧星，反應快、善謀略，喜歡變化與學習，容易想太多。",太陽:"光明星，熱情大方、樂於付出，重名聲，適合面向人群。",
  武曲:"財星，務實果斷、重結果，理財與執行力強，感情表達較直接。",天同:"福星，溫和隨緣、重享受，人緣好，需要一點壓力才會積極。",廉貞:"次桃花與囚星，聰明有手腕，愛恨分明，懂規則也敢挑戰規則。",
  天府:"庫星，穩重保守、善守財，有包容力，適合管理資源與團隊。",太陰:"財星與田宅主，細膩溫柔、重家庭與安全感，擅長規劃與累積。",貪狼:"桃花與才藝星，多才多藝、交際廣，慾望強，適合斜槓發展。",
  巨門:"暗星，口才好、觀察力強，擅長研究與辯論，要留意口舌是非。",天相:"印星，公正熱心、善協調，是最好的輔佐者，重外表與禮節。",天梁:"蔭星，有長者風範、愛照顧人，原則性強，常逢凶化吉。",
  七殺:"將星，膽大果敢、不怕挑戰，獨立性強，人生起伏中求突破。",破軍:"耗星，敢破敢立、喜歡創新，適合開創與改革，消耗也大。"};
var LV=[["","本命"],["decadal","大限"],["age","小限"],["yearly","流年"],["monthly","流月"],["daily","流日"],["hourly","流時"]];
var LV_TAG={decadal:"大",age:"小",yearly:"年",monthly:"月",daily:"日",hourly:"時"};
var CHAIN={decadal:["decadal"],age:["decadal","age"],yearly:["decadal","yearly"],monthly:["decadal","yearly","monthly"],daily:["decadal","yearly","monthly","daily"],hourly:["decadal","yearly","monthly","daily","hourly"]};
var VIEWS=[["sanhe","三合盤"],["zihua","自化盤"],["teach","教學盤"]];
var VIEW_NOTE={sanhe:"三合盤：以星曜組合與三方四正為主，點任一宮會標出本宮、對宮與兩個三合宮。",
  zihua:"自化盤：每宮列出宮干的四化飛到哪一宮；↑ 為離心自化（本宮宮干化本宮的星），↓ 為向心自化（對宮宮干化入本宮的星）。點一宮會標出它飛化到的宮位。",
  teach:"教學盤：字放大，每顆主星、輔星旁標五行與廟旺利陷，點宮位可看每顆星亮度的白話說明。"};
var BOARDS=[["heaven","天盤（本命盤）"],["earth","地盤（以身宮為命）"],["human","人盤（以福德為命）"]];
var TWINS=[["","不使用"],["sib","兄以命宮、弟以兄弟宮為命"],["qianyi","借遷移宮為命"]];
var HOURS=["早子時","丑時","寅時","卯時","辰時","巳時","午時","未時","申時","酉時","戌時","亥時","晚子時"];
var LMONTH=["正","二","三","四","五","六","七","八","九","十","冬","臘"];
var KIND_CLS={吉:"zw-k-good",凶:"zw-k-bad",中:"zw-k-mid"};
function $(id){return document.getElementById(id)}
function pad2(n){return (n<10?"0":"")+n}
function ymd(y,m,d){return y+"-"+pad2(m)+"-"+pad2(d)}
function todayStr(){var d=new Date();return ymd(d.getFullYear(),d.getMonth()+1,d.getDate())}
function yearGz(y){return GAN[((y-4)%10+10)%10]+ZHI[((y-4)%12+12)%12]}
function shortOf(name){var k=Z.PALACES.indexOf(name);return k>=0?Z.SHORT[k]:String(name||"").charAt(0)}
function solarOf(s){var a=String(s).split("-").map(Number);return Solar.fromYmd(a[0],a[1],a[2])}
function resetIztro(){try{if(window.iztro)iztro.astro.config(Z.iztroConfig(Z.defaults()))}catch(e){}}

/* ---------- 排誰的盤：命例、自己或臨時生辰 ---------- */
function subjectOf(params){
  if(/^\d{4}-\d{1,2}-\d{1,2}$/.test(params.d||"")){
    var me=HUB.profile();
    return {temp:true,date:params.d,time:/^\d{1,2}:\d{2}$/.test(params.t||"")?params.t:null,noTime:!/^\d{1,2}:\d{2}$/.test(params.t||""),gender:params.g==="男"?"男":"女",city:me?+me.city||0:0,solar:false,nick:"臨時生辰"};
  }
  return typeof CASES!=="undefined"?CASES.subject(params):HUB.profile();
}
function whoOf(s){return s?(s.temp?"臨時生辰":s.isSelf?"我":(s.nick||s.name||"命例")):"我"}
function caseBar(params,mod){
  var list=typeof CASES!=="undefined"?CASES.list().filter(function(c){return c.date}):[];
  var self=typeof CASES!=="undefined"?CASES.self():null, cur=params.d?"__temp":(params.case||(self&&self.id)||"");
  var opts=(self&&self.id?"":'<option value="">我</option>')+list.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===cur?" selected":"")+'>'+esc(c.nick||c.name||c.date)+(c.isSelf?"（我）":"")+'</option>'}).join("")+
    '<option value="__temp"'+(cur==="__temp"?" selected":"")+'>臨時輸入生辰…</option>';
  var g=params.g==="男"?"男":"女";
  return '<div class="toolbar zw-case"><label class="small muted" for="'+mod+'Case">排誰的盤</label><select id="'+mod+'Case" style="max-width:240px">'+opts+'</select>'+
    '<form id="'+mod+'Tmp" class="zw-tmp"'+(cur==="__temp"?"":" hidden")+'><input type="date" id="'+mod+'TmpD" min="1900-01-01" max="2100-12-31" value="'+esc(params.d?normDate(params.d):"")+'" aria-label="出生日期（國曆）">'+
    '<input type="time" id="'+mod+'TmpT" value="'+esc(params.t||"")+'" aria-label="出生時間（鐘錶時間）"><select id="'+mod+'TmpG" aria-label="性別"><option'+(g==="女"?" selected":"")+'>女</option><option'+(g==="男"?" selected":"")+'>男</option></select>'+
    '<button class="btn-line" type="submit">排盤</button><span class="small muted">不存檔；時間留空視為時辰不詳</span></form></div>';
}
function normDate(s){var a=String(s).split("-").map(Number);return a.length===3?ymd(a[0],a[1],a[2]):""}
function bindCaseBar(mod,route){
  var sel=$(mod+"Case"), f=$(mod+"Tmp");if(!sel)return;
  sel.addEventListener("change",function(){
    if(sel.value==="__temp"){f.hidden=false;$(mod+"TmpD").focus();return}
    location.hash="#/"+route+(sel.value?"?case="+encodeURIComponent(sel.value):"");
  });
  f.addEventListener("submit",function(e){
    e.preventDefault();var d=$(mod+"TmpD").value, t=$(mod+"TmpT").value, g=$(mod+"TmpG").value;
    if(!d){$(mod+"TmpD").focus();return}
    location.hash="#/"+route+"?d="+d+(t?"&t="+encodeURIComponent(t):"")+"&g="+encodeURIComponent(g);
  });
}

/* ---------- 頁面 ---------- */
HUB.register("ziwei",{title:"紫微斗數",cat:"chart",icon:"紫",isNew:true,desc:"全星曜命盤、三方四正與立太極、運限四化、格局、天地人盤與安星設定",
  leave:resetIztro,
  render:async function(el,params){
  el.innerHTML=HUB.pageHead("紫微斗數","依農曆生辰排出十二宮命盤：全部星曜、生年四化與自化、運限疊盤、本命格局，安星規則可依流派調整。","chart");
  var subj=subjectOf(params);
  el.insertAdjacentHTML("beforeend",caseBar(params,"zw"));
  bindCaseBar("zw","ziwei");
  if(!subj){HUB.needProfile(el,"紫微斗數需要出生日期與時辰。");return}
  el.insertAdjacentHTML("beforeend",'<p class="loading" id="zwL">排盤中…</p>');
  var n=await HUB.normalized(subj);
  await HUB.need([HUB.DATA_FILES.iztro]);
  var data=await HUB.data("geju");
  var hasData=Array.isArray(data)&&data.length>0;
  var y=+(params.year||params.y||0);
  var st={el:el,params:params,subj:subj,n:n,rules:Z.getRules(),
    input:{date:n.y+"-"+n.m+"-"+n.d,timeIndex:Z.hourIndex(n.hh,n.noTime),gender:n.gender},
    view:VIEWS.some(function(v){return v[0]===params.view})?params.view:"sanhe",
    board:BOARDS.some(function(v){return v[0]===params.board})?params.board:"heaven",
    twin:params.twin==="sib"||params.twin==="qianyi"?params.twin:"",
    level:LV.some(function(v){return v[0]&&v[0]===params.lv})?params.lv:(y?"yearly":""),
    flowDate:y&&y>=1900&&y<=2100?y+"-07-01":todayStr(),flowHour:Z.hourIndex(new Date().getHours(),false),
    sel:null,taiji:null,gejuAll:false,hasData:hasData,gejuList:hasData?data:Z.BUILTIN_GEJU};
  st.birthLY=Solar.fromYmd(n.y,n.m,n.d).getLunar().getYear();
  try{var bzr={};try{bzr=JSON.parse(localStorage.getItem("wanxiang.rules.bazi"))||{}}catch(e){}st.bz=FT.bazi.chart(n,{ziSect:+bzr.ziSect===1?1:2})}catch(e){st.bz=null}
  compute(st);
  var L=$("zwL");if(L)L.remove();
  var isCase=!!params.case&&subj.id===params.case;
  el.insertAdjacentHTML("beforeend",
    '<p class="small muted" style="margin:0 0 10px">'+esc(whoOf(subj))+'・'+HUB.profileSummary(subj)+(subj.temp?"":'　<a href="'+(isCase?"#/case?id="+encodeURIComponent(subj.id):"#/me")+'">修改生辰</a>')+
      '　<a href="'+esc(sameSubject("bazi",params))+'">看八字</a>'+(n.note?'<br>'+esc(n.note):"")+(n.noTime?'<br>時辰不詳，以午時排盤，宮位與時系星僅供參考。':"")+'</p>'+
    '<div class="zw-bar"><div class="tabs zw-views" role="tablist" aria-label="看盤方式">'+VIEWS.map(function(v){return '<button type="button" role="tab" data-v="'+v[0]+'" aria-selected="'+(v[0]===st.view)+'">'+v[1]+'</button>'}).join("")+'</div>'+
    '<div class="zw-opts"><label class="small">盤式 <select id="zwBoardSel">'+BOARDS.map(function(b){return '<option value="'+b[0]+'"'+(b[0]===st.board?" selected":"")+'>'+b[1]+'</option>'}).join("")+'</select></label>'+
    '<label class="small">雙胞胎 <select id="zwTwinSel">'+TWINS.map(function(b){return '<option value="'+b[0]+'"'+(b[0]===st.twin?" selected":"")+'>'+b[1]+'</option>'}).join("")+'</select></label>'+
    '<button type="button" class="btn-line" id="zwGear" aria-expanded="false" aria-controls="zwSet">⚙ 安星規則</button><button type="button" class="btn-gold" id="zwShot">存成圖片</button></div></div>'+
    '<section class="panel-box pad zw-settings" id="zwSet" hidden></section>'+
    '<section class="panel-box pad zw-flowbox" id="zwFlow"></section>'+
    '<section class="panel-box pad zw-boardbox" data-share><div class="zw-scroll"><div class="zw-board" id="zwBoard"></div></div><div class="zw-mdetail wx-noshot" id="zwDetail" aria-live="polite"></div><p class="small muted zw-hint" id="zwHint"></p></section>'+
    '<div class="grid2"><section class="panel-box pad" id="zwInfo"></section><section class="panel-box pad" id="zwGeju"></section></div>'+
    '<section class="panel-box pad" id="zwRead"></section><dialog id="zwDlg" class="zw-dlg"></dialog>');
  el.querySelectorAll(".zw-views [data-v]").forEach(function(b){b.addEventListener("click",function(){st.view=b.dataset.v;el.querySelectorAll(".zw-views [data-v]").forEach(function(x){x.setAttribute("aria-selected",String(x===b))});syncUrl(st);draw(st)})});
  $("zwBoardSel").addEventListener("change",function(){st.board=this.value;st.sel=null;st.taiji=null;compute(st);syncUrl(st);draw(st)});
  $("zwTwinSel").addEventListener("change",function(){st.twin=this.value;st.sel=null;st.taiji=null;compute(st);syncUrl(st);draw(st)});
  $("zwGear").addEventListener("click",function(){var s=$("zwSet");s.hidden=!s.hidden;this.setAttribute("aria-expanded",String(!s.hidden));if(!s.hidden){drawSettings(st);s.scrollIntoView({block:"nearest"})}});
  $("zwShot").addEventListener("click",function(){shot(st,this)});
  $("zwBoard").addEventListener("click",function(e){var c=e.target.closest("[data-i]");if(!c)return;clickPalace(st,+c.dataset.i)});
  $("zwBoard").addEventListener("keydown",function(e){if(e.key!=="Enter"&&e.key!==" ")return;var c=e.target.closest("[data-i]");if(!c)return;e.preventDefault();clickPalace(st,+c.dataset.i)});
  bindFlow(st);bindGeju(st);
  if(params.settings==="1"){$("zwSet").hidden=false;$("zwGear").setAttribute("aria-expanded","true");drawSettings(st)}
  draw(st);
}});
function sameSubject(mod,params){
  var q=[];if(params.case)q.push("case="+encodeURIComponent(params.case));
  if(params.d){q.push("d="+encodeURIComponent(params.d));if(params.t)q.push("t="+encodeURIComponent(params.t));if(params.g)q.push("g="+encodeURIComponent(params.g))}
  return "#/"+mod+(q.length?"?"+q.join("&"):"");
}
function syncUrl(st){
  var P=st.params, q=[];
  ["case","d","t","g"].forEach(function(k){if(P[k])q.push(k+"="+encodeURIComponent(P[k]))});
  if(st.view!=="sanhe")q.push("view="+st.view);if(st.board!=="heaven")q.push("board="+st.board);if(st.twin)q.push("twin="+st.twin);
  if(st.level){q.push("lv="+st.level);q.push("y="+st.flowDate.slice(0,4))}
  if(P.embed)q.push("embed="+P.embed);
  try{history.replaceState(null,"","#/ziwei"+(q.length?"?"+q.join("&"):""))}catch(e){}
}

/* ---------- 計算 ---------- */
function compute(st){
  st.a=Z.makeAstrolabe(iztro,st.input,st.rules,st.board);
  st.C0=Z.build(st.a,st.rules,{timeIndex:st.input.timeIndex});
  st.C=st.twin?Z.twin(st.C0,st.twin):st.C0;
  st.geju=Z.matchGeju(st.C,st.gejuList);
  flow(st);
}
function flow(st){
  iztro.astro.config(Z.iztroConfig(st.rules));
  st.h=st.a.horoscope(st.flowDate,st.flowHour);
  st.L=st.level?Z.layer(st.C,st.h,st.level):null;
}
function clickPalace(st,i){
  if(st.taiji===i){st.sel=null;st.taiji=null}
  else if(st.sel===i){st.taiji=i}
  else{st.sel=i;st.taiji=null}
  drawBoard(st);drawInfo(st);drawHint(st);
}

/* ---------- 畫面 ---------- */
function draw(st){drawFlow(st);drawBoard(st);drawInfo(st);drawGeju(st);drawRead(st);drawHint(st)}
function drawHint(st){
  var t=VIEW_NOTE[st.view]+" ";
  if(st.taiji!=null)t+="目前以「"+st.C.palaces[st.taiji].name+"」立太極，各宮改用「"+shortOf(st.C.palaces[st.taiji].name)+"之○」讀法；再點同一宮取消。";
  else if(st.sel!=null)t+="已選「"+st.C.palaces[st.sel].name+"」：金框為本宮、綠框為三合宮、虛線為對宮。再點一次同一宮即可立太極。";
  else t+="點任一宮看三方四正，同一宮再點一次「立太極」。";
  if(st.board!=="heaven")t+=" 天地人盤是部分流派的延伸看法（天盤看先天、地盤看後天身宮、人盤看福德），本站依排盤元件 iztro 的作法：以"+(st.board==="earth"?"身宮":"福德宮")+"為命宮，重新定五行局並安星；命身同宮時地盤與天盤相同。";
  if(st.twin)t+=" 雙胞胎盤沒有統一定論："+(st.twin==="sib"?"「兄以命宮、弟以兄弟宮」把次出生者的命宮移到兄弟宮":"「借遷移」以遷移宮作次出生者的命宮")+"，星曜位置不變，宮名與大限依新命宮重排。";
  $("zwHint").textContent=t;
}
function starHTML(st,s,flowHua){
  var teach=st.view==="teach", t=s.name;
  /* zw-hua：帶生年四化、自化或運限四化的星，手機精簡盤只留主星與這類輔星 */
  var hua=s.sihua||(s.selfOut&&s.selfOut.length)||(s.selfIn&&s.selfIn.length)||flowHua[s.name];
  var h='<span class="zw-s zw-'+s.cat+(hua?" zw-hua":"")+'"';
  var tip=[];if(s.brightness)tip.push("亮度："+s.brightness);if(s.wx)tip.push("五行："+(Z.STAR_WX_NOTE[s.name]||s.wx));if(s.sihua)tip.push("生年化"+s.sihua);
  (s.selfOut||[]).forEach(function(x){tip.push("離心自化"+x)});(s.selfIn||[]).forEach(function(x){tip.push("向心自化"+x)});
  if(flowHua[s.name])tip.push(flowHua[s.name].label+"化"+flowHua[s.name].hua);
  if(tip.length)h+=' title="'+esc(t+"｜"+tip.join("、"))+'"';
  h+='>'+esc(t);
  if(s.brightness&&(s.cat==="major"||s.cat==="minor"))h+='<i class="zw-br">'+esc(s.brightness)+'</i>';
  if(teach&&s.wx)h+='<i class="zw-wx zw-wx-'+esc(s.wx)+'">'+esc(s.wx)+'</i>';
  if(s.sihua)h+='<span class="mu '+s.sihua+'">'+s.sihua+'</span>';
  (s.selfOut||[]).forEach(function(x){h+='<span class="zw-self zw-out" aria-label="離心自化'+x+'">↑'+x+'</span>'});
  (s.selfIn||[]).forEach(function(x){h+='<span class="zw-self zw-in" aria-label="向心自化'+x+'">↓'+x+'</span>'});
  if(flowHua[s.name])h+='<span class="zw-fh zw-fh-'+flowHua[s.name].hua+'">'+esc(flowHua[s.name].tag+flowHua[s.name].hua)+'</span>';
  return h+'</span>';
}
function drawBoard(st){
  var C=st.C, L=st.L&&!st.L.none?st.L:null, show=st.rules.show||{}, sel=st.sel, tj=st.taiji;
  var tnames=tj!=null?Z.taijiNames(C,tj):null, sf=sel!=null?Z.sanfang(sel):[];
  var flyTo={};if(st.view==="zihua"&&sel!=null)C.palaces[sel].fly.forEach(function(f){if(f.to>=0)(flyTo[f.to]=flyTo[f.to]||[]).push(f.hua+"（"+f.star+"）")});
  var flowHua={};if(L)L.sihua.forEach(function(x){flowHua[x.star]={hua:x.hua,tag:LV_TAG[L.level],label:L.label}});
  var names=C.palaces.map(function(p){return p.name});
  var cells=C.palaces.map(function(p,i){
    var g=LAYOUT[p.branch], cls="pal zw-pal";
    if(i===C.soulIdx)cls+=" zw-soul";
    if(sel===i)cls+=" zw-sel";else if(sf.indexOf(i)>=0)cls+=(i===(sel+6)%12?" zw-opp":" zw-tri");
    if(tj===i)cls+=" zw-taiji";if(L&&L.idx===i)cls+=" zw-lv";if(flyTo[i])cls+=" zw-to";
    var nm=tnames?tnames[i]:p.name, by={};
    p.stars.forEach(function(s){(by[s.cat]=by[s.cat]||[]).push(s)});
    function grp(cat,klass){if(show[cat]===false||!by[cat])return "";return '<div class="'+klass+'">'+by[cat].map(function(s){return starHTML(st,s,flowHua)}).join("")+'</div>'}
    var gods=["cs12","bs12","jq12","sq12"].filter(function(c){return show[c]!==false&&by[c]}).map(function(c){return '<span class="zw-g zw-'+c+'">'+esc(by[c][0].name)+'</span>'}).join("");
    var flowStars=L&&L.stars&&show.flow!==false&&L.stars[i]&&L.stars[i].length?'<div class="zw-flow">'+L.stars[i].map(function(s){return '<span>'+esc(s.name)+'</span>'}).join("")+'</div>':"";
    var fly=st.view==="zihua"?'<div class="zw-fly">'+p.fly.map(function(f){return '<span class="zw-fly-'+f.hua+'" title="'+esc(p.stem+"干化"+f.hua+"："+f.star+(f.to>=0?"，在"+names[f.to]:"，不在盤上"))+'">'+f.hua+'→'+(f.to>=0?esc(shortOf(names[f.to])):"—")+'</span>'}).join("")+'</div>':"";
    var major=show.major===false?"":(by.major?grp("major","zw-major"):'<div class="zw-major zw-empty">空宮</div>');
    var lname=L&&L.names?'<span class="zw-ln" title="'+esc(L.label+"："+L.names[i])+'">'+LV_TAG[L.level]+esc(shortOf(L.names[i]))+'</span>':"";
    return '<div class="'+cls+'" data-i="'+i+'" role="button" tabindex="0" aria-pressed="'+(sel===i)+'" style="grid-row:'+g[0]+';grid-column:'+g[1]+'" aria-label="'+esc(nm+" "+p.stem+p.branch)+'">'+
      '<div class="zw-hd"><b class="zw-pn">'+esc(nm)+'</b>'+(p.isBody?'<span class="zw-body" title="身宮">身</span>':"")+(tnames&&nm!==p.name?'<small class="zw-orig">'+esc(p.name)+'</small>':"")+(p.origName?'<small class="zw-orig" title="本命宮名">'+esc(shortOf(p.origName))+'</small>':"")+'<span class="zw-gz">'+esc(p.stem+p.branch)+'</span></div>'+
      major+grp("minor","zw-minor")+grp("adj","zw-adj")+flowStars+fly+
      (flyTo[i]?'<div class="zw-tomark">受'+esc(shortOf(names[sel]))+'宮化 '+esc(flyTo[i].join("、"))+'</div>':"")+
      '<div class="zw-ft"><span class="zw-gods">'+gods+'</span><span class="zw-dec">'+(p.decadal?p.decadal[0]+"–"+p.decadal[1]:"")+'</span>'+lname+'</div></div>';
  }).join("");
  $("zwBoard").className="zw-board zw-v-"+st.view;
  $("zwBoard").innerHTML=cells+centerHTML(st);
  drawDetail(st,flowHua,tnames);
}
/* 手機精簡盤：盤下方展開所選宮位（未選時為命宮）的完整星曜；桌機版由 CSS 隱藏 */
function drawDetail(st,flowHua,tnames){
  var box=$("zwDetail");if(!box)return;
  var C=st.C, L=st.L&&!st.L.none?st.L:null, i=st.sel!=null?st.sel:C.soulIdx, p=C.palaces[i], by={};
  var names=C.palaces.map(function(x){return x.name}), nm=tnames?tnames[i]:p.name;
  p.stars.forEach(function(s){(by[s.cat]=by[s.cat]||[]).push(s)});
  function row(lb,html){return html?'<div class="zw-md-row"><span class="zw-md-lb">'+lb+'</span><span class="zw-md-v">'+html+'</span></div>':""}
  function stars(cat){return by[cat]?by[cat].map(function(s){return starHTML(st,s,flowHua)}).join(""):""}
  var gods=["cs12","bs12","jq12","sq12"].filter(function(c){return by[c]}).map(function(c){return esc(by[c][0].name)}).join("、");
  var fl=L&&L.stars&&L.stars[i]&&L.stars[i].length?L.stars[i].map(function(s){return esc(s.name)}).join("、"):"";
  var fly=p.fly.map(function(f){return '<span class="zw-fly-'+f.hua+'">'+f.hua+'：'+esc(f.star)+'→'+(f.to>=0?esc(shortOf(names[f.to])):"—")+'</span>'}).join(" ");
  box.innerHTML='<div class="zw-md-hd"><b>'+esc(nm)+'</b>'+(nm!==p.name?'<small>（'+esc(p.name)+'）</small>':"")+'<span>'+esc(p.stem+p.branch)+(p.isBody?"・身宮":"")+(p.decadal?"・大限 "+p.decadal[0]+"–"+p.decadal[1]:"")+(L&&L.names?"・"+esc(L.label)+esc(L.names[i]):"")+'</span>'+
    '<small class="muted">'+(st.sel!=null?"完整星曜":"命宮完整星曜（點宮位切換）")+'</small></div>'+
    row("主星",stars("major")||'<span class="muted">空宮，借對宮主星</span>')+row("輔星",stars("minor"))+row("雜曜",stars("adj"))+row("運限星",fl)+row("神煞",gods)+row("宮干化",fly);
}
function centerHTML(st){
  /* 中宮四柱用八字排法（年柱立春、月柱節氣），與八字頁一致；八字算不出時退回 iztro 的干支 */
  var C=st.C, cd=st.bz?st.bz.pillars.map(function(p){return p.unknown?"？？":p.gan+p.zhi}):String(C.chineseDate||"").split(" ");
  var pill=["年","月","日","時"].map(function(lb,k){var gz=cd[k]||"";return '<div class="zw-pc" title="八字'+lb+'柱"><small>'+lb+'</small><b>'+esc(gz.charAt(0))+'</b><b>'+esc(gz.charAt(1))+'</b></div>'}).join("");
  var lvRow="";
  if(st.level){
    lvRow='<div class="zw-pills zw-lvrow">'+CHAIN[st.level].map(function(lv){var x=Z.layer(C,st.h,lv);if(!x)return "";
      return '<div class="zw-pc'+(lv===st.level?" on":"")+'"><small>'+esc(x.label)+'</small>'+(x.none?'<b class="zw-na">未起</b>':'<b>'+esc(x.stem)+'</b><b>'+esc(x.branch)+'</b>')+'</div>'}).join("")+'</div>';
  }
  var bd=BOARDS.filter(function(b){return b[0]===st.board})[0][1].replace(/（.*）/,""), tw=st.twin?"・雙胞胎（"+(st.twin==="sib"?"以兄弟宮為命":"借遷移")+"）":"";
  var L=st.L;
  return '<div class="pal center zw-center" data-wx-sig><div class="zw-cn">'+esc(whoOf(st.subj))+'・'+esc(bd+tw)+'</div>'+
    '<b class="zw-five">'+esc(C.yinyang+(C.gender==="男"?"男":"女"))+'・'+esc(C.fiveClass)+'</b>'+
    '<span class="small">命主 '+esc(C.soul)+'・身主 '+esc(C.body)+'</span><span class="small muted">農曆 '+esc(C.lunarDate)+' '+esc(C.time)+'</span>'+
    '<div class="zw-pills">'+pill+'</div>'+lvRow+
    (L?(L.none?'<span class="small muted">'+esc(L.note||"")+'</span>':'<span class="small zw-lvinfo">'+esc(L.label+" "+L.gz+(L.range?"（"+L.range[0]+"–"+L.range[1]+" 歲）":"")+"・四化 "+L.sihua.map(function(x){return x.star+x.hua}).join(" "))+'</span>'):'<span class="small muted">流運日期 '+esc(st.flowDate)+'・虛歲 '+(st.h&&st.h.age?st.h.age.nominalAge:"")+'</span>')+
    '</div>';
}
/* 運限控制列 */
function drawFlow(st){
  var C=st.C, age=st.h&&st.h.age?st.h.age.nominalAge:0;
  var decs=C.palaces.filter(function(p){return p.decadal}).slice().sort(function(a,b){return a.decadal[0]-b.decadal[0]});
  var cur=decs.filter(function(p){return age>=p.decadal[0]&&age<=p.decadal[1]})[0]||decs[0];
  var lunarY=solarOf(st.flowDate).getLunar().getYear();
  var years=[];for(var a=cur.decadal[0];a<=cur.decadal[1];a++){var yy=st.birthLY+a-1;years.push('<button type="button" class="zw-chip" data-year="'+yy+'" aria-pressed="'+(yy===lunarY)+'">'+yy+'<small>'+yearGz(yy)+'・'+a+'歲</small></button>')}
  var months=LMONTH.map(function(m,k){return '<button type="button" class="zw-chip" data-lm="'+(k+1)+'">'+m+'月</button>'}).join("");
  $("zwFlow").innerHTML='<div class="zw-lvtabs" role="group" aria-label="運限">'+LV.map(function(v){return '<button type="button" class="zw-chip" data-lv="'+v[0]+'" aria-pressed="'+(v[0]===st.level)+'">'+v[1]+'</button>'}).join("")+
    '<label class="small">流運日期 <input type="date" id="zwFD" min="1900-01-01" max="2100-12-31" value="'+esc(normDate(st.flowDate))+'"></label>'+
    '<label class="small">時辰 <select id="zwFH">'+HOURS.map(function(h,k){return '<option value="'+k+'"'+(k===st.flowHour?" selected":"")+'>'+h+'</option>'}).join("")+'</select></label>'+
    '<button type="button" class="btn-text" id="zwToday">今天</button></div>'+
    '<div class="zw-strip" aria-label="大限"><span class="zw-strip-lb">大限</span>'+decs.map(function(p){return '<button type="button" class="zw-chip" data-dec="'+p.decadal[0]+'" aria-pressed="'+(p===cur&&(st.level==="decadal"))+'">'+p.decadal[0]+'–'+p.decadal[1]+'<small>'+esc(p.stem+p.branch)+'・'+esc(shortOf(p.name))+'</small></button>'}).join("")+'</div>'+
    '<div class="zw-strip" aria-label="流年"><span class="zw-strip-lb">流年</span>'+years.join("")+'</div>'+
    '<div class="zw-strip" aria-label="流月"><span class="zw-strip-lb">流月 '+lunarY+'</span>'+months+'</div>';
}
function bindFlow(st){
  var box=$("zwFlow");
  function go(){flow(st);syncUrl(st);draw(st)}
  box.addEventListener("click",function(e){
    var b=e.target.closest("button");if(!b)return;
    if(b.id==="zwToday"){st.flowDate=todayStr();st.flowHour=Z.hourIndex(new Date().getHours(),false);if(!st.level)st.level="daily";return go()}
    if(b.dataset.lv!=null){st.level=b.dataset.lv;return go()}
    if(b.dataset.dec){st.level="decadal";st.flowDate=(st.birthLY+(+b.dataset.dec)-1)+"-07-01";return go()}
    if(b.dataset.year){var md=st.flowDate.slice(st.flowDate.indexOf("-"));if(!st.level||st.level==="decadal"||st.level==="age"){st.level="yearly";md="-07-01"}st.flowDate=b.dataset.year+md;return go()}
    if(b.dataset.lm){var ly=solarOf(st.flowDate).getLunar().getYear();var s=Lunar.fromYmd(ly,+b.dataset.lm,15).getSolar();st.flowDate=ymd(s.getYear(),s.getMonth(),s.getDay());if(["daily","hourly"].indexOf(st.level)<0)st.level="monthly";return go()}
  });
  box.addEventListener("change",function(e){
    if(e.target.id==="zwFD"&&e.target.value){st.flowDate=e.target.value;if(!st.level)st.level="daily";go()}
    if(e.target.id==="zwFH"){st.flowHour=+e.target.value;if(!st.level)st.level="hourly";go()}
  });
}
/* 選取宮位的說明 */
function drawInfo(st){
  var C=st.C, i=st.sel!=null?st.sel:C.soulIdx, p=C.palaces[i], teach=st.view==="teach";
  var names=st.taiji!=null?Z.taijiNames(C,st.taiji):C.palaces.map(function(x){return x.name});
  var stars=p.stars.filter(function(s){return s.cat==="major"||s.cat==="minor"});
  var list=stars.map(function(s){
    var bits=[];if(s.brightness)bits.push(s.brightness+(teach?"："+(Z.BRIGHT_TEXT[s.brightness]||""):""));if(s.wx)bits.push("五行"+(Z.STAR_WX_NOTE[s.name]||s.wx));
    if(s.sihua)bits.push("生年化"+s.sihua);(s.selfOut||[]).forEach(function(x){bits.push("離心自化"+x)});(s.selfIn||[]).forEach(function(x){bits.push("向心自化"+x)});
    return '<li><b>'+esc(s.name)+'</b>'+(bits.length?'　<span class="small">'+esc(bits.join("・"))+'</span>':"")+(s.cat==="major"&&ZW[s.name]&&(teach||st.sel==null)?'<br><span class="small muted">'+esc(ZW[s.name])+'</span>':"")+'</li>'}).join("");
  var adj=p.stars.filter(function(s){return s.cat==="adj"}).map(function(s){return s.name}).join("、");
  var fly=p.fly.map(function(f){return '<li><span class="mu '+f.hua+'">'+f.hua+'</span> '+esc(f.star)+(f.to>=0?' → <b>'+esc(names[f.to])+'</b>'+(f.to===i?"（自化）":""):"（不在盤上）")+'</li>'}).join("");
  var sf=Z.sanfang(i).slice(1).map(function(k){return names[k]}).join("、");
  var L=st.L&&!st.L.none?st.L:null;
  $("zwInfo").innerHTML='<p class="eyebrow"><span>宮位</span>Palace</p><h2 style="font-size:18px;margin:0 0 4px">'+esc(names[i])+(names[i]!==p.name?'（'+esc(p.name)+'）':"")+'・'+esc(p.stem+p.branch)+(p.isBody?"・身宮":"")+'</h2>'+
    '<p class="small muted" style="margin:0 0 6px">大限 '+(p.decadal?p.decadal[0]+"–"+p.decadal[1]+" 歲":"—")+'・小限 '+esc(p.ages.slice(0,6).join("、"))+'… 歲'+(L&&L.names?'・'+esc(L.label)+'：'+esc(L.names[i]):"")+'</p>'+
    '<p class="small" style="margin:0 0 6px">三方四正：'+esc(sf)+(p.stars.some(function(s){return s.cat==="major"})?"":"。本宮無主星，可借對宮主星來看。")+'</p>'+
    (list?'<ul class="notes">'+list+'</ul>':'<p class="small muted">本宮沒有主星與輔星。</p>')+(adj?'<p class="small muted" style="margin:6px 0 0">雜曜：'+esc(adj)+'</p>':"")+
    '<h3 style="font-size:15px;margin:10px 0 4px">宮干「'+esc(p.stem)+'」四化飛入</h3><ul class="notes">'+fly+'</ul>';
}
/* 格局 */
function drawGeju(st){
  var C=st.C, hit=st.geju, all=st.gejuList;
  var names=C.palaces.map(function(p){return p.name});
  var html='<p class="eyebrow"><span>本命格局</span>Patterns</p><h2 style="font-size:18px;margin:0 0 6px">入格 '+hit.length+' 個</h2>'+
    '<p class="small muted" style="margin:0 0 8px">'+(st.hasData?"依格局資料庫 "+all.length+" 格的條件自動判斷（"+all.filter(function(g){return !g.rule}).length+" 格條件需人工判斷，只列在全部清單）。":"格局資料準備中，先用本站內建 "+all.length+" 個常見格局（簡化條件）判斷。")+'格局只是古人歸納的組合，實際仍要看全盤與運限。</p>';
  html+=hit.length?'<div class="zw-gj">'+hit.map(function(g){return '<button type="button" class="zw-gjb '+(KIND_CLS[g.kind]||"")+'" data-gj="'+esc(g.id)+'">'+esc(g.name)+'<small>'+esc(g.kind||"")+'・'+esc(g.hit.map(function(k){return names[k]}).join("、"))+'</small></button>'}).join("")+'</div>':'<p class="small">這張盤沒有符合清單裡的格局條件。沒有入格不代表不好，多數人的盤都是「無格可入」，看星曜組合即可。</p>';
  html+='<p style="margin:10px 0 0"><button type="button" class="btn-text" id="zwGjAll" aria-expanded="'+st.gejuAll+'">'+(st.gejuAll?"收起全部格局":"看全部 "+all.length+" 個格局")+'</button></p>';
  if(st.gejuAll){
    var hitIds={};hit.forEach(function(g){hitIds[g.id]=1});
    html+='<div class="zw-gjall">'+["吉","中","凶"].map(function(k){var arr=all.filter(function(g){return (g.kind||"中")===k});if(!arr.length)return "";
      return '<h3 style="font-size:14px;margin:8px 0 4px">'+k+'格</h3><div class="zw-gj">'+arr.map(function(g){return '<button type="button" class="zw-gjb sm '+(hitIds[g.id]?KIND_CLS[k]:"zw-off")+'" data-gj="'+esc(g.id)+'">'+esc(g.name)+(hitIds[g.id]?" ✓":g.rule?"":"＊")+'</button>'}).join("")+'</div>'}).join("")+
      '<p class="small muted">✓ 入格；＊ 條件難以用程式判斷，請點開看說明。</p></div>';
  }
  $("zwGeju").innerHTML=html;
}
function bindGeju(st){
  $("zwGeju").addEventListener("click",function(e){
    if(e.target.closest("#zwGjAll")){st.gejuAll=!st.gejuAll;drawGeju(st);return}
    var b=e.target.closest("[data-gj]");if(!b)return;
    var g=st.gejuList.filter(function(x){return x.id===b.dataset.gj})[0];if(!g)return;
    var h=st.geju.filter(function(x){return x.id===g.id})[0], names=st.C.palaces.map(function(p){return p.name});
    var d=$("zwDlg");
    d.innerHTML='<div class="dlg-head"><h3>'+esc(g.name)+' <span class="tag">'+esc(g.kind||"")+'</span></h3><button type="button" class="btn-text" data-x>關閉</button></div>'+
      (g.alias&&g.alias.length?'<p class="small muted">又名：'+esc([].concat(g.alias).join("、"))+'</p>':"")+
      '<p class="small"><b>'+(h?"已入格（"+esc(h.hit.map(function(k){return names[k]}).join("、"))+"）":g.rule?"這張盤未入格":"條件需人工判斷")+'</b></p>'+
      '<h4>條件</h4><p class="read">'+esc(g.cond||"")+'</p>'+
      (g.text?'<h4>古書原文</h4><blockquote class="zw-quote">'+esc(g.text)+'</blockquote>':"")+(g.source?'<p class="small muted">出處：'+esc(g.source)+'</p>':"")+
      (g.plain?'<h4>白話導讀</h4><p class="read">'+esc(g.plain)+'</p>':"")+
      (g.views?'<h4>各派看法</h4><p class="read">'+esc(g.views)+'</p>':"");
    d.querySelector("[data-x]").onclick=function(){d.close()};
    if(d.showModal)d.showModal();else d.setAttribute("open","");
  });
}
function drawRead(st){
  var C=st.C, soul=C.palaces[C.soulIdx], borrow=!soul.stars.some(function(s){return s.cat==="major"});
  var src=borrow?C.palaces[(C.soulIdx+6)%12]:soul, majors=src.stars.filter(function(s){return s.cat==="major"});
  var tbl=C.palaces.map(function(p){return '<tr><td>'+esc(p.name)+'</td><td>'+esc(p.stem)+'</td><td style="white-space:normal">'+p.fly.map(function(f){return f.hua+"："+f.star+(f.to>=0?"→"+C.palaces[f.to].name:"")}).join("　")+'</td></tr>'}).join("");
  $("zwRead").innerHTML='<div class="grid2"><div><p class="eyebrow"><span>命宮主星</span>Life Palace</p><h2 style="font-size:18px">'+(borrow?"命宮無主星，借遷移宮來看":"命宮主星")+'</h2>'+
    (majors.length?majors.map(function(s){return '<p class="read" style="margin:4px 0"><b>'+esc(s.name)+'</b>'+(s.brightness?"（"+esc(s.brightness)+"）":"")+'：'+esc(ZW[s.name]||"")+'</p>'}).join(""):'<p class="small muted">對宮也沒有主星，看三方四正的星曜組合。</p>')+
    '<p class="small muted" style="margin:10px 0 0">四化：祿（順利、得）、權（掌控、強）、科（名聲、貴人）、忌（執著、阻礙）。亮度由強到弱：廟、旺、得、利、平、不、陷。</p></div>'+
    '<div><p class="eyebrow"><span>十二宮飛化</span>Flying Stars</p><div class="tscroll"><table class="zw-flytbl"><thead><tr><th>宮</th><th>宮干</th><th>四化飛入</th></tr></thead><tbody>'+tbl+'</tbody></table></div></div></div>';
}

/* ---------- 安星規則 ---------- */
function drawSettings(st){
  var R=st.rules;
  $("zwSet").innerHTML='<div class="dlg-head"><h2 style="font-size:18px;margin:0">安星規則與顯示</h2><button type="button" class="btn-text" id="zwSetX">收起</button></div>'+
    '<p class="small muted">各派安星有出入的地方都可以切換，設定存在這台裝置（所有紫微盤共用）。標「排盤元件」的項目交給 iztro 處理，標「本站修正」的由本站在排好的盤上調整。</p>'+
    '<div class="zw-rules">'+Z.RULES.map(function(r){return '<div class="field"><label for="zr-'+r.key+'">'+esc(r.label)+' <span class="tag">'+(r.via==="iztro"?"排盤元件":"本站修正")+'</span></label><select id="zr-'+r.key+'" data-rule="'+r.key+'">'+
      r.opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(R[r.key]===o[0]?" selected":"")+'>'+esc(o[1])+'</option>'}).join("")+'</select><p class="small muted" style="margin:2px 0 0">'+esc(r.desc)+'</p></div>'}).join("")+'</div>'+
    '<h3 style="font-size:15px;margin:12px 0 4px">盤上顯示的星曜</h3><div class="zw-shows">'+Z.CATS.map(function(c){return '<label class="check"><input type="checkbox" data-show="'+c[0]+'"'+(R.show[c[0]]!==false?" checked":"")+'>'+esc(c[1])+'</label>'}).join("")+'</div>'+
    '<p style="margin:10px 0 0"><button type="button" class="btn-line" id="zwRuleReset">全部恢復預設</button> <span class="small muted" role="status" id="zwRuleMsg"></span></p>';
  var box=$("zwSet");
  box.onchange=function(e){
    var k=e.target.dataset.rule, s=e.target.dataset.show;
    if(k)st.rules[k]=e.target.value;
    if(s)st.rules.show[s]=e.target.checked;
    Z.saveRules(st.rules);
    if(k){compute(st);draw(st)}else drawBoard(st);
    $("zwRuleMsg").textContent="已套用並儲存。";
  };
  box.onclick=function(e){
    if(e.target.id==="zwSetX"){box.hidden=true;$("zwGear").setAttribute("aria-expanded","false")}
    if(e.target.id==="zwRuleReset"){st.rules=Z.defaults();Z.saveRules(st.rules);compute(st);draw(st);drawSettings(st);$("zwRuleMsg").textContent="已恢復預設。"}
  };
}

/* ---------- 存成圖片 ---------- */
function shot(st,btn){
  var box=st.el.querySelector(".zw-boardbox"), title="紫微斗數・"+whoOf(st.subj);
  if(typeof HUB.shareImage==="function"){
    btn.disabled=true;var t=btn.textContent;btn.textContent="產生中…";
    HUB.shareImage(box,{title:title,filename:"萬象羅盤-紫微斗數"}).catch(function(err){alert(err.message)}).then(function(){btn.disabled=false;btn.textContent=t});
    return;
  }
  /* 沒有平台分享函式時，自己用 canvas 畫一張簡易盤並下載 */
  var c=document.createElement("canvas"), W=960, cell=W/4;c.width=W;c.height=W+40;
  var g=c.getContext("2d");g.fillStyle="#0E1430";g.fillRect(0,0,c.width,c.height);g.textBaseline="top";
  st.C.palaces.forEach(function(p){var pos=LAYOUT[p.branch], x=(pos[1]-1)*cell, y=(pos[0]-1)*cell;
    g.strokeStyle="#D9B56A";g.strokeRect(x+2,y+2,cell-4,cell-4);
    g.fillStyle="#8F97B5";g.font="16px sans-serif";g.fillText(p.name+(p.isBody?"・身":"")+"  "+p.stem+p.branch,x+10,y+10);
    g.fillStyle="#F1D58E";g.font="bold 20px serif";g.fillText(p.stars.filter(function(s){return s.cat==="major"}).map(function(s){return s.name+(s.sihua?"化"+s.sihua:"")}).join(" ")||"空宮",x+10,y+38);
    g.fillStyle="#ECE6D6";g.font="15px sans-serif";var mn=p.stars.filter(function(s){return s.cat==="minor"}).map(function(s){return s.name+(s.sihua?"化"+s.sihua:"")});
    for(var k=0;k<mn.length;k+=4)g.fillText(mn.slice(k,k+4).join(" "),x+10,y+70+k/4*22);
    g.fillStyle="#8F97B5";g.fillText(p.decadal?p.decadal[0]+"–"+p.decadal[1]:"",x+10,y+cell-30)});
  g.fillStyle="#F1D58E";g.font="bold 26px serif";g.textAlign="center";g.fillText(st.C.fiveClass,W/2,W/2-50);
  g.font="18px sans-serif";g.fillStyle="#ECE6D6";g.fillText(st.C.chineseDate,W/2,W/2);g.fillText("命主 "+st.C.soul+"・身主 "+st.C.body,W/2,W/2+30);
  g.fillStyle="#8F97B5";g.fillText("萬象羅盤",W/2,W+8);
  var a=document.createElement("a");a.href=c.toDataURL("image/png");a.download="萬象羅盤-紫微斗數.png";document.body.appendChild(a);a.click();a.remove();
}
})();
