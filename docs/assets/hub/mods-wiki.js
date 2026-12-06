/* 小百科 #/wiki
 *   資料：HUB.data("wiki") → [{id,sys,cat,term,alias,body,see:[id],match:{type,value}|null}]；資料還沒到時用下方 20 條示範條目。
 *   #/wiki?q=關鍵字&sys=ziwei&cat=主星   瀏覽、搜尋
 *   #/wiki?id=<條目id>                   單一條目
 *   #/wiki?from=ziwei|bazi&case=<命例id>  標出「你的盤上有」的條目
 *   從盤上點進來：任何元素加 data-wiki-type（star|palace|gan|zhi|shishen|liuqin|liushou|id|term）與 data-wiki（值），
 *   點擊就開側邊抽屜；也可用 UI.wikiLink(type,value,label) 產生按鈕 HTML、UI.openWiki(type,value) 直接開。 */
(function(){
var esc=HUB.esc, UI=window.UI=window.UI||{};
var SYS={ziwei:"紫微斗數",bazi:"八字",liuyao:"六爻",meihua:"梅花易數",liuren:"大六壬",qimen:"奇門遁甲",astro:"西洋占星"};
/* 示範條目（本站原創解說） */
var DEMO=[
  {id:"zw-ziwei",sys:"ziwei",cat:"主星",term:"紫微",alias:["帝座"],body:"十四主星之首，象徵領導與自尊。坐命的人多半有主見、重視被尊重，適合站在需要做決定的位置。\n白話：像一艘船的船長，需要舞台，也需要能信任的船員（輔星）幫忙。",see:["zw-tianfu","zw-minggong"],match:{type:"star",value:"紫微"}},
  {id:"zw-tianji",sys:"ziwei",cat:"主星",term:"天機",alias:[],body:"代表思考、計畫與變動。反應快、點子多，喜歡學習新東西，但也容易想太多、猶豫不決。\n白話：腦袋停不下來的軍師，適合企劃、研究、需要動腦的工作。",see:["zw-taiyang"],match:{type:"star",value:"天機"}},
  {id:"zw-taiyang",sys:"ziwei",cat:"主星",term:"太陽",alias:[],body:"代表付出、名聲與公眾形象。熱心大方，樂於照顧別人，做事重視面子與名譽。\n白話：像太陽一樣發光發熱，但也要記得留點能量給自己。",see:["zw-tianji"],match:{type:"star",value:"太陽"}},
  {id:"zw-wuqu",sys:"ziwei",cat:"主星",term:"武曲",alias:["財帛主"],body:"正財星，代表務實、執行力與理財能力。個性直接、重結果，處理錢和數字通常很有一套。\n白話：說到做到的實幹派，感情上表達比較直，不太會說甜言蜜語。",see:["zw-tianfu","zw-hualu"],match:{type:"star",value:"武曲"}},
  {id:"zw-tianfu",sys:"ziwei",cat:"主星",term:"天府",alias:["財庫"],body:"代表守成、資源與包容。穩重保守，擅長管理與累積，是可靠的後勤與大管家。\n白話：像一座穩固的倉庫，能守住已經有的東西，開創性稍弱。",see:["zw-ziwei","zw-wuqu"],match:{type:"star",value:"天府"}},
  {id:"zw-qisha",sys:"ziwei",cat:"主星",term:"七殺",alias:["將星"],body:"代表衝勁、魄力與變局。膽子大、不怕挑戰，人生常在變動中找到突破。\n白話：喜歡衝第一線的將軍，適合開疆闢土，但要學會踩煞車。",see:["bz-qisha"],match:{type:"star",value:"七殺"}},
  {id:"zw-minggong",sys:"ziwei",cat:"宮位",term:"命宮",alias:["命"],body:"十二宮的核心，看一個人的個性、天賦與做事風格。命宮沒有主星時稱為「空宮」，通常借對宮（遷移宮）的主星來看。\n白話：命盤的自我介紹欄。",see:["zw-ziwei"],match:{type:"palace",value:"命宮"}},
  {id:"zw-hualu",sys:"ziwei",cat:"四化",term:"化祿",alias:["祿"],body:"四化之一，代表順利、收穫與緣分。哪顆星化祿，那顆星代表的事情就比較容易有好結果。\n白話：這一塊是你的「順風處」，投入會有回報。",see:["zw-wuqu"],match:null},
  {id:"bz-rizhu",sys:"bazi",cat:"基礎",term:"日主",alias:["日元","日干"],body:"出生那天的天干，代表命主自己。八字裡的十神，都是拿其他干支和日主比較得出來的。\n白話：整張八字的「我」，其他字都是我身邊的人事物。",see:["bz-bijian","bz-zhengyin"],match:null},
  {id:"bz-bijian",sys:"bazi",cat:"十神",term:"比肩",alias:[],body:"和日主五行相同、陰陽也相同的字，代表兄弟朋友、同儕與自我意識。比肩多的人獨立、有主見，但也容易固執、和人競爭。\n白話：站在你旁邊、跟你很像的人，可以合作，也可能搶同一塊餅。",see:["bz-rizhu"],match:{type:"shishen",value:"比肩"}},
  {id:"bz-shishen",sys:"bazi",cat:"十神",term:"食神",alias:[],body:"日主所生、陰陽相同的字，代表才華、表達、享受與口福。食神明顯的人個性溫和，懂得生活，創作力好。\n白話：把自己的能力「輸出」成作品與快樂的管道。",see:["bz-zhengcai"],match:{type:"shishen",value:"食神"}},
  {id:"bz-zhengcai",sys:"bazi",cat:"十神",term:"正財",alias:[],body:"日主所剋、陰陽不同的字，代表穩定收入、務實與責任感。男命也用來看妻子。\n白話：靠努力一點一滴賺來的錢，重視踏實與規劃。",see:["bz-shishen","bz-zhengguan"],match:{type:"shishen",value:"正財"}},
  {id:"bz-zhengguan",sys:"bazi",cat:"十神",term:"正官",alias:[],body:"剋日主、陰陽不同的字，代表規範、名譽、職位與自律。女命也用來看丈夫。\n白話：外在的規則與期待，讓人守紀律，也帶來地位。",see:["bz-qisha","bz-zhengyin"],match:{type:"shishen",value:"正官"}},
  {id:"bz-qisha",sys:"bazi",cat:"十神",term:"七殺",alias:["偏官"],body:"剋日主、陰陽相同的字，代表壓力、挑戰、魄力與權威。七殺有制化時是開創力，沒有制化時容易壓力過大。\n白話：逼你成長的那股力量，用得好是動力，用不好是焦慮。",see:["bz-zhengguan","zw-qisha"],match:{type:"shishen",value:"七殺"}},
  {id:"bz-zhengyin",sys:"bazi",cat:"十神",term:"正印",alias:[],body:"生日主、陰陽不同的字，代表學習、保護、長輩與貴人。正印明顯的人重視知識與安全感。\n白話：在背後支持你的人，像是照顧你的長輩或老師。",see:["bz-rizhu","bz-zhengguan"],match:{type:"shishen",value:"正印"}},
  {id:"ly-shiying",sys:"liuyao",cat:"基礎",term:"世爻與應爻",alias:["世應"],body:"六爻卦中，世爻代表問卦的人自己，應爻代表對方或所問的事。看世應的生剋與旺衰，就能看出雙方的強弱與互動。\n白話：世是「我」，應是「對方」。",see:["ly-liuqin"],match:null},
  {id:"ly-liuqin",sys:"liuyao",cat:"基礎",term:"六親",alias:["父母、兄弟、子孫、妻財、官鬼"],body:"把每一爻和卦宮五行比較，分成父母、兄弟、子孫、妻財、官鬼五類，用來對應所問的人事物。例如問錢看妻財，問工作看官鬼。\n白話：替每一爻貼上「這代表什麼事」的標籤。",see:["ly-shiying"],match:null},
  {id:"mh-tiyong",sys:"meihua",cat:"基礎",term:"體用",alias:[],body:"梅花易數把卦分成體卦（自己）和用卦（事情）。用卦生體卦或與體卦同五行較吉，用卦剋體卦較不利。\n白話：先分清楚哪個是我、哪個是事，再看事情幫不幫我。",see:["ly-shiying"],match:null},
  {id:"as-asc",sys:"astro",cat:"基礎",term:"上升星座",alias:["上升點","ASC"],body:"出生當下東方地平線上升起的星座，代表給人的第一印象、外在風格與面對新環境的方式。需要準確的出生時間和地點才能算。\n白話：你的「外包裝」，別人初次見面看到的你。",see:[],match:null},
  {id:"qm-zhifu",sys:"qimen",cat:"基礎",term:"值符",alias:[],body:"奇門遁甲中，當值的旬首所在九星稱為值符，是八神之首，象徵領導與貴人。值符所在方位常被視為有助力的方向。\n白話：這個時段的「主事者」，跟著它走比較容易得到幫助。",see:[],match:null}
];
var cache=null;
function entries(){
  if(cache)return Promise.resolve(cache);
  return HUB.data("wiki").then(function(d){
    var r=Array.isArray(d)&&d.length?{list:d,demo:false}:{list:DEMO,demo:true};
    r.byId={};r.list.forEach(function(e){r.byId[e.id]=e});
    if(!r.demo)cache=r;return r;
  });
}
function aliases(e){var a=e.alias;if(!a)return [];if(Array.isArray(a))return a;return String(a).split(/[、,，\/]/).map(function(x){return x.trim()}).filter(Boolean)}
function norm(s){s=String(s||"").trim();if(window.UICORE&&window.ZH_CHARS)s=UICORE.toTrad(s);return s}
/* 盤上文字與小百科 match 值的對照：
 *   宮位：資料只有「命宮」帶宮字，其餘是「兄弟、夫妻…僕役、官祿」；盤上若寫「夫妻宮」「交友」「事業」「命」也對得上
 *   四化：資料是 star:化祿；盤上 iztro 給「祿」，或模組用 sihua 類型
 *   十神：資料是全名（七殺、偏印…）；盤上若用簡稱（殺、梟、才…）或別名（偏官、梟神）也對得上 */
var PAL_ALIAS={命:"命宮",交友:"僕役",奴僕:"僕役",朋友:"僕役",事業:"官祿",官禄:"官祿",仆役:"僕役",财帛:"財帛",迁移:"遷移",相貌:"父母"};
var SS_ALIAS={比:"比肩",劫:"劫財",食:"食神",傷:"傷官",伤:"傷官",才:"偏財",財:"正財",财:"正財",殺:"七殺",杀:"七殺",官:"正官",梟:"偏印",枭:"偏印",印:"正印",
  偏官:"七殺",七杀:"七殺",梟神:"偏印",枭神:"偏印",劫财:"劫財",伤官:"傷官",偏财:"偏財",正财:"正財"};
function canon(type,value){
  var t=type, v=norm(value);
  if(t==="sihua"){t="star";if(/^[祿權科忌禄权]$/.test(v))v="化"+v}
  if(t==="star"){if(/^[祿權科忌]$/.test(v))v="化"+v;v=v.replace(/^化禄$/,"化祿").replace(/^化权$/,"化權")}
  if(t==="palace"){v=v.replace(/宫/g,"宮");if(v!=="命宮"&&v!=="身宮")v=v.replace(/宮$/,"");v=PAL_ALIAS[v]||v}
  if(t==="shishen")v=SS_ALIAS[v]||v;
  return {type:t,value:v};
}
function hasMatch(e){return !!(e.match&&e.match.type&&e.match.value)}
function find(W,type,value){
  if(type==="id")return W.byId[value]||null;
  var k=canon(type,value), v=k.value, raw=norm(value), hit=null;
  if(type!=="term")hit=W.list.filter(function(e){return hasMatch(e)&&e.match.type===k.type&&e.match.value===v})[0];
  if(!hit)hit=W.list.filter(function(e){return e.term===v||e.term===raw||aliases(e).indexOf(v)>=0||aliases(e).indexOf(raw)>=0})[0];
  return hit||null;
}
function search(W,q){
  q=norm(q);if(!q)return W.list.slice();
  var out=[];W.list.forEach(function(e){var s=0;
    if(e.term===q)s=100;else if(e.term.indexOf(q)>=0)s=60;else if(aliases(e).some(function(a){return a.indexOf(q)>=0}))s=40;else if((e.cat||"").indexOf(q)>=0)s=20;else if((e.body||"").indexOf(q)>=0)s=10;
    if(s)out.push([s,e])});
  return out.sort(function(a,b){return b[0]-a[0]}).map(function(x){return x[1]});
}
function bodyHTML(t){return String(t||"").split(/\n+/).map(function(p){return '<p>'+esc(p)+'</p>'}).join("")}
function seeHTML(W,e,inDrawer){
  var s=(e.see||[]).map(function(id){var x=W.byId[id];return x?(inDrawer?'<button type="button" class="tag" data-wiki-type="id" data-wiki="'+esc(id)+'">'+esc(x.term)+'</button>':'<a class="tag" href="#/wiki?id='+encodeURIComponent(id)+'">'+esc(x.term)+'<small> · '+esc(SYS[x.sys]||x.sys)+'</small></a>'):""}).join(" ");
  return s?'<div class="wx-see"><span class="small muted">相關條目</span> '+s+'</div>':"";
}

/* ---------- 盤上有什麼：紫微用 iztro、八字用 FT.bazi ---------- */
function hourIndex(hh,noTime){if(noTime)return 6;return hh===23?12:Math.floor((hh+1)/2)}
async function chartFeatures(from,params){
  if(from!=="ziwei"&&from!=="bazi")return {err:"這個盤的對照還沒做，目前支援紫微斗數與八字。"};
  var subj=window.CASES?CASES.subject(params):HUB.profile();
  if(!subj)return {err:"還沒有生辰資料，請先到「我的」輸入生辰。"};
  var n=await HUB.normalized(subj), list=[], who=subj.nick||subj.name||"你";
  if(from==="ziwei"){
    await HUB.need([HUB.DATA_FILES.iztro]);
    var a=iztro.astro.bySolar(n.y+"-"+n.m+"-"+n.d,hourIndex(n.hh,n.noTime),n.gender,true,"zh-TW");
    a.palaces.forEach(function(pl){
      var major=pl.majorStars.map(function(s){return s.name}).join("、")||"空宮";
      list.push({type:"palace",value:pl.name,where:pl.heavenlyStem+pl.earthlyBranch+"・"+major});
      pl.majorStars.concat(pl.minorStars||[],pl.adjectiveStars||[]).forEach(function(s){
        list.push({type:"star",value:s.name,where:pl.name+(s.brightness?"（"+s.brightness+"）":"")});
        if(s.mutagen)list.push({type:"sihua",value:s.mutagen,where:pl.name+"・"+s.name});
      });
    });
  }else{
    var B=FT.bazi.chart(n);
    B.pillars.forEach(function(x,i){
      if(x.unknown)return;
      if(i!==2&&x.ganGod)list.push({type:"shishen",value:x.ganGod,where:x.label+"天干 "+x.gan});
      (x.hideGod||[]).forEach(function(g,j){list.push({type:"shishen",value:g,where:x.label+"藏干 "+(x.hide||[])[j]})});
      list.push({type:"gan",value:x.gan,where:x.label});list.push({type:"zhi",value:x.zhi,where:x.label});
    });
  }
  return {who:who,list:list,from:from};
}
function markEntries(W,F){
  var idx={};F.list.forEach(function(f){var c=canon(f.type,f.value), k=c.type+"|"+c.value;(idx[k]=idx[k]||[]).push(f.where)});
  var out={};
  W.list.forEach(function(e){
    if(e.sys!==F.from)return;
    var w=null;
    if(hasMatch(e)){var c=canon(e.match.type,e.match.value);w=idx[c.type+"|"+c.value]}
    else w=idx["star|"+e.term];
    if(w)out[e.id]=w;
  });
  return out;
}

/* ---------- 側邊抽屜 ---------- */
var drawer=null;
function closeDrawer(){if(drawer){drawer.remove();drawer=null;document.removeEventListener("keydown",escKey)}}
function escKey(e){if(e.key==="Escape")closeDrawer()}
function openWiki(type,value){
  return entries().then(function(W){
    var e=find(W,type,value);
    if(!drawer){drawer=document.createElement("aside");drawer.className="wx-drawer wx-noshot";drawer.setAttribute("role","dialog");drawer.setAttribute("aria-label","小百科");document.body.appendChild(drawer);document.addEventListener("keydown",escKey)}
    drawer.innerHTML='<div class="wx-drawer-head"><span class="eyebrow" style="margin:0"><span>小百科</span>Wiki</span><button type="button" class="btn-text" data-x>關閉</button></div>'+
      (e?'<h2>'+esc(e.term)+'</h2><p class="small muted">'+esc(SYS[e.sys]||e.sys)+(e.cat?" · "+esc(e.cat):"")+(aliases(e).length?"　又稱："+esc(aliases(e).join("、")):"")+'</p><div class="read">'+bodyHTML(e.body)+'</div>'+seeHTML(W,e,true)+
        '<p style="margin-top:14px"><a class="btn-line" href="#/wiki?id='+encodeURIComponent(e.id)+'">在小百科開啟</a></p>'
       :'<h2>'+esc(value)+'</h2><p class="muted">小百科還沒有這個條目。</p><p><a class="btn-line" href="#/wiki?q='+encodeURIComponent(value)+'">在小百科搜尋</a></p>')+
      (W.demo?'<p class="small muted">完整小百科準備中，目前是示範條目。</p>':"");
    drawer.querySelector("[data-x]").onclick=closeDrawer;
    var h=drawer.querySelector("h2");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}
    return e;
  });
}
UI.openWiki=openWiki;
UI.wikiLink=function(type,value,label){return '<button type="button" class="wx-wl" data-wiki-type="'+esc(type)+'" data-wiki="'+esc(value)+'">'+esc(label==null?value:label)+'</button>'};
UI.wikiFind=function(type,value){return entries().then(function(W){return find(W,type,value)})};
document.addEventListener("click",function(ev){
  var t=ev.target.closest&&ev.target.closest("[data-wiki-type][data-wiki]");if(!t)return;
  ev.preventDefault();openWiki(t.getAttribute("data-wiki-type"),t.getAttribute("data-wiki"));
});
document.addEventListener("keydown",function(ev){
  if(ev.key!=="Enter"&&ev.key!==" ")return;var t=ev.target.closest&&ev.target.closest("[data-wiki-type][data-wiki]");
  if(t&&t.tagName!=="BUTTON"&&t.tagName!=="A"){ev.preventDefault();openWiki(t.getAttribute("data-wiki-type"),t.getAttribute("data-wiki"))}
});
window.addEventListener("hashchange",closeDrawer);
/* 盤上帶 data-wiki 的元素：讓鍵盤也能操作 */
function a11y(root){
  root.querySelectorAll("[data-wiki-type][data-wiki]").forEach(function(x){
    /* 已經在可點的格子（例如紫微宮位格本身是按鈕）裡面時，不再巢狀加一個按鈕角色 */
    var nested=x.parentElement&&x.parentElement.closest("button,a,[role=button]");
    if(x.tagName!=="BUTTON"&&x.tagName!=="A"&&!nested&&!x.hasAttribute("tabindex")){x.setAttribute("tabindex","0");x.setAttribute("role","button")}
    if(!x.title)x.title="點一下看小百科";
  });
}
/* 自動標記：模組還沒加 data-wiki 屬性時，掃描盤面區塊裡的文字，把小百科有收錄的星曜、宮位、十神、干支包成可點的字。
 * SCAN：模組 key → [要掃的區塊選擇器, 依序優先的條目類型, 允許單字的類型]。模組自己標了 data-wiki 的地方不重複處理；
 * 其他模組也可以在區塊加 data-wiki-scan="ziwei|bazi|liuyao" 讓這裡掃描。 */
var SCAN={
  ziwei:[".palaces,.zw-board",["star","palace","sihua"],{sihua:1}],
  bazi:[".pillars,.yun",["shishen","gan","zhi"],{gan:1,zhi:1,shishen:1}],
  liuyao:["[data-wiki-scan=liuyao]",["liuqin","liushou","zhi","gan"],{zhi:1,gan:1}]
};
function matchIndex(W){
  if(W.idx)return W.idx;var idx={};
  W.list.forEach(function(e){if(hasMatch(e)){var c=canon(e.match.type,e.match.value);idx[c.type+"|"+c.value]=e.id}});
  return (W.idx=idx);
}
function tokenType(idx,tok,types,single){
  var len=Array.from?Array.from(tok).length:tok.length;
  for(var i=0;i<types.length;i++){var t=types[i];if(len<2&&!single[t])continue;var c=canon(t,tok);if(idx[c.type+"|"+c.value])return t}
  return null;
}
function annotate(view,key){
  var cfg=SCAN[key], roots=[].slice.call(view.querySelectorAll("[data-wiki-scan]"));
  if(cfg)roots=roots.concat([].slice.call(view.querySelectorAll(cfg[0])));
  if(!roots.length)return Promise.resolve(0);
  return entries().then(function(W){
    if(!document.body.contains(view))return 0;
    var idx=matchIndex(W), n=0;
    roots.forEach(function(root){
      var c=SCAN[root.getAttribute("data-wiki-scan")]||cfg;if(!c)return;
      var w=document.createTreeWalker(root,4,null), nodes=[], x;
      while((x=w.nextNode()))nodes.push(x);
      nodes.forEach(function(tn){
        var p=tn.parentNode;if(!p||(p.closest&&p.closest("[data-wiki-type],button,a,input,select,textarea")))return;
        var parts=tn.nodeValue.split(/(\s+|・|、|，|\/)/), hit=false, frag=document.createDocumentFragment();
        parts.forEach(function(tok){
          var t=tok&&!/^\s+$/.test(tok)?tokenType(idx,tok,c[1],c[2]):null;
          if(t){hit=true;n++;var s=document.createElement("span");s.className="wx-wk";s.setAttribute("data-wiki-type",t);s.setAttribute("data-wiki",tok);s.textContent=tok;frag.appendChild(s)}
          else if(tok)frag.appendChild(document.createTextNode(tok));
        });
        if(hit)p.replaceChild(frag,tn);
      });
    });
    a11y(view);
    return n;
  });
}
UI.annotateWiki=annotate;
/* 盤面在頁內重畫（換流年、切換盤型）時再標一次；換頁就停止 */
var watch=null;
if(UI.onRender)UI.onRender(function(view,key){
  if(watch){watch.disconnect();watch=null}
  a11y(view);
  annotate(view,key).catch(function(e){console.error(e)});
  if(!SCAN[key]||typeof MutationObserver==="undefined")return;
  var t=null;
  watch=new MutationObserver(function(recs){
    if(!recs.some(function(r){return r.addedNodes.length&&!(r.addedNodes[0].classList&&r.addedNodes[0].classList.contains("wx-wk"))}))return;
    clearTimeout(t);t=setTimeout(function(){annotate(view,key).catch(function(){})},150);
  });
  watch.observe(view,{childList:true,subtree:true});
});

/* ---------- 小百科頁 ---------- */
function card(e,mark){
  var b=String(e.body||"").replace(/\n/g," ");
  return '<a class="wx-wcard" href="#/wiki?id='+encodeURIComponent(e.id)+'"><b>'+esc(e.term)+(mark?'<span class="wx-onchart">你的盤上有</span>':"")+'</b><small class="muted">'+esc(SYS[e.sys]||e.sys)+(e.cat?" · "+esc(e.cat):"")+'</small><span>'+esc(b.length>58?b.slice(0,58)+"…":b)+'</span></a>';
}
function hrefWith(params,patch){var p=Object.assign({},params,patch);var q=Object.keys(p).filter(function(k){return p[k]}).map(function(k){return k+"="+encodeURIComponent(p[k])}).join("&");return "#/wiki"+(q?"?"+q:"")}
HUB.register("wiki",{title:"小百科",cat:"life",icon:"典",isNew:true,desc:"紫微、八字、六爻等術語白話解說，可從盤上直接點進來",render:async function(el,params){
  el.innerHTML=HUB.pageHead("小百科","命理術語的白話解說。可以依系統、分類瀏覽或搜尋；從紫微、八字盤點進來時，會標出你的盤上有哪些條目。","life")+'<p class="loading">載入中…</p>';
  var W=await entries();
  var keep={from:params.from,case:params.case};
  var F=null, marks={};
  if(params.from){F=await chartFeatures(params.from,params).catch(function(err){return {err:err.message}});if(!F.err)marks=markEntries(W,F)}
  var html=HUB.pageHead("小百科","命理術語的白話解說。可以依系統、分類瀏覽或搜尋；從紫微、八字盤點進來時，會標出你的盤上有哪些條目。","life");
  if(W.demo)html+='<p class="notice soft">完整小百科內容準備中，以下先放 20 條示範條目。</p>';
  /* 盤上有 */
  if(F){
    if(F.err)html+='<section class="panel-box pad"><p class="muted" style="margin:0">'+esc(F.err)+'</p></section>';
    else{var ids=Object.keys(marks);
      html+='<section class="panel-box pad"><p class="eyebrow"><span>你的盤上有</span>On Your Chart</p><p class="small muted" style="margin-top:0">'+esc(F.who)+'的'+(F.from==="ziwei"?"紫微":"八字")+'盤上出現、而且小百科有收錄的條目。 <a href="#/'+esc(F.from)+(params.case?"?case="+encodeURIComponent(params.case):"")+'">回到盤面</a></p>'+
        (ids.length?'<div class="wx-onlist">'+ids.map(function(id){var e=W.byId[id];return '<a href="'+hrefWith(keep,{id:id})+'"><b>'+esc(e.term)+'</b><small>'+esc(marks[id].slice(0,4).join("、")+(marks[id].length>4?"…":""))+'</small></a>'}).join("")+'</div>':'<p class="muted small">目前收錄的條目裡，沒有對到你的盤。</p>')+'</section>';
    }
  }
  if(params.id){
    var e=W.byId[params.id];
    if(!e)html+='<section class="panel-box pad"><p>找不到這個條目。</p><a class="btn-line" href="'+hrefWith(keep,{})+'">回小百科</a></section>';
    else html+='<article class="panel-box pad wx-entry"><p class="small muted" style="margin:0"><a href="'+hrefWith(keep,{sys:e.sys})+'">'+esc(SYS[e.sys]||e.sys)+'</a>'+(e.cat?' · <a href="'+hrefWith(keep,{sys:e.sys,cat:e.cat})+'">'+esc(e.cat)+'</a>':"")+'</p><h2>'+esc(e.term)+(marks[e.id]?'<span class="wx-onchart">你的盤上有</span>':"")+'</h2>'+
      (aliases(e).length?'<p class="small muted">又稱：'+esc(aliases(e).join("、"))+'</p>':"")+
      (marks[e.id]?'<p class="hint-box">在你的盤上：'+esc(marks[e.id].join("、"))+'</p>':"")+
      '<div class="read">'+bodyHTML(e.body)+'</div>'+seeHTML(W,e,false)+'<p style="margin:16px 0 0"><a class="btn-line" href="'+hrefWith(keep,{})+'">← 回小百科</a></p></article>';
    el.innerHTML=html;return;
  }
  /* 瀏覽與搜尋 */
  var sysList=Object.keys(SYS).filter(function(s){return W.list.some(function(e){return e.sys===s})});
  var sys=SYS[params.sys]?params.sys:"", cats=[];
  if(sys)W.list.forEach(function(e){if(e.sys===sys&&e.cat&&cats.indexOf(e.cat)<0)cats.push(e.cat)});
  var res=search(W,params.q||"").filter(function(e){return (!sys||e.sys===sys)&&(!params.cat||e.cat===params.cat)});
  html+='<section class="panel-box pad"><form class="wx-wsearch" id="wxWikiQ" role="search"><input type="search" id="wxWikiInput" placeholder="搜尋術語，例如 七殺、化祿、世應" value="'+esc(params.q||"")+'" aria-label="搜尋小百科"><button class="btn-gold" type="submit">搜尋</button></form>'+
    '<div class="wx-chips"><a class="chip'+(sys?"":" on")+'" href="'+hrefWith(keep,{q:params.q})+'">全部</a>'+sysList.map(function(s){return '<a class="chip'+(s===sys?" on":"")+'" href="'+hrefWith(keep,{q:params.q,sys:s})+'">'+esc(SYS[s])+'</a>'}).join("")+'</div>'+
    (cats.length?'<div class="wx-chips small">'+['<a class="tag'+(params.cat?"":" gold")+'" href="'+hrefWith(keep,{q:params.q,sys:sys})+'">全部分類</a>'].concat(cats.map(function(c){return '<a class="tag'+(c===params.cat?" gold":"")+'" href="'+hrefWith(keep,{q:params.q,sys:sys,cat:c})+'">'+esc(c)+'</a>'})).join(" ")+'</div>':"")+
    '<p class="small muted">'+(params.q?"搜尋「"+esc(params.q)+"」：":"")+'共 '+res.length+' 條</p>'+
    (res.length?'<div class="wx-wgrid">'+res.map(function(e){return card(e,!!marks[e.id])}).join("")+'</div>':'<p class="muted">找不到符合的條目，換個關鍵字試試。</p>')+'</section>';
  el.innerHTML=html;
  document.getElementById("wxWikiQ").addEventListener("submit",function(ev){ev.preventDefault();HUB.go(hrefWith(keep,{q:document.getElementById("wxWikiInput").value.trim(),sys:sys}))});
}});
})();
