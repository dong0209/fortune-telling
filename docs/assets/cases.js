/* 命例簿與問卦紀錄（資料存在帳號裡，只有本人讀得到）
 * 命例：存多人的生辰，可排盤、與目前畫面上的命盤合盤；刪除先進「最近刪除」，30 天後永久刪除；可匯出、匯入 JSON。
 * 問卦紀錄：登入時每次起卦都存檔，事後回填應驗與心得。 */

var CASES={list:[],loaded:false,trash:false,q:"",group:"",tag:""};
// 命例數量上限只用來顯示，實際由資料庫的 case_limit() 把關
var CASE_LIMIT={free:5,paid:50,vip:null};
var REL_SYN={主管:"主管",老闆:"老闆",同事:"同事",下屬:"下屬"};
var setCaseCity=null;

function myTier(){var p=STATE.profile;return p&&!p.expired&&p.tier?p.tier:"free"}
function caseBirth(c){return c.date.replace(/-/g,"/")+"　"+(c.noTime||!c.time?"時辰不詳":c.time)+"・"+cityLabel(c.city)+"・"+c.gender}
function daysLeft(c){return Math.max(0,30-Math.floor((Date.now()-new Date(c.deletedAt).getTime())/864e5))}

async function loadCases(){
  if(!STATE.user){CASES.list=[];CASES.loaded=false;renderCases();return}
  try{await API.cases.purgeOld();CASES.list=await API.cases.list();CASES.loaded=true}
  catch(e){CASES.list=[];$("casesArea").innerHTML='<p class="err">命例簿載入失敗：'+esc(e.message)+'</p>';return}
  renderCases();
}

function renderCases(){
  var box=$("casesArea");
  if(!API.ready||!STATE.user){
    box.innerHTML='<div class="cases-empty"><p>命例簿存在你的帳號裡，登入後就能把家人、主管、同事的生辰存起來，隨時排盤、合盤。</p><button type="button" class="btn-gold" id="casesLogin">登入／註冊</button></div>';
    $("casesLogin").addEventListener("click",openLogin);updateCaseTab();return;
  }
  var active=CASES.list.filter(function(c){return !c.deletedAt}), deleted=CASES.list.filter(function(c){return c.deletedAt});
  // 最近刪除清空了（全部還原或永久刪除）就回到命例簿
  if(CASES.trash&&!deleted.length)CASES.trash=false;
  var groups=[], tags=[];
  active.forEach(function(c){if(c.group&&groups.indexOf(c.group)<0)groups.push(c.group);c.tags.forEach(function(t){if(tags.indexOf(t)<0)tags.push(t)})});
  var lim=CASE_LIMIT[myTier()];
  var shown=(CASES.trash?deleted:active).filter(function(c){
    if(CASES.trash)return true;
    var q=CASES.q.toLowerCase();
    return (!CASES.group||c.group===CASES.group)&&(!CASES.tag||c.tags.indexOf(CASES.tag)>=0)&&
      (!q||[c.label,c.relation,c.group,c.note,c.name].concat(c.tags).concat(c.events.map(function(e){return e.title})).join(" ").toLowerCase().indexOf(q)>=0);
  });
  box.innerHTML=(CASES.trash?
    '<div class="cases-bar"><b>最近刪除</b><span class="small muted">30 天後自動永久刪除</span><button type="button" class="btn-line" id="caseBack">回到命例簿</button></div>':
    '<div class="cases-bar"><input type="search" id="caseQ" placeholder="搜尋稱呼、標籤、備註、事件" value="'+esc(CASES.q)+'" aria-label="搜尋命例">'+
      '<select id="caseGroup" aria-label="分組"><option value="">全部分組</option>'+groups.map(function(g){return '<option'+(g===CASES.group?" selected":"")+'>'+esc(g)+'</option>'}).join("")+'</select>'+
      '<button type="button" class="btn-gold" id="caseNew">新增命例</button></div>'+
    (tags.length?'<div class="case-tags">'+tags.map(function(t){return '<button type="button" class="chip" data-tag="'+esc(t)+'" aria-pressed="'+(t===CASES.tag)+'">#'+esc(t)+'</button>'}).join("")+'</div>':"")+
    '<p class="small muted cases-count">已存 '+active.length+' 筆'+(lim!=null?'，'+TIER_NAME[myTier()]+'上限 '+lim+' 筆':'')+
      '　<button type="button" class="link-up" id="caseExport">匯出</button>・<label class="link-up">匯入<input type="file" id="caseImport" accept=".json,application/json" hidden></label>'+
      (deleted.length?'・<button type="button" class="link-up" id="caseTrash">最近刪除（'+deleted.length+'）</button>':'')+'</p>')+
    '<p class="small" id="caseMsg" role="status"></p>'+
    (shown.length?'<div class="case-grid">'+shown.map(caseCard).join("")+'</div>':
      '<p class="muted small">'+(CASES.trash?"沒有最近刪除的命例。":active.length?"沒有符合條件的命例。":"還沒有命例。按「新增命例」把第一個人存起來。")+'</p>');
  if(CASES.trash){$("caseBack").addEventListener("click",function(){CASES.trash=false;renderCases()})}
  else{
    $("caseQ").addEventListener("input",function(){CASES.q=this.value;var pos=this.selectionStart;renderCases();$("caseQ").focus();$("caseQ").setSelectionRange(pos,pos)});
    $("caseGroup").addEventListener("change",function(){CASES.group=this.value;renderCases()});
    $("caseNew").addEventListener("click",function(){openCase(null)});
    $("caseExport").addEventListener("click",exportCases);
    $("caseImport").addEventListener("change",function(){if(this.files[0])importCases(this.files[0]);this.value=""});
    if($("caseTrash"))$("caseTrash").addEventListener("click",function(){CASES.trash=true;renderCases()});
    box.querySelectorAll(".case-tags .chip").forEach(function(b){b.addEventListener("click",function(){CASES.tag=CASES.tag===b.dataset.tag?"":b.dataset.tag;renderCases()})});
  }
  box.querySelectorAll("[data-act]").forEach(function(b){b.addEventListener("click",function(){caseAction(b.dataset.act,b.closest("[data-id]").dataset.id)})});
  updateCaseTab();
}

function caseCard(c){
  var ev=c.events.slice().sort(function(a,b){return a.date<b.date?1:-1});
  return '<article class="case-card" data-id="'+c.id+'"><header><b>'+esc(c.label)+'</b><span class="pill">'+esc(c.relation)+'</span>'+(c.group?'<span class="small muted">'+esc(c.group)+'</span>':'')+'</header>'+
    '<p class="small">'+esc(caseBirth(c))+'</p>'+
    (c.tags.length?'<p class="small case-tag-line">'+c.tags.map(function(t){return '#'+esc(t)}).join(" ")+'</p>':'')+
    (c.note?'<p class="small muted">'+esc(c.note)+'</p>':'')+
    (ev.length?'<ul class="case-tl">'+ev.slice(0,3).map(function(e){return '<li><span class="num">'+esc(e.date)+'</span>'+esc(e.title)+'</li>'}).join("")+(ev.length>3?'<li class="muted">還有 '+(ev.length-3)+' 筆事件</li>':'')+'</ul>':'')+
    '<div class="case-acts">'+(c.deletedAt?
      '<span class="small muted">'+daysLeft(c)+' 天後永久刪除</span><button type="button" class="btn-line" data-act="restore">還原</button><button type="button" class="btn-text" data-act="destroy">永久刪除</button>':
      '<button type="button" class="btn-gold" data-act="view">排盤</button><button type="button" class="btn-line" data-act="syn">與目前命盤合盤</button><button type="button" class="btn-text" data-act="edit">編輯</button><button type="button" class="btn-text" data-act="del">刪除</button>')+
    '</div></article>';
}

function caseMsg(t,err){var m=$("caseMsg");if(m){m.textContent=t;m.className="small"+(err?" err":"")}}
async function caseAction(act,id){
  var c=CASES.list.filter(function(x){return x.id===id})[0];if(!c)return;
  try{
    if(act==="view")return viewCase(c);
    if(act==="syn")return synWithCase(c);
    if(act==="edit")return openCase(c);
    if(act==="del"){await API.cases.softDelete(id);await loadCases();caseMsg("已移到最近刪除，30 天內可以還原。");return}
    if(act==="restore"){await API.cases.restore(id);await loadCases();caseMsg("已還原。");return}
    if(act==="destroy"){if(!confirm("永久刪除「"+c.label+"」？這個動作無法復原。"))return;await API.cases.destroy(id);await loadCases();caseMsg("已永久刪除。");return}
  }catch(e){caseMsg(e.message,true)}
}

/* ---------- 從命例排盤、合盤 ---------- */
function viewCase(c){
  exitSample();$("sampleNote").hidden=true;
  // 看別人的命盤時不顯示「記住我的生辰」，免得把對方存成自己的生辰
  STATE.viewing=c.label;$("remember").checked=false;
  fillForm({date:c.date,time:c.time,noTime:c.noTime,gender:c.gender,city:c.city,name:c.name,q:$("q").value,yrs:$("yrs").value,solar:c.solar});
  setMode("report");$("modeTabs").scrollIntoView({block:"start"});run();
}
function backToMine(){
  STATE.viewing=null;
  if(STATE.birth){fillForm(STATE.birth);$("remember").checked=true;run()}
  else expandForm(true);
}
// 以目前畫面上的命盤為「我」，帶入命例做主管／同事合盤（VIP）
function synWithCase(c){
  if(!STATE.input){caseMsg("請先推演自己的命盤，再和命例合盤。",true);return}
  setMode("report");
  $("sy-rel").value=REL_SYN[c.relation]||"同事";$("sy-name").value=c.label.slice(0,12);$("sy-bd").value=c.date;
  $("sy-notime").checked=!!c.noTime||!c.time;$("sy-bt").disabled=$("sy-notime").checked;$("sy-bt").value=c.time||"";
  (c.gender==="男"?$("sy-gM"):$("sy-gF")).checked=true;
  SYN_CITY=c.city;
  $("t-syn").click();$("toolbox").scrollIntoView({block:"start"});
  if(myTier()==="vip")runSynastry();
}

/* ---------- 新增、編輯 ---------- */
function eventRow(e){
  return '<div class="ce-ev"><input type="date" aria-label="事件日期" value="'+esc(e.date||"")+'"><input type="text" aria-label="事件" maxlength="40" placeholder="例如 轉職到新公司" value="'+esc(e.title||"")+'"><button type="button" class="btn-text" aria-label="刪除這筆事件">✕</button></div>';
}
function bindEventRows(){$("ceEvents").querySelectorAll(".ce-ev button").forEach(function(b){b.onclick=function(){b.parentNode.remove()}})}
function openCase(c){
  var lim=CASE_LIMIT[myTier()], n=CASES.list.filter(function(x){return !x.deletedAt}).length;
  if(!c&&lim!=null&&n>=lim){caseMsg(TIER_NAME[myTier()]+"最多存 "+lim+" 筆命例，升級方案或刪除舊的命例後再新增。",true);return}
  if(!setCaseCity)setCaseCity=cityCombo("ceCityInput","ceCityList","ceCity");
  c=c||{label:"",relation:"家人",group:"",tags:[],date:"",time:"",noTime:false,gender:"女",city:+$("city").value||0,name:"",solar:true,note:"",events:[]};
  $("caseTitle").textContent=c.id?"編輯命例":"新增命例";
  $("ceId").value=c.id||"";$("ceLabel").value=c.label;$("ceRel").value=c.relation;$("ceGroup").value=c.group;$("ceTags").value=c.tags.join(", ");
  $("ceDate").value=c.date;$("ceTime").value=c.time||"";$("ceNoTime").checked=!!c.noTime;$("ceTime").disabled=!!c.noTime;
  (c.gender==="男"?$("ceM"):$("ceF")).checked=true;$("ceName").value=c.name||"";setCaseCity(c.city);$("ceSolar").checked=c.solar!==false;$("ceNote").value=c.note||"";
  $("ceEvents").innerHTML=c.events.map(eventRow).join("");bindEventRows();
  var groups=[];CASES.list.forEach(function(x){if(x.group&&groups.indexOf(x.group)<0)groups.push(x.group)});
  $("ceGroups").innerHTML=groups.map(function(g){return '<option value="'+esc(g)+'">'}).join("");
  $("ceErr").hidden=true;$("caseDlg").showModal();$("ceLabel").focus();
}
function readCase(){
  var noTime=$("ceNoTime").checked||!$("ceTime").value;
  return {id:$("ceId").value||null,label:$("ceLabel").value.trim(),relation:$("ceRel").value,group:$("ceGroup").value.trim(),
    tags:$("ceTags").value.split(/[,，、\s]+/).map(function(t){return t.replace(/^#/,"").trim()}).filter(Boolean).filter(function(t,i,a){return a.indexOf(t)===i}).slice(0,10),
    date:$("ceDate").value,time:noTime?null:$("ceTime").value,noTime:noTime,gender:$("ceM").checked?"男":"女",city:+$("ceCity").value,name:$("ceName").value.trim(),solar:$("ceSolar").checked,note:$("ceNote").value.trim(),
    events:[].map.call($("ceEvents").querySelectorAll(".ce-ev"),function(r){var i=r.querySelectorAll("input");return {date:i[0].value,title:i[1].value.trim()}}).filter(function(e){return e.date&&e.title})};
}
function validCase(c){
  if(!c.label)return "請輸入稱呼。";
  if(!c.date)return "請輸入出生日期。";
  if(c.date<"1920-01-01"||c.date>"2025-12-31")return "出生日期需介於 1920 到 2025 年之間。";
  if(c.name&&!/^[㐀-鿿豈-﫿]{2,5}$/.test(c.name))return "姓名請輸入 2 到 5 個中文字，或留白。";
  return null;
}
async function saveCase(e){
  e.preventDefault();var c=readCase(), bad=validCase(c);
  if(bad){$("ceErr").textContent=bad;$("ceErr").hidden=false;return}
  $("ceSave").disabled=true;
  try{await API.cases.save(c);$("caseDlg").close();await loadCases();caseMsg(c.id?"已更新「"+c.label+"」。":"已新增「"+c.label+"」。")}
  catch(err){$("ceErr").textContent=err.message;$("ceErr").hidden=false}
  finally{$("ceSave").disabled=false}
}

/* ---------- 匯出、匯入 ---------- */
async function exportCases(){
  try{
    var divs=await API.divs.list();
    var data={app:"職運羅盤",version:1,exportedAt:new Date().toISOString(),
      cases:CASES.list.filter(function(c){return !c.deletedAt}).map(function(c){var o=Object.assign({},c);delete o.id;delete o.deletedAt;delete o.updatedAt;return o}),
      divinations:divs.map(function(d){return {question:d.question,result:d.result,outcome:d.outcome,outcomeNote:d.outcome_note,createdAt:d.created_at}})};
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:"application/json"}));
    a.download="職運羅盤命例_"+ymd(new Date())+".json";document.body.appendChild(a);a.click();a.remove();
    caseMsg("已匯出 "+data.cases.length+" 筆命例、"+data.divinations.length+" 筆問卦紀錄。");
  }catch(e){caseMsg("匯出失敗："+e.message,true)}
}
async function importCases(file){
  var data;try{data=JSON.parse(await file.text())}catch(e){caseMsg("檔案不是有效的 JSON。",true);return}
  if(!data||data.app!=="職運羅盤"||!Array.isArray(data.cases)){caseMsg("這不是職運羅盤匯出的檔案。",true);return}
  var ok=0, skipped=0, stop=null;
  for(var i=0;i<data.cases.length;i++){
    var c=data.cases[i];c={label:String(c.label||"").slice(0,20),relation:c.relation,group:c.group,tags:Array.isArray(c.tags)?c.tags.slice(0,10):[],date:c.date,time:c.time,noTime:!!c.noTime,
      gender:c.gender==="男"?"男":"女",city:+c.city||0,name:c.name,solar:c.solar!==false,note:c.note,events:Array.isArray(c.events)?c.events.slice(0,100):[]};
    if(validCase(c)){skipped++;continue}
    try{await API.cases.save(c);ok++}catch(e){stop=e.message;break}
  }
  var dv=0;
  if(!stop&&Array.isArray(data.divinations))for(var j=0;j<data.divinations.length;j++){
    var d=data.divinations[j];if(!d||!d.question||!d.result)continue;
    try{var row=await API.divs.add(String(d.question).slice(0,40),d.result);if(row&&d.outcome)await API.divs.mark(row.id,d.outcome,d.outcomeNote);dv++}catch(e){stop=e.message;break}
  }
  await loadCases();await loadDivs();
  caseMsg("匯入 "+ok+" 筆命例"+(dv?"、"+dv+" 筆問卦紀錄":"")+(skipped?"，略過 "+skipped+" 筆資料不完整的命例":"")+(stop?"。中途停止："+stop:"。"),!!stop);
}

function updateCaseTab(){var s=document.querySelector('#modeTabs [data-m="cases"] small');if(s)s.textContent=STATE.user?"已存 "+CASES.list.filter(function(c){return !c.deletedAt}).length+" 人":"存下身邊的人"}

/* ---------- 問卦紀錄 ---------- */
var DIVS={list:[],q:"",more:false};
var OUTCOME={hit:"應驗",partial:"部分應驗",miss:"未應驗"};
async function loadDivs(){
  if(!STATE.user){DIVS.list=[];renderDivHist();return}
  try{DIVS.list=await API.divs.list()}catch(e){DIVS.list=[]}
  renderDivHist();
}
async function saveDivination(d){
  if(!STATE.user)return;
  try{var row=await API.divs.add(d.question,d);if(row){DIVS.list.unshift(row);renderDivHist()}}catch(e){}
}
function renderDivHist(){
  var box=$("dvHist");if(!box)return;
  if(!API.ready||!STATE.user){box.innerHTML='<p class="small muted">登入後每一卦都會存成紀錄，事後可以回填準不準。</p>';return}
  if(!DIVS.list.length){box.innerHTML='<p class="small muted">問卦紀錄：起的每一卦都會存在這裡，事後可以回填準不準。</p>';return}
  var q=DIVS.q.toLowerCase(), list=DIVS.list.filter(function(d){return !q||d.question.toLowerCase().indexOf(q)>=0||(d.outcome_note||"").toLowerCase().indexOf(q)>=0});
  var marked=DIVS.list.filter(function(d){return d.outcome}), hit=marked.filter(function(d){return d.outcome==="hit"}).length;
  var shown=DIVS.more?list:list.slice(0,10);
  box.innerHTML='<div class="dv-hist-head"><h3>問卦紀錄</h3><span class="small muted">共 '+DIVS.list.length+' 卦'+(marked.length?'，已回填 '+marked.length+' 卦，其中應驗 '+hit+' 卦':'')+'</span>'+
    '<input type="search" id="dvHistQ" placeholder="搜尋問題或心得" aria-label="搜尋問卦紀錄" value="'+esc(DIVS.q)+'"></div>'+
    '<ul class="dv-list">'+shown.map(function(d){var r=d.result||{};
      return '<li data-id="'+d.id+'"><div class="dv-row"><span class="num small muted">'+esc(String(d.created_at).slice(0,10))+'</span><b>「'+esc(d.question)+'」</b>'+(r.luck?'<span class="pill '+(LUCK_CLASS[r.luck]||"")+'">'+esc(r.luck)+'</span>':'')+
        '<span class="small muted">'+esc(r.ben&&r.bian?r.ben.name+" → "+r.bian.name:"")+'</span><button type="button" class="btn-text" data-dv="show">看卦</button><button type="button" class="btn-text" data-dv="del">刪除</button></div>'+
        '<div class="dv-outcome" role="group" aria-label="這一卦準不準">'+["hit","partial","miss"].map(function(k){return '<button type="button" class="chip" data-o="'+k+'" aria-pressed="'+(d.outcome===k)+'">'+OUTCOME[k]+'</button>'}).join("")+
        '<input type="text" maxlength="300" placeholder="事後心得（選填）" aria-label="事後心得" value="'+esc(d.outcome_note||"")+'"></div></li>'}).join("")+'</ul>'+
    (list.length>10&&!DIVS.more?'<button type="button" class="btn-line" id="dvMore">顯示全部 '+list.length+' 卦</button>':'');
  $("dvHistQ").addEventListener("input",function(){DIVS.q=this.value;var pos=this.selectionStart;renderDivHist();$("dvHistQ").focus();$("dvHistQ").setSelectionRange(pos,pos)});
  if($("dvMore"))$("dvMore").addEventListener("click",function(){DIVS.more=true;renderDivHist()});
  box.querySelectorAll(".dv-list li").forEach(function(li){
    var d=DIVS.list.filter(function(x){return x.id===li.dataset.id})[0], note=li.querySelector(".dv-outcome input");
    li.querySelectorAll("[data-o]").forEach(function(b){b.addEventListener("click",async function(){
      var o=d.outcome===b.dataset.o?null:b.dataset.o;
      try{await API.divs.mark(d.id,o,note.value.trim());d.outcome=o;d.outcome_note=note.value.trim();renderDivHist()}catch(e){alert("儲存失敗："+e.message)}})});
    note.addEventListener("change",async function(){try{await API.divs.mark(d.id,d.outcome,note.value.trim());d.outcome_note=note.value.trim()}catch(e){alert("儲存失敗："+e.message)}});
    li.querySelector('[data-dv="show"]').addEventListener("click",function(){renderDivine(d.result,"這是 "+String(d.created_at).slice(0,10)+" 起的卦。");$("dvOut").scrollIntoView({block:"nearest"})});
    li.querySelector('[data-dv="del"]').addEventListener("click",async function(){if(!confirm("刪除這筆問卦紀錄？"))return;try{await API.divs.remove(d.id);DIVS.list=DIVS.list.filter(function(x){return x.id!==d.id});renderDivHist()}catch(e){alert("刪除失敗："+e.message)}});
  });
}

function bindCases(){
  $("caseForm").addEventListener("submit",saveCase);
  $("ceNoTime").addEventListener("change",function(){$("ceTime").disabled=this.checked});
  $("ceAddEvent").addEventListener("click",function(){$("ceEvents").insertAdjacentHTML("beforeend",eventRow({}));bindEventRows();var r=$("ceEvents").lastElementChild;r.querySelector("input").focus()});
}
bindCases();
