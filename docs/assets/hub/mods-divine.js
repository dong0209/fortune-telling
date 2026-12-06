/* 占卜類：塔羅、雷諾曼、盧恩、求籤擲筊、六爻、梅花易數 */
(function(){
var C=FT.core, esc=HUB.esc, I=FT.iching, D=FT.draw;
var ROMAN=["0","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI"];
var SUIT={wands:"杖",cups:"杯",swords:"劍",pentacles:"幣"};
var RANK={1:"A",11:"侍",12:"騎",13:"后",14:"王"};
var TOPIC={general:"綜合",love:"感情",career:"事業",money:"財運"};
function preparing(el,what){el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><p class="notice soft">'+esc(what)+'的內容資料準備中，完成後這裡就能使用。</p></section>')}
function cardFace(c,rev){
  var art=c.arcana==="major"?"✶":SUIT[c.suit], no=c.arcana==="major"?ROMAN[c.rank]:(RANK[c.rank]||c.rank);
  return '<div class="face'+(rev?" rev":"")+'"><span class="no">'+no+'</span><span class="art">'+art+'</span><span><b>'+esc(c.name)+'</b><br><small>'+esc(c.en)+(rev?"・逆位":"")+'</small></span></div>';
}
function hexHTML(h,label,moving){
  var ls=h.lines.map(function(v,i){return '<i class="ln'+(v?"":" yin")+(moving&&moving.indexOf(i+1)>=0?" mv":"")+'"></i>'}).reverse().join("");
  return '<figure class="hx"><figcaption class="lab">'+label+'</figcaption><div class="hx-lines" aria-hidden="true">'+ls+'</div><b>'+esc(h.full)+'</b><span class="muted small">第 '+h.no+' 卦・'+HUB.lvl(["","大凶","凶","平","吉","大吉"][h.luck])+'</span></figure>';
}

/* ---------- 塔羅 ---------- */
HUB.register("tarot",{title:"塔羅占卜",cat:"divine",icon:"✶",desc:"78 張牌、六種牌陣，正逆位與愛情事業財運解讀",render:async function(el,params){
  el.innerHTML=HUB.pageHead("塔羅占卜","先在心裡想清楚一個問題，選擇牌陣後洗牌抽牌，再一張一張翻開。","divine");
  var deck=await HUB.data("tarot");if(!deck)return preparing(el,"塔羅牌義");
  var sp=D.SPREADS;
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="tF" class="form-grid">'+
    '<div class="field" style="grid-column:1/-1"><label for="tQ">你的問題（選填，寫下來更專注）</label><input id="tQ" maxlength="60" placeholder="例如：這段關係接下來會怎麼發展？"></div>'+
    '<div class="field"><label for="tS">牌陣</label><select id="tS">'+Object.keys(sp).map(function(k){return '<option value="'+k+'"'+(k===(params.s||"three")?" selected":"")+'>'+sp[k].n+'（'+sp[k].pos.length+' 張）</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="tT">想看哪方面</label><select id="tT">'+Object.keys(TOPIC).map(function(k){return '<option value="'+k+'">'+TOPIC[k]+'</option>'}).join("")+'</select></div>'+
    '<div class="field"><span class="lab">選項</span><label class="check"><input type="checkbox" id="tR" checked>使用逆位</label><label class="check"><input type="checkbox" id="tM">只用大阿爾克那</label></div>'+
    '<div class="field" style="justify-content:flex-end"><button class="btn-gold" type="submit">洗牌抽牌</button></div></form><p class="small muted" id="tDesc" style="margin:0"></p></section><section id="tOut" class="result"></section>');
  var S=document.getElementById("tS");function desc(){document.getElementById("tDesc").textContent=sp[S.value].desc}S.onchange=desc;desc();
  document.getElementById("tF").addEventListener("submit",function(e){
    e.preventDefault();
    var R=D.tarot(deck,S.value,{reversed:document.getElementById("tR").checked,majorOnly:document.getElementById("tM").checked}), topic=document.getElementById("tT").value, q=document.getElementById("tQ").value.trim();
    var out=document.getElementById("tOut");
    out.innerHTML='<section class="panel-box pad">'+(q?'<p class="eyebrow"><span>問題</span>Question</p><p class="read" style="margin:0 0 6px">'+esc(q)+'</p>':"")+'<p class="small muted" style="margin:0">點牌翻開，或 <button class="btn-text" id="tAll">全部翻開</button></p><div class="spread">'+
      R.cards.map(function(x,i){return '<button class="tcard" data-i="'+i+'" aria-label="第 '+(i+1)+' 張：'+esc(x.pos)+'，點一下翻牌"><div class="inner"><div class="back">萬</div>'+cardFace(x.card,x.rev)+'</div><span class="pos">'+(i+1)+'. '+esc(x.pos)+'</span></button>'}).join("")+'</div><div id="tRead"></div></section>';
    var opened=0, read=document.getElementById("tRead");
    function open(i){var b=out.querySelector('.tcard[data-i="'+i+'"]');if(b.classList.contains("open"))return;b.classList.add("open");opened++;
      var x=R.cards[i], c=x.card, side=x.rev?c.rev:c.up;
      read.insertAdjacentHTML("beforeend",'<div class="card-read"><h3>'+(i+1)+'. '+esc(x.pos)+'：'+esc(c.name)+(x.rev?"（逆位）":"（正位）")+'</h3><div class="tags" style="margin:4px 0 6px">'+(x.rev?c.kw.rev:c.kw.up).map(function(k){return '<span class="tag">'+esc(k)+'</span>'}).join("")+'</div>'+
        '<p class="read" style="margin:0">'+esc(topic==="general"?side.general:side[topic]||side.general)+'</p>'+(topic!=="general"?'<p class="small muted" style="margin:4px 0 0">整體：'+esc(side.general)+'</p>':"")+'<p class="small" style="margin:4px 0 0;color:var(--gold)">建議：'+esc(side.advice)+'</p>'+
        (R.spread==="yesno"?'<p style="margin:8px 0 0"><b>'+D.yesNo(x)+'</b></p>':"")+'</div>');
      if(opened===R.cards.length&&R.cards.length>1){
        var up=R.cards.filter(function(y){return !y.rev}).length, maj=R.cards.filter(function(y){return y.card.arcana==="major"}).length;
        read.insertAdjacentHTML("beforeend",'<div class="card-read"><h3>整體能量</h3><p class="read" style="margin:0">正位 '+up+' 張、逆位 '+(R.cards.length-up)+' 張；大牌 '+maj+' 張。'+(maj>=R.cards.length/2?"大牌多，代表這件事牽涉人生較重要的課題，外在力量的影響大。":"小牌為主，代表事情多半掌握在日常的選擇與行動裡。")+(up>=R.cards.length/2?"整體能量偏順，可以積極推進。":"逆位偏多，先處理卡住的地方再前進。")+'</p></div>')}
    }
    out.querySelectorAll(".tcard").forEach(function(b){b.onclick=function(){open(+b.dataset.i)}});
    document.getElementById("tAll").onclick=function(){R.cards.forEach(function(_,i){setTimeout(function(){open(i)},i*180)})};
    out.scrollIntoView({behavior:"smooth",block:"start"});
  });
}});

/* ---------- 雷諾曼 ---------- */
HUB.register("lenormand",{title:"雷諾曼占卜",cat:"divine",icon:"♣︎",desc:"36 張牌的組合解讀，適合問具體的生活事件",isNew:true,render:async function(el){
  el.innerHTML=HUB.pageHead("雷諾曼占卜","雷諾曼牌以牌與牌的組合說故事，三張牌像一個句子：主詞、動詞、受詞。","divine");
  var deck=await HUB.data("lenormand");if(!deck)return preparing(el,"雷諾曼牌義");
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="lnF" class="inline-form"><div class="field"><label for="lnN">張數</label><select id="lnN"><option value="3">三張（一句話）</option><option value="5">五張（一段話）</option></select></div><button class="btn-gold" type="submit">抽牌</button></form><div id="lnOut" class="result"></div></section>');
  document.getElementById("lnF").addEventListener("submit",function(e){e.preventDefault();
    var cards=D.lenormand(deck,+document.getElementById("lnN").value);
    document.getElementById("lnOut").innerHTML='<div class="kv">'+cards.map(function(c,i){return '<div><span class="lab">'+(i+1)+'・'+esc(c.playing||"")+'</span><b>'+c.no+'. '+esc(c.name)+'</b></div>'}).join("")+'</div>'+
      cards.map(function(c){return '<div class="card-read"><h3>'+esc(c.name)+'（'+esc(c.en)+'）</h3><div class="tags" style="margin:4px 0">'+c.kw.map(function(k){return '<span class="tag">'+esc(k)+'</span>'}).join("")+'</div><p class="read" style="margin:0">'+esc(c.meaning)+'</p><p class="small muted" style="margin:4px 0 0">感情：'+esc(c.love)+'　事業：'+esc(c.career)+'</p><p class="small" style="margin:4px 0 0;color:var(--gold)">組合作用：'+esc(c.combo)+'</p></div>'}).join("")+
      '<div class="card-read"><h3>怎麼讀</h3><p class="read" style="margin:0">把「'+cards.map(function(c){return c.kw[0]}).join("」＋「")+'」連成一句話：第一張是主題，後面的牌描述它怎麼發展。</p></div>';
  });
}});

/* ---------- 盧恩 ---------- */
HUB.register("runes",{title:"盧恩符文",cat:"divine",icon:"ᚱ",desc:"古弗薩克 24 符文，單符指引或三符占卜",isNew:true,render:async function(el){
  el.innerHTML=HUB.pageHead("盧恩符文","北歐的古老符文。單符看今天的指引，三符看情況、挑戰與結果。","divine");
  var list=await HUB.data("runes");if(!list)return preparing(el,"盧恩符文");
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="ruF" class="inline-form"><div class="field"><label for="ruN">方式</label><select id="ruN"><option value="1">單符指引</option><option value="3">三符（情況・挑戰・結果）</option></select></div><button class="btn-gold" type="submit">抽符文</button></form><div id="ruOut" class="result"></div></section>');
  document.getElementById("ruF").addEventListener("submit",function(e){e.preventDefault();
    var n=+document.getElementById("ruN").value, R=D.runes(list,n), pos=n===1?["指引"]:["情況","挑戰","結果"];
    document.getElementById("ruOut").innerHTML=R.map(function(x,i){var r=x.rune;return '<div class="card-read" style="display:flex;gap:16px;align-items:flex-start"><div style="font-size:54px;line-height:1;color:var(--gold-bright);'+(x.rev?"transform:rotate(180deg)":"")+'">'+esc(r.glyph)+'</div><div><h3>'+esc(pos[i])+'：'+esc(r.name)+'（'+esc(r.zh)+'）'+(x.rev?"逆位":"")+'</h3><div class="tags" style="margin:4px 0">'+(x.rev&&r.kw.rev?r.kw.rev:r.kw.up).map(function(k){return '<span class="tag">'+esc(k)+'</span>'}).join("")+'</div><p class="read" style="margin:0">'+esc(x.rev&&r.rev?r.rev:r.up)+'</p><p class="small" style="margin:4px 0 0;color:var(--gold)">建議：'+esc(r.advice)+'</p></div></div>'}).join("");
  });
}});

/* ---------- 求籤與擲筊 ---------- */
HUB.register("lots",{title:"求籤擲筊",cat:"divine",icon:"籤",desc:"線上擲筊問事、搖籤筒求籤，三聖筊確認",render:async function(el){
  el.innerHTML=HUB.pageHead("求籤擲筊","心中默念姓名、生日、住址與想問的事。先擲筊請示，得到聖筊再搖籤；抽到籤後連擲三個聖筊確認，才是你的籤。","divine");
  el.insertAdjacentHTML("beforeend",'<div class="grid2"><section class="panel-box pad"><h2 style="font-size:18px">擲筊</h2><div class="jiao" id="jB"><i class="flat"></i><i></i></div><p style="text-align:center;margin:0"><b id="jR" style="font-family:var(--f-display);font-size:22px">　</b></p><p class="small muted" id="jT" style="text-align:center;min-height:2.4em"></p><p style="text-align:center"><button class="btn-gold" id="jGo">擲筊</button></p><p class="small muted">一平一凸為聖筊（同意）、兩平為笑筊（笑而不答）、兩凸為陰筊（不同意）。</p></section>'+
    '<section class="panel-box pad" id="lotBox"><h2 style="font-size:18px">求籤</h2><p class="loading">準備籤筒…</p></section></div>');
  var jB=document.getElementById("jB");
  function toss(cb){var r=D.jiaobei();jB.classList.remove("toss");void jB.offsetWidth;jB.classList.add("toss");
    setTimeout(function(){var is=jB.querySelectorAll("i");is[0].className=r.a?"flat":"";is[1].className=r.b?"flat":"";document.getElementById("jR").textContent=r.result;document.getElementById("jT").textContent=r.text;cb&&cb(r)},600)}
  document.getElementById("jGo").onclick=function(){toss()};
  var L=await HUB.data("lots"), box=document.getElementById("lotBox");
  if(!L||!L.items||!L.items.length){box.innerHTML='<h2 style="font-size:18px">求籤</h2><p class="notice soft">籤詩資料準備中（需比對兩個以上公有領域來源）。目前可以先用左邊的擲筊問事。</p>';return}
  var state={step:0,no:null,holy:0};
  function draw(){
    if(state.step===0){box.innerHTML=head()+'<p class="read">先擲筊請示神明，是否同意為你指點迷津。</p><button class="btn-gold" id="lotAct">擲筊請示</button>';
      document.getElementById("lotAct").onclick=function(){toss(function(r){if(r.result==="聖筊"){state.step=1;draw()}else box.querySelector(".read").textContent="得到"+r.result+"，請再誠心默念一次後重擲。"})}}
    else if(state.step===1){box.innerHTML=head()+'<p class="read">得到聖筊，可以搖籤了。</p><button class="btn-gold" id="lotAct">搖籤筒</button>';
      document.getElementById("lotAct").onclick=function(){state.no=D.drawLot(L.items.length);state.holy=0;state.step=2;draw()}}
    else if(state.step===2){box.innerHTML=head()+'<p class="lot"><span class="no">第 '+state.no+' 籤</span></p><p class="read">請連擲三次聖筊確認（目前 '+state.holy+'／3）。</p><button class="btn-gold" id="lotAct">擲筊確認</button>';
      document.getElementById("lotAct").onclick=function(){toss(function(r){if(r.result==="聖筊"){state.holy++;if(state.holy>=3){state.step=3}draw()}else{box.querySelector(".read").textContent="得到"+r.result+"，表示不是這支籤，請重新搖籤。";state.step=1;setTimeout(draw,1400)}})}}
    else{var it=L.items[state.no-1];
      box.innerHTML=head()+'<div class="lot"><div class="no">'+esc(L.set)+' 第 '+it.no+' 籤'+(it.title?"・"+esc(it.title):"")+'</div>'+(it.grade?'<div>'+HUB.lvl(it.grade)+'</div>':"")+'<div class="poem">'+it.poem.map(esc).join("<br>")+'</div></div>'+
        (it.story?'<p class="small muted">典故：'+esc(it.story)+'</p>':"")+(it.diff?'<p class="small muted">版本差異：'+esc(it.diff)+'</p>':"")+'<p class="read">'+esc(it.note||"")+'</p><button class="btn-line" id="lotAct">重新求籤</button><p class="small muted">籤詩來源：'+(L.source||[]).map(function(u){return '<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(u.replace(/^https?:\/\//,"").split("/")[0])+'</a>'}).join("、")+'。白話解說為本站原創。</p>';
      document.getElementById("lotAct").onclick=function(){state={step:0,no:null,holy:0};draw()}}
  }
  function head(){return '<h2 style="font-size:18px">求籤・'+esc(L.set)+'</h2>'}
  draw();
}});

/* ---------- 六爻 ---------- */
function ctxNow(dt){var l=Solar.fromYmdHms(dt.getFullYear(),dt.getMonth()+1,dt.getDate(),dt.getHours(),dt.getMinutes(),0).getLunar();
  return {dayGan:l.getDayGanIndex(),dayZhi:l.getDayZhiIndex(),monthZhi:l.getMonthZhiIndexExact(),label:lunarTW(l.getMonthInGanZhiExact())+"月 "+lunarTW(l.getDayInGanZhi())+"日"}}
var YAO_NAME={6:"老陰 ⚋→⚊",7:"少陽 ⚊",8:"少陰 ⚋",9:"老陽 ⚊→⚋"};
function liuyaoHTML(R,q){
  var mv=R.values.map(function(v,i){return v===6||v===9?i+1:0}).filter(Boolean);
  var rows=R.lines.map(function(l,i){var ch=R.changedLines?R.changedLines[i]:null;
    return '<tr><td>'+l.shen+'</td><td>'+l.qin+' '+l.gan+l.zhi+l.wx+'</td><td><span class="yao'+(l.yang?"":" yin")+'"></span> '+(l.moving?'<span class="mv">'+(l.yang?"○":"✕")+'</span>':"")+'</td><td>'+(l.shi?"世":l.ying?"應":"")+'</td><td>'+(ch&&l.moving?ch.qin+" "+ch.gan+ch.zhi+ch.wx:"")+'</td><td class="small">'+l.season+(l.kong?"・空":"")+(l.yuePo?"・月破":"")+(l.riChong?"・日沖":"")+'</td></tr>'}).reverse().join("");
  var j=R.judge;
  return '<section class="panel-box pad">'+(q?'<p class="eyebrow"><span>問題</span>Question</p><p class="read" style="margin:0 0 8px">'+esc(q)+'</p>':"")+
    '<div class="hx-wrap">'+hexHTML(R.hex,"本卦",mv)+(R.changed?hexHTML(R.changed,"變卦"):"")+'<div style="flex:1;min-width:220px"><p class="small muted" style="margin:0">'+esc(R.palace)+'（'+R.palaceWx+'）・'+R.gen+'卦・起卦時間 '+esc(R.month)+'月 '+esc(R.day)+'日・旬空 '+R.kong.join("")+'</p><p class="read">'+esc(R.hex.text)+'</p>'+(R.changed?'<p class="small muted">變卦「'+esc(R.changed.full)+'」：'+esc(R.changed.text)+'</p>':"")+'</div></div>'+
    '<div class="tscroll"><table class="ly-table"><thead><tr><th>六神</th><th>本卦</th><th>爻</th><th>世應</th><th>變爻</th><th>旺衰</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
    (j?'<div class="card-read"><h3>用神判斷：'+esc(j.subject)+'看「'+esc(j.god)+'」 '+HUB.lvl(j.level)+'</h3><ul class="notes">'+j.notes.map(function(n){return '<li>'+esc(n)+'</li>'}).join("")+'</ul><p class="small muted">程式只做旺衰、空破、動變的基本判斷，未含伏神、進退神、反吟伏吟等進階斷法，僅供參考。</p></div>':"")+'</section>';
}
HUB.register("liuyao",{title:"六爻占卜",cat:"divine",icon:"爻",desc:"三枚錢幣搖卦，京房納甲、六親六神、世應、用神旺衰",render:function(el){
  el.innerHTML=HUB.pageHead("六爻占卜","專心想著一件事，擲三枚錢幣六次（由下往上）。系統依京房納甲排出六親、六神、世應，並依月令日辰看用神旺衰。","divine");
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="lyF" class="form-grid"><div class="field" style="grid-column:1/-1"><label for="lyQ">想問的事</label><input id="lyQ" maxlength="60" placeholder="例如：這次面試能不能錄取？"></div>'+
    '<div class="field"><label for="lyS">問題類型（決定用神）</label><select id="lyS">'+Object.keys(I.SUBJECT).map(function(k){return '<option value="'+k+'">'+I.SUBJECT[k].n+'</option>'}).join("")+'</select></div>'+
    '<div class="field"><label for="lyM">起卦方式</label><select id="lyM"><option value="online">線上擲錢（擲六次）</option><option value="manual">我自己擲好了，手動輸入</option></select></div></form>'+
    '<div id="lyOnline"><div class="coins" id="lyCoins"><span class="coin">字</span><span class="coin">字</span><span class="coin">字</span></div><p class="small muted" id="lyProg">第 1 次（初爻）</p><button class="btn-gold" id="lyToss">擲錢</button> <button class="btn-text" id="lyReset">重來</button><div class="hx-lines" id="lyLines" style="width:120px;margin-top:10px"></div></div>'+
    '<div id="lyManual" hidden><p class="small muted">背面算 3、字面算 2，三枚相加：6 老陰、7 少陽、8 少陰、9 老陽。由下往上填。</p><div class="form-grid">'+["初爻","二爻","三爻","四爻","五爻","上爻"].map(function(n,i){return '<div class="field"><label for="lyV'+i+'">'+n+'</label><select id="lyV'+i+'">'+[7,8,9,6].map(function(v){return '<option value="'+v+'">'+YAO_NAME[v]+'</option>'}).join("")+'</select></div>'}).join("")+'</div><button class="btn-gold" id="lyGo">排卦</button></div></section><div id="lyOut" class="result"></div>');
  var vals=[];
  var M=document.getElementById("lyM");M.onchange=function(){document.getElementById("lyOnline").hidden=M.value!=="online";document.getElementById("lyManual").hidden=M.value==="online"};
  function finish(values){var R=I.liuyao(values,ctxNow(new Date()),document.getElementById("lyS").value);document.getElementById("lyOut").innerHTML=liuyaoHTML(R,document.getElementById("lyQ").value.trim());document.getElementById("lyOut").scrollIntoView({behavior:"smooth"})}
  function redraw(){document.getElementById("lyLines").innerHTML=vals.map(function(v){return '<i class="ln'+(v%2?"":" yin")+(v===6||v===9?" mv":"")+'"></i>'}).reverse().join("");document.getElementById("lyProg").textContent=vals.length<6?"第 "+(vals.length+1)+" 次（"+["初","二","三","四","五","上"][vals.length]+"爻）":"六爻已成";document.getElementById("lyToss").disabled=vals.length>=6}
  document.getElementById("lyToss").onclick=function(){
    if(vals.length>=6)return;var t=I.tossCoins(), coins=document.querySelectorAll("#lyCoins .coin"), backs=t.backs;
    coins.forEach(function(c,i){c.classList.remove("flip");void c.offsetWidth;c.classList.add("flip");var b=i<backs;c.classList.toggle("back",b);c.textContent=b?"背":"字"});
    vals.push(t.value);setTimeout(function(){redraw();if(vals.length===6)finish(vals)},450);
  };
  document.getElementById("lyReset").onclick=function(){vals=[];redraw();document.getElementById("lyOut").innerHTML=""};
  document.getElementById("lyGo").onclick=function(){finish([0,1,2,3,4,5].map(function(i){return +document.getElementById("lyV"+i).value}))};
  redraw();
}});

/* ---------- 梅花易數 ---------- */
HUB.register("meihua",{title:"梅花易數",cat:"divine",icon:"梅",desc:"以時間或兩個數字起卦，看體用生剋",render:function(el){
  el.innerHTML=HUB.pageHead("梅花易數","宋代邵雍的占法：以起卦的時間或心中浮現的兩個數字取上下卦與動爻，再看「體卦」（自己）與「用卦」（事情）的五行生剋。","divine");
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><div class="tabs" role="tablist"><button role="tab" aria-selected="true" data-m="time">時間起卦</button><button role="tab" aria-selected="false" data-m="num">數字起卦</button></div>'+
    '<form id="mhF" class="inline-form" style="margin-top:12px"><div class="field" data-for="time"><label for="mhT">起卦時間</label><input type="datetime-local" id="mhT"></div><div class="field" data-for="num" hidden><label for="mhA">第一個數字（上卦）</label><input type="number" id="mhA" min="1" max="9999" inputmode="numeric" placeholder="例如 7"></div><div class="field" data-for="num" hidden><label for="mhB">第二個數字（下卦）</label><input type="number" id="mhB" min="1" max="9999" inputmode="numeric" placeholder="例如 15"></div><button class="btn-gold" type="submit">起卦</button></form><div id="mhOut" class="result"></div></section>');
  var mode="time", now=new Date();document.getElementById("mhT").value=C.ymd(now)+"T"+C.pad2(now.getHours())+":"+C.pad2(now.getMinutes());
  el.querySelectorAll("[data-m]").forEach(function(b){b.onclick=function(){mode=b.dataset.m;el.querySelectorAll("[data-m]").forEach(function(x){x.setAttribute("aria-selected",x===b)});el.querySelectorAll("[data-for]").forEach(function(f){f.hidden=f.dataset.for!==mode})}});
  document.getElementById("mhF").addEventListener("submit",function(e){e.preventDefault();var R,label;
    if(mode==="time"){var dt=new Date(document.getElementById("mhT").value||Date.now()), l=Solar.fromYmdHms(dt.getFullYear(),dt.getMonth()+1,dt.getDate(),dt.getHours(),dt.getMinutes(),0).getLunar();
      R=I.meihuaByTime(l.getYearZhiIndex(),Math.abs(l.getMonth()),l.getDay(),l.getTimeZhiIndex());label=lunarTW(l.getYearInGanZhi())+"年 "+lunarTW(l.getMonthInChinese())+"月"+lunarTW(l.getDayInChinese())+" "+C.ZHI[l.getTimeZhiIndex()]+"時"}
    else{var a=+document.getElementById("mhA").value, b=+document.getElementById("mhB").value, hz=Math.floor(((new Date().getHours()+1)%24)/2);if(!a||!b)return;R=I.meihua(a,b,a+b+hz+1);label="數字 "+a+"、"+b+"，加 "+C.ZHI[hz]+"時"}
    document.getElementById("mhOut").innerHTML='<p class="small muted">'+esc(label)+'・動爻第 '+R.moving+' 爻</p><div class="hx-wrap">'+hexHTML(R.hex,"本卦",[R.moving])+hexHTML(R.hu,"互卦")+hexHTML(R.changed,"變卦")+'</div>'+
      '<div class="kv"><div><span class="lab">體卦（自己）</span><b>'+R.ti.n+R.ti.img+'・'+R.ti.wx+'</b></div><div><span class="lab">用卦（事情）</span><b>'+R.yong.n+R.yong.img+'・'+R.yong.wx+'</b></div><div><span class="lab">體用</span><b>'+R.rel.replace("被生","用生體").replace("被克","用剋體").replace(/^生$/,"體生用").replace(/^克$/,"體剋用").replace("同","比和")+'</b> '+HUB.lvl(R.level)+'</div></div>'+
      '<p class="read">'+esc(R.text)+'本卦「'+esc(R.hex.full)+'」：'+esc(R.hex.text)+'過程看互卦「'+esc(R.hu.full)+'」，'+esc(R.end)+'（變卦「'+esc(R.changed.full)+'」）。</p>';
  });
}});
})();
