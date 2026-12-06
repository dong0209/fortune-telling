/* 命例管理：清單、分組標籤、整批處理、命例詳情（排盤入口、年表、親屬關係、卦例）、最近刪除、備份匯入、舊軟體搬家 */
(function(){
var esc=HUB.esc;
var UTIL_SRC="assets/lib/cases-util.js";
function util(){return (FT.casesUtil?Promise.resolve():HUB.load(UTIL_SRC)).then(function(){return FT.casesUtil})}
window.CASES_UTIL_SRC=UTIL_SRC;
function nm(c){return c?(c.name||c.nick||"未命名"):"（已不存在）"}
function full(c){return c.name&&c.nick&&c.name!==c.nick?c.name+"（"+c.nick+"）":nm(c)}
function enc(s){return encodeURIComponent(s)}
function splitTags(s){return String(s||"").split(/[,，、\s]+/).map(function(x){return x.trim()}).filter(Boolean)}
function fmtDate(iso){return iso?String(iso).slice(0,10):""}
function cityName(i){var l=window.CITY_LIST||[];var c=l[+i||0];return c?c[0]:""}
function stamp(){var t=new Date();return t.getFullYear()+FT.core.pad2(t.getMonth()+1)+FT.core.pad2(t.getDate())}
var CHARTS=[["bazi","八字","八"],["ziwei","紫微斗數","紫"],["astro","西洋星盤","星"],["qizheng","七政四餘","政"],["humandesign","人類圖","人"],["numerology","生命靈數","數"]];
var REL_HINT={配偶:"對方是這個人的配偶",父母:"對方是這個人的父親或母親",子女:"對方是這個人的子女",手足:"對方是這個人的兄弟姊妹",親戚:"其他親戚",介紹人:"對方介紹這個人來的",介紹對象:"這個人介紹對方來的"};

function tabs(cur){
  var n=CASES.list({onlyDeleted:true}).length;
  var t=[["list","命例清單","#/cases"],["new","新增命例","#/cases?new=1"],["move","舊軟體搬家","#/cases?view=move"],["io","備份與匯入","#/cases?view=io"],["trash","最近刪除"+(n?"（"+n+"）":""),"#/cases?view=trash"]];
  return '<nav class="cs-tabs" aria-label="命例管理">'+t.map(function(x){return '<a href="'+x[2]+'"'+(x[0]===cur?' class="on" aria-current="page"':"")+'>'+x[1]+'</a>'}).join("")+'<a href="#/research">命例研究</a><a href="#/crm">客戶與收款</a></nav>';
}

HUB.register("cases",{title:"命例管理",cat:"life",icon:"例",isNew:true,desc:"親友與客戶的生辰檔案：分組、標籤、年表、親屬關係",render:async function(el,params){
  el.innerHTML=HUB.pageHead("命例管理","把家人、朋友、客戶的生辰存成「命例」，排盤時直接選人。可以分組、加標籤、記錄人生大事年表與親屬關係。資料只存在這台裝置。","life");
  await HUB.need([HUB.DATA_FILES.cityNames]).catch(function(){});
  if(params.new||params.edit)return editView(el,params);
  var v=params.view||"list";
  el.insertAdjacentHTML("beforeend",tabs(v));
  if(v==="trash")return trashView(el);
  if(v==="io")return ioView(el);
  if(v==="move")return moveView(el);
  return listView(el,params);
}});

/* ---------- 清單 ---------- */
function listView(el,params){
  var st={q:params.q||"",g:params.g||"",t:params.t||"",f:params.f||"",sort:"updated"}, sel={};
  var G=CASES.groups(), T=CASES.tags();
  var gOpts='<option value="">全部分組</option><option value="none">未分組</option>'+Object.keys(G).sort().map(function(g1){
    return '<option value="'+esc(g1)+'">'+esc(g1)+'</option>'+Object.keys(G[g1]).sort().map(function(g2){return '<option value="'+esc(g1+"›"+g2)+'">　'+esc(g1+" › "+g2)+'</option>'}).join("")}).join("");
  var tOpts='<option value="">全部標籤</option>'+Object.keys(T).sort().map(function(t){return '<option value="'+esc(t)+'">'+esc(t)+'（'+T[t]+'）</option>'}).join("");
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad">'+
    '<div class="toolbar cs-filter"><input type="search" id="csQ" placeholder="搜尋姓名、備註、標籤、生日" value="'+esc(st.q)+'" aria-label="搜尋命例">'+
    '<select id="csG" aria-label="分組">'+gOpts+'</select><select id="csT" aria-label="標籤">'+tOpts+'</select>'+
    '<select id="csF" aria-label="篩選"><option value="">全部</option><option value="client">只看客戶</option><option value="self">只看自己</option></select>'+
    '<select id="csS" aria-label="排序"><option value="updated">最近更新</option><option value="name">姓名</option><option value="birth">生日</option></select>'+
    '<a class="btn-gold" href="#/cases?new=1">＋ 新增命例</a></div>'+
    '<div id="csBatch" class="cs-batch" hidden><b id="csSelN"></b>'+
      '<span class="cs-bgroup"><input id="csBG1" list="csDL1" placeholder="第一層分組"><input id="csBG2" list="csDL2" placeholder="第二層（可空白）"><button class="btn-line" id="csBGo">改分組</button></span>'+
      '<span class="cs-bgroup"><input id="csBT" list="csDLT" placeholder="標籤，可多個"><button class="btn-line" id="csBTAdd">加標籤</button><button class="btn-line" id="csBTDel">移除標籤</button></span>'+
      '<span class="cs-bgroup"><button class="btn-line" id="csBC1">設為客戶</button><button class="btn-line" id="csBC0">取消客戶</button><button class="btn-line cs-danger" id="csBDel">刪除</button><button class="btn-text" id="csBClr">取消選取</button></span></div>'+
    '<datalist id="csDL1">'+Object.keys(G).map(function(g){return '<option value="'+esc(g)+'">'}).join("")+'</datalist>'+
    '<datalist id="csDL2">'+uniqSub(G).map(function(g){return '<option value="'+esc(g)+'">'}).join("")+'</datalist>'+
    '<datalist id="csDLT">'+Object.keys(T).map(function(t){return '<option value="'+esc(t)+'">'}).join("")+'</datalist>'+
    '<p class="small muted" role="status" id="csMsg"></p><div id="csList"></div></section>');
  var $=HUB.$;
  $("csG").value=st.g;$("csT").value=st.t;$("csF").value=st.f;
  function rows(){
    var l=CASES.list({q:st.q});
    if(st.g==="none")l=l.filter(function(c){return !(c.group||[]).length});
    else if(st.g){var p=st.g.split("›");l=l.filter(function(c){var g=c.group||[];return g[0]===p[0]&&(!p[1]||g[1]===p[1])})}
    if(st.t)l=l.filter(function(c){return (c.tags||[]).indexOf(st.t)>=0});
    if(st.f==="client")l=l.filter(function(c){return c.isClient});
    if(st.f==="self")l=l.filter(function(c){return c.isSelf});
    l.sort(st.sort==="name"?function(a,b){return nm(a).localeCompare(nm(b),"zh-Hant")}:st.sort==="birth"?function(a,b){return (a.date||"")<(b.date||"")?-1:1}:function(a,b){return (b.updatedAt||"")>(a.updatedAt||"")?1:-1});
    return l;
  }
  function draw(){
    var l=rows(), total=CASES.list().length;
    Object.keys(sel).forEach(function(id){if(!CASES.get(id))delete sel[id]});
    $("csList").innerHTML=l.length?'<p class="small muted" style="margin:0">共 '+l.length+' 位'+(l.length!==total?'（全部 '+total+' 位）':'')+'</p><div class="tscroll"><table class="cs-table"><thead><tr><th><input type="checkbox" id="csAll" aria-label="全選"></th><th>姓名</th><th>性別</th><th>生日</th><th>分組</th><th>標籤</th></tr></thead><tbody>'+
      l.map(function(c){return '<tr><td><input type="checkbox" data-id="'+esc(c.id)+'"'+(sel[c.id]?" checked":"")+' aria-label="選取 '+esc(nm(c))+'"></td>'+
        '<td><a href="#/case?id='+enc(c.id)+'">'+esc(full(c))+'</a>'+(c.isSelf?' <span class="tag gold">自己</span>':"")+(c.isClient?' <span class="tag cs-client">客戶</span>':"")+'</td>'+
        '<td>'+esc(c.gender||"")+'</td><td>'+esc(c.date||"")+(c.noTime||!c.time?' <span class="muted small">時間不詳</span>':' '+esc(c.time))+'</td>'+
        '<td>'+esc((c.group||[]).join(" › "))+'</td><td class="cs-tags">'+(c.tags||[]).map(function(t){return '<span class="tag">'+esc(t)+'</span>'}).join(" ")+'</td></tr>'}).join("")+'</tbody></table></div>'
      :(total?'<p class="muted">沒有符合條件的命例。</p>':'<div class="profile-cta"><span>還沒有任何命例。可以一筆一筆新增，或從舊軟體整批搬進來。</span><span><a class="btn-gold" href="#/cases?new=1">新增命例</a> <a class="btn-line" href="#/cases?view=move">舊軟體搬家</a></span></div>');
    var all=$("csAll");
    if(all){all.checked=l.length&&l.every(function(c){return sel[c.id]});all.onchange=function(){l.forEach(function(c){if(all.checked)sel[c.id]=1;else delete sel[c.id]});draw()}}
    $("csList").querySelectorAll("input[data-id]").forEach(function(b){b.onchange=function(){if(b.checked)sel[b.dataset.id]=1;else delete sel[b.dataset.id];bar()}});
    bar();
  }
  function ids(){return Object.keys(sel)}
  function bar(){var n=ids().length;$("csBatch").hidden=!n;$("csSelN").textContent="已選 "+n+" 位"}
  /* 整批改分組、標籤後，篩選選單與輸入提示也要跟著更新 */
  function refreshOpts(){
    var G2=CASES.groups(), T2=CASES.tags();
    $("csG").innerHTML='<option value="">全部分組</option><option value="none">未分組</option>'+Object.keys(G2).sort().map(function(g1){
      return '<option value="'+esc(g1)+'">'+esc(g1)+'</option>'+Object.keys(G2[g1]).sort().map(function(g2){return '<option value="'+esc(g1+"›"+g2)+'">　'+esc(g1+" › "+g2)+'</option>'}).join("")}).join("");
    $("csT").innerHTML='<option value="">全部標籤</option>'+Object.keys(T2).sort().map(function(t){return '<option value="'+esc(t)+'">'+esc(t)+'（'+T2[t]+'）</option>'}).join("");
    $("csDL1").innerHTML=Object.keys(G2).map(function(g){return '<option value="'+esc(g)+'">'}).join("");
    $("csDL2").innerHTML=uniqSub(G2).map(function(g){return '<option value="'+esc(g)+'">'}).join("");
    $("csDLT").innerHTML=Object.keys(T2).map(function(t){return '<option value="'+esc(t)+'">'}).join("");
    $("csG").value=st.g;if($("csG").value!==st.g)st.g=$("csG").value="";
    $("csT").value=st.t;if($("csT").value!==st.t)st.t=$("csT").value="";
  }
  function done(msg){sel={};refreshOpts();draw();$("csMsg").textContent=msg;
    var tr=el.querySelector('.cs-tabs a[href="#/cases?view=trash"]'), n=CASES.list({onlyDeleted:true}).length;if(tr)tr.textContent="最近刪除"+(n?"（"+n+"）":"")}
  $("csQ").oninput=function(){st.q=this.value;draw()};
  $("csG").onchange=function(){st.g=this.value;draw()};
  $("csT").onchange=function(){st.t=this.value;draw()};
  $("csF").onchange=function(){st.f=this.value;draw()};
  $("csS").onchange=function(){st.sort=this.value;draw()};
  $("csBGo").onclick=function(){var g=[$("csBG1").value.trim(),$("csBG2").value.trim()].filter(Boolean);if(!g.length&&!confirm("沒有填分組，要把選取的命例改成「未分組」嗎？"))return;CASES.updateMany(ids(),function(c){c.group=g});done("已更新分組。")};
  $("csBTAdd").onclick=function(){var t=splitTags($("csBT").value);if(!t.length)return;CASES.updateMany(ids(),function(c){c.tags=FTuniq((c.tags||[]).concat(t))});done("已加上標籤。")};
  $("csBTDel").onclick=function(){var t=splitTags($("csBT").value);if(!t.length)return;CASES.updateMany(ids(),function(c){c.tags=(c.tags||[]).filter(function(x){return t.indexOf(x)<0})});done("已移除標籤。")};
  $("csBC1").onclick=function(){CASES.updateMany(ids(),function(c){c.isClient=true});done("已設為客戶。")};
  $("csBC0").onclick=function(){CASES.updateMany(ids(),function(c){c.isClient=false});done("已取消客戶標記。")};
  $("csBDel").onclick=function(){var n=ids().length;if(!confirm("要刪除選取的 "+n+" 位命例嗎？會先移到「最近刪除」，"+CASES.KEEP_DAYS+" 天內可以還原（含親屬關係）。"))return;CASES.removeMany(ids());done("已移到最近刪除。")};
  $("csBClr").onclick=function(){sel={};draw()};
  draw();
}
function uniqSub(G){var o=[];Object.keys(G).forEach(function(g){Object.keys(G[g]).forEach(function(s){if(o.indexOf(s)<0)o.push(s)})});return o}
function FTuniq(a){var o=[];a.forEach(function(x){if(x&&o.indexOf(x)<0)o.push(x)});return o}

/* ---------- 新增／編輯 ---------- */
function editView(el,params){
  var c=params.edit?CASES.get(params.edit):null, isNew=!c;
  if(params.edit&&!c){el.insertAdjacentHTML("beforeend",'<p class="notice">找不到這筆命例。</p><a class="btn-line" href="#/cases">回命例清單</a>');return}
  c=c||{gender:"女",isClient:params.client==="1",isSelf:params.self==="1",group:params.g?[params.g]:[]};
  el.insertAdjacentHTML("beforeend",tabs(isNew?"new":""));
  var F=HUB.birthForm(c,{nick:true,name:false,submit:isNew?"新增命例":"儲存變更",title:isNew?"新增命例":"編輯："+full(c)});
  var id=F.id, G=CASES.groups(), T=CASES.tags();
  var nameField='<div class="field"><label for="'+id+'-name">姓名</label><input id="'+id+'-name" maxlength="40" value="'+esc(c.name||"")+'" placeholder="例如 王小明"></div>';
  var extra='<div class="form-grid">'+
    '<div class="field"><label for="'+id+'-g1">分組（第一層）</label><input id="'+id+'-g1" list="'+id+'-dl1" value="'+esc((c.group||[])[0]||"")+'" placeholder="例如 家人、客戶"></div>'+
    '<div class="field"><label for="'+id+'-g2">分組（第二層，可空白）</label><input id="'+id+'-g2" list="'+id+'-dl2" value="'+esc((c.group||[])[1]||"")+'" placeholder="例如 2026 年"></div>'+
    '<div class="field"><label for="'+id+'-tags">標籤（用逗號或空白分開）</label><input id="'+id+'-tags" list="'+id+'-dlt" value="'+esc((c.tags||[]).join("，"))+'" placeholder="例如 企劃，創業"></div></div>'+
    '<datalist id="'+id+'-dl1">'+Object.keys(G).map(function(g){return '<option value="'+esc(g)+'">'}).join("")+'</datalist>'+
    '<datalist id="'+id+'-dl2">'+uniqSub(G).map(function(g){return '<option value="'+esc(g)+'">'}).join("")+'</datalist>'+
    '<datalist id="'+id+'-dlt">'+Object.keys(T).map(function(t){return '<option value="'+esc(t)+'">'}).join("")+'</datalist>'+
    '<div class="field"><label for="'+id+'-note">備註</label><textarea id="'+id+'-note" rows="3" placeholder="個性、職業、想記下的事">'+esc(c.note||"")+'</textarea></div>'+
    '<label class="check"><input type="checkbox" id="'+id+'-self"'+(c.isSelf?" checked":"")+'>這是我自己（首頁「我的今日」和各命盤預設用這筆）</label>'+
    '<label class="check"><input type="checkbox" id="'+id+'-client"'+(c.isClient?" checked":"")+'>這位是客戶（會出現在「客戶與收款」）</label>';
  var html=F.html.replace('<div class="form-grid">','<div class="form-grid">'+nameField).replace('<label class="check">',extra+'<label class="check">');
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad">'+html+(isNew?"":'<p style="margin:12px 0 0"><a class="btn-line" href="#/case?id='+enc(c.id)+'">回命例詳情</a> <button class="btn-text cs-danger" id="csDel">刪除這筆命例</button></p>')+'</section>');
  HUB.bindBirthForm(id,function(p,st){
    var $=HUB.$, name=$(id+"-name").value.trim();
    if(!name&&!p.nick){st.textContent="請填姓名或稱呼";return}
    var o=Object.assign({},isNew?{}:c,p,{name:name,group:[$(id+"-g1").value.trim(),$(id+"-g2").value.trim()].filter(Boolean),tags:FTuniq(splitTags($(id+"-tags").value)),
      note:$(id+"-note").value,isSelf:$(id+"-self").checked,isClient:$(id+"-client").checked});
    if(!o.group[0]&&o.group[1])o.group=[o.group[1]];
    var saved=CASES.save(o);
    location.hash="#/case?id="+enc(saved.id);
  });
  var d=HUB.$("csDel");if(d)d.onclick=function(){if(confirm("要刪除「"+full(c)+"」嗎？"+CASES.KEEP_DAYS+" 天內可以在「最近刪除」還原。")){CASES.remove(c.id);location.hash="#/cases"}};
}

/* ---------- 最近刪除 ---------- */
function trashView(el){
  var l=CASES.list({onlyDeleted:true}).sort(function(a,b){return a.deletedAt<b.deletedAt?1:-1});
  function left(c){return Math.max(0,Math.ceil((Date.parse(c.deletedAt)+CASES.KEEP_DAYS*864e5-Date.now())/864e5))}
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><h2 style="font-size:18px">最近刪除</h2><p class="small muted">刪除的命例會在這裡保留 '+CASES.KEEP_DAYS+' 天，還原時親屬關係也會一起回來；超過期限會自動清除。</p>'+
    (l.length?'<p class="toolbar"><button class="btn-line" id="trAll">全部還原</button><button class="btn-line cs-danger" id="trPurgeAll">全部永久刪除</button></p><div class="tscroll"><table><thead><tr><th>姓名</th><th>生日</th><th>刪除日期</th><th>剩餘</th><th></th></tr></thead><tbody>'+
      l.map(function(c){return '<tr><td>'+esc(full(c))+'</td><td>'+esc(c.date)+'</td><td>'+esc(fmtDate(c.deletedAt))+'</td><td>'+left(c)+' 天</td><td><button class="btn-line" data-res="'+esc(c.id)+'">還原</button> <button class="btn-text cs-danger" data-pur="'+esc(c.id)+'">永久刪除</button></td></tr>'}).join("")+'</tbody></table></div>'
    :'<p class="muted">目前沒有刪除的命例。</p>')+'</section>');
  el.querySelectorAll("[data-res]").forEach(function(b){b.onclick=function(){CASES.restore(b.dataset.res);HUB.route()}});
  el.querySelectorAll("[data-pur]").forEach(function(b){b.onclick=function(){var c=CASES.get(b.dataset.pur);if(confirm("永久刪除「"+full(c)+"」後無法復原，確定嗎？")){CASES.purge(b.dataset.pur);HUB.route()}}});
  var a=HUB.$("trAll");if(a)a.onclick=function(){CASES.restoreMany(l.map(function(c){return c.id}));HUB.route()};
  var p=HUB.$("trPurgeAll");if(p)p.onclick=function(){if(confirm("永久刪除這 "+l.length+" 位命例後無法復原，確定嗎？")){CASES.purgeMany(l.map(function(c){return c.id}));HUB.route()}};
}

/* ---------- 備份與匯入 ---------- */
function ioView(el){
  var o=CASES.exportAll();
  el.insertAdjacentHTML("beforeend",'<div class="grid2"><section class="panel-box pad"><h2 style="font-size:18px">匯出</h2><p class="small muted">目前有 '+o.cases.length+' 位命例（含最近刪除）、'+o.readings.length+' 筆卦例'+(Object.keys(o.extra).length?'，以及 '+Object.keys(o.extra).length+' 項其他資料（客戶收款、研究筆記等）':'')+'。</p>'+
    '<p class="toolbar"><button class="btn-gold" id="ioDown">下載 JSON 備份檔</button><button class="btn-line" id="ioCopy">複製 JSON</button></p>'+
    '<p class="small muted">手機不方便存檔時，可以按「複製 JSON」，再到另一台裝置的「貼上資料」匯入。</p><textarea id="ioOut" rows="4" readonly hidden></textarea></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">匯入（合併）</h2><p class="small muted">匯入不會刪除這台裝置現有的資料；同一筆命例會保留較新的版本，標籤、年表與關係會合併。</p>'+
    '<div class="field"><label for="ioFile">選擇備份檔（.json）</label><input type="file" id="ioFile" accept=".json,application/json"></div>'+
    '<div class="field"><label for="ioPaste">或貼上資料</label><textarea id="ioPaste" rows="4" placeholder="把複製的 JSON 貼在這裡"></textarea></div>'+
    '<button class="btn-line" id="ioGo">匯入貼上的資料</button><p class="small" role="status" id="ioMsg"></p></section></div>');
  var $=HUB.$;
  $("ioDown").onclick=function(){CASES.download("wanxiang-backup-"+stamp()+".json",JSON.stringify(CASES.exportAll(),null,1))};
  $("ioCopy").onclick=function(){
    var txt=JSON.stringify(CASES.exportAll()), ta=$("ioOut");
    function fallback(){ta.hidden=false;ta.value=txt;ta.select();try{document.execCommand("copy");$("ioMsg").textContent="已複製。"}catch(e){$("ioMsg").textContent="請手動全選左邊的文字並複製。"}}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){$("ioMsg").textContent="已複製 JSON，可以貼到另一台裝置。"},fallback);else fallback();
  };
  async function doImport(text){
    var msg=$("ioMsg");
    try{
      await util();
      var obj=JSON.parse(text);
      CASES.importAll(obj,{merge:true});var r=CASES.lastImport();
      msg.textContent="匯入完成：新增 "+r.added+" 位、合併更新 "+r.updated+" 位命例，卦例 "+r.readings+" 筆"+(r.extra.length?"，其他資料 "+r.extra.length+" 項":"")+"。";
    }catch(e){msg.textContent="匯入失敗："+(e instanceof SyntaxError?"內容不是正確的 JSON":e.message)}
  }
  $("ioFile").onchange=function(){var f=this.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){doImport(String(rd.result))};rd.readAsText(f)};
  $("ioGo").onclick=function(){var t=$("ioPaste").value.trim();if(!t){$("ioMsg").textContent="請先貼上資料";return}doImport(t)};
}

/* ---------- 舊軟體搬家 ---------- */
function moveView(el){
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><h2 style="font-size:18px">從舊軟體搬家</h2>'+
    '<p class="small muted">把舊軟體或試算表的名單貼進來，一行一人，依序寫「姓名、性別、生辰、備註」，欄位之間用空白、Tab、| 或逗號分開。按「解析預覽」後逐列核對，再匯入。</p>'+
    '<div class="hint-box">生辰可以這樣寫：<br>國曆 1990-05-01 14:30、1990/5/1、19900501、1990年5月1日 下午2點<br>民國 79/5/1、民國79年5月1日<br>農曆 農曆1990年四月初七 未時、農曆1990/4/7、農曆閏五月初一<br>只寫干支年（例如「農曆庚午年四月初七」）時，該列會標紅，請選正確的年份。</div>'+
    '<div class="field"><label for="mvFile">從檔案讀入（.txt 或試算表另存的 .csv，UTF-8 或 Big5 都可以）</label><input type="file" id="mvFile" accept=".txt,.csv,.tsv,text/plain,text/csv"></div>'+
    '<div class="field"><label for="mvText">名單</label><textarea id="mvText" rows="8" placeholder="王小明 男 1990-05-01 14:30 同事&#10;陳美麗,女,民國79/5/1,大學同學&#10;林大同|男|農曆1990年四月初七 未時|客戶"></textarea></div>'+
    '<div class="toolbar"><label class="small muted" for="mvGroup">匯入到分組</label><input id="mvGroup" value="匯入" style="max-width:160px"><button class="btn-gold" id="mvParse">解析預覽</button></div>'+
    '<div id="mvOut"></div></section>');
  var $=HUB.$, rows=[];
  /* 舊軟體匯出的檔案常是 Big5：先用 UTF-8 讀，出現亂碼字元就改用 Big5 重讀 */
  $("mvFile").onchange=function(){
    var f=this.files[0];if(!f)return;
    function read(enc){return new Promise(function(res,rej){var rd=new FileReader();rd.onload=function(){res(String(rd.result))};rd.onerror=rej;rd.readAsText(f,enc)})}
    read("utf-8").then(function(t){return t.indexOf("�")>=0?read("big5"):t}).then(function(t){
      $("mvText").value=t.replace(/^﻿/,"");$("mvParse").click();
    }).catch(function(){$("mvOut").innerHTML='<p class="cs-red small">讀取檔案失敗。</p>'});
  };
  $("mvParse").onclick=async function(){
    var U=await util();rows=U.parseList($("mvText").value);
    if(!rows.length){$("mvOut").innerHTML='<p class="muted">沒有可以解析的資料。</p>';return}
    draw(U);
  };
  function rowHTML(r,i){
    var p=r.parsed, red=p.needYear, bad=!!r.error;
    var interp=[];
    if(p.lunarText)interp.push(p.lunarText+" → 國曆");
    if(p.roc)interp.push(p.rocGuess?"視為民國年":"民國年");
    if(p.shichen)interp.push(p.shichen+"時取 "+p.time);
    var yearSel=red?'<select data-year="'+i+'" aria-label="選擇年份">'+p.candidates.map(function(y){return '<option value="'+y+'"'+(y===p.y?" selected":"")+'>'+y+'（'+p.gz+'）</option>'}).join("")+'</select>':"";
    return '<tr class="'+(red?"cs-warn":"")+(bad?" cs-bad":"")+'" data-i="'+i+'"><td><input type="checkbox" data-ok'+(bad?"":" checked")+' aria-label="匯入第 '+r.lineNo+' 列"></td>'+
      '<td class="cs-raw">'+esc(r.line)+'</td>'+
      '<td><input data-f="name" value="'+esc(r.name)+'" style="min-width:90px"></td>'+
      '<td><select data-f="gender"><option value="女"'+(r.gender==="女"?" selected":"")+'>女</option><option value="男"'+(r.gender==="男"?" selected":"")+'>男</option></select>'+(r.gender?"":'<div class="small cs-red">未寫，請確認</div>')+'</td>'+
      '<td><input type="date" data-f="date" value="'+esc(p.date||"")+'" min="1900-01-01" max="2100-12-31"></td>'+
      '<td><input type="time" data-f="time" value="'+esc(p.time||"")+'"><div class="small muted">空白＝時間不詳</div></td>'+
      '<td>'+yearSel+'<div class="small">'+esc(interp.join("；"))+'</div>'+(r.warn.length?'<div class="small cs-amber">'+esc(r.warn.join("；"))+'</div>':"")+(bad?'<div class="small cs-red">'+esc(r.error)+'</div>':"")+'</td>'+
      '<td><input data-f="note" value="'+esc(r.note)+'" style="min-width:110px"></td></tr>';
  }
  function draw(U){
    var nRed=rows.filter(function(r){return r.parsed.needYear}).length, nBad=rows.filter(function(r){return r.error}).length;
    $("mvOut").innerHTML='<p class="small">解析出 '+rows.length+' 列'+(nRed?'，<span class="cs-red">'+nRed+' 列只有干支年，請選年份</span>':"")+(nBad?'，<span class="cs-red">'+nBad+' 列看不懂，已先取消勾選（可以手動填日期再勾選）</span>':"")+'。出生地預設台北，之後可在命例裡修改。</p>'+
      '<div class="tscroll"><table class="cs-move"><thead><tr><th>匯入</th><th>原文</th><th>姓名</th><th>性別</th><th>國曆生日</th><th>時間</th><th>解讀</th><th>備註</th></tr></thead><tbody>'+rows.map(rowHTML).join("")+'</tbody></table></div>'+
      '<p class="toolbar" style="margin-top:12px"><button class="btn-gold" id="mvGo">匯入勾選的命例</button><span class="small muted">同一個姓名＋生辰重複匯入，會更新同一位，不會多出一筆。</span></p><p class="small" role="status" id="mvMsg"></p>';
    $("mvOut").querySelectorAll("[data-year]").forEach(function(s){s.onchange=function(){
      var i=+s.dataset.year, r=rows[i], p=U.parseDate(r.dateText,{year:+s.value});r.parsed=p;
      var tr=s.closest("tr");tr.querySelector('[data-f="date"]').value=p.date||"";
    }});
    $("mvGo").onclick=function(){
      var grp=$("mvGroup").value.trim(), add=0, upd=0, skip=0;
      $("mvOut").querySelectorAll("tbody tr").forEach(function(tr){
        if(!tr.querySelector("[data-ok]").checked)return;
        var f=function(k){return tr.querySelector('[data-f="'+k+'"]').value.trim()};
        var name=f("name"), date=f("date"), time=f("time");
        if(!name||!date){skip++;return}
        var id=U.hashId(name,date,time), ex=CASES.get(id);
        CASES.upsert({id:id,name:name,gender:f("gender"),date:date,time:time||null,noTime:!time,city:ex?ex.city:0,solar:ex?ex.solar:true,note:f("note"),group:grp?[grp]:[]});
        if(ex)upd++;else add++;
      });
      $("mvMsg").innerHTML="匯入完成：新增 "+add+" 位、更新 "+upd+" 位"+(skip?"，略過 "+skip+" 列（缺姓名或日期）":"")+'。<a href="#/cases">到命例清單看看</a>';
    };
  }
}

/* ---------- 命例詳情 ---------- */
HUB.register("case",{title:"命例詳情",render:async function(el,params){
  var c=CASES.get(params.id||"");
  if(!c){el.innerHTML=HUB.pageHead("命例詳情","","life")+'<p class="notice">找不到這筆命例，可能已經永久刪除。</p><p><a class="btn-line" href="#/cases">回命例清單</a></p>';return}
  el.innerHTML='<header class="page-head"><div class="crumbs"><a href="#/">萬象羅盤</a> · <a href="#/cases">命例管理</a></div><h1>'+esc(full(c))+'</h1></header>';
  if(c.deletedAt)el.insertAdjacentHTML("beforeend",'<p class="notice">這筆命例在「最近刪除」裡。<button class="btn-line" id="cdRes">還原</button></p>');
  await HUB.need([HUB.DATA_FILES.cityNames,HUB.DATA_FILES.cities]).catch(function(){});
  var n=null, B=null, q=null, life=null;
  try{n=FT.birth.normalize(c,window.CITY_DATA);B=FT.bazi.chart(n)}catch(e){}
  try{q=HUB.quick(c)}catch(e){}
  try{life=FT.numbers.lifePath(c.date).life}catch(e){}
  var lunarTxt=B?B.lunarText:"";
  var kv=[["國曆生辰",esc(c.date)+(c.noTime||!c.time?"（時間不詳）":" "+esc(c.time))],["性別",esc(c.gender||"")],["出生地",esc(cityName(c.city))],
    ["農曆",esc(lunarTxt)],["八字",B?esc(B.pillars.map(function(p,i){return i===3&&p.unknown?"？？":p.gan+p.zhi}).join(" ")):""],["生肖",q?esc(q.animal):""],["太陽星座",q?esc(q.sign.n):""],["生命靈數",life!=null?life:""]]
    .filter(function(x){return x[1]!==""&&x[1]!=null});
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><div class="cs-badges">'+(c.isSelf?'<span class="tag gold">自己</span>':"")+(c.isClient?'<span class="tag cs-client">客戶</span>':"")+
    ((c.group||[]).length?'<span class="tag">分組：'+esc(c.group.join(" › "))+'</span>':"")+(c.tags||[]).map(function(t){return '<span class="tag">#'+esc(t)+'</span>'}).join("")+'</div>'+
    '<div class="mini-kv" style="margin-top:10px">'+kv.map(function(x){return '<div><span>'+x[0]+'</span>'+x[1]+'</div>'}).join("")+'</div>'+
    (c.note?'<p class="read" style="margin:12px 0 0;white-space:pre-wrap;font-size:15px">'+esc(c.note)+'</p>':"")+
    '<p class="toolbar" style="margin:12px 0 0"><a class="btn-line" href="#/cases?edit='+enc(c.id)+'">編輯資料</a>'+(c.isClient?'<a class="btn-line" href="#/crm?c='+enc(c.id)+'">客戶資料與收款</a>':"")+'<a class="btn-line" href="#/cases">回命例清單</a>'+(c.deletedAt?"":'<button class="btn-text cs-danger" id="cdDel">刪除</button>')+'</p></section>');
  /* 排盤入口 */
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><h2 style="font-size:18px">幫這位排盤</h2><p class="small muted">點下去會直接用這位的生辰排盤。</p><div class="mod-grid" style="margin-top:8px">'+
    CHARTS.map(function(x){var m=HUB.MODS[x[0]];
      return m?'<a class="mod-card" href="#/'+x[0]+'?case='+enc(c.id)+'"><span class="ic" aria-hidden="true">'+(m.icon||x[2])+'</span><span><b>'+esc(m.title||x[1])+'</b><small>'+esc(m.desc||"")+'</small></span></a>'
        :'<div class="mod-card cs-off" aria-disabled="true"><span class="ic" aria-hidden="true">'+x[2]+'</span><span><b>'+x[1]+'</b><small>準備中</small></span></div>'}).join("")+'</div></section>');
  /* 年表 */
  var ty=new Date().getFullYear();
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad" id="cdTL"><h2 style="font-size:18px">人生年表</h2><p class="small muted">把結婚、換工作、搬家、生病等大事記在年份上，依大運或大限分段，方便對照運勢。點年份會打開那一年的八字流年。</p>'+
    '<div class="toolbar"><label class="small muted" for="tlMode">分段方式</label><select id="tlMode"><option value="bazi">八字大運</option><option value="ziwei">紫微大限</option><option value="decade">每 10 年</option></select></div>'+
    '<form class="inline-form" id="tlForm" autocomplete="off"><div class="field" style="max-width:110px"><label for="tlY">年份</label><input id="tlY" type="number" min="1900" max="2100" value="'+ty+'" required></div>'+
    '<div class="field" style="max-width:110px"><label for="tlM">月份（可不選）</label><select id="tlM"><option value="">—</option>'+[1,2,3,4,5,6,7,8,9,10,11,12].map(function(m){return '<option value="'+m+'">'+m+' 月</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="tlT">發生什麼事</label><input id="tlT" maxlength="80" required placeholder="例如 結婚、轉職到科技業"></div><button class="btn-line" type="submit">加入年表</button></form>'+
    '<p class="small muted" role="status" id="tlMsg"></p><div id="tlBody" class="cs-tl"><p class="loading">整理中…</p></div></section>');
  /* 親屬關係 */
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><h2 style="font-size:18px">親屬與人脈</h2><p class="small muted">加一次就會在雙方都建立關係（例如加「父母」，對方那邊會自動出現「子女」）。</p><div id="relBody"></div></section>');
  /* 卦例 */
  var rs=CASES.readings.list({caseId:c.id});
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><h2 style="font-size:18px">這位的卦例</h2>'+(rs.length?'<div class="tscroll"><table><thead><tr><th>日期</th><th>類型</th><th>標題／問題</th><th>結果驗證</th></tr></thead><tbody>'+
    rs.map(function(r){var m=HUB.MODS[r.type];return '<tr><td>'+esc(fmtDate(r.createdAt))+'</td><td>'+esc(m?m.title:r.type)+'</td><td style="white-space:normal"><a href="#/'+esc(r.type)+'?reading='+enc(r.id)+'">'+esc(r.title||r.question||"（未命名）")+'</a>'+(r.summary?'<div class="small muted">'+esc(r.summary)+'</div>':"")+'</td><td style="white-space:normal">'+esc(r.outcome||"")+'</td></tr>'}).join("")+'</tbody></table></div>'
    :'<p class="small muted">還沒有卦例。在塔羅、六爻等占卜結果下方按「存成卦例」並選這位，就會出現在這裡。</p>')+'</section>');

  var $=HUB.$;
  var r0=$("cdRes");if(r0)r0.onclick=function(){CASES.restore(c.id);HUB.route()};
  var d0=$("cdDel");if(d0)d0.onclick=function(){if(confirm("要刪除「"+full(c)+"」嗎？"+CASES.KEEP_DAYS+" 天內可在「最近刪除」還原（含親屬關係）。")){CASES.remove(c.id);location.hash="#/cases"}};
  var modeKey="wanxiang.tlMode", mode=localStorage.getItem(modeKey)||"bazi";$("tlMode").value=mode;
  $("tlMode").onchange=function(){mode=this.value;localStorage.setItem(modeKey,mode);drawTL()};
  $("tlForm").onsubmit=function(e){e.preventDefault();
    try{c=CASES.addEvent(c.id,{year:+$("tlY").value,month:$("tlM").value||null,text:$("tlT").value.trim()});$("tlT").value="";$("tlM").value="";$("tlMsg").textContent="已加入。";drawTL()}catch(err){$("tlMsg").textContent=err.message}};
  async function drawTL(){
    var U=await util(), by=+String(c.date).slice(0,4), opt={birthYear:by,mode:mode,events:c.events||[],endYear:ty+10}, note="";
    if(mode==="bazi"){if(B&&B.dayun&&B.dayun.length)opt.dayun=B.dayun;else note="這筆生辰算不出大運，改用每 10 年分段。"}
    if(mode==="ziwei"){
      if(!n||n.noTime)note="紫微大限需要出生時間，改用每 10 年分段。";
      else{try{await HUB.need([HUB.DATA_FILES.iztro]);var a=iztro.astro.bySolar(n.y+"-"+n.m+"-"+n.d,hourIndex(n.hh,n.noTime),n.gender,true,"zh-TW");
        opt.decadal=a.palaces.map(function(p){return {name:p.name,gz:p.decadal.heavenlyStem+p.decadal.earthlyBranch,range:p.decadal.range}})}catch(e){note="紫微元件載入失敗，改用每 10 年分段。"}}
    }
    var T=U.timeline(opt), box=$("tlBody");if(!box)return;
    box.innerHTML=(note?'<p class="small cs-amber">'+esc(note)+'</p>':"")+T.segments.map(function(s){
      var years="";
      if(!s.outside){for(var y=s.startYear;y<=s.endYear;y++){var has=s.events.some(function(e){return +e.year===y});
        years+='<a href="#/bazi?case='+enc(c.id)+'&year='+y+'" class="'+(has?"has":"")+(y===ty?" now":"")+'" title="'+y+' 年（'+(y-by)+' 歲）">'+y+'</a>'}}
      var cur=!s.outside&&ty>=s.startYear&&ty<=s.endYear;
      return '<div class="tl-seg'+(cur?" cur":"")+'"><div class="tl-head"><b>'+esc(s.label)+'</b><span class="small muted">'+(s.outside?"":s.startYear+"–"+s.endYear+"・")+esc(s.sub)+(cur?"・現在":"")+'</span></div>'+
        (years?'<div class="tl-years">'+years+'</div>':"")+
        (s.events.length?'<ul class="tl-ev">'+s.events.map(function(e){return '<li><a href="#/bazi?case='+enc(c.id)+'&year='+e.year+'">'+e.year+' 年'+(e.month?e.month+' 月':"")+'</a> '+esc(e.text)+' <button class="btn-text" data-ev="'+esc(e.id!=null?e.id:e.idx)+'" aria-label="刪除事件">刪除</button></li>'}).join("")+'</ul>':"")+'</div>'}).join("");
    box.querySelectorAll("[data-ev]").forEach(function(b){b.onclick=function(){if(!confirm("刪除這個事件？"))return;c=CASES.removeEvent(c.id,b.dataset.ev)||c;drawTL()}});
  }
  function drawRel(){
    var rels=CASES.relations(c.id), others=CASES.list().filter(function(x){return x.id!==c.id}).sort(function(a,b){return nm(a).localeCompare(nm(b),"zh-Hant")});
    $("relBody").innerHTML=(rels.length?'<div class="cs-graph">'+relSVG(c,rels)+'</div><ul class="cs-rel">'+rels.map(function(r){return '<li><span class="tag">'+esc(r.type)+'</span> <a href="#/case?id='+enc(r.id)+'">'+esc(full(r.c))+'</a> <button class="btn-text" data-unrel="'+esc(r.id)+'">移除</button></li>'}).join("")+'</ul>'
      :'<p class="small muted">還沒有親屬或人脈關係。</p>')+
      (others.length?'<form class="inline-form" id="relForm" style="margin-top:10px"><div class="field" style="max-width:150px"><label for="relT">關係</label><select id="relT">'+CASES.REL_TYPES.map(function(t){return '<option value="'+t+'" title="'+esc(REL_HINT[t])+'">'+t+'</option>'}).join("")+'</select></div>'+
        '<div class="field"><label for="relC">對方</label><select id="relC">'+others.map(function(o){return '<option value="'+esc(o.id)+'">'+esc(full(o))+'（'+esc(o.date)+'）</option>'}).join("")+'</select></div><button class="btn-line" type="submit">加入關係</button></form><p class="small muted" id="relHint"></p>'
        :'<p class="small muted">要建立關係，請先<a href="#/cases?new=1">新增另一位命例</a>。</p>');
    var f=$("relForm");
    if(f){var hint=function(){$("relHint").textContent="「"+$("relT").value+"」："+REL_HINT[$("relT").value]+"。"};$("relT").onchange=hint;hint();
      f.onsubmit=function(e){e.preventDefault();try{CASES.relate(c.id,$("relC").value,$("relT").value);drawRel()}catch(err){$("relHint").textContent=err.message}}}
    $("relBody").querySelectorAll("[data-unrel]").forEach(function(b){b.onclick=function(){CASES.unrelate(c.id,b.dataset.unrel);drawRel()}});
  }
  drawTL();drawRel();
}});
function hourIndex(hh,noTime){if(noTime)return 6;return hh===23?12:Math.floor((hh+1)/2)}

/* 關聯圖：以這個人為中心，父母在上、子女在下、配偶在右、手足在左，其他關係在四個斜角 */
var REL_ANGLE={父母:-90,子女:90,配偶:0,手足:180,親戚:-150,介紹人:-30,介紹對象:30};
function relSVG(c,rels){
  var W=560,H=380,cx=W/2,cy=H/2,rx=200,ry=135,by={};
  rels.forEach(function(r){(by[r.type]=by[r.type]||[]).push(r)});
  var nodes=[];
  Object.keys(by).forEach(function(t){var list=by[t], base=REL_ANGLE[t]!=null?REL_ANGLE[t]:150, step=list.length>1?Math.min(26,100/(list.length-1)):0;
    list.forEach(function(r,i){var ang=(base+(i-(list.length-1)/2)*step)*Math.PI/180;nodes.push({r:r,x:cx+rx*Math.cos(ang),y:cy+ry*Math.sin(ang)})})});
  function box(x,y,label,center){var w=Math.max(64,Math.min(130,label.length*14+20));
    return '<rect x="'+(x-w/2).toFixed(1)+'" y="'+(y-16).toFixed(1)+'" width="'+w+'" height="32" rx="6" fill="'+(center?"rgba(217,181,106,.22)":"rgba(14,20,42,.92)")+'" stroke="'+(center?"var(--gold-bright)":"var(--line-gold)")+'"/>'+
      '<text x="'+x.toFixed(1)+'" y="'+(y+5).toFixed(1)+'" text-anchor="middle" font-size="14" fill="var(--ink)">'+esc(label)+'</text>'}
  function cut(s){s=String(s);return s.length>7?s.slice(0,7)+"…":s}
  var s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(nm(c))+'的親屬關係圖">';
  nodes.forEach(function(nd){var mx=(cx+nd.x)/2, my=(cy+nd.y)/2;
    s+='<line x1="'+cx+'" y1="'+cy+'" x2="'+nd.x.toFixed(1)+'" y2="'+nd.y.toFixed(1)+'" stroke="var(--line-gold)" stroke-width="1.4"/>'+
      '<rect x="'+(mx-22)+'" y="'+(my-10)+'" width="44" height="18" rx="3" fill="var(--void)"/><text x="'+mx.toFixed(1)+'" y="'+(my+4).toFixed(1)+'" text-anchor="middle" font-size="12" fill="var(--gold)">'+esc(nd.r.type)+'</text>'});
  nodes.forEach(function(nd){s+='<a href="#/case?id='+enc(nd.r.id)+'">'+box(nd.x,nd.y,cut(nm(nd.r.c)),false)+'</a>'});
  s+=box(cx,cy,cut(nm(c)),true);
  return s+'</svg>';
}
})();
