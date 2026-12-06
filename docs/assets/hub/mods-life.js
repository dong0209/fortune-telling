/* 生活類：星座運勢、生肖運勢、數字能量、風水羅盤、解夢 */
(function(){
var C=FT.core, esc=HUB.esc, A=FT.astro, F=FT.fengshui;

/* ---------- 星座 ---------- */
HUB.register("zodiac",{title:"星座運勢",cat:"life",icon:"♌︎",desc:"十二星座每日運勢、個性與星座配對",render:async function(el,params){
  el.innerHTML=HUB.pageHead("星座運勢","每日運勢依日期與星座組合產生，屬於娛樂性質；想看完整的個人星盤請到「西洋星盤」。","life");
  await HUB.data("zodiac");var Z=(window.FT_DATA||{}).zodiac, tips=(window.FT_DATA||{}).zodiacTips;
  var q=HUB.quick(HUB.profile()), key=params.s||(q?q.sign.k:"aries"), d=HUB.today(), sign=A.SIGNS.find(function(s){return s.k===key})||A.SIGNS[0];
  var info=Z?Z.find(function(x){return x.key===key}):null, R=A.daily(key,d,tips);
  var rows=["general","love","career","money","health"].map(function(c){return '<tr><td>'+{general:"整體",love:"愛情",career:"事業",money:"財運",health:"健康"}[c]+'</td><td>'+HUB.starBar(R.stars[c])+'</td><td style="white-space:normal">'+esc(R.text[c]||"")+'</td></tr>'}).join("");
  el.insertAdjacentHTML("beforeend",'<div class="chips" style="margin:6px 0 14px">'+A.SIGNS.map(function(s){return '<a class="chip" href="#/zodiac?s='+s.k+'&focus=no" aria-pressed="'+(s.k===key)+'">'+s.s+' '+s.n+'</a>'}).join("")+'</div>'+
    '<div class="grid2"><section class="panel-box pad"><p class="eyebrow"><span>'+(d.getMonth()+1)+'/'+d.getDate()+' 運勢</span>Daily</p><h2 style="font-size:22px">'+sign.s+' '+sign.n+'</h2><div class="tscroll"><table><tbody>'+rows+'</tbody></table></div><div class="mini-kv" style="margin-top:10px"><div><span>幸運數字</span>'+R.luckyNumber+'</div><div><span>幸運色</span>'+R.luckyColor+'</div><div><span>速配星座</span>'+R.bestMatch+'</div></div>'+(tips?"":'<p class="small muted">運勢句庫準備中，目前只顯示星等。</p>')+'</section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">'+sign.n+'的特質</h2><div class="mini-kv"><div><span>元素</span>'+sign.el+'象</div><div><span>模式</span>'+sign.mode+'</div><div><span>關鍵字</span>'+sign.kw+'</div>'+(info?'<div><span>守護星</span>'+esc(info.ruler)+'</div>':"")+'</div>'+
      (info?'<p class="read">'+esc(info.traits)+'</p><p class="small"><b style="color:var(--jade)">優點</b>　'+esc(info.strengths.join("、"))+'</p><p class="small"><b style="color:var(--cinnabar)">留意</b>　'+esc(info.cautions.join("、"))+'</p><p class="small"><b>愛情</b>　'+esc(info.love)+'</p><p class="small"><b>事業</b>　'+esc(info.career)+'</p>':'<p class="small muted">星座介紹準備中。</p>')+'</section></div>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">星座配對</h2><form id="zmF" class="inline-form"><div class="field"><label for="zmA">你的星座</label><select id="zmA">'+A.SIGNS.map(function(s){return '<option value="'+s.k+'"'+(s.k===key?" selected":"")+'>'+s.n+'</option>'}).join("")+'</select></div><div class="field"><label for="zmB">對方星座</label><select id="zmB">'+A.SIGNS.map(function(s){return '<option value="'+s.k+'">'+s.n+'</option>'}).join("")+'</select></div><button class="btn-gold" type="submit">配對</button></form><div id="zmOut" class="result"></div></section>');
  document.getElementById("zmF").addEventListener("submit",function(e){e.preventDefault();
    var a=A.SIGNS.find(function(s){return s.k===document.getElementById("zmA").value}), b=A.SIGNS.find(function(s){return s.k===document.getElementById("zmB").value}), M=A.signMatch(a,b);
    document.getElementById("zmOut").innerHTML=HUB.scoreRing(M.score,'<b>'+M.a+' × '+M.b+'</b><p class="small muted" style="margin:2px 0">'+M.elements+'</p><p style="margin:2px 0">'+esc(M.text)+'</p>')+'<p class="small muted">只看太陽星座。想看兩人完整的八字與星座合參，請用 <a href="#/match">合婚配對</a>。</p>';
  });
}});

/* ---------- 生肖 ---------- */
HUB.register("shengxiao",{title:"生肖運勢",cat:"life",icon:"肖",desc:"今天沖誰合誰、十二生肖性格與配對",render:async function(el,params){
  el.innerHTML=HUB.pageHead("生肖運勢","以今天的日支與各生肖的六合、三合、六沖、相刑、相害來看今日運勢；生肖以立春分年。","life");
  await HUB.data("shengxiao");var X=(window.FT_DATA||{}).shengxiao;
  var d=HUB.today(), q=HUB.quick(HUB.profile());
  var cards=C.ANIMAL.map(function(a,i){var t=FT.almanac.animalToday(i,d);return '<a class="mod-card" href="#/shengxiao?a='+i+'&focus=no" style="flex-direction:column;gap:4px'+(q&&q.yearZhi===i?";border-color:var(--gold)":"")+'"><b>'+C.ZHI[i]+' '+a+' '+HUB.lvl(t.level)+'</b><small>'+esc(t.text)+'</small></a>'}).join("");
  var sel=params.a!=null?+params.a:(q?q.yearZhi:null), detail="";
  if(sel!=null){var info=X?X.find(function(x){return x.zhi===C.ZHI[sel]}):null;
    var rel=C.ANIMAL.map(function(b,j){var r=C.zhiRelation(sel,j);return r.length&&j!==sel?'<span class="tag'+(r.indexOf("六合")>=0||r.indexOf("三合")>=0?" gold":"")+'">'+b+'：'+r.join("、")+'</span>':""}).join("");
    detail='<section class="panel-box pad"><h2 style="font-size:20px">屬'+C.ANIMAL[sel]+'（'+C.ZHI[sel]+'）</h2>'+(info?'<p class="read">'+esc(info.traits)+'</p><p class="small"><b>事業</b>　'+esc(info.career)+'</p><p class="small"><b>感情</b>　'+esc(info.love)+'</p>':"")+'<h3 style="font-size:16px;margin:10px 0 6px">與其他生肖的關係</h3><div class="tags">'+rel+'</div><p class="small muted" style="margin-top:8px">金框為六合、三合（較合拍）；六沖、相刑、相害代表相處需要更多包容。</p></section>';}
  el.insertAdjacentHTML("beforeend",detail+'<section class="panel-box pad"><h2 style="font-size:18px">今日十二生肖（'+esc(FT.almanac.dayInfo(d).lunar.dayGz)+'日）</h2><div class="mod-grid" style="margin-top:10px">'+cards+'</div></section>');
}});

/* ---------- 數字能量 ---------- */
HUB.register("numbers",{title:"數字能量",cat:"life",icon:"№",desc:"手機號碼、車牌、身分證末碼的八星磁場分析",render:function(el){
  el.innerHTML=HUB.pageHead("數字能量","依坊間「數字易經」的八星磁場規則，把號碼兩兩配對成天醫、生氣、延年、伏位（吉）與絕命、禍害、五鬼、六煞（凶）。0 代表隱藏、5 代表加強。屬民俗參考。","life");
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><form id="neF" class="inline-form"><div class="field"><label for="neN">號碼</label><input id="neN" inputmode="numeric" maxlength="24" placeholder="例如 0912-345-678"></div><button class="btn-gold" type="submit">分析</button></form><div id="neOut" class="result"></div></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">八星說明</h2><div class="tscroll"><table><tbody>'+Object.keys(FT.numbers.STAR_MEAN).map(function(k){var s=FT.numbers.STAR_MEAN[k];return '<tr><td>'+k+'</td><td>'+(s.good?'<span class="lvl 吉">吉</span>':'<span class="lvl 凶">凶</span>')+'</td><td class="num">'+FT.numbers.STAR_PAIRS[k].join(" ")+'</td><td style="white-space:normal">'+esc(s.text)+'</td></tr>'}).join("")+'</tbody></table></div></section>');
  document.getElementById("neF").addEventListener("submit",function(e){e.preventDefault();var out=document.getElementById("neOut");
    try{var R=FT.numbers.numberEnergy(document.getElementById("neN").value);
      var cnt=Object.keys(R.count).map(function(k){return '<span class="tag'+(FT.numbers.STAR_MEAN[k].good?" gold":"")+'">'+k+' ×'+R.count[k]+'</span>'}).join("");
      out.innerHTML=HUB.scoreRing(R.score,'<b>吉星比例分數</b><p class="small muted" style="margin:2px 0">'+esc(R.digits)+'</p>')+'<div class="tags" style="margin:10px 0">'+cnt+'</div>'+
        '<div class="tscroll"><table><thead><tr><th>數字</th><th>星</th><th>狀態</th><th>意義</th></tr></thead><tbody>'+R.pairs.map(function(p){var s=FT.numbers.STAR_MEAN[p.star];return '<tr><td class="num">'+p.pair+'</td><td>'+p.star+' '+(s.good?'<span class="lvl 吉">吉</span>':'<span class="lvl 凶">凶</span>')+'</td><td>'+(p.hidden?"隱藏（0）":p.strong?"加強（5）":"—")+'</td><td style="white-space:normal">'+esc(s.kw)+'</td></tr>'}).join("")+'</tbody></table></div><p class="read">'+esc(R.summary)+'</p>';
    }catch(err){out.innerHTML='<p class="err">'+esc(err.message)+'</p>'}
  });
}});

/* ---------- 風水羅盤 ---------- */
function compassSVG(){
  var s='<svg viewBox="-160 -160 320 320" aria-hidden="true"><circle r="156" fill="rgba(14,20,42,.85)" stroke="var(--gold)"/><circle r="120" fill="none" stroke="var(--line-gold)"/><circle r="84" fill="none" stroke="var(--line-gold)"/><circle r="40" fill="rgba(217,181,106,.08)" stroke="var(--gold)"/>';
  var M=F.MOUNTAINS;for(var i=0;i<24;i++){var a=i*15;s+='<g transform="rotate('+a+')"><line y1="-156" y2="-120" stroke="var(--line-gold)" transform="rotate(7.5)"/><text y="-132" text-anchor="middle" font-size="14" fill="'+(i%2?"var(--ink)":"var(--gold-bright)")+'" font-family="Noto Serif TC">'+M[i]+'</text></g>'}
  var G=["坎","艮","震","巽","離","坤","兌","乾"];for(var j=0;j<8;j++){s+='<g transform="rotate('+(j*45)+')"><text y="-96" text-anchor="middle" font-size="16" fill="var(--gold)" font-family="Noto Serif TC">'+G[j]+'</text><line y1="-120" y2="-84" stroke="var(--line)" transform="rotate(22.5)"/></g>'}
  return s+'<text y="6" text-anchor="middle" font-size="15" fill="var(--gold-bright)" font-family="Noto Serif TC">天池</text></svg>';
}
HUB.register("fengshui",{title:"風水羅盤",cat:"life",icon:"羅",desc:"手機羅盤看坐向、八宅命卦吉凶方位",render:function(el){
  el.innerHTML=HUB.pageHead("風水羅盤","手機平放、頂端朝向房子的「向」（大門或主要採光面），就能讀出二十四山坐向；再配合你的八宅命卦，看家中各方位的吉凶用法。","life");
  var p=HUB.profile(), q=HUB.quick(p);
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><div class="compass-wrap"><div><div class="compass" id="cmp"><div id="cmpDial" style="transition:transform .2s">'+compassSVG()+'</div><span class="needle"></span></div>'+
    '<p style="text-align:center;margin:10px 0 4px"><b id="cmpRead" style="font-family:var(--f-display);font-size:20px">—</b></p><p class="small muted" id="cmpMsg" style="text-align:center">按下「啟用羅盤」讀取手機方向；桌機可用下方滑桿。</p>'+
    '<p style="text-align:center"><button class="btn-gold" id="cmpOn">啟用羅盤</button></p><div class="field"><label for="cmpDeg">手動角度（0＝正北，順時針）</label><input type="range" id="cmpDeg" min="0" max="359" value="180"></div></div>'+
    '<div id="kuaBox"></div></div></section>');
  var dial=document.getElementById("cmpDial"), read=document.getElementById("cmpRead");
  function show(deg){var m=F.mountain(deg);dial.style.transform="rotate("+(-deg)+"deg)";read.textContent=m.deg+"°　面向"+m.dir8+"・"+m.label;showHouse(m)}
  var kb=document.getElementById("kuaBox");
  function showHouse(m){
    var sit=F.DIR8[Math.floor(((m.deg+180+22.5)%360)/45)], H=F.house(sit), K=q?F.kua(q.kuaYear,p.gender):null;
    var rows=F.DIR8.map(function(dn){var ks=K?K.stars.find(function(s){return s.dir===dn}):null, hs=H.stars.find(function(s){return s.dir===dn});
      return '<tr><td>'+dn+'</td>'+(K?'<td class="'+(ks.good?"good":"bad")+'">'+ks.star+'</td>':"")+'<td class="'+(hs.good?"good":"bad")+'">'+hs.star+'</td><td style="white-space:normal" class="small">'+esc(K?ks.use:F.STAR_INFO[hs.star].use)+'</td></tr>'}).join("");
    kb.innerHTML='<h2 style="font-size:18px">'+(K?'你是'+K.gua+'卦（'+K.group+'）':'')+'，房子坐'+sit+'為'+H.gua+'（'+H.group+'）</h2>'+
      (K?'<p class="read" style="margin:4px 0 8px">'+(K.group.charAt(0)===H.group.charAt(0)?"命卦與宅卦同屬"+K.group.charAt(0)+"四，人宅相配。":"命卦與宅卦不同組，建議把床頭、書桌、爐口安排在你的四吉方。")+'</p>':'<div class="profile-cta" style="margin:8px 0"><span>輸入生日，就能看你自己的命卦吉方。</span><a class="btn-line" href="#/me">輸入生辰</a></div>')+
      '<div class="tscroll"><table class="dir-table"><thead><tr><th>方位</th>'+(K?"<th>命卦</th>":"")+'<th>宅卦</th><th>建議用法</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="small muted">八宅法只是風水的一派；手機磁力計會受金屬與電器干擾，重要判斷請以實體羅盤複核。</p>';
  }
  var slider=document.getElementById("cmpDeg");slider.oninput=function(){show(+slider.value)};show(180);
  function onOri(e){var h=e.webkitCompassHeading!=null?e.webkitCompassHeading:(e.absolute&&e.alpha!=null?360-e.alpha:null);if(h==null)return;show(h);slider.value=Math.round(h)}
  document.getElementById("cmpOn").onclick=async function(){
    var msg=document.getElementById("cmpMsg");
    try{if(window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==="function"){var r=await DeviceOrientationEvent.requestPermission();if(r!=="granted")throw new Error("沒有取得方向感測器權限")}
      window.addEventListener("deviceorientationabsolute",onOri);window.addEventListener("deviceorientation",onOri);msg.textContent="羅盤已啟用。手機平放，遠離金屬與電器。"}
    catch(err){msg.textContent=err.message+"，請改用滑桿。"}
  };
  HUB.MODS.fengshui.leave=function(){window.removeEventListener("deviceorientationabsolute",onOri);window.removeEventListener("deviceorientation",onOri)};
}});

/* ---------- 解夢 ---------- */
HUB.register("dream",{title:"周公解夢",cat:"life",icon:"夢",desc:"輸入夢到的東西，看民俗與心理學兩種解法",render:async function(el,params){
  el.innerHTML=HUB.pageHead("周公解夢","輸入夢裡出現的人、事、物。每個夢境同時提供民俗上偏吉、偏凶的說法，以及心理學的角度。夢多半反映近期的情緒與壓力，不必過度擔心。","life");
  var list=await HUB.data("dreams");if(!list){el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><p class="notice soft">解夢資料準備中。</p></section>');return}
  var cats=[];list.forEach(function(x){if(cats.indexOf(x.cat)<0)cats.push(x.cat)});
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><div class="inline-form"><div class="field"><label for="drQ">夢到了什麼</label><input id="drQ" placeholder="例如：蛇、掉牙、考試、前任" value="'+esc(params.q||"")+'"></div></div><div class="chips" style="margin-top:12px">'+cats.map(function(c){return '<button class="chip" data-c="'+esc(c)+'" aria-pressed="false">'+esc(c)+'</button>'}).join("")+'</div></section><section class="panel-box pad"><div id="drOut" class="dream-list"></div></section>');
  var cat=null;
  function render(){var q=document.getElementById("drQ").value.trim();
    // 排序：完全相符 > 詞條含關鍵字 > 句子裡含詞條（長詞優先）；數字單字只在完全相符時命中，避免「一」命中「一條蛇」
    function score(x){var ws=[x.k].concat(x.alias||[]),best=0;ws.forEach(function(w){var s=0;if(w===q)s=1000;else if(w.indexOf(q)>=0)s=500+q.length;else if(q.indexOf(w)>=0&&!/^[零一二三四五六七八九十]$/.test(w))s=100+w.length;if(s>best)best=s});return best}
    var hits=list.filter(function(x){return !cat||x.cat===cat}).map(function(x){return [x,q?score(x):1]}).filter(function(p){return p[1]>0}).sort(function(a,b){return b[1]-a[1]}).slice(0,60).map(function(p){return p[0]});
    document.getElementById("drOut").innerHTML=hits.length?hits.map(function(x){return '<div class="dream-item"><h3>'+esc(x.k)+' <span class="small muted">'+esc(x.cat)+'</span></h3><p><b>偏吉</b>'+esc(x.good)+'</p><p><b>提醒</b>'+esc(x.bad)+'</p><p><b>心理</b>'+esc(x.psy)+'</p></div>'}).join(""):'<p class="muted">找不到「'+esc(q)+'」，換個關鍵字試試，例如只輸入一個名詞。</p>'}
  document.getElementById("drQ").addEventListener("input",render);
  el.querySelectorAll("[data-c]").forEach(function(b){b.onclick=function(){cat=cat===b.dataset.c?null:b.dataset.c;el.querySelectorAll("[data-c]").forEach(function(x){x.setAttribute("aria-pressed",x.dataset.c===cat)});render()}});
  render();
}});
})();
