/* 命盤：七政四餘、人類圖 */
(function(){
var esc=HUB.esc, DAY=86400000, YEAR=365.2422*DAY;

/* ---------- 共用：命例選單、排盤對象、流派設定、格式 ---------- */
function caseBar(key,params){
  if(typeof CASES==="undefined")return "";
  var list=CASES.list(), cur=params.case||"", self=list.filter(function(c){return c.isSelf})[0];
  var opts='<option value="">自己'+(self&&(self.nick||self.name)?"（"+esc(self.nick||self.name)+"）":"")+'</option>'+
    list.filter(function(c){return !c.isSelf}).map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===cur?" selected":"")+'>'+esc(c.nick||c.name||"未命名")+'（'+esc(c.date||"")+'）</option>'}).join("");
  return '<div class="toolbar west-casebar"><label class="small muted" for="wcs-'+key+'">排盤對象</label><select id="wcs-'+key+'" data-casesel="'+key+'">'+opts+'</select><a class="btn-text" href="#/cases">管理命例</a></div>';
}
function bindCaseBar(el){
  var s=el.querySelector("[data-casesel]");if(!s)return;
  s.addEventListener("change",function(){HUB.go("#/"+s.dataset.casesel+(s.value?"?case="+encodeURIComponent(s.value):""))});
}
function subjectOf(el,params,msg){
  var c=typeof CASES!=="undefined"?CASES.subject(params):HUB.profile();
  return c||HUB.needProfile(el,msg);
}
function who(c){
  var names=window.CITY_LIST||window.CITY_DATA||[], city=names[+c.city];
  return esc((c.nick||c.name||"")+(c.nick||c.name?"・":"")+c.date+(c.noTime?"（時間不詳）":" "+(c.time||""))+"・"+(c.gender||"")+(city?"・"+city[0]:""));
}
function loadOpts(key,def){var o={};try{o=JSON.parse(localStorage.getItem(key))||{}}catch(e){}return Object.assign({},def,o)}
function saveOpts(key,o){localStorage.setItem(key,JSON.stringify(o));if(typeof CASES!=="undefined"&&CASES.registerExport)CASES.registerExport(key)}
/* 設定面板：fields = [{k,label,options:[[value,text]]}] */
function optsPanel(id,fields,o){
  return '<details class="west-opts"><summary>流派設定</summary><div class="west-opts-grid">'+fields.map(function(f){
    return '<label class="field"><span class="lab">'+esc(f.label)+'</span><select data-opt="'+f.k+'">'+f.options.map(function(op){return '<option value="'+esc(op[0])+'"'+(String(o[f.k])===String(op[0])?" selected":"")+'>'+esc(op[1])+'</option>'}).join("")+'</select></label>'}).join("")+
    '</div><p class="small muted" style="margin:0">設定只存在這台裝置，改了會立刻重排。</p></details>';
}
function bindOpts(el,key,o){
  el.querySelectorAll("[data-opt]").forEach(function(s){s.addEventListener("change",function(){
    var v=s.value;o[s.dataset.opt]=/^-?\d+$/.test(v)?+v:v;saveOpts(key,o);HUB.route()})});
}
function dms(x){x=((x%360)+360)%360;var d=Math.floor(x), m=Math.floor((x-d)*60+1e-9);return d+"°"+(m<10?"0":"")+m+"′"}
function fmtTime(ms,iana){
  if(ms==null)return "—";
  try{return new Intl.DateTimeFormat("zh-TW",{timeZone:iana||undefined,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(ms))}
  catch(e){return new Date(ms).toISOString().slice(0,16).replace("T"," ")+" UTC"}
}
/* 點字看說明：盤上可點的元素帶 data-wi="種類:值"，lookup 回傳 {title,html} */
function wterm(kind,val,label,cls){return '<button type="button" class="west-term'+(cls?" "+cls:"")+'" data-wi="'+esc(kind+":"+val)+'">'+esc(label==null?val:label)+'</button>'}
function infoBox(id){return '<aside class="west-info" id="'+id+'" hidden aria-live="polite"></aside>'}
function bindInfo(el,boxId,lookup){
  el._wiBox=boxId;el._wiLookup=lookup;
  if(el._wiBound)return;el._wiBound=true;
  el.addEventListener("click",function(e){
    var x=e.target.closest&&e.target.closest(".west-info-x");
    if(x){var bx=x.closest(".west-info");if(bx)bx.hidden=true;return}
    var t=e.target.closest&&e.target.closest("[data-wi]"), svg=e.target.closest&&e.target.closest("svg");
    if(!el._wiLookup)return;
    var chip=e.target.closest&&e.target.closest(".west-chip"), cands=null;
    /* 手機／觸控：點盤面（svg）時，不靠瞄準小字，改列出手指附近的項目變成大按鈕 */
    if(svg&&el.contains(svg)&&!chip&&(window.matchMedia&&window.matchMedia("(pointer:coarse),(max-width:720px)").matches)){
      var px=e.clientX, py=e.clientY, list=[].slice.call(svg.querySelectorAll("[data-wi]")).map(function(n){
        var rc=n.getBoundingClientRect(), dx=Math.max(rc.left-px,0,px-rc.right), dy=Math.max(rc.top-py,0,py-rc.bottom), d=Math.sqrt(dx*dx+dy*dy);
        var big=!/^(gate|star|pal):/.test(n.getAttribute("data-wi"));
        if(!big){d=Math.hypot((rc.left+rc.right)/2-px,(rc.top+rc.bottom)/2-py)}
        return {n:n,d:d,big:big,v:n.getAttribute("data-wi")}}).filter(function(o){return o.d<=26&&!(o.big&&o.d>0)});
      var seen={};list=list.filter(function(o){if(seen[o.v])return false;seen[o.v]=1;return true});
      list.sort(function(a,b){return (a.big-b.big)||(a.d-b.d)});
      cands=list.slice(0,8);if(!cands.length)return;
      t=cands[0].n;
    }
    if(chip)t=chip;
    if(!t||!el.contains(t))return;
    var sec=t.closest("section"), box=(sec&&sec.querySelector(".west-info"))||document.getElementById(el._wiBox);if(!box)return;
    var v=t.getAttribute("data-wi"), i=v.indexOf(":"), r=el._wiLookup(v.slice(0,i),v.slice(i+1));if(!r)return;
    el.querySelectorAll("[data-wi].on").forEach(function(o){o.classList.remove("on")});
    var pickHtml="";
    if(cands){
      box._pick=cands.map(function(o){var q=o.v, j=q.indexOf(":"), rr=el._wiLookup(q.slice(0,j),q.slice(j+1));return rr?{v:q,label:rr.title.replace(/（.*?）/g,"")}:null}).filter(Boolean);
      if(box._pick.length<2)box._pick=null;
    }else if(!chip)box._pick=null;
    if(box._pick)pickHtml='<div class="west-pick" role="group" aria-label="附近的項目"><p class="west-pick-h">附近有幾個項目，點選要看的：</p>'+box._pick.map(function(o){return '<button type="button" class="west-chip'+(o.v===v?" on":"")+'" data-wi="'+esc(o.v)+'">'+esc(o.label)+'</button>'}).join("")+'</div>';
    if(!chip)t.classList.add("on");
    box.innerHTML='<button type="button" class="west-info-x" aria-label="關閉說明">×</button>'+pickHtml+'<h3>'+esc(r.title)+'</h3>'+r.html;
    box.hidden=false;
    var rc=box.getBoundingClientRect();if(rc.top<0||rc.bottom>window.innerHeight)box.scrollIntoView({behavior:"smooth",block:"nearest"});
  });
}
function loading(el,id){el.insertAdjacentHTML("beforeend",'<p class="loading" id="'+id+'">排盤中…</p>')}
function unload(id){var x=document.getElementById(id);if(x)x.remove()}

/* =====================================================================
 * 七政四餘
 * ===================================================================== */
var QZ_KEY="wanxiang.opts.qizheng";
var QZ_DEF={rahu:"north",node:"mean",zodiac:"tropical",mansion:"ancient",ming:"sun",ziqiDir:1};
var QZ_FIELDS=[
  {k:"rahu",label:"羅睺取哪個交點",options:[["north","北交（升交點，清代以後通行）"],["south","南交（降交點，宋代古說）"]]},
  {k:"node",label:"月交點",options:[["mean","平均交點（傳統）"],["true","真交點"]]},
  {k:"zodiac",label:"十二宮黃道",options:[["tropical","回歸黃道（以中氣分宮）"],["sidereal","恆星黃道（隨歲差）"]]},
  {k:"mansion",label:"宿度",options:[["ancient","古度（不等分，漢書律曆志）"],["equal","等分（每宿 12.86°）"]]},
  {k:"ming",label:"命宮求法",options:[["sun","太陽加時，順數至卯（通行）"],["asc","取上升點所在宮"]]},
  {k:"ziqiDir",label:"紫氣方向",options:[["1","順行（炁孛順行）"],["-1","逆行"]]}
];
var QZ_COLOR={日:"#F1D58E",月:"#E8E2CF",金:"#DCD6C4",木:"#62C6A2",水:"#5B8FE0",火:"#D9644B",土:"#C9A15A",羅:"#E3A04A",計:"#A58BD6",孛:"#7FB3D5",炁:"#C77DBA"};
var QZ_PLAIN={
  sun:"光明、名望與父親形象，代表你想被看見的那一面。",moon:"情感、家庭與母親形象，影響安全感與人緣。",
  venus:"美感、享受與人際和諧，也和財物、感情有關。",jupiter:"成長、福氣與貴人，代表擴張、學習與信念。",
  mercury:"思考、口才與應變，影響學習與文書。",mars:"行動力、衝勁與競爭，用得好是魄力，用不好是急躁。",
  saturn:"穩定、責任與耐力，也代表壓力與延遲，越磨越穩。",rahu:"突發而強烈的慾望與變動，吉凶看配置，常帶來大起大落。",
  ketu:"隱晦、壓抑與意外，也主專研、獨處與與眾不同。",yuebei:"波折、反覆與口舌，也代表敢於打破常規。",ziqi:"福澤、貴氣與好名聲，傳統視為吉曜。"
};
var PALACE_PLAIN={命宮:"個性、體質與一生的基調",財帛:"賺錢與用錢的方式",兄弟:"手足、同輩與朋友",田宅:"房產、家庭與居住環境",男女:"子女、晚輩與創作",
  奴僕:"部屬、合作夥伴與人脈",夫妻:"婚姻與伴侶",疾厄:"健康與身體的弱點",遷移:"外出、變動與在外的際遇",官祿:"事業與社會地位",福德:"福氣、心境與精神享受",相貌:"外表、氣質與給人的印象"};

function qzWheel(R){
  var cx=260, cy=260, r0=250, r1=222, r2=170, r3=96;
  function th(L){return (405-L)*Math.PI/180}
  function pt(L,r){var a=th(L);return [(cx+r*Math.cos(a)).toFixed(1),(cy+r*Math.sin(a)).toFixed(1)]}
  var s='<svg viewBox="0 0 520 520" role="img" aria-label="七政四餘命盤"><circle cx="'+cx+'" cy="'+cy+'" r="'+r0+'" fill="rgba(14,20,42,.6)" stroke="var(--gold)"/>'+
    '<circle cx="'+cx+'" cy="'+cy+'" r="'+r1+'" fill="none" stroke="var(--line-gold)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r2+'" fill="none" stroke="var(--line-gold)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r3+'" fill="rgba(5,7,15,.5)" stroke="var(--line)"/>';
  /* 二十八宿（外圈） */
  R.mansions.forEach(function(m){
    var a=pt(m.start,r0), b=pt(m.start,r1), mid=pt(m.start+m.width/2,(r0+r1)/2);
    s+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="var(--line-gold)"/>';
    if(m.width>=3.5)s+='<text x="'+mid[0]+'" y="'+(+mid[1]+5)+'" text-anchor="middle" font-size="'+(m.width<6?11:13)+'" fill="var(--gold)">'+m.n+'</text>';
    else{var o=pt(m.start+m.width/2,r0+9);s+='<text x="'+o[0]+'" y="'+(+o[1]+4)+'" text-anchor="middle" font-size="10" fill="var(--gold)">'+m.n+'</text>'}
  });
  /* 十二宮（中圈） */
  R.palaces.forEach(function(p){
    var st=p.start, a=pt(st,r1), b=pt(st,r3), m1=pt(st+15,r1-14), m2=pt(st+15,r1-29), m3=pt(st+15,r1-43), ming=p.name==="命宮";
    s+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="var(--line)"/>'+
      '<text x="'+m1[0]+'" y="'+(+m1[1]+5)+'" text-anchor="middle" font-size="15" fill="'+(ming?"var(--gold-bright)":"var(--ink)")+'">'+p.zhi+'</text>'+
      '<text x="'+m2[0]+'" y="'+(+m2[1]+4)+'" text-anchor="middle" font-size="10.5" fill="var(--muted)">'+p.sign.n+'</text>'+
      '<text x="'+m3[0]+'" y="'+(+m3[1]+4)+'" text-anchor="middle" font-size="11.5" fill="'+(ming?"var(--gold-bright)":"var(--faint)")+'" data-wi="pal:'+p.name+'">'+p.name+'</text>';
  });
  /* 十一曜（內圈，避免重疊分三層） */
  var placed=[], levels=[152,132,112];
  R.stars.slice().sort(function(a,b){return a.L-b.L}).forEach(function(x){
    var lv=0;while(lv<2&&placed.some(function(p){return p.lv===lv&&Math.abs(((x.L-p.L+540)%360)-180)<9}))lv++;
    placed.push({L:x.L,lv:lv});
    var p=pt(x.L,levels[lv]), t=pt(x.L,r2-2), t2=pt(x.L,r2-8);
    s+='<line x1="'+t[0]+'" y1="'+t[1]+'" x2="'+t2[0]+'" y2="'+t2[1]+'" stroke="'+QZ_COLOR[x.short]+'" stroke-width="2"/>'+
      '<text x="'+p[0]+'" y="'+(+p[1]+6)+'" text-anchor="middle" font-size="17" fill="'+QZ_COLOR[x.short]+'" data-wi="star:'+x.k+'"'+(["rahu","ketu","yuebei","ziqi"].indexOf(x.k)>=0?' font-style="italic"':"")+'>'+x.short+(x.retro&&["rahu","ketu"].indexOf(x.k)<0?'<tspan font-size="9" dx="1">逆</tspan>':"")+'</text>';
  });
  if(R.ascL!=null){var A1=pt(R.ascL,r0+2),A2=pt(R.ascL,r3);s+='<line x1="'+A1[0]+'" y1="'+A1[1]+'" x2="'+A2[0]+'" y2="'+A2[1]+'" stroke="var(--cinnabar)" stroke-dasharray="4 3"/>'}
  var mp=R.palaces[0];
  s+='<text x="'+cx+'" y="'+(cy-14)+'" text-anchor="middle" font-size="13" fill="var(--muted)">命宮</text><text x="'+cx+'" y="'+(cy+12)+'" text-anchor="middle" font-size="24" fill="var(--gold-bright)">'+mp.zhi+'・'+mp.sign.n+'</text>'+
    '<text x="'+cx+'" y="'+(cy+34)+'" text-anchor="middle" font-size="11.5" fill="var(--faint)">'+(R.zodiac==="sidereal"?"恆星黃道":"回歸黃道")+'・'+(R.mansionMode==="equal"?"等分宿度":"古度")+'</text></svg>';
  return s;
}

HUB.register("qizheng",{title:"七政四餘",cat:"chart",icon:"曜",isNew:true,desc:"日月五星加四餘，二十八宿、十二宮與洞微大限",render:async function(el,params){
  el.innerHTML=HUB.pageHead("七政四餘","以出生時刻的日、月、金、木、水、火、土（七政）和羅睺、計都、月孛、紫氣（四餘）排盤，配上二十八宿與十二宮，看命宮與洞微大限。七政位置由 astronomy-engine 計算。","chart")+caseBar("qizheng",params);
  bindCaseBar(el);
  var c=subjectOf(el,params,"七政四餘需要出生日期、時間與出生地。");if(!c)return;
  loading(el,"qzL");
  var n=await HUB.normalized(c);await HUB.need([HUB.DATA_FILES.astronomy]);
  var o=loadOpts(QZ_KEY,QZ_DEF), R=FT.qizheng.chart(n,o);
  unload("qzL");
  var Y=365.2422, age=(Date.now()-n.utcMs)/DAY/Y, cur=R.dongwei.filter(function(d){return age>=d.from&&age<d.to})[0];
  var ming=R.palaces[0], sun=R.stars[0];
  var kv='<div class="kv"><div><span class="lab">命宮</span><b>'+ming.zhi+'宮・'+ming.sign.n+'</b></div>'+
    '<div><span class="lab">出生時辰</span><b>'+R.hourZhi+'時</b></div>'+
    '<div><span class="lab">太陽</span><b>'+sun.zhi+'宮 '+dms(sun.deg)+'</b></div>'+
    '<div><span class="lab">命度（上升點）</span><b>'+(R.ascMansion?R.ascMansion.n+"宿 "+R.ascMansion.deg.toFixed(1)+"°":"時間不詳")+'</b></div>'+
    '<div><span class="lab">目前大限</span><b>'+(cur?cur.palace+"（"+cur.zhi+"宮）":"已過百六大限")+'</b></div></div>';
  var starRows=R.stars.map(function(x){
    return '<tr><td><b style="color:'+QZ_COLOR[x.short]+'">'+x.short+'</b> '+wterm("star",x.k,x.n)+'</td><td>'+x.zhi+'宮・'+x.sign.n+'</td><td class="num">'+dms(x.deg)+'</td><td>'+x.mansion.n+'宿 '+x.mansion.deg.toFixed(1)+'°<span class="small muted">（'+x.mansion.gu.toFixed(1)+' 古度）</span></td><td>'+(x.retro?'<span style="color:var(--cinnabar)">逆</span>':"順")+'</td></tr>'}).join("");
  var palRows=R.palaces.map(function(p){var L=p.limit;
    return '<tr'+(p.name==="命宮"?' class="hl"':"")+'><td>'+wterm("pal",p.name)+'</td><td>'+p.zhi+'宮・'+p.sign.n+'<span class="small muted">（'+p.sign.ci+'，宮主'+p.sign.lord+'）</span></td><td>'+(p.stars.map(function(s){return '<span style="color:'+QZ_COLOR[s.short]+'">'+s.n+'</span>'}).join("、")||'<span class="muted">—</span>')+'</td><td class="num">'+(L?L.from.toFixed(1)+"–"+L.to.toFixed(1):"")+'</td><td class="num">'+(L?Math.floor(L.fromYear):"")+'</td></tr>'}).join("");
  var mingStars=ming.stars.length?ming.stars:[];
  var plain='<p class="read" style="margin:4px 0">命宮在<b>'+ming.zhi+'宮（'+ming.sign.n+'）</b>，宮主是'+ming.sign.lord+'。'+(mingStars.length?"命宮裡有"+mingStars.map(function(s){return s.n}).join("、")+"：":"命宮沒有星曜進駐，傳統會看宮主星與對宮（遷移）的星來論。")+'</p>'+
    mingStars.map(function(s){return '<p class="read" style="margin:4px 0"><b>'+s.n+'</b>：'+QZ_PLAIN[s.k]+'</p>'}).join("")+
    (cur?'<p class="read" style="margin:8px 0 4px">現在大約 '+Math.floor(age)+' 歲，走<b>'+cur.palace+'大限</b>（'+cur.from.toFixed(1)+'–'+cur.to.toFixed(1)+' 歲），這段時間的重點是「'+PALACE_PLAIN[cur.palace]+'」。'+(R.palaces.filter(function(p){return p.name===cur.palace})[0].stars.length?"宮內有"+R.palaces.filter(function(p){return p.name===cur.palace})[0].stars.map(function(s){return s.n}).join("、")+"，會帶出這些星曜的色彩。":"宮內沒有星曜，看宮主星的狀態。")+'</p>':"");
  var notes='<details class="west-notes"><summary>算法與出處</summary><ul class="small muted">'+
    '<li>七政：astronomy-engine 計算的地心視黃經；羅睺、計都：月交點（平均交點用 Meeus《天文算法》公式，也可改真交點）。羅睺取北交是清代以後通行說法，宋代沈括等古說相反，可在設定切換。</li>'+
    '<li>月孛：月球平均遠地點（Meeus 平均近地點＋180°），約 8.85 年一周。</li>'+
    '<li>紫氣：古書說它「起於閏法，約二十八年而周天」（趙友欽《革象新書》），本身不是天體。本站用平均運動：週期 28 恆星年（10227.18 日），曆元 1975-03-13 16:00（世界時）位於黃經 230.5°。這個曆元取自網路公開的排盤程式參數，古籍沒有記載，僅供參考。</li>'+
    '<li>二十八宿古度：出自《漢書·律曆志下》（角十二、亢九…軫十七，共 365 度，另依四分曆加斗分 ¼ 度）。以角宿距星角宿一（Spica）的黃經當角宿起點，把 365¼ 古度按比例換成 360°；原本是赤道度數，直接套到黃道屬近似。宿是跟著恆星走的，已含歲差。</li>'+
    '<li>十二宮：回歸黃道以中氣分宮（清代《時憲曆》以後通行）；恆星黃道以角宿一定在辰宮 0°，與印度 Lahiri 制相近。</li>'+
    '<li>命宮：把出生時辰加在太陽所在宮，順數到卯，卯所落的宮就是命宮（時辰用'+(n.noTime?"正午（時間不詳）":c.solar===false?"出生地標準時間":"真太陽時")+'）。也可改用上升點所在宮。</li>'+
    '<li>洞微大限：從出生往回數到太陽交入本宮（中氣）的時刻，三日折一年，再加十年，就是命宮管的年數；之後依序相貌十年、福德十一、官祿十五、遷移八、疾厄七、夫妻十一、奴僕、男女、田宅各四年半、兄弟五、財帛五，共約百年零六個月。表上的歲數是實足年齡。</li>'+
    '</ul></details>';
  el.insertAdjacentHTML("beforeend",
    '<section class="panel-box pad"><p class="small muted" style="margin:0 0 8px">'+who(c)+'　'+esc(n.note)+'</p>'+optsPanel("qz",QZ_FIELDS,o)+
    '<p class="small muted" style="margin:0 0 6px">點盤上或表格裡的星曜、宮名可以看說明。</p>'+
    '<div class="grid2 qz-top"><div class="wheel qz-wheel">'+qzWheel(R)+'</div><div>'+kv+infoBox("qzInfo")+'<h2 class="west-h2">白話解讀</h2>'+plain+'</div></div></section>'+
    '<section class="panel-box pad"><h2 class="west-h2">十一曜位置</h2><div class="tscroll"><table><thead><tr><th>星曜</th><th>宮</th><th>宮內度數</th><th>宿度</th><th>順逆</th></tr></thead><tbody>'+starRows+'</tbody></table></div>'+
    '<div class="qz-plain">'+R.stars.map(function(x){return '<p class="small"><b style="color:'+QZ_COLOR[x.short]+'">'+x.n+'</b>　'+QZ_PLAIN[x.k]+'</p>'}).join("")+'</div>'+infoBox("qzInfoS")+'</section>'+
    '<section class="panel-box pad"><h2 class="west-h2">十二宮與洞微大限</h2><div class="tscroll"><table class="qz-pal"><thead><tr><th>宮名</th><th>地支宮</th><th>宮內星曜</th><th>大限（歲）</th><th>起始年</th></tr></thead><tbody>'+palRows+'</tbody></table></div>'+
    '<p class="small muted">命宮管 '+R.dongwei[0].years.toFixed(1)+' 年（出生距太陽交入本宮 '+R.daysSinceIngress.toFixed(1)+' 天）。大限依序：'+R.dongwei.map(function(d){return d.palace}).join("→")+'。</p>'+infoBox("qzInfoP")+notes+'</section>');
  bindOpts(el,QZ_KEY,o);
  bindInfo(el,"qzInfo",function(kind,v){
    if(kind==="star"){var s=R.stars.filter(function(x){return x.k===v})[0];if(!s)return null;
      var inPal=R.palaces.filter(function(p){return p.stars.indexOf(s)>=0||p.stars.some(function(y){return y.k===s.k})})[0];
      return {title:s.n+(["rahu","ketu","yuebei","ziqi"].indexOf(s.k)>=0?"（四餘）":"（七政）"),
        html:'<p class="read" style="margin:4px 0">'+esc(QZ_PLAIN[s.k]||"")+'</p><p class="small" style="margin:4px 0">位置：'+esc(s.zhi+"宮・"+s.sign.n+" "+dms(s.deg))+'，'+esc(s.mansion.n)+'宿 '+s.mansion.deg.toFixed(1)+'°'+(inPal?'，落在'+esc(inPal.name):"")+(s.retro?"，逆行":"")+'。</p>'};
    }
    if(kind==="pal"){var p=R.palaces.filter(function(x){return x.name===v})[0];if(!p)return null;var L=p.limit;
      return {title:p.name+"（"+p.zhi+"宮・"+p.sign.n+"）",
        html:'<p class="read" style="margin:4px 0">這一宮看「'+esc(PALACE_PLAIN[p.name]||"")+'」。宮主星是'+esc(p.sign.lord)+'。</p>'+
          '<p class="small" style="margin:4px 0">宮內星曜：'+(p.stars.length?esc(p.stars.map(function(x){return x.n}).join("、")):"無（看宮主星與對宮）")+(L?'；洞微大限 '+L.from.toFixed(1)+'–'+L.to.toFixed(1)+' 歲（約 '+Math.floor(L.fromYear)+' 年起）':"")+'。</p>'};
    }
    return null;
  });
}});

/* =====================================================================
 * 人類圖
 * ===================================================================== */
var HD_KEY="wanxiang.opts.hd", HD_DEF={node:"true"};
var HD_FIELDS=[{k:"node",label:"月交點",options:[["true","真交點（多數軟體預設）"],["mean","平均交點"]]}];
/* 人體圖座標（viewBox 0 0 360 620） */
var HD_SHAPES={
  head:{poly:"180,18 138,88 222,88",fill:"#F2D16B"},ajna:{poly:"138,108 222,108 180,178",fill:"#7CC47F"},
  throat:{rect:[145,200,70,65],fill:"#C79A6B"},g:{poly:"180,287 228,335 180,383 132,335",fill:"#F2D16B"},
  heart:{poly:"238,392 292,366 292,418",fill:"#E06666"},sacral:{rect:[145,440,70,65],fill:"#E06666"},
  root:{rect:[145,540,70,65],fill:"#C79A6B"},spleen:{poly:"20,400 20,520 100,460",fill:"#C79A6B"},solar:{poly:"340,400 340,520 260,460",fill:"#C79A6B"}
};
var GP={64:[155,80],61:[180,80],63:[205,80],47:[155,116],24:[180,116],4:[205,116],17:[158,140],43:[180,166],11:[202,140],
  62:[157,208],23:[180,208],56:[203,208],16:[152,218],20:[152,242],35:[208,214],12:[208,232],45:[208,252],31:[160,257],8:[180,257],33:[200,257],
  1:[180,297],7:[163,312],13:[197,312],10:[142,335],25:[218,335],15:[163,358],2:[180,373],46:[197,358],
  21:[280,376],51:[250,389],26:[260,403],40:[282,407],
  5:[160,448],14:[180,448],29:[200,448],34:[152,458],27:[152,486],59:[208,476],42:[160,497],3:[180,497],9:[200,497],
  53:[160,548],60:[180,548],52:[200,548],54:[152,558],38:[152,575],58:[152,593],19:[208,558],39:[208,575],41:[208,593],
  48:[36,413],57:[53,426],44:[70,439],50:[87,452],32:[80,474],28:[57,491],18:[35,507],
  36:[324,413],22:[307,426],37:[290,439],6:[273,452],49:[280,474],55:[303,491],30:[325,507]};
var HD_P="#1E1E1E", HD_D="#C8372D", HD_T="#2E8B57";
/* act：{gate:{p,d,t}}；defined：{center:true}；hi：要特別標出的通道 key */
function hdBody(act,defined,hi,label){
  var HD=FT.humandesign, s='<svg viewBox="0 0 360 620" role="img" aria-label="'+esc(label||"人體圖")+'">';
  function seg(x1,y1,x2,y2,a,isHi){
    var w=isHi?8:6;
    if(!a||!(a.p||a.d||a.t))return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#DDD6C6" stroke-width="5"/>';
    var out="";
    if(a.d&&a.p)out+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+HD_D+'" stroke-width="'+w+'"/><line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+HD_P+'" stroke-width="'+w+'" stroke-dasharray="5 5"/>';
    else if(a.p||a.d)out+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+(a.p?HD_P:HD_D)+'" stroke-width="'+w+'"/>';
    if(a.t&&!(a.p||a.d))out+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+HD_T+'" stroke-width="'+w+'"/>';
    else if(a.t)out+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+HD_T+'" stroke-width="2"/>';
    return out;
  }
  HD.CHANNELS.forEach(function(c){
    var A=GP[c.a], B=GP[c.b], mx=(A[0]+B[0])/2, my=(A[1]+B[1])/2, isHi=hi&&hi[c.key];
    if(isHi)s+='<line x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'" stroke="#F1C232" stroke-width="13" stroke-linecap="round" opacity=".7"/>';
    s+=seg(A[0],A[1],mx,my,act[c.a],isHi)+seg(mx,my,B[0],B[1],act[c.b],isHi);
  });
  Object.keys(HD_SHAPES).forEach(function(k){
    var sh=HD_SHAPES[k], f=defined[k]?sh.fill:"#FFFFFF", st='fill="'+f+'" stroke="#8A8270" stroke-width="1.5" data-wi="center:'+k+'"';
    s+=sh.rect?'<rect x="'+sh.rect[0]+'" y="'+sh.rect[1]+'" width="'+sh.rect[2]+'" height="'+sh.rect[3]+'" rx="6" '+st+'><title>'+esc(HD.centerName(k))+(defined[k]?"（有定義）":"（開放）")+'</title></rect>':
      '<polygon points="'+sh.poly+'" stroke-linejoin="round" '+st+'><title>'+esc(HD.centerName(k))+(defined[k]?"（有定義）":"（開放）")+'</title></polygon>';
  });
  Object.keys(GP).forEach(function(gk){
    var p=GP[gk], a=act[gk], on=a&&(a.p||a.d||a.t), col=!on?"#FFFFFF":a.p&&a.d?"url(#hdpd)":a.p?HD_P:a.d?HD_D:HD_T;
    s+='<g class="hd-gp" data-wi="gate:'+gk+'"><circle cx="'+p[0]+'" cy="'+p[1]+'" r="7.5" fill="'+col+'" stroke="'+(on?"none":"#A39B88")+'" stroke-width="1"/><text x="'+p[0]+'" y="'+(p[1]+3)+'" text-anchor="middle" font-size="8" font-family="IBM Plex Mono,monospace" fill="'+(on?"#FFF":"#6B6455")+'">'+gk+'</text></g>';
  });
  s+='<defs><linearGradient id="hdpd" x1="0" x2="1" y1="0" y2="0"><stop offset="50%" stop-color="'+HD_D+'"/><stop offset="50%" stop-color="'+HD_P+'"/></linearGradient></defs>';
  return s+'</svg>';
}
function hdList(list,side){
  return '<ul class="hd-list hd-'+side+'">'+list.map(function(x){return '<li><span class="sym">'+x.s+'</span><span class="nm">'+x.n+'</span><b>'+wterm("gate",x.gate,x.gate+"."+x.line)+'</b></li>'}).join("")+'</ul>';
}
/* 解說資料（HUB.data("hd")）的寬鬆查找：陣列或物件都可，鍵可能是英文或中文。
 * hd.js 的約定鍵排在最前：類型 Manifestor／Generator／ManifestingGenerator／Projector／Reflector；
 * 權威 Emotional／Sacral／Splenic／EgoManifested／EgoProjected／SelfProjected／Environment／Lunar；
 * 定義 single／split／triple／quad／none；中心 Head／Ajna／Throat／G／Heart／Spleen／SolarPlexus／Sacral／Root。 */
var HD_ALIAS={
  manifestor:["Manifestor","manifestor","顯示者"],generator:["Generator","generator","生產者"],mg:["ManifestingGenerator","mg","manifesting-generator","manifestingGenerator","Manifesting Generator","顯示生產者"],
  projector:["Projector","projector","投射者"],reflector:["Reflector","reflector","反映者"],
  emotional:["Emotional","emotional","情緒權威"],sacral:["Sacral","sacral","薦骨權威"],splenic:["Splenic","splenic","直覺權威"],
  egoManifested:["EgoManifested","egoManifested","ego-manifested"],egoProjected:["EgoProjected","egoProjected","ego-projected"],
  selfProjected:["SelfProjected","selfProjected","self-projected","自我投射權威"],mental:["Environment","mental","environmental","環境權威"],lunar:["Lunar","lunar","月亮週期"],
  1:["single","1","一分人"],2:["split","2","二分人"],3:["triple","3","triple-split","三分人"],4:["quad","4","quadruple","四分人"],0:["none","0","無定義"]
};
var HD_CENTER_KEY={head:"Head",ajna:"Ajna",throat:"Throat",g:"G",heart:"Heart",sacral:"Sacral",spleen:"Spleen",solar:"SolarPlexus",root:"Root"};
function textOf(x){if(!x)return null;if(typeof x==="string")return x;return x.body||x.text||x.plain||x.desc||x.summary||null}
function hdFind(D,group,keys){
  if(!D||!D[group]||typeof D[group]!=="object")return null;var g=D[group];
  for(var i=0;i<keys.length;i++){var k=keys[i];
    if(Array.isArray(g)){var hit=g.filter(function(x){return x&&[x.key,x.id,x.k,x.name,x.zh,x.no,x.type].some(function(v){return v!=null&&String(v)===String(k)})})[0];if(hit)return hit}
    else if(g[k]!=null)return g[k];
  }
  return null;
}
function hdPara(title,obj,fallbackName){
  var t=textOf(obj);
  return '<div class="hd-read"><h3>'+esc(title)+'</h3>'+(t?'<p class="read">'+esc(t)+'</p>':'<p class="small muted">'+esc(fallbackName?fallbackName+"：":"")+'解說準備中。</p>')+'</div>';
}

HUB.register("humandesign",{title:"人類圖",cat:"chart",icon:"◈",isNew:true,desc:"類型、內在權威、人生角色、通道與流日行運",render:async function(el,params){
  el.innerHTML=HUB.pageHead("人類圖","用出生時刻（個性）與太陽回推 88° 的時刻（設計）兩組行星位置，找出 64 個閘門、36 條通道與 9 個中心的定義，判斷類型、內在權威與人生角色。行星位置由 astronomy-engine 計算。","chart")+caseBar("humandesign",params);
  bindCaseBar(el);
  var c=subjectOf(el,params,"人類圖需要出生日期、時間與出生地。");if(!c)return;
  loading(el,"hdL");
  var dataP=HUB.data("hd");
  var n=await HUB.normalized(c);await HUB.need([HUB.DATA_FILES.astronomy]);
  var HD=FT.humandesign, o=loadOpts(HD_KEY,HD_DEF), R=HD.chart(n.utcMs,o), an=R.analysis, D=await dataP;
  unload("hdL");
  var ti=an.typeInfo, tz=n.iana;
  var kv='<div class="kv"><div><span class="lab">類型</span><b>'+ti.n+'</b></div><div><span class="lab">策略</span><b>'+ti.strategy+'</b></div>'+
    '<div><span class="lab">內在權威</span><b>'+an.authorityName+'</b></div><div><span class="lab">人生角色</span><b>'+R.profile.key+'</b><span class="small muted"> '+R.profile.name+'</span></div>'+
    '<div><span class="lab">定義</span><b>'+an.definitionName+'</b></div><div><span class="lab">輪迴交叉</span><b>'+R.cross.angleName+'</b><span class="small muted"> '+R.cross.label+'</span></div>'+
    '<div><span class="lab">成功的感覺／偏離時</span><b>'+ti.signature+'／'+ti.notSelf+'</b></div></div>';
  var gateName=function(gn){var x=hdFind(D,"gates",[gn]);return x&&x.zh?x.zh:""};
  var chRows=an.channels.map(function(ch){var x=hdFind(D,"channels",[ch.key,ch.b+"-"+ch.a]);
    return '<tr><td class="num">'+wterm("channel",ch.key)+'</td><td>'+esc(x&&x.zh||"")+'</td><td>'+HD.centerName(ch.ca).replace(/（.*）/,"")+'－'+HD.centerName(ch.cb).replace(/（.*）/,"")+'</td></tr>'}).join("")||'<tr><td colspan="3" class="muted">沒有完整的通道（反映者）。</td></tr>';
  var centers=HD.CENTERS.map(function(ce){return wterm("center",ce.k,ce.short+(an.defined[ce.k]?"・定義":"・開放"),"tag"+(an.defined[ce.k]?" on":""))}).join(" ");
  var noTimeWarn=n.noTime?'<p class="notice">出生時間不詳，已用正午排盤。月亮一天會跨好幾個閘門，人生角色與類型都可能不準。</p>':"";
  /* 解說 */
  var reads=hdPara("類型："+ti.n,hdFind(D,"types",HD_ALIAS[an.type]),ti.n)+
    hdPara("內在權威："+an.authorityName,hdFind(D,"authorities",HD_ALIAS[an.authority]),an.authorityName)+
    hdPara("人生角色："+R.profile.key,hdFind(D,"profiles",[R.profile.key,R.profile.p+"-"+R.profile.d]),R.profile.name)+
    hdPara("定義："+an.definitionName,hdFind(D,"definition",HD_ALIAS[an.definition]),an.definitionName);
  /* 中心解說：hd.js 的 centers 以 Head／SolarPlexus… 為鍵，各附 defined／undefined 兩段 */
  reads+='<div class="hd-read"><h3>九個中心</h3>'+HD.CENTERS.map(function(ce){
    var x=hdFind(D,"centers",[HD_CENTER_KEY[ce.k],ce.k]), t=x?(an.defined[ce.k]?x.defined:x.undefined):null;
    return '<p class="read" style="margin:4px 0"><b>'+esc(ce.short)+(an.defined[ce.k]?"（有定義）":"（開放）")+'</b>：'+(t?esc(t):'<span class="small muted">解說準備中。</span>')+'</p>'}).join("")+'</div>';
  /* 輪迴交叉：hd.js 目前只有一段通論文字（字串）；若日後改成依閘門組合的表，再逐筆查 */
  var crossTxt=D&&typeof D.crosses==="string"?D.crosses:hdFind(D,"crosses",[R.cross.gates.join("/"),R.cross.label,R.cross.angle+"-"+R.cross.gates[0]]);
  var actGates=R.gates.slice().sort(function(a,b){return a-b}).map(function(gn){var a=R.activations[gn];return wterm("gate",gn,gn+(gateName(gn)?" "+gateName(gn):""),"hd-g "+(a.p&&a.d?"pd":a.p?"p":"d"))}).join("");
  el.insertAdjacentHTML("beforeend",
    '<section class="panel-box pad"><p class="small muted" style="margin:0 0 8px">'+who(c)+'　'+esc(n.note)+'</p>'+noTimeWarn+optsPanel("hd",HD_FIELDS,o)+kv+
    '<div class="hd-card"><div class="hd-col"><h3 style="color:'+HD_D+'">設計（紅）</h3><p class="small">'+fmtTime(R.designMs,tz)+'</p>'+hdList(R.design,"d")+'</div>'+
    '<div class="hd-body">'+hdBody(R.activations,an.defined,null,"本命人體圖")+'</div>'+
    '<div class="hd-col"><h3 style="color:'+HD_P+'">個性（黑）</h3><p class="small">'+fmtTime(R.ms,tz)+'</p>'+hdList(R.personality,"p")+'</div></div>'+
    '<p class="small muted">中心有顏色＝有定義（穩定的能量），白色＝開放（容易受環境影響）。閘門黑色來自個性（意識層面），紅色來自設計（身體、潛意識），半黑半紅兩邊都有。時間依出生地時區顯示。點圖上的閘門、中心，或下方的通道、閘門編號可以看說明。</p>'+infoBox("hdInfo")+'</section>'+
    '<div class="grid2"><section class="panel-box pad"><h2 class="west-h2">通道（'+an.channels.length+' 條）</h2><div class="tscroll"><table><tbody>'+chRows+'</tbody></table></div>'+
    '<h2 class="west-h2">九個中心</h2><p>'+centers+'</p><h2 class="west-h2">啟動的閘門</h2><div class="hd-gates">'+actGates+'</div>'+
    '<h2 class="west-h2">輪迴交叉</h2><p>'+R.cross.angleName+'：個性太陽 '+R.cross.gates[0]+'、個性地球 '+R.cross.gates[1]+'、設計太陽 '+R.cross.gates[2]+'、設計地球 '+R.cross.gates[3]+'</p>'+
    (textOf(crossTxt)?'<p class="read">'+esc(textOf(crossTxt))+'</p>':'<p class="small muted">交叉名稱與解說準備中，先列出四個閘門與角度類型。</p>')+infoBox("hdInfoC")+'</section>'+
    '<section class="panel-box pad"><h2 class="west-h2">白話解讀</h2>'+reads+(D&&textOf(D.intro)?'<p class="small muted">'+esc(textOf(D.intro))+'</p>':"")+'</section></div>'+
    '<section class="panel-box pad" id="hdTime"><h2 class="west-h2">時間層</h2>'+
    '<div class="toolbar"><label class="small muted" for="hdDay">流日</label><input type="date" id="hdDay"><button class="btn-line" id="hdToday" type="button">今天</button>'+
    '<label class="small muted" for="hdYear" style="margin-left:12px">太陽回歸年份</label><input type="number" id="hdYear" min="1900" max="2100" style="width:90px"></div><div id="hdTimeOut"></div>'+infoBox("hdInfoT")+'</section>'+
    '<section class="panel-box pad"><details class="west-notes"><summary>算法與出處</summary><ul class="small muted">'+
    '<li>閘門輪：41 號閘門起於水瓶 2°00′00″（回歸黃經 302°），每個閘門 5°37′30″、每爻 0°56′15″，依通行的 64 閘門順序繞黃道一圈。</li>'+
    '<li>設計時刻：從出生往前找太陽黃經少 88° 的時刻（二分搜尋到秒），本盤的設計時刻在出生前 '+((R.ms-R.designMs)/DAY).toFixed(2)+' 天。</li>'+
    '<li>13 個天體：太陽、地球（太陽對面）、月亮、南北交點（預設真交點，可改平均交點）、水金火木土、天王、海王、冥王。</li>'+
    '<li>類型：沒有任何定義＝反映者；薦骨有定義時，有動力中心連到喉嚨＝顯示生產者，否則生產者；薦骨開放時，意志力、情緒或根部連到喉嚨＝顯示者，否則投射者。</li>'+
    '<li>權威順序：情緒 → 薦骨 → 直覺（脾）→ 意志力 → 自我投射（G）→ 環境；反映者看月亮週期。輪迴交叉角度依人生角色：1/3～4/6 右角度、4/1 並列、5/1～6/3 左角度。</li>'+
    '<li>凱龍星不在星曆元件內，用公開的軌道根數以二體軌道估算，回歸日期可能差幾個月。</li></ul></details></section>');
  bindOpts(el,HD_KEY,o);
  var NO_TXT='<p class="small muted" style="margin:4px 0">解說準備中。</p>';
  function cname(k){return HD.centerName(k).replace(/（.*）/,"")}
  bindInfo(el,"hdInfo",function(kind,v){
    if(kind==="gate"){var g=+v, x=hdFind(D,"gates",[g]), ce=HD.CENTERS.filter(function(c){return c.gates.indexOf(g)>=0})[0];
      var who2=R.personality.filter(function(p){return p.gate===g}).map(function(p){return "個性"+p.n+" "+g+"."+p.line})
        .concat(R.design.filter(function(p){return p.gate===g}).map(function(p){return "設計"+p.n+" "+g+"."+p.line}));
      var chs=HD.CHANNELS.filter(function(c){return c.a===g||c.b===g}).map(function(c){return c.key+(an.channels.some(function(y){return y.key===c.key})?"（已接通）":"")});
      return {title:"閘門 "+g+(x&&x.zh?"・"+x.zh:"")+(x&&x.hex?"（"+x.hex+"卦）":""),
        html:(x&&x.body?'<p class="read" style="margin:4px 0">'+esc(x.body)+'</p>':NO_TXT)+
          '<p class="small" style="margin:4px 0">所屬中心：'+esc(ce?cname(ce.k):"—")+'；相連通道：'+esc(chs.join("、")||"—")+'。</p>'+
          '<p class="small" style="margin:4px 0">本命：'+esc(who2.length?who2.join("、"):"沒有啟動這個閘門")+'。</p>'};
    }
    if(kind==="channel"){var ch=HD.CHANNELS.filter(function(c){return c.key===v})[0];if(!ch)return null;var y=hdFind(D,"channels",[ch.key,ch.b+"-"+ch.a]);
      return {title:"通道 "+ch.key+(y&&y.zh?"・"+y.zh:""),
        html:(y&&y.body?'<p class="read" style="margin:4px 0">'+esc(y.body)+'</p>':NO_TXT)+
          '<p class="small" style="margin:4px 0">連接'+esc(cname(ch.ca))+'與'+esc(cname(ch.cb))+'（閘門 '+ch.a+' 與 '+ch.b+'）'+(an.channels.some(function(z){return z.key===ch.key})?"，本命已接通":"，本命沒有接通")+'。</p>'};
    }
    if(kind==="center"){var c0=HD.CENTERS.filter(function(c){return c.k===v})[0];if(!c0)return null;var cx=hdFind(D,"centers",[HD_CENTER_KEY[v],v]), def=!!an.defined[v];
      var t=cx?(def?cx.defined:cx.undefined):null;
      return {title:cname(v)+(def?"（有定義）":"（開放）"),
        html:(cx&&cx.role?'<p class="small" style="margin:4px 0">主題：'+esc(cx.role)+'</p>':"")+(t?'<p class="read" style="margin:4px 0">'+esc(t)+'</p>':NO_TXT)+
          '<p class="small" style="margin:4px 0">閘門：'+esc(c0.gates.join("、"))+'</p>'};
    }
    return null;
  });
  /* 時間層 */
  var dayIn=document.getElementById("hdDay"), yrIn=document.getElementById("hdYear"), out=document.getElementById("hdTimeOut");
  var now=new Date(), pad=function(x){return (x<10?"0":"")+x};
  dayIn.value=now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());yrIn.value=now.getFullYear();
  var cyc=HD.cycles(R.ms,o);
  function draw(){
    var dv=dayIn.value.split("-").map(Number), isToday=dayIn.value===now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());
    var tms=isToday?Date.now():Date.UTC(dv[0],dv[1]-1,dv[2],4,0); /* 非今天取台灣中午 */
    if(!isFinite(tms)||dv.length<3||dv.some(isNaN)){out.innerHTML='<p class="small muted">請選一個日期。</p>';return}
    var T=HD.transit(R,tms,o), act={};
    Object.keys(R.activations).forEach(function(k){act[k]=Object.assign({},R.activations[k])});
    T.positions.forEach(function(x){act[x.gate]=act[x.gate]||{p:false,d:false};act[x.gate].t=true});
    var hi={};T.newChannels.forEach(function(ch){hi[ch.key]=true});
    var yr=+yrIn.value||now.getFullYear(), sr=yr>=1900&&yr<=2100?HD.solarReturn(R.ms,yr):null;
    var newCh=T.newChannels.map(function(ch){var x=hdFind(D,"channels",[ch.key]);return '<li><b>'+wterm("channel",ch.key)+'</b> '+esc(x&&x.zh||"")+'（'+HD.centerName(ch.ca).replace(/（.*）/,"")+'－'+HD.centerName(ch.cb).replace(/（.*）/,"")+'）</li>'}).join("");
    out.innerHTML='<div class="grid2"><div><h3 class="west-h3">流日 '+esc(dayIn.value)+'</h3>'+
      '<div class="hd-card hd-card-sm"><div class="hd-body">'+hdBody(act,T.analysis.defined,hi,"流日疊盤")+'</div></div>'+
      '<p class="small muted">綠色是當天的行運閘門，黃色光暈是行運幫你接通的新通道。</p></div><div>'+
      '<h3 class="west-h3">今天的行運閘門</h3><ul class="hd-list hd-t">'+T.positions.map(function(x){return '<li><span class="sym">'+x.s+'</span><span class="nm">'+x.n+'</span><b>'+wterm("gate",x.gate,x.gate+"."+x.line)+'</b></li>'}).join("")+'</ul>'+
      '<h3 class="west-h3">新增的通道</h3>'+(newCh?'<ul class="small">'+newCh+'</ul>':'<p class="small muted">這天行運沒有接通新的通道。</p>')+
      (T.newCenters.length?'<p class="small">暫時被定義的中心：'+T.newCenters.map(function(k){return HD.centerName(k)}).join("、")+'。這段時間你會比較明顯感受到這些能量，但它來自外在，不是你固定的特質。</p>':"")+
      '<h3 class="west-h3">人生週期</h3><div class="tscroll"><table><thead><tr><th>週期</th><th>日期</th><th>年齡</th></tr></thead><tbody>'+
      cyc.map(function(x){return '<tr><td>'+x.n+(x.approx?'<span class="small muted">（估算）</span>':"")+'</td><td>'+(x.ms?fmtTime(x.ms,tz).slice(0,10):"—")+'</td><td class="num">'+(x.ms?((x.ms-R.ms)/YEAR).toFixed(1):"—")+'</td></tr>'}).join("")+'</tbody></table></div>'+
      '<p class="small muted">土星回歸是第一次回到出生位置的時刻（逆行可能再經過兩次），常被視為真正「長大」的關卡；天王星對分是中年的轉向；凱龍回歸談的是療癒與傳承。</p>'+
      '<h3 class="west-h3">太陽回歸 '+yr+'</h3><p>'+(sr?fmtTime(sr,tz)+'<span class="small muted">（太陽回到出生時的黃經 '+dms(R.personality[0].lon)+'）</span>':"—")+'</p></div></div>';
  }
  dayIn.addEventListener("change",draw);yrIn.addEventListener("change",draw);
  document.getElementById("hdToday").addEventListener("click",function(){dayIn.value=now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());draw()});
  draw();
}});
})();
