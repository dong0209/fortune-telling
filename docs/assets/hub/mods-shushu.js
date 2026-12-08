/* 術數：大六壬、奇門遁甲（起課、存成卦例、從卦例重繪） */
(function(){
var esc=HUB.esc, C=FT.core;
var GAN=C.GAN, ZHI=C.ZHI;
function $(id){return document.getElementById(id)}
function pad(n){return (n<10?"0":"")+n}
function nowParts(){var d=new Date();return {date:d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()),time:pad(d.getHours())+":"+pad(d.getMinutes())}}
function parseDT(date,time){var a=(date||"").split("-").map(Number), b=(time||"12:00").split(":").map(Number);
  if(a.length!==3||!a[0]||a[0]<1901||a[0]>2099)throw new Error("請輸入 1901 到 2099 年之間的日期");return {y:a[0],m:a[1],d:a[2],hh:b[0]||0,mm:b[1]||0}}
function dtText(t){return t.y+"-"+pad(t.m)+"-"+pad(t.d)+" "+pad(t.hh)+":"+pad(t.mm)}
/* 設定（各自存在這台裝置） */
function getOpts(key,def){try{return Object.assign({},def,JSON.parse(localStorage.getItem(key))||{})}catch(e){return Object.assign({},def)}}
function setOpts(key,o){localStorage.setItem(key,JSON.stringify(o))}
if(window.CASES&&CASES.registerExport){CASES.registerExport("wanxiang.liuren.opts");CASES.registerExport("wanxiang.qimen.opts")}
function opt(list,val){return list.map(function(x){return '<option value="'+esc(x[0])+'"'+(String(x[0])===String(val)?" selected":"")+'>'+esc(x[1])+'</option>'}).join("")}
function zhiOpts(val,extra){return (extra||"")+ZHI.map(function(z,i){return '<option value="'+i+'"'+(String(i)===String(val)?" selected":"")+'>'+z+'</option>'}).join("")}
function ganOpts(val){return GAN.map(function(z,i){return '<option value="'+i+'"'+(String(i)===String(val)?" selected":"")+'>'+z+'</option>'}).join("")}
function term(kind,key,label,cls){return '<button type="button" class="ss-term'+(cls?" "+cls:"")+'" data-k="'+esc(kind)+'" data-t="'+esc(key)+'">'+esc(label==null?key:label)+'</button>'}
var DISCLAIMER='<p class="small muted" style="margin:10px 0 0">以上白話說明為本站原創整理，僅供參考，不構成任何決策建議。</p>';

/* ---------- 點字看說明（本站白話＋小百科＋典籍出處名稱） ---------- */
var WIKI=null;
/* 先比詞條名稱，再比別名（陣列或以頓號分隔的字串），最後比 match.value */
function wikiAlias(w){var a=w.alias;return Array.isArray(a)?a:typeof a==="string"?a.split(/[、,，\s]+/):[]}
function wikiFind(sys,t){if(!WIKI||!t)return null;var list=WIKI.filter(function(w){return w&&w.sys===sys});
  return list.filter(function(w){return w.term===t})[0]||list.filter(function(w){return wikiAlias(w).indexOf(t)>=0})[0]||list.filter(function(w){return w.match&&w.match.value!=null&&w.match.value===t})[0]||null}
/* 盤面互動：點宮格（整格都可點）→ 盤下方出現大按鈕清單，列出這一格的每個項目，
 * 手機不必瞄準小字；說明框移到被點的區塊正下方，並捲到看得見的位置。 */
var CELL_SEL=".ss-cell,.ss-qc,.ss-ke";
var KIND_LABEL={gen:"天將",zhi:"地支",lq:"六親",chuan:"三傳",kong:"空亡",god:"八神",star:"九星",door:"八門",stem:"天干",ma:"馬星"};
function chipLabel(b){
  var k=b.dataset.k, lab=KIND_LABEL[k]||"";
  if(k==="zhi"&&b.closest(".ss-hv"))lab="天盤";
  if(k==="stem")lab=b.classList.contains("hv")?"天盤干":b.closest(".ss-qe")?"中宮":"地盤干";
  return (lab?lab+" ":"")+b.dataset.t;
}
function placeBox(box,after){
  if(after&&after.parentNode&&box.previousElementSibling!==after)after.parentNode.insertBefore(box,after.nextSibling);
}
function reveal(x){
  if(!x||!x.getBoundingClientRect)return;var r=x.getBoundingClientRect(), vh=window.innerHeight||document.documentElement.clientHeight;
  if(r.top<0||r.bottom>vh)x.scrollIntoView({behavior:"smooth",block:r.height>vh*.8?"start":"nearest"});
}
function anchorOf(b){
  return b.closest(".ss-pick")||b.closest(".ss-plate,.ss-qm,.ss-kes,.tscroll,.mini-kv,.kv")||b.closest("p,div");
}
function showTerm(root,b,anchor){
  var box=root._ssBox, lookup=root._ssLookup, sys=root._ssSys;
  root.querySelectorAll(".ss-term.on").forEach(function(x){x.classList.remove("on")});b.classList.add("on");
  var info=lookup(b.dataset.k,b.dataset.t)||{title:b.dataset.t,body:"這個項目的說明準備中。"};
  var wk=wikiFind(sys,info.wiki||b.dataset.t)||(info.wiki2?wikiFind(sys,info.wiki2):null);
  box.innerHTML='<button type="button" class="ss-info-x" aria-label="關閉說明">×</button><h3>'+esc(info.title)+'</h3><p class="read" style="margin:4px 0">'+esc(info.body||"這個項目的說明準備中。")+'</p>'+
    (wk?'<div class="card-read"><p class="small" style="margin:0 0 4px;color:var(--gold)">小百科・'+esc(wk.term)+'</p><p class="small" style="margin:0">'+esc(wk.body)+'</p></div>':"")+
    (info.src?'<p class="small muted" style="margin:6px 0 0">名稱出處：'+esc(info.src)+'</p>':"");
  placeBox(box,anchor||anchorOf(b));
  box.hidden=false;
  reveal(box);
}
function openPick(root,cell,first){
  var terms=[].slice.call(cell.querySelectorAll(".ss-term"));if(!terms.length)return;
  var host=cell.closest(".ss-plate,.ss-qm,.ss-kes")||cell;
  var pk=root.querySelector(".ss-pick");
  if(!pk){pk=document.createElement("div");pk.className="ss-pick";pk.setAttribute("role","group")}
  if(pk.previousElementSibling!==host)host.parentNode.insertBefore(pk,host.nextSibling);
  root.querySelectorAll(".ss-sel").forEach(function(x){x.classList.remove("ss-sel")});cell.classList.add("ss-sel");
  var cap=cell.getAttribute("data-cap")||"";
  pk.setAttribute("aria-label",(cap||"這一格")+"的項目");
  pk.innerHTML='<p class="ss-pick-h">'+esc(cap||"這一格")+'<span class="muted">：點選要看的項目</span></p><div class="ss-pick-row">'+
    terms.map(function(t,i){return '<button type="button" class="ss-term ss-chip" data-k="'+esc(t.dataset.k)+'" data-t="'+esc(t.dataset.t)+'" data-i="'+i+'">'+esc(chipLabel(t))+'</button>'}).join("")+'</div>';
  var idx=Math.max(0,terms.indexOf(first));
  showTerm(root,pk.querySelectorAll(".ss-chip")[idx],pk);
  /* 讓「按鈕清單＋說明」一起看得見；放不下就至少讓清單頂端靠上 */
  var a=pk.getBoundingClientRect(), z=root._ssBox.getBoundingClientRect(), vh=window.innerHeight||document.documentElement.clientHeight;
  if(a.top<60||z.bottom>vh)window.scrollBy({top:a.top-70,behavior:"smooth"});
}
function bindInfo(root,box,sys,lookup){
  HUB.data("wiki").then(function(w){WIKI=Array.isArray(w)?w:null});
  root._ssBox=box;root._ssLookup=lookup;root._ssSys=sys;
  if(root._ssBound)return;root._ssBound=true;
  root.addEventListener("click",function(e){
    /* 巢狀綁定（#view 與結果區）只讓最內層處理一次；說明框已不在這個區塊時不處理 */
    if(e._ssDone)return;
    var box=root._ssBox;if(!box||!box.isConnected||!root.contains(box))return;
    e._ssDone=true;
    if(e.target.closest(".ss-info-x")){box.hidden=true;root.querySelectorAll(".ss-term.on").forEach(function(x){x.classList.remove("on")});return}
    var b=e.target.closest(".ss-term");
    var cell=!e.target.closest(".ss-pick")&&e.target.closest(CELL_SEL);
    if(cell&&root.contains(cell)){openPick(root,cell,b);return}
    if(!b||!root.contains(b))return;
    showTerm(root,b);
  });
}

/* ---------- 卦例：存檔與事後驗證 ---------- */
function caseOptions(sel){
  var list=window.CASES?CASES.list():[];
  return '<option value="">（不指定）</option>'+list.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===sel?" selected":"")+'>'+esc(c.nick||c.name||c.date)+(c.isSelf?"（自己）":"")+'</option>'}).join("");
}
function saveBox(type,getData){
  var id="sv"+type;
  return {html:'<section class="panel-box pad ss-save"><h2 style="font-size:17px">存成卦例</h2><div class="form-grid">'+
    '<div class="field"><label for="'+id+'T">標題</label><input id="'+id+'T" maxlength="40"></div>'+
    '<div class="field"><label for="'+id+'C">這是幫誰占的（選填）</label><select id="'+id+'C">'+caseOptions("")+'</select></div></div>'+
    '<button class="btn-gold" type="button" id="'+id+'B">存成卦例</button> <span class="small muted" id="'+id+'S" role="status"></span></section>',
    bind:function(){
      var b=$(id+"B");if(!b)return;var d=getData();$(id+"T").value=d.title;
      b.onclick=function(){
        if(!window.CASES){$(id+"S").textContent="卦例功能尚未載入";return}
        var dd=getData();
        var r=CASES.readings.save({type:type,title:$(id+"T").value.trim()||dd.title,question:dd.question||"",caseId:$(id+"C").value||null,data:dd.data,summary:dd.summary});
        $(id+"S").innerHTML='已存檔。<a href="#/'+type+'?reading='+encodeURIComponent(r.id)+'">打開這筆卦例</a>';
      };
    }};
}
function readingEditor(r){
  var c=r.caseId&&window.CASES?CASES.get(r.caseId):null;
  return {html:'<section class="panel-box pad ss-save"><p class="eyebrow"><span>卦例</span>Saved Reading</p><h2 style="font-size:19px;margin:0 0 4px">'+esc(r.title||"未命名卦例")+'</h2>'+
    '<p class="small muted" style="margin:0">建立於 '+esc((r.createdAt||"").slice(0,16).replace("T"," "))+(c?"・對象："+esc(c.nick||c.name):"")+'</p>'+
    (r.question?'<p class="read" style="margin:8px 0 0">問題：'+esc(r.question)+'</p>':"")+
    '<div class="form-grid" style="margin-top:12px"><div class="field" style="grid-column:1/-1"><label for="rdI">我的解讀</label><textarea id="rdI" rows="3">'+esc(r.interpretation||"")+'</textarea></div>'+
    '<div class="field" style="grid-column:1/-1"><label for="rdO">事後結果（驗證）</label><textarea id="rdO" rows="2">'+esc(r.outcome||"")+'</textarea></div>'+
    '<div class="field"><label for="rdD">結果日期</label><input type="date" id="rdD" value="'+esc(r.outcomeDate||"")+'"></div></div>'+
    '<button class="btn-gold" type="button" id="rdSave">儲存解讀與結果</button> <span class="small muted" id="rdS" role="status"></span> <a class="btn-text" href="#/'+esc(r.type)+'">重新起課</a></section>',
    bind:function(){$("rdSave").onclick=function(){
      var cur=CASES.readings.get(r.id)||r;
      CASES.readings.save(Object.assign({},cur,{interpretation:$("rdI").value.trim(),outcome:$("rdO").value.trim(),outcomeDate:$("rdD").value||null}));
      $("rdS").textContent="已儲存。";
    }}};
}
function loadReading(el,params,type){
  if(!params.reading)return null;
  var r=window.CASES?CASES.readings.get(params.reading):null;
  if(!r||r.type!==type){el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><p class="notice">找不到這筆卦例，可能已被刪除。</p><a class="btn-line" href="#/'+type+'">重新起課</a></section>');return false}
  return r;
}

/* ===================== 大六壬 ===================== */
var LR=FT.liuren;
var LR_DEF={exact:true,guiren:"common",dayNight:"maoyou",ziChange:"23",forceDay:"auto"};
var JIANG_TEXT={神后:"子位水神，多主女性、隱私與暗中進行的事。",大吉:"丑位土神，主田宅、長輩與喜慶之事。",功曹:"寅位木神，主公務、文書與官方往來。",太衝:"卯位木神，主門戶、車船與出入變動。",
  天罡:"辰位土神，剛強好鬥，主權柄與爭執。",太乙:"巳位火神，主文書、光亮與手藝。",勝光:"午位火神，主消息、文明與快速推進。",小吉:"未位土神，主飲食、宴會與婚嫁。",
  傳送:"申位金神，主道路、傳遞與行人往來。",從魁:"酉位金神，主錢財、交易與私下往來。",河魁:"戌位土神，主印信、聚眾，也主欺瞞。",登明:"亥位水神，主徵召、隱藏與計謀。"};
var SS_TEXT={日德:"化解災厄的吉神，臨課傳多主逢凶化吉。",日祿:"代表俸祿、衣食與穩定收入。",羊刃:"剛猛之神，主衝動、傷災，也主魄力。",驛馬:"主走動、出差、遷移與變化。",
  丁馬:"旬中丁神，主突然的變動與遠行。",華蓋:"主孤高、思考、宗教與藝術。",桃花:"主人緣、感情與交際。",天喜:"主喜慶、好消息與婚嫁之喜。"};
var KETI_TEXT={元首:"一課上剋下，名為元首，事情由上而起，主動權在尊長或自己。",重審:"一課下賊上，名為重審，事情由下而起，多需反覆審慎。",知一:"比用課，在幾個選項中擇其相近者，凡事宜求同、擇一而行。",
  涉害:"涉害課，事情經歷曲折才有結果。",見機:"涉害深度相同而取孟位，宜見機而動。",察微:"涉害深度相同而取仲位，宜細察微小徵兆。",綴瑕:"深度與孟仲皆同，取干支上神，事情牽連較多。",
  蒿矢:"上神遙剋日干，如以蒿草為箭，力量輕，禍福都不深。",彈射:"日干遙剋上神，如以彈丸射物，力量有限。",虎視轉蓬:"昂星陽日，主動盪不安、奔波。",冬蛇掩目:"昂星陰日，主隱晦不明、宜靜待。",
  別責:"四課不備，借他神發用，事情多有依附或旁生枝節。",蕪淫:"四課不備，常關乎感情或人際上的不專一。",八專:"干支同位，內外不分，事情多糾纏、反覆。",自任:"伏吟陽日（或有剋），自我主張、宜守成。",自信:"伏吟陰日，事情停滯，宜靜觀其變。",杜傳:"伏吟初傳自刑而改取他神。",
  無依:"返吟有剋，主反覆往返、無所依靠。",井欄射:"返吟無剋，取驛馬發用，主奔走變動。",無親:"返吟無剋的別名，主人情冷淡、往來反覆。",潤下:"三傳成水局，主流動、智謀。",炎上:"三傳成火局，主光明、急速。",曲直:"三傳成木局，主生長、仁和。",從革:"三傳成金局，主變革、決斷。",
  稼穡:"三傳皆土，主遲緩、穩重、與田宅有關。",元胎:"三傳皆孟，主事情初生、孕育新局。",進茹:"三傳連珠而進，事情向前推展。",退茹:"三傳連珠而退，宜退守。",間傳順進:"三傳隔位順行，事情一步一步推進。",間傳逆退:"三傳隔位逆行，事情有倒退之象。"};
function lrLookup(kind,t){
  var SRC="《大六壬大全》";
  if(kind==="zhi"){var i=ZHI.indexOf(t);var jn=LR.JIANG_NAME[i];return {title:t+"（"+jn+"）",body:JIANG_TEXT[jn]||"",src:SRC,wiki:jn,wiki2:"十二月將名稱"}}
  if(kind==="gen")return {title:t,body:LR.TEXT.generals[t]||"",src:SRC,wiki2:"十二天將"};
  if(kind==="lq")return {title:"六親・"+t,body:LR.TEXT.liuqin[t]+"（以日干為「我」，看與各支的五行生剋。）",src:"六親取法見《大六壬大全》"};
  if(kind==="method")return {title:"九宗門・"+t,body:LR.TEXT.method[t]||"",src:"九宗門見《大六壬大全》、《六壬指南》",wiki2:"九宗門"};
  if(kind==="keti"){var keys=Object.keys(KETI_TEXT).filter(function(k){return t.indexOf(k)>=0});
    var wk2=/八專|伏吟|返吟/.exec(t);
    return {title:"課體・"+t,body:keys.map(function(k){return KETI_TEXT[k]}).join("")||"",src:SRC,wiki:wk2?wk2[0]:keys[0],wiki2:"九宗門"}}
  if(kind==="ss")return {title:"神煞・"+t,body:SS_TEXT[t]||"",src:"神煞名稱見《大六壬大全》"};
  if(kind==="chuan"){var n=+t;return {title:["初傳","中傳","末傳"][n],body:LR.TEXT.chuan[n],src:"三傳見《大六壬大全》",wiki:"三傳"}}
  if(kind==="kong")return {title:"旬空",body:"一旬十天配十干，多出的兩個地支沒有天干相配，稱為空亡。臨空的神力量減弱，吉凶都打折扣。",src:SRC,wiki:"旬空"};
  return null;
}
function lrCompute(d){
  if(d.mode==="manual")return LR.chart(d.manual);
  var o=Object.assign({},d.opts);if(d.shi!=null&&d.shi!=="")o.shi=+d.shi;
  return LR.fromTime(d.t,o);
}
var LR_POS=[[5,0,0],[6,0,1],[7,0,2],[8,0,3],[9,1,3],[10,2,3],[11,3,3],[0,3,2],[1,3,1],[2,3,0],[3,2,0],[4,1,0]];
function lrRender(R,d){
  var cells=LR_POS.map(function(p){var c=R.plate[p[0]];
    return '<div class="ss-cell" data-cap="'+esc("地盤"+c.earthName+"位・遁干"+(c.dun||"空"))+'" style="grid-row:'+(p[1]+1)+';grid-column:'+(p[2]+1)+'">'+
      '<span class="ss-gen">'+term("gen",c.general,c.genShort)+'</span>'+
      '<span class="ss-hv">'+term("zhi",c.heavenName,null,c.kong?"kong":"")+'</span>'+
      '<span class="ss-dun">'+(c.dun||"空")+'</span><span class="ss-ea">'+c.earthName+'</span></div>'}).join("");
  var center='<div class="ss-center"><b>'+esc(R.dayGz)+'日</b><span>'+esc(R.jiangName)+'加'+esc(R.shiName)+'</span><span>'+(R.input.day?"晝":"夜")+'貴・'+esc(R.guiren.name)+'（'+R.guiren.dir+'行）</span><span class="small muted">外圈小字為地盤</span></div>';
  var ke=[3,2,1,0].map(function(i){var k=R.ke[i];
    return '<div class="ss-ke" data-cap="'+esc("第"+"一二三四"[i]+"課・下神"+k.downName)+'"><span class="lab">第'+"一二三四"[i]+'課</span>'+term("gen",k.upInfo.general,k.upInfo.genShort)+term("zhi",k.upName,null,"big")+'<span class="ss-down">'+esc(k.downName)+'</span>'+(k.rel?'<span class="tag'+(k.rel==="賊"?" gold":"")+'">'+(k.rel==="賊"?"下賊上":"上剋下")+'</span>':'<span class="small muted">—</span>')+'</div>'}).join("");
  var ch=R.chuan.map(function(c,i){
    return '<tr><th>'+term("chuan",String(i),["初傳","中傳","末傳"][i])+'</th><td>'+term("lq",c.liuqin)+'</td><td>'+(c.dun||"空")+'</td><td>'+term("zhi",c.name,null,"big"+(c.kong?" kong":""))+'</td><td>'+term("gen",c.general)+'</td></tr>'}).join("");
  var tm=R.time;
  var head='<div class="kv">'+(tm?'<div><span class="lab">時間</span><b>'+esc(dtText(tm))+'</b></div><div><span class="lab">四柱</span><b>'+esc(tm.yearGz+" "+tm.monthGz+" "+R.dayGz+" "+tm.hourGz)+'</b></div><div><span class="lab">中氣</span><b>'+esc(tm.qi)+'</b><span class="small muted"> '+esc(tm.qiTime.slice(0,16))+'</span></div>':'<div><span class="lab">方式</span><b>手動指定</b></div>')+
    '<div><span class="lab">月將・占時</span><b>'+esc(ZHI[R.input.jiang]+"將 "+R.shiName)+'</b></div><div><span class="lab">貴人</span><b>'+(R.input.day?"晝貴":"夜貴")+" "+esc(R.guiren.name)+'</b><span class="small muted"> '+esc(R.guiren.style)+'</span></div>'+
    '<div><span class="lab">旬・空亡</span><b>'+esc(R.xun)+" "+term("kong","旬空",R.kongName+"空")+'</b></div></div>';
  var c0=R.chuan[0], c1=R.chuan[1], c2=R.chuan[2], mk=R.method;
  var plain='<div class="card-read"><h3>白話解讀</h3><p class="read" style="margin:0">這一課取法屬於「'+esc(mk)+'」：'+esc(LR.TEXT.method[mk]||"")+'</p>'+
    '<p class="read" style="margin:6px 0 0">事情的起頭在<b>'+esc(c0.name)+'</b>（'+esc(c0.liuqin)+'、'+esc(c0.general)+'）：'+esc(LR.TEXT.liuqin[c0.liuqin])+esc(LR.TEXT.generals[c0.general])+'</p>'+
    '<p class="read" style="margin:6px 0 0">過程走到<b>'+esc(c1.name)+'</b>（'+esc(c1.liuqin)+'、'+esc(c1.general)+'），結果落在<b>'+esc(c2.name)+'</b>（'+esc(c2.liuqin)+'、'+esc(c2.general)+'）。'+
    (R.chuan.some(function(c){return c.kong})?"三傳中有旬空的神，代表那個階段的力量偏弱，或事情有落空、延後的可能。":"")+'</p>'+
    '<p class="small muted" style="margin:6px 0 0">三傳的讀法：初傳看起因，中傳看經過，末傳看結果；再配合天將的性質與六親（錢財看妻財、工作看官鬼、長輩文書看父母）判斷。</p>'+DISCLAIMER+'</div>';
  return '<section class="panel-box pad">'+head+'<div class="ss-lr"><div><p class="small muted" style="margin:0 0 6px">天地盤（點字看說明）</p><div class="ss-plate">'+cells+center+'</div></div>'+
    '<div><p class="small muted" style="margin:0 0 6px">四課（由右至左：第一課到第四課）</p><div class="ss-kes">'+ke+'</div>'+
    '<p class="small muted" style="margin:12px 0 6px">三傳</p><div class="tscroll" style="margin:0"><table class="ss-tbl"><thead><tr><th></th><th>六親</th><th>遁干</th><th>支</th><th>天將</th></tr></thead><tbody>'+ch+'</tbody></table></div>'+
    '<p style="margin:10px 0 4px">'+R.keti.map(function(k){return term("keti",k,k,"tagish")}).join(" ")+' '+term("method",mk,"九宗門："+mk,"tagish")+'</p><p class="small muted" style="margin:0">'+esc(R.note)+'</p></div></div>'+
    '<aside class="ss-info" id="lrInfo" hidden aria-live="polite"></aside>'+
    '<div class="card-read"><h3>神煞</h3><div class="mini-kv">'+R.shensha.map(function(s){return '<div><span>'+term("ss",s.name)+'</span>'+term("zhi",s.zhiName)+' <small class="muted">'+esc(s.by)+'</small></div>'}).join("")+'</div></div>'+plain+'</section>';
}
function lrSummary(R){return R.dayGz+"日 "+ZHI[R.input.jiang]+"將加"+R.shiName+"・"+R.keName+"・三傳 "+R.chuanZhi.map(function(z){return ZHI[z]}).join("")}

HUB.register("liuren",{title:"大六壬",cat:"divine",icon:"壬",desc:"月將加時起課：天地盤、四課三傳、十二天將與神煞",isNew:true,render:function(el,params){
  el.innerHTML=HUB.pageHead("大六壬","以月將加在占時上排出天地盤，再取四課、三傳與十二天將。可依現在時間起課，也能手動指定日干支、月將與占時。","divine");
  var rd=loadReading(el,params,"liuren");if(rd===false)return;
  if(rd){
    var R0;try{R0=lrCompute(rd.data)}catch(e){el.insertAdjacentHTML("beforeend",'<p class="notice">卦例資料無法重繪：'+esc(e.message)+'</p>');return}
    var ed=readingEditor(rd);el.insertAdjacentHTML("beforeend",ed.html+lrRender(R0,rd.data));ed.bind();
    bindInfo(el,$("lrInfo"),"liuren",lrLookup);return;
  }
  var o=getOpts("wanxiang.liuren.opts",LR_DEF), np=nowParts();
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="lrF" autocomplete="off">'+
    '<div class="field"><span class="lab">起課方式</span><div class="seg" style="max-width:320px"><label><input type="radio" name="lrM" value="time" checked>依時間</label><label><input type="radio" name="lrM" value="manual">手動指定</label></div></div>'+
    '<div class="form-grid" id="lrTime"><div class="field"><label for="lrD">日期</label><input type="date" id="lrD" value="'+np.date+'"></div><div class="field"><label for="lrT">時間</label><input type="time" id="lrT" value="'+np.time+'"></div>'+
      '<div class="field"><label for="lrS">占時</label><select id="lrS">'+zhiOpts("",'<option value="">依時間自動</option>')+'</select></div></div>'+
    '<div class="form-grid" id="lrMan" hidden><div class="field"><label for="lrG">日干</label><select id="lrG">'+ganOpts(0)+'</select></div><div class="field"><label for="lrZ">日支</label><select id="lrZ">'+zhiOpts(0)+'</select></div>'+
      '<div class="field"><label for="lrJ">月將</label><select id="lrJ">'+ZHI.map(function(z,i){return '<option value="'+i+'">'+z+'將（'+LR.JIANG_NAME[i]+'）</option>'}).join("")+'</select></div>'+
      '<div class="field"><label for="lrMS">占時</label><select id="lrMS">'+zhiOpts(0)+'</select></div>'+
      '<div class="field"><label for="lrDN">晝夜貴人</label><select id="lrDN"><option value="day">晝貴</option><option value="night">夜貴</option></select></div></div>'+
    '<div class="field"><label for="lrQ">想問的事（選填）</label><input id="lrQ" maxlength="60" placeholder="例如：這次合作能不能談成？"></div>'+
    '<details class="ss-opts"><summary>排盤設定（流派）</summary><div class="form-grid" style="margin-top:8px">'+
      '<div class="field"><label for="loE">換將時刻</label><select id="loE">'+opt([[true,"以中氣精確時刻換將"],[false,"中氣當日整天換將"]],o.exact)+'</select></div>'+
      '<div class="field"><label for="loG">貴人口訣</label><select id="loG">'+opt(Object.keys(LR.GUIREN).map(function(k){return [k,LR.GUIREN[k].n]}),o.guiren)+'</select></div>'+
      '<div class="field"><label for="loN">晝夜分界</label><select id="loN">'+opt([["maoyou","卯酉分晝夜（卯至申為晝）"],["sun","依日出日落（台北）"]],o.dayNight)+'</select></div>'+
      '<div class="field"><label for="loF">晝夜貴人</label><select id="loF">'+opt([["auto","自動判斷"],["day","一律用晝貴"],["night","一律用夜貴"]],o.forceDay)+'</select></div>'+
      '<div class="field"><label for="loZ">換日時刻</label><select id="loZ">'+opt([["23","子初（23:00）換日"],["0","子正（00:00）換日"]],o.ziChange)+'</select></div>'+
    '</div><p class="small muted" id="loV" style="margin:0"></p></details>'+
    '<p style="margin:12px 0 0"><button class="btn-gold" type="submit">起課</button> <span class="small muted" id="lrMsg" role="status"></span></p></form></section><div id="lrOut" class="result"></div>');
  function mode(){return el.querySelector('input[name="lrM"]:checked').value}
  el.querySelectorAll('input[name="lrM"]').forEach(function(r){r.onchange=function(){$("lrTime").hidden=mode()!=="time";$("lrMan").hidden=mode()!=="manual"}});
  function verse(){$("loV").textContent="口訣："+LR.GUIREN[$("loG").value].verse}
  $("loG").onchange=verse;verse();
  function readOpts(){var n={exact:$("loE").value==="true",guiren:$("loG").value,dayNight:$("loN").value,forceDay:$("loF").value,ziChange:$("loZ").value};setOpts("wanxiang.liuren.opts",n);return n}
  $("lrF").addEventListener("submit",function(e){
    e.preventDefault();var msg=$("lrMsg");msg.textContent="";
    try{
      var oo=readOpts(), q=$("lrQ").value.trim(), d;
      if(mode()==="manual"){var J=+$("lrJ").value;
        d={mode:"manual",manual:{dayGan:+$("lrG").value,dayZhi:+$("lrZ").value,jiang:J,shi:+$("lrMS").value,day:$("lrDN").value==="day",guiren:oo.guiren,monthZhi:C.LIUHE[J]},opts:oo};
      }else d={mode:"time",t:parseDT($("lrD").value,$("lrT").value),shi:$("lrS").value,opts:oo};
      var R=lrCompute(d), out=$("lrOut");
      var sv=saveBox("liuren",function(){return {title:"大六壬・"+R.dayGz+"日"+R.keName.split("／").pop(),question:q,data:d,summary:lrSummary(R)}});
      out.innerHTML=(q?'<section class="panel-box pad"><p class="eyebrow"><span>問題</span>Question</p><p class="read" style="margin:0">'+esc(q)+'</p></section>':"")+lrRender(R,d)+sv.html;
      sv.bind();bindInfo(out,$("lrInfo"),"liuren",lrLookup);
      out.scrollIntoView({behavior:"smooth",block:"start"});
    }catch(err){msg.textContent=err.message}
  });
}});

/* ===================== 奇門遁甲 ===================== */
var QM=FT.qimen;
var QM_DEF={method:"chaibu",ziChange:"23",jiGong:"kun"};
var METHOD_NAME={chaibu:"拆補法",zhirun:"置閏法",yinpan:"陰盤"};
var QM_LAYOUT=[4,9,2,3,5,7,8,1,6];
var STEM_TEXT={戊:"六儀之首，甲子旬首所遁，象徵資本與財物。",己:"六儀，甲戌旬首所遁，主陰私、地戶與計謀。",庚:"六儀，甲申旬首所遁，主阻礙、對手與戰鬥。",辛:"六儀，甲午旬首所遁，主過錯、刑罰與更新。",
  壬:"六儀，甲辰旬首所遁，主流動、牢獄與變化。",癸:"六儀，甲寅旬首所遁，主網羅、陰暗與收藏。",乙:"三奇之一（日奇），主柔和、醫藥與女性助力。",丙:"三奇之一（月奇），主光明、權威與突破。",丁:"三奇之一（星奇），主文書、希望與暗中的光。"};
function qmLookup(kind,t){
  var SRC="《奇門遁甲統宗》";
  if(kind==="door")return {title:t,body:QM.TEXT.doors[t]||"",src:SRC};
  if(kind==="star")return {title:t,body:QM.TEXT.stars[t]||"",src:SRC};
  if(kind==="god")return {title:"八神・"+t,body:QM.TEXT.gods[t]||"",src:SRC};
  if(kind==="stem")return {title:t+(("乙丙丁").indexOf(t)>=0?"（三奇）":"（六儀）"),body:STEM_TEXT[t]||"",src:SRC,wiki:("乙丙丁").indexOf(t)>=0?"三奇":"六儀"};
  if(kind==="kong")return {title:"空亡",body:"時辰所在旬中沒有天干相配的兩個地支，落在的宮位力量減弱，所求之事容易落空或延遲。",src:SRC,wiki:"空亡"};
  if(kind==="ma")return {title:"馬星",body:"依時支取驛馬，主動、出行與變化，落宮代表行動的方向。",src:SRC,wiki:"驛馬"};
  if(kind==="zf")return {title:"值符",body:"旬首所在宮的星為值符，隨時干轉動，代表當下的主導力量與貴人。",src:SRC};
  if(kind==="zs")return {title:"值使",body:"旬首所在宮的門為值使，依時辰數飛宮，代表當下做事的方式與執行者。",src:SRC};
  if(kind==="method")return {title:METHOD_NAME[t],body:{chaibu:"節氣依交節時刻劃分，上中下元依當日符頭（甲、己日）地支決定，算法單純，現代排盤最常用。",
    zhirun:"讓上元符頭與節氣對齊；符頭早於節氣稱超神、晚於節氣稱接氣，超神超過九天時在芒種或大雪重複一個節氣（置閏）。",
    yinpan:"本站陰盤採王鳳麟派定局：年支、農曆月、農曆日、時支數相加除以九取餘數，冬至後陽遁、夏至後陰遁；九宮排佈沿用轉盤。"}[t],src:t==="yinpan"?"當代陰盤奇門流派":"《煙波釣叟歌》、《奇門遁甲統宗》",wiki:t==="yinpan"?"局數":"拆補與置閏"};
  return null;
}
function qmCompute(d){
  if(d.mode==="manual")return QM.chart(d.manual);
  return QM.fromTime(d.t,d.opts);
}
function plText(raw,p){var g=QM.PALACE[p].gua;return raw===5?"中五宮（寄"+g+p+"）":g+p+"宮"}
function qmRender(R,d){
  var cells=QM_LAYOUT.map(function(n){var p=R.byNo[n];
    if(n===5)return '<div class="ss-qc mid" data-cap="中五宮"><span class="ss-qn">中五</span><span class="ss-qe">'+term("stem",R.center)+'</span><span class="small muted">寄'+QM.PALACE[R.jiPalace].gua+'</span></div>';
    return '<div class="ss-qc'+(p.kong?" is-kong":"")+'" data-cap="'+esc(p.gua+n+"宮・"+p.dir)+'"><span class="ss-qg">'+term("god",p.god)+'</span>'+
      '<span class="ss-qs">'+p.star.map(function(s){return term("star",s,s.slice(1))}).join("")+' '+p.heaven.map(function(s){return term("stem",s,null,"hv")}).join("")+'</span>'+
      '<span class="ss-qd">'+term("door",p.door,p.door.charAt(0))+' '+p.earth.map(function(s){return term("stem",s)}).join("")+'</span>'+
      '<span class="ss-qn">'+p.gua+n+'・'+p.dir+(p.kong?' '+term("kong","空","空","mark"):"")+(p.ma?' '+term("ma","馬","馬","mark"):"")+'</span></div>'}).join("");
  var J=R.ding, mname=d.mode==="manual"?"手動指定局數":METHOD_NAME[d.opts.method];
  var head='<div class="kv">'+(R.gz?'<div><span class="lab">時間</span><b>'+esc(dtText(R.time))+'</b></div><div><span class="lab">四柱</span><b>'+esc(R.gz.year+" "+R.gz.month+" "+R.gz.day+" "+R.gz.hour)+'</b></div>':'<div><span class="lab">時干支</span><b>'+esc(R.hourGz)+'</b></div>')+
    '<div><span class="lab">'+(d.mode==="manual"?"定局":term("method",d.opts.method,"定局："+mname))+'</span><b>'+esc(R.dunName)+'</b></div>'+
    (J?'<div><span class="lab">節氣'+(J.yuanName?"・元":"")+'</span><b>'+esc(J.qiName+(J.yuanName?" "+J.yuanName:""))+'</b>'+(J.state?'<span class="small muted"> '+esc(J.state)+'</span>':"")+'</div>':"")+
    '<div><span class="lab">旬首</span><b>'+esc(R.xunShou)+'</b></div>'+
    '<div><span class="lab">'+term("zf","值符","值符")+'</span><b>'+esc(R.zhiFu.star)+'</b><span class="small muted"> 落'+plText(R.zhiFu.raw,R.zhiFu.palace)+'</span></div>'+
    '<div><span class="lab">'+term("zs","值使","值使")+'</span><b>'+esc(R.zhiShi.door)+'</b><span class="small muted"> 落'+plText(R.zhiShi.raw,R.zhiShi.palace)+'</span></div>'+
    '<div><span class="lab">空亡・馬星</span><b>'+esc(R.kongName)+'空 '+esc(R.maName)+'馬</b></div></div>'+
    (J&&J.formula?'<p class="small muted" style="margin:0 0 8px">陰盤定局：'+esc(J.formula)+'</p>':"")+
    (J&&J.futou?'<p class="small muted" style="margin:0 0 8px">符頭：'+esc(J.futou)+'日'+(J.qiTime?"・交節："+esc(J.qiTime.slice(0,16)):"")+'</p>':"");
  var zsDoor=R.zhiShi.door, zfp=R.byNo[R.zhiFu.palace];
  var good=["開門","休門","生門"].filter(function(x){return R.palaces.some(function(p){return p.door===x})}).map(function(x){var p=R.palaces.filter(function(q){return q.door===x})[0];return x+"在"+p.dir+"（"+p.gua+"宮）"+(p.kong?"，但逢空亡":"")});
  var plain='<div class="card-read"><h3>白話解讀</h3><p class="read" style="margin:0">這個時辰的值符是<b>'+esc(R.zhiFu.star)+'</b>，落在'+esc(zfp.dir)+'方；值使是<b>'+esc(zsDoor)+'</b>：'+esc(QM.TEXT.doors[zsDoor]||"")+'</p>'+
    '<p class="read" style="margin:6px 0 0">三吉門的位置：'+esc(good.join("；"))+'。想主動出擊時，可以優先考慮吉門所在的方位。</p>'+
    '<p class="small muted" style="margin:6px 0 0">'+esc(QM.TEXT.general)+'</p>'+DISCLAIMER+'</div>';
  return '<section class="panel-box pad">'+head+(d.mode!=="manual"&&d.opts.method==="yinpan"?'<p class="notice soft small" style="margin:0 0 10px">陰盤流派說明：本盤依王鳳麟派陰盤奇門的定局法（年支＋農曆月＋農曆日＋時支，除以九取餘），九星、八門、八神仍依轉盤排佈，與其他陰盤傳承可能不同。</p>':"")+
    '<p class="small muted" style="margin:0 0 6px">九宮盤（上南下北，點字看說明）：每格上方為八神，中間為九星與天盤干，下方為八門與地盤干。</p><div class="ss-qm">'+cells+'</div>'+
    '<aside class="ss-info" id="qmInfo" hidden aria-live="polite"></aside>'+plain+'</section>';
}
function qmSummary(R){return R.dunName+"・旬首"+R.xunShou+"・值符"+R.zhiFu.star+"・值使"+R.zhiShi.door}

HUB.register("qimen",{title:"奇門遁甲",cat:"divine",icon:"遁",desc:"時家轉盤奇門：拆補、置閏、陰盤三種定局，九宮九星八門八神",isNew:true,render:function(el,params){
  el.innerHTML=HUB.pageHead("奇門遁甲","依時辰排出九宮盤：三奇六儀、九星、八門、八神與值符值使。定局可選拆補、置閏或陰盤，也能手動指定局數。","divine");
  var rd=loadReading(el,params,"qimen");if(rd===false)return;
  if(rd){
    var R0;try{R0=qmCompute(rd.data)}catch(e){el.insertAdjacentHTML("beforeend",'<p class="notice">卦例資料無法重繪：'+esc(e.message)+'</p>');return}
    var ed=readingEditor(rd);el.insertAdjacentHTML("beforeend",ed.html+qmRender(R0,rd.data));ed.bind();
    bindInfo(el,$("qmInfo"),"qimen",qmLookup);return;
  }
  var o=getOpts("wanxiang.qimen.opts",QM_DEF), np=nowParts();
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="qmF" autocomplete="off">'+
    '<div class="field"><span class="lab">起盤方式</span><div class="seg" style="max-width:320px"><label><input type="radio" name="qmM" value="time" checked>依時間</label><label><input type="radio" name="qmM" value="manual">手動指定局數</label></div></div>'+
    '<div id="qmTime"><div class="form-grid"><div class="field"><label for="qmD">日期</label><input type="date" id="qmD" value="'+np.date+'"></div><div class="field"><label for="qmT">時間</label><input type="time" id="qmT" value="'+np.time+'"></div></div>'+
      '<div class="field"><span class="lab">定局方法</span><div class="seg" style="max-width:420px">'+["chaibu","zhirun","yinpan"].map(function(k){return '<label><input type="radio" name="qmMe" value="'+k+'"'+(o.method===k?" checked":"")+'>'+METHOD_NAME[k]+'</label>'}).join("")+'</div></div></div>'+
    '<div class="form-grid" id="qmMan" hidden><div class="field"><label for="qmY">陰陽遁</label><select id="qmY"><option value="1">陽遁</option><option value="0">陰遁</option></select></div>'+
      '<div class="field"><label for="qmJ">局數</label><select id="qmJ">'+[1,2,3,4,5,6,7,8,9].map(function(n){return '<option value="'+n+'">'+n+' 局</option>'}).join("")+'</select></div>'+
      '<div class="field"><label for="qmHG">時干</label><select id="qmHG">'+ganOpts(0)+'</select></div><div class="field"><label for="qmHZ">時支</label><select id="qmHZ">'+zhiOpts(0)+'</select></div></div>'+
    '<div class="field"><label for="qmQ">想問的事（選填）</label><input id="qmQ" maxlength="60" placeholder="例如：下週出差往哪個方向比較順？"></div>'+
    '<details class="ss-opts"><summary>排盤設定（流派）</summary><div class="form-grid" style="margin-top:8px">'+
      '<div class="field"><label for="qoZ">換日時刻</label><select id="qoZ">'+opt([["23","子初（23:00）換日"],["0","子正（00:00）換日"]],o.ziChange)+'</select></div>'+
      '<div class="field"><label for="qoJ">中五寄宮</label><select id="qoJ">'+opt([["kun","一律寄坤二宮"],["genkun","陽遁寄艮八、陰遁寄坤二"]],o.jiGong)+'</select></div></div></details>'+
    '<p style="margin:12px 0 0"><button class="btn-gold" type="submit">起盤</button> <span class="small muted" id="qmMsg" role="status"></span></p></form></section><div id="qmOut" class="result"></div>');
  function mode(){return el.querySelector('input[name="qmM"]:checked').value}
  el.querySelectorAll('input[name="qmM"]').forEach(function(r){r.onchange=function(){$("qmTime").hidden=mode()!=="time";$("qmMan").hidden=mode()!=="manual"}});
  $("qmF").addEventListener("submit",function(e){
    e.preventDefault();var msg=$("qmMsg");msg.textContent="";
    try{
      var oo={method:el.querySelector('input[name="qmMe"]:checked').value,ziChange:$("qoZ").value,jiGong:$("qoJ").value};setOpts("wanxiang.qimen.opts",oo);
      var q=$("qmQ").value.trim(), d;
      if(mode()==="manual")d={mode:"manual",manual:{yang:$("qmY").value==="1",ju:+$("qmJ").value,hourGan:+$("qmHG").value,hourZhi:+$("qmHZ").value,jiGong:oo.jiGong},opts:oo};
      else d={mode:"time",t:parseDT($("qmD").value,$("qmT").value),opts:oo};
      var R=qmCompute(d), out=$("qmOut");
      var sv=saveBox("qimen",function(){return {title:"奇門・"+R.dunName+" "+R.hourGz+"時",question:q,data:d,summary:qmSummary(R)}});
      out.innerHTML=(q?'<section class="panel-box pad"><p class="eyebrow"><span>問題</span>Question</p><p class="read" style="margin:0">'+esc(q)+'</p></section>':"")+qmRender(R,d)+sv.html;
      sv.bind();bindInfo(out,$("qmInfo"),"qimen",qmLookup);
      out.scrollIntoView({behavior:"smooth",block:"start"});
    }catch(err){msg.textContent=err.message}
  });
}});
})();
