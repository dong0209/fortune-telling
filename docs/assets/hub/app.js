/* 萬象羅盤：路由、模組登記、本機檔案（生辰）、共用介面元件 */
var HUB=(function(){
  var C=FT.core, esc=C.esc;
  var MODS={}, ORDER=[];
  var CATS={
    divine:{n:"占卜",d:"有問題想問的時候：抽牌、起卦、求籤"},
    chart:{n:"命盤",d:"依生辰排出你的先天命盤與運勢"},
    daily:{n:"曆法工具",d:"每天會用到的黃曆、擇日、時辰"},
    life:{n:"生活",d:"星座生肖、配對、數字、風水與解夢"}
  };
  function register(key,def){def.key=key;MODS[key]=def;ORDER.push(key)}
  /* ---------- 小工具 ---------- */
  function $(id){return document.getElementById(id)}
  function h(html){var t=document.createElement("template");t.innerHTML=html.trim();return t.content}
  function lvl(x){return '<span class="lvl '+esc(x)+'">'+esc(x)+'</span>'}
  function starBar(n){var s="";for(var i=0;i<5;i++)s+=i<n?"★":"<i>★</i>";return '<span class="stars" aria-label="'+n+' 顆星">'+s+'</span>'}
  function scoreRing(v,label){var r=40,c=2*Math.PI*r,o=c*(1-v/100);
    return '<div class="score-ring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="'+r+'" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="8"/><circle cx="48" cy="48" r="'+r+'" fill="none" stroke="var(--gold-bright)" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+o.toFixed(1)+'" transform="rotate(-90 48 48)"/><text x="48" y="55" text-anchor="middle" font-size="22" fill="var(--ink)" font-family="IBM Plex Mono">'+v+'</text></svg><div>'+label+'</div></div>'}
  function pageHead(title,desc,cat){
    return '<header class="page-head"><div class="crumbs"><a href="#/">萬象羅盤</a> · <a href="#/explore?c='+cat+'">'+CATS[cat].n+'</a></div><h1>'+esc(title)+'</h1>'+(desc?'<p>'+desc+'</p>':"")+'</header>';
  }
  function today(){var d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())}
  /* ---------- 動態載入大型元件（紫微、星曆、出生地、內容資料） ---------- */
  var loaded={};
  function load(src){
    if(loaded[src])return loaded[src];
    loaded[src]=new Promise(function(res,rej){var s=document.createElement("script");s.src=src;s.onload=res;s.onerror=function(){delete loaded[src];rej(new Error("載入失敗："+src+"，請確認網路連線"))};document.head.appendChild(s)});
    return loaded[src];
  }
  function need(list){return Promise.all(list.map(load))}
  var DATA_FILES={tarot:"assets/data/tarot.js",lenormand:"assets/data/lenormand.js",runes:"assets/data/runes.js",dreams:"assets/data/dreams.js",
    zodiac:"assets/data/zodiac.js",shengxiao:"assets/data/shengxiao.js",lots:"assets/data/lots.js",cities:"assets/data/cities-geo.js",cityNames:"assets/cities.js",
    geju:"assets/data/geju.js",zhouyi:"assets/data/zhouyi.js",wiki:"assets/data/wiki.js",hd:"assets/data/hd.js",
    iztro:"assets/vendor/iztro.min.js",astronomy:"assets/vendor/astronomy.browser.min.js"};
  /* 內容資料檔不存在時回傳 null，讓頁面顯示「準備中」而不是整頁壞掉 */
  function data(name){
    var key={tarot:"tarot",lenormand:"lenormand",runes:"runes",dreams:"dreams",zodiac:"zodiac",shengxiao:"shengxiao",lots:"lots",geju:"geju",zhouyi:"zhouyi",wiki:"wiki",hd:"hd"}[name];
    return load(DATA_FILES[name]).then(function(){return key?(window.FT_DATA||{})[key]||null:true},function(){return null});
  }
  /* ---------- 本機檔案：生辰只存在這台裝置 ---------- */
  /* 自己＝CASES 裡 isSelf 的命例；其他人＝其餘命例（cases-store.js 沒載入時退回舊的 localStorage 鍵） */
  var PKEY="wanxiang.profile", OKEY="wanxiang.others";
  function hasCases(){return typeof CASES!=="undefined"}
  function profile(){if(hasCases())return CASES.self()||null;try{return JSON.parse(localStorage.getItem(PKEY))||null}catch(e){return null}}
  function saveProfile(p){
    if(!hasCases()){localStorage.setItem(PKEY,JSON.stringify(p));return p}
    var s=CASES.self(), base=s&&s.id?s:{};
    return CASES.save(Object.assign({},base,p,{isSelf:true,nick:p.nick||base.nick||"我",name:p.name||base.name||""}));
  }
  function clearProfile(){
    if(hasCases()){var s=CASES.self();if(s&&s.id)CASES.remove(s.id)}
    localStorage.removeItem(PKEY);
  }
  function others(){
    if(!hasCases()){try{return JSON.parse(localStorage.getItem(OKEY))||[]}catch(e){return []}}
    return CASES.list().filter(function(c){return !c.isSelf}).map(function(c){return Object.assign({},c,{nick:c.nick||c.name||""})});
  }
  /* 合婚等頁面新增的對象：沒有 id 且名單裡找不到同生日同稱呼的，就新增成命例（分組「親友」）；不再限制人數 */
  function saveOthers(list){
    if(!hasCases()){localStorage.setItem(OKEY,JSON.stringify(list));return}
    var cur=others();
    (list||[]).forEach(function(o){
      if(!o||!o.date||o.id)return;
      if(cur.some(function(c){return c.date===o.date&&(c.nick||"")===(o.nick||"")}))return;
      cur.push(CASES.save(Object.assign({group:["親友"]},o)));
    });
  }
  /* 不需要出生地的功能（生肖、星座、命卦）用國曆生日就能算 */
  function quick(p){
    if(!p||!p.date)return null;
    var a=p.date.split("-").map(Number), sol=Solar.fromYmd(a[0],a[1],a[2]), l=sol.getLunar();
    var yz=l.getYearZhiIndexByLiChun();
    return {y:a[0],m:a[1],d:a[2],yearZhi:yz,animal:C.ANIMAL[yz],sign:FT.astro.sunSign(a[1],a[2]),kuaYear:lichunYear(sol)};
  }
  /* 以立春分年：立春前出生算前一年 */
  function lichunYear(sol){var y=sol.getYear(), z=sol.getLunar().getYearZhiIndexByLiChun();return z===((y-4)%12+12)%12?y:y-1}
  async function normalized(p){await need([DATA_FILES.cities]);return FT.birth.normalize(p,window.CITY_DATA)}
  /* ---------- 生辰表單（我的檔案、合婚的對方都用這個） ---------- */
  var formSeq=0;
  function birthForm(p,opt){
    opt=opt||{};p=p||{};var id="bf"+(++formSeq);
    var html='<form class="birth-form" id="'+id+'" autocomplete="off">'+
      (opt.title?'<h3 style="margin-bottom:8px">'+esc(opt.title)+'</h3>':"")+
      '<div class="form-grid">'+
      (opt.nick?'<div class="field"><label for="'+id+'-nick">稱呼</label><input id="'+id+'-nick" maxlength="12" value="'+esc(p.nick||"")+'" placeholder="例如 小明"></div>':"")+
      '<div class="field"><span class="lab">性別</span><div class="seg"><label><input type="radio" name="'+id+'-g" value="女"'+(p.gender!=="男"?" checked":"")+'>女</label><label><input type="radio" name="'+id+'-g" value="男"'+(p.gender==="男"?" checked":"")+'>男</label></div></div>'+
      '<div class="field"><label for="'+id+'-d">出生日期（國曆）</label><input type="date" id="'+id+'-d" min="1900-01-01" max="2100-12-31" value="'+esc(p.date||"")+'" required></div>'+
      '<div class="field"><label for="'+id+'-t">出生時間</label><input type="time" id="'+id+'-t" value="'+esc(p.time||"")+'"></div>'+
      '<div class="field"><label for="'+id+'-c">出生地</label><div class="combo"><input id="'+id+'-c" role="combobox" aria-autocomplete="list" aria-expanded="false" placeholder="輸入縣市、鄉鎮或城市" value=""><ul role="listbox" hidden></ul></div><input type="hidden" id="'+id+'-ci" value="'+(+p.city||0)+'"></div>'+
      (opt.name!==false?'<div class="field"><label for="'+id+'-n">姓名（選填）</label><input id="'+id+'-n" maxlength="5" value="'+esc(p.name||"")+'"></div>':"")+
      '</div>'+
      '<label class="check"><input type="checkbox" id="'+id+'-nt"'+(p.noTime?" checked":"")+'>不確定出生時間</label> '+
      '<label class="check"><input type="checkbox" id="'+id+'-s"'+(p.solar===false?"":" checked")+'>以真太陽時排盤（建議）</label>'+
      '<div style="margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn-gold" type="submit">'+esc(opt.submit||"儲存")+'</button><span class="small muted" role="status"></span></div></form>';
    return {html:html,id:id};
  }
  async function bindBirthForm(id,onSubmit){
    var f=$(id);if(!f)return;
    var ci=$(id+"-ci"), input=$(id+"-c"), list=input.nextElementSibling;
    await need([DATA_FILES.cityNames]).catch(function(){});
    var names=window.CITY_LIST||[];
    function label(i){var c=names[i];return c?(c[1]&&c[1]!==c[0]?c[0]+"（"+c[1]+"）":c[0]):"台北"}
    input.value=label(+ci.value);
    function show(q){
      q=q.trim().toLowerCase();var hits=[];
      for(var i=0;i<names.length&&hits.length<30;i++){var c=names[i];if(!q||c[0].indexOf(q)>=0||(c[2]||"").toLowerCase().indexOf(q)>=0||(c[1]||"").indexOf(q)>=0)hits.push(i)}
      list.innerHTML=hits.map(function(i){return '<li role="option" data-i="'+i+'">'+esc(names[i][0])+' <span>'+esc(names[i][1]||"")+'</span></li>'}).join("")||'<li class="none">找不到，請改選鄰近城市</li>';
      list.hidden=false;input.setAttribute("aria-expanded","true");
    }
    input.addEventListener("focus",function(){input.select();show("")});
    input.addEventListener("input",function(){show(input.value)});
    input.addEventListener("blur",function(){setTimeout(function(){list.hidden=true;input.setAttribute("aria-expanded","false");input.value=label(+ci.value)},150)});
    list.addEventListener("mousedown",function(e){var li=e.target.closest("li[data-i]");if(!li)return;ci.value=li.dataset.i;input.value=label(+li.dataset.i);list.hidden=true});
    var nt=$(id+"-nt"), t=$(id+"-t");
    function sync(){t.disabled=nt.checked}nt.addEventListener("change",sync);sync();
    f.addEventListener("submit",function(e){
      e.preventDefault();
      var g=f.querySelector('input[name="'+id+'-g"]:checked');
      var p={gender:g?g.value:"女",date:$(id+"-d").value,time:nt.checked?null:($(id+"-t").value||null),noTime:nt.checked||!$(id+"-t").value,
        city:+ci.value,solar:$(id+"-s").checked,name:$(id+"-n")?$(id+"-n").value.trim():"",nick:$(id+"-nick")?$(id+"-nick").value.trim():""};
      var st=f.querySelector("[role=status]");
      if(!p.date){st.textContent="請輸入出生日期";return}
      Promise.resolve(onSubmit(p,st)).catch(function(err){st.textContent=err.message});
    });
  }
  /* 需要生辰的頁面：沒有檔案就先顯示表單 */
  function needProfile(el,msg,after){
    var p=profile();if(p)return p;
    var F=birthForm(null,{submit:"儲存並開始",title:"先輸入你的生辰"});
    el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><p class="muted small" style="margin-top:0">'+esc(msg||"這個功能需要你的生辰。")+'資料只存在這台裝置上，可以隨時在「我的」刪除。</p>'+F.html+'</section>');
    bindBirthForm(F.id,function(np){saveProfile(np);(after||route)()});
    return null;
  }
  function profileSummary(p){
    if(!p)return "";
    var names=window.CITY_LIST||window.CITY_DATA||[];var c=names[+p.city];
    return esc(p.date+(p.noTime?"（時間不詳）":" "+p.time)+" · "+p.gender+(c?" · "+c[0]:""));
  }
  /* ---------- 路由 ---------- */
  function parse(){var hs=location.hash.replace(/^#\/?/,""), q=hs.split("?"), params={};
    (q[1]||"").split("&").forEach(function(kv){if(!kv)return;var p=kv.split("=");params[decodeURIComponent(p[0])]=decodeURIComponent(p[1]||"")});
    return {path:q[0]||"",params:params}}
  var current=null;
  function setTab(tab){document.querySelectorAll("[data-tab]").forEach(function(a){a.classList.toggle("on",a.dataset.tab===tab)})}
  async function route(){
    var r=parse(), view=$("view"), key=r.path||"home";
    if(current&&current.leave)try{current.leave()}catch(e){}
    current=null;
    var mod=MODS[key];
    if(!mod){view.innerHTML='<section class="panel-box pad"><p>找不到這個頁面。</p><a class="btn-line" href="#/">回首頁</a></section>';return}
    setTab(mod.tab||(mod.cat?(r.params.c||mod.cat):key));
    if(key==="explore")setTab(r.params.c||"");
    document.title=(mod.title&&key!=="home"?mod.title+"｜":"")+"萬象羅盤";
    view.innerHTML="";
    current=mod;
    try{await mod.render(view,r.params)}
    catch(e){console.error(e);view.insertAdjacentHTML("beforeend",'<p class="notice">這個功能暫時無法使用：'+esc(e.message)+'</p>')}
    if(window.UI&&UI.afterRender)UI.afterRender(view,key,r.params);
    if(r.params.focus!=="no")view.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function go(hash){if(location.hash===hash)route();else location.hash=hash}
  return {MODS:MODS,ORDER:ORDER,CATS:CATS,register:register,$:$,h:h,esc:esc,lvl:lvl,starBar:starBar,scoreRing:scoreRing,pageHead:pageHead,today:today,
    load:load,need:need,data:data,DATA_FILES:DATA_FILES,profile:profile,saveProfile:saveProfile,clearProfile:clearProfile,others:others,saveOthers:saveOthers,
    quick:quick,lichunYear:lichunYear,normalized:normalized,birthForm:birthForm,bindBirthForm:bindBirthForm,needProfile:needProfile,profileSummary:profileSummary,route:route,go:go,parse:parse};
})();

/* ---------- 功能總覽 ---------- */
HUB.register("explore",{title:"全部功能",render:function(el,params){
  var C=HUB.CATS, cats=params.c&&C[params.c]?[params.c]:Object.keys(C);
  var html=params.c?HUB.pageHead(C[params.c].n,C[params.c].d,params.c).replace(/<div class="crumbs">.*?<\/div>/,'<div class="crumbs"><a href="#/">萬象羅盤</a> · <a href="#/explore">全部功能</a></div>'):'<header class="page-head"><h1>全部功能</h1><p>東西方命理、占卜與生活工具，一站全收。</p></header>';
  cats.forEach(function(c){
    var list=HUB.ORDER.filter(function(k){return HUB.MODS[k].cat===c});
    html+=(params.c?"":'<div class="cat-head"><h2>'+C[c].n+'</h2><p>'+C[c].d+'</p></div>')+'<div class="mod-grid" style="margin-top:12px">'+list.map(cardHTML).join("")+'</div>';
  });
  el.innerHTML=html;
}});
function cardHTML(k){var m=HUB.MODS[k];var href=m.href||("#/"+k);
  return '<a class="mod-card" href="'+href+'"><span class="ic" aria-hidden="true">'+m.icon+'</span><span><b>'+HUB.esc(m.title)+(m.isNew?'<span class="badge-new">NEW</span>':"")+'</b><small>'+HUB.esc(m.desc)+'</small></span></a>'}

/* ---------- 我的 ---------- */
HUB.register("me",{title:"我的",tab:"me",render:function(el){
  var p=HUB.profile(), F=HUB.birthForm(p,{submit:p?"更新我的生辰":"儲存我的生辰",nick:true});
  var others=HUB.others(), hasC=typeof CASES!=="undefined", clients=hasC?CASES.list({client:true}).length:0, trash=hasC?CASES.list({onlyDeleted:true}).length:0;
  var recent=others.slice().sort(function(a,b){return (b.updatedAt||"")>(a.updatedAt||"")?1:-1}).slice(0,6);
  el.innerHTML='<header class="page-head"><h1>我的</h1><p>生辰與命例只存在這台裝置的瀏覽器裡，不會上傳。清除瀏覽器資料就會消失，建議定期匯出備份。</p></header>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">我自己的生辰</h2>'+F.html+(p?'<p style="margin:12px 0 0"><button class="btn-text" id="delMe">刪除這台裝置上的生辰</button><span class="small muted">（會移到「最近刪除」，30 天內可還原）</span></p>':"")+'</section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">命例與親友</h2><p class="muted small">家人、朋友、客戶的生辰都存成「命例」，可以分組、加標籤、記年表與親屬關係，排盤時直接選人。合婚配對也從這裡選對象，不限人數。</p>'+
    '<div class="mini-kv"><div><span>命例（不含自己）</span>'+others.length+' 位</div><div><span>客戶</span>'+clients+' 位</div><div><span>最近刪除</span>'+trash+' 位</div></div>'+
    (recent.length?'<p class="small" style="margin:10px 0 0">最近更新：'+recent.map(function(o){return '<a href="#/case?id='+encodeURIComponent(o.id)+'">'+HUB.esc(o.name||o.nick||o.date)+'</a>'}).join("、")+'</p>':"")+
    '<p style="margin:12px 0 0;display:flex;gap:8px;flex-wrap:wrap"><a class="btn-gold" href="#/cases">命例管理</a><a class="btn-line" href="#/cases?new=1">新增命例</a><a class="btn-line" href="#/research">命例研究</a><a class="btn-line" href="#/crm">客戶與收款</a></p></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">備份與搬家</h2><p class="muted small">匯出成一個 JSON 檔（含命例、卦例、客戶收款與筆記），換手機或換瀏覽器時再匯入；匯入是合併，不會蓋掉現有資料。</p>'+
    '<p style="margin:8px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button class="btn-line" id="meExport"'+(hasC?"":" disabled")+'>匯出備份檔</button><a class="btn-line" href="#/cases?view=io">匯入備份／複製貼上</a><a class="btn-line" href="#/cases?view=move">從舊軟體搬家</a></p><p class="small muted" role="status" id="meExportMsg"></p></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">設定</h2><p class="muted small">主題色、字級、字型、節氣背景、盤面與分享圖署名、繁體／簡體介面，以及盤面工具列開關。</p><a class="btn-line" href="#/settings">前往設定</a></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">會員與深度報告</h2><p class="muted small">職涯深度報告（36 個月轉職升遷時機、十種學派交叉比對、offer 比較）在「職運羅盤」，需要登入。</p><a class="btn-line" href="career.html">前往職運羅盤</a> <span id="meAccount" class="small muted"></span></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">安裝成 App</h2><p class="muted small">手機瀏覽器選單選「加入主畫面」，就能像 App 一樣開啟，常用功能離線也能用。</p><button class="btn-line" id="installBtn" hidden>安裝萬象羅盤</button></section>';
  HUB.bindBirthForm(F.id,function(np,st){HUB.saveProfile(np);st.textContent="已儲存在這台裝置。";setTimeout(HUB.route,500)});
  var d=document.getElementById("delMe");if(d)d.onclick=function(){if(confirm("要刪除這台裝置上的生辰嗎？（30 天內可在命例管理的「最近刪除」還原）")){HUB.clearProfile();HUB.route()}};
  var ex=document.getElementById("meExport");if(ex&&hasC)ex.onclick=function(){
    var o=CASES.exportAll(), t=new Date(), name="wanxiang-backup-"+t.getFullYear()+FT.core.pad2(t.getMonth()+1)+FT.core.pad2(t.getDate())+".json";
    CASES.download(name,JSON.stringify(o,null,1));document.getElementById("meExportMsg").textContent="已匯出 "+o.cases.length+" 位命例、"+o.readings.length+" 筆卦例。";
  };
  if(window.__installPrompt){var ib=document.getElementById("installBtn");ib.hidden=false;ib.onclick=function(){window.__installPrompt.prompt()}}
}});
