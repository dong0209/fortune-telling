/* 客戶與收款：客戶＝標記為客戶的命例。客戶資料（基本、特徵、年表、往來）、諮詢方案、服務紀錄、分筆收款、手續費與退款、月報與 CSV
 * 資料存 localStorage wanxiang.crm：{version,fields:[{id,label,tab}],clients:{caseId:{phone,...,custom:{fieldId:值}}},plans:[{id,name,price,active}],
 *   services:[{id,caseId,planId,plan:{name,price}(當時快照),price(應收),date,time,status,readingIds,note}],payments:[{id,serviceId,caseId,date,amount,fee,method,note}],refunds:[{id,serviceId,caseId,date,amount,note}]} */
(function(){
var esc=HUB.esc, KEY="wanxiang.crm";
CASES.registerExport(KEY,function(o,n){
  try{var a=JSON.parse(o), b=JSON.parse(n);if(FT.casesUtil)return JSON.stringify(FT.casesUtil.mergeCrm(a,b))}catch(e){}
  return o;
});
function util(){return (FT.casesUtil?Promise.resolve():HUB.load(window.CASES_UTIL_SRC||"assets/lib/cases-util.js")).then(function(){return FT.casesUtil})}
function enc(s){return encodeURIComponent(s)}
function nm(c){return c?(c.name||c.nick||"未命名"):"（命例已刪除）"}
function money(n){n=Math.round(+n||0);return (n<0?"-":"")+"$"+Math.abs(n).toLocaleString("en-US")}
function today(){return FT.core.ymd(new Date())}
function ym(d){return FT.core.ymd(d||new Date()).slice(0,7)}
function now(){return new Date().toISOString()}
function load(){var d=null;try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){}d=d&&typeof d==="object"?d:{};d.version=1;
  ["fields","plans","services","payments","refunds"].forEach(function(k){if(!Array.isArray(d[k]))d[k]=[]});if(!d.clients||typeof d.clients!=="object")d.clients={};return d}
function save(d){localStorage.setItem(KEY,JSON.stringify(d))}
var STATUS=["預約","完成","未到","取消"];
var BASIC=[["phone","電話"],["email","Email"],["line","LINE"],["address","地址"],["job","職業"],["source","從哪裡知道我們"]];
var TRAITS=[["persona","個性與說話方式"],["concern","最常問的事"],["caution","要注意的地方"]];

HUB.register("crm",{title:"客戶與收款",cat:"life",icon:"客",isNew:true,desc:"客戶檔案、諮詢方案、服務紀錄、分筆收款與月報",render:async function(el,params){
  el.innerHTML=HUB.pageHead("客戶與收款","把命例標成「客戶」就會出現在這裡。記錄客戶特徵、每次諮詢、收款與退款，月底看實收與待收。資料只存在這台裝置。","life");
  var U=await util(), d=load();
  var v=params.c?"client":(params.view||"list");
  el.insertAdjacentHTML("beforeend",'<nav class="cs-tabs" aria-label="客戶與收款">'+[["list","客戶清單","#/crm"],["plans","諮詢方案","#/crm?view=plans"],["report","月報","#/crm?view=report"]].map(function(t){return '<a href="'+t[2]+'"'+(t[0]===v?' class="on" aria-current="page"':"")+'>'+t[1]+'</a>'}).join("")+'<a href="#/cases">命例管理</a></nav>');
  if(v==="client")return clientView(el,params,d,U);
  if(v==="plans")return plansView(el,d);
  if(v==="report")return reportView(el,params,d,U);
  listView(el,d,U);
}});

function clientTotals(d,U,id){
  var t={n:0,net:0,out:0,last:""};
  d.services.filter(function(s){return s.caseId===id}).forEach(function(s){var x=U.serviceTotals(d,s);t.n++;t.out+=x.outstanding;if(s.date>t.last)t.last=s.date});
  d.payments.filter(function(p){return p.caseId===id}).forEach(function(p){t.net+=(+p.amount||0)-(+p.fee||0)});
  d.refunds.filter(function(r){return r.caseId===id}).forEach(function(r){t.net-=+r.amount||0});
  return t;
}
/* ---------- 客戶清單 ---------- */
function listView(el,d,U){
  var cl=CASES.list({client:true}), R=U.monthReport(d,ym()), non=CASES.list().filter(function(c){return !c.isClient});
  el.insertAdjacentHTML("beforeend",'<div class="crm-cards"><div><span>本月實收</span><b>'+money(R.net)+'</b></div><div><span>本月待收</span><b>'+money(R.outstanding)+'</b></div><div><span>本月服務</span><b>'+R.services+' 次</b></div><div><span>客戶</span><b>'+cl.length+' 位</b></div></div>'+
    '<section class="panel-box pad"><div class="toolbar"><input type="search" id="crQ" placeholder="搜尋客戶" style="max-width:240px" aria-label="搜尋客戶"><a class="btn-gold" href="#/cases?new=1&client=1">＋ 新增客戶</a>'+
    (non.length?'<span class="small muted">或把既有命例設為客戶：</span><select id="crPick" style="max-width:220px">'+non.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(nm(c))+'（'+esc(c.date)+'）</option>'}).join("")+'</select><button class="btn-line" id="crMake">設為客戶</button>':"")+'</div><div id="crList"></div></section>');
  function draw(){
    var q=HUB.$("crQ").value.trim().toLowerCase(), l=cl.filter(function(c){return !q||(nm(c)+(c.note||"")+(c.tags||[]).join(" ")).toLowerCase().indexOf(q)>=0});
    var rows=l.map(function(c){return {c:c,t:clientTotals(d,U,c.id)}}).sort(function(a,b){return (b.t.last||"")>(a.t.last||"")?1:-1});
    HUB.$("crList").innerHTML=rows.length?'<div class="tscroll"><table><thead><tr><th>客戶</th><th>最近服務</th><th>服務次數</th><th class="num">累計實收</th><th class="num">待收</th></tr></thead><tbody>'+
      rows.map(function(r){var info=d.clients[r.c.id]||{};return '<tr><td><a href="#/crm?c='+enc(r.c.id)+'">'+esc(nm(r.c))+'</a>'+(info.phone?' <span class="small muted">'+esc(info.phone)+'</span>':"")+'</td><td>'+esc(r.t.last||"—")+'</td><td class="num">'+r.t.n+'</td><td class="num">'+money(r.t.net)+'</td><td class="num'+(r.t.out?" cs-amber":"")+'">'+money(r.t.out)+'</td></tr>'}).join("")+'</tbody></table></div>'
      :(cl.length?'<p class="muted">沒有符合的客戶。</p>':'<p class="muted">還沒有客戶。新增命例時勾「這位是客戶」，或在命例清單整批「設為客戶」。</p>');
  }
  HUB.$("crQ").oninput=draw;
  var mk=HUB.$("crMake");if(mk)mk.onclick=function(){var id=HUB.$("crPick").value;CASES.updateMany([id],function(c){c.isClient=true});location.hash="#/crm?c="+enc(id)};
  draw();
}

/* ---------- 諮詢方案 ---------- */
function plansView(el,d){
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><h2 style="font-size:18px">諮詢方案</h2><p class="small muted">建立你的收費方案。修改價格只影響之後新增的服務紀錄，已經建立的紀錄會保留當時的方案名稱與價格。</p>'+
    '<form class="inline-form" id="plForm" autocomplete="off"><div class="field"><label for="plN">方案名稱</label><input id="plN" maxlength="40" required placeholder="例如 八字流年諮詢 60 分鐘"></div><div class="field" style="max-width:140px"><label for="plP">價格</label><input id="plP" type="number" min="0" step="1" required></div><button class="btn-gold" type="submit">新增方案</button></form>'+
    '<div id="plList" style="margin-top:12px"></div><p class="small muted" role="status" id="plMsg"></p></section>');
  function draw(){
    HUB.$("plList").innerHTML=d.plans.length?'<div class="tscroll"><table><thead><tr><th>方案</th><th>價格</th><th>使用次數</th><th>狀態</th><th></th></tr></thead><tbody>'+d.plans.map(function(p,i){
      var used=d.services.filter(function(s){return s.planId===p.id}).length;
      return '<tr><td><input data-pn="'+i+'" value="'+esc(p.name)+'" maxlength="40"></td><td><input data-pp="'+i+'" type="number" min="0" value="'+(+p.price||0)+'" style="max-width:120px"></td><td class="num">'+used+'</td>'+
        '<td><label class="small"><input type="checkbox" data-pa="'+i+'"'+(p.active!==false?" checked":"")+' style="width:auto"> 可選用</label></td><td><button class="btn-line" data-ps="'+i+'">儲存</button>'+(used?"":' <button class="btn-text cs-danger" data-pd="'+i+'">刪除</button>')+'</td></tr>'}).join("")+'</tbody></table></div>'
      :'<p class="small muted">還沒有方案。</p>';
    HUB.$("plList").querySelectorAll("[data-ps]").forEach(function(b){b.onclick=function(){var i=+b.dataset.ps, p=d.plans[i];
      p.name=HUB.$("plList").querySelector('[data-pn="'+i+'"]').value.trim()||p.name;p.price=+HUB.$("plList").querySelector('[data-pp="'+i+'"]').value||0;p.active=HUB.$("plList").querySelector('[data-pa="'+i+'"]').checked;p.updatedAt=now();
      save(d);HUB.$("plMsg").textContent="已儲存「"+p.name+"」。之前的服務紀錄金額不變。";draw()}});
    HUB.$("plList").querySelectorAll("[data-pd]").forEach(function(b){b.onclick=function(){if(!confirm("刪除這個方案？"))return;d.plans.splice(+b.dataset.pd,1);save(d);draw()}});
  }
  HUB.$("plForm").onsubmit=function(e){e.preventDefault();var t=now();d.plans.push({id:CASES.uid(),name:HUB.$("plN").value.trim(),price:+HUB.$("plP").value||0,active:true,createdAt:t,updatedAt:t});save(d);HUB.$("plN").value="";HUB.$("plP").value="";draw()};
  draw();
}

/* ---------- 單一客戶 ---------- */
function clientView(el,params,d,U){
  var c=CASES.get(params.c);
  if(!c){el.insertAdjacentHTML("beforeend",'<p class="notice">找不到這位客戶的命例。</p>');return}
  var tab=params.tab||"basic", info=d.clients[c.id]=d.clients[c.id]||{custom:{}};info.custom=info.custom||{};
  var T=clientTotals(d,U,c.id);
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><div class="crm-head"><div><h2 style="font-size:22px">'+esc(nm(c))+(c.nick&&c.name?'<span class="small muted">（'+esc(c.nick)+'）</span>':"")+'</h2>'+
    '<p class="small muted" style="margin:2px 0">'+esc(c.date)+(c.time&&!c.noTime?" "+esc(c.time):"（時間不詳）")+'・'+esc(c.gender||"")+(c.isClient?"":'・<span class="cs-amber">目前未標為客戶</span>')+'</p></div>'+
    '<div class="crm-mini"><span>服務 '+T.n+' 次</span><span>累計實收 '+money(T.net)+'</span><span'+(T.out?' class="cs-amber"':"")+'>待收 '+money(T.out)+'</span></div></div>'+
    '<p class="toolbar" style="margin:8px 0 0"><a class="btn-line" href="#/case?id='+enc(c.id)+'">命例詳情與排盤</a><a class="btn-line" href="#/cases?edit='+enc(c.id)+'">編輯生辰</a>'+(c.isClient?"":'<button class="btn-line" id="crSetC">設為客戶</button>')+'</p></section>'+
    '<nav class="cs-tabs sub">'+[["basic","基本"],["traits","特徵"],["timeline","年表"],["deal","往來"]].map(function(t){return '<a href="#/crm?c='+enc(c.id)+'&tab='+t[0]+'"'+(t[0]===tab?' class="on" aria-current="page"':"")+'>'+t[1]+'</a>'}).join("")+'</nav><div id="crBody"></div>');
  var sc=HUB.$("crSetC");if(sc)sc.onclick=function(){CASES.updateMany([c.id],function(x){x.isClient=true});HUB.route()};
  var body=HUB.$("crBody");
  if(tab==="basic"||tab==="traits")return fieldsTab(body,c,d,info,tab);
  if(tab==="timeline")return timelineTab(body,c);
  dealTab(body,c,d,U);
}
function fieldsTab(body,c,d,info,tab){
  var builtin=tab==="basic"?BASIC:TRAITS, custom=d.fields.filter(function(f){return f.tab===tab}), long=tab==="traits";
  function input(id,label,val,isCustom){
    return '<div class="field"><label for="cf-'+esc(id)+'">'+esc(label)+(isCustom?' <button type="button" class="btn-text" data-rmf="'+esc(id)+'" aria-label="移除欄位 '+esc(label)+'">✕</button>':"")+'</label>'+
      (long?'<textarea id="cf-'+esc(id)+'" data-f="'+esc(id)+'"'+(isCustom?' data-custom="1"':"")+' rows="3">'+esc(val||"")+'</textarea>':'<input id="cf-'+esc(id)+'" data-f="'+esc(id)+'"'+(isCustom?' data-custom="1"':"")+' value="'+esc(val||"")+'">')+'</div>';
  }
  body.innerHTML='<section class="panel-box pad"><form id="cfForm" autocomplete="off"><div class="'+(long?"":"form-grid")+'">'+
    builtin.map(function(b){return input(b[0],b[1],info[b[0]],false)}).join("")+custom.map(function(f){return input(f.id,f.label,info.custom[f.id],true)}).join("")+'</div>'+
    (tab==="traits"?'<p class="small muted">標籤：'+((c.tags||[]).map(function(t){return '<span class="tag">'+esc(t)+'</span>'}).join(" ")||"無")+'（在<a href="#/cases?edit='+enc(c.id)+'">編輯命例</a>修改）</p>':"")+
    '<p class="toolbar"><button class="btn-gold" type="submit">儲存</button><span class="small muted" role="status" id="cfMsg"></span></p></form>'+
    '<form class="inline-form" id="cfAdd" style="margin-top:10px"><div class="field"><label for="cfNew">自訂欄位（所有客戶共用）</label><input id="cfNew" maxlength="20" placeholder="例如 生日禮偏好、介紹人"></div><button class="btn-line" type="submit">新增欄位</button></form></section>';
  HUB.$("cfForm").onsubmit=function(e){e.preventDefault();
    body.querySelectorAll("[data-f]").forEach(function(x){if(x.dataset.custom)info.custom[x.dataset.f]=x.value;else info[x.dataset.f]=x.value});
    info.updatedAt=now();d.clients[c.id]=info;save(d);HUB.$("cfMsg").textContent="已儲存。"};
  HUB.$("cfAdd").onsubmit=function(e){e.preventDefault();var l=HUB.$("cfNew").value.trim();if(!l)return;var t=now();d.fields.push({id:"f"+CASES.uid(),label:l,tab:tab,createdAt:t,updatedAt:t});save(d);fieldsTab(body,c,d,info,tab)};
  body.querySelectorAll("[data-rmf]").forEach(function(b){b.onclick=function(){if(!confirm("移除這個自訂欄位？（所有客戶都不再顯示，已填的內容保留在備份裡）"))return;d.fields=d.fields.filter(function(f){return f.id!==b.dataset.rmf});save(d);fieldsTab(body,c,d,info,tab)}});
}
function timelineTab(body,c){
  var ev=(c.events||[]).slice().sort(function(a,b){return a.year-b.year||(a.month||0)-(b.month||0)});
  body.innerHTML='<section class="panel-box pad"><p class="small muted">和命例年表是同一份資料。要依大運、大限分段看，請到<a href="#/case?id='+enc(c.id)+'">命例詳情</a>。</p>'+
    (ev.length?'<ul class="tl-ev">'+ev.map(function(e){return '<li><a href="#/bazi?case='+enc(c.id)+'&year='+e.year+'">'+e.year+' 年'+(e.month?e.month+' 月':"")+'</a> '+esc(e.text)+'</li>'}).join("")+'</ul>':'<p class="small muted">還沒有事件。</p>')+
    '<form class="inline-form" id="ctForm"><div class="field" style="max-width:110px"><label for="ctY">年份</label><input id="ctY" type="number" min="1900" max="2100" value="'+new Date().getFullYear()+'" required></div>'+
    '<div class="field" style="max-width:100px"><label for="ctM">月份</label><select id="ctM"><option value="">—</option>'+[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m){return '<option>'+m+'</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="ctT">事件</label><input id="ctT" maxlength="80" required></div><button class="btn-line" type="submit">加入</button></form><p class="small" id="ctMsg"></p></section>';
  HUB.$("ctForm").onsubmit=function(e){e.preventDefault();try{c=CASES.addEvent(c.id,{year:+HUB.$("ctY").value,month:HUB.$("ctM").value||null,text:HUB.$("ctT").value.trim()});timelineTab(body,c)}catch(err){HUB.$("ctMsg").textContent=err.message}};
}
function dealTab(body,c,d,U){
  var plans=d.plans.filter(function(p){return p.active!==false}), rs=CASES.readings.list({caseId:c.id});
  var svcs=d.services.filter(function(s){return s.caseId===c.id}).sort(function(a,b){return (b.date+(b.time||""))>(a.date+(a.time||""))?1:-1});
  body.innerHTML='<section class="panel-box pad"><h3 style="font-size:17px;margin-bottom:8px">新增服務紀錄</h3>'+
    (d.plans.length?"":'<p class="small cs-amber">還沒有諮詢方案，可以先到<a href="#/crm?view=plans">諮詢方案</a>建立，或直接填金額。</p>')+
    '<form id="svForm" autocomplete="off"><div class="form-grid">'+
    '<div class="field"><label for="svP">方案</label><select id="svP"><option value="">（不指定）</option>'+plans.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.name)+'（'+money(p.price)+'）</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="svAmt">應收金額</label><input id="svAmt" type="number" min="0" step="1" value="0"></div>'+
    '<div class="field"><label for="svD">日期</label><input id="svD" type="date" value="'+today()+'" required></div>'+
    '<div class="field"><label for="svT">時間</label><input id="svT" type="time"></div>'+
    '<div class="field"><label for="svS">狀態</label><select id="svS">'+STATUS.map(function(s){return '<option>'+s+'</option>'}).join("")+'</select></div>'+
    (rs.length?'<div class="field"><label for="svR">掛卦例（可多選）</label><select id="svR" multiple size="3">'+rs.map(function(r){return '<option value="'+esc(r.id)+'">'+esc(String(r.createdAt).slice(0,10)+" "+(r.title||r.question||r.type))+'</option>'}).join("")+'</select></div>':"")+
    '</div><div class="field"><label for="svN">備註</label><input id="svN" maxlength="200"></div><button class="btn-gold" type="submit">新增紀錄</button></form></section>'+
    '<section class="panel-box pad"><h3 style="font-size:17px;margin-bottom:4px">往來紀錄</h3><p class="small muted">「實收」＝已收金額 − 手續費 − 退款；「待收」＝應收 − 已收（只算預約與完成的紀錄）。</p><div id="svList"></div></section>';
  HUB.$("svP").onchange=function(){var p=d.plans.filter(function(x){return x.id===HUB.$("svP").value})[0];if(p)HUB.$("svAmt").value=p.price};
  HUB.$("svForm").onsubmit=function(e){e.preventDefault();
    var p=d.plans.filter(function(x){return x.id===HUB.$("svP").value})[0], t=now(), rsel=HUB.$("svR")?Array.prototype.slice.call(HUB.$("svR").selectedOptions).map(function(o){return o.value}):[];
    d.services.push({id:CASES.uid(),caseId:c.id,planId:p?p.id:null,plan:p?{name:p.name,price:+p.price||0}:{name:"未指定方案",price:0},price:+HUB.$("svAmt").value||0,
      date:HUB.$("svD").value,time:HUB.$("svT").value||null,status:HUB.$("svS").value,readingIds:rsel,note:HUB.$("svN").value.trim(),createdAt:t,updatedAt:t});
    save(d);dealTab(body,c,d,U)};
  var rmap={};rs.forEach(function(r){rmap[r.id]=r});
  HUB.$("svList").innerHTML=svcs.length?svcs.map(function(s){
    var x=U.serviceTotals(d,s), pays=d.payments.filter(function(p){return p.serviceId===s.id}), refs=d.refunds.filter(function(r){return r.serviceId===s.id});
    return '<div class="crm-svc" data-sid="'+esc(s.id)+'"><div class="crm-svc-h"><b>'+esc(s.date)+(s.time?" "+esc(s.time):"")+'</b> <span>'+esc(s.plan&&s.plan.name||"")+'</span>'+
      '<select data-st aria-label="狀態">'+STATUS.map(function(st){return '<option'+(st===s.status?" selected":"")+'>'+st+'</option>'}).join("")+'</select>'+
      '<span class="crm-nums"><span>應收 '+money(x.due)+'</span><span>已收 '+money(x.paid)+'</span><span>手續費 '+money(x.fee)+'</span><span>退款 '+money(x.refund)+'</span><b>實收 '+money(x.net)+'</b>'+(x.outstanding?'<b class="cs-amber">待收 '+money(x.outstanding)+'</b>':"")+'</span></div>'+
      (s.note?'<p class="small muted" style="margin:2px 0">'+esc(s.note)+'</p>':"")+
      ((s.readingIds||[]).length?'<p class="small" style="margin:2px 0">卦例：'+s.readingIds.map(function(id){var r=rmap[id]||CASES.readings.get(id);return r?'<a href="#/'+esc(r.type)+'?reading='+enc(id)+'">'+esc(r.title||r.question||r.type)+'</a>':"（已刪除）"}).join("、")+'</p>':"")+
      (pays.length||refs.length?'<ul class="crm-pays">'+pays.map(function(p){return '<li>收款 '+esc(p.date)+' '+money(p.amount)+(+p.fee?'（手續費 '+money(p.fee)+'）':"")+(p.method?' '+esc(p.method):"")+(p.note?' '+esc(p.note):"")+' <button class="btn-text" data-dp="'+esc(p.id)+'">刪除</button></li>'}).join("")+
        refs.map(function(r){return '<li class="cs-red">退款 '+esc(r.date)+' '+money(r.amount)+(r.note?' '+esc(r.note):"")+' <button class="btn-text" data-dr="'+esc(r.id)+'">刪除</button></li>'}).join("")+'</ul>':"")+
      '<div class="toolbar" style="margin:6px 0 0"><button class="btn-line" data-pay>記一筆收款</button><button class="btn-line" data-ref>記退款</button><button class="btn-text cs-danger" data-ds>刪除紀錄</button></div>'+
      '<form class="inline-form crm-payform" data-payform hidden><div class="field" style="max-width:150px"><label>日期</label><input type="date" name="date" value="'+today()+'" required></div>'+
        '<div class="field" style="max-width:120px"><label>金額</label><input type="number" name="amount" min="0" step="1" value="'+Math.max(0,x.due-x.paid)+'" required></div>'+
        '<div class="field" style="max-width:110px" data-feebox><label>手續費</label><input type="number" name="fee" min="0" step="1" value="0"></div>'+
        '<div class="field" style="max-width:130px" data-methodbox><label>方式</label><input name="method" list="crmMethods" placeholder="現金、轉帳…"></div>'+
        '<div class="field"><label>備註</label><input name="note" maxlength="100"></div><button class="btn-gold" type="submit">儲存</button><button class="btn-text" type="button" data-cancel>取消</button></form></div>'}).join("")+
    '<datalist id="crmMethods"><option value="現金"><option value="轉帳"><option value="信用卡"><option value="LINE Pay"><option value="街口"></datalist>'
    :'<p class="small muted">還沒有往來紀錄。</p>';
  HUB.$("svList").querySelectorAll(".crm-svc").forEach(function(box){
    var sid=box.dataset.sid, s=d.services.filter(function(x){return x.id===sid})[0], form=box.querySelector("[data-payform]"), kind="pay";
    box.querySelector("[data-st]").onchange=function(){s.status=this.value;s.updatedAt=now();save(d);dealTab(body,c,d,U)};
    box.querySelector("[data-pay]").onclick=function(){kind="pay";form.hidden=false;form.querySelector("[data-feebox]").hidden=false;form.querySelector("[data-methodbox]").hidden=false};
    box.querySelector("[data-ref]").onclick=function(){kind="ref";form.hidden=false;form.querySelector("[data-feebox]").hidden=true;form.querySelector("[data-methodbox]").hidden=true;form.elements.amount.value=0};
    form.querySelector("[data-cancel]").onclick=function(){form.hidden=true};
    form.onsubmit=function(e){e.preventDefault();var f=form.elements, t=now();
      if(kind==="pay")d.payments.push({id:CASES.uid(),serviceId:sid,caseId:c.id,date:f.date.value,amount:+f.amount.value||0,fee:+f.fee.value||0,method:f.method.value.trim(),note:f.note.value.trim(),createdAt:t,updatedAt:t});
      else d.refunds.push({id:CASES.uid(),serviceId:sid,caseId:c.id,date:f.date.value,amount:+f.amount.value||0,note:f.note.value.trim(),createdAt:t,updatedAt:t});
      save(d);dealTab(body,c,d,U)};
    box.querySelector("[data-ds]").onclick=function(){if(!confirm("刪除這筆服務紀錄？相關的收款與退款也會一起刪除。"))return;
      d.services=d.services.filter(function(x){return x.id!==sid});d.payments=d.payments.filter(function(x){return x.serviceId!==sid});d.refunds=d.refunds.filter(function(x){return x.serviceId!==sid});save(d);dealTab(body,c,d,U)};
    box.querySelectorAll("[data-dp]").forEach(function(b){b.onclick=function(){if(!confirm("刪除這筆收款？"))return;d.payments=d.payments.filter(function(x){return x.id!==b.dataset.dp});save(d);dealTab(body,c,d,U)}});
    box.querySelectorAll("[data-dr]").forEach(function(b){b.onclick=function(){if(!confirm("刪除這筆退款？"))return;d.refunds=d.refunds.filter(function(x){return x.id!==b.dataset.dr});save(d);dealTab(body,c,d,U)}});
  });
}

/* ---------- 月報 ---------- */
function reportView(el,params,d,U){
  var m=/^\d{4}-\d{2}$/.test(params.m||"")?params.m:ym(), y=+m.slice(0,4), mo=+m.slice(5,7);
  var prev=mo===1?(y-1)+"-12":y+"-"+FT.core.pad2(mo-1), next=mo===12?(y+1)+"-01":y+"-"+FT.core.pad2(mo+1);
  var R=U.monthReport(d,m), cmap={};CASES.list({includeDeleted:true}).forEach(function(c){cmap[c.id]=c});
  var svcs=d.services.filter(function(s){return String(s.date).slice(0,7)===m}).sort(function(a,b){return a.date<b.date?-1:1});
  var pays=d.payments.filter(function(p){return String(p.date).slice(0,7)===m}), refs=d.refunds.filter(function(r){return String(r.date).slice(0,7)===m});
  el.insertAdjacentHTML("beforeend",'<div class="toolbar"><a class="btn-line" href="#/crm?view=report&m='+prev+'&focus=no">← '+prev+'</a><b>'+y+' 年 '+mo+' 月</b><a class="btn-line" href="#/crm?view=report&m='+next+'&focus=no">'+next+' →</a></div>'+
    '<div class="crm-cards"><div><span>本月實收</span><b>'+money(R.net)+'</b><small>收款 '+money(R.paid)+' − 手續費 '+money(R.fee)+' − 退款 '+money(R.refund)+'</small></div><div><span>本月服務待收</span><b>'+money(R.outstanding)+'</b><small>本月預約與完成的紀錄尚未收齊</small></div><div><span>服務次數</span><b>'+R.services+'</b><small>其中完成 '+R.done+' 次</small></div></div>'+
    '<section class="panel-box pad"><h3 style="font-size:17px">各方案次數</h3>'+(R.byPlan.length?'<div class="tscroll"><table><thead><tr><th>方案</th>'+STATUS.map(function(s){return '<th class="num">'+s+'</th>'}).join("")+'<th class="num">合計</th></tr></thead><tbody>'+
      R.byPlan.map(function(p){return '<tr><td>'+esc(p.name)+'</td>'+STATUS.map(function(s){return '<td class="num">'+(p[s]||0)+'</td>'}).join("")+'<td class="num">'+p.total+'</td></tr>'}).join("")+'</tbody></table></div>':'<p class="small muted">這個月沒有服務紀錄。</p>')+
    '<p class="toolbar" style="margin-top:12px"><button class="btn-line" id="rpCsv1">匯出本月服務紀錄 CSV</button><button class="btn-line" id="rpCsv2">匯出本月收退款 CSV</button><button class="btn-line" id="rpCsv3">匯出全部服務紀錄 CSV</button></p></section>'+
    '<section class="panel-box pad"><h3 style="font-size:17px">本月服務紀錄</h3>'+(svcs.length?'<div class="tscroll"><table><thead><tr><th>日期</th><th>客戶</th><th>方案</th><th>狀態</th><th class="num">應收</th><th class="num">實收</th><th class="num">待收</th></tr></thead><tbody>'+
      svcs.map(function(s){var x=U.serviceTotals(d,s);return '<tr><td>'+esc(s.date)+'</td><td><a href="#/crm?c='+enc(s.caseId)+'&tab=deal">'+esc(nm(cmap[s.caseId]))+'</a></td><td>'+esc(s.plan&&s.plan.name||"")+'</td><td>'+esc(s.status)+'</td><td class="num">'+money(x.due)+'</td><td class="num">'+money(x.net)+'</td><td class="num">'+money(x.outstanding)+'</td></tr>'}).join("")+'</tbody></table></div>':'<p class="small muted">沒有紀錄。</p>')+'</section>');
  function svcRows(list){return [["日期","時間","客戶","方案（當時）","方案原價","狀態","應收","已收","手續費","退款","實收","待收","備註"]].concat(list.map(function(s){var x=U.serviceTotals(d,s);
    return [s.date,s.time||"",nm(cmap[s.caseId]),s.plan&&s.plan.name||"",s.plan?s.plan.price:"",s.status,x.due,x.paid,x.fee,x.refund,x.net,x.outstanding,s.note||""]}))}
  HUB.$("rpCsv1").onclick=function(){CASES.download("服務紀錄-"+m+".csv",U.toCSV(svcRows(svcs)),"text/csv;charset=utf-8")};
  HUB.$("rpCsv3").onclick=function(){CASES.download("服務紀錄-全部.csv",U.toCSV(svcRows(d.services.slice().sort(function(a,b){return a.date<b.date?-1:1}))),"text/csv;charset=utf-8")};
  HUB.$("rpCsv2").onclick=function(){
    var smap={};d.services.forEach(function(s){smap[s.id]=s});
    var rows=[["日期","類型","客戶","服務日期","方案","金額","手續費","實收","方式","備註"]].concat(
      pays.map(function(p){var s=smap[p.serviceId]||{};return [p.date,"收款",nm(cmap[p.caseId]),s.date||"",s.plan&&s.plan.name||"",p.amount,p.fee||0,(+p.amount||0)-(+p.fee||0),p.method||"",p.note||""]}),
      refs.map(function(r){var s=smap[r.serviceId]||{};return [r.date,"退款",nm(cmap[r.caseId]),s.date||"",s.plan&&s.plan.name||"",-(+r.amount||0),0,-(+r.amount||0),"",r.note||""]}));
    CASES.download("收退款-"+m+".csv",U.toCSV(rows),"text/csv;charset=utf-8");
  };
}
})();
