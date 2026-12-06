/* 命盤：西洋星盤（本命盤、推運、返照、行運、時間主星、關係盤）。計算在 assets/lib/astro2.js */
(function(){
var C=FT.core, esc=HUB.esc;
function X(){return FT.astro2}
function SIGNS(){return FT.astro.SIGNS}
function norm(x){x=x%360;return x<0?x+360:x}
var DAY=864e5;

/* ---------- 設定（存在這台裝置） ---------- */
var OKEY="wanxiang.astro2";
var DEF={hs:"P",rulers:"classical",ptolemy:false,bonatti:false,zrYear:360,zrLot:"spirit",progAngles:"sa",progMethod:"sec",orbP:1,orbT:2,relMode:"syn"};
function getOpts(){var o={};try{o=JSON.parse(localStorage.getItem(OKEY))||{}}catch(e){}return Object.assign({},DEF,o)}
function setOpt(st,k,v){st.o[k]=v;var o={};try{o=JSON.parse(localStorage.getItem(OKEY))||{}}catch(e){}o[k]=v;localStorage.setItem(OKEY,JSON.stringify(o))}
if(typeof CASES!=="undefined"&&CASES.registerExport)CASES.registerExport(OKEY);

/* ---------- 白話說明（原創） ---------- */
var EXPLAIN={
  natal:"本命盤是你出生那一刻的天空快照。行星落在哪個星座，說的是「用什麼方式」；落在哪一宮，說的是「在哪個生活領域」發揮。",
  houseSys:"宮位制是把天空切成十二宮的方法。普拉西度、柯赫依時間切分，緯度越高宮位大小差越多；整宮制一個星座就是一宮，是最古老的做法；等宮制從上升點起每 30° 一宮。",
  rulers:"每一宮宮頭所在星座的守護星，就是這一宮的「管家」。管家跑到哪一宮，這個領域的事就常和那一宮的主題綁在一起，例如二宮主飛入十宮，賺錢和事業名聲互相牽動。",
  aspects:"相位是行星之間的角度關係。合相是力量混在一起，三分、六分相比較順，四分、對分相帶來張力，但也是推動改變的動力。",
  lots:"阿拉伯點（又叫希臘點）是把兩顆星之間的距離，從上升點量出去得到的敏感點。白天和夜晚出生要把距離反過來量，所以日盤、夜盤公式不同。",
  stars:"恆星看似不動，但因為地軸歲差，每約 72 年在黃道上前進 1°。行星或軸點與亮星在 1° 內合相，傳統上認為會沾上那顆星的色彩。",
  sec:"次限推運把出生後的每一天對應到人生的每一年：出生後第 30 天的天象，描述 30 歲前後的內在變化。推運月亮大約兩年半換一個星座，最常拿來看心境階段。",
  sa:"太陽弧推運把本命盤上每個點都往前推同樣的度數（等於推運太陽走過的距離，約一年 1°）。推進後的點碰到本命行星或軸點時，常對應人生的重要事件。",
  sret:"太陽返照是太陽回到你出生位置的那一刻，大約在每年生日前後。用這一刻排出的盤描繪接下來一年的主題；人在不同地方過生日，宮位也會不同。",
  lret:"月亮返照是月亮回到出生位置的時刻，大約每 27.3 天一次，用來看接下來一個月的情緒與生活節奏。",
  transit:"行運是天上行星和你本命盤的對話。外圈是指定時間的行星，內圈是本命；行運行星和本命行星形成相位時，那顆本命行星代表的主題會被觸動。容許度越小、越是「入相」（越來越接近），感受通常越明顯。",
  prof:"小限法從上升星座起算，每過一歲往後推一個星座，十二年一輪。那個星座的守護星就是當年的「年主星」，它在本命盤的位置與當年的行運，是這一年的重點。",
  fird:"法達把人生切成九段，由七顆行星和南北交點輪流主管，白天和夜晚出生的順序不同。每顆行星的主期再平分成七個子期，主期和子期主星的搭配，透露各階段的氣氛。",
  zr:"黃道釋放從幸運點（身體與際遇）或精神點（事業與志向）所在的星座起算，依各星座守護星的年數輪流主事。第二層（L2）走完十二個星座後會跳到對面星座，稱為「解除束縛」，常對應方向的大轉彎；與幸運點成角宮的星座期間（尤其第 10 個）常是活躍的高峰。",
  syn:"比較盤把兩個人的星盤疊在一起，看你的行星和對方的行星形成什麼相位：和諧相位是自然合拍，張力相位是火花，也是需要磨合的地方。",
  comp:"組合盤把兩個人每顆行星位置的中點合成一張新盤，描述「這段關係本身」的個性，而不是單看其中一個人。",
  range:"星曆由開源元件 astronomy-engine 計算，本頁可選西元 1700～2200 年；離現代越遠，行星位置的誤差可能越大。"
};
function explain(k){return '<p class="a2-explain">'+EXPLAIN[k]+'</p>'}

/* ---------- 格式 ---------- */
function deg(x){var d=Math.floor(x), m=Math.round((x-d)*60);if(m===60){d++;m=0}return d+"°"+C.pad2(m)+"′"}
var EL={火:"fire",土:"earth",風:"air",水:"water"};
function sg(lon){return SIGNS()[Math.floor(norm(lon)/30)%12]}
function pos(lon){if(lon==null)return "—";var s=sg(lon);return '<span class="a2-sg el-'+EL[s.el]+'">'+s.s+'</span> '+s.n.replace("座","")+' <span class="num">'+deg(norm(lon)%30)+'</span>'}
function posT(lon){var s=sg(lon);return s.n+" "+deg(norm(lon)%30)}
function fmtDT(ms,tz,dateOnly){
  try{var p={},o={year:"numeric",month:"2-digit",day:"2-digit"};if(!dateOnly){o.hour="2-digit";o.minute="2-digit";o.hourCycle="h23"}if(tz)o.timeZone=tz;
    new Intl.DateTimeFormat("en-CA",o).formatToParts(new Date(ms)).forEach(function(x){p[x.type]=x.value});
    return p.year+"-"+p.month+"-"+p.day+(dateOnly?"":" "+p.hour+":"+p.minute)}
  catch(e){return new Date(ms).toISOString().slice(0,dateOnly?10:16).replace("T"," ")+" UTC"}
}
function ymdLocal(d){return d.getFullYear()+"-"+C.pad2(d.getMonth()+1)+"-"+C.pad2(d.getDate())}
function dtLocal(d){return ymdLocal(d)+"T"+C.pad2(d.getHours())+":"+C.pad2(d.getMinutes())}
function caseName(c){return c?(c.nick||c.name||c.date||"未命名"):"我"}
function tag(t,cls){return '<span class="a2-tag'+(cls?" "+cls:"")+'">'+t+'</span>'}
function sel(id,label,opts,val){return '<label>'+label+'<select id="'+id+'">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?" selected":"")+'>'+esc(o[1])+'</option>'}).join("")+'</select></label>'}
function $(id){return document.getElementById(id)}
function on(id,ev,fn){var e=$(id);if(e)e.addEventListener(ev,fn)}
function toneCls(t){return t==="張力"||t==="拉扯"?"red":t==="融合"?"":"green"}
function aspRows(list,max,trend){return list.slice(0,max||40).map(function(x){return '<tr><td>'+x.as+' '+esc(x.an)+'</td><td>'+tag(x.type,toneCls(x.tone))+'</td><td>'+x.bs+' '+esc(x.bn)+'</td><td class="num">'+deg(x.orb)+'</td>'+(trend?'<td>'+(x.applying==null?"—":x.applying?"入相":"出相")+'</td>':"")+'</tr>'}).join("")}
function aspTable(list,ha,hb,max){
  if(!list.length)return '<p class="small muted">容許度內沒有主要相位。</p>';
  var trend=list.some(function(x){return x.applying!=null});
  return '<div class="tscroll"><table><thead><tr><th>'+ha+'</th><th>相位</th><th>'+hb+'</th><th>容許度</th>'+(trend?'<th>趨勢</th>':"")+'</tr></thead><tbody>'+aspRows(list,max,trend)+'</tbody></table></div>';
}

/* ---------- 星盤圖（單圈或雙圈疊盤） ---------- */
/* inner：{planets,asc,mc,cusps}；outer：{planets,asc,mc} 或 null；lines：[{a,b,tone}]（黃經） */
function spread(lons,minSep){
  var idx=lons.map(function(l,i){return i}).sort(function(a,b){return lons[a]-lons[b]}), p=idx.map(function(i){return lons[i]}), n=p.length;
  if(n<2)return lons.slice();
  for(var it=0;it<60;it++){var moved=false;
    for(var k=0;k<n;k++){var j=(k+1)%n, d=norm(p[j]-p[k]);if(d<minSep){var s=(minSep-d)/2+0.01;p[k]-=s;p[j]+=s;moved=true}}
    if(!moved)break}
  var out=[];idx.forEach(function(i,k){out[i]=p[k]});return out;
}
function wheel(inner,outer,opt){
  opt=opt||{};
  var cx=240, cy=240, R0=234, Rz=200, dual=!!outer, Ri=dual?160:Rz, Ra=72, base=inner.asc!=null?inner.asc:0, S=SIGNS();
  var COL={fire:"#E2826A",earth:"#C9A15A",air:"#B9C2DE",water:"#6E9CEB"};
  function pt(lon,r){var a=(180+(lon-base))*Math.PI/180;return [cx+r*Math.cos(a),cy-r*Math.sin(a)]}
  function f(v){return v.toFixed(1)}
  function line(l,r1,r2,st){var a=pt(l,r1),b=pt(l,r2);return '<line x1="'+f(a[0])+'" y1="'+f(a[1])+'" x2="'+f(b[0])+'" y2="'+f(b[1])+'" '+st+'/>'}
  var s='<svg viewBox="0 0 480 480" role="img" aria-label="'+esc(opt.label||"星盤")+'">';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R0+'" fill="rgba(14,20,42,.6)" stroke="var(--gold)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+Rz+'" fill="none" stroke="var(--line-gold)"/>';
  if(dual)s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+Ri+'" fill="rgba(110,156,235,.05)" stroke="var(--line-gold)"/>';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+Ra+'" fill="none" stroke="var(--line)"/>';
  for(var i=0;i<12;i++){var m=pt(i*30+15,(R0+Rz)/2);
    s+=line(i*30,R0,Rz,'stroke="var(--line-gold)"')+'<text x="'+f(m[0])+'" y="'+f(m[1]+6)+'" text-anchor="middle" font-size="17" fill="'+COL[EL[S[i].el]]+'">'+S[i].s+'</text>'}
  for(var t=0;t<360;t+=5)s+=line(t,Rz,Rz-(t%10===0?6:3),'stroke="var(--line-gold)" stroke-width=".6"');
  if(inner.cusps){inner.cusps.forEach(function(c,i){
      var ang=i%3===0, nx=inner.cusps[(i+1)%12], mid=c+norm(nx-c)/2, hm=pt(mid,Ra+11);
      s+=line(c,Ri,Ra,ang?'stroke="var(--gold-bright)" stroke-width="1.1"':'stroke="var(--line)" stroke-dasharray="2 4"')+'<text x="'+f(hm[0])+'" y="'+f(hm[1]+4)+'" text-anchor="middle" font-size="10.5" fill="var(--faint)">'+(i+1)+'</text>'});
    [["AC",inner.asc],["MC",inner.mc],["DC",norm(inner.asc+180)],["IC",norm(inner.mc+180)]].forEach(function(a){var q=pt(a[1]+3.5,Ri-10);s+='<text x="'+f(q[0])+'" y="'+f(q[1]+4)+'" text-anchor="middle" font-size="9.5" fill="var(--gold)" font-family="IBM Plex Mono">'+a[0]+'</text>'})}
  function ring(pl,rOut,rGlyph,color,sz){
    var lons=spread(pl.map(function(p){return p.lon}),dual?7.5:7), o="";
    pl.forEach(function(p,i){var g=pt(lons[i],rGlyph), a=pt(p.lon,rOut), b=pt(p.lon,rOut-6), c2=pt(lons[i],rGlyph+sz*0.75);
      o+='<line x1="'+f(a[0])+'" y1="'+f(a[1])+'" x2="'+f(b[0])+'" y2="'+f(b[1])+'" stroke="'+color+'" stroke-width="1.4"/>';
      if(Math.abs(lons[i]-p.lon)>0.5)o+='<line x1="'+f(b[0])+'" y1="'+f(b[1])+'" x2="'+f(c2[0])+'" y2="'+f(c2[1])+'" stroke="'+color+'" stroke-opacity=".35"/>';
      o+='<text x="'+f(g[0])+'" y="'+f(g[1]+sz/3)+'" text-anchor="middle" font-size="'+sz+'" fill="'+color+'"><title>'+esc(p.name+" "+posT(p.lon)+(p.retro?" 逆行":""))+'</title>'+p.sym+'</text>';
      if(p.retro){var r=pt(lons[i]+3.2,rGlyph-sz*0.55);o+='<text x="'+f(r[0])+'" y="'+f(r[1]+3)+'" text-anchor="middle" font-size="8" fill="var(--cinnabar)">R</text>'}});
    return o;
  }
  var lines=opt.lines||[];
  lines.slice(0,18).forEach(function(x){var a=pt(x.a,Ra),b=pt(x.b,Ra);
    var col=x.tone==="張力"||x.tone==="拉扯"?"var(--cinnabar)":x.tone==="融合"?"var(--gold)":"var(--jade)";
    s+='<line x1="'+f(a[0])+'" y1="'+f(a[1])+'" x2="'+f(b[0])+'" y2="'+f(b[1])+'" stroke="'+col+'" stroke-opacity=".6"/>'});
  if(dual)s+=ring(outer.planets,Rz,(Rz+Ri)/2,"#8EC5FF",16);
  s+=ring(inner.planets,Ri,Ri-(dual?26:30),"var(--ink)",dual?16:18);
  s+='</svg>';
  if(dual)s+='<div class="a2-legend"><span><i style="background:var(--ink)"></i>內圈：'+esc(opt.innerLabel||"本命")+'</span><span><i style="background:#8EC5FF"></i>外圈：'+esc(opt.outerLabel||"")+'</span></div>';
  return '<div class="wheel">'+s+'</div>';
}
function aspLines(list){return list.filter(function(x){return x.k!=="conj"}).map(function(x){return {a:x.la,b:x.lb,tone:x.tone}})}
function withLon(list,A,B){var ia={},ib={};A.forEach(function(p){ia[p.key]=p.lon});(B||A).forEach(function(p){ib[p.key]=p.lon});list.forEach(function(x){x.la=ia[x.a];x.lb=ib[x.b]});return list}

/* ---------- 地點選單（沿用出生地清單） ---------- */
function cityCombo(id,idx){
  return '<label>地點<div class="combo a2-city"><input id="'+id+'" role="combobox" aria-autocomplete="list" aria-expanded="false" value="'+esc(cityLabel(idx))+'"><ul role="listbox" hidden></ul></div></label>';
}
function cityLabel(i){var c=(window.CITY_LIST||[])[i]||(window.CITY_DATA||[])[i];return c?(c[1]&&typeof c[1]==="string"&&c[1]!==c[0]?c[0]+"（"+c[1]+"）":c[0]):"台北"}
function bindCity(id,cur,onPick){
  var input=$(id);if(!input)return;var list=input.nextElementSibling, names=window.CITY_LIST||[];
  function show(q){q=q.trim().toLowerCase();var hits=[];
    for(var i=0;i<names.length&&hits.length<30;i++){var c=names[i];if(!q||c[0].indexOf(q)>=0||(c[2]||"").toLowerCase().indexOf(q)>=0||(c[1]||"").indexOf(q)>=0)hits.push(i)}
    list.innerHTML=hits.map(function(i){return '<li role="option" data-i="'+i+'">'+esc(names[i][0])+' <span>'+esc(names[i][1]||"")+'</span></li>'}).join("")||'<li class="none">找不到，請改選鄰近城市</li>';
    list.hidden=false;input.setAttribute("aria-expanded","true")}
  input.addEventListener("focus",function(){input.select();show("")});
  input.addEventListener("input",function(){show(input.value)});
  input.addEventListener("blur",function(){setTimeout(function(){list.hidden=true;input.setAttribute("aria-expanded","false");input.value=cityLabel(cur)},150)});
  list.addEventListener("mousedown",function(e){var li=e.target.closest("li[data-i]");if(!li)return;list.hidden=true;onPick(+li.dataset.i)});
}
function cityGeo(i){var c=(window.CITY_DATA||[])[i];return c?{name:c[0],lat:c[1],lon:c[2],tz:c[4]}:null}

/* ---------- 頁面 ---------- */
var TABS=[["natal","本命盤"],["prog","推運"],["ret","返照"],["transit","行運"],["lords","時間主星"],["rel","關係盤"]];
function subjectOf(params){return typeof CASES!=="undefined"?CASES.subject(params):HUB.profile()}

HUB.register("astro",{title:"西洋星盤",cat:"chart",icon:"☉︎",isNew:true,desc:"本命、推運、返照、行運、時間主星與關係盤",render:async function(el,params){
  el.innerHTML=HUB.pageHead("西洋星盤","以出生地經緯度與時間計算行星、宮位與相位，並提供推運、返照、行運疊盤、時間主星與關係盤。","chart");
  var subj=subjectOf(params);
  if(!subj){HUB.needProfile(el,"星盤需要出生日期、時間與出生地。");return}
  el.insertAdjacentHTML("beforeend",caseBar(params)+'<p class="loading" id="a2L">排盤中…</p>');
  on("a2case","change",function(){var v=this.value, tab=HUB.parse().params.tab, q=[];if(v)q.push("case="+encodeURIComponent(v));if(tab)q.push("tab="+tab);location.hash="#/astro"+(q.length?"?"+q.join("&"):"")});
  var n=await HUB.normalized(subj);
  await HUB.need([HUB.DATA_FILES.astronomy]);
  await HUB.need([HUB.DATA_FILES.cityNames]).catch(function(){});
  X().use(window.Astronomy);
  var st={params:params,subj:subj,n:n,o:getOpts(),tab:TABS.some(function(t){return t[0]===params.tab})?params.tab:"natal",tz:n.iana};
  st.natal=X().chart(n,{hs:st.o.hs});
  var L=$("a2L");if(L)L.remove();
  var isCase=!!params.case&&subj.id===params.case;
  el.insertAdjacentHTML("beforeend",'<p class="small muted" style="margin:0 0 10px">'+esc(caseName(subj))+'・'+HUB.profileSummary(subj)+'　<a href="'+(isCase?"#/cases":"#/me")+'">修改生辰</a>'+(n.note?'<br>'+esc(n.note):"")+'</p>'+
    '<div class="tabs a2-tabs" role="tablist">'+TABS.map(function(t){return '<button type="button" role="tab" data-t="'+t[0]+'" aria-selected="'+(t[0]===st.tab)+'">'+t[1]+'</button>'}).join("")+'</div>'+
    '<div id="a2body"></div><p class="small muted a2-range">'+EXPLAIN.range+'</p>');
  el.querySelectorAll(".a2-tabs [data-t]").forEach(function(b){b.addEventListener("click",function(){
    st.tab=b.dataset.t;el.querySelectorAll(".a2-tabs [data-t]").forEach(function(x){x.setAttribute("aria-selected",String(x===b))});draw(st)})});
  draw(st);
}});

function caseBar(params){
  if(typeof CASES==="undefined")return "";
  var list=CASES.list().filter(function(c){return c.date});if(!list.length)return "";
  var self=CASES.self(), cur=params.case||(self&&self.id)||"";
  return '<div class="toolbar"><label class="small muted" for="a2case">排誰的盤</label><select id="a2case" style="max-width:260px">'+(self&&self.id?"":'<option value="">我</option>')+
    list.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===cur?" selected":"")+'>'+esc(caseName(c))+(c.isSelf?"（我）":"")+'</option>'}).join("")+'</select></div>';
}
function updateUrl(st){
  var q=[], P=st.params;
  if(P.case)q.push("case="+encodeURIComponent(P.case));
  if(st.tab!=="natal")q.push("tab="+st.tab);
  ({prog:["d"],transit:["d"],ret:["rt","y","m","city"],rel:["other"]}[st.tab]||[]).forEach(function(k){if(st[k]!=null&&st[k]!=="")q.push(k+"="+encodeURIComponent(st[k]))});
  try{history.replaceState(null,"","#/astro"+(q.length?"?"+q.join("&"):""))}catch(e){}
}
function draw(st){
  var body=$("a2body");if(!body)return;
  ["d","y","m","rt","city","other"].forEach(function(k){if(st[k]===undefined)st[k]=st.params[k]||null});
  try{var r=TABFN[st.tab](st,body);if(r&&r.catch)r.catch(function(e){body.innerHTML='<p class="notice">'+esc(e.message)+'</p>'})}
  catch(e){console.error(e);body.innerHTML='<p class="notice">這個功能暫時無法使用：'+esc(e.message)+'</p>'}
  updateUrl(st);
}
function needTime(st,what){return st.natal.asc==null?'<p class="notice soft">出生時間不詳，無法計算上升與宮位，'+what+'需要準確的出生時間。</p>':""}

/* ---------- 1. 本命盤 ---------- */
var TABFN={};
TABFN.natal=function(st,body){
  var R=st.natal, o=st.o, A=X(), sun=R.planets[0], moon=R.planets[1];
  var tool='<div class="a2-tool">'+sel("a2hs","宮位制",A.HOUSE_SYSTEMS.map(function(h){return [h.k,h.n]}),o.hs)+sel("a2ru","宮主星",[["classical","古典（七星）"],["modern","現代（含外行星）"],["both","兩者並列"]],o.rulers)+
    '<label class="a2-chk"><span>幸運點、精神點</span><select id="a2pt"><option value="0"'+(o.ptolemy?"":" selected")+'>夜盤反轉（通行）</option><option value="1"'+(o.ptolemy?" selected":"")+'>日夜同式（托勒密）</option></select></label></div>';
  var nat=A.points(R,{node:false,angles:false}), asp=withLon(A.aspects(nat),nat);
  var big='<div class="kv"><div><span class="lab">太陽</span><b>'+sg(sun.lon).s+" "+sg(sun.lon).n+'</b></div><div><span class="lab">月亮</span><b>'+sg(moon.lon).s+" "+sg(moon.lon).n+'</b></div><div><span class="lab">上升</span><b>'+(R.asc!=null?sg(R.asc).s+" "+sg(R.asc).n:"時間不詳")+'</b></div><div><span class="lab">日夜盤</span><b>'+(R.isDay==null?"—":R.isDay?"日盤":"夜盤")+'</b></div></div>';
  var ptab='<div class="tscroll"><table><thead><tr><th>行星</th><th>位置</th><th>宮位</th><th>每日速度</th></tr></thead><tbody>'+R.planets.map(function(p){return '<tr><td>'+p.sym+' '+p.name+(p.retro?' <span class="small" style="color:var(--cinnabar)">逆</span>':"")+'</td><td>'+pos(p.lon)+'</td><td>'+(p.house||"—")+'</td><td class="num">'+p.speed.toFixed(3)+'°</td></tr>'}).join("")+
    (R.asc!=null?'<tr><td>AC 上升</td><td>'+pos(R.asc)+'</td><td>1</td><td></td></tr><tr><td>MC 天頂</td><td>'+pos(R.mc)+'</td><td>'+A.houseOf(R.mc,R.cusps)+'</td><td></td></tr>':"")+'</tbody></table></div><p class="small muted">北交點採平均交點。</p>';
  var html=tool+'<section class="panel-box pad">'+explain("natal")+'<div class="grid2" style="align-items:start">'+wheel(R,null,{label:"本命星盤",lines:aspLines(asp)})+'<div>'+big+ptab+'</div></div></section>';
  html+=needTime(st,"宮位表、阿拉伯點與軸點恆星");
  if(R.cusps){
    var hr=A.houseRulers(R,o.rulers);
    html+='<section class="panel-box pad"><h2 class="a2-h">宮位與宮主飛入</h2>'+explain("rulers")+'<div class="tscroll"><table><thead><tr><th>宮</th><th>宮頭</th><th>宮主星</th><th>宮主所在</th><th>飛入</th></tr></thead><tbody>'+
      hr.map(function(h){return '<tr><td>'+h.house+'</td><td>'+pos(h.cusp)+'</td><td>'+h.rulers.map(function(r){return r.sym+" "+r.name}).join("<br>")+'</td><td>'+h.rulers.map(function(r){return pos(r.lon)}).join("<br>")+'</td><td>'+h.rulers.map(function(r){return "第 "+r.house+" 宮"}).join("<br>")+'</td></tr>'}).join("")+
      '</tbody></table></div>'+(R.fallback?'<p class="small" style="color:var(--cinnabar)">出生地緯度太高，這個宮位制無法計算，已改用波菲利制。</p>':"")+explain("houseSys")+'</section>';
  }
  var el={火:0,土:0,風:0,水:0};R.planets.slice(0,10).forEach(function(p,i){el[sg(p.lon).el]+=i<2?2:1});
  var meters=Object.keys(el).map(function(k){return '<div class="meter-row"><span>'+k+'象</span><div class="bar"><i style="width:'+Math.round(el[k]/12*100)+'%;background:var(--gold)"></i></div><span class="num">'+el[k]+'</span></div>'}).join("");
  var reads=R.planets.slice(0,10).map(function(p,i){var P=FT.astro.PLANETS[i];return '<p class="read" style="margin:6px 0;font-size:15px">'+esc(FT.astro.describe({name:p.name,kw:P.kw,sign:sg(p.lon),house:p.house,retro:p.retro}))+'</p>'}).join("")+
    (R.asc!=null?'<p class="read" style="margin:6px 0;font-size:15px">上升'+sg(R.asc).n+'：別人第一眼看到的你，帶有'+sg(R.asc).kw+'的氣質。</p>':"");
  html+='<div class="grid2"><section class="panel-box pad"><h2 class="a2-h">主要相位</h2>'+explain("aspects")+aspTable(asp,"行星","行星",20)+'<p class="small muted">圖中紅線為四分、對分相，綠線為三分、六分相。</p></section>'+
    '<section class="panel-box pad"><h2 class="a2-h">元素平衡</h2>'+meters+'<h2 class="a2-h" style="margin-top:14px">行星解讀</h2>'+reads+'</section></div>';
  if(R.asc!=null){
    var lots=A.lots(A.lotSource(R),{ptolemy:o.ptolemy});
    html+='<section class="panel-box pad"><h2 class="a2-h">阿拉伯點</h2>'+explain("lots")+'<p class="small muted">這張是'+(R.isDay?"日盤":"夜盤")+'。採保羅（Paulus Alexandrinus）赫密士七點，加上多羅修斯（Dorotheus）的父親點、母親點。</p><div class="tscroll"><table><thead><tr><th>點</th><th>位置</th><th>宮位</th><th>本盤公式</th><th>看什麼</th></tr></thead><tbody>'+
      lots.map(function(l){return '<tr><td>'+l.name+'</td><td>'+pos(l.lon)+'</td><td>'+A.houseOf(l.lon,R.cusps)+'</td><td class="small">'+l.formula+(l.reversed?tag("夜盤反轉"):"")+'</td><td class="small" style="white-space:normal;min-width:180px">'+l.desc+'</td></tr>'}).join("")+'</tbody></table></div></section>';
  }
  var stars=A.fixedStars(R.ms), pts=A.points(R,{allAngles:true}), hits=A.starContacts(stars,pts,1), hitSet={};hits.forEach(function(h){hitSet[h.en]=1});
  html+='<section class="panel-box pad"><h2 class="a2-h">恆星</h2>'+explain("stars")+
    (hits.length?'<div class="tscroll"><table><thead><tr><th>恆星</th><th>合相</th><th>容許度</th></tr></thead><tbody>'+hits.map(function(h){return '<tr><td>'+esc(h.star)+' <span class="small muted">'+h.en+'</span></td><td>'+esc(h.pointName)+'</td><td class="num">'+deg(h.orb)+'</td></tr>'}).join("")+'</tbody></table></div>':'<p class="small muted">沒有行星或軸點與下列亮星在 1° 內合相。</p>')+
    '<details class="table"><summary>出生當時 '+stars.length+' 顆亮星的黃經（已做歲差修正）</summary><div class="tscroll"><table><thead><tr><th>恆星</th><th>黃經</th><th>黃緯</th><th>星等</th></tr></thead><tbody>'+
    stars.slice().sort(function(a,b){return a.lon-b.lon}).map(function(s){return '<tr'+(hitSet[s.en]?' class="hl-row"':"")+'><td>'+esc(s.name)+' <span class="small muted">'+s.en+'</span></td><td>'+pos(s.lon)+'</td><td class="num">'+s.lat.toFixed(1)+'°</td><td class="num">'+s.mag+'</td></tr>'}).join("")+'</tbody></table></div><p class="small muted">座標取自依巴谷星表 J2000 值，換算到出生當時的黃道（含歲差、章動，未計恆星自行）。只比對黃經。</p></details></section>';
  body.innerHTML=html;
  on("a2hs","change",function(){setOpt(st,"hs",this.value);st.natal=X().chart(st.n,{hs:st.o.hs});draw(st)});
  on("a2ru","change",function(){setOpt(st,"rulers",this.value);draw(st)});
  on("a2pt","change",function(){setOpt(st,"ptolemy",this.value==="1");draw(st)});
};

/* ---------- 2. 推運 ---------- */
function parseDay(v,def){if(v&&/^\d{4}-\d{2}-\d{2}/.test(v)){var d=new Date(v.length>10?v:v+"T12:00");if(!isNaN(d))return d}return def}
function rangeOk(d){var y=d.getFullYear();return y>=X().RANGE.from&&y<=X().RANGE.to}
TABFN.prog=function(st,body){
  var A=X(), R=st.natal, o=st.o, d=parseDay(st.d,new Date());
  if(!rangeOk(d))d=new Date();
  var ms=d.getTime(), method=o.progMethod;
  var tool='<div class="a2-tool">'+sel("a2pm","方法",[["sec","次限推運（一天一年）"],["sa","太陽弧推運"]],method)+'<label>日期<input type="date" id="a2pd" min="1700-01-01" max="2200-12-31" value="'+ymdLocal(d)+'"></label>'+
    sel("a2po","容許度",[[0.5,"0.5°"],[1,"1°"],[1.5,"1.5°"],[2,"2°"]],o.orbP)+(method==="sec"&&R.asc!=null?sel("a2pa","推運軸點",[["sa","太陽弧（天頂加太陽弧）"],["naibod","Naibod（赤經每年 0.9856°）"]],o.progAngles):"")+'</div>';
  if(ms<R.ms){body.innerHTML=tool+'<p class="notice">請選出生之後的日期。</p>';bindProg(st);return}
  var P=method==="sa"?A.solarArc(R,ms):A.secondary(R,ms,{hs:o.hs,angles:o.progAngles});
  if(method==="sa")P.planets.forEach(function(p){p.speed=1/365.25});
  var prog={planets:P.planets,asc:P.asc,mc:P.mc};
  var pp=A.points(prog), np=A.points(R), asp=withLon(A.aspects(pp,np,{orb:+o.orbP}),pp,np);
  var info='<div class="mini-kv"><div><span>年齡</span>'+P.age.toFixed(2)+' 歲</div><div><span>太陽弧</span>'+deg(P.arc)+'</div>'+(method==="sec"?'<div><span>對應出生後</span>第 '+Math.floor(P.age)+' 天（'+fmtDT(P.progMs,st.tz,true)+'）</div><div><span>推運月亮</span>'+posT(P.planets[1].lon)+'</div>':"")+'</div>';
  var tab='<div class="tscroll"><table><thead><tr><th>點</th><th>推運位置</th><th>落本命</th><th>本命位置</th></tr></thead><tbody>'+P.planets.map(function(p,i){return '<tr><td>'+p.sym+' '+p.name+(p.retro?' <span class="small" style="color:var(--cinnabar)">逆</span>':"")+'</td><td>'+pos(p.lon)+'</td><td>'+(R.cusps?A.houseOf(p.lon,R.cusps)+" 宮":"—")+'</td><td class="small">'+posT(R.planets[i].lon)+'</td></tr>'}).join("")+
    (P.asc!=null?'<tr><td>AC 上升</td><td>'+pos(P.asc)+'</td><td>'+A.houseOf(P.asc,R.cusps)+' 宮</td><td class="small">'+posT(R.asc)+'</td></tr><tr><td>MC 天頂</td><td>'+pos(P.mc)+'</td><td>'+A.houseOf(P.mc,R.cusps)+' 宮</td><td class="small">'+posT(R.mc)+'</td></tr>':"")+'</tbody></table></div>';
  body.innerHTML=tool+'<section class="panel-box pad">'+explain(method)+info+'<div class="grid2" style="align-items:start;margin-top:12px">'+wheel(R,prog,{label:"推運疊盤",outerLabel:method==="sa"?"太陽弧推運":"次限推運",lines:aspLines(asp)})+'<div>'+tab+'</div></div></section>'+
    '<section class="panel-box pad"><h2 class="a2-h">推運對本命的相位（容許度 '+o.orbP+'°）</h2>'+aspTable(asp,"推運","本命",40)+'</section>';
  bindProg(st);
};
function bindProg(st){
  on("a2pm","change",function(){setOpt(st,"progMethod",this.value);draw(st)});
  on("a2pd","change",function(){if(this.value){st.d=this.value;draw(st)}});
  on("a2po","change",function(){setOpt(st,"orbP",+this.value);draw(st)});
  on("a2pa","change",function(){setOpt(st,"progAngles",this.value);draw(st)});
}

/* ---------- 3. 返照 ---------- */
TABFN.ret=function(st,body){
  var A=X(), R=st.natal, o=st.o, now=new Date(), type=st.rt==="lunar"?"lunar":"solar";
  var cityIdx=st.city!=null&&st.city!==""&&cityGeo(+st.city)?+st.city:+(st.subj.city||0), geo=cityGeo(cityIdx)||{name:st.n.city,lat:st.n.lat,lon:st.n.lon,tz:st.n.iana};
  var year=Math.min(A.RANGE.to,Math.max(A.RANGE.from,+(st.y||now.getFullYear())));
  var mm=st.m&&/^\d{4}-\d{2}$/.test(st.m)?st.m:now.getFullYear()+"-"+C.pad2(now.getMonth()+1);
  var tool='<div class="a2-tool">'+sel("a2rt","類型",[["solar","太陽返照（一年）"],["lunar","月亮返照（一個月）"]],type)+
    (type==="solar"?'<label>年份<input type="number" id="a2ry" min="1700" max="2200" value="'+year+'" style="width:100px"></label>':'<label>月份<input type="month" id="a2rm" min="1700-01" max="2200-12" value="'+mm+'"></label>')+
    cityCombo("a2rc",cityIdx)+'</div>';
  var times;
  if(type==="solar"){var t=A.solarReturn(R,year);times=t==null?[]:[t]}
  else{var ym=mm.split("-").map(Number);times=A.lunarReturns(R,ym[0],ym[1])}
  var html=tool+(R.asc==null?'<p class="notice soft">出生時間不詳，以正午的太陽、月亮位置推算，返照時刻可能差到數小時（月亮返照差更多）。</p>':"");
  if(!times.length){body.innerHTML=html+'<p class="notice">這段期間找不到返照時刻。</p>';bindRet(st,cityIdx);return}
  times.forEach(function(ms,ix){
    var RC=A.chart({utcMs:ms,lat:geo.lat,lon:geo.lon,noTime:false},{hs:o.hs}), key=type==="solar"?0:1, err=Math.abs(A.wrap180(RC.planets[key].lon-R.planets[key].lon));
    var rp=A.points(RC,{node:false}), asp=withLon(A.aspects(rp),rp);
    var info='<div class="mini-kv"><div><span>精確時刻（'+esc(geo.name)+'當地）</span>'+fmtDT(ms,geo.tz)+'</div><div><span>世界時 UTC</span>'+fmtDT(ms,"UTC")+'</div><div><span>'+(type==="solar"?"太陽":"月亮")+'黃經</span>'+posT(RC.planets[key].lon)+'（誤差 '+err.toFixed(6)+'°）</div>'+
      '<div><span>返照上升</span>'+posT(RC.asc)+'</div>'+(R.cusps?'<div><span>返照上升落在本命</span>第 '+A.houseOf(RC.asc,R.cusps)+' 宮</div>':"")+'</div>';
    var tab='<div class="tscroll"><table><thead><tr><th>行星</th><th>位置</th><th>返照宮位</th>'+(R.cusps?'<th>落本命</th>':"")+'</tr></thead><tbody>'+RC.planets.map(function(p){return '<tr><td>'+p.sym+' '+p.name+(p.retro?' <span class="small" style="color:var(--cinnabar)">逆</span>':"")+'</td><td>'+pos(p.lon)+'</td><td>'+p.house+'</td>'+(R.cusps?'<td>'+A.houseOf(p.lon,R.cusps)+'</td>':"")+'</tr>'}).join("")+'</tbody></table></div>';
    html+='<section class="panel-box pad"><h2 class="a2-h">'+(type==="solar"?year+" 年太陽返照":"月亮返照"+(times.length>1?"（本月第 "+(ix+1)+" 次）":""))+'</h2>'+(ix===0?explain(type==="solar"?"sret":"lret"):"")+info+
      '<div class="grid2" style="align-items:start;margin-top:12px">'+wheel(RC,{planets:R.planets},{label:"返照盤",innerLabel:"返照盤",outerLabel:"本命",lines:aspLines(asp)})+'<div>'+tab+'</div></div>'+
      '<details class="table"><summary>返照盤內的主要相位</summary>'+aspTable(asp,"行星","行星",16)+'</details></section>';
  });
  body.innerHTML=html;bindRet(st,cityIdx);
};
function bindRet(st,cityIdx){
  on("a2rt","change",function(){st.rt=this.value;draw(st)});
  on("a2ry","change",function(){var v=+this.value;if(v>=1700&&v<=2200){st.y=String(v);draw(st)}});
  on("a2rm","change",function(){if(this.value){st.m=this.value;draw(st)}});
  bindCity("a2rc",cityIdx,function(i){st.city=String(i);draw(st)});
}

/* ---------- 4. 行運疊盤 ---------- */
TABFN.transit=function(st,body){
  var A=X(), R=st.natal, o=st.o, d=parseDay(st.d,new Date());
  if(!rangeOk(d))d=new Date();
  var TC={planets:A.positions(d.getTime())};
  var tp=A.points(TC), np=A.points(R), asp=withLon(A.aspects(tp,np,{orb:+o.orbT}),tp,np);
  var tool='<div class="a2-tool"><label>日期時間（本機時間）<input type="datetime-local" id="a2td" min="1700-01-01T00:00" max="2200-12-31T23:59" value="'+dtLocal(d)+'"></label>'+
    sel("a2to","容許度",[[1,"1°"],[2,"2°"],[3,"3°"],[5,"5°"]],o.orbT)+'<button type="button" class="btn-line" id="a2tn">現在</button></div>';
  var tab='<div class="tscroll"><table><thead><tr><th>行運</th><th>位置</th><th>落本命</th></tr></thead><tbody>'+TC.planets.map(function(p){return '<tr><td>'+p.sym+' '+p.name+(p.retro?' <span class="small" style="color:var(--cinnabar)">逆</span>':"")+'</td><td>'+pos(p.lon)+'</td><td>'+(R.cusps?A.houseOf(p.lon,R.cusps)+" 宮":"—")+'</td></tr>'}).join("")+'</tbody></table></div>';
  body.innerHTML=tool+'<section class="panel-box pad">'+explain("transit")+'<div class="grid2" style="align-items:start">'+wheel(R,TC,{label:"行運疊盤",outerLabel:"行運 "+ymdLocal(d),lines:aspLines(asp)})+'<div>'+tab+'</div></div></section>'+
    '<section class="panel-box pad"><h2 class="a2-h">行運對本命的相位（容許度 '+o.orbT+'°）</h2>'+aspTable(asp,"行運","本命",60)+'<p class="small muted">入相：兩者越來越接近精確角度；出相：已經過了精確點、正在分開。</p></section>';
  on("a2td","change",function(){if(this.value){st.d=this.value;draw(st)}});
  on("a2to","change",function(){setOpt(st,"orbT",+this.value);draw(st)});
  on("a2tn","click",function(){st.d=null;st.params.d=null;st.d="";draw(st)});
};

/* ---------- 5. 時間主星 ---------- */
TABFN.lords=function(st,body){
  var A=X(), R=st.natal, o=st.o, now=Date.now();
  if(R.asc==null){body.innerHTML=needTime(st,"小限、法達與黃道釋放都");return}
  var age=Math.floor(A.ageYears(R.ms,now)), idx={};R.planets.forEach(function(p){idx[p.key]=p});
  function lordCell(k){var p=idx[k];return p?p.sym+" "+p.name+' <span class="small muted">（本命在'+sg(p.lon).n+"・第 "+p.house+' 宮）</span>':A.nameOf(k)}
  function rng(a,b){return fmtDT(a,st.tz,true)+" ～ "+fmtDT(b,st.tz,true)}
  /* 小限 */
  var pf=A.profections(R,Math.max(age+12,24)), curP=pf[Math.max(0,Math.min(age,pf.length-1))];
  var html='<section class="panel-box pad"><h2 class="a2-h">小限法（年主星）</h2>'+explain("prof")+
    '<p>今年 '+age+' 歲：小限走到第 <b>'+curP.house+'</b> 宮（'+SIGNS()[curP.sign].n+'），年主星是 <b>'+A.nameOf(curP.lord)+'</b>。</p>'+
    '<details class="table" open><summary>前後各年</summary><div class="tscroll"><table><thead><tr><th>年齡</th><th>期間</th><th>小限宮</th><th>星座</th><th>年主星</th></tr></thead><tbody>'+
    pf.slice(Math.max(0,age-3),age+10).map(function(x){return '<tr'+(x.age===age?' class="hl-row"':"")+'><td class="num">'+x.age+'</td><td class="small">'+rng(x.start,x.end)+'</td><td>第 '+x.house+' 宮</td><td>'+SIGNS()[x.sign].n+'</td><td>'+lordCell(x.lord)+'</td></tr>'}).join("")+'</tbody></table></div></details></section>';
  /* 法達 */
  var F=A.firdaria(R.ms,R.isDay,{bonatti:o.bonatti,cycles:2}), curF=null, curS=null;
  F.forEach(function(x){if(now>=x.start&&now<x.end){curF=x;x.subs.forEach(function(s){if(now>=s.start&&now<s.end)curS=s})}});
  html+='<section class="panel-box pad"><h2 class="a2-h">法達（Firdaria）</h2>'+explain("fird")+
    '<div class="a2-tool"><span class="small muted">這張是'+(R.isDay?"日盤：從太陽起算":"夜盤：從月亮起算")+'</span>'+(R.isDay?"":sel("a2fb","夜盤交點位置",[["0","交點放最後（通行）"],["1","交點接在火星後（波納提）"]],o.bonatti?"1":"0"))+'</div>'+
    (curF?'<p>現在是 <b>'+curF.name+'</b> 主期'+(curS?'、<b>'+curS.name+'</b> 子期（'+rng(curS.start,curS.end)+'）':"")+'。</p>':"")+
    '<div class="tscroll"><table><thead><tr><th>主期主星</th><th>年數</th><th>期間</th></tr></thead><tbody>'+F.filter(function(x){return x.cycle===1||x.start<R.ms+100*365.25*DAY}).map(function(x){
      return '<tr'+(x===curF?' class="hl-row"':"")+'><td>'+lordCell(x.lord)+(x.cycle>1?tag("第二輪"):"")+(x.subs.length?'<details class="a2-sub"'+(x===curF?" open":"")+'><summary class="small">子期</summary><table><tbody>'+x.subs.map(function(s){return '<tr'+(s===curS?' class="hl-row"':"")+'><td>'+A.nameOf(x.lord)+'／'+s.name+'</td><td class="small">'+rng(s.start,s.end)+'</td></tr>'}).join("")+'</tbody></table></details>':"")+'</td><td class="num">'+x.years+'</td><td class="small">'+rng(x.start,x.end)+'</td></tr>'}).join("")+
    '</tbody></table></div><p class="small muted">法達九段合計 75 年，之後從頭再輪一次。年長以 365.25 天計。</p></section>';
  /* 黃道釋放 */
  var lots=A.lots(A.lotSource(R),{ptolemy:o.ptolemy}), lot={};lots.forEach(function(l){lot[l.key]=l});
  var which=o.zrLot==="fortune"?"fortune":"spirit", start=lot[which].sign, fs=lot.fortune.sign;
  var Z=A.zodiacalReleasing(start,R.ms,{yearDays:+o.zrYear,untilYears:100,fortuneSign:fs}), curL1=null, curL2=null;
  Z.forEach(function(x){if(now>=x.start&&now<x.end){curL1=x;x.subs.forEach(function(s){if(now>=s.start&&now<s.end)curL2=s})}});
  function relTag(rel){return rel===9?tag("高峰（幸運點起第10）"):rel===0?tag("角宮（第1）"):rel===6?tag("角宮（第7）"):rel===3?tag("角宮（第4）"):""}
  html+='<section class="panel-box pad"><h2 class="a2-h">黃道釋放（Zodiacal Releasing）</h2>'+explain("zr")+
    '<div class="a2-tool">'+sel("a2zl","起算點",[["spirit","精神點（事業、志向）"],["fortune","幸運點（身體、際遇）"]],which)+sel("a2zy","年長",[[360,"360 天（瓦倫斯原法）"],[365.25,"365.25 天"]],o.zrYear)+'</div>'+
    '<p class="small muted">'+lot[which].name+'在'+SIGNS()[start].n+'；幸運點在'+SIGNS()[fs].n+'（高峰期以幸運點判斷）。</p>'+
    (curL1?'<p>現在：L1 <b>'+SIGNS()[curL1.sign].n+'</b>'+(curL2?'、L2 <b>'+SIGNS()[curL2.sign].n+'</b>（'+rng(curL2.start,curL2.end)+'）'+(curL2.lb?tag("解除束縛","red"):""):"")+'。</p>':"")+
    '<div class="tscroll"><table><thead><tr><th>L1 星座</th><th>年數</th><th>期間</th></tr></thead><tbody>'+Z.map(function(x){
      return '<tr'+(x===curL1?' class="hl-row"':"")+'><td>'+SIGNS()[x.sign].s+' '+SIGNS()[x.sign].n+relTag(x.rel)+'<details class="a2-sub"'+(x===curL1?" open":"")+'><summary class="small">L2 期間</summary><table><tbody>'+
        x.subs.map(function(s){return '<tr'+(s===curL2?' class="hl-row"':"")+'><td>'+SIGNS()[s.sign].n+(s.lb?tag("解除束縛","red"):"")+relTag(s.rel)+'</td><td class="small">'+rng(s.start,s.end)+(s.truncated?' <span class="muted">（截止）</span>':"")+'</td></tr>'}).join("")+
        '</tbody></table></details></td><td class="num">'+x.years+'</td><td class="small">'+rng(x.start,x.end)+'</td></tr>'}).join("")+
    '</tbody></table></div><p class="small muted">星座年數：牡羊 15、金牛 8、雙子 20、巨蟹 25、獅子 19、處女 20、天秤 8、天蠍 15、射手 12、摩羯 27、水瓶 30、雙魚 12。L2 每單位為 L1 年長的 1/12。</p></section>';
  body.innerHTML=html;
  on("a2fb","change",function(){setOpt(st,"bonatti",this.value==="1");draw(st)});
  on("a2zl","change",function(){setOpt(st,"zrLot",this.value);draw(st)});
  on("a2zy","change",function(){setOpt(st,"zrYear",+this.value);draw(st)});
};

/* ---------- 6. 關係盤 ---------- */
TABFN.rel=async function(st,body){
  var A=X(), R=st.natal, o=st.o;
  var list=typeof CASES!=="undefined"?CASES.list().filter(function(c){return c.date&&c.id!==st.subj.id}):[];
  if(!list.length){body.innerHTML='<section class="panel-box pad">'+explain("syn")+'<p class="notice soft">還沒有其他命例。請先到 <a href="#/cases">命例管理</a> 新增另一位的生辰。</p></section>';return}
  var other=list.filter(function(c){return c.id===st.other})[0]||list[0];st.other=other.id;
  var mode=o.relMode==="comp"?"comp":"syn";
  var tool='<div class="a2-tool">'+sel("a2ro","另一位",list.map(function(c){return [c.id,caseName(c)+"（"+c.date+"）"]}),other.id)+sel("a2rm2","盤型",[["syn","比較盤（互相位）"],["comp","組合盤（中點法）"]],mode)+'</div>';
  body.innerHTML=tool+'<p class="loading">排盤中…</p>';
  on("a2ro","change",function(){st.other=this.value;draw(st)});
  on("a2rm2","change",function(){setOpt(st,"relMode",this.value);draw(st)});
  var n2=await HUB.normalized(other), B=A.chart(n2,{hs:o.hs}), nmA=caseName(st.subj), nmB=caseName(other);
  var html=tool;
  if(mode==="syn"){
    var S=A.synastry(R,B), pa=A.points(R), pb=A.points(B);withLon(S.aspects,pa,pb);
    var overlay=function(rows,who,whose){return rows?'<div class="tscroll"><table><thead><tr><th>'+esc(who)+'的行星</th><th>落在'+esc(whose)+'的</th></tr></thead><tbody>'+rows.map(function(r){return '<tr><td>'+r.sym+' '+r.name+'</td><td>第 '+r.house+' 宮</td></tr>'}).join("")+'</tbody></table></div>':'<p class="small muted">'+esc(whose)+'的出生時間不詳，無法看落宮。</p>'};
    html+='<section class="panel-box pad">'+explain("syn")+'<div class="grid2" style="align-items:start">'+wheel(R,B,{label:"比較盤",innerLabel:nmA,outerLabel:nmB,lines:aspLines(S.aspects)})+'<div>'+aspTable(S.aspects,esc(nmA),esc(nmB),30)+'</div></div></section>'+
      '<div class="grid2"><section class="panel-box pad"><h2 class="a2-h">'+esc(nmB)+'的行星落在'+esc(nmA)+'的宮位</h2>'+overlay(S.bInA,nmB,nmA)+'</section><section class="panel-box pad"><h2 class="a2-h">'+esc(nmA)+'的行星落在'+esc(nmB)+'的宮位</h2>'+overlay(S.aInB,nmA,nmB)+'</section></div>';
  }else{
    var CC=A.composite(R,B,{hs:o.hs}), cp=A.points(CC,{node:false,angles:false}), ca=withLon(A.aspects(cp),cp);
    var tab='<div class="tscroll"><table><thead><tr><th>行星</th><th>組合位置</th><th>宮位</th></tr></thead><tbody>'+CC.planets.map(function(p){return '<tr><td>'+p.sym+' '+p.name+'</td><td>'+pos(p.lon)+'</td><td>'+(p.house||"—")+'</td></tr>'}).join("")+
      (CC.asc!=null?'<tr><td>AC 上升</td><td>'+pos(CC.asc)+'</td><td>1</td></tr><tr><td>MC 天頂</td><td>'+pos(CC.mc)+'</td><td>10</td></tr>':"")+'</tbody></table></div>';
    html+='<section class="panel-box pad">'+explain("comp")+'<div class="grid2" style="align-items:start">'+wheel(CC,null,{label:"組合盤",lines:aspLines(ca)})+'<div>'+tab+'<p class="small muted">每顆行星取兩人位置之間較短那段弧的中點（例如 350° 與 10° 的中點是 0°）。天頂取兩人天頂的中點，上升與宮位再由組合天頂配合兩人出生地緯度的平均推得。'+(CC.asc==null?"其中一人出生時間不詳，所以沒有宮位。":"")+'</p></div></div></section>'+
      '<section class="panel-box pad"><h2 class="a2-h">組合盤內的相位</h2>'+aspTable(ca,"行星","行星",20)+'</section>';
  }
  body.innerHTML=html;
  on("a2ro","change",function(){st.other=this.value;draw(st)});
  on("a2rm2","change",function(){setOpt(st,"relMode",this.value);draw(st)});
};
})();
