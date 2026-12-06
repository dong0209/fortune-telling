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

/* ---------- 風水羅盤（第二期：九種盤、兼向、真北、疊地圖／平面圖、存圖） ---------- */
var FS_KEY="wanxiang.fengshui";
var COL={gold:"#D9B56A",bright:"#F1D58E",ink:"#ECE6D6",muted:"#8F97B5",faint:"#5D6688",line:"#3A4778",jade:"#62C6A2",cin:"#E0644B",bg:"#0E142A"};
var FONT="'Noto Serif TC','PMingLiU','Songti TC','Microsoft JhengHei',serif";
var LAYERS=[["xiantian","先天八卦"],["houtian","後天八卦"],["mountains","二十四山"],["flying","玄空飛星"],["bazhai","八宅遊星"],["longmen","龍門八局"],["changsheng","十二長生"],["xiu28","二十八宿"],["gua64","六十四卦"]];
var THICK={xiantian:36,houtian:36,mountains:32,flying:52,bazhai:28,longmen:30,changsheng:36,xiu28:26,gua64:46};
var PLATES={
  basic:{n:"基本盤",layers:["houtian","mountains"],d:"後天八卦配二十四山，是所有羅盤的基礎：先看房子坐哪一山、向哪一山。"},
  xuankong:{n:"玄空飛星",layers:["houtian","mountains","flying"],d:"依建造或入住的元運與坐向，排出運盤、山盤（管人丁健康）、向盤（管財運），看當運旺星飛到哪裡。"},
  longmen:{n:"龍門八局",layers:["houtian","mountains","longmen"],d:"以坐山卦推出先天、後天、賓客、天劫地刑等八個水位，看來水去水是否得位。"},
  bazhai:{n:"八宅",layers:["houtian","mountains","bazhai"],d:"以坐山定宅卦，分東四宅、西四宅，八個方位各有一顆遊星（生氣、天醫、延年、伏位為吉）。"},
  changsheng:{n:"十二長生（水法）",layers:["mountains","changsheng"],d:"三合派水法：依局排出長生到養十二位，傳統上來水宜在生旺方，去水宜在墓絕方。"},
  xiantian:{n:"先天八卦",layers:["xiantian","mountains"],d:"伏羲先天八卦：乾南坤北、離東坎西，講天地陰陽的對待，常用來論山水的來龍與配卦。"},
  houtian:{n:"後天八卦",layers:["houtian","mountains"],d:"文王後天八卦：離南坎北、震東兌西，是實際方位與八宅、飛星使用的卦位。"},
  xiu28:{n:"二十八宿",layers:["mountains","xiu28"],d:"把天上二十八宿配到地平方位。此處以虛、房、星、昴分居子卯午酉、其餘均分的簡化畫法；實體羅盤多用不等寬的宿度。"},
  gua64:{n:"六十四卦",layers:["mountains","gua64"],d:"伏羲先天六十四卦圓圖：乾、姤夾正南，坤、復夾正北，每卦 5.625°，可作為分金與玄空大卦的參考。"}
};
var PATTERN_TEXT={旺山旺向:"當運的山星到坐、向星到向，人丁與財運都得位，是飛星最理想的格局。",上山下水:"當運山星跑到向首、向星跑到坐後，傳統視為丁財兩失，需要靠外在山水或布局補救。",
  雙星到向:"當運的山星與向星都飛到向首，旺財；若向首外面開闊又有靠山般的高物則更好，坐後宜穩。",雙星到坐:"當運的山星與向星都飛到坐山，旺丁；若屋後有水或開闊空間可收財氣。"};
var CS_TEXT={長生:"生氣初起，來水最喜",沐浴:"桃花、變動之位",冠帶:"成長漸旺，來水吉",臨官:"旺氣將至，來水吉",帝旺:"最旺之位，來水大吉",衰:"氣勢轉弱",病:"氣弱，不宜來水",死:"氣盡，宜去水",墓:"收藏之位，宜作水口",絕:"氣絕，宜去水",胎:"氣將復生",養:"蓄養之位"};
function loadFS(){var s=null;try{s=JSON.parse(localStorage.getItem(FS_KEY))}catch(e){}
  return Object.assign({plate:"basic",layers:null,north:"mag",decl:0,declCustom:-4.5,period:F.periodOf(new Date().getFullYear()),replace:"auto",juMode:"face",ju:"水",water:"辰",deg:180,mode:"compass",opacity:0.75,jian:3},s||{})}
function saveFS(s){localStorage.setItem(FS_KEY,JSON.stringify(s))}
if(typeof CASES!=="undefined"&&CASES.registerExport)CASES.registerExport(FS_KEY);
function pt(r,a){var t=a*Math.PI/180;return [(r*Math.sin(t)).toFixed(2),(-r*Math.cos(t)).toFixed(2)]}
function radial(a,r0,r1,col,w){var p=pt(r0,a),q=pt(r1,a);return '<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+(col||COL.line)+'" stroke-width="'+(w||1)+'"/>'}
function txt(a,r,str,fs,col,weight){return '<text transform="rotate('+a.toFixed(3)+')" x="0" y="'+(-r+fs*0.36).toFixed(2)+'" text-anchor="middle" font-size="'+fs.toFixed(1)+'" fill="'+col+'"'+(weight?' font-weight="'+weight+'"':"")+'>'+esc(str)+'</text>'}
function ringSVG(k,r0,r1,ctx){
  var t=r1-r0, rm=(r0+r1)/2, s='<circle r="'+r1.toFixed(2)+'" fill="none" stroke="'+COL.gold+'" stroke-opacity=".55"/>';
  if(k==="flying"){var X=ctx.xk;F.PAL_ORDER.forEach(function(p,i){var a=i*45;s+=radial(a+22.5,r0,r1,COL.line);
      var fs=Math.min(17,t*0.36), hiM=X.mountain[p]===X.period, hiW=X.water[p]===X.period;
      s+=txt(a-7,r1-t*0.3,String(X.mountain[p]),fs,hiM?COL.bright:COL.ink,hiM?700:0)+txt(a+7,r1-t*0.3,String(X.water[p]),fs,hiW?COL.jade:COL.ink,hiW?700:0)+txt(a,r0+t*0.3,String(X.yun[p]),fs*0.8,COL.muted)});
    return s}
  var segs=F.ring(k,ctx);
  segs.forEach(function(g){
    s+=radial(g.center-g.width/2,r0,r1,COL.line);
    var col=COL.ink, fs=Math.min(16,t*0.5);
    if(k==="mountains"){col=g.kind==="gua"?COL.bright:g.kind==="zhi"?COL.ink:COL.gold;s+=txt(g.center,rm,g.label,fs,col,g.kind==="gua"?700:0)}
    else if(k==="xiantian"||k==="houtian"){s+=txt(g.center,r1-t*0.3,g.sym,Math.min(18,t*0.42),COL.gold)+txt(g.center,r0+t*0.3,g.label,Math.min(15,t*0.36),COL.bright,700)}
    else if(k==="bazhai"){s+=txt(g.center,rm,g.label,Math.min(14,t*0.5),g.good?COL.jade:COL.cin)}
    else if(k==="longmen"){s+=txt(g.center,rm,g.label,Math.min(12,t*0.42),g.label==="坐山"?COL.bright:COL.ink)}
    else if(k==="changsheng"){s+=txt(g.center,r1-t*0.32,g.label,Math.min(14,t*0.38),g.good?COL.jade:COL.ink)+txt(g.center,r0+t*0.26,g.sub,Math.min(10,t*0.26),COL.muted)}
    else if(k==="xiu28"){s+=txt(g.center,rm,g.label,Math.min(13,t*0.5),g.luck==="吉"?COL.jade:COL.cin)}
    else if(k==="gua64"){var ch=g.label.split(""), f2=Math.min(9.5,t/(ch.length+0.6));ch.forEach(function(c,j){s+=txt(g.center,r1-f2*0.9-j*f2*1.05,c,f2,COL.ink)})}
  });
  return s;
}
/* 某方位角落在哪一格（六十四卦、二十八宿） */
function hitSeg(k,deg){var L=F.ring(k);for(var i=0;i<L.length;i++){var d=Math.abs(((deg-L[i].center+540)%360)-180);if(d<=L[i].width/2)return L[i]}return null}
function compassSVG(layers,ctx){
  var R=300, inner=42, deg=16, order=LAYERS.map(function(x){return x[0]}).filter(function(k){return layers.indexOf(k)>=0});
  var need=order.reduce(function(a,k){return a+THICK[k]},0), room=R-deg-inner, sc=need>room?room/need:1, r=inner;
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-310 -310 620 620" width="620" height="620" font-family="'+FONT+'"><g id="fsDial" transform="rotate('+(-(ctx.rot||0))+')">'+
    '<circle r="'+R+'" fill="'+COL.bg+'" fill-opacity=".88" stroke="'+COL.gold+'" stroke-width="2.5"/>';
  if(need<room)inner=inner+(room-need)*0.35, r=inner;
  order.forEach(function(k){var t=THICK[k]*sc;s+=ringSVG(k,r,r+t,ctx);r+=t});
  /* 外圈刻度 */
  for(var a=0;a<360;a+=5){var L=a%15===0?9:a%45===0?12:5;s+=radial(a,R-L,R,a%15===0?COL.gold:COL.faint,a%45===0?1.6:1)}
  [["北",0],["東",90],["南",180],["西",270]].forEach(function(x){s+=txt(x[1],R-deg+3,x[0],11,x[0]==="北"?COL.cin:COL.muted,700)});
  s+='<circle r="'+inner.toFixed(1)+'" fill="'+COL.bg+'" stroke="'+COL.gold+'"/>';
  if(order.indexOf("flying")>=0){var X=ctx.xk;s+='<text x="-10" y="-4" text-anchor="middle" font-size="17" fill="'+COL.ink+'">'+X.mountain[5]+'</text><text x="10" y="-4" text-anchor="middle" font-size="17" fill="'+COL.ink+'">'+X.water[5]+'</text><text y="18" text-anchor="middle" font-size="14" fill="'+COL.muted+'">'+X.yun[5]+'</text>'}
  else s+='<text y="6" text-anchor="middle" font-size="16" fill="'+COL.bright+'">天池</text>';
  /* 向線（紅）與坐線（虛線） */
  var f=pt(R-2,ctx.face), b=pt(R-2,ctx.face+180);
  s+='<g id="fsFace"><line x1="0" y1="0" x2="'+f[0]+'" y2="'+f[1]+'" stroke="'+COL.cin+'" stroke-width="2.2"/><line x1="0" y1="0" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+COL.cin+'" stroke-width="1.4" stroke-dasharray="6 5"/><circle r="4" fill="'+COL.cin+'"/></g>';
  return s+'</g></svg>';
}
/* ---------- 地圖（OpenStreetMap 圖磚） ---------- */
function MapView(box,lat,lon,z,onFail){
  var self=this, T=256;this.z=z||18;
  function world(la,lo,zz){var n=Math.pow(2,zz)*T, s=Math.sin(la*Math.PI/180);return [(lo+180)/360*n,(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n]}
  var c=world(lat,lon,this.z);this.cx=c[0];this.cy=c[1];
  var layer=document.createElement("div");layer.className="fs-tiles";box.appendChild(layer);
  var tiles={};this.tiles=tiles;
  this.render=function(){
    var w=box.clientWidth, h=box.clientHeight, n=Math.pow(2,self.z), x0=Math.floor((self.cx-w/2)/T), x1=Math.floor((self.cx+w/2)/T), y0=Math.floor((self.cy-h/2)/T), y1=Math.floor((self.cy+h/2)/T), keep={};
    for(var x=x0;x<=x1;x++)for(var y=y0;y<=y1;y++){if(y<0||y>=n)continue;
      var xx=((x%n)+n)%n, key=self.z+"/"+xx+"/"+y+"@"+x;keep[key]=1;
      var im=tiles[key];
      if(!im){im=new Image();im.crossOrigin="anonymous";im.alt="";im.draggable=false;im.onerror=function(){onFail&&onFail()};im.src="https://tile.openstreetmap.org/"+self.z+"/"+xx+"/"+y+".png";tiles[key]=im;layer.appendChild(im)}
      im.style.left=Math.round(x*T-self.cx+w/2)+"px";im.style.top=Math.round(y*T-self.cy+h/2)+"px";im.dataset.x=x*T-self.cx+w/2;im.dataset.y=y*T-self.cy+h/2;
    }
    Object.keys(tiles).forEach(function(k){if(!keep[k]){tiles[k].remove();delete tiles[k]}});
  };
  this.zoom=function(dz){var nz=Math.max(3,Math.min(19,self.z+dz));if(nz===self.z)return;var f=Math.pow(2,nz-self.z);self.cx*=f;self.cy*=f;self.z=nz;self.render()};
  this.pan=function(dx,dy){self.cx-=dx;self.cy-=dy;self.render()};
  this.destroy=function(){layer.remove()};
  this.render();
}
/* ---------- 平面圖 ---------- */
function PlanView(canvas){
  var self=this;this.img=null;this.T={x:0,y:0};this.A={x:0,y:0};this.rot=0;this.scale=1;
  this.draw=function(ctx,W,H,k){k=k||1;ctx.save();ctx.fillStyle="#1a2140";ctx.fillRect(0,0,W,H);
    if(self.img){ctx.translate(W/2+self.T.x*k,H/2+self.T.y*k);ctx.rotate(self.rot*Math.PI/180);ctx.scale(self.scale*k,self.scale*k);ctx.drawImage(self.img,-self.A.x,-self.A.y)}
    ctx.restore()};
  this.render=function(){var dpr=window.devicePixelRatio||1, W=canvas.clientWidth, H=canvas.clientHeight;canvas.width=W*dpr;canvas.height=H*dpr;var ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);self.draw(ctx,W,H)};
  this.fit=function(){if(!self.img)return;var W=canvas.clientWidth, H=canvas.clientHeight;self.scale=Math.min(W/self.img.width,H/self.img.height)*0.9;self.A={x:self.img.width/2,y:self.img.height/2};self.T={x:0,y:0}};
  /* 點選的螢幕位置設為屋子中心：之後旋轉、縮放都繞著這一點 */
  this.markCenter=function(qx,qy){var W=canvas.clientWidth, H=canvas.clientHeight, dx=qx-W/2-self.T.x, dy=qy-H/2-self.T.y, r=-self.rot*Math.PI/180;
    self.A={x:self.A.x+(dx*Math.cos(r)-dy*Math.sin(r))/self.scale,y:self.A.y+(dx*Math.sin(r)+dy*Math.cos(r))/self.scale};self.T={x:0,y:0};self.render()};
}
function bindDrag(el,onMove,onTap){
  var last=null, moved=0, pts={}, pinch=null;
  el.addEventListener("pointerdown",function(e){if(e.target.closest&&e.target.closest("button,a,input,label,select"))return;el.setPointerCapture(e.pointerId);pts[e.pointerId]=[e.clientX,e.clientY];last=[e.clientX,e.clientY];moved=0});
  el.addEventListener("pointermove",function(e){if(!pts[e.pointerId])return;pts[e.pointerId]=[e.clientX,e.clientY];
    var ids=Object.keys(pts);
    if(ids.length===2){var a=pts[ids[0]],b=pts[ids[1]],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)onMove(0,0,d/pinch);pinch=d;moved=99;return}
    if(!last)return;var dx=e.clientX-last[0], dy=e.clientY-last[1];moved+=Math.abs(dx)+Math.abs(dy);last=[e.clientX,e.clientY];onMove(dx,dy,1)});
  function up(e){delete pts[e.pointerId];if(Object.keys(pts).length<2)pinch=null;if(!Object.keys(pts).length){if(moved<5&&onTap){var r=el.getBoundingClientRect();onTap(e.clientX-r.left,e.clientY-r.top)}last=null}}
  el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
}

HUB.register("fengshui",{title:"風水羅盤",cat:"life",icon:"羅",desc:"手機測向、兼向、九種盤（飛星、八宅、龍門…），可疊地圖或平面圖",isNew:true,render:function(el,params){
  var S=loadFS(), subj=(typeof CASES!=="undefined"&&CASES.subject)?CASES.subject(params):HUB.profile(), q=HUB.quick(subj);
  if(!PLATES[S.plate])S.plate="basic";
  var layers=S.layers||PLATES[S.plate].layers.slice();
  el.innerHTML=HUB.pageHead("風水羅盤","手機平放、頂端朝向房子的「向」（大門或主要採光面），就能讀出坐山向首與兼向。可切換九種盤、疊在地圖或房屋平面圖上，並存成圖片。","life")+
    '<section class="panel-box pad"><div class="fs-top">'+
      '<div class="field"><label for="fsPlate">盤種</label><select id="fsPlate">'+Object.keys(PLATES).map(function(k){return '<option value="'+k+'"'+(k===S.plate?" selected":"")+'>'+PLATES[k].n+'</option>'}).join("")+'</select></div>'+
      '<div class="field"><span class="lab">顯示</span><div class="seg" id="fsMode">'+[["compass","羅盤"],["map","疊地圖"],["plan","平面圖"]].map(function(m){return '<label><input type="radio" name="fsMode" value="'+m[0]+'"'+(S.mode===m[0]?" checked":"")+'>'+m[1]+'</label>'}).join("")+'</div></div>'+
      '<div class="field"><span class="lab">北方基準</span><div class="seg">'+[["mag","磁北"],["true","真北"]].map(function(m){return '<label><input type="radio" name="fsNorth" value="'+m[0]+'"'+(S.north===m[0]?" checked":"")+'>'+m[1]+'</label>'}).join("")+'</div></div>'+
      '<div class="field" id="fsDeclBox"'+(S.north==="true"?"":" hidden")+'><label for="fsDecl">磁偏角（約略值）</label><select id="fsDecl">'+F.DECLINATION.map(function(d,i){return '<option value="'+i+'"'+(+S.decl===i?" selected":"")+'>'+d[0]+' '+(d[1]>0?"+":"")+d[1]+'°</option>'}).join("")+'<option value="custom"'+(S.decl==="custom"?" selected":"")+'>自行輸入</option></select><input type="number" id="fsDeclC" step="0.1" min="-30" max="30" value="'+S.declCustom+'"'+(S.decl==="custom"?"":" hidden")+' aria-label="磁偏角（東偏為正）"></div>'+
    '</div>'+
    '<details class="fs-layers"><summary class="small">自選要顯示的圈層</summary><div class="chips">'+LAYERS.map(function(l){return '<label class="check"><input type="checkbox" data-layer="'+l[0]+'"'+(layers.indexOf(l[0])>=0?" checked":"")+'>'+l[1]+'</label>'}).join("")+'</div></details>'+
    '<div class="compass-wrap fs-wrap"><div>'+
      '<div class="fs-stage" id="fsStage"><div class="fs-bg" id="fsBg"></div><canvas id="fsPlan" class="fs-plan" hidden></canvas><div class="fs-dial" id="fsDialBox"></div>'+
        '<div class="fs-zoom" id="fsZoom" hidden><button class="btn-line" data-z="1" aria-label="放大">＋</button><button class="btn-line" data-z="-1" aria-label="縮小">－</button></div>'+
        '<span class="fs-attr" id="fsAttr" hidden>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors</span></div>'+
      '<p class="fs-read"><b id="fsRead">—</b></p><p class="small muted" id="fsMsg" style="text-align:center;margin:2px 0 8px">按「啟用羅盤」讀取手機方向；桌機可用下方滑桿或直接輸入角度。</p>'+
      '<div class="toolbar" style="justify-content:center"><button class="btn-gold" id="fsOn">啟用羅盤</button><button class="btn-line" id="fsLock">鎖定讀數</button><button class="btn-line" id="fsSave">存成圖片</button></div>'+
      '<div class="field"><label for="fsDeg">羅盤讀數（向首方位角，0＝北，順時針）</label><div class="fs-degrow"><input type="range" id="fsDeg" min="0" max="359.5" step="0.5" value="'+S.deg+'"><input type="number" id="fsDegN" min="0" max="359.9" step="0.1" value="'+S.deg+'" aria-label="角度"></div></div>'+
      '<div id="fsModeCtl"></div>'+
    '</div><div id="fsInfo"></div></div></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">怎麼看坐向與兼向</h2><p class="read" style="margin:0">二十四山每山 15°。讀數落在一山中線左右 4.5° 內是「正向」，氣最純；離分界不到 3° 叫「兼向」，例如「子山午向兼癸丁」，表示偏向鄰山，飛星派此時多改用替卦。剛好壓在兩山分界上叫「騎線」，同一卦內為小空亡，跨到另一卦為大空亡（出卦），傳統上都盡量避開。</p>'+
    '<p class="small muted">手機磁力計會受鋼筋、電器、磁鐵干擾，請在屋外或遠離金屬處多量幾次取平均；重要判斷以實體羅盤複核。傳統羅盤以磁針為準（磁北），對照地圖時可改用真北。磁偏角為約略值。</p></section>';
  var $=function(id){return document.getElementById(id)};
  var stage=$("fsStage"), dialBox=$("fsDialBox"), info=$("fsInfo"), read=$("fsRead"), slider=$("fsDeg"), num=$("fsDegN"), msg=$("fsMsg");
  var cur=+S.deg, locked=false, sig="", drawnFace=0, mapv=null, plan=new PlanView($("fsPlan")), planMark=false, raf=0;
  function decl(){return S.decl==="custom"?(+S.declCustom||0):F.DECLINATION[+S.decl||0][1]}
  function faceDeg(){return S.north==="true"?F.toTrue(cur,decl()):cur}
  function xkFor(O){var rep=S.replace==="on"||(S.replace==="auto"&&!!O.jian);return F.xuankong(S.period,O.sitIndex,{replace:rep})}
  function juFor(O){if(S.juMode==="manual")return S.ju;if(S.juMode==="water")return F.KU_JU[S.water]||"水";return F.wxOfMountain(S.juMode==="sit"?O.sit:O.face)||"水"}
  function ctxFor(O){return {sitIndex:O.sitIndex,xk:xkFor(O),ju:juFor(O),face:O.faceDeg,rot:S.mode==="compass"?O.faceDeg:(S.mode==="map"&&S.north==="mag"?-decl():0)}}
  function segAt(d){return S.plate==="gua64"||S.plate==="xiu28"?((hitSeg(S.plate,d)||{}).label||""):""}
  function draw(){
    raf=0;var O=F.orient(faceDeg(),{jian:S.jian}), C2=ctxFor(O);
    /* 盤面或解說內容有變才重畫；否則只轉動盤面與向線 */
    var s=S.plate+"|"+layers.join(",")+"|"+O.sitIndex+"|"+!!O.jian+"|"+(O.jian?O.jian.face:"")+"|"+O.kong+"|"+S.period+"|"+S.replace+"|"+C2.ju+"|"+S.mode+"|"+S.north+"|"+decl()+"|"+segAt(O.faceDeg);
    if(s!==sig){sig=s;drawnFace=O.faceDeg;dialBox.innerHTML=compassSVG(layers,C2);renderInfo(O,C2)}
    else{var g=dialBox.querySelector("#fsDial"), f=dialBox.querySelector("#fsFace");if(g)g.setAttribute("transform","rotate("+(-C2.rot)+")");if(f)f.setAttribute("transform","rotate("+(O.faceDeg-drawnFace)+")")}
    read.textContent=(S.north==="true"?"真北 ":"磁北 ")+O.faceDeg.toFixed(1)+"°　"+O.label+(O.kong?"（"+O.kong+"）":"");
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
  function setDeg(d,fromInput){cur=((d%360)+360)%360;if(fromInput!=="slider")slider.value=cur;if(fromInput!=="num")num.value=cur.toFixed(1);schedule()}
  function persist(){S.deg=cur;saveFS(S)}
  function personHTML(){return q?"":'<div class="profile-cta" style="margin:8px 0"><span>輸入生日，就能看你自己的命卦吉方。</span><a class="btn-line" href="#/me">輸入生辰</a></div>'}
  function caseSel(){if(typeof CASES==="undefined"||!CASES.list)return "";var L=CASES.list();if(!L.length)return "";
    return '<div class="field"><label for="fsCase">命卦對象</label><select id="fsCase"><option value="">自己</option>'+L.map(function(c){return '<option value="'+esc(c.id)+'"'+(params.case===c.id?" selected":"")+'>'+esc(c.nick||c.name||c.date)+'</option>'}).join("")+'</select></div>'}
  function renderInfo(O,C2){
    var P=PLATES[S.plate], h='<h2 style="font-size:20px;margin-bottom:4px">'+esc(O.label)+'</h2>'+
      '<p class="small muted" style="margin:0 0 8px">坐'+esc(O.sitGua)+'宮（'+esc(O.yuan)+'）・向'+esc(O.faceGua)+'宮・坐 '+O.sitDeg.toFixed(1)+'°</p>';
    if(O.kong)h+='<p class="notice">讀數壓在兩山分界（'+esc(O.kong)+'），'+(O.kong==="大空亡"?"跨了兩個卦，":"")+'傳統上視為氣不純，量準一點或調整門向。</p>';
    else if(O.jian)h+='<p class="hint-box">兼向：偏向'+esc(O.jian.face)+'山（離分界 '+O.edge.toFixed(1)+'°）。'+(S.plate==="xuankong"?"飛星盤"+(S.replace==="auto"?"已自動改用替卦。":"可考慮用替卦。"):"")+'</p>';
    else h+='<p class="hint-box">正向：落在'+esc(O.face)+'山中線 '+Math.abs(O.offset).toFixed(1)+'° 內。</p>';
    h+='<p class="read" style="margin:6px 0 10px;font-size:15px">'+esc(P.d)+'</p>';
    if(S.plate==="xuankong"){
      var X=C2.xk, per='';for(var p=1;p<=9;p++)per+='<option value="'+p+'"'+(p===+S.period?" selected":"")+'>'+"一二三四五六七八九".charAt(p-1)+'運</option>';
      var cell=function(p){var m=X.mountain[p],w=X.water[p];return '<div class="fs-cell'+(p===X.sitPalace?" sit":"")+(p===X.facePalace?" face":"")+'"><span class="m'+(m===X.period?" hi":"")+'">'+m+'</span><span class="w'+(w===X.period?" hi":"")+'">'+w+'</span><b>'+X.yun[p]+'</b><small>'+F.PAL_NAME[p]+(p===5?"":"・"+F.PAL_DIR[p])+'</small></div>'};
      h+='<div class="form-grid"><div class="field"><label for="fsPer">元運</label><select id="fsPer">'+per+'</select></div><div class="field"><label for="fsRep">起星方式</label><select id="fsRep"><option value="auto"'+(S.replace==="auto"?" selected":"")+'>自動（兼向用替卦）</option><option value="off"'+(S.replace==="off"?" selected":"")+'>下卦（不替）</option><option value="on"'+(S.replace==="on"?" selected":"")+'>替卦</option></select></div></div>'+
        '<p class="small muted" style="margin:0 0 6px">元運看房子完工或大修後入住的年份：2004–2023 八運、2024–2043 九運。</p>'+
        '<div class="fs-nine">'+[4,9,2,3,5,7,8,1,6].map(cell).join("")+'</div><p class="small muted">上南下北。每格左上山星、右上向星、中間運星；金色為當運旺星。'+(X.replace?"本盤用替卦：山盤入中 "+X.mountainStar.center+"（"+X.mountainStar.ref+"）、向盤入中 "+X.waterStar.center+"（"+X.waterStar.ref+"）。":"")+'</p>'+
        (X.pattern?'<p class="read" style="font-size:15px"><b>'+esc(X.pattern)+'</b>：'+esc(PATTERN_TEXT[X.pattern])+'</p>':'<p class="read" style="font-size:15px">旺星不在坐向兩宮，屬一般格局，看屋內各宮山星、向星的配置來布局。</p>')+
        (X.flags.length?'<p class="small">另見：'+esc(X.flags.join("、"))+'。</p>':"");
    }else if(S.plate==="longmen"){
      var LM=F.longmen(O.sitIndex);
      h+='<div class="tscroll"><table class="dir-table"><thead><tr><th>水位</th><th>卦位</th><th>白話</th></tr></thead><tbody>'+LM.roles.map(function(r){return '<tr><td>'+esc(r.name)+'</td><td>'+esc(r.gua+"（"+r.dir+"）")+'</td><td style="white-space:normal" class="small">'+esc(r.text)+'</td></tr>'}).join("")+'</tbody></table></div>'+
        '<p class="small">正竅（出水口）：'+esc(LM.zhengQiao)+'位附近；曜煞：'+esc(LM.yaoSha)+'方（八煞黃泉），忌來路或尖角沖射。</p><p class="small muted">龍門八局有以坐山論、以向首論等不同傳承，此處以坐山卦論；正竅取向首與天劫之間的天干位，各家說法略有出入。</p>';
    }else if(S.plate==="bazhai"){
      var H=F.houseBySit(O.sitIndex), K=q?F.kua(q.kuaYear,subj.gender):null;
      var rows=F.DIR8.map(function(dn){var ks=K?K.stars.find(function(s){return s.dir===dn}):null, hs=H.stars.find(function(s){return s.dir===dn});
        return '<tr><td>'+dn+'</td>'+(K?'<td class="'+(ks.good?"good":"bad")+'">'+ks.star+'</td>':"")+'<td class="'+(hs.good?"good":"bad")+'">'+hs.star+'</td><td style="white-space:normal" class="small">'+esc(F.STAR_INFO[(K?ks:hs).star].use)+'</td></tr>'}).join("");
      h+=caseSel()+'<p style="margin:4px 0"><b>'+esc(H.gua)+'（'+esc(H.group)+'）</b>'+(K?'　'+esc((subj.nick||subj.name||"你"))+'是'+esc(K.gua)+'卦（'+esc(K.group)+'）':"")+'</p>'+
        (K?'<p class="read" style="margin:4px 0 8px;font-size:15px">'+(K.group.charAt(0)===H.group.charAt(0)?"命卦與宅卦同屬"+K.group.charAt(0)+"四，人宅相配。":"命卦與宅卦不同組，建議把床頭、書桌、爐口安排在你的四吉方。")+'</p>':personHTML())+
        '<div class="tscroll"><table class="dir-table"><thead><tr><th>方位</th>'+(K?"<th>命卦</th>":"")+'<th>宅卦</th><th>建議用法</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
    }else if(S.plate==="changsheng"){
      var ju=C2.ju, CS=F.changsheng(ju);
      h+='<div class="form-grid"><div class="field"><label for="fsJuM">定局方式</label><select id="fsJuM">'+[["face","以向首定局"],["sit","以坐山定局"],["water","以水口定局"],["manual","自己選"]].map(function(x){return '<option value="'+x[0]+'"'+(S.juMode===x[0]?" selected":"")+'>'+x[1]+'</option>'}).join("")+'</select></div>'+
        (S.juMode==="water"?'<div class="field"><label for="fsWater">水口（出水方）</label><select id="fsWater">'+["辰","戌","丑","未"].map(function(x){return '<option'+(S.water===x?" selected":"")+'>'+x+'</option>'}).join("")+'</select></div>':"")+
        (S.juMode==="manual"?'<div class="field"><label for="fsJu">局</label><select id="fsJu">'+["木","火","金","水"].map(function(x){return '<option'+(S.ju===x?" selected":"")+'>'+x+'</option>'}).join("")+'</select></div>':"")+'</div>'+
        '<p style="margin:4px 0"><b>'+esc(ju)+'局</b>　長生在'+esc(CS.find(function(x){return x.stage==="長生"}).pair)+'、帝旺在'+esc(CS.find(function(x){return x.stage==="帝旺"}).pair)+'、墓在'+esc(CS.find(function(x){return x.stage==="墓"}).pair)+'</p>'+
        '<div class="tscroll"><table class="dir-table"><tbody>'+CS.map(function(x){return '<tr><td>'+x.stage+'</td><td>'+x.pair+'</td><td class="small">'+esc(CS_TEXT[x.stage])+'</td></tr>'}).join("")+'</tbody></table></div>'+
        '<p class="small muted">雙山五行：乾甲丁亥卯未屬木、坤壬乙申子辰屬水、艮丙辛寅午戌屬火、巽庚癸巳酉丑屬金。三合派各家定局方法不同，可在上方切換。</p>';
    }else if(S.plate==="xiantian"||S.plate==="houtian"||S.plate==="basic"){
      var sg=O.sitGua, fg=O.faceGua;
      h+='<div class="mini-kv"><div><span>坐山卦</span>'+esc(F.TRI_SYM[sg]+" "+sg)+'</div><div><span>向首卦</span>'+esc(F.TRI_SYM[fg]+" "+fg)+'</div><div><span>坐山</span>'+esc(O.sit)+'（'+esc(O.yuan)+'）</div><div><span>宅卦</span>'+esc(F.houseBySit(O.sitIndex).gua)+'</div></div>';
    }else if(S.plate==="gua64"){
      var hit=hitSeg("gua64",O.faceDeg), hs=hitSeg("gua64",O.sitDeg);
      if(hit)h+='<p>向首落在 <b>'+esc(hit.label)+'</b> 卦（上'+esc(hit.upper)+'下'+esc(hit.lower)+'）'+(hs?'，坐山落在 <b>'+esc(hs.label)+'</b> 卦':"")+'。</p><p class="small muted">分金與大卦用法各派差異大，這裡只標出卦位，供對照實體羅盤。</p>';
    }else if(S.plate==="xiu28"){
      var xh=hitSeg("xiu28",O.faceDeg);
      if(xh)h+='<p>向首落在 <b>'+esc(xh.label)+'宿</b>（'+esc(xh.luck)+'）。</p>';
    }
    info.innerHTML=h;
    var bindSel=function(id,key,num){var e=$(id);if(e)e.onchange=function(){S[key]=num?+e.value:e.value;saveFS(S);sig="";schedule()}};
    bindSel("fsPer","period",true);bindSel("fsRep","replace");bindSel("fsJuM","juMode");bindSel("fsWater","water");bindSel("fsJu","ju");
    var cs=$("fsCase");if(cs)cs.onchange=function(){HUB.go("#/fengshui"+(cs.value?"?case="+encodeURIComponent(cs.value)+"&focus=no":"?focus=no"))};
  }
  /* 顯示模式：羅盤／地圖／平面圖 */
  var ctl=$("fsModeCtl");
  function setupMode(){
    if(mapv){mapv.destroy();mapv=null}
    $("fsPlan").hidden=S.mode!=="plan";$("fsZoom").hidden=S.mode==="compass";$("fsAttr").hidden=S.mode!=="map";
    stage.classList.toggle("overlay",S.mode!=="compass");dialBox.style.opacity=S.mode==="compass"?1:S.opacity;
    var op='<div class="field"><label for="fsOp">羅盤透明度</label><input type="range" id="fsOp" min="0.2" max="1" step="0.05" value="'+S.opacity+'"></div>';
    if(S.mode==="map"){
      ctl.innerHTML='<div class="toolbar"><button class="btn-line" id="fsLoc">用我的位置</button><span class="small muted" id="fsLocMsg">拖曳地圖讓房子對準羅盤中心，可用＋－或雙指縮放。</span></div>'+op;
      var fail=function(){$("fsLocMsg").textContent="地圖圖磚載入失敗，可能沒有網路。羅盤仍可離線使用。"};
      var start=function(lat,lon){if(mapv)mapv.destroy();mapv=new MapView($("fsBg"),lat,lon,18,fail)};
      if(!navigator.onLine)$("fsLocMsg").textContent="目前沒有網路，地圖無法載入；羅盤仍可使用。";
      else start(25.0330,121.5654);
      $("fsLoc").onclick=function(){
        if(!navigator.geolocation){$("fsLocMsg").textContent="這個瀏覽器不支援定位。";return}
        $("fsLocMsg").textContent="定位中…";
        navigator.geolocation.getCurrentPosition(function(p){start(p.coords.latitude,p.coords.longitude);$("fsLocMsg").textContent="已移到你的位置（精度約 "+Math.round(p.coords.accuracy)+" 公尺），位置只在這台裝置使用。"},
          function(){$("fsLocMsg").textContent="沒有取得定位權限，先顯示台北，可以拖曳到你家。"},{enableHighAccuracy:true,timeout:10000});
      };
    }else if(S.mode==="plan"){
      ctl.innerHTML='<div class="toolbar"><label class="btn-line fs-file">選擇平面圖<input type="file" id="fsFile" accept="image/*" hidden></label><button class="btn-line" id="fsMark">標示屋子中心</button></div>'+
        '<p class="small muted" style="margin:0 0 6px" id="fsPlanMsg">圖片只在這台裝置讀取，不會上傳。先把平面圖的北方轉到上方（或對準羅盤讀數），再拖曳讓屋子中心對準羅盤中心。</p>'+
        '<div class="field"><label for="fsRot">平面圖旋轉 <span id="fsRotV">0</span>°</label><input type="range" id="fsRot" min="-180" max="180" step="0.5" value="'+plan.rot+'"></div>'+op;
      $("fsFile").onchange=function(){var f=this.files&&this.files[0];if(!f)return;var im=new Image();im.onload=function(){plan.img=im;plan.rot=0;$("fsRot").value=0;$("fsRotV").textContent="0";plan.fit();plan.render()};im.src=URL.createObjectURL(f)};
      $("fsRot").oninput=function(){plan.rot=+this.value;$("fsRotV").textContent=this.value;plan.render()};
      $("fsMark").onclick=function(){planMark=true;$("fsPlanMsg").textContent="請在平面圖上點一下屋子的中心點。"};
      setTimeout(function(){plan.render()},0);
    }else ctl.innerHTML="";
    var opEl=$("fsOp");if(opEl)opEl.oninput=function(){S.opacity=+opEl.value;dialBox.style.opacity=S.opacity;saveFS(S)};
    sig="";schedule();
  }
  bindDrag(stage,function(dx,dy,k){
    if(S.mode==="map"&&mapv){if(k!==1){if(k>1.15)mapv.zoom(1);else if(k<0.87)mapv.zoom(-1)}else mapv.pan(dx,dy)}
    else if(S.mode==="plan"&&plan.img){if(k!==1)plan.scale*=k;else{plan.T.x+=dx;plan.T.y+=dy}plan.render()}
  },function(x,y){if(S.mode==="plan"&&planMark&&plan.img){plan.markCenter(x,y);planMark=false;$("fsPlanMsg").textContent="已標示屋子中心。旋轉、縮放都會以這一點為準。"}});
  stage.addEventListener("wheel",function(e){if(S.mode==="compass")return;e.preventDefault();
    if(S.mode==="map"&&mapv)mapv.zoom(e.deltaY<0?1:-1);else if(S.mode==="plan"){plan.scale*=e.deltaY<0?1.1:1/1.1;plan.render()}},{passive:false});
  $("fsZoom").onclick=function(e){var b=e.target.closest("[data-z]");if(!b)return;var dz=+b.dataset.z;if(S.mode==="map"&&mapv)mapv.zoom(dz);else if(S.mode==="plan"){plan.scale*=dz>0?1.2:1/1.2;plan.render()}};
  /* 控制項 */
  $("fsPlate").onchange=function(){S.plate=this.value;S.layers=null;layers=PLATES[S.plate].layers.slice();saveFS(S);
    el.querySelectorAll("[data-layer]").forEach(function(c){c.checked=layers.indexOf(c.dataset.layer)>=0});sig="";schedule()};
  el.querySelectorAll("[data-layer]").forEach(function(c){c.onchange=function(){layers=[].map.call(el.querySelectorAll("[data-layer]:checked"),function(x){return x.dataset.layer});S.layers=layers.slice();saveFS(S);sig="";schedule()}});
  el.querySelectorAll('input[name="fsMode"]').forEach(function(r){r.onchange=function(){S.mode=r.value;saveFS(S);setupMode()}});
  el.querySelectorAll('input[name="fsNorth"]').forEach(function(r){r.onchange=function(){S.north=r.value;$("fsDeclBox").hidden=S.north!=="true";saveFS(S);sig="";schedule()}});
  $("fsDecl").onchange=function(){S.decl=this.value==="custom"?"custom":+this.value;$("fsDeclC").hidden=S.decl!=="custom";saveFS(S);sig="";schedule()};
  $("fsDeclC").oninput=function(){S.declCustom=+this.value||0;saveFS(S);sig="";schedule()};
  slider.oninput=function(){locked=true;setDeg(+slider.value,"slider")};slider.onchange=persist;
  num.onchange=function(){var v=parseFloat(num.value);if(!isNaN(v)){locked=true;setDeg(v,"num");persist()}};
  $("fsLock").onclick=function(){locked=!locked;this.textContent=locked?"解除鎖定":"鎖定讀數";if(locked)persist()};
  function onOri(e){if(locked)return;var h=e.webkitCompassHeading!=null?e.webkitCompassHeading:(e.absolute&&e.alpha!=null?360-e.alpha:null);if(h==null)return;
    /* 手機橫放時補正螢幕方向 */
    var so=(screen.orientation&&screen.orientation.angle)||window.orientation||0;setDeg(h+so)}
  $("fsOn").onclick=async function(){
    try{if(window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==="function"){var r=await DeviceOrientationEvent.requestPermission();if(r!=="granted")throw new Error("沒有取得方向感測器權限")}
      if(!window.DeviceOrientationEvent)throw new Error("這台裝置沒有方向感測器");
      locked=false;$("fsLock").textContent="鎖定讀數";
      window.addEventListener("deviceorientationabsolute",onOri);window.addEventListener("deviceorientation",onOri);msg.textContent="羅盤已啟用（磁北）。手機平放、遠離金屬與電器；量好後按「鎖定讀數」。"}
    catch(err){msg.textContent=err.message+"，請改用滑桿。"}
  };
  /* 存成圖片 */
  $("fsSave").onclick=function(){
    var O=F.orient(faceDeg(),{jian:S.jian}), C2=ctxFor(O), N=1080, cv=document.createElement("canvas"), g=cv.getContext("2d"), W=stage.clientWidth, H=stage.clientHeight, k=N/Math.max(W,H);
    cv.width=N;cv.height=N+90;g.fillStyle="#0A0F22";g.fillRect(0,0,cv.width,cv.height);
    var note="";
    /* 底圖先畫在另一張畫布，確認沒有跨網域污染（讀得出像素）才貼上，避免整張圖無法輸出 */
    if((S.mode==="map"&&mapv)||(S.mode==="plan"&&plan.img)){
      var bc=document.createElement("canvas"), bg=bc.getContext("2d");bc.width=N;bc.height=N;
      try{
        bg.save();bg.translate((N-W*k)/2,(N-H*k)/2);
        if(S.mode==="map"){bg.scale(k,k);Object.keys(mapv.tiles).forEach(function(key){var im=mapv.tiles[key];if(im.complete&&im.naturalWidth)bg.drawImage(im,+im.dataset.x,+im.dataset.y,256,256)})}
        else plan.draw(bg,W*k,H*k,k);
        bg.restore();bg.getImageData(0,0,1,1);g.drawImage(bc,0,0);
      }catch(err){note="（底圖無法輸出，只存羅盤）"}
    }
    var svg=compassSVG(layers,C2), img=new Image();
    img.onload=function(){
      var size=(S.mode==="compass"?N*0.96:Math.min(W,H)*k*0.92);g.globalAlpha=S.mode==="compass"?1:S.opacity;g.drawImage(img,(N-size)/2,(N-size)/2,size,size);g.globalAlpha=1;
      g.fillStyle="#ECE6D6";g.font="bold 34px "+FONT;g.textAlign="left";g.fillText(O.label+(O.kong?"（"+O.kong+"）":"")+"　"+PLATES[S.plate].n,28,N+46);
      g.font="22px "+FONT;g.fillStyle="#8F97B5";g.fillText((S.north==="true"?"真北 ":"磁北 ")+O.faceDeg.toFixed(1)+"°　"+C.ymd(new Date())+"　萬象羅盤"+note,28,N+78);
      if(S.mode==="map"){g.textAlign="right";g.fillText("© OpenStreetMap contributors",N-20,N-14)}
      try{cv.toBlob(function(b){if(!b){msg.textContent="這個瀏覽器無法輸出圖片。";return}var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="fengshui-"+C.ymd(new Date())+".png";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);msg.textContent="已輸出圖片"+note+"。"},"image/png")}
      catch(err){msg.textContent="這個瀏覽器不允許輸出含向量圖的畫布，請改用螢幕截圖。"}
    };
    img.onerror=function(){msg.textContent="圖片輸出失敗。"};
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
  };
  window.addEventListener("resize",onResize);
  function onResize(){if(mapv)mapv.render();if(S.mode==="plan")plan.render()}
  HUB.MODS.fengshui.leave=function(){window.removeEventListener("deviceorientationabsolute",onOri);window.removeEventListener("deviceorientation",onOri);window.removeEventListener("resize",onResize);persist()};
  setDeg(cur);setupMode();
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
