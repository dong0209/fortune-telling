/* 曆法工具：農民曆、擇日、小六壬 */
(function(){
var C=FT.core, esc=HUB.esc;
function detailHTML(info){
  var t=info.times.map(function(x){return '<tr><td><b>'+x.zhi+'時</b><br><span class="small muted">'+x.range+'</span></td><td>'+esc(x.gz)+'</td><td>'+HUB.lvl(x.luck)+'<br><span class="small muted">'+esc(x.tianShen)+'</span></td><td style="white-space:normal">宜：'+esc(x.yi.slice(0,6).join("、")||"—")+'<br><span class="muted">忌：'+esc(x.ji.slice(0,6).join("、")||"—")+'</span></td><td>'+esc(x.chong)+'</td></tr>'}).join("");
  return '<div class="date-big"><b class="num">'+esc(info.date)+'</b><span>星期'+info.week+'　農曆'+esc(info.lunar.month+info.lunar.day)+'　'+esc(info.lunar.year+"（"+info.lunar.animal+"年）")+' '+esc(info.lunar.monthGz)+'月 '+esc(info.lunar.dayGz)+'日</span></div>'+
    (info.festivals.length||info.jieqi?'<div class="tags" style="margin-top:8px">'+(info.jieqi?'<span class="tag gold">'+esc(info.jieqi)+'</span>':"")+info.festivals.map(function(f){return '<span class="tag">'+esc(f)+'</span>'}).join("")+'</div>':"")+
    '<div class="yiji"><span class="k yi">宜</span><div class="v">'+(info.yi.map(esc).join("　")||"—")+'</div><span class="k ji">忌</span><div class="v">'+(info.ji.map(esc).join("　")||"—")+'</div></div>'+
    '<div class="mini-kv">'+
      kv("沖煞","沖"+info.chong+"　煞"+info.sha)+kv("值神",info.tianShen+"（"+info.tianShenType+"・"+info.tianShenLuck+"）")+kv("建除十二神",info.zhixing+"日")+
      kv("二十八宿",info.xiu+"（"+info.xiuLuck+"）")+kv("納音",info.nayin)+kv("九星",info.ninestar)+kv("胎神",info.taishen)+kv("旬空",info.xunkong)+
      kv("財神",info.pos.cai)+kv("喜神",info.pos.xi)+kv("福神",info.pos.fu)+kv("陽貴人",info.pos.yanggui)+kv("陰貴人",info.pos.yingui)+
      kv("物候",info.wuhou)+kv("月相",info.yuexiang)+kv("節氣",(info.jieqi||info.prevJieqi+"後")+"，下個"+info.nextJieqi+" "+info.nextJieqiDate.slice(5))+
    '</div>'+
    '<h3 style="margin:16px 0 6px;font-size:16px">彭祖百忌</h3><p class="read" style="margin:0">'+esc(info.pengzu.join("　"))+'</p>'+
    '<div class="grid2" style="margin-top:12px"><div><h3 style="font-size:16px;margin-bottom:6px">吉神宜趨</h3><div class="tags">'+info.jishen.map(function(x){return '<span class="tag">'+esc(x)+'</span>'}).join("")+'</div></div>'+
    '<div><h3 style="font-size:16px;margin-bottom:6px">凶煞宜忌</h3><div class="tags">'+info.xiongsha.map(function(x){return '<span class="tag">'+esc(x)+'</span>'}).join("")+'</div></div></div>'+
    '<h3 style="margin:18px 0 6px;font-size:16px">時辰吉凶</h3><div class="tscroll"><table class="ly-table"><thead><tr><th>時辰</th><th>干支</th><th>吉凶</th><th>宜忌</th><th>沖</th></tr></thead><tbody>'+t+'</tbody></table></div>';
}
function kv(k,v){return '<div><span>'+k+'</span>'+esc(v)+'</div>'}
function monthGrid(y,m,sel){
  var first=new Date(y,m,1), start=C.addDays(first,-first.getDay()), html='<div class="cal" role="grid">'+"日一二三四五六".split("").map(function(w){return '<div class="wd">'+w+'</div>'}).join("");
  var todayStr=C.ymd(HUB.today());
  for(var i=0;i<42;i++){
    var dt=C.addDays(start,i), l=Solar.fromYmd(dt.getFullYear(),dt.getMonth()+1,dt.getDate()).getLunar(), tw=window.lunarTW;
    var jq=l.getJieQi(), fe=l.getFestivals().concat(Solar.fromYmd(dt.getFullYear(),dt.getMonth()+1,dt.getDate()).getFestivals());
    var sub=jq?'<span class="jq">'+tw(jq)+'</span>':fe.length?'<span class="fe">'+tw(fe[0])+'</span>':(l.getDay()===1?tw(l.getMonthInChinese())+"月":tw(l.getDayInChinese()));
    var hd=tw(l.getDayTianShenType())==="黃道";
    var ds=C.ymd(dt);
    html+='<a href="#/almanac?d='+ds+'&focus=no" class="'+(dt.getMonth()!==m?"out ":"")+(ds===sel?"sel ":"")+(ds===todayStr?"today":"")+'"><b>'+dt.getDate()+'</b>'+sub+'<br><span class="'+(hd?"":"hd")+'">'+(hd?"黃道":"黑道")+'</span></a>';
  }
  return html+'</div>';
}
HUB.register("almanac",{title:"農民曆",cat:"daily",icon:"曆",desc:"每日宜忌、沖煞、吉神方位、時辰吉凶與月曆",render:function(el,params){
  var d=C.parseYmd(params.d)||HUB.today(), info=FT.almanac.dayInfo(d);
  el.innerHTML=HUB.pageHead("農民曆","以傳統黃曆規則推算每天的宜忌、沖煞、值神、二十八宿與十二時辰吉凶。","daily")+
    '<section class="panel-box pad"><div class="toolbar"><a class="btn-line" href="#/almanac?d='+C.ymd(C.addDays(d,-1))+'&focus=no">← 前一天</a><input type="date" id="alD" value="'+C.ymd(d)+'"><a class="btn-line" href="#/almanac?d='+C.ymd(C.addDays(d,1))+'&focus=no">後一天 →</a><a class="btn-text" href="#/almanac?focus=no">回到今天</a></div>'+detailHTML(info)+'</section>'+
    '<section class="panel-box pad"><div class="toolbar"><a class="btn-line" href="#/almanac?d='+C.ymd(new Date(d.getFullYear(),d.getMonth()-1,1))+'&focus=no">← 上個月</a><b style="font-family:var(--f-display);font-size:18px">'+d.getFullYear()+' 年 '+(d.getMonth()+1)+' 月</b><a class="btn-line" href="#/almanac?d='+C.ymd(new Date(d.getFullYear(),d.getMonth()+1,1))+'&focus=no">下個月 →</a></div>'+monthGrid(d.getFullYear(),d.getMonth(),C.ymd(d))+'</section>';
  document.getElementById("alD").onchange=function(){if(this.value)HUB.go("#/almanac?d="+this.value+"&focus=no")};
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
