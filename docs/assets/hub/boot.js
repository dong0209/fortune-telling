/* 首頁「今日」、帳號列、啟動與 PWA */
HUB.register("home",{title:"今日",tab:"home",render:async function(el){
  var C=FT.core, esc=HUB.esc, d=HUB.today(), info=FT.almanac.dayInfo(d), p=HUB.profile(), q=HUB.quick(p);
  var now=new Date(), hourIdx=Math.floor(((now.getHours()+1)%24)/2);
  var hours=info.times.map(function(t,i){return '<div class="'+(t.luck==="吉"?"good":"")+(i===hourIdx?" now":"")+'" title="'+esc(t.range)+'"><b>'+t.zhi+'</b>'+t.luck+'</div>'}).join("");
  var fest=info.festivals.length?'<span class="tag gold">'+info.festivals.map(esc).join("・")+'</span>':"";
  el.innerHTML='<section class="hub-hero"><div><p class="eyebrow">East × West · All-in-One Oracle</p><h1>東方之命，西方之星，<br><em>萬象</em>盡在一盤</h1>'+
    '<p class="lede">八字、紫微、星盤、塔羅、六爻、梅花、求籤、黃曆、合婚、風水……把東西方命理工具收在同一個地方，每天打開看一眼就好。</p>'+
    '<div class="tags"><a class="btn-gold" href="#/explore">探索全部功能</a> <a class="btn-line" href="career.html">職涯深度報告</a></div></div><div class="hero-ring" id="hubRing" aria-hidden="true"></div></section>'+
    '<div class="today-grid">'+
      '<section class="panel-box pad"><p class="eyebrow"><span>今日黃曆</span>Almanac</p>'+
        '<div class="date-big"><b class="num">'+(d.getMonth()+1)+'/'+d.getDate()+'</b><span>星期'+info.week+'　農曆'+esc(info.lunar.month+info.lunar.day)+'　'+esc(info.lunar.year+"（"+info.lunar.animal+"）")+'　'+esc(info.lunar.dayGz)+'日</span> '+fest+'</div>'+
        '<div class="yiji"><span class="k yi">宜</span><div class="v">'+(info.yi.slice(0,12).map(esc).join("　")||"—")+'</div><span class="k ji">忌</span><div class="v">'+(info.ji.slice(0,12).map(esc).join("　")||"—")+'</div></div>'+
        '<div class="mini-kv"><div><span>沖煞</span>沖'+esc(info.chongAnimal)+'　煞'+esc(info.sha)+'</div><div><span>值神</span>'+esc(info.tianShen)+'（'+esc(info.tianShenType)+'）</div><div><span>財神方位</span>'+esc(info.pos.cai)+'</div><div><span>喜神方位</span>'+esc(info.pos.xi)+'</div><div><span>節氣</span>'+esc(info.jieqi||info.prevJieqi+"後")+'</div><div><span>建除</span>'+esc(info.zhixing)+'日</div></div>'+
        '<p class="small muted" style="margin:12px 0 4px">十二時辰吉凶（金框為現在）</p><div class="hours">'+hours+'</div>'+
        '<p style="margin:12px 0 0"><a class="btn-line" href="#/almanac">完整農民曆</a> <a class="btn-line" href="#/zeri">擇日</a></p></section>'+
      '<div style="display:grid;gap:16px;align-content:start">'+
        '<section class="panel-box pad" id="myToday"></section>'+
        '<section class="panel-box pad" id="dailyCard"><p class="eyebrow"><span>每日一牌</span>Daily Tarot</p><p class="loading">洗牌中…</p></section>'+
      '</div></div>'+
    '<div class="cat-head"><h2>常用功能</h2><p>想問事就占卜，想了解自己就看命盤</p></div><div class="mod-grid">'+
    ["tarot","liuyao","lots","bazi","ziwei","astro","match","zeri","fengshui","numbers","dream","meihua"].filter(function(k){return HUB.MODS[k]}).map(cardHTML).join("")+'</div>';
  if(window.renderRing)window.renderRing(document.getElementById("hubRing"));
  /* 我的今日 */
  var my=document.getElementById("myToday");
  if(!q){my.innerHTML='<p class="eyebrow"><span>我的今日</span>For You</p><div class="profile-cta"><span>輸入生日，每天看你的生肖沖合、星座運勢與吉方。</span><a class="btn-gold" href="#/me">輸入生辰</a></div>'}
  else{
    var at=FT.almanac.animalToday(q.yearZhi,d), kua=FT.fengshui.kua(q.kuaYear,p.gender), py=FT.numbers.personalYear(p.date,d.getFullYear());
    var html='<p class="eyebrow"><span>我的今日</span>For You</p>'+
      '<p style="margin:0 0 6px"><b style="font-family:var(--f-display);font-size:18px">屬'+esc(at.animal)+'</b>　'+HUB.lvl(at.level)+'　<span class="small muted">流日'+esc(at.dayGz)+(at.relation.length?"・"+esc(at.relation.join("、")):"")+'</span></p><p class="read" style="margin:0 0 10px;font-size:15px">'+esc(at.text)+'</p>'+
      '<div class="mini-kv"><div><span>星座</span>'+esc(q.sign.s+" "+q.sign.n)+'</div><div><span>命卦吉方（生氣）</span>'+esc(kua.stars[0].dir)+'</div><div><span>個人流年數</span>'+py+'</div></div><div id="signToday" style="margin-top:10px"></div>';
    my.innerHTML=html;
    HUB.data("zodiac").then(function(){
      var tips=(window.FT_DATA||{}).zodiacTips, Z=FT.astro.daily(q.sign.k,d,tips), box=document.getElementById("signToday");if(!box)return;
      box.innerHTML='<div class="stars-row"><span>整體</span>'+HUB.starBar(Z.stars.general)+'<span>愛情</span>'+HUB.starBar(Z.stars.love)+'<span>事業</span>'+HUB.starBar(Z.stars.career)+'<span>財運</span>'+HUB.starBar(Z.stars.money)+'</div>'+
        (Z.text.general?'<p class="small" style="margin:8px 0 0">'+esc(Z.text.general)+'</p>':"")+'<p class="small" style="margin:6px 0 0"><a href="#/zodiac">看完整星座運勢</a></p>';
    });
  }
  /* 每日一牌 */
  HUB.data("tarot").then(function(deck){
    var box=document.getElementById("dailyCard");if(!box)return;
    if(!deck){box.innerHTML='<p class="eyebrow"><span>每日一牌</span>Daily Tarot</p><p class="muted small">牌義資料準備中。</p>';return}
    var key=p?p.date:"guest", r=FT.draw.dailyCard(deck,key,d), c=r.card, side=r.rev?c.rev:c.up;
    box.innerHTML='<p class="eyebrow"><span>每日一牌</span>Daily Tarot</p><p style="margin:0"><b style="font-family:var(--f-display);font-size:20px">'+esc(c.name)+'</b>　<span class="muted small">'+esc(c.en)+'・'+(r.rev?"逆位":"正位")+'</span></p>'+
      '<div class="tags" style="margin:8px 0">'+(r.rev?c.kw.rev:c.kw.up).map(function(k){return '<span class="tag">'+esc(k)+'</span>'}).join("")+'</div><p class="read" style="font-size:15px;margin:0">'+esc(side.general)+'</p><p class="small muted" style="margin:8px 0 0">今日提醒：'+esc(side.advice)+'</p><p class="small" style="margin:8px 0 0"><a href="#/tarot">想問具體的事？抽一組牌</a></p>';
  });
}});

/* ---------- 帳號列（沿用職運羅盤的會員系統） ---------- */
(function(){
  var acc=document.getElementById("account"), dlg=document.getElementById("loginDlg");
  function esc(s){return HUB.esc(s)}
  async function render(){
    if(!window.API||!API.ready){acc.innerHTML='<a class="btn-text" href="#/me">我的</a>';return}
    var u=null,p=null;try{u=await API.user();p=u?await API.profile():null}catch(e){}
    var tierName={free:"基礎版",paid:"付費版",vip:"VIP"};
    acc.innerHTML=u?'<span class="tier '+esc(p&&!p.expired?p.tier:"free")+'">'+(tierName[p&&!p.expired?p.tier:"free"]||"基礎版")+'</span><span class="small muted">'+esc(u.email)+'</span><button class="btn-text" id="logout">登出</button>':'<button class="btn-line" id="login">登入</button>';
    var lo=document.getElementById("logout");if(lo)lo.onclick=async function(){await API.signOut();render()};
    var li=document.getElementById("login");if(li)li.onclick=function(){dlg.showModal()};
  }
  dlg.querySelector("[data-close]").onclick=function(){dlg.close()};
  document.getElementById("loginForm").addEventListener("submit",async function(e){
    e.preventDefault();var m=document.getElementById("loginMsg");m.textContent="寄送中…";
    try{await API.signIn(document.getElementById("loginEmail").value.trim());m.textContent="登入連結已寄出，請到信箱點開。"}catch(err){m.textContent=err.message}
  });
  if(window.API)API.onAuth(function(){setTimeout(render,0)});
  render();
})();

window.addEventListener("hashchange",HUB.route);
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installPrompt=e});
if("serviceWorker" in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("sw.js").catch(function(){});
HUB.route();
