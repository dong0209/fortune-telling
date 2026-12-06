/* 命盤類：生命靈數、合婚配對、職運羅盤入口 */
(function(){
var C=FT.core, esc=HUB.esc;
var WX_COLOR={木:"#62C6A2",火:"#D9644B",土:"#C9A15A",金:"#E8E2CF",水:"#5B8FE0"};
function editLink(){return '<p class="small muted" style="margin:6px 0 0">'+HUB.profileSummary(HUB.profile())+'　<a href="#/me">修改生辰</a></p>'}

/* ---------- 生命靈數（第二期：兩種算法、大師數、九宮連線、流年流月、命例） ---------- */
var NKEY="wanxiang.numerologyOpts";
function loadNO(){var s=null;try{s=JSON.parse(localStorage.getItem(NKEY))}catch(e){}return Object.assign({method:"digits",keepMaster:true,gridExtra:true},s||{})}
if(typeof CASES!=="undefined"&&CASES.registerExport)CASES.registerExport(NKEY);
/* 九宮格位置：左欄 1 2 3（由下往上）、中欄 4 5 6、右欄 7 8 9 */
function nuPos(d){return {c:Math.floor((d-1)/3),r:2-((d-1)%3)}}
function nuGrid(R){
  var cells=[3,6,9,2,5,8,1,4,7].map(function(d){var c=R.counts[d]||0;
    return '<div class="nu-cell'+(c?" on":"")+'"><b>'+(c?String(d).repeat(Math.min(c,4)):d)+'</b>'+(c>1?'<small>×'+c+'</small>':"")+'</div>'}).join("");
  var svg='<svg class="nu-lines" viewBox="0 0 300 300" aria-hidden="true">'+R.lines.map(function(l){var a=nuPos(l.nums[0]), b=nuPos(l.nums[2]);
    return '<line x1="'+(a.c*100+50)+'" y1="'+(a.r*100+50)+'" x2="'+(b.c*100+50)+'" y2="'+(b.r*100+50)+'"/>'}).join("")+'</svg>';
  return '<div class="nu-grid">'+cells+svg+'</div>';
}
var NU_METHOD={digits:"逐位相加：把出生年月日的每一個數字直接加總，再化簡成個位數。",parts:"年月日分別相加：年、月、日各自先化簡，再把三個數相加化簡。"};
HUB.register("numerology",{title:"生命靈數",cat:"chart",icon:"數",desc:"主命數、天賦數、九宮連線、流年流月，兩種算法與大師數可選",isNew:true,render:function(el,params){
  el.innerHTML=HUB.pageHead("生命靈數","把出生年月日的數字相加，得到代表天賦與課題的主命數，再看九宮格的連線與缺數、今年與每個月的流年流月數。","chart");
  var hasC=typeof CASES!=="undefined", subj=hasC&&CASES.subject?CASES.subject(params):HUB.profile();
  var date=/^\d{4}-\d{2}-\d{2}$/.test(params.d||"")?params.d:(subj&&subj.date);
  var caseSel="";
  if(hasC&&CASES.list){var L=CASES.list();if(L.length)caseSel='<div class="field"><label for="nuCase">命例</label><select id="nuCase"><option value="">自己</option>'+L.filter(function(c){return !c.isSelf}).map(function(c){return '<option value="'+esc(c.id)+'"'+(params.case===c.id?" selected":"")+'>'+esc(c.name||c.nick||c.date)+'</option>'}).join("")+'</select></div>'}
  if(!date){
    if(caseSel)el.insertAdjacentHTML("beforeend",'<section class="panel-box pad"><div class="form-grid">'+caseSel+'</div></section>');
    var p=HUB.needProfile(el,"生命靈數只需要國曆生日。");if(!p)return bindCase();date=p.date;
  }
  var O=loadNO(), N=FT.numbers, R=N.numerology(date,O), yr=new Date().getFullYear(), mo=new Date().getMonth()+1;
  var who=params.d?"試算日期":(subj?(subj.isSelf?"你":(subj.name||subj.nick||"這位命例")):"你");
  var y4=date.slice(0,4), m2=date.slice(5,7), d2=date.slice(8,10);
  var steps=O.method==="parts"?
    "年 "+y4+" → "+N.reduceN(N.digitSum(y4),O.keepMaster).chain.join(" → ")+"；月 "+(+m2)+(+m2!==R.parts[1]?" → "+R.parts[1]:"")+"；日 "+(+d2)+(+d2!==R.parts[2]?" → "+R.parts[2]:"")+"；"+R.parts.join(" + ")+" = "+R.talent:
    date.replace(/-/g,"").split("").join(" + ")+" = "+R.talent;
  if(R.chain.length>1)steps+="；"+R.chain.join(" → ");
  var other=N.numerology(date,Object.assign({},O,{method:O.method==="parts"?"digits":"parts"}));
  var py=[];for(var y=yr-1;y<yr+5;y++){var n=N.personalYear(date,y);py.push('<tr'+(y===yr?' class="nu-now"':"")+'><td>'+y+'</td><td class="num">'+n+'</td><td style="white-space:normal">'+esc(N.PY[n])+'</td></tr>')}
  var pyNow=N.personalYear(date,yr), pm=[];for(var m=1;m<=12;m++){var k=N.personalMonth(date,yr,m);pm.push('<tr'+(m===mo?' class="nu-now"':"")+'><td>'+m+' 月</td><td class="num">'+k+'</td><td style="white-space:normal">'+esc(N.PM[k])+'</td></tr>')}
  var miss=R.missing.map(function(d){return '<li><b>缺 '+d+'</b>　'+esc(N.DIGIT[d])+'比較需要後天練習。</li>'}).join("");
  el.insertAdjacentHTML("beforeend",
    '<section class="panel-box pad"><div class="form-grid nu-opts">'+caseSel+
      '<div class="field"><span class="lab">算法</span><div class="seg">'+[["digits","逐位相加"],["parts","年月日分別相加"]].map(function(x){return '<label><input type="radio" name="nuM" value="'+x[0]+'"'+(O.method===x[0]?" checked":"")+'>'+x[1]+'</label>'}).join("")+'</div></div>'+
      '<div class="field"><label for="nuD">試算其他生日</label><input type="date" id="nuD" min="1900-01-01" max="2100-12-31" value="'+esc(date)+'"></div></div>'+
      '<label class="check"><input type="checkbox" id="nuK"'+(O.keepMaster?" checked":"")+'>保留大師數（化簡途中遇到 11、22、33 就停下來）</label>'+
      '<label class="check"><input type="checkbox" id="nuG"'+(O.gridExtra?" checked":"")+'>九宮格加入天賦數與主命數的數字</label>'+
      '<p class="small muted" style="margin:0">'+esc(NU_METHOD[O.method])+'兩種算法在台灣都很常見，不保留大師數時結果一定相同，差別只在會不會出現 11、22、33。</p></section>'+
    '<div class="grid2"><section class="panel-box pad"><p class="small muted" style="margin:0 0 6px">'+esc(who)+'・'+esc(date)+(params.d?'　<a href="#/numerology'+(params.case?"?case="+encodeURIComponent(params.case):"")+'">回到命例</a>':"")+'</p>'+
      '<div class="big-score"><b>'+R.life+'</b><span>主命數'+(R.master?"（大師數）":"")+'</span></div>'+
      '<p class="read">'+esc(N.LIFE[R.life])+'</p>'+
      (R.master?'<p class="hint-box">大師數是「還沒化簡完」的數字，帶著 '+(R.life===11?2:R.life===22?4:6)+' 號人的底色，但能量更強、課題也更重。年輕時常覺得壓力大，熟了之後反而是優勢。</p>':"")+
      '<div class="mini-kv"><div><span>天賦數</span>'+R.talent+'/'+R.life+'</div><div><span>生日數</span>'+R.birthday+'</div><div><span>態度數</span>'+R.attitude+'</div><div><span>'+(O.method==="parts"?"逐位相加":"分別相加")+'時</span>'+other.life+'</div></div>'+
      '<p class="small muted" style="margin:10px 0 0">算法：'+esc(steps)+'</p>'+
      '<p class="small" style="margin:8px 0 0"><b>天賦數</b>　化簡前的總和，台灣常寫成「'+R.talent+'/'+R.life+'」，前面的數字代表與生俱來的工具，後面的主命數是這輩子要走的方向。<br><b>生日數</b>　只看出生日，代表別人最先看到的你：'+esc(N.LIFE[R.birthday]||"")+'</p></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">九宮格</h2>'+nuGrid(R)+
      '<p class="small muted" style="margin:0 0 8px">數字來源：'+esc(R.gridSource.split("").join(" "))+'（0 不計）。三格都有數字就連成一條線。</p>'+
      (R.lines.length?'<ul class="notes">'+R.lines.map(function(l){return '<li><b>'+l.nums.join("-")+' '+esc(l.name)+'</b>　'+esc(l.text)+'</li>'}).join("")+'</ul>':'<p class="small muted">沒有完整連線，代表能量比較分散，可以從缺數去補強。</p>')+
      (miss?'<h3 style="font-size:15px;margin:10px 0 4px">缺數</h3><ul class="notes">'+miss+'</ul>':'<p class="small">1 到 9 都有，各方面的能力都有基礎。</p>')+'</section></div>'+
    '<div class="grid2"><section class="panel-box pad"><h2 style="font-size:18px">個人流年</h2><div class="tscroll"><table><tbody>'+py.join("")+'</tbody></table></div><p class="small muted">流年數＝出生月日＋當年西元年，逐位相加化簡。多數人以國曆 1 月 1 日換年，也有人以生日當天換年。</p></section>'+
    '<section class="panel-box pad"><h2 style="font-size:18px">'+yr+' 年流月（流年 '+pyNow+'）</h2><div class="tscroll"><table><tbody>'+pm.join("")+'</tbody></table></div><p class="small muted">流月數＝流年數＋月份，再化簡成個位數。</p></section></div>');
  function base(){return "#/numerology"+(params.case?"?case="+encodeURIComponent(params.case):"")}
  function save(o){localStorage.setItem(NKEY,JSON.stringify(o));HUB.route()}
  el.querySelectorAll('input[name="nuM"]').forEach(function(r){r.onchange=function(){O.method=r.value;save(O)}});
  document.getElementById("nuK").onchange=function(){O.keepMaster=this.checked;save(O)};
  document.getElementById("nuG").onchange=function(){O.gridExtra=this.checked;save(O)};
  document.getElementById("nuD").onchange=function(){if(this.value){var b=base();HUB.go(b+(b.indexOf("?")>=0?"&":"?")+"d="+this.value+"&focus=no")}};
  bindCase();
  function bindCase(){var cs=document.getElementById("nuCase");if(cs)cs.onchange=function(){HUB.go("#/numerology"+(cs.value?"?case="+encodeURIComponent(cs.value)+"&focus=no":"?focus=no"))}}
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
