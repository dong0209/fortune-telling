/* 曆法工具：萬年曆（含提醒）、擇日、小六壬 */
(function(){
var C=FT.core, esc=HUB.esc, AL=FT.almanac;
/* ---------- 提醒設定（只存在這台裝置） ---------- */
var RKEY="wanxiang.reminders", OKEY="wanxiang.almanacOpts";
function loadRem(){var s=null;try{s=JSON.parse(localStorage.getItem(RKEY))}catch(e){}
  return Object.assign({lunar1:true,lunar15:true,lunar2:false,lunar16:false,custom:[],notify:false,lastNotified:""},s||{})}
function saveRem(s){localStorage.setItem(RKEY,JSON.stringify(s))}
function loadOpts(){try{return JSON.parse(localStorage.getItem(OKEY))||{}}catch(e){return {}}}
function saveOpts(o){localStorage.setItem(OKEY,JSON.stringify(o))}
if(typeof CASES!=="undefined"&&CASES.registerExport){CASES.registerExport(RKEY);CASES.registerExport(OKEY)}

/* 原創白話：建除十二神 */
var ZX_TEXT={建:"萬事起頭的日子，適合規劃、拜訪、開始新計畫；傳統上不動土。",除:"除舊布新，適合打掃、整理、看病、把該斷的斷掉。",
  滿:"圓滿豐盛，適合祭拜、慶祝、收進財物；不急著開新局。",平:"平平順順的普通日，適合處理日常事務與修補。",
  定:"安定之日，適合簽約、訂婚、安床這類「定下來」的事。",執:"執守之日，適合收帳、立規矩、把事情抓穩。",
  破:"破耗之日，重大喜事多半避開，只適合拆除、求醫。",危:"凡事小心的日子，避免登高、冒險與衝動決定。",
  成:"成就之日，多數事情都宜，開業、嫁娶、入宅常選這天。",收:"收成之日，適合收款、儲藏、入學與結算。",
  開:"開通之日，適合開張、出行、求職、拜訪貴人。",閉:"閉藏之日，適合收尾、修補、安葬，不宜開張。"};
var TERM_TEXT={
  沖煞:"「沖」是當天地支與哪個生肖正面相沖，屬該生肖的人辦大事可改天；「煞」是當天凶神所在方位，動工、搬動大物避開那個方向。",
  胎神:"民間相信胎神每天在家中不同位置，家有孕婦時，當天避免在該處釘釘子、搬重物或大掃除。",
  彭祖:"以當天天干、地支各一句口訣，提醒這天不宜做的小事，屬生活禁忌參考。",
  值神:"每天輪值的十二位神，青龍、明堂、金匱、天德、玉堂、司命為黃道吉日，其餘為黑道日。",
  宿:"二十八宿輪流值日，每宿有固定吉凶，常和建除、值神一起當作擇日參考。",
  候:"一年七十二候，每五天一候，描述當季的自然現象，是古人觀察物候的農事曆。"};

function kv(k,v,tip){return '<div'+(tip?' title="'+esc(tip)+'"':"")+'><span>'+k+'</span>'+esc(v)+'</div>'}
function hm(s){return s?s.slice(5,16).replace("-","/"):""}
function detailHTML(info,opts){
  var t=info.times.map(function(x){return '<tr><td><b>'+x.zhi+'時</b><br><span class="small muted">'+x.range+'</span></td><td>'+esc(x.gz)+'</td><td>'+HUB.lvl(x.luck)+'<br><span class="small muted">'+esc(x.tianShen)+'</span></td><td style="white-space:normal">宜：'+esc(x.yi.slice(0,6).join("、")||"—")+'<br><span class="muted">忌：'+esc(x.ji.slice(0,6).join("、")||"—")+'</span></td><td>'+esc(x.chong)+'</td></tr>'}).join("");
  var fest=(info.festivalsTW||[]).concat(info.festivals.filter(function(f){return (info.festivalsTW||[]).indexOf(f)<0&&/節$/.test(f)&&!/(国|國)慶|建(軍|军)|五四|七一|八一/.test(f)}));
  var jq=info.jieqiAt?'<p class="al-jq">今天 <b>'+esc(info.jieqi)+'</b> 交節：<b class="num">'+esc(info.jieqiAt.slice(11,19))+'</b>（台灣時間）</p>':
    '<p class="al-jq small">上一個節氣 <b>'+esc(info.prevJieqi)+'</b> '+esc(hm(info.prevJieqiAt))+'　下一個節氣 <b>'+esc(info.nextJieqi)+'</b> '+esc(hm(info.nextJieqiAt))+'</p>';
  var ns=info.nineStarInfo||{};
  return '<div class="date-big"><b class="num">'+esc(info.date)+'</b><span>星期'+info.week+'　'+esc(info.lunarText||("農曆"+info.lunar.month+info.lunar.day))+'</span></div>'+
    '<p class="small muted" style="margin:4px 0 0">'+esc(info.lunar.year)+'（屬'+esc(info.lunar.animal)+'）'+esc(info.lunar.monthGz)+'月 '+esc(info.lunar.dayGz)+'日・納音'+esc(info.nayin)+'</p>'+
    (fest.length||info.jieqi?'<div class="tags" style="margin-top:8px">'+(info.jieqi?'<span class="tag gold">'+esc(info.jieqi)+'</span>':"")+fest.map(function(f){return '<span class="tag">'+esc(f)+'</span>'}).join("")+'</div>':"")+jq+
    '<div class="yiji"><span class="k yi">宜</span><div class="v">'+(info.yi.map(esc).join("　")||"—")+'</div><span class="k ji">忌</span><div class="v">'+(info.ji.map(esc).join("　")||"—")+'</div></div>'+
    '<div class="mini-kv">'+
      kv("沖煞","沖"+info.chong+"　煞"+info.sha,TERM_TEXT.沖煞)+kv("值神",info.tianShen+"（"+info.tianShenType+"・"+info.tianShenLuck+"）",TERM_TEXT.值神)+kv("建除十二神",info.zhixing+"日")+
      kv("二十八宿",info.xiu+"（"+info.xiuLuck+"）",TERM_TEXT.宿)+kv("日胎神",info.taishen,TERM_TEXT.胎神)+kv("月胎神",info.taishenMonth||"—",TERM_TEXT.胎神)+
      kv("七十二候",(info.hou||"")+"・"+info.wuhou,TERM_TEXT.候)+kv("旬空",info.xunkong)+kv("月相",info.yuexiang)+
      kv("財神",info.pos.cai)+kv("喜神",info.pos.xi)+kv("福神",info.pos.fu)+kv("陽貴人",info.pos.yanggui)+kv("陰貴人",info.pos.yingui)+
    '</div>'+
    '<div class="al-plain"><p><b>'+esc(info.zhixing)+'日</b>　'+esc(ZX_TEXT[info.zhixing]||"")+'</p>'+
      '<p><b>'+esc(info.tianShenType)+'日</b>　'+(info.tianShenType==="黃道"?"今天值神是吉神，一般事情可以安心安排。":"今天值神屬黑道，重要大事可多比對其他吉日；日常小事不必太在意。")+'</p>'+
      '<p><b>沖'+esc(info.chongAnimal)+'</b>　屬'+esc(info.chongAnimal)+'的朋友今天談判、簽約、搬家可以改天；煞'+esc(info.sha)+'，動工、搬大型家具避開'+esc(info.sha)+'方。</p></div>'+
    '<h3 class="al-h">彭祖百忌</h3><p class="read" style="margin:0">'+esc(info.pengzu.join("　"))+'</p><p class="small muted" style="margin:2px 0 0">'+TERM_TEXT.彭祖+'</p>'+
    (info.xiuSong?'<h3 class="al-h">'+esc(info.xiuName)+'宿（'+esc(info.xiuGong||"")+'方'+esc(info.xiuShou||"")+'・'+esc(info.xiuLuck)+'）</h3><p class="small muted" style="margin:0">'+esc(info.xiuSong)+'</p>':"")+
    '<label class="check" style="margin-top:10px"><input type="checkbox" id="alNs"'+(opts.nine?" checked":"")+'>顯示九星（紫白九星、玄空、奇門、太乙）</label>'+
    (opts.nine?'<div class="mini-kv" style="margin-top:8px">'+kv("日九星",ns.text||info.ninestar)+kv("方位",ns.pos||"—")+kv("玄空",ns.xuankong||"—")+kv("北斗",ns.beidou||"—")+kv("奇門",ns.qimen||"—")+kv("太乙",ns.taiyi||"—")+'</div>':"")+
    '<div class="grid2" style="margin-top:12px"><div><h3 class="al-h">吉神宜趨</h3><div class="tags">'+info.jishen.map(function(x){return '<span class="tag">'+esc(x)+'</span>'}).join("")+'</div></div>'+
    '<div><h3 class="al-h">凶煞宜忌</h3><div class="tags">'+info.xiongsha.map(function(x){return '<span class="tag">'+esc(x)+'</span>'}).join("")+'</div></div></div>'+
    '<h3 class="al-h" style="margin-top:18px">十二時辰吉凶</h3><div class="tscroll"><table class="ly-table"><thead><tr><th>時辰</th><th>干支</th><th>吉凶</th><th>宜忌</th><th>沖</th></tr></thead><tbody>'+t+'</tbody></table></div>';
}
function monthGrid(y,m,sel,marks){
  var V=AL.monthView(y,m), todayStr=C.ymd(HUB.today());
  var html='<div class="cal al-cal" role="grid">'+"日一二三四五六".split("").map(function(w){return '<div class="wd">'+w+'</div>'}).join("");
  V.cells.forEach(function(c){
    var first=c.ld===1, sub=c.jieqi?'<span class="jq">'+esc(c.jieqi)+'</span>':c.festivals.length?'<span class="fe">'+esc(c.festivals[0])+'</span>':first?'<span class="lm">'+esc(c.lunarMonth)+'</span>':esc(c.lunarDay);
    var mk=marks[c.date];
    html+='<a href="#/almanac?d='+c.date+'&v=d&focus=no" class="'+(c.inMonth?"":"out ")+(c.date===sel?"sel ":"")+(c.date===todayStr?"today ":"")+(c.week===0||c.week===6?"we":"")+'" aria-label="'+esc(c.date+" 農曆"+c.lunarMonth+c.lunarDay+(c.jieqi?" "+c.jieqi:"")+(c.festivals.length?" "+c.festivals.join(" "):""))+'">'+
      '<b>'+c.day+'</b>'+sub+'<span class="al-dots">'+(c.huangdao?'<i class="hd-dot" title="黃道日"></i>':'')+(mk?'<i class="rm-dot" title="'+esc(mk.join("、"))+'"></i>':'')+'</span></a>';
  });
  return html+'</div><p class="small muted" style="margin:8px 0 0"><i class="hd-dot"></i> 黃道吉日　<i class="rm-dot"></i> 有提醒　綠字為節氣、橘字為節日</p>';
}
function yearOptions(y){var s="";for(var i=1900;i<=2100;i++)s+='<option value="'+i+'"'+(i===y?" selected":"")+'>'+i+' 年</option>';return s}
function monthOptions(m){var s="";for(var i=1;i<=12;i++)s+='<option value="'+i+'"'+(i===m?" selected":"")+'>'+i+' 月</option>';return s}
function clampDate(y,m,d){var dim=new Date(y,m,0).getDate();return C.ymd(new Date(y,m-1,Math.min(d,dim)))}

/* ---------- 提醒區塊 ---------- */
function remHTML(s){
  var pre=AL.PRESETS.map(function(p){return '<label class="check"><input type="checkbox" data-pre="'+p.key+'"'+(s[p.key]?" checked":"")+'>'+esc(p.title)+'</label>'}).join(" ");
  var list=s.custom.length?'<div class="tscroll"><table><thead><tr><th>名稱</th><th>日期</th><th></th></tr></thead><tbody>'+s.custom.map(function(c,i){
    return '<tr><td>'+esc(c.title)+'</td><td>'+(c.cal==="lunar"?"農曆":"國曆")+(c.repeat==="month"?"每月 ":"每年 "+c.month+" 月 ")+c.day+' 日</td><td><button class="btn-text" data-rmdel="'+i+'">刪除</button></td></tr>'}).join("")+'</tbody></table></div>':'<p class="small muted">還沒有自訂提醒，例如家人農曆生日、祖先忌日、每月繳費日。</p>';
  var days="";for(var d=1;d<=31;d++)days+='<option value="'+d+'">'+d+' 日</option>';
  var notify=("Notification" in window)?(s.notify&&Notification.permission==="granted"?'當天通知已開啟。<button class="btn-text" id="rmOff">關閉</button>':'<button class="btn-line" id="rmOn">開啟當天通知</button>'):'這個瀏覽器不支援通知，請改用行事曆檔。';
  var up=AL.reminderEvents(s,HUB.today(),{months:3}).slice(0,6);
  return '<h2 style="font-size:18px">提醒</h2>'+
    '<p class="small muted" style="margin-top:0">設定只存在這台裝置。網站沒有推播伺服器，提醒有兩種方式：下載行事曆檔匯入手機（最可靠），或在 App 開著時跳出當天通知。</p>'+
    '<div class="al-pre">'+pre+'</div>'+
    '<h3 class="al-h">自訂提醒</h3>'+list+
    '<form id="rmF" class="al-rmf"><div class="field"><label for="rmT">名稱</label><input id="rmT" maxlength="20" placeholder="例如 媽媽生日" required></div>'+
      '<div class="field"><label for="rmC">曆法</label><select id="rmC"><option value="lunar">農曆</option><option value="solar">國曆</option></select></div>'+
      '<div class="field"><label for="rmR">頻率</label><select id="rmR"><option value="year">每年</option><option value="month">每月</option></select></div>'+
      '<div class="field"><label for="rmM">月</label><select id="rmM">'+monthOptions(1)+'</select></div>'+
      '<div class="field"><label for="rmD">日</label><select id="rmD">'+days+'</select></div>'+
      '<div class="field" style="justify-content:flex-end"><button class="btn-line" type="submit">新增</button></div></form>'+
    '<p class="small muted" style="margin:4px 0 10px">農曆 30 日遇到小月會提前到 29 日；國曆 29–31 日遇到月份沒有這天，改在月底；每年的農曆提醒不算閏月。</p>'+
    '<div class="toolbar"><button class="btn-gold" id="rmIcs">下載行事曆檔（未來 24 個月）</button><select id="rmAl" aria-label="行事曆鬧鐘"><option value="PT8H">當天早上 8 點提醒</option><option value="-PT4H">前一天晚上 8 點提醒</option><option value="">不設鬧鐘</option></select></div>'+
    '<p class="small muted" style="margin:0 0 10px">iPhone：用 Safari 下載後點檔案→「加入全部」。Android：用 Google 日曆（電腦版設定→匯入）或手機內建日曆開啟 .ics 檔。日後改了設定，重新下載匯入即可（同一事件代碼相同，多數行事曆會更新而不重複）。</p>'+
    '<p class="small" id="rmN" style="margin:0">'+notify+'</p>'+
    (up.length?'<h3 class="al-h">近期提醒</h3><ul class="notes">'+up.map(function(e){return '<li><a href="#/almanac?d='+e.date+'&focus=no">'+esc(e.date)+'</a>　'+esc(e.title)+'<span class="small muted">（'+esc(e.lunar)+'）</span></li>'}).join("")+'</ul>':"");
}
function bindRem(box,rerender){
  var s=loadRem();
  box.querySelectorAll("[data-pre]").forEach(function(c){c.onchange=function(){s[c.dataset.pre]=c.checked;saveRem(s);rerender()}});
  box.querySelectorAll("[data-rmdel]").forEach(function(b){b.onclick=function(){s.custom.splice(+b.dataset.rmdel,1);saveRem(s);rerender()}});
  var R=box.querySelector("#rmR"), M=box.querySelector("#rmM");R.onchange=function(){M.disabled=R.value==="month"};
  box.querySelector("#rmF").onsubmit=function(e){e.preventDefault();
    s.custom.push({id:Date.now().toString(36),title:box.querySelector("#rmT").value.trim()||"自訂提醒",cal:box.querySelector("#rmC").value,repeat:R.value,month:+M.value,day:+box.querySelector("#rmD").value});
    saveRem(s);rerender()};
  box.querySelector("#rmIcs").onclick=function(){
    var ev=AL.reminderEvents(s,HUB.today(),{months:24});
    if(!ev.length){alert("目前沒有任何提醒，請先勾選或新增。");return}
    var blob=new Blob([AL.toICS(ev,{alarm:box.querySelector("#rmAl").value})],{type:"text/calendar;charset=utf-8"}), a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download="wanxiang-reminders.ics";document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);
  };
  var on=box.querySelector("#rmOn"), off=box.querySelector("#rmOff");
  if(on)on.onclick=function(){
    Notification.requestPermission().then(function(p){
      if(p==="granted"){s.notify=true;s.lastNotified="";saveRem(s);checkNotify();rerender()}
      else box.querySelector("#rmN").textContent="沒有取得通知權限，可以在瀏覽器設定裡允許，或改用行事曆檔。";
    });
  };
  if(off)off.onclick=function(){s.notify=false;saveRem(s);rerender()};
}
/* App 開著時：當天有提醒就跳通知（每天一次） */
function showNote(title,body,tag){
  var opt={body:body,icon:"assets/icons/icon-192.png",tag:tag};
  function plain(){try{new Notification(title,opt)}catch(e){}}
  if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration)navigator.serviceWorker.getRegistration().then(function(reg){if(reg&&reg.showNotification)reg.showNotification(title,opt);else plain()}).catch(plain);
  else plain();
}
function checkNotify(){
  try{
    var s=loadRem();if(!s.notify||!("Notification" in window)||Notification.permission!=="granted")return;
    var today=C.ymd(HUB.today());if(s.lastNotified===today)return;
    var ev=AL.reminderEvents(s,HUB.today(),{days:1});s.lastNotified=today;saveRem(s);
    if(ev.length)showNote("今天的提醒",ev.map(function(e){return e.title+"（"+e.lunar+"）"}).join("、"),"wanxiang-"+today);
  }catch(e){}
}
setTimeout(checkNotify,2000);setInterval(checkNotify,30*60*1000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)checkNotify()});

HUB.register("almanac",{title:"萬年曆",cat:"daily",icon:"曆",desc:"國曆農曆對照、節氣交節時刻、每日宜忌，初一十五提醒",render:function(el,params){
  var d=C.parseYmd(params.d)||HUB.today();
  if(d.getFullYear()<1900||d.getFullYear()>2100)d=HUB.today();
  var y=d.getFullYear(), m=d.getMonth()+1, opts=loadOpts(), info=AL.dayInfo(d), s=loadRem();
  var first=AL.monthView(y,m).cells[0].date, marks={};
  AL.reminderEvents(s,C.parseYmd(first),{days:42}).forEach(function(e){(marks[e.date]=marks[e.date]||[]).push(e.title)});
  var prevM=new Date(y,m-2,1), nextM=new Date(y,m,1);
  var jq=AL.jieqiYear(y);
  el.innerHTML=HUB.pageHead("萬年曆","1900–2100 年國曆、農曆、節氣與節日對照。點日期看當天宜忌、沖煞、胎神、彭祖百忌、建除、二十八宿與十二時辰吉凶；所有資料都在手機上計算，離線也能用。","daily")+
    '<section class="panel-box pad"><div class="toolbar al-nav">'+
      (prevM.getFullYear()>=1900?'<a class="btn-line" href="#/almanac?d='+C.ymd(prevM)+'&focus=no" aria-label="上個月">←</a>':"")+
      '<select id="alY" aria-label="年">'+yearOptions(y)+'</select><select id="alM" aria-label="月">'+monthOptions(m)+'</select>'+
      (nextM.getFullYear()<=2100?'<a class="btn-line" href="#/almanac?d='+C.ymd(nextM)+'&focus=no" aria-label="下個月">→</a>':"")+
      '<a class="btn-text" href="#/almanac?focus=no">今天</a><input type="date" id="alD" min="1900-01-01" max="2100-12-31" value="'+C.ymd(d)+'" aria-label="跳到日期"></div>'+
      monthGrid(y,m,C.ymd(d),marks)+'</section>'+
    '<section class="panel-box pad" id="alDay"><div class="toolbar"><a class="btn-line" href="#/almanac?d='+C.ymd(C.addDays(d,-1))+'&focus=no">← 前一天</a><a class="btn-line" href="#/almanac?d='+C.ymd(C.addDays(d,1))+'&focus=no">後一天 →</a></div>'+detailHTML(info,opts)+'</section>'+
    '<section class="panel-box pad"><details><summary><b>'+y+' 年二十四節氣交節時刻</b></summary><div class="tscroll" style="margin-top:8px"><table><thead><tr><th>節氣</th><th>交節時刻（台灣時間）</th></tr></thead><tbody>'+
      jq.map(function(x){return '<tr><td><a href="#/almanac?d='+x.date+'&focus=no">'+esc(x.name)+'</a></td><td class="num">'+esc(x.at.slice(0,16))+'</td></tr>'}).join("")+
      '</tbody></table></div><p class="small muted">交節時刻由天文演算法推得，與官方公布值可能差一分鐘內。節氣是依太陽位置訂的，所以每年國曆日期幾乎固定；農曆日期則每年不同。</p></details></section>'+
    '<section class="panel-box pad" id="alRem"></section>';
  function go(){var Y=+document.getElementById("alY").value, M=+document.getElementById("alM").value;HUB.go("#/almanac?d="+clampDate(Y,M,d.getDate())+"&focus=no")}
  document.getElementById("alY").onchange=go;document.getElementById("alM").onchange=go;
  document.getElementById("alD").onchange=function(){if(this.value)HUB.go("#/almanac?d="+this.value+"&focus=no")};
  document.getElementById("alNs").onchange=function(){opts.nine=this.checked;saveOpts(opts);HUB.route()};
  var box=document.getElementById("alRem");
  function rerender(){box.innerHTML=remHTML(loadRem());bindRem(box,function(){HUB.route()})}
  rerender();
  if(params.v==="d"){var day=document.getElementById("alDay");if(day&&day.scrollIntoView)setTimeout(function(){day.scrollIntoView({block:"start"})},0)}
}});

HUB.register("zeri",{title:"擇日",cat:"daily",icon:"擇",desc:"結婚、搬家、開市、簽約……挑好日子並避開生肖相沖",render:function(el,params){
  var p=HUB.profile(), q=HUB.quick(p), events=Object.keys(FT.almanac.EVENTS);
  var start=C.ymd(HUB.today());
  el.innerHTML=HUB.pageHead("擇日","選擇要辦的事與期間，從黃曆中找出「宜」且不「忌」的日子，並避開你（與另一半）生肖相沖的日子。分數依黃道吉日、建除、吉神凶煞與二十八宿綜合排序。","daily")+
    '<section class="panel-box pad"><form id="zrF" class="form-grid">'+
    '<div class="field"><label for="zrE">要辦的事</label><select id="zrE">'+events.map(function(e){return '<option'+(e===params.e?" selected":"")+'>'+e+'</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="zrS">從哪天開始</label><input type="date" id="zrS" value="'+start+'"></div>'+
    '<div class="field"><label for="zrN">找多久</label><select id="zrN"><option value="30">1 個月</option><option value="90" selected>3 個月</option><option value="180">6 個月</option><option value="365">1 年</option></select></div>'+
    '<div class="field"><label for="zrA">避開沖哪些生肖</label><select id="zrA" multiple size="3">'+C.ANIMAL.map(function(a,i){return '<option value="'+i+'"'+(q&&q.yearZhi===i?" selected":"")+'>屬'+a+'</option>'}).join("")+'</select></div>'+
    '<div class="field" style="justify-content:flex-end"><button class="btn-gold" type="submit">找好日子</button></div></form>'+
    '<p class="small muted" style="margin:0">可複選（按住 Ctrl 或 ⌘），例如新人雙方的生肖。'+(q?"已預選你的生肖（屬"+q.animal+"）。":'<a href="#/me">輸入生辰</a>後會自動帶入你的生肖。')+'</p></section>'+
    '<section id="zrOut" class="result"></section>';
  document.getElementById("zrF").addEventListener("submit",function(e){
    e.preventDefault();
    var out=document.getElementById("zrOut"), ev=document.getElementById("zrE").value, s=C.parseYmd(document.getElementById("zrS").value)||HUB.today(), n=+document.getElementById("zrN").value;
    var avoid=[].slice.call(document.getElementById("zrA").selectedOptions).map(function(o){return +o.value});
    out.innerHTML='<p class="loading">翻查黃曆中…</p>';
    setTimeout(function(){
      var list=FT.almanac.choose(ev,s,n,{avoidZhi:avoid});
      if(!list.length){out.innerHTML='<div class="panel-box pad"><p>這段期間找不到適合「'+esc(ev)+'」的日子，試著把期間拉長。</p></div>';return}
      out.innerHTML='<div class="panel-box pad"><h2 style="font-size:18px;margin-bottom:8px">適合「'+esc(ev)+'」的日子（共 '+list.length+' 天，依分數排序）</h2><div class="tscroll"><table class="ly-table"><thead><tr><th>日期</th><th>農曆</th><th>分數</th><th>沖煞</th><th>依據</th><th>吉時</th></tr></thead><tbody>'+
        list.slice(0,40).map(function(x){return '<tr><td><a href="#/almanac?d='+x.date+'">'+x.date+'（'+x.week+'）</a>'+(x.festivals.length?'<br><span class="small muted">'+esc(x.festivals.join("、"))+'</span>':"")+'</td><td>'+esc(x.lunar)+'<br><span class="small muted">'+esc(x.dayGz)+'</span></td><td class="num">'+x.score+'</td><td>沖'+esc(x.chong)+'<br>煞'+esc(x.sha)+'</td><td style="white-space:normal;min-width:200px">'+esc(x.reasons.join("；"))+'</td><td style="white-space:normal">'+esc(x.goodHours.join(" "))+'</td></tr>'}).join("")+
        '</tbody></table></div>'+(list.length>40?'<p class="small muted">只列出分數最高的 40 天。</p>':"")+'<p class="small muted">擇日涉及婚嫁、動土等重大事項時，傳統上還會合參當事人八字，建議再與專業擇日師確認。</p></div>';
    },20);
  });
}});

HUB.register("xiaoliuren",{title:"小六壬",cat:"divine",icon:"壬",desc:"用農曆月、日與時辰掐指一算，快速看吉凶",render:function(el){
  var now=new Date();
  el.innerHTML=HUB.pageHead("小六壬","傳統的掐指速算法：從「大安」起正月，依序數到農曆日、再數到時辰，落在哪一宮就是答案。適合臨時問一件小事。","divine")+
    '<section class="panel-box pad"><form id="xlF" class="inline-form"><div class="field"><label for="xlD">日期時間</label><input type="datetime-local" id="xlD" value="'+C.ymd(now)+'T'+C.pad2(now.getHours())+':'+C.pad2(now.getMinutes())+'"></div><button class="btn-gold" type="submit">起課</button></form><div id="xlOut" class="result"></div></section>';
  function run(){
    var v=document.getElementById("xlD").value;if(!v)return;
    var dt=new Date(v), l=Solar.fromYmdHms(dt.getFullYear(),dt.getMonth()+1,dt.getDate(),dt.getHours(),dt.getMinutes(),0).getLunar();
    var hz=l.getTimeZhiIndex(), R=FT.numbers.xiaoLiuRen(Math.abs(l.getMonth()),l.getDay(),hz+1);
    document.getElementById("xlOut").innerHTML='<p class="muted small">農曆'+esc(lunarTW(l.getMonthInChinese()))+'月'+esc(lunarTW(l.getDayInChinese()))+'・'+C.ZHI[hz]+'時</p>'+
      '<div class="kv"><div><span class="lab">月上</span><b>'+R.month.n+'</b></div><div><span class="lab">日上</span><b>'+R.day.n+'</b></div><div><span class="lab">時上（結果）</span><b style="color:var(--gold-bright)">'+R.result.n+'</b> '+HUB.lvl(R.result.luck)+'</div></div><p class="read">'+esc(R.result.text)+'</p>';
  }
  document.getElementById("xlF").addEventListener("submit",function(e){e.preventDefault();run()});run();
}});
})();
