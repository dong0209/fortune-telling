/* 占卜類：塔羅、雷諾曼、盧恩、求籤擲筊、六爻、梅花易數
 * 第二期：六爻八種起卦、伏神與逐爻直指、周易原文；梅花六種起卦（含筆畫起卦，筆畫資料 vendor/strokes.js 延遲載入）與錯綜卦氣；塔羅親手洗切挑牌與占卜卡；所有占卜可存成卦例 */
(function(){
var C=FT.core, esc=HUB.esc, I=FT.iching, D=FT.draw;
var ROMAN=["0","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI"];
var SUIT={wands:"杖",cups:"杯",swords:"劍",pentacles:"幣"};
var RANK={1:"A",11:"侍",12:"騎",13:"后",14:"王"};
var TOPIC={general:"綜合",love:"感情",career:"事業",money:"財運"};
function $(id){return document.getElementById(id)}
function tw(s){return window.lunarTW?window.lunarTW(s):s}
function m8(n){var r=n%8;return r||8}
function preparing(el,what){el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><p class="notice soft">'+esc(what)+'的內容資料準備中，完成後這裡就能使用。</p></section>')}
function cardSymbol(c){return c.arcana==="major"?"✶":SUIT[c.suit]}
function cardNo(c){return c.arcana==="major"?ROMAN[c.rank]:(RANK[c.rank]||c.rank)}
function cardFace(c,rev){
  return '<div class="face'+(rev?" rev":"")+'"><span class="no">'+cardNo(c)+'</span><span class="art">'+cardSymbol(c)+'</span><span><b>'+esc(c.name)+'</b><br><small>'+esc(c.en)+(rev?"・逆位":"")+'</small></span></div>';
}
function hexHTML(h,label,moving){
  var ls=h.lines.map(function(v,i){return '<i class="ln'+(v?"":" yin")+(moving&&moving.indexOf(i+1)>=0?" mv":"")+'"></i>'}).reverse().join("");
  return '<figure class="hx"><figcaption class="lab">'+label+'</figcaption><div class="hx-lines" aria-hidden="true">'+ls+'</div><b>'+esc(h.full)+'</b><span class="muted small">第 '+h.no+' 卦・'+HUB.lvl(["","大凶","凶","平","吉","大吉"][h.luck])+'</span></figure>';
}
function bindTabs(root,cb){
  var tabs=root.querySelectorAll("[data-m]");
  tabs.forEach(function(b){b.onclick=function(){tabs.forEach(function(x){x.setAttribute("aria-selected",x===b?"true":"false")});
    root.querySelectorAll("[data-p]").forEach(function(p){p.hidden=p.dataset.p!==b.dataset.m});cb&&cb(b.dataset.m)}});
}
function localStr(d){return C.ymd(d)+"T"+C.pad2(d.getHours())+":"+C.pad2(d.getMinutes())}
function parseLocal(s){var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s||"");return m?new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]):new Date()}
function fmtTime(s){return String(s||"").replace("T"," ")}

/* ---------- 卦例：存檔、掛命例、事後補寫 ---------- */
function hasCases(){return typeof CASES!=="undefined"&&!!CASES.readings}
function caseLabel(c){return (c.nick||c.name||"未命名")+(c.isSelf?"（自己）":c.isClient?"（客戶）":"")}
function caseOptions(sel){
  return '<option value="">不指定命例</option>'+CASES.list().map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===sel?" selected":"")+'>'+esc(caseLabel(c))+'</option>'}).join("");
}
var seq=0;
/* get() 在按下時才取當下的卦例內容：{type,title,question,data,summary} */
function saveBox(host,get,params){
  if(!host)return;
  if(!hasCases()){host.insertAdjacentHTML("beforeend",'<p class="small muted">卦例功能尚未載入，暫時無法存檔。</p>');return}
  var id="dvs"+(++seq), p0=get();
  host.insertAdjacentHTML("beforeend",'<div class="dv-save" id="'+id+'"><h3>存成卦例</h3><p class="small muted" style="margin:0 0 8px">存在這台裝置；之後可以補寫解讀、實際結果與應驗日期，累積自己的占驗紀錄。</p><div class="form-grid">'+
    '<div class="field"><label for="'+id+'t">標題</label><input id="'+id+'t" maxlength="40" value="'+esc(p0.title||"")+'"></div>'+
    '<div class="field"><label for="'+id+'c">掛在哪位命例名下（選填）</label><select id="'+id+'c">'+caseOptions(params&&params.case)+'</select></div></div>'+
    '<button class="btn-gold" type="button" id="'+id+'b">存成卦例</button> <span class="small muted" role="status" id="'+id+'s"></span></div>');
  $(id+"b").onclick=function(){
    var p=get();p.title=$(id+"t").value.trim()||p.title;p.caseId=$(id+"c").value||null;
    var r=CASES.readings.save(p);
    try{history.replaceState(null,"","#/"+p.type+"?reading="+encodeURIComponent(r.id))}catch(e){}
    var box=$(id), wrap=document.createElement("div");box.parentNode.replaceChild(wrap,box);
    mountEditor(wrap,r,"已存成卦例。");
  };
}
function mountEditor(host,r,msg){
  var id="dve"+(++seq), c=r.caseId&&CASES.get(r.caseId);
  host.insertAdjacentHTML("beforeend",'<div class="dv-save dv-editor" id="'+id+'"><h3>卦例紀錄</h3><div class="mini-kv">'+
    '<div><span>標題</span>'+esc(r.title||"未命名")+'</div><div><span>存檔時間</span>'+esc(new Date(r.createdAt).toLocaleString("zh-TW",{hour12:false}))+'</div>'+
    '<div><span>命例</span>'+(c?esc(caseLabel(c)):"未指定")+'</div>'+(r.question?'<div><span>問題</span>'+esc(r.question)+'</div>':"")+'</div>'+
    '<div class="field" style="margin-top:10px"><label for="'+id+'i">我的解讀</label><textarea id="'+id+'i" rows="3" maxlength="2000" placeholder="當下怎麼解這一卦、這組牌">'+esc(r.interpretation||"")+'</textarea></div>'+
    '<div class="form-grid"><div class="field" style="grid-column:1/-1"><label for="'+id+'o">實際結果（事後補寫）</label><textarea id="'+id+'o" rows="2" maxlength="2000" placeholder="後來發生了什麼？準不準？">'+esc(r.outcome||"")+'</textarea></div>'+
    '<div class="field"><label for="'+id+'d">應驗日期</label><input type="date" id="'+id+'d" value="'+esc(r.outcomeDate||"")+'"></div>'+
    '<div class="field"><label for="'+id+'c">命例</label><select id="'+id+'c">'+caseOptions(r.caseId)+'</select></div></div>'+
    '<button class="btn-gold" type="button" id="'+id+'b">儲存紀錄</button> <a class="btn-text" href="#/cases">到命例管理看全部卦例</a> <span class="small muted" role="status" id="'+id+'s">'+esc(msg||"")+'</span></div>');
  $(id+"b").onclick=function(){
    var cur=CASES.readings.get(r.id)||r;
    cur.interpretation=$(id+"i").value.trim();cur.outcome=$(id+"o").value.trim();cur.outcomeDate=$(id+"d").value||null;cur.caseId=$(id+"c").value||null;
    r=CASES.readings.save(cur);$(id+"s").textContent="已儲存。";
  };
}
/* 有 ?reading= 時取出卦例：null＝沒有指定、false＝找不到、物件＝卦例 */
function loadReading(el,params,type){
  if(!params.reading)return null;
  var r=hasCases()?CASES.readings.get(params.reading):null;
  if(!r||r.type!==type){el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><p class="notice">找不到這筆卦例，可能已經刪除，或是在另一台裝置上存的。</p><a class="btn-line" href="#/'+type+'">重新占卜</a></section>');return false}
  el.insertAdjacentHTML("beforeend",'<p class="small muted dv-saved-head">這是存檔的卦例「'+esc(r.title||"")+'」，畫面依當時的結果重新畫出。<a href="#/'+type+'">重新占卜</a></p>');
  return r;
}

/* ---------- 占卜卡圖片 ---------- */
function shareCanvas(canvas,opt,share){
  if(typeof HUB.shareImage==="function")return HUB.shareImage(canvas,opt);
  canvas.toBlob(function(b){
    if(!b)return;var f=null;try{f=new File([b],opt.filename,{type:"image/png"})}catch(e){}
    if(share&&f&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:opt.title,text:opt.text}).catch(function(){});return}
    var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=opt.filename;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);
  },"image/png");
}
function wrapText(ctx,text,x,y,maxW,lh,maxLines){
  var line="", lines=[];Array.from(String(text||"")).forEach(function(ch){if(ctx.measureText(line+ch).width>maxW&&line){lines.push(line);line=ch}else line+=ch});if(line)lines.push(line);
  if(maxLines&&lines.length>maxLines){lines=lines.slice(0,maxLines);lines[maxLines-1]=lines[maxLines-1].slice(0,-1)+"…"}
  lines.forEach(function(l,i){ctx.fillText(l,x,y+i*lh)});return lines.length*lh;
}
function rrect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
var SERIF='"Noto Serif TC","Songti TC","PMingLiU",serif', SANS='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
function tarotCanvas(R,q,topic){
  var n=R.cards.length, cols=n<=3?n:n<=6?3:n<=10?5:5, W=1080, pad=56, gap=22;
  var cw=Math.min(230,(W-pad*2-gap*(cols-1))/cols), ch=cw*1.62, rows=Math.ceil(n/cols), qh=q?70:0;
  var H=Math.round(250+qh+rows*(ch+118)+110);
  var cv=document.createElement("canvas");cv.width=W;cv.height=H;var x=cv.getContext("2d");
  var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#0E1430");g.addColorStop(1,"#05070F");x.fillStyle=g;x.fillRect(0,0,W,H);
  x.strokeStyle="rgba(217,181,106,.5)";x.lineWidth=2;rrect(x,20,20,W-40,H-40,14);x.stroke();
  x.textAlign="center";x.fillStyle="#D9B56A";x.font="600 24px "+SANS;x.fillText("萬象羅盤・塔羅占卜",W/2,82);
  x.fillStyle="#F1D58E";x.font="900 54px "+SERIF;x.fillText(R.name,W/2,150);
  x.fillStyle="#8F97B5";x.font="22px "+SANS;x.fillText(new Date().toLocaleDateString("zh-TW")+"・"+TOPIC[topic||"general"]+"・"+n+" 張",W/2,192);
  if(q){x.fillStyle="#ECE6D6";x.font="26px "+SERIF;wrapText(x,"問："+q,W/2,240,W-pad*2,34,2)}
  var top=230+qh;
  R.cards.forEach(function(it,i){
    var c=it.card, col=i%cols, row=Math.floor(i/cols), inRow=Math.min(cols,n-row*cols), rowW=inRow*cw+(inRow-1)*gap;
    var cx=(W-rowW)/2+col*(cw+gap), cy=top+row*(ch+118);
    var cg=x.createLinearGradient(0,cy,0,cy+ch);cg.addColorStop(0,"#17204a");cg.addColorStop(1,"#0b1029");x.fillStyle=cg;rrect(x,cx,cy,cw,ch,12);x.fill();
    x.strokeStyle="#D9B56A";x.lineWidth=2;x.stroke();
    x.fillStyle="#D9B56A";x.font="18px "+SERIF;x.fillText(String(cardNo(c)),cx+cw/2,cy+32);
    x.save();x.translate(cx+cw/2,cy+ch*0.48);if(it.rev)x.rotate(Math.PI);x.fillStyle="#F1D58E";x.font=Math.round(cw*0.36)+"px "+SERIF;x.textBaseline="middle";x.fillText(cardSymbol(c),0,0);x.restore();
    x.fillStyle="#ECE6D6";x.font="700 "+Math.round(Math.min(26,cw*0.14))+"px "+SERIF;x.fillText(c.name,cx+cw/2,cy+ch-40);
    x.fillStyle=it.rev?"#D9644B":"#8F97B5";x.font=Math.round(Math.min(18,cw*0.1))+"px "+SANS;x.fillText(it.rev?"逆位":"正位",cx+cw/2,cy+ch-14);
    x.fillStyle="#D9B56A";x.font="600 "+Math.round(Math.min(20,cw*0.11))+"px "+SANS;x.fillText((i+1)+". "+it.pos,cx+cw/2,cy+ch+30);
    x.fillStyle="#ECE6D6";x.font=Math.round(Math.min(18,cw*0.1))+"px "+SANS;wrapText(x,(it.rev?c.kw.rev:c.kw.up).slice(0,3).join("・"),cx+cw/2,cy+ch+58,cw+gap-4,24,2);
  });
  x.fillStyle="#5D6688";x.font="18px "+SANS;x.fillText("萬象羅盤｜傳統占卜的程式化推演，僅供自我探索參考",W/2,H-48);
  return cv;
}
function imageTools(host,makeCanvas,opt){
  var id="dvi"+(++seq), canShare=typeof HUB.shareImage==="function"||(!!navigator.share&&!!navigator.canShare);
  host.insertAdjacentHTML("beforeend",'<div class="dv-img" id="'+id+'"><button class="btn-line" type="button" id="'+id+'g">產生占卜卡圖片</button><div class="dv-img-out" id="'+id+'o" hidden></div></div>');
  $(id+"g").onclick=function(){
    var cv=makeCanvas(), out=$(id+"o");out.hidden=false;out.innerHTML="";
    var img=new Image();img.alt="占卜卡預覽";img.src=cv.toDataURL("image/png");out.appendChild(img);
    out.insertAdjacentHTML("beforeend",'<div style="margin-top:8px"><button class="btn-gold" type="button" data-a="dl">'+(typeof HUB.shareImage==="function"?"分享／下載圖片":"下載圖片")+'</button> '+(canShare&&typeof HUB.shareImage!=="function"?'<button class="btn-line" type="button" data-a="sh">分享</button>':"")+'</div>');
    out.querySelector('[data-a="dl"]').onclick=function(){shareCanvas(cv,opt,false)};
    var sh=out.querySelector('[data-a="sh"]');if(sh)sh.onclick=function(){shareCanvas(cv,opt,true)};
  };
}

/* ---------- 塔羅 ---------- */
/* 牌陣排法：grid-template-areas；year 用圓形排列 */
var LAYOUT={one:[["c1"]],yesno:[["c1"]],three:[["c1","c2","c3"]],triangle:[[".","c2","."],["c1",".","c3"]],
  choice:[["c3",".","c5"],["c2",".","c4"],[".","c1","."]],love:[["c1","c3","c2"],[".","c4","."],[".","c5","."]],
  celtic:[[".","c3",".",".","c10"],["c5","c1","c2","c6","c9"],[".","c4",".",".","c8"],[".",".",".",".","c7"]]};
var tarotTimer=null;
function tarotCardBtn(x,i,style,opened){
  return '<button class="tcard'+(opened?" open":"")+'" type="button" data-i="'+i+'" style="'+style+'" aria-label="第 '+(i+1)+' 張：'+esc(x.pos)+(opened?"，"+esc(x.card.name)+(x.rev?"逆位":"正位"):"，點一下翻牌")+'"><div class="inner"><div class="back">萬</div>'+cardFace(x.card,x.rev)+'</div><span class="pos">'+(i+1)+'. '+esc(x.pos)+'</span></button>';
}
function spreadLayoutHTML(R,opened){
  if(R.spread==="year"){
    return '<div class="dv-year">'+R.cards.map(function(x,i){
      var st;if(i<12){var a=(i+1)*Math.PI/6;st="left:"+(50+40*Math.sin(a)).toFixed(2)+"%;top:"+(50-40*Math.cos(a)).toFixed(2)+"%"}else st="left:50%;top:50%";
      return tarotCardBtn(x,i,st,opened)}).join("")+'</div>';
  }
  var L=LAYOUT[R.spread]||[R.cards.map(function(_,i){return "c"+(i+1)})];
  return '<div class="dv-layout" style="grid-template-areas:'+L.map(function(r){return "'"+r.join(" ")+"'"}).join(" ")+'">'+R.cards.map(function(x,i){return tarotCardBtn(x,i,"grid-area:c"+(i+1),opened)}).join("")+'</div>';
}
function tarotReadHTML(R,x,i,topic){
  var c=x.card, side=x.rev?c.rev:c.up;
  return '<div class="card-read"><h3>'+(i+1)+'. '+esc(x.pos)+'：'+esc(c.name)+(x.rev?"（逆位）":"（正位）")+'</h3><div class="tags" style="margin:4px 0 6px">'+(x.rev?c.kw.rev:c.kw.up).map(function(k){return '<span class="tag">'+esc(k)+'</span>'}).join("")+'</div>'+
    '<p class="read" style="margin:0">'+esc(topic==="general"?side.general:side[topic]||side.general)+'</p>'+(topic!=="general"?'<p class="small muted" style="margin:4px 0 0">整體：'+esc(side.general)+'</p>':"")+'<p class="small" style="margin:4px 0 0;color:var(--gold)">建議：'+esc(side.advice)+'</p>'+
    (R.spread==="yesno"?'<p style="margin:8px 0 0"><b>'+D.yesNo(x)+'</b></p>':"")+'</div>';
}
function tarotSummaryHTML(R){
  if(R.cards.length<2)return "";
  var up=R.cards.filter(function(y){return !y.rev}).length, maj=R.cards.filter(function(y){return y.card.arcana==="major"}).length, n=R.cards.length;
  var suits={};R.cards.forEach(function(y){if(y.card.suit)suits[y.card.suit]=(suits[y.card.suit]||0)+1});
  var top=Object.keys(suits).sort(function(a,b){return suits[b]-suits[a]})[0];
  var SUIT_HINT={wands:"行動與熱情",cups:"情感與關係",swords:"思考與溝通",pentacles:"金錢與實際事務"};
  return '<div class="card-read"><h3>整體能量</h3><p class="read" style="margin:0">正位 '+up+' 張、逆位 '+(n-up)+' 張；大牌 '+maj+' 張。'+(maj>=n/2?"大牌多，代表這件事牽涉人生較重要的課題，外在力量的影響大。":"小牌為主，代表事情多半掌握在日常的選擇與行動裡。")+(up>=n/2?"整體能量偏順，可以積極推進。":"逆位偏多，先處理卡住的地方再前進。")+
    (top&&suits[top]>=2?"牌面以「"+SUIT[top]+"」最多，重心落在"+SUIT_HINT[top]+"。":"")+'</p></div>';
}
/* 牌陣畫好之後：翻牌、整體解讀、存卦例、占卜卡 */
function tarotStage(out,R,ctx){
  var opened=0, all=ctx.opened;
  out.innerHTML='<section class="panel-box pad">'+(ctx.q?'<p class="eyebrow"><span>問題</span>Question</p><p class="read" style="margin:0 0 6px">'+esc(ctx.q)+'</p>':"")+
    '<p class="small muted" style="margin:0">'+esc(R.name)+(all?"":'・一張一張點開，或 <button class="btn-text" type="button" id="tAll">全部翻開</button>')+'</p>'+spreadLayoutHTML(R,all)+'<div id="tRead"></div><div class="dv-tail"></div></section>';
  var read=$("tRead"), tail=out.querySelector(".dv-tail");
  function done(){
    read.insertAdjacentHTML("beforeend",tarotSummaryHTML(R));
    imageTools(tail,function(){return tarotCanvas(R,ctx.q,ctx.topic)},{title:"塔羅占卜："+R.name,text:ctx.q||"",filename:"tarot-"+C.ymd(new Date())+".png"});
    if(ctx.saved)mountEditor(tail,ctx.saved);
    else saveBox(tail,function(){return {type:"tarot",title:"塔羅・"+R.name+"："+R.cards.map(function(x){return x.card.name+(x.rev?"逆":"")}).join("、"),question:ctx.q,
      data:{spread:R.spread,cards:D.packCards(R),topic:ctx.topic,reversed:ctx.reversed,majorOnly:ctx.majorOnly},summary:R.cards.map(function(x){return x.pos+"："+x.card.name+(x.rev?"（逆位）":"")}).join("；")}},ctx.params);
  }
  function open(i){var b=out.querySelector('.tcard[data-i="'+i+'"]');if(!b||b.dataset.done)return;b.dataset.done="1";b.classList.add("open");opened++;
    b.setAttribute("aria-label","第 "+(i+1)+" 張："+R.cards[i].pos+"，"+R.cards[i].card.name+(R.cards[i].rev?"逆位":"正位"));
    read.insertAdjacentHTML("beforeend",tarotReadHTML(R,R.cards[i],i,ctx.topic));if(opened===R.cards.length)done()}
  if(all){R.cards.forEach(function(_,i){open(i)});return}
  out.querySelectorAll(".tcard").forEach(function(b){b.onclick=function(){open(+b.dataset.i)}});
  $("tAll").onclick=function(){R.cards.forEach(function(_,i){setTimeout(function(){open(i)},i*160)})};
  out.scrollIntoView({behavior:"smooth",block:"start"});
}
HUB.register("tarot",{title:"塔羅占卜",cat:"divine",icon:"✶",desc:"78 張牌、八種牌陣，親手洗牌切牌抽牌，可存卦例、做占卜卡",
  leave:function(){if(tarotTimer){clearInterval(tarotTimer);tarotTimer=null}},
  render:async function(el,params){
  el.innerHTML=HUB.pageHead("塔羅占卜","先在心裡想清楚一個問題，選好牌陣，親手洗牌、切牌，再從牌堆挑出牌，一張一張翻開。","divine");
  var saved=loadReading(el,params,"tarot");if(saved===false)return;
  var deck=await HUB.data("tarot");if(!deck)return preparing(el,"塔羅牌義");
  var sp=D.SPREADS;
  if(saved){var sd=saved.data||{}, SR=D.unpackCards(deck,sd.spread,sd.cards||[]);el.insertAdjacentHTML("beforeend",'<div id="tOut"></div>');
    tarotStage($("tOut"),SR,{q:saved.question,topic:sd.topic||"general",opened:true,saved:saved,params:params});return}
  var ORDER=["one","three","triangle","choice","celtic","love","year","yesno"];
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="tF" class="form-grid">'+
    '<div class="field" style="grid-column:1/-1"><label for="tQ">你的問題（選填，寫下來更專注）</label><input id="tQ" maxlength="60" placeholder="例如：這段關係接下來會怎麼發展？"></div>'+
    '<div class="field"><label for="tS">牌陣</label><select id="tS">'+ORDER.filter(function(k){return sp[k]}).map(function(k){return '<option value="'+k+'"'+(k===(params.s||"three")?" selected":"")+'>'+sp[k].n+'（'+sp[k].pos.length+' 張）</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="tT">想看哪方面</label><select id="tT">'+Object.keys(TOPIC).map(function(k){return '<option value="'+k+'">'+TOPIC[k]+'</option>'}).join("")+'</select></div>'+
    '<div class="field"><span class="lab">選項</span><label class="check"><input type="checkbox" id="tR" checked>使用逆位（關閉時全部正位）</label><label class="check"><input type="checkbox" id="tM">只用大阿爾克那</label></div>'+
    '<div class="field" style="justify-content:flex-end"><button class="btn-gold" type="submit">開始洗牌</button></div></form><p class="small muted" id="tDesc" style="margin:0"></p></section><section id="tStep" class="result"></section><section id="tOut" class="result"></section>');
  var S=$("tS");function desc(){$("tDesc").textContent=sp[S.value].desc+"（位置："+sp[S.value].pos.join("、")+"）"}S.onchange=desc;desc();
  var st=null, cfg=null;
  function steps(k){return '<div class="dv-steps">'+["洗牌","切牌","抽牌","翻牌"].map(function(n,i){return '<span class="'+(i<k?"done":i===k?"on":"")+'">'+(i+1)+" "+n+'</span>'}).join("")+'</div>'}
  function backStack(n){var h="";for(var i=0;i<n;i++)h+='<i class="dv-back" style="--i:'+i+'"></i>';return h}
  function stepShuffle(){
    var box=$("tStep"), n=0;$("tOut").innerHTML="";
    box.innerHTML='<div class="panel-box pad">'+steps(0)+'<div class="dv-deck" id="tDeck" role="button" tabindex="0" aria-label="牌堆，按住洗牌">'+backStack(6)+'</div>'+
      '<p class="small muted" style="text-align:center">按住牌堆或「按住洗牌」，放開就停；也可以點幾下。已洗 <b id="tShN">0</b> 次（'+st.length+' 張）。</p>'+
      '<p style="text-align:center"><button class="btn-line" type="button" id="tShuf">按住洗牌</button> <button class="btn-gold" type="button" id="tToCut" disabled>洗好了，去切牌</button> <button class="btn-text" type="button" id="tQuick">直接幫我抽</button></p></div>';
    var deckEl=$("tDeck"), btn=$("tShuf");
    function once(){st=D.shuffleDeck(st,{reversed:cfg.reversed});n++;$("tShN").textContent=n;$("tToCut").disabled=false}
    function start(e){if(tarotTimer)return;if(e)e.preventDefault();deckEl.classList.add("shuffling");once();tarotTimer=setInterval(once,140)}
    function stop(){if(!tarotTimer)return;clearInterval(tarotTimer);tarotTimer=null;deckEl.classList.remove("shuffling")}
    [btn,deckEl].forEach(function(x){x.addEventListener("pointerdown",start);["pointerup","pointerleave","pointercancel"].forEach(function(ev){x.addEventListener(ev,stop)});
      x.addEventListener("keydown",function(e){if(e.key===" "||e.key==="Enter"){e.preventDefault();once();deckEl.classList.add("shuffling");setTimeout(function(){deckEl.classList.remove("shuffling")},300)}})});
    $("tToCut").onclick=function(){stop();stepCut()};
    $("tQuick").onclick=function(){stop();for(var i=0;i<7;i++)st=D.shuffleDeck(st,{reversed:cfg.reversed});var sz=D.cutPiles(st.length);st=D.cutDeck(st,Math.floor(C.cryptoRand()*3),sz);
      var idx=C.shuffle(st.map(function(_,i){return i})).slice(0,sp[cfg.spread].pos.length);finish(idx)};
  }
  function stepCut(){
    var sz=D.cutPiles(st.length);
    $("tStep").innerHTML='<div class="panel-box pad">'+steps(1)+'<p class="small muted" style="text-align:center">牌已分成三疊，憑直覺選一疊，它會被放到最上面。</p><div class="dv-piles">'+
      sz.map(function(k,i){return '<button type="button" class="dv-pile" data-k="'+i+'"><span class="dv-pstack">'+backStack(Math.min(6,Math.ceil(k/5)))+'</span><span>第'+"一二三"[i]+'疊・'+k+' 張</span></button>'}).join("")+'</div></div>';
    $("tStep").querySelectorAll(".dv-pile").forEach(function(b){b.onclick=function(){st=D.cutDeck(st,+b.dataset.k,sz);stepPick()}});
  }
  function stepPick(){
    var need=sp[cfg.spread].pos.length, picks=[];
    $("tStep").innerHTML='<div class="panel-box pad">'+steps(2)+'<p class="small muted" style="text-align:center">從扇形牌堆挑出 <b>'+need+'</b> 張（依序對應牌陣位置）。已選 <b id="tPk">0</b>／'+need+'。下一張是「<span id="tPos">'+esc(sp[cfg.spread].pos[0])+'</span>」。</p><div class="dv-fan" id="tFan"></div></div>';
    var fan=$("tFan"), w=fan.clientWidth||600, r=260, half=Math.min(70,Math.asin(Math.min(1,(w/2-34)/r))*180/Math.PI), n=st.length;
    fan.style.height=Math.round(r*(1-Math.cos(half*Math.PI/180))+110)+"px";
    var h="";for(var i=0;i<n;i++){var a=n>1?-half+2*half*i/(n-1):0;h+='<button type="button" class="dv-fc" data-k="'+i+'" style="--r:'+a.toFixed(2)+'deg;z-index:'+i+'" aria-label="牌堆第 '+(i+1)+' 張"></button>'}
    fan.innerHTML=h;
    fan.onclick=function(e){var b=e.target.closest(".dv-fc");if(!b||b.disabled)return;b.disabled=true;b.classList.add("picked");picks.push(+b.dataset.k);
      $("tPk").textContent=picks.length;if(picks.length<need)$("tPos").textContent=sp[cfg.spread].pos[picks.length];else setTimeout(function(){finish(picks)},350)};
  }
  function finish(idx){
    var R=D.pickCards(st,idx,cfg.spread);
    $("tStep").innerHTML='<div class="panel-box pad">'+steps(3)+'<p class="small muted" style="text-align:center;margin:0">牌已就位。<button class="btn-text" type="button" id="tAgain">重新洗牌</button></p></div>';
    $("tAgain").onclick=function(){st=D.newDeck(deck,{majorOnly:cfg.majorOnly});stepShuffle()};
    tarotStage($("tOut"),R,{q:cfg.q,topic:cfg.topic,reversed:cfg.reversed,majorOnly:cfg.majorOnly,params:params});
  }
  $("tF").addEventListener("submit",function(e){e.preventDefault();
    cfg={spread:S.value,topic:$("tT").value,q:$("tQ").value.trim(),reversed:$("tR").checked,majorOnly:$("tM").checked};
    st=D.newDeck(deck,{majorOnly:cfg.majorOnly});stepShuffle();$("tStep").scrollIntoView({behavior:"smooth",block:"start"});
  });
}});

/* ---------- 雷諾曼 ---------- */
function lenormandHTML(cards){
  return '<div class="kv">'+cards.map(function(c,i){return '<div><span class="lab">'+(i+1)+'・'+esc(c.playing||"")+'</span><b>'+c.no+'. '+esc(c.name)+'</b></div>'}).join("")+'</div>'+
    cards.map(function(c){return '<div class="card-read"><h3>'+esc(c.name)+'（'+esc(c.en)+'）</h3><div class="tags" style="margin:4px 0">'+c.kw.map(function(k){return '<span class="tag">'+esc(k)+'</span>'}).join("")+'</div><p class="read" style="margin:0">'+esc(c.meaning)+'</p><p class="small muted" style="margin:4px 0 0">感情：'+esc(c.love)+'　事業：'+esc(c.career)+'</p><p class="small" style="margin:4px 0 0;color:var(--gold)">組合作用：'+esc(c.combo)+'</p></div>'}).join("")+
    '<div class="card-read"><h3>怎麼讀</h3><p class="read" style="margin:0">把「'+cards.map(function(c){return c.kw[0]}).join("」＋「")+'」連成一句話：第一張是主題，後面的牌描述它怎麼發展。</p></div><div class="dv-tail"></div>';
}
HUB.register("lenormand",{title:"雷諾曼占卜",cat:"divine",icon:"♣︎",desc:"36 張牌的組合解讀，適合問具體的生活事件",isNew:true,render:async function(el,params){
  el.innerHTML=HUB.pageHead("雷諾曼占卜","雷諾曼牌以牌與牌的組合說故事，三張牌像一個句子：主詞、動詞、受詞。","divine");
  var saved=loadReading(el,params,"lenormand");if(saved===false)return;
  var deck=await HUB.data("lenormand");if(!deck)return preparing(el,"雷諾曼牌義");
  if(saved){var cs=(saved.data.cards||[]).map(function(no){return deck.filter(function(c){return c.no===no})[0]}).filter(Boolean);
    el.insertAdjacentHTML("beforeend",'<section class="panel-box pad">'+(saved.question?'<p class="read">問題：'+esc(saved.question)+'</p>':"")+lenormandHTML(cs)+'</section>');mountEditor(el.querySelector(".dv-tail"),saved);return}
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="lnF" class="inline-form"><div class="field"><label for="lnQ">想問的事（選填）</label><input id="lnQ" maxlength="60"></div><div class="field"><label for="lnN">張數</label><select id="lnN"><option value="3">三張（一句話）</option><option value="5">五張（一段話）</option></select></div><button class="btn-gold" type="submit">抽牌</button></form><div id="lnOut" class="result"></div></section>');
  $("lnF").addEventListener("submit",function(e){e.preventDefault();
    var cards=D.lenormand(deck,+$("lnN").value), q=$("lnQ").value.trim();
    $("lnOut").innerHTML=lenormandHTML(cards);
    saveBox($("lnOut").querySelector(".dv-tail"),function(){return {type:"lenormand",title:"雷諾曼："+cards.map(function(c){return c.name}).join("＋"),question:q,data:{cards:cards.map(function(c){return c.no})},summary:cards.map(function(c){return c.name+"（"+c.kw[0]+"）"}).join("→")}},params);
  });
}});

/* ---------- 盧恩 ---------- */
function runesHTML(R){
  var pos=R.length===1?["指引"]:["情況","挑戰","結果"];
  return R.map(function(x,i){var r=x.rune;return '<div class="card-read" style="display:flex;gap:16px;align-items:flex-start"><div style="font-size:54px;line-height:1;color:var(--gold-bright);'+(x.rev?"transform:rotate(180deg)":"")+'">'+esc(r.glyph)+'</div><div><h3>'+esc(pos[i]||"")+'：'+esc(r.name)+'（'+esc(r.zh)+'）'+(x.rev?"逆位":"")+'</h3><div class="tags" style="margin:4px 0">'+(x.rev&&r.kw.rev?r.kw.rev:r.kw.up).map(function(k){return '<span class="tag">'+esc(k)+'</span>'}).join("")+'</div><p class="read" style="margin:0">'+esc(x.rev&&r.rev?r.rev:r.up)+'</p><p class="small" style="margin:4px 0 0;color:var(--gold)">建議：'+esc(r.advice)+'</p></div></div>'}).join("")+'<div class="dv-tail"></div>';
}
HUB.register("runes",{title:"盧恩符文",cat:"divine",icon:"ᚱ",desc:"古弗薩克 24 符文，單符指引或三符占卜",isNew:true,render:async function(el,params){
  el.innerHTML=HUB.pageHead("盧恩符文","北歐的古老符文。單符看今天的指引，三符看情況、挑戰與結果。","divine");
  var saved=loadReading(el,params,"runes");if(saved===false)return;
  var list=await HUB.data("runes");if(!list)return preparing(el,"盧恩符文");
  if(saved){var R0=(saved.data.picks||[]).map(function(p){var r=list.filter(function(x){return x.no===p[0]})[0];return r?{rune:r,rev:!!p[1]}:null}).filter(Boolean);
    el.insertAdjacentHTML("beforeend",'<section class="panel-box pad">'+(saved.question?'<p class="read">問題：'+esc(saved.question)+'</p>':"")+runesHTML(R0)+'</section>');mountEditor(el.querySelector(".dv-tail"),saved);return}
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="ruF" class="inline-form"><div class="field"><label for="ruQ">想問的事（選填）</label><input id="ruQ" maxlength="60"></div><div class="field"><label for="ruN">方式</label><select id="ruN"><option value="1">單符指引</option><option value="3">三符（情況・挑戰・結果）</option></select></div><button class="btn-gold" type="submit">抽符文</button></form><div id="ruOut" class="result"></div></section>');
  $("ruF").addEventListener("submit",function(e){e.preventDefault();
    var n=+$("ruN").value, R=D.runes(list,n), q=$("ruQ").value.trim();
    $("ruOut").innerHTML=runesHTML(R);
    saveBox($("ruOut").querySelector(".dv-tail"),function(){return {type:"runes",title:"盧恩："+R.map(function(x){return x.rune.zh+(x.rev?"逆":"")}).join("、"),question:q,data:{picks:R.map(function(x){return [x.rune.no,x.rev?1:0]})},summary:R.map(function(x){return x.rune.name+(x.rev?"（逆位）":"")}).join("、")}},params);
  });
}});

/* ---------- 求籤與擲筊 ---------- */
function lotHTML(L,it){
  return '<div class="lot"><div class="no">'+esc(L.set)+' 第 '+it.no+' 籤'+(it.title?"・"+esc(it.title):"")+'</div>'+(it.grade?'<div>'+HUB.lvl(it.grade)+'</div>':"")+'<div class="poem">'+it.poem.map(esc).join("<br>")+'</div></div>'+
    (it.story?'<p class="small muted">典故：'+esc(it.story)+'</p>':"")+(it.diff?'<p class="small muted">版本差異：'+esc(it.diff)+'</p>':"")+'<p class="read">'+esc(it.note||"")+'</p>';
}
function lotSource(L){return '<p class="small muted">籤詩來源：'+(L.source||[]).map(function(u){return '<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(u.replace(/^https?:\/\//,"").split("/")[0])+'</a>'}).join("、")+'。白話解說為本站原創。</p>'}
HUB.register("lots",{title:"求籤擲筊",cat:"divine",icon:"籤",desc:"線上擲筊問事、搖籤筒求籤，三聖筊確認",render:async function(el,params){
  el.innerHTML=HUB.pageHead("求籤擲筊","心中默念姓名、生日、住址與想問的事。先擲筊請示，得到聖筊再搖籤；抽到籤後連擲三個聖筊確認，才是你的籤。","divine");
  var saved=loadReading(el,params,"lots");if(saved===false)return;
  if(saved){var L0=await HUB.data("lots"), it0=L0&&L0.items&&L0.items[(saved.data.no||1)-1];
    if(!it0)return preparing(el,"籤詩");
    el.insertAdjacentHTML("beforeend",'<section class="panel-box pad">'+(saved.question?'<p class="read">所問：'+esc(saved.question)+'</p>':"")+lotHTML(L0,it0)+lotSource(L0)+'<div class="dv-tail"></div></section>');mountEditor(el.querySelector(".dv-tail"),saved);return}
  el.insertAdjacentHTML("beforeend",'<div class="grid2"><section class="panel-box pad"><h2 style="font-size:18px">擲筊</h2><div class="jiao" id="jB"><i class="flat"></i><i></i></div><p style="text-align:center;margin:0"><b id="jR" style="font-family:var(--f-display);font-size:22px">　</b></p><p class="small muted" id="jT" style="text-align:center;min-height:2.4em"></p><p style="text-align:center"><button class="btn-gold" id="jGo">擲筊</button></p><p class="small muted">一平一凸為聖筊（同意）、兩平為笑筊（笑而不答）、兩凸為陰筊（不同意）。</p></section>'+
    '<section class="panel-box pad" id="lotBox"><h2 style="font-size:18px">求籤</h2><p class="loading">準備籤筒…</p></section></div>');
  var jB=$("jB"), busy=false;
  /* busy：擲筊動畫 0.6 秒與「不是這支籤」等待期間不再接受擲筊，避免連點重複計聖筊；離開頁面後不再更新畫面 */
  function toss(cb){if(busy)return;busy=true;var r=D.jiaobei();jB.classList.remove("toss");void jB.offsetWidth;jB.classList.add("toss");
    setTimeout(function(){busy=false;if(!jB.isConnected)return;var is=jB.querySelectorAll("i");is[0].className=r.a?"flat":"";is[1].className=r.b?"flat":"";$("jR").textContent=r.result;$("jT").textContent=r.text;cb&&cb(r)},600)}
  $("jGo").onclick=function(){toss()};
  var L=await HUB.data("lots"), box=$("lotBox");
  if(!L||!L.items||!L.items.length){box.innerHTML='<h2 style="font-size:18px">求籤</h2><p class="notice soft">籤詩資料準備中（需比對兩個以上公有領域來源）。目前可以先用左邊的擲筊問事。</p>';return}
  var state={step:0,no:null,holy:0};
  function draw(){
    if(state.step===0){box.innerHTML=head()+'<div class="field"><label for="lotQ">想問的事（選填，存卦例時會一起記下）</label><input id="lotQ" maxlength="60" value="'+esc(state.q||"")+'"></div><p class="read">先擲筊請示神明，是否同意為你指點迷津。</p><button class="btn-gold" id="lotAct">擲筊請示</button>';
      $("lotAct").onclick=function(){state.q=$("lotQ").value.trim();toss(function(r){if(r.result==="聖筊"){state.step=1;draw()}else box.querySelector(".read").textContent="得到"+r.result+"，請再誠心默念一次後重擲。"})}}
    else if(state.step===1){box.innerHTML=head()+'<p class="read">得到聖筊，可以搖籤了。</p><button class="btn-gold" id="lotAct">搖籤筒</button>';
      $("lotAct").onclick=function(){state.no=D.drawLot(L.items.length);state.holy=0;state.step=2;draw()}}
    else if(state.step===2){box.innerHTML=head()+'<p class="lot"><span class="no">第 '+state.no+' 籤</span></p><p class="read">請連擲三次聖筊確認（目前 '+state.holy+'／3）。</p><button class="btn-gold" id="lotAct">擲筊確認</button>';
      $("lotAct").onclick=function(){toss(function(r){if(r.result==="聖筊"){state.holy++;if(state.holy>=3){state.step=3}draw()}else{box.querySelector(".read").textContent="得到"+r.result+"，表示不是這支籤，請重新搖籤。";state.step=1;busy=true;var b=$("lotAct");if(b)b.disabled=true;setTimeout(function(){busy=false;if(box.isConnected)draw()},1400)}})}}
    else{var it=L.items[state.no-1];
      box.innerHTML=head()+lotHTML(L,it)+'<button class="btn-line" id="lotAct">重新求籤</button>'+lotSource(L)+'<div class="dv-tail"></div>';
      $("lotAct").onclick=function(){state={step:0,no:null,holy:0,q:state.q};draw()};
      saveBox(box.querySelector(".dv-tail"),function(){return {type:"lots",title:L.set+" 第 "+it.no+" 籤"+(it.title?"・"+it.title:""),question:state.q||"",data:{no:it.no,set:L.set},summary:it.poem.join("，")}},params)}
  }
  function head(){return '<h2 style="font-size:18px">求籤・'+esc(L.set)+'</h2>'}
  draw();
}});

/* ---------- 易卦共用：起卦時間、晚子時設定、周易原文 ---------- */
var RKEY="wanxiang.rules.liuyao";
function rules(){var r={lateZi:"next"};try{var s=JSON.parse(localStorage.getItem(RKEY));if(s&&typeof s==="object")for(var k in s)r[k]=s[k]}catch(e){}return r}
function saveRules(r){try{localStorage.setItem(RKEY,JSON.stringify(r))}catch(e){}}
if(hasCases()&&CASES.registerExport)CASES.registerExport(RKEY);
/* 晚子時（23 點後）：next＝算隔天的子時（日柱、農曆日都換日），same＝仍算當天 */
function ctxAt(dt,lateZi){
  var d=dt;if(lateZi!=="same"&&dt.getHours()===23)d=new Date(dt.getTime()+3600e3);
  var l=Solar.fromYmdHms(d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes(),0).getLunar();
  return {dayGan:l.getDayGanIndex(),dayZhi:l.getDayZhiIndex(),monthZhi:l.getMonthZhiIndexExact(),yearZhi:l.getYearZhiIndex(),lm:Math.abs(l.getMonth()),ld:l.getDay(),hourZhi:l.getTimeZhiIndex(),
    gz:[tw(l.getYearInGanZhiByLiChun()),tw(l.getMonthInGanZhiExact()),tw(C.GAN[l.getDayGanIndex()]+C.ZHI[l.getDayZhiIndex()]),tw(l.getTimeInGanZhi())],
    lunar:tw(l.getYearInGanZhi())+"年"+tw(l.getMonthInChinese())+"月"+tw(l.getDayInChinese()),shifted:d!==dt};
}
function timeFields(p){
  var r=rules();
  return '<div class="field"><label for="'+p+'Time">起卦時間</label><input type="datetime-local" id="'+p+'Time"></div>'+
    '<div class="field"><label for="'+p+'Late">晚子時（23 點後）</label><select id="'+p+'Late"><option value="next"'+(r.lateZi!=="same"?" selected":"")+'>換日：算隔天的子時</option><option value="same"'+(r.lateZi==="same"?" selected":"")+'>不換日：仍算當天</option></select></div>';
}
function bindTime(p){
  var t=$(p+"Time"), touched=false;t.value=localStr(new Date());t.addEventListener("change",function(){touched=true});
  $(p+"Late").onchange=function(){var r=rules();r.lateZi=this.value;saveRules(r)};
  /* 沒改過時間就用按下起卦當下的時間 */
  return function(){if(!touched)t.value=localStr(new Date());return {at:t.value,lateZi:$(p+"Late").value}};
}
var HAN=(function(){try{return new RegExp("\\p{Script=Han}","u")}catch(e){return /[㐀-鿿豈-﫿]/}})();
function hanCount(s){return Array.from(s||"").filter(function(ch){return HAN.test(ch)}).length}
var DIR_ORDER=[6,7,4,5,3,8,2,1];
/* 時間、報數、字數、類象方位四種起卦（六爻與梅花共用） */
function castPanelsHTML(p){
  return '<div data-p="time" hidden><p class="small muted">通行公式：年支數（子＝1）＋農曆月＋農曆日，除以 8 取上卦；再加時支數（子＝1），除以 8 取下卦；這個總數除以 6 取動爻（整除算 8、6）。以上方「起卦時間」計算。</p><button class="btn-gold" type="button" data-go="time">以起卦時間起卦</button></div>'+
    '<div data-p="num" hidden><div class="inline-form"><div class="field"><label for="'+p+'Num">心中浮現的數字（一到三個，用空白或逗號隔開）</label><input id="'+p+'Num" inputmode="numeric" placeholder="例如 7 15"></div><button class="btn-gold" type="button" data-go="num">起卦</button></div>'+
    '<label class="check"><input type="checkbox" id="'+p+'NumH" checked>兩個數時，動爻再加時辰數</label><p class="small muted">一個數：上卦取該數，下卦與動爻取「該數＋時辰數」。兩個數：第一數上卦、第二數下卦，相加（可再加時辰數）取動爻。三個數：前兩數取上下卦，三數總和取動爻。</p></div>'+
    '<div data-p="char" hidden><div class="inline-form"><div class="field"><label for="'+p+'Chr">寫下一句話或幾個字（只算漢字）</label><input id="'+p+'Chr" maxlength="60" placeholder="例如：今天適合談合作嗎"></div><button class="btn-gold" type="button" data-go="char">起卦</button></div>'+
    '<p class="small muted">目前 <b id="'+p+'ChrN">0</b> 個字。<label class="check" style="display:inline-flex"><input type="checkbox" id="'+p+'ChrH">動爻再加時辰數</label></p><p class="small muted">採「字數起卦」：字數平分為上下卦，單數時上卦少一字（天輕地重），總字數除以 6 取動爻。想用每個字的筆畫起卦，請改用「筆畫」分頁。</p></div>'+
    '<div data-p="stroke" hidden><div class="inline-form"><div class="field"><label for="'+p+'Stk">寫下一個字、名字或一句話（只算漢字）</label><input id="'+p+'Stk" maxlength="30" placeholder="例如：西林"></div><button class="btn-gold" type="button" data-go="stroke">起卦</button></div>'+
    '<div class="form-grid dv-stk-opts"><div class="field"><label for="'+p+'StkM">筆畫算法</label><select id="'+p+'StkM"><option value="modern">現代筆畫（預設）</option><option value="kangxi">康熙筆畫（部首還原）</option></select></div>'+
    '<div class="field" id="'+p+'StkLW" hidden><label for="'+p+'StkL">只有一個字時：左半部筆畫（選填）</label><input id="'+p+'StkL" inputmode="numeric" maxlength="2" placeholder="例如「明」左半「日」填 4"></div></div>'+
    '<p class="small" style="margin:6px 0"><label class="check" style="display:inline-flex"><input type="checkbox" id="'+p+'StkH">動爻再加時辰數</label> <label class="check" style="display:inline-flex" id="'+p+'StkNW" hidden><input type="checkbox" id="'+p+'StkN" checked>康熙筆畫時，一到十依字義計（一＝1…十＝10）</label></p>'+
    '<div class="dv-stk" id="'+p+'StkList" aria-live="polite"></div>'+
    '<details class="small muted dv-stk-rule"><summary>筆畫起卦的規則與資料來源</summary>'+
    '<p>依《梅花易數》卷一「字占」：兩個字，上字筆畫為上卦、下字筆畫為下卦；三個字，一字為上卦、二字為下卦；更多字時字數平分，單數時上卦少一字（天輕地重），各取筆畫總和。動爻取上下卦筆畫總數除以 6 的餘數；書中「西林寺牌額」一例（西 7 畫、林 8 畫，總 15 畫動三爻）沒有加時辰，所以預設不加，也可勾選加上時辰數（有些流派這樣做）。</p>'+
    '<p>只有一個字時，古法以楷書左半為上卦、右半為下卦、全字筆畫取動爻：在上面填入左半部筆畫即可；不填則比照「報一個數」：筆畫為上卦，筆畫加時辰數為下卦與動爻。原書四到十字改用平上去入四聲、十一字以上用字數計；本站沒有可靠的古四聲資料，四字以上仍以筆畫計（今人常見做法），想照古法可改用「字數」分頁。</p>'+
    '<p>現代筆畫取自 Unicode 漢字資料庫 Unihan 的總筆畫（kTotalStrokes）。康熙筆畫依《康熙字典》部首與部外筆畫（Unihan kRSKangXi）計算，部首還原成原字，例如氵算「水」4 畫、扌算「手」4 畫、艹算「艸」6 畫、左阝算「阜」8 畫、右阝算「邑」7 畫；簡化字改用對應繁體字的康熙筆畫。各家命名書對個別字的算法不完全相同，資料庫也可能與你習慣的寫法有出入，每個字的筆畫都可以在上方直接修改。</p></details></div>'+
    '<div data-p="image" hidden><div class="form-grid"><div class="field"><label for="'+p+'ImU">看到的人事物（類象，取上卦）</label><select id="'+p+'ImU">'+[1,2,3,4,5,6,7,8].map(function(k){return '<option value="'+k+'">'+I.TRI[k].n+'：'+I.TRI_IMAGE[k]+'</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="'+p+'ImD">從哪個方位來（取下卦）</label><select id="'+p+'ImD">'+DIR_ORDER.map(function(k){return '<option value="'+k+'">'+I.TRI_DIR[k]+'（'+I.TRI[k].n+'）</option>'}).join("")+'</select></div></div>'+
    '<button class="btn-gold" type="button" data-go="image">起卦</button><p class="small muted">外應起卦：先看到的人事物取上卦，它所在或來的方位依後天八卦取下卦，兩卦數加時辰數取動爻。</p></div>';
}
function castPanelsBind(p){var c=$(p+"Chr");if(c)c.addEventListener("input",function(){$(p+"ChrN").textContent=hanCount(c.value)});strokeBind(p)}
/* ---------- 筆畫起卦：筆畫資料延遲載入，每個字的筆畫可手動修改 ---------- */
var STROKES_SRC="assets/vendor/strokes.js", STK_MODE_NAME={modern:"現代筆畫",kangxi:"康熙筆畫"};
function hanChars(s){return Array.from(s||"").filter(function(ch){return HAN.test(ch)})}
function loadStrokes(){return I.hasStrokes()?Promise.resolve(true):HUB.load(STROKES_SRC).then(function(){return I.hasStrokes()})}
function strokeBind(p){
  var inp=$(p+"Stk");if(!inp)return;
  var list=$(p+"StkList"), modeSel=$(p+"StkM"), r=rules(), edits={}, state={ready:false,failed:false};
  if(r.strokeMode==="kangxi")modeSel.value="kangxi";
  function key(ch){return modeSel.value+":"+($(p+"StkN").checked?"n":"")+ch}
  function draw(){
    var chars=hanChars(inp.value).slice(0,30), kx=modeSel.value==="kangxi";
    $(p+"StkLW").hidden=chars.length!==1;$(p+"StkNW").hidden=!kx;
    if(!chars.length){list.innerHTML=state.failed?'<p class="small" style="color:var(--cinnabar)">筆畫資料載入失敗，請確認網路連線；輸入文字後也可以自己填筆畫。</p>':"";return}
    if(!state.ready&&!state.failed){list.innerHTML='<p class="small muted">筆畫資料載入中…</p>';return}
    list.innerHTML=chars.map(function(ch,i){
      var s=state.ready?I.strokesOf(ch,{mode:modeSel.value,numerals:$(p+"StkN").checked}):{n:null,src:null}, k=key(ch), v=edits[k]!=null?edits[k]:s.n;
      var tip=s.n==null?"查不到這個字的筆畫，請自行填入":s.src==="fallback"?"這個字沒有康熙字典資料，暫用現代筆畫":s.src==="numeral"?"數字依字義計":"";
      return '<label class="dv-stk-c'+(v==null?" miss":edits[k]!=null&&edits[k]!==s.n?" edit":"")+'"'+(tip?' title="'+esc(tip)+'"':"")+'><b>'+esc(ch)+'</b><input type="number" min="1" max="99" inputmode="numeric" data-i="'+i+'" data-ch="'+esc(ch)+'" data-auto="'+(s.n==null?"":s.n)+'" value="'+(v==null?"":v)+'" aria-label="「'+esc(ch)+'」的筆畫"><small>'+(s.n==null?"請填":edits[k]!=null&&edits[k]!==s.n?"已改":s.src==="fallback"?"現代":s.src==="numeral"?"字義":"畫")+'</small></label>';
    }).join("")+(kx?'<p class="small muted" style="flex-basis:100%;margin:2px 0 0">標「現代」的字沒有康熙字典資料，暫用現代筆畫；標「字義」的是數字依字義計。</p>':"");
  }
  list.addEventListener("input",function(e){
    var t=e.target;if(!t.dataset||t.dataset.ch==null)return;var v=t.value===""?null:+t.value, k=key(t.dataset.ch);
    if(v==null||String(v)===t.dataset.auto)delete edits[k];else edits[k]=v;
    list.querySelectorAll('input[data-ch="'+t.dataset.ch+'"]').forEach(function(x){if(x!==t)x.value=t.value});
    var lab=t.closest(".dv-stk-c");if(lab){lab.classList.toggle("edit",v!=null&&String(v)!==t.dataset.auto);lab.classList.toggle("miss",v==null)}
  });
  function ensure(){
    if(state.ready||state.loading)return;state.loading=true;
    loadStrokes().then(function(ok){state.ready=!!ok;state.failed=!ok;state.loading=false;draw()},function(){state.failed=true;state.loading=false;draw()});
  }
  inp.addEventListener("input",function(){ensure();draw()});inp.addEventListener("focus",ensure);
  modeSel.addEventListener("change",function(){var rr=rules();rr.strokeMode=modeSel.value;saveRules(rr);draw()});
  $(p+"StkN").addEventListener("change",draw);
  var box=inp.closest(".panel-box")||document, tab=box.querySelector('[data-m="stroke"]');if(tab)tab.addEventListener("click",ensure);
}
function strokeCompute(p,cx,hn){
  var s=$(p+"Stk").value, chars=hanChars(s);
  if(!chars.length)throw new Error("請至少輸入一個漢字");
  if(chars.length>30)throw new Error("筆畫起卦最多 30 個字");
  var ins=$(p+"StkList").querySelectorAll("input[data-i]");
  if(ins.length!==chars.length)throw new Error("筆畫資料還在載入，請稍候再按一次起卦");
  var counts=[], edited=false;
  ins.forEach(function(x){counts.push(x.value===""?NaN:+x.value);if(x.value!==x.dataset.auto)edited=true});
  var miss=chars.filter(function(ch,i){return !(counts[i]>=1)});
  if(miss.length)throw new Error("「"+miss.join("、")+"」沒有筆畫，請在字的下方填入筆畫數");
  var mode=$(p+"StkM").value, addH=$(p+"StkH").checked, left=chars.length===1?$(p+"StkL").value.trim():"";
  var R=I.meihuaByStrokes(counts,cx.hourZhi,{monthZhi:cx.monthZhi,addHour:addH,left:left}), S=R.strokes;
  var each=chars.map(function(ch,i){return ch+" "+counts[i]}).join("、"), mvTxt;
  var head="筆畫起卦「"+chars.join("")+"」（"+STK_MODE_NAME[mode]+(edited?"，有手動修正":"")+"）："+each+"；";
  if(S.rule==="halves"){
    mvTxt="總 "+S.total+" 畫"+(addH?"加"+hn+"＝"+S.mv:"");
    return {R:R,note:head+"上卦「"+chars.slice(0,S.split).join("")+"」"+S.up+" 畫取"+I.TRI[m8(S.up)].n+"，下卦「"+chars.slice(S.split).join("")+"」"+S.lo+" 畫取"+I.TRI[m8(S.lo)].n+"；"+mvTxt+"，除以 6 動爻第 "+R.moving+" 爻"};
  }
  if(S.rule==="leftRight")return {R:R,note:head+"左半 "+S.up+" 畫取上卦"+I.TRI[m8(S.up)].n+"、右半 "+S.lo+" 畫取下卦"+I.TRI[m8(S.lo)].n+"；全字 "+S.total+" 畫"+(addH?"加"+hn+"＝"+S.mv:"")+"，動爻第 "+R.moving+" 爻"};
  return {R:R,note:head+S.total+" 畫取上卦"+I.TRI[m8(S.up)].n+"；加"+hn+"＝"+S.lo+"，取下卦"+I.TRI[m8(S.lo)].n+"，除以 6 動爻第 "+R.moving+" 爻"};
}
function castCompute(p,m,cx){
  var hz=cx.hourZhi, hn=C.ZHI[hz]+"時（"+(hz+1)+"）", opt={monthZhi:cx.monthZhi}, R, note;
  if(m==="time"){
    var a=cx.yearZhi+1+cx.lm+cx.ld, b=a+hz+1;R=I.meihuaByTime(cx.yearZhi,cx.lm,cx.ld,hz,opt);
    note="時間起卦：年支"+C.ZHI[cx.yearZhi]+"（"+(cx.yearZhi+1)+"）＋農曆 "+cx.lm+" 月＋"+cx.ld+" 日＝"+a+"，取上卦"+I.TRI[m8(a)].n+"；再加"+hn+"＝"+b+"，取下卦"+I.TRI[m8(b)].n+"；"+b+" 除以 6，動爻第 "+R.moving+" 爻";
  }else if(m==="num"){
    var nums=($(p+"Num").value.replace(/[０-９]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-65248)}).match(/\d+/g)||[]).map(Number).filter(function(n){return n>0}).slice(0,3);
    if(!nums.length)throw new Error("請輸入一到三個正整數");
    var addH=$(p+"NumH").checked;R=I.meihuaByNumbers(nums,hz,{monthZhi:cx.monthZhi,addHour:addH});
    note="報數 "+nums.join("、")+(nums.length===1||(nums.length===2&&addH)?"，加"+hn:"")+"：上卦"+R.hex.upper+"、下卦"+R.hex.lower+"，動爻第 "+R.moving+" 爻";
  }else if(m==="char"){
    var s=$(p+"Chr").value, n=hanCount(s);if(n<2)throw new Error("字數起卦至少要兩個漢字");
    var addC=$(p+"ChrH").checked;R=I.meihuaByChars(n,hz,{monthZhi:cx.monthZhi,addHour:addC});
    note="字數起卦「"+s.trim()+"」共 "+n+" 字：上卦 "+Math.floor(n/2)+" 字取"+R.hex.upper+"、下卦 "+(n-Math.floor(n/2))+" 字取"+R.hex.lower+"，"+(addC?"加"+hn+"，":"")+"動爻第 "+R.moving+" 爻";
  }else if(m==="stroke"){
    var sr=strokeCompute(p,cx,hn);R=sr.R;note=sr.note;
  }else if(m==="image"){
    var u=+$(p+"ImU").value, d=+$(p+"ImD").value;R=I.meihuaByImage(u,d,hz,opt);
    note="類象方位："+I.TRI[u].n+"（"+I.TRI_IMAGE[u].split("、").slice(0,3).join("、")+"）＋"+I.TRI_DIR[d]+"方（"+I.TRI[d].n+"），加"+hn+"，動爻第 "+R.moving+" 爻";
  }
  return {R:R,note:note};
}
function hexOptions(sel,withNone){var h=withNone?'<option value="0">（無變卦）</option>':"";for(var n=1;n<=64;n++){var x=I.hexByNo(n);h+='<option value="'+n+'"'+(n===sel?" selected":"")+'>'+n+'. '+esc(x.full)+'</option>'}return h}
var ZY=null;
function zhouyi(){return ZY?Promise.resolve(ZY):HUB.data("zhouyi").then(function(d){if(d&&d.length)ZY=d;return d})}
/* 本卦：卦辭、彖、大象；動爻：爻辭、小象；都附白話。乾坤六爻皆動時加用九／用六 */
var EXTRA_PLAIN={1:"六爻全變，陽剛到了極點而能不爭為首：群龍各自發揮、沒有誰要強壓誰，剛健之中帶著謙退，所以吉。",
  2:"六爻全變，柔順到了極點要轉為剛健：長久守住正道，柔順才有歸宿，最後能有好的結果。"};
function classicHTML(d,hex,movIdx,changed){
  var e=I.zhouyiFind(d,hex);
  if(!e)return '<h3>周易原文</h3><p class="notice soft">卦辭、爻辭原文準備中，完成後這裡會顯示《周易》原文與白話。</p>';
  var row=function(k,v){return v?'<p class="dv-classic"><span class="tag">'+k+'</span>'+esc(v)+'</p>':""};
  var plain=function(v){return v?'<p class="small dv-plain">白話：'+esc(v)+'</p>':""};
  var F=I.zhouyiFields(e,movIdx);
  var h='<h3>周易原文・'+esc(e.full||hex.full)+'</h3>'+row("卦辭",e.judgment)+row("彖傳",e.tuan)+row("大象",e.xiang)+plain(e.plain);
  if(!movIdx.length)h+='<p class="small muted">沒有動爻：以本卦卦辭為主。</p>';
  movIdx.forEach(function(i){
    var y=(e.yao||[])[i]||"";
    h+='<div class="dv-yao"><b>'+esc(I.yaoTitle(y,i))+'（動）</b>'+row("爻辭",y)+row("小象",(e.yaoXiang||[])[i])+plain((e.yaoPlain||[])[i])+'</div>';
  });
  if(F.useExtra){var ex=e.extra, exText=typeof ex==="string"?ex:(ex.text||ex.yao||""), exName=I.yaoTitle(exText)||"用辭";
    h+='<div class="dv-yao dv-extra"><b>六爻皆動・'+esc(exName)+'</b>'+row("用辭",exText)+row("小象",typeof ex==="string"?e.extraXiang:(ex.xiang||e.extraXiang))+plain(typeof ex==="string"?(e.extraPlain||EXTRA_PLAIN[e.no]):(ex.plain||EXTRA_PLAIN[e.no]))+
      '<p class="small muted" style="margin:4px 0 0">乾、坤兩卦六爻全動時，另看「'+esc(exName)+'」這一條。</p></div>'}
  else if(movIdx.length===6)h+='<p class="small muted">六爻皆動：傳統以變卦的卦辭為主。</p>';
  var b=changed&&I.zhouyiFind(d,changed);
  if(b)h+='<div class="dv-yao"><b>變卦・'+esc(b.full||changed.full)+'</b>'+row("卦辭",b.judgment)+plain(b.plain)+'</div>';
  /* 版本差異：只列畫面上有顯示的欄位 */
  var dl=I.zhouyiDiffs(e,F.fields);if(b)dl=dl.concat(I.zhouyiDiffs(b,{judgment:1},"變卦"));
  if(dl.length)h+='<p class="small muted dv-diff">版本差異：'+dl.map(esc).join("；")+'。主文依底本，不混合改字。</p>';
  return h+'<p class="small muted">原文為公有領域古籍，底本'+(e.sourceFixed||e.source?'<a href="'+esc(e.sourceFixed||e.source)+'" target="_blank" rel="noopener">維基文庫《周易》</a>':"維基文庫《周易》")+'，校對本'+(e.comparisonSource?'<a href="'+esc(e.comparisonSource)+'" target="_blank" rel="noopener">清華大學公開全文</a>':"清華大學公開全文")+'；白話為本站原創說明。</p>';
}
function loadClassic(host,hex,movIdx,changed){
  if(!host)return;host.innerHTML='<h3>周易原文</h3><p class="small muted">載入中…</p>';
  zhouyi().then(function(d){host.innerHTML=classicHTML(d,hex,movIdx,changed)},function(){host.innerHTML=classicHTML(null,hex,movIdx,changed)});
}

/* ---------- 六爻 ---------- */
var YAO_NAME={6:"老陰 ⚋→⚊",7:"少陽 ⚊",8:"少陰 ⚋",9:"老陽 ⚊→⚋"};
var METHOD_NAME={coin:"搖錢",dayan:"大衍筮法",time:"時間起卦",num:"報數",char:"漢字字數",stroke:"漢字筆畫",image:"類象方位",manual:"手動"};
function lyStatus(l){
  var s=[];if(l.kong)s.push("旬空");if(l.yuePo)s.push("月破");if(l.anDong)s.push("暗動");if(l.riPo)s.push("日破");if(l.riHe)s.push("日合");if(l.yueHe)s.push("月合");
  if(l.change){var c=l.change;if(c.jin)s.push("化"+c.jin);if(c.rel!=="比和")s.push(c.rel);if(c.kong)s.push("化空");if(c.yuePo)s.push("化破");if(c.cs==="墓"||c.cs==="絕"||c.cs==="長生")s.push("化"+c.cs)}
  return s.join("・");
}
function liuyaoHTML(R,cx,X){
  var mv=R.values.map(function(v,i){return v===6||v===9?i+1:0}).filter(Boolean);
  var rows=R.lines.map(function(l,i){var c=l.change;
    return '<tr'+(l.moving?' class="dv-mvrow"':"")+'><td>'+l.shen+'</td><td class="small">'+(l.fu?l.fu.qin+" "+l.fu.gan+l.fu.zhi+l.fu.wx:"")+'</td><td>'+l.qin+' '+l.gan+l.zhi+l.wx+'</td><td><span class="yao'+(l.yang?"":" yin")+'"></span> '+(l.moving?'<span class="mv">'+(l.yang?"○":"✕")+'</span>':"")+'</td><td>'+(l.shi?"世":l.ying?"應":"")+'</td><td>'+(c?c.qin+" "+c.gan+c.zhi+c.wx:"")+'</td><td>'+l.season+'</td><td>'+l.riSeason+'</td><td class="small">'+lyStatus(l)+'</td></tr>'}).reverse().join("");
  var j=R.judge;
  return '<section class="panel-box pad">'+(X.question?'<p class="eyebrow"><span>問題</span>Question</p><p class="read" style="margin:0 0 8px">'+esc(X.question)+'</p>':"")+
    '<div class="mini-kv"><div><span>起卦方式</span>'+esc(METHOD_NAME[X.method]||"")+'</div><div><span>起卦時間</span>'+esc(fmtTime(X.at))+(cx.shifted?"（晚子時換日）":"")+'</div><div><span>干支</span>'+esc(cx.gz.join(" "))+'</div><div><span>農曆</span>'+esc(cx.lunar)+'</div><div><span>月建・日辰</span>'+esc(R.month)+'月・'+esc(R.day)+'日</div><div><span>旬空</span>'+R.kong.join("")+'</div><div><span>卦宮</span>'+esc(R.palace)+'（'+R.palaceWx+'）・'+R.gen+'</div></div>'+
    (X.note?'<p class="small muted">'+esc(X.note)+'</p>':"")+
    '<div class="hx-wrap" style="margin-top:10px">'+hexHTML(R.hex,"本卦",mv)+(R.changed?hexHTML(R.changed,"變卦"):"")+'<div style="flex:1;min-width:220px"><p class="read">'+esc(R.hex.text)+'</p>'+(R.changed?'<p class="small muted">變卦「'+esc(R.changed.full)+'」：'+esc(R.changed.text)+'</p>':"")+
    (R.fushen.length?'<p class="small muted">伏神：本卦缺'+R.fushen.map(function(f){return f.qin}).join("、")+'，取本宮首卦「'+esc(R.pure.full)+'」同位之爻伏於下。</p>':"")+'</div></div>'+
    '<div class="tscroll"><table class="ly-table"><thead><tr><th>六獸</th><th>伏神</th><th>本卦</th><th>爻</th><th>世應</th><th>變卦</th><th>月令</th><th>日辰</th><th>狀態</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<div class="card-read"><h3>逐爻直指</h3><ol class="dv-zhi" reversed>'+R.lines.map(function(l,i){return '<li'+(l.moving?' class="mv"':"")+'>'+esc(I.lineReading(R,i))+'</li>'}).reverse().join("")+'</ol><p class="small muted">由上爻往下排，與上表對應。句子由程式依旺衰、空破、動變、伏神組合而成，是讀盤的提示，不是定論。</p></div>'+
    (j?'<div class="card-read"><h3>用神判斷：'+esc(j.subject)+'看「'+esc(j.god)+'」 '+HUB.lvl(j.level)+'</h3><ul class="notes">'+j.notes.map(function(n){return '<li>'+esc(n)+'</li>'}).join("")+'</ul><p class="small muted">程式依月令、日辰、旬空、月破、暗動日破、動變（回頭生剋、進退神）、原神忌神做基本判斷；未含反吟伏吟、三合局、應期推算，僅供參考。</p></div>':"")+
    '<div class="card-read" id="lyClassic"></div><div class="dv-tail"></div></section>';
}
function renderLiuyao(out,X,params,saved){
  var cx=ctxAt(parseLocal(X.at),X.lateZi), R=I.liuyao(X.values,cx,X.subject);
  out.innerHTML=liuyaoHTML(R,cx,X);
  var mvIdx=R.lines.map(function(l,i){return l.moving?i:-1}).filter(function(i){return i>=0});
  loadClassic($("lyClassic"),R.hex,mvIdx,R.changed);
  var tail=out.querySelector(".dv-tail");
  if(saved)mountEditor(tail,saved);
  else saveBox(tail,function(){return {type:"liuyao",title:"六爻・"+R.hex.full+(R.changed?"之"+R.changed.full:""),question:X.question,data:X,
    summary:R.hex.full+(R.changed?"→"+R.changed.full:"")+(R.judge?"；用神"+R.judge.god+"："+R.judge.level:"")}},params);
}
HUB.register("liuyao",{title:"六爻占卜",cat:"divine",icon:"爻",desc:"搖錢、大衍、時間、報數、筆畫等八種起卦，納甲裝卦、伏神、逐爻直指與周易原文",render:function(el,params){
  el.innerHTML=HUB.pageHead("六爻占卜","專心想著一件事再起卦。可以搖三枚錢、模擬蓍草，或用時間、數字、文字、看到的事物起卦。系統依京房納甲排出六親、六獸、世應、伏神，並看月令日辰的旺衰。","divine");
  var saved=loadReading(el,params,"liuyao");if(saved===false)return;
  if(saved){el.insertAdjacentHTML("beforeend",'<div id="lyOut"></div>');renderLiuyao($("lyOut"),saved.data,params,saved);return}
  var M=["coin","dayan","time","num","char","stroke","image","manual"];
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad" id="lyBox"><form id="lyF" class="form-grid" onsubmit="return false"><div class="field" style="grid-column:1/-1"><label for="lyQ">想問的事</label><input id="lyQ" maxlength="60" placeholder="例如：這次面試能不能錄取？"></div>'+
    '<div class="field"><label for="lyS">問題類型（決定用神）</label><select id="lyS">'+Object.keys(I.SUBJECT).map(function(k){return '<option value="'+k+'">'+I.SUBJECT[k].n+'</option>'}).join("")+'</select></div>'+timeFields("ly")+'</form>'+
    '<div class="tabs" role="tablist" style="margin-top:12px">'+M.map(function(k,i){return '<button type="button" role="tab" data-m="'+k+'" aria-selected="'+(i===0)+'">'+METHOD_NAME[k]+'</button>'}).join("")+'</div>'+
    '<div data-p="coin"><p class="small muted">三枚硬幣一起擲：字面算 2、背面算 3，加總 6 老陰、7 少陽、8 少陰、9 老陽，由初爻往上擲六次。</p><div class="coins" id="lyCoins"><span class="coin">字</span><span class="coin">字</span><span class="coin">字</span></div><p class="small muted" id="lyProg">第 1 次（初爻）</p>'+
      '<button class="btn-gold" type="button" id="lyToss">搖一爻</button> <button class="btn-line" type="button" id="lyAuto">一次搖完</button> <button class="btn-text" type="button" id="lyReset">重來</button><div class="hx-lines" id="lyLines" style="width:120px;margin-top:10px"></div></div>'+
    '<div data-p="dayan" hidden><p class="small muted">模擬古法揲蓍：五十根取四十九，隨手分成兩堆、右堆取一根夾在指間，兩堆各四根一數，餘數放到一旁；三次變化後剩下的根數除以 4 就是這一爻（9 老陽、8 少陰、7 少陽、6 老陰）。老陰最少見、少陰最常見，比例 1:5:7:3，與搖錢不同。</p>'+
      '<button class="btn-gold" type="button" id="dyOne">揲一爻</button> <button class="btn-line" type="button" id="dyAll">六爻一次完成</button> <button class="btn-text" type="button" id="dyReset">重來</button><div class="tscroll"><table class="dv-dayan"><thead><tr><th>爻</th><th>第一變</th><th>第二變</th><th>第三變</th><th>結果</th></tr></thead><tbody id="dyLog"></tbody></table></div></div>'+
    castPanelsHTML("ly")+
    '<div data-p="manual" hidden><p class="small muted">已經用自己的方式起好卦？點各爻切換：少陽 → 少陰 → 老陽（動）→ 老陰（動）。由下往上是初爻到上爻。</p><div class="dv-mlines" id="mnLines"></div><button class="btn-gold" type="button" id="mnGo">依上面六爻排卦</button>'+
      '<div class="form-grid" style="margin-top:14px"><div class="field"><label for="mnBen">或直接選本卦</label><select id="mnBen">'+hexOptions(1)+'</select></div><div class="field"><label for="mnBian">變卦</label><select id="mnBian">'+hexOptions(0,true)+'</select></div></div><button class="btn-line" type="button" id="mnPair">依本卦、變卦排卦</button></div>'+
    '<p class="small" id="lyErr" role="alert" style="color:var(--cinnabar)"></p></section><div id="lyOut" class="result"></div>');
  var box=$("lyBox"), getTime=bindTime("ly");bindTabs(box);castPanelsBind("ly");
  function finish(values,method,note){
    var t=getTime();$("lyErr").textContent="";
    var X={values:values,at:t.at,lateZi:t.lateZi,subject:$("lyS").value,method:method,note:note||"",question:$("lyQ").value.trim()};
    renderLiuyao($("lyOut"),X,params,null);$("lyOut").scrollIntoView({behavior:"smooth",block:"start"});
  }
  /* 搖錢 */
  var vals=[], auto=null;
  function linesPreview(id,list){$(id).innerHTML=list.map(function(v){return '<i class="ln'+(v%2?"":" yin")+(v===6||v===9?" mv":"")+'"></i>'}).reverse().join("")}
  function redraw(){if(!$("lyLines"))return;linesPreview("lyLines",vals);$("lyProg").textContent=vals.length<6?"第 "+(vals.length+1)+" 次（"+I.POS_NAME[vals.length]+"）":"六爻已成："+vals.map(function(v){return YAO_NAME[v].split(" ")[0]}).join("、");$("lyToss").disabled=$("lyAuto").disabled=vals.length>=6}
  function tossOne(){
    if(vals.length>=6)return;var t=I.tossCoins(), coins=document.querySelectorAll("#lyCoins .coin");
    coins.forEach(function(c,i){c.classList.remove("flip");void c.offsetWidth;c.classList.add("flip");var b=i<t.backs;c.classList.toggle("back",b);c.textContent=b?"背":"字"});
    vals.push(t.value);var n=vals.length;setTimeout(function(){if(!$("lyLines"))return;redraw();if(n===6&&vals.length===6)finish(vals.slice(),"coin")},450);
  }
  $("lyToss").onclick=tossOne;
  $("lyAuto").onclick=function(){if(auto)return;auto=setInterval(function(){if(vals.length>=6){clearInterval(auto);auto=null;return}tossOne()},520)};
  $("lyReset").onclick=function(){if(auto){clearInterval(auto);auto=null}vals=[];redraw();$("lyOut").innerHTML=""};
  redraw();
  /* 大衍 */
  var dy=[];
  function dyRow(r,i){return '<tr><td>'+I.POS_NAME[i]+'</td>'+r.steps.map(function(s){return '<td class="small">'+s.total+' 根分 '+s.left+'／'+s.right+'，掛一，餘 '+s.remL+'＋'+s.remR+'，去 '+s.removed+'，剩 '+s.rest+'</td>'}).join("")+'<td><b>'+r.value+'</b> '+YAO_NAME[r.value].split(" ")[0]+'</td></tr>'}
  function dyDraw(){$("dyLog").innerHTML=dy.map(dyRow).reverse().join("");$("dyOne").disabled=$("dyAll").disabled=dy.length>=6;if(dy.length===6)finish(dy.map(function(r){return r.value}),"dayan","大衍筮法：由初爻到上爻得 "+dy.map(function(r){return r.value}).join("、"))}
  $("dyOne").onclick=function(){if(dy.length<6){dy.push(I.dayanLine());dyDraw()}};
  $("dyAll").onclick=function(){while(dy.length<6)dy.push(I.dayanLine());dyDraw()};
  $("dyReset").onclick=function(){dy=[];dyDraw();$("lyOut").innerHTML=""};
  /* 時間、報數、字數、類象 */
  box.querySelectorAll("[data-go]").forEach(function(b){b.onclick=function(){
    try{var t=getTime(), cx=ctxAt(parseLocal(t.at),t.lateZi), r=castCompute("ly",b.dataset.go,cx);finish(I.valuesFromCast(r.R.hex.lines,r.R.moving),b.dataset.go,r.note)}
    catch(e){$("lyErr").textContent=e.message}
  }});
  /* 手動 */
  var mn=[7,7,7,7,7,7], CYC=[7,8,9,6];
  function mnDraw(){$("mnLines").innerHTML=mn.map(function(v,i){return '<button type="button" data-i="'+i+'" aria-label="'+I.POS_NAME[i]+'：'+YAO_NAME[v]+'"><span class="dv-pos">'+I.POS_NAME[i]+'</span><i class="ln'+(v%2?"":" yin")+(v===6||v===9?" mv":"")+'"></i><span class="small">'+YAO_NAME[v]+'</span></button>'}).reverse().join("");
    $("mnLines").querySelectorAll("button").forEach(function(b){b.onclick=function(){var i=+b.dataset.i;mn[i]=CYC[(CYC.indexOf(mn[i])+1)%4];mnDraw()}})}
  mnDraw();
  $("mnGo").onclick=function(){finish(mn.slice(),"manual","手動輸入六爻")};
  $("mnPair").onclick=function(){var b=I.hexByNo(+$("mnBen").value), bn=+$("mnBian").value, c=bn?I.hexByNo(bn):b;
    finish(I.valuesFromPair(b.lines,c.lines),"manual","手動選卦："+b.full+(bn&&bn!==b.no?"之"+c.full:""))};
}});

/* ---------- 梅花易數 ---------- */
var REL_PLAIN={"體用比和":"彼此同調，事情順利、容易談得攏。","用生體":"外在條件主動幫你，有好處進來。","體剋用":"你能主導局面，但要花力氣去推。","體生用":"你付出得多，回收較慢，容易有耗損。","用剋體":"外在壓力較大，宜放慢、換個方式。"};
var QI_PLAIN={"旺":"正當令，底氣足","相":"得時令生扶，有後勁","休":"力量稍退，需要休養","囚":"受制於時令，施展不開","死":"被時令所剋，力量最弱"};
function meihuaHTML(R,X,cx){
  var ti=R.ti, yo=R.yong, q=R.qi||{};
  return '<section class="panel-box pad">'+(X.question?'<p class="eyebrow"><span>問題</span>Question</p><p class="read" style="margin:0 0 8px">'+esc(X.question)+'</p>':"")+
    '<p class="small muted">'+esc(X.note||"")+'・起卦時間 '+esc(fmtTime(X.at))+'（'+esc(cx.gz.join(" "))+'）</p>'+
    '<div class="hx-wrap dv-hx5">'+hexHTML(R.hex,"本卦",[R.moving])+hexHTML(R.hu,"互卦")+hexHTML(R.changed,"變卦")+hexHTML(R.cuo,"錯卦")+hexHTML(R.zong,"綜卦")+'</div>'+
    '<div class="mini-kv"><div><span>體卦（自己）</span>'+ti.n+ti.img+'・'+ti.wx+'</div><div><span>用卦（事情）</span>'+yo.n+yo.img+'・'+yo.wx+'</div><div><span>體用</span>'+R.relName+' '+HUB.lvl(R.level)+'</div>'+
    (q.ti?'<div><span>卦氣（'+q.month+'月）</span>體'+q.ti+'・用'+q.yong+'</div>':"")+'<div><span>動爻</span>第 '+R.moving+' 爻（在'+(R.moving<=3?"下":"上")+'卦）</div></div>'+
    '<div class="card-read"><h3>體用生剋</h3><p class="read" style="margin:0">動爻在'+(R.moving<=3?"下":"上")+'卦，所以'+(R.moving<=3?"下":"上")+'卦「'+yo.n+'」是用卦（所問之事），另一卦「'+ti.n+'」是體卦（自己）。'+ti.n+'屬'+ti.wx+'、'+yo.n+'屬'+yo.wx+'，為「'+R.relName+'」：'+REL_PLAIN[R.relName]+'</p></div>'+
    (q.ti?'<div class="card-read"><h3>卦氣旺衰</h3><p class="read" style="margin:0">以月令'+q.month+'月看：體卦'+ti.n+ti.wx+'「'+q.ti+'」，'+QI_PLAIN[q.ti]+'；用卦'+yo.n+yo.wx+'「'+q.yong+'」，'+QI_PLAIN[q.yong]+'。'+((q.ti==="旺"||q.ti==="相")?"體卦有氣，即使遇到剋制也撐得住。":"體卦氣弱，遇到用卦剋或洩時影響會放大，宜保守。")+'</p></div>':"")+
    '<div class="card-read"><h3>過程與結果</h3><p class="read" style="margin:0">過程看互卦「'+esc(R.hu.full)+'」：'+R.huRel.map(function(h){return h.n+h.wx+"對體為「"+h.rel+"」"}).join("，")+'。結果看變卦「'+esc(R.changed.full)+'」：用卦變為'+R.bianYong.n+R.bianYong.wx+'，對體為「'+R.bianYong.rel+'」，'+REL_PLAIN[R.bianYong.rel]+'</p>'+
    '<p class="small muted" style="margin:6px 0 0">錯卦「'+esc(R.cuo.full)+'」是陰陽全反的另一面，提醒你換個立場想；綜卦「'+esc(R.zong.full)+'」是把卦倒過來看，代表對方或旁觀者的角度。</p></div>'+
    '<div class="card-read"><h3>卦意</h3><p class="read" style="margin:0">本卦「'+esc(R.hex.full)+'」：'+esc(R.hex.text)+'</p></div>'+
    '<div class="card-read" id="mhClassic"></div><div class="dv-tail"></div></section>';
}
function renderMeihua(out,X,params,saved){
  var cx=ctxAt(parseLocal(X.at),X.lateZi), R=I.meihua(X.up,X.lo,X.mv,{monthZhi:cx.monthZhi});
  out.innerHTML=meihuaHTML(R,X,cx);
  loadClassic($("mhClassic"),R.hex,[R.moving-1],R.changed);
  var tail=out.querySelector(".dv-tail");
  if(saved)mountEditor(tail,saved);
  else saveBox(tail,function(){return {type:"meihua",title:"梅花・"+R.hex.full+"之"+R.changed.full,question:X.question,data:X,summary:R.hex.full+"→"+R.changed.full+"；"+R.relName+"（"+R.level+"）"}},params);
}
HUB.register("meihua",{title:"梅花易數",cat:"divine",icon:"梅",desc:"時間、報數、字數、筆畫、方位物象起卦，本互變錯綜五卦與體用生剋、卦氣旺衰",render:function(el,params){
  el.innerHTML=HUB.pageHead("梅花易數","宋代邵雍的占法：以起卦的時間、心中浮現的數字、一句話的字數或筆畫、眼前看到的事物取上下卦與動爻，再看「體卦」（自己）與「用卦」（事情）的五行生剋與當令旺衰。","divine");
  var saved=loadReading(el,params,"meihua");if(saved===false)return;
  if(saved){el.insertAdjacentHTML("beforeend",'<div id="mhOut"></div>');renderMeihua($("mhOut"),saved.data,params,saved);return}
  var M=[["time","時間起卦"],["num","報數"],["char","字數"],["stroke","筆畫"],["image","方位物象"],["manual","手動"]];
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad" id="mhBox"><form class="form-grid" onsubmit="return false"><div class="field" style="grid-column:1/-1"><label for="mhQ">想問的事（選填）</label><input id="mhQ" maxlength="60"></div>'+timeFields("mh")+'</form>'+
    '<div class="tabs" role="tablist" style="margin-top:12px">'+M.map(function(m,i){return '<button type="button" role="tab" data-m="'+m[0]+'" aria-selected="'+(i===0)+'">'+m[1]+'</button>'}).join("")+'</div>'+
    castPanelsHTML("mh").replace('<div data-p="time" hidden>','<div data-p="time">')+
    '<div data-p="manual" hidden><div class="form-grid"><div class="field"><label for="mhU">上卦</label><select id="mhU">'+[1,2,3,4,5,6,7,8].map(function(k){return '<option value="'+k+'">'+k+'. '+I.TRI[k].n+'（'+I.TRI[k].img+'）</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="mhL">下卦</label><select id="mhL">'+[1,2,3,4,5,6,7,8].map(function(k){return '<option value="'+k+'">'+k+'. '+I.TRI[k].n+'（'+I.TRI[k].img+'）</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="mhM">動爻</label><select id="mhM">'+[1,2,3,4,5,6].map(function(k){return '<option value="'+k+'">'+I.POS_NAME[k-1]+'</option>'}).join("")+'</select></div></div><button class="btn-gold" type="button" id="mhGo">起卦</button></div>'+
    '<p class="small" id="mhErr" role="alert" style="color:var(--cinnabar)"></p></section><div id="mhOut" class="result"></div>');
  var box=$("mhBox"), getTime=bindTime("mh");bindTabs(box);castPanelsBind("mh");
  function finish(up,lo,mv,method,note){var t=getTime();$("mhErr").textContent="";
    var X={up:up,lo:lo,mv:mv,at:t.at,lateZi:t.lateZi,method:method,note:note,question:$("mhQ").value.trim()};
    renderMeihua($("mhOut"),X,params,null);$("mhOut").scrollIntoView({behavior:"smooth",block:"start"})}
  box.querySelectorAll("[data-go]").forEach(function(b){b.onclick=function(){
    try{var t=getTime(), cx=ctxAt(parseLocal(t.at),t.lateZi), r=castCompute("mh",b.dataset.go,cx);finish(r.R.upKey,r.R.loKey,r.R.moving,b.dataset.go,r.note)}
    catch(e){$("mhErr").textContent=e.message}
  }});
  $("mhGo").onclick=function(){var u=+$("mhU").value, l=+$("mhL").value, m=+$("mhM").value;finish(u,l,m,"manual","手動：上"+I.TRI[u].n+"下"+I.TRI[l].n+"，"+I.POS_NAME[m-1]+"動")};
}});
})();
