/* 平台工具：
 *   HUB.shareImage(source,opts)  source 可為 canvas、SVG 元素或一般 DOM 元素（DOM 用 html2canvas，延遲載入）；
 *       圖下方自動加署名列（LOGO、名字、聯絡方式、網站名），輸出 PNG，可下載或用系統分享。
 *       opts：{title, filename, show:false（不跳預覽視窗）, scale}；回傳 Promise<{canvas,blob}>
 *   盤面工具列：命盤類、占卜類頁面右下角「存圖／分享」「畫筆標註」「並排比較」「雙人看盤」。
 *       模組可在想要存圖的區塊加 data-share（沒有就存整頁內容）；中宮或想放署名的地方加 data-wx-sig。
 *   並排比較 #/compare?l=<模組>&lc=<命例id>&r=<模組>&rc=<命例id>&link=1&year=2026
 *   embed=1 的 iframe 會用 postMessage 回報路由，並接收 {type:"wx:year",year} 換流年。 */
(function(){
var esc=HUB.esc, H2C="assets/vendor/html2canvas.min.js", UI=window.UI;
function cssVar(n,fb){var v=getComputedStyle(document.documentElement).getPropertyValue(n).trim();return v||fb}
function selfId(){var s=window.CASES&&CASES.self();return s&&s.id?s.id:""}
function caseName(id){if(!id){var s=window.CASES&&CASES.self();return s?(s.nick||s.name||"我"):"我"}var c=window.CASES&&CASES.get(id);return c?(c.nick||c.name||"未命名"):"（已刪除）"}
function toast(msg,ms){var t=document.getElementById("wxToast");if(!t){t=document.createElement("div");t.id="wxToast";t.className="wx-toast";t.setAttribute("role","status");document.body.appendChild(t)}
  t.textContent=msg;t.hidden=false;clearTimeout(t._h);if(ms!==0)t._h=setTimeout(function(){t.hidden=true},ms||2400)}
function hashFor(key,params){var q=Object.keys(params).filter(function(k){return params[k]!==""&&params[k]!=null}).map(function(k){return encodeURIComponent(k)+"="+encodeURIComponent(params[k])}).join("&");return "#/"+key+(q?"?"+q:"")}

/* =================== 分享圖 =================== */
var SVG_PROPS=["fill","stroke","stroke-width","stroke-dasharray","stroke-linecap","stroke-linejoin","opacity","fill-opacity","stroke-opacity","stop-color","stop-opacity","font-family","font-size","font-weight","text-anchor","dominant-baseline","letter-spacing","visibility"];
function svgToCanvas(svg,scale){
  var box=svg.getBoundingClientRect(), w=Math.max(1,Math.round(box.width)), h=Math.max(1,Math.round(box.height));
  var clone=svg.cloneNode(true), A=[svg].concat([].slice.call(svg.querySelectorAll("*"))), B=[clone].concat([].slice.call(clone.querySelectorAll("*")));
  A.forEach(function(el,i){var cs=getComputedStyle(el),s="";SVG_PROPS.forEach(function(p){var v=cs.getPropertyValue(p);if(v)s+=p+":"+v+";"});if(B[i])B[i].setAttribute("style",s)});
  clone.setAttribute("xmlns","http://www.w3.org/2000/svg");clone.setAttribute("width",w);clone.setAttribute("height",h);
  var xml=new XMLSerializer().serializeToString(clone);
  return new Promise(function(res,rej){
    var img=new Image();
    img.onload=function(){var c=document.createElement("canvas");c.width=w*scale;c.height=h*scale;var g=c.getContext("2d");g.fillStyle=cssVar("--panel-solid","#0E1430");g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);res(c)};
    img.onerror=function(){rej(new Error("SVG 轉圖失敗"))};
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(xml);
  });
}
function domToCanvas(el,scale){
  return HUB.load(H2C).then(function(){
    return window.html2canvas(el,{backgroundColor:cssVar("--void","#05070F"),scale:scale,useCORS:true,logging:false,
      ignoreElements:function(x){return x.classList&&(x.classList.contains("wx-tools")||x.classList.contains("wx-anno")||x.classList.contains("wx-anno-bar")||x.classList.contains("wx-noshot")||x.classList.contains("wx-duo"))},
      onclone:function(doc){doc.documentElement.style.setProperty("--wx-zoom","1")}});
  });
}
function toCanvas(src,opts){
  var scale=opts.scale||2;
  if(src&&src.tagName==="CANVAS")return Promise.resolve(src);
  if(src&&typeof SVGSVGElement!=="undefined"&&src instanceof SVGSVGElement)return svgToCanvas(src,scale);
  if(src&&src.nodeType===1)return domToCanvas(src,scale);
  return Promise.reject(new Error("無法產生圖片：來源不是畫布、SVG 或頁面元素"));
}
function loadImg(src){return new Promise(function(res){if(!src)return res(null);var i=new Image();i.onload=function(){res(i)};i.onerror=function(){res(null)};i.src=src})}
function fitText(g,text,maxW){if(!text)return "";if(g.measureText(text).width<=maxW)return text;var a=Array.from(text);while(a.length&&g.measureText(a.join("")+"…").width>maxW)a.pop();return a.join("")+"…"}
function compose(c,opts){
  var sig=window.SETTINGS?SETTINGS.signature():{site:"萬象羅盤",url:location.host};
  return loadImg(sig.logo).then(function(logo){
    var k=Math.max(1,c.width/900), pad=Math.round(22*k), th=opts.title?Math.round(52*k):0, fh=Math.round(86*k);
    var out=document.createElement("canvas");out.width=c.width+pad*2;out.height=c.height+pad*2+th+fh;
    var g=out.getContext("2d"), gold=cssVar("--gold","#D9B56A"), bright=cssVar("--gold-bright","#F1D58E"), ink=cssVar("--ink","#ECE6D6"), muted=cssVar("--muted","#8F97B5");
    var disp='"Noto Serif TC","Songti TC",serif', body='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    g.fillStyle=cssVar("--void","#05070F");g.fillRect(0,0,out.width,out.height);
    if(th){g.fillStyle=bright;g.font="900 "+Math.round(24*k)+"px "+disp;g.textBaseline="middle";g.fillText(fitText(g,opts.title,out.width-pad*2),pad,pad+th/2)}
    g.drawImage(c,pad,pad+th);
    var y0=out.height-fh;
    g.fillStyle=cssVar("--panel-solid","#0E1430");g.fillRect(0,y0,out.width,fh);
    g.fillStyle=gold;g.fillRect(0,y0,out.width,Math.max(1,Math.round(1.5*k)));
    var x=pad, lh=Math.round(54*k);
    if(logo){var s=Math.min(lh/logo.height,lh*2/logo.width), lw=logo.width*s, lhh=logo.height*s;g.drawImage(logo,x,y0+(fh-lhh)/2,lw,lhh);x+=lw+Math.round(14*k)}
    g.textBaseline="alphabetic";
    var rightW=Math.round(220*k);
    if(sig.name||sig.contact){
      g.fillStyle=bright;g.font="700 "+Math.round(21*k)+"px "+disp;g.fillText(fitText(g,sig.name||"",out.width-x-rightW-pad),x,y0+fh/2-(sig.contact?Math.round(2*k):-Math.round(7*k)));
      if(sig.contact){g.fillStyle=muted;g.font=Math.round(14*k)+"px "+body;g.fillText(fitText(g,sig.contact,out.width-x-rightW-pad),x,y0+fh/2+Math.round(22*k))}
    }
    g.textAlign="right";g.fillStyle=ink;g.font="900 "+Math.round(19*k)+"px "+disp;g.fillText(sig.site||"萬象羅盤",out.width-pad,y0+fh/2);
    g.fillStyle=muted;g.font=Math.round(12*k)+"px "+body;g.fillText(fitText(g,sig.url||"",rightW),out.width-pad,y0+fh/2+Math.round(20*k));
    g.textAlign="left";
    return out;
  });
}
function stamp(){var d=new Date();return d.getFullYear()+("0"+(d.getMonth()+1)).slice(-2)+("0"+d.getDate()).slice(-2)+"-"+("0"+d.getHours()).slice(-2)+("0"+d.getMinutes()).slice(-2)}
function showShare(r,opts){
  var url=URL.createObjectURL(r.blob), name=(opts.filename||"萬象羅盤")+"-"+stamp()+".png", file=null;
  try{file=new File([r.blob],name,{type:"image/png"})}catch(e){}
  var canShare=!!(file&&navigator.canShare&&navigator.canShare({files:[file]}));
  var d=document.createElement("dialog");d.className="wx-dlg";
  d.innerHTML='<div class="dlg-head"><h3>分享圖</h3><button type="button" class="btn-text" data-x>關閉</button></div><div class="wx-dlg-img"><img src="'+url+'" alt="分享圖預覽"></div>'+
    '<p style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0 0"><a class="btn-gold" href="'+url+'" download="'+esc(name)+'">下載 PNG</a>'+(canShare?'<button type="button" class="btn-line" data-share>分享到…</button>':"")+'<span class="small muted" style="align-self:center">署名可在「設定」修改</span></p>';
  document.body.appendChild(d);
  d.querySelector("[data-x]").onclick=function(){d.close()};
  d.addEventListener("close",function(){d.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000)});
  var sb=d.querySelector("[data-share]");if(sb)sb.onclick=function(){navigator.share({files:[file],title:opts.title||"萬象羅盤"}).catch(function(){})};
  if(d.showModal)d.showModal();else d.setAttribute("open","");
}
function shareImage(source,opts){
  opts=opts||{};
  return toCanvas(source,opts).then(function(c){return compose(c,opts)}).then(function(out){
    return new Promise(function(res,rej){out.toBlob(function(b){b?res({canvas:out,blob:b}):rej(new Error("輸出圖片失敗"))},"image/png")});
  }).then(function(r){if(opts.show!==false)showShare(r,opts);return r});
}
HUB.shareImage=shareImage;

/* =================== 畫筆標註 =================== */
var COLORS=["#F1D58E","#FFFFFF","#D9644B","#FF8A5B","#F2C46B","#62C6A2","#5B8FE0","#B79AE6","#F2A7B8","#111111"];
var anno=null;
function startAnno(view,mod){
  stopAnno();
  var r=view.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
  var W=Math.round(r.width), H=Math.round(Math.max(r.height,view.scrollHeight));
  var cv=document.createElement("canvas");cv.className="wx-anno";
  cv.style.left=(r.left+window.scrollX)+"px";cv.style.top=(r.top+window.scrollY)+"px";cv.style.width=W+"px";cv.style.height=H+"px";
  cv.width=W*dpr;cv.height=H*dpr;
  var g=cv.getContext("2d");g.scale(dpr,dpr);g.lineCap="round";g.lineJoin="round";
  var st={cv:cv,g:g,view:view,mod:mod,strokes:[],cur:null,color:COLORS[2],size:4,erase:false,finger:true};
  var bar=document.createElement("div");bar.className="wx-anno-bar";bar.setAttribute("role","toolbar");bar.setAttribute("aria-label","畫筆標註");
  bar.innerHTML='<div class="wx-colors">'+COLORS.map(function(c,i){return '<button type="button" data-c="'+c+'" style="background:'+c+'" aria-label="顏色 '+(i+1)+'"'+(c===st.color?' class="on"':"")+'></button>'}).join("")+'</div>'+
    '<label class="wx-size">粗細 <input type="range" min="1" max="24" value="4" aria-label="筆畫粗細"></label>'+
    '<button type="button" data-a="erase">橡皮擦</button><button type="button" data-a="undo">復原</button><button type="button" data-a="clear">清除</button>'+
    '<label class="wx-finger"><input type="checkbox" checked> 手指也能畫</label>'+
    '<button type="button" data-a="save" class="btn-gold">存圖</button><button type="button" data-a="done">完成</button>';
  document.body.appendChild(cv);document.body.appendChild(bar);
  st.bar=bar;anno=st;
  function pos(e){var b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top,e.pointerType==="pen"?(e.pressure||0.5):0.5]}
  function drawSeg(s,a,b){g.globalCompositeOperation=s.erase?"destination-out":"source-over";g.strokeStyle=s.color;g.lineWidth=s.erase?s.size*3:s.size*(0.4+b[2]*1.2);
    g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
  function redraw(){g.clearRect(0,0,W,H);st.strokes.forEach(function(s){if(s.pts.length===1)drawSeg(s,s.pts[0],[s.pts[0][0]+0.1,s.pts[0][1],s.pts[0][2]]);for(var i=1;i<s.pts.length;i++)drawSeg(s,s.pts[i-1],s.pts[i])});g.globalCompositeOperation="source-over"}
  cv.addEventListener("pointerdown",function(e){if(e.pointerType==="touch"&&!st.finger)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(err){}
    st.cur={color:st.color,size:st.size,erase:st.erase,pts:[pos(e)],id:e.pointerId};st.strokes.push(st.cur);drawSeg(st.cur,st.cur.pts[0],[st.cur.pts[0][0]+0.1,st.cur.pts[0][1],st.cur.pts[0][2]])});
  cv.addEventListener("pointermove",function(e){var s=st.cur;if(!s||s.id!==e.pointerId)return;e.preventDefault();
    var evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];if(!evs.length)evs=[e];evs.forEach(function(ev){var p=pos(ev);drawSeg(s,s.pts[s.pts.length-1],p);s.pts.push(p)})});
  function end(e){if(st.cur&&st.cur.id===e.pointerId){st.cur=null;g.globalCompositeOperation="source-over"}}
  cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);
  bar.addEventListener("input",function(e){if(e.target.type==="range")st.size=+e.target.value});
  bar.addEventListener("change",function(e){if(e.target.type==="checkbox"){st.finger=e.target.checked;cv.classList.toggle("nofinger",!st.finger)}});
  bar.addEventListener("click",function(e){
    var c=e.target.closest("[data-c]");if(c){st.color=c.getAttribute("data-c");st.erase=false;bar.querySelectorAll("[data-c]").forEach(function(x){x.classList.toggle("on",x===c)});bar.querySelector('[data-a="erase"]').classList.remove("on");return}
    var a=e.target.closest("[data-a]");if(!a)return;var act=a.getAttribute("data-a");
    if(act==="erase"){st.erase=!st.erase;a.classList.toggle("on",st.erase)}
    else if(act==="undo"){st.strokes.pop();redraw()}
    else if(act==="clear"){if(!st.strokes.length||confirm("要清除所有標註嗎？")){st.strokes=[];redraw()}}
    else if(act==="save")saveWithAnno();
    else if(act==="done")stopAnno();
  });
  toast("用滑鼠、手指或觸控筆直接在盤上畫。按「完成」結束。");
}
function stopAnno(){if(!anno)return;anno.cv.remove();anno.bar.remove();anno=null}
function saveWithAnno(){
  var st=anno;if(!st)return;toast("產生圖片中…",0);
  domToCanvas(st.view,2).then(function(base){
    /* 標註層與畫面同寬，依寬度等比例疊上去 */
    var g=base.getContext("2d");g.drawImage(st.cv,0,0,base.width,base.width*st.cv.height/st.cv.width);
    return shareImage(base,{title:(st.mod&&st.mod.title||"")+"（標註）",filename:"萬象羅盤-標註"});
  }).then(function(){toast("完成",800)},function(err){toast(err.message,4000)});
}
window.addEventListener("resize",function(){if(anno&&Math.abs(anno.view.getBoundingClientRect().width-parseFloat(anno.cv.style.width))>40){toast("視窗大小改變，標註已結束");stopAnno()}});

/* =================== 雙人看盤（同一模組在兩位命例間快速切換） =================== */
function duoGet(){try{return JSON.parse(sessionStorage.getItem("wx.duo"))||null}catch(e){return null}}
function duoSet(v){if(v)sessionStorage.setItem("wx.duo",JSON.stringify(v));else sessionStorage.removeItem("wx.duo")}
function caseHref(key,params,id){var p=Object.assign({},params);delete p.reading;p.case=id;p.focus="no";return hashFor(key,p)}
function duoBar(view,key,params){
  var d=duoGet();if(!d)return;
  var cur=params.case||selfId();
  var bar=document.createElement("div");bar.className="wx-duo wx-noshot";bar.setAttribute("role","tablist");bar.setAttribute("aria-label","雙人看盤");
  bar.innerHTML='<span class="small muted">雙人看盤</span>'+[d.a,d.b].map(function(id){return '<a role="tab" aria-selected="'+(id===cur)+'" class="'+(id===cur?"on":"")+'" href="'+esc(caseHref(key,params,id))+'">'+esc(caseName(id))+'</a>'}).join("")+
    '<button type="button" class="btn-text" data-x aria-label="結束雙人看盤">結束</button>';
  view.insertBefore(bar,view.firstChild);
  bar.querySelector("[data-x]").onclick=function(){duoSet(null);bar.remove()};
}
function duoPick(view,key,params){
  var old=document.querySelector(".wx-pop");if(old){old.remove();return}
  var cur=params.case||selfId(), list=window.CASES?CASES.list().filter(function(c){return c.id!==cur}):[];
  var pop=document.createElement("div");pop.className="wx-pop";
  pop.innerHTML='<b>選第二位命例</b>'+(list.length?'<div class="wx-pop-list">'+list.slice(0,60).map(function(c){return '<button type="button" data-id="'+esc(c.id)+'">'+esc(c.nick||c.name||"未命名")+' <small>'+esc(c.date||"")+'</small></button>'}).join("")+'</div>':'<p class="small muted">命例清單裡還沒有其他人。<a href="#/cases">去新增命例</a></p>')+
    '<button type="button" class="btn-text" data-x>取消</button>';
  document.body.appendChild(pop);
  pop.addEventListener("click",function(e){
    if(e.target.closest("[data-x]")){pop.remove();return}
    var b=e.target.closest("[data-id]");if(!b)return;
    duoSet({a:cur,b:b.getAttribute("data-id")});pop.remove();
    var exist=view.querySelector(".wx-duo");if(exist)exist.remove();duoBar(view,key,params);
    toast("點上方名字就能在兩人之間切換");
  });
}

/* =================== 盤面工具列 =================== */
var CATS={chart:1,divine:1};
function cleanup(){var t=document.querySelector(".wx-tools");if(t)t.remove();var p=document.querySelector(".wx-pop");if(p)p.remove();stopAnno()}
function shareTarget(view){return view.querySelector("[data-share]")||view}
function buildToolbar(view,key,params,mod){
  var bar=document.createElement("div");bar.className="wx-tools";bar.setAttribute("role","toolbar");bar.setAttribute("aria-label","盤面工具");
  bar.innerHTML='<button type="button" data-t="share"><span aria-hidden="true">⤓</span>存圖／分享</button>'+
    '<button type="button" data-t="pen"><span aria-hidden="true">✎</span>畫筆標註</button>'+
    (mod.cat==="chart"?'<button type="button" data-t="cmp" class="wx-desk"><span aria-hidden="true">⇆</span>並排比較</button><button type="button" data-t="duo"><span aria-hidden="true">⇄</span>雙人看盤</button>':
      '<button type="button" data-t="cmp" class="wx-desk"><span aria-hidden="true">⇆</span>並排比較</button>')+
    (LINKABLE[key]&&HUB.MODS.wiki?'<a href="'+esc(hashFor("wiki",{from:key,case:params.case||""}))+'"><span aria-hidden="true">典</span>小百科</a>':"");
  document.body.appendChild(bar);
  bar.addEventListener("click",function(e){
    var b=e.target.closest("[data-t]");if(!b)return;var t=b.getAttribute("data-t");
    if(t==="share"){toast("產生圖片中…",0);shareImage(shareTarget(view),{title:mod.title,filename:"萬象羅盤-"+mod.title}).then(function(){toast("完成",800)},function(err){toast(err.message,4000)})}
    else if(t==="pen"){if(anno)stopAnno();else startAnno(view,mod)}
    else if(t==="cmp"){var cmpKey=mod.cat==="chart"?key:"ziwei";HUB.go(hashFor("compare",{l:cmpKey,lc:params.case||selfId(),r:cmpKey}))}
    else if(t==="duo")duoPick(view,key,params);
  });
}
/* 中宮署名：命盤中宮（.pal.center）或模組標記 data-wx-sig 的地方 */
function putSignature(view){
  if(!window.SETTINGS)return;var s=SETTINGS.signature();if(!s.text&&!s.logo)return;
  view.querySelectorAll(".pal.center,[data-wx-sig]").forEach(function(box){
    if(box.querySelector(".wx-sig"))return;
    var d=document.createElement("div");d.className="wx-sig";
    d.innerHTML=(s.logo?'<img src="'+esc(s.logo)+'" alt="">':"")+(s.text?'<span>'+esc(s.text)+'</span>':"");
    box.appendChild(d);
  });
}
UI.onRender(function(view,key,params){
  cleanup();
  var mod=HUB.MODS[key];if(!mod)return;
  putSignature(view);
  if(UI.isEmbed()){postRoute(key,params);return}
  if(!CATS[mod.cat])return;
  if(window.SETTINGS&&SETTINGS.get("toolbar")===false)return;
  buildToolbar(view,key,params,mod);
  if(mod.cat==="chart")duoBar(view,key,params);
});
window.addEventListener("hashchange",cleanup);

/* =================== embed（iframe 內）通訊 =================== */
function postRoute(key,params){if(window.parent&&window.parent!==window)window.parent.postMessage({type:"wx:route",key:key,params:params},location.origin)}
window.addEventListener("message",function(e){
  if(e.origin!==location.origin||!e.data||e.data.type!=="wx:year"||!UI.isEmbed())return;
  var r=HUB.parse(), y=String(e.data.year), p=Object.assign({},r.params);
  if(p.year===y&&(r.path!=="ziwei"||p.y===y))return;
  p.year=y;if(r.path==="ziwei")p.y=y;p.focus="no";p.embed="1";
  location.replace(hashFor(r.path||"home",p));
});

/* =================== 並排比較頁 =================== */
var LINKABLE={ziwei:1,bazi:1}, cmpState=null;
function frameSrc(mod,id,year,link){var p={embed:"1"};if(id)p.case=id;if(link&&year){p.year=year;if(mod==="ziwei")p.y=year}return "index.html"+hashFor(mod,p)}
function onCmpMsg(e){
  var S=cmpState;if(!S||e.origin!==location.origin||!e.data||e.data.type!=="wx:route")return;
  var side=e.source===S.L.contentWindow?"L":e.source===S.R.contentWindow?"R":null;if(!side)return;
  var y=+(e.data.params.year||e.data.params.y||0);
  if(!S.link||!y||y===S.year)return;
  setYear(y,side);
}
function setYear(y,from){
  var S=cmpState;if(!S)return;S.year=y;
  var inp=document.getElementById("wxCmpYear");if(inp)inp.value=y;
  [["L",S.L],["R",S.R]].forEach(function(f){if(f[0]!==from&&f[1].contentWindow)f[1].contentWindow.postMessage({type:"wx:year",year:y},location.origin)});
  var r=HUB.parse();r.params.year=String(y);history.replaceState(null,"",hashFor("compare",r.params));
}
HUB.register("compare",{title:"並排比較",tab:"chart",
  leave:function(){window.removeEventListener("message",onCmpMsg);cmpState=null},
  render:function(el,params){
  var mods=HUB.ORDER.filter(function(k){return HUB.MODS[k].cat==="chart"});
  var cases=window.CASES?CASES.list():[], me=selfId();
  var l=HUB.MODS[params.l]&&HUB.MODS[params.l].cat==="chart"?params.l:(mods.indexOf("ziwei")>=0?"ziwei":mods[0]);
  var r=HUB.MODS[params.r]&&HUB.MODS[params.r].cat==="chart"?params.r:l;
  var lc=params.lc!=null?params.lc:me, rc=params.rc!=null?params.rc:(cases.filter(function(c){return c.id!==lc})[0]||{}).id||lc;
  var canLink=LINKABLE[l]&&LINKABLE[r], link=canLink&&params.link==="1", year=+(params.year||new Date().getFullYear());
  function modSel(id,v){return '<select id="'+id+'" aria-label="模組">'+mods.map(function(k){return '<option value="'+k+'"'+(k===v?" selected":"")+'>'+esc(HUB.MODS[k].title)+'</option>'}).join("")+'</select>'}
  function caseSel(id,v){var opts=cases.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===v?" selected":"")+'>'+esc((c.nick||c.name||"未命名")+(c.isSelf?"（自己）":""))+'</option>'}).join("");
    if(!cases.length)opts='<option value="">我（我的生辰）</option>';return '<select id="'+id+'" aria-label="命例">'+opts+'</select>'}
  el.innerHTML='<header class="page-head"><div class="crumbs"><a href="#/">萬象羅盤</a> · <a href="#/explore?c=chart">命盤</a></div><h1>並排比較</h1><p>左右各排一張盤，方便對照兩個人，或同一個人的不同排盤法。兩邊都是紫微或八字時，可以開「流年連動」一起換年份。</p></header>'+
    '<section class="panel-box pad wx-cmp-ctl"><div class="wx-cmp-side"><b>左</b>'+modSel("wxL",l)+caseSel("wxLc",lc)+'</div><div class="wx-cmp-side"><b>右</b>'+modSel("wxR",r)+caseSel("wxRc",rc)+'</div>'+
    (canLink?'<div class="wx-cmp-link"><label class="check"><input type="checkbox" id="wxLink"'+(link?" checked":"")+'>流年連動</label><span'+(link?"":" hidden")+' id="wxYearBox"><button type="button" class="btn-text" data-y="-1" aria-label="前一年">←</button><input type="number" id="wxCmpYear" min="1900" max="2100" value="'+year+'" aria-label="流年"><button type="button" class="btn-text" data-y="1" aria-label="後一年">→</button></span></div>':'<p class="small muted" style="margin:0">流年連動只支援兩邊都是紫微斗數或八字。</p>')+
    '</section><div class="wx-cmp-tabs" role="tablist"><button type="button" class="on" data-side="L">左盤</button><button type="button" data-side="R">右盤</button></div>'+
    '<div class="wx-cmp show-L"><iframe name="wxL" title="左盤" src="'+esc(frameSrc(l,lc,year,link))+'"></iframe><iframe name="wxR" title="右盤" src="'+esc(frameSrc(r,rc,year,link))+'"></iframe></div>'+
    '<p class="small muted">手機上可用上方「左盤／右盤」切換；也可以在命盤頁的工具列用「雙人看盤」快速切換兩個人。</p>';
  var fr=el.querySelectorAll(".wx-cmp iframe");
  cmpState={L:fr[0],R:fr[1],link:link,year:year};
  window.removeEventListener("message",onCmpMsg);window.addEventListener("message",onCmpMsg);
  function reload(){var p={l:val("wxL"),lc:val("wxLc"),r:val("wxR"),rc:val("wxRc")};var lk=document.getElementById("wxLink");if(lk&&lk.checked&&LINKABLE[p.l]&&LINKABLE[p.r]){p.link="1";p.year=String(cmpState.year)}HUB.go(hashFor("compare",p))}
  function val(id){return document.getElementById(id).value}
  ["wxL","wxLc","wxR","wxRc","wxLink"].forEach(function(id){var x=document.getElementById(id);if(x)x.addEventListener("change",reload)});
  var yi=document.getElementById("wxCmpYear");
  if(yi){yi.addEventListener("change",function(){var y=+yi.value;if(y>=1900&&y<=2100)setYear(y,null)});
    el.querySelectorAll("[data-y]").forEach(function(b){b.onclick=function(){setYear(cmpState.year+(+b.getAttribute("data-y")),null)}})}
  el.querySelectorAll(".wx-cmp-tabs [data-side]").forEach(function(b){b.onclick=function(){var s=b.getAttribute("data-side");el.querySelector(".wx-cmp").className="wx-cmp show-"+s;el.querySelectorAll(".wx-cmp-tabs [data-side]").forEach(function(x){x.classList.toggle("on",x===b)})}});
}});
})();
