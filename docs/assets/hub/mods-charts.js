/* 命盤類：八字、紫微斗數、西洋星盤、生命靈數、合婚配對、職運羅盤入口 */
(function(){
var C=FT.core, esc=HUB.esc;
var WX_COLOR={木:"#62C6A2",火:"#D9644B",土:"#C9A15A",金:"#E8E2CF",水:"#5B8FE0"};
function editLink(){return '<p class="small muted" style="margin:6px 0 0">'+HUB.profileSummary(HUB.profile())+'　<a href="#/me">修改生辰</a></p>'}

/* ---------- 八字 ---------- */
HUB.register("bazi",{title:"八字排盤",cat:"chart",icon:"八",desc:"四柱、十神、藏干、五行力量、喜用神、大運流年",render:async function(el){
  el.innerHTML=HUB.pageHead("八字排盤","依出生地真太陽時排出四柱八字，列出十神、藏干、納音、十二長生、五行力量、大運與流年。","chart");
  var p=HUB.needProfile(el,"八字排盤需要出生日期、時間與出生地。");if(!p)return;
  var n=await HUB.normalized(p), B=FT.bazi.chart(n), yr=new Date().getFullYear();
  var pill=B.pillars.map(function(x,i){return '<div class="pillar'+(i===2?" day":"")+'"><div class="pos">'+x.label+'</div><div class="god">'+esc(x.ganGod)+'</div><div class="gz">'+(x.unknown?"？":x.gan+'<br>'+x.zhi)+'</div><div class="small muted">'+(x.unknown?"時間不詳":esc(x.hide.join(" ")))+'</div><div class="god">'+(x.unknown?"":esc(x.hideGod.join(" ")))+'</div></div>'}).join("");
  var rows=B.pillars.map(function(x){return '<tr><td>'+x.label+'</td><td>'+(x.unknown?"—":x.gan+x.zhi)+'</td><td>'+(x.unknown?"—":x.ganWx+x.zhiWx)+'</td><td>'+(x.unknown?"—":esc(x.nayin))+'</td><td>'+(x.unknown?"—":esc(x.dishi))+'</td><td>'+(x.unknown?"—":esc(x.xunkong))+'</td></tr>'}).join("");
  var power=B.power.map(function(w){return '<div class="meter-row"><span>'+w.wx+'</span><div class="bar"><i style="width:'+w.pct+'%;background:'+WX_COLOR[w.wx]+'"></i></div><span class="num">'+w.pct+'%</span></div>'}).join("");
  var dy=B.dayun.map(function(x){var now=yr>=x.startYear&&yr<=x.endYear;return '<div class="'+(now?"now":"")+'"><b>'+esc(x.gz)+'</b>'+x.startAge+'–'+x.endAge+' 歲<br><span class="small muted">'+x.startYear+'–'+x.endYear+'</span></div>'}).join("");
  var ln=[];for(var y=yr;y<yr+6;y++)ln.push(FT.bazi.liunian(B,y));
  el.insertAdjacentHTML("beforeend",
    '<section class="panel-box pad"><p class="eyebrow"><span>四柱</span>Four Pillars</p>'+editLink()+'<p class="small muted">'+esc(B.lunarText)+'・屬'+esc(B.animal)+'・'+esc(n.note)+'</p><div class="pillars">'+pill+'</div>'+
    '<div class="tscroll" style="margin-top:10px"><table><thead><tr><th>柱</th><th>干支</th><th>五行</th><th>納音</th><th>十二長生</th><th>旬空</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<div class="mini-kv" style="margin-top:10px"><div><span>命宮</span>'+esc(B.mingGong)+'</div><div><span>身宮</span>'+esc(B.shenGong)+'</div><div><span>胎元</span>'+esc(B.taiYuan)+'</div><div><span>起運</span>'+B.yunStart.y+' 年 '+B.yunStart.m+' 個月後（'+(B.yunStart.forward?"順":"逆")+'行）</div></div></section>'+
    '<div class="grid2"><section class="panel-box pad"><p class="eyebrow"><span>五行</span>Elements</p><h2 style="font-size:18px;margin-bottom:8px">日主'+B.dayMaster+B.dayMasterWx+'，'+(B.strong?"身強":"身弱")+'（同黨 '+B.ratio+'%）</h2>'+power+
      '<p class="read" style="margin:10px 0 0">喜用五行：<b style="color:var(--gold-bright)">'+B.fav.join("、")+'</b>。'+(B.strong?"日主力量足，喜歡能發揮、消耗與約束自己的五行（食傷、財、官殺）。":"日主力量偏弱，喜歡生扶自己的五行（印、比劫）。")+'</p><p class="small muted">採簡化權重（天干 1、地支藏干依本中餘氣、月令加倍），格局與調候未納入，僅供參考。</p></section>'+
    '<section class="panel-box pad"><p class="eyebrow"><span>流年</span>Annual</p><div class="tscroll"><table><thead><tr><th>年</th><th>干支</th><th>十神</th><th>重點</th></tr></thead><tbody>'+
      ln.map(function(x){return '<tr><td>'+x.year+'</td><td>'+esc(x.gz)+'</td><td>'+x.god+(x.fav?' <span class="saved-pill">喜</span>':"")+'</td><td style="white-space:normal">'+esc(FT.bazi.GOD_TEXT[x.god])+(x.dayRel.indexOf("六沖")>=0?"　流年沖日支，生活與感情變動較大。":"")+(x.yearRel.indexOf("六沖")>=0?"　沖太歲。":"")+'</td></tr>'}).join("")+'</tbody></table></div></section></div>'+
    '<section class="panel-box pad"><p class="eyebrow"><span>大運</span>Decades</p><div class="yun">'+dy+'</div><p style="margin:14px 0 0"><a class="btn-line" href="career.html">用八字看職涯：前往職運羅盤</a></p></section>');
}});

/* ---------- 紫微斗數 ---------- */
var ZW={紫微:"帝王星，有主見、重面子，適合掌舵與決策，需要被尊重的舞台。",天機:"智慧星，反應快、善謀略，喜歡變化與學習，容易想太多。",太陽:"光明星，熱情大方、樂於付出，重名聲，適合面向人群。",
  武曲:"財星，務實果斷、重結果，理財與執行力強，感情表達較直接。",天同:"福星，溫和隨緣、重享受，人緣好，需要一點壓力才會積極。",廉貞:"次桃花與囚星，聰明有手腕，愛恨分明，懂規則也敢挑戰規則。",
  天府:"庫星，穩重保守、善守財，有包容力，適合管理資源與團隊。",太陰:"財星與田宅主，細膩溫柔、重家庭與安全感，擅長規劃與累積。",貪狼:"桃花與才藝星，多才多藝、交際廣，慾望強，適合斜槓發展。",
  巨門:"暗星，口才好、觀察力強，擅長研究與辯論，要留意口舌是非。",天相:"印星，公正熱心、善協調，是最好的輔佐者，重外表與禮節。",天梁:"蔭星，有長者風範、愛照顧人，原則性強，常逢凶化吉。",
  七殺:"將星，膽大果敢、不怕挑戰，獨立性強，人生起伏中求突破。",破軍:"耗星，敢破敢立、喜歡創新，適合開創與改革，消耗也大。"};
var LAYOUT={巳:[1,1],午:[1,2],未:[1,3],申:[1,4],辰:[2,1],酉:[2,4],卯:[3,1],戌:[3,4],寅:[4,1],丑:[4,2],子:[4,3],亥:[4,4]};
function hourIndex(hh,noTime){if(noTime)return 6;return hh===23?12:Math.floor((hh+1)/2)}
HUB.register("ziwei",{title:"紫微斗數",cat:"chart",icon:"紫",desc:"十二宮命盤、主星與四化、大限與流年",render:async function(el,params){
  el.innerHTML=HUB.pageHead("紫微斗數","依農曆生辰排出十二宮命盤，看主星、輔星、四化與大限。命盤由開源函式庫 iztro 推算。","chart");
  var p=HUB.needProfile(el,"紫微斗數需要出生日期與時辰。");if(!p)return;
  el.insertAdjacentHTML("beforeend",'<p class="loading" id="zwL">排盤中…</p>');
  var n=await HUB.normalized(p);await HUB.need([HUB.DATA_FILES.iztro]);
  var a=iztro.astro.bySolar(n.y+"-"+n.m+"-"+n.d,hourIndex(n.hh,n.noTime),n.gender,true,"zh-TW");
  var yr=+(params.y||new Date().getFullYear()), h=a.horoscope(yr+"-7-1"), yNames=h.yearly.palaceNames, dNames=h.decadal.palaceNames;
  document.getElementById("zwL").remove();
  var soulIdx=a.palaces.findIndex(function(x){return x.name==="命宮"});
  var cells=a.palaces.map(function(pl,i){
    var g=LAYOUT[pl.earthlyBranch];
    var major=pl.majorStars.map(function(s){return '<span style="color:var(--gold-bright)">'+esc(s.name)+'</span>'+(s.brightness?'<small class="muted">'+esc(s.brightness)+'</small>':"")+(s.mutagen?'<span class="mu '+s.mutagen+'">'+s.mutagen+'</span>':"")}).join(" ")||'<span class="muted" style="font-size:12px">空宮</span>';
    var minor=pl.minorStars.map(function(s){return esc(s.name)+(s.mutagen?'<span class="mu '+s.mutagen+'">'+s.mutagen+'</span>':"")}).join(" ");
    return '<div class="pal'+(i===soulIdx?" hl":"")+'" style="grid-row:'+g[0]+';grid-column:'+g[1]+'"><div class="pn"><span>'+esc(pl.name)+(pl.isBodyPalace?"・身":"")+'</span><span>'+esc(pl.heavenlyStem+pl.earthlyBranch)+'</span></div><div class="st">'+major+'</div><div style="font-size:11.5px;line-height:1.4">'+minor+'</div><div class="muted" style="font-size:11px">'+pl.decadal.range.join("–")+'歲・流年'+esc(yNames[i]||"")+'</div></div>'}).join("");
  cells+='<div class="pal center"><b style="font-family:var(--f-display);font-size:17px;color:var(--gold-bright)">'+esc(a.fiveElementsClass)+'</b><span class="muted">命主 '+esc(a.soul)+'・身主 '+esc(a.body)+'</span><span class="muted">'+esc(a.lunarDate)+' '+esc(a.time)+'</span><span class="muted">'+esc(a.chineseDate)+'</span></div>';
  var soul=a.palaces[soulIdx], soulStars=soul.majorStars.length?soul.majorStars:a.palaces[(soulIdx+6)%12].majorStars;
  var reading=soulStars.map(function(s){return '<p class="read" style="margin:4px 0"><b>'+esc(s.name)+'</b>：'+esc(ZW[s.name]||"")+'</p>'}).join("");
  var keyPal=["命宮","財帛","官祿","夫妻","遷移","疾厄"].map(function(nm){var x=a.palaces.find(function(pp){return pp.name===nm});if(!x)return "";var st=x.majorStars.map(function(s){return s.name+(s.mutagen?"化"+s.mutagen:"")}).join("、")||"空宮（借對宮）";return '<tr><td>'+nm+'</td><td>'+esc(st)+'</td></tr>'}).join("");
  el.insertAdjacentHTML("beforeend",'<div class="toolbar"><a class="btn-line" href="#/ziwei?y='+(yr-1)+'&focus=no">← '+(yr-1)+'</a><b>流年 '+yr+'（'+esc(h.yearly.heavenlyStem+h.yearly.earthlyBranch)+'）・大限在'+esc(dNames[0]?a.palaces[h.decadal.index].name:"")+'</b><a class="btn-line" href="#/ziwei?y='+(yr+1)+'&focus=no">'+(yr+1)+' →</a></div>'+
    '<section class="panel-box pad">'+editLink()+'<div class="palaces" style="margin-top:10px">'+cells+'</div><p class="small muted">金框為命宮。宮位右下為大限歲數與流年宮名。</p></section>'+
    '<div class="grid2"><section class="panel-box pad"><h2 style="font-size:18px">命宮主星'+(soul.majorStars.length?"":"（命宮無主星，借遷移宮）")+'</h2>'+reading+'</section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">重要宮位</h2><div class="tscroll"><table><tbody>'+keyPal+'</tbody></table></div><p class="small muted">四化：祿（順利、得）、權（掌控、強）、科（名聲、貴人）、忌（執著、阻礙）。</p></section></div>');
}});

/* ---------- 星盤 ---------- */
function wheelSVG(R){
  var base=R.asc?R.asc.lon:0, S=FT.astro.SIGNS, cx=230, cy=230, r1=220, r2=186, r3=150;
  function pt(lon,r){var a=(180+(lon-base))*Math.PI/180;return [cx+r*Math.cos(a),cy-r*Math.sin(a)]}
  var s='<svg viewBox="0 0 460 460" role="img" aria-label="本命星盤"><circle cx="230" cy="230" r="'+r1+'" fill="rgba(14,20,42,.6)" stroke="var(--gold)"/><circle cx="230" cy="230" r="'+r2+'" fill="none" stroke="var(--line-gold)"/><circle cx="230" cy="230" r="'+r3+'" fill="none" stroke="var(--line)"/>';
  for(var i=0;i<12;i++){var a=pt(i*30,r1),b=pt(i*30,r2),m=pt(i*30+15,(r1+r2)/2);
    s+='<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="var(--line-gold)"/><text x="'+m[0].toFixed(1)+'" y="'+(m[1]+6).toFixed(1)+'" text-anchor="middle" font-size="17" fill="var(--gold)">'+S[i].s+'</text>'}
  if(R.asc){for(var hI=0;hI<12;hI++){var hl=Math.floor(R.asc.lon/30)*30+hI*30, p1=pt(hl,r2), p2=pt(hl,40), hm=pt(hl+15,r3-14);
    s+='<line x1="'+p1[0].toFixed(1)+'" y1="'+p1[1].toFixed(1)+'" x2="'+p2[0].toFixed(1)+'" y2="'+p2[1].toFixed(1)+'" stroke="var(--line)" stroke-dasharray="2 4"/><text x="'+hm[0].toFixed(1)+'" y="'+(hm[1]+4).toFixed(1)+'" text-anchor="middle" font-size="11" fill="var(--faint)">'+(hI+1)+'</text>'}
    var A1=pt(R.asc.lon,r1+6),A2=pt(R.asc.lon+180,r1+6),M1=pt(R.mc.lon,r1+6),M2=pt(R.mc.lon+180,r1+6);
    s+='<line x1="'+A1[0]+'" y1="'+A1[1]+'" x2="'+A2[0]+'" y2="'+A2[1]+'" stroke="var(--gold-bright)" stroke-width="1.2"/><line x1="'+M1[0]+'" y1="'+M1[1]+'" x2="'+M2[0]+'" y2="'+M2[1]+'" stroke="var(--gold-bright)" stroke-width=".8" stroke-dasharray="4 3"/>'}
  var placed=[];
  R.planets.forEach(function(p){var lon=p.lon;placed.forEach(function(q){if(Math.abs(((lon-q+540)%360)-180)<6)lon+=7});placed.push(lon);
    var a=pt(lon,r3-30), b=pt(p.lon,r2);
    s+='<line x1="'+b[0].toFixed(1)+'" y1="'+b[1].toFixed(1)+'" x2="'+pt(p.lon,r2-8)[0].toFixed(1)+'" y2="'+pt(p.lon,r2-8)[1].toFixed(1)+'" stroke="var(--gold-bright)"/><text x="'+a[0].toFixed(1)+'" y="'+(a[1]+6).toFixed(1)+'" text-anchor="middle" font-size="18" fill="var(--ink)">'+p.sym+'</text>'});
  var idx={};R.planets.forEach(function(p){idx[p.name]=p});
  R.aspects.filter(function(x){return x.type!=="合相"}).slice(0,16).forEach(function(x){var a=pt(idx[x.a].lon,40),b=pt(idx[x.b].lon,40);
    var col=x.tone==="張力"||x.tone==="拉扯"?"var(--cinnabar)":"var(--jade)";
    s+='<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="'+col+'" stroke-opacity=".55"/>'});
  return s+'<circle cx="230" cy="230" r="40" fill="none" stroke="var(--line)"/></svg>';
}
function deg(x){var d=Math.floor(x), m=Math.round((x-d)*60);if(m===60){d++;m=0}return d+"°"+C.pad2(m)+"′"}
HUB.register("astro",{title:"西洋星盤",cat:"chart",icon:"☉︎",desc:"本命盤、上升星座、行星落宮與相位",render:async function(el){
  el.innerHTML=HUB.pageHead("西洋星盤","以出生地經緯度與時間計算行星位置、上升與天頂，宮位採整宮制。行星位置由 astronomy-engine 計算。","chart");
  var p=HUB.needProfile(el,"星盤需要出生日期、時間與出生地。");if(!p)return;
  var n=await HUB.normalized(p);await HUB.need([HUB.DATA_FILES.astronomy]);
  var R=FT.astro.natal(n), sun=R.planets[0], moon=R.planets[1];
  var big='<div class="kv"><div><span class="lab">太陽</span><b>'+sun.sign.s+" "+sun.sign.n+'</b></div><div><span class="lab">月亮</span><b>'+moon.sign.s+" "+moon.sign.n+'</b></div><div><span class="lab">上升</span><b>'+(R.asc?R.asc.sign.s+" "+R.asc.sign.n:"時間不詳")+'</b></div><div><span class="lab">天頂</span><b>'+(R.mc?R.mc.sign.s+" "+R.mc.sign.n:"—")+'</b></div></div>';
  var table='<div class="tscroll"><table><thead><tr><th>行星</th><th>星座</th><th>度數</th><th>宮位</th></tr></thead><tbody>'+R.planets.map(function(x){return '<tr><td>'+x.sym+' '+x.name+(x.retro?' <span class="small" style="color:var(--cinnabar)">逆</span>':"")+'</td><td>'+x.sign.n+'</td><td class="num">'+deg(x.deg)+'</td><td>'+(x.house||"—")+'</td></tr>'}).join("")+'</tbody></table></div>';
  var el2=Object.keys(R.elements).map(function(k){return '<div class="meter-row"><span>'+k+'象</span><div class="bar"><i style="width:'+Math.round(R.elements[k]/14*100)+'%;background:var(--gold)"></i></div><span class="num">'+R.elements[k]+'</span></div>'}).join("");
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad">'+editLink()+'<div class="grid2" style="margin-top:12px;align-items:start"><div class="wheel">'+wheelSVG(R)+'</div><div>'+big+table+'</div></div></section>'+
    '<div class="grid2"><section class="panel-box pad"><h2 style="font-size:18px;margin-bottom:8px">行星解讀</h2>'+R.planets.map(function(x){return '<p class="read" style="margin:6px 0;font-size:15px">'+esc(FT.astro.describe(x))+'</p>'}).join("")+(R.asc?'<p class="read" style="margin:6px 0;font-size:15px">上升'+R.asc.sign.n+'：別人第一眼看到的你，帶有'+R.asc.sign.kw+'的氣質。</p>':"")+'</section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px;margin-bottom:8px">元素平衡</h2>'+el2+'<h2 style="font-size:18px;margin:14px 0 8px">主要相位</h2><div class="tscroll"><table><tbody>'+R.aspects.slice(0,14).map(function(x){return '<tr><td>'+x.a+' '+x.type+' '+x.b+'</td><td>'+x.tone+'</td><td class="num">'+x.orb+'°</td></tr>'}).join("")+'</tbody></table></div><p class="small muted">紅線為四分、對分相（張力），綠線為三分、六分相（和諧）。</p></section></div>');
}});

/* ---------- 生命靈數 ---------- */
HUB.register("numerology",{title:"生命靈數",cat:"chart",icon:"數",desc:"生命靈數、生日數、九宮連線與個人流年",render:function(el){
  el.innerHTML=HUB.pageHead("生命靈數","把出生年月日的數字相加，得到代表天賦與課題的生命靈數，再看九宮格的連線與缺數。","chart");
  var p=HUB.needProfile(el,"生命靈數只需要國曆生日。");if(!p)return;
  var R=FT.numbers.lifePath(p.date), yr=new Date().getFullYear();
  var grid=[[1,4,7],[2,5,8],[3,6,9]];
  var cells='<div style="display:grid;grid-template-columns:repeat(3,64px);gap:6px;margin:10px 0">'+[3,6,9,2,5,8,1,4,7].map(function(d){var c=R.counts[d]||0;return '<div style="height:64px;border:1px solid '+(c?"var(--gold)":"var(--line)")+';border-radius:3px;display:grid;place-items:center;font-family:var(--f-display);font-size:20px;'+(c?"color:var(--gold-bright);background:var(--gold-soft)":"color:var(--faint)")+'">'+(c?String(d).repeat(Math.min(c,3)):d)+'</div>'}).join("")+'</div>';
  var LINES=[[1,2,3,"藝術線：重感受與美感"],[4,5,6,"組織線：重秩序與規劃"],[7,8,9,"權力線：重成就與影響力"],[1,4,7,"物質線：務實、重安全感"],[2,5,8,"感情線：重人情與關係"],[3,6,9,"智慧線：重思考與創意"],[1,5,9,"事業線：有毅力、目標明確"],[3,5,7,"人緣線：人際關係好"]];
  var lines=LINES.filter(function(l){return R.counts[l[0]]&&R.counts[l[1]]&&R.counts[l[2]]}).map(function(l){return '<li>'+l[0]+'-'+l[1]+'-'+l[2]+' '+l[3]+'</li>'});
  var py=[];for(var y=yr;y<yr+5;y++){var n=FT.numbers.personalYear(p.date,y);py.push('<tr><td>'+y+'</td><td class="num">'+n+'</td><td>'+esc(FT.numbers.PY[n])+'</td></tr>')}
  el.insertAdjacentHTML("beforeend",'<div class="grid2"><section class="panel-box pad"><div class="big-score"><b>'+R.life+'</b><span>生命靈數</span></div><p class="read">'+esc(R.lifeText)+'</p><div class="mini-kv"><div><span>生日數</span>'+R.birthday+'</div><div><span>態度數</span>'+R.attitude+'</div><div><span>缺數</span>'+(R.missing.join("、")||"無")+'</div></div></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">九宮格</h2>'+cells+(lines.length?'<ul class="notes">'+lines.join("")+'</ul>':'<p class="small muted">沒有完整連線，代表各方面能量分散，可以從缺數補強。</p>')+'</section></div>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">個人流年</h2><div class="tscroll"><table><tbody>'+py.join("")+'</tbody></table></div></section>');
}});

/* ---------- 合婚配對 ---------- */
HUB.register("match",{title:"合婚配對",cat:"life",icon:"緣",desc:"八字合婚、生肖、星座，看兩人的緣分與相處",render:async function(el,params){
  el.innerHTML=HUB.pageHead("合婚配對","合參八字（日主、夫妻宮、五行互補）、生肖沖合與星座元素，看兩人的契合度與相處提醒。","life");
  var me=HUB.needProfile(el,"合婚需要你自己的生辰。");if(!me)return;
  var list=HUB.others(), F=HUB.birthForm(list[+params.o]||{gender:me.gender==="男"?"女":"男"},{title:"對方的生辰",nick:true,submit:"開始配對",name:false});
  el.insertAdjacentHTML("beforeend",'<section class="panel-box pad">'+(list.length?'<div class="toolbar"><span class="small muted">從親友名單選：</span>'+list.map(function(o,i){return '<a class="btn-line" href="#/match?o='+i+'&focus=no">'+esc(o.nick||o.date)+'</a>'}).join("")+'</div>':"")+F.html+'<label class="check"><input type="checkbox" id="mSave" checked>存到這台裝置的親友名單</label></section><section id="mOut" class="result"></section>');
  HUB.bindBirthForm(F.id,async function(o,st){
    st.textContent="計算中…";
    if(document.getElementById("mSave").checked){var l=HUB.others().filter(function(x){return !(x.date===o.date&&x.nick===o.nick)});l.unshift(o);HUB.saveOthers(l)}
    var A=FT.bazi.chart(await HUB.normalized(me)), B=FT.bazi.chart(await HUB.normalized(o)), M=FT.bazi.match(A,B);
    var qa=HUB.quick(me), qb=HUB.quick(o), S=FT.astro.signMatch(qa.sign,qb.sign);
    var total=Math.round(M.score*0.7+S.score*0.3);
    st.textContent="";
    document.getElementById("mOut").innerHTML='<section class="panel-box pad"><div class="vs"><div><b style="font-family:var(--f-display);font-size:18px">你</b><p class="small muted" style="margin:2px 0">'+A.pillars.map(function(x){return x.gan+x.zhi}).join(" ")+'・屬'+A.animal+'・'+qa.sign.n+'</p></div><div class="mid">♥</div><div><b style="font-family:var(--f-display);font-size:18px">'+esc(o.nick||"對方")+'</b><p class="small muted" style="margin:2px 0">'+B.pillars.map(function(x){return x.gan+x.zhi}).join(" ")+'・屬'+B.animal+'・'+qb.sign.n+'</p></div></div>'+
      HUB.scoreRing(total,'<b>綜合契合度</b><p class="small muted" style="margin:2px 0">八字 '+M.score+' 分（佔七成）・星座 '+S.score+' 分（佔三成）</p>')+
      '<div class="tscroll" style="margin-top:12px"><table><thead><tr><th>項目</th><th>加減</th><th>說明</th></tr></thead><tbody>'+M.items.map(function(x){return '<tr><td>'+x.name+'</td><td class="num" style="color:'+(x.delta>0?"var(--jade)":x.delta<0?"var(--cinnabar)":"var(--muted)")+'">'+(x.delta>0?"+":"")+x.delta+'</td><td style="white-space:normal">'+esc(x.text)+'</td></tr>'}).join("")+
      '<tr><td>星座</td><td class="num">'+S.score+'</td><td style="white-space:normal">'+esc(S.a+"×"+S.b+"（"+S.elements+"）："+S.text)+'</td></tr></tbody></table></div><p class="small muted">合婚分數是相處傾向的參考，關係好壞取決於兩人的經營，不需要因分數高低做決定。</p></section>';
  });
}});

HUB.register("career",{title:"職運羅盤",cat:"chart",icon:"職",desc:"職涯深度報告：轉職升遷時機、十派交叉比對、offer 比較",href:"career.html",render:function(){location.href="career.html"}});
})();
