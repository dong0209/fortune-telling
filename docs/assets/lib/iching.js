/* 六十四卦共用資料與六爻（京房納甲）排卦。卦象解讀為本站原創白話，不引用卦辭原文以外的註解 */
(function(g){
var FT=g.FT=g.FT||{};
var C=FT.core;
/* 八卦：先天數 1乾 2兌 3離 4震 5巽 6坎 7艮 8坤；b 為初爻→三爻（1 陽 0 陰）；wx 依 core.WX 序（0木 1火 2土 3金 4水） */
var TRI={1:{n:"乾",b:[1,1,1],wx:3,img:"天"},2:{n:"兌",b:[1,1,0],wx:3,img:"澤"},3:{n:"離",b:[1,0,1],wx:1,img:"火"},4:{n:"震",b:[1,0,0],wx:0,img:"雷"},
  5:{n:"巽",b:[0,1,1],wx:0,img:"風"},6:{n:"坎",b:[0,1,0],wx:4,img:"水"},7:{n:"艮",b:[0,0,1],wx:2,img:"山"},8:{n:"坤",b:[0,0,0],wx:2,img:"地"}};
var KW={1:[1,10,13,25,44,6,33,12],2:[43,58,49,17,28,47,31,45],3:[14,38,30,21,50,64,56,35],4:[34,54,55,51,32,40,62,16],
  5:[9,61,37,42,57,59,53,20],6:[5,60,63,3,48,29,39,8],7:[26,41,22,27,18,4,52,23],8:[11,19,36,24,46,7,15,2]};
var NAMES="乾 坤 屯 蒙 需 訟 師 比 小畜 履 泰 否 同人 大有 謙 豫 隨 蠱 臨 觀 噬嗑 賁 剝 復 無妄 大畜 頤 大過 坎 離 咸 恆 遯 大壯 晉 明夷 家人 睽 蹇 解 損 益 夬 姤 萃 升 困 井 革 鼎 震 艮 漸 歸妹 豐 旅 巽 兌 渙 節 中孚 小過 既濟 未濟".split(" ");
/* luck：1 大凶～5 大吉，是本站對整體氣象的歸納；text 為原創白話 */
var READ={
1:[5,"剛健向上，主動爭取就有成果；位高時要留意別太強勢。"],2:[4,"順勢承載，跟著可靠的人與規則走，累積比搶先重要。"],
3:[2,"起步艱難、頭緒多，先把基礎打好、找人協助，不宜躁進。"],4:[3,"方向未明，多問多學；找對老師或資訊，比自己摸索快。"],
5:[3,"時機未到，耐心等候並做好準備，條件成熟自然水到渠成。"],6:[2,"容易起爭執，退一步、找第三方協調，避免把事情鬧大。"],
7:[3,"需要紀律與領導，組織好人手、師出有名，才能打勝仗。"],8:[4,"親近與合作之象，找到值得信任的夥伴，團結就有力量。"],
9:[3,"小有積蓄、大事未成，先累積實力與資源，不急著擴張。"],10:[3,"如履虎尾，守禮守規矩、謹慎應對強勢的人，可保平安。"],
11:[5,"天地交泰，上下溝通順暢，是推動計畫、談合作的好時機。"],12:[1,"上下不通、閉塞不前，先守住自己，等待轉機或另尋出路。"],
13:[4,"志同道合，公開透明地合作，容易得到眾人支持。"],14:[5,"豐收在握，資源與聲望都在手上，記得分享與謙虛。"],
15:[4,"謙受益，低調務實反而得人緣與重用。"],16:[4,"人心愉悅、氣勢已起，事前準備充分，就可以順勢而動。"],
17:[4,"隨機應變，跟隨對的人與趨勢，適度放下堅持會更順。"],18:[2,"舊問題積壓待整頓，正視根源、果斷改革才能翻新。"],
19:[4,"好運正在靠近，主動關心、承擔責任，機會會越來越多。"],20:[3,"先觀察、看清全局，以身作則，比急著出手更有說服力。"],
21:[3,"有障礙卡在中間，要果斷處理，必要時訂規矩、講清楚。"],22:[3,"外表亮眼但內涵待補，別被包裝迷惑，重實質。"],
23:[1,"根基被侵蝕、局勢走下坡，宜收斂保守，不宜大動作。"],24:[4,"低谷之後一陽來復，適合重新出發，從小處慢慢恢復。"],
25:[3,"守正勿妄動，按部就班就好，投機取巧容易出意外。"],26:[4,"厚積薄發，蓄養實力與人才，時機到了能成大事。"],
27:[3,"注意飲食、言語與自我照顧，養好身心才有後勁。"],28:[2,"負擔過重、局面失衡，要大膽調整結構，別硬撐。"],
29:[1,"重重險阻，保持信念與誠意，一步一步穩住，不冒險。"],30:[4,"光明附麗，依附好的平台或人，才華更能被看見。"],
31:[4,"彼此感應、互有好感，真誠交流容易促成好事。"],32:[4,"貴在持久，堅守目標與承諾，長期耕耘會有回報。"],
33:[2,"宜退不宜進，適時抽身、保存實力，避開小人與紛爭。"],34:[4,"氣勢正盛，可以主動出擊，但要守正，別恃強莽撞。"],
35:[5,"旭日東升，表現受到肯定，晉升與進展都有望。"],36:[2,"光明受傷、懷才不遇，暫時韜光養晦、保護自己。"],
37:[4,"重視家庭與團隊內部，各守其位、分工清楚就會和順。"],38:[2,"意見相左、各走各路，求同存異，小事可成、大事難合。"],
39:[2,"前路艱難，停下來求助、反省自己，不宜硬闖。"],40:[4,"困境開始鬆動，把握時機解決問題，寬恕過去、向前走。"],
41:[3,"先捨後得，減少不必要的消耗，短期付出換長期收穫。"],42:[5,"增益之象，貴人與資源到位，適合往外發展、做好事。"],
43:[3,"該做決斷了，公開表明立場，但手段要正、不可過激。"],44:[3,"不期而遇的人事出現，評估清楚再投入，別被一時吸引。"],
45:[4,"人才與資源匯聚，適合聚會、集資、建立團隊。"],46:[5,"步步高升，循序漸進往上走，找到賞識你的人更順。"],
47:[1,"受困乏力、說了也沒人聽，少說多做、守住信念等轉機。"],48:[4,"井養不窮，深耕專業、穩定付出，自然有人來取用。"],
49:[4,"變革之時，條件成熟就大膽改變，取得信任後推動。"],50:[5,"鼎新立業，承接重任、建立新制度，貴人與資源都到。"],
51:[3,"突發震動，先穩住情緒再應對，事後反省會更成熟。"],52:[3,"當止則止，暫停腳步、沉澱思考，不宜妄動。"],
53:[4,"循序漸進，按部就班累積，感情與事業都穩健發展。"],54:[2,"位置不正、條件不對等，衝動答應容易後悔，宜慎重。"],
55:[4,"盛大豐收、正值高峰，把握舞台，同時預備盛極轉衰。"],56:[3,"旅人之象，在外或過渡期，謙和謹慎、別久留不穩之地。"],
57:[3,"順勢滲透、柔中帶剛，靠溝通與彈性慢慢推進。"],58:[4,"喜悅和樂，人際順暢，適合溝通、談判、交朋友。"],
59:[3,"人心渙散或舊局鬆動，用共同目標把人重新凝聚起來。"],60:[3,"節制有度，守住預算與界線，但也別苛刻到自綁手腳。"],
61:[4,"誠信立身，用真心與信用打動人，大事可成。"],62:[3,"小事可行、大事不宜，低調謹慎，做小幅調整。"],
63:[3,"事已完成，守成為上，留意細節，防止由盛轉衰。"],64:[3,"事情還沒完成，新局將啟，謹慎規劃最後一步。"]};

function triKey(b){for(var k in TRI)if(TRI[k].b.join()===b.join())return +k;return 0}
/* lines：初爻→上爻的陰陽（1／0） */
function hexByLines(lines){
  var lo=triKey(lines.slice(0,3)), up=triKey(lines.slice(3,6)), no=KW[up][lo-1];
  var full=up===lo?TRI[up].n+"為"+TRI[up].img:TRI[up].img+TRI[lo].img+NAMES[no-1];
  return {no:no,name:NAMES[no-1],full:full,upper:TRI[up].n,lower:TRI[lo].n,upperKey:up,lowerKey:lo,lines:lines.slice(),luck:READ[no][0],text:READ[no][1]};
}

/* ---------- 八宮與世應 ---------- */
var PALACE={};
(function(){
  [1,2,3,4,5,6,7,8].forEach(function(p){
    var base=TRI[p].b.concat(TRI[p].b);
    function flip(idx){var l=base.slice();idx.forEach(function(i){l[i]=1-l[i]});return l}
    var list=[[flip([]),6,"本宮"],[flip([0]),1,"一世"],[flip([0,1]),2,"二世"],[flip([0,1,2]),3,"三世"],[flip([0,1,2,3]),4,"四世"],[flip([0,1,2,3,4]),5,"五世"],[flip([0,1,2,4]),4,"遊魂"],[flip([4]),3,"歸魂"]];
    list.forEach(function(x){PALACE[x[0].join("")]={palace:p,shi:x[1],gen:x[2]}});
  });
})();

/* ---------- 納甲 ---------- */
var NAJIA={1:["甲","子寅辰","壬","午申戌"],8:["乙","未巳卯","癸","丑亥酉"],4:["庚","子寅辰","庚","午申戌"],5:["辛","丑亥酉","辛","未巳卯"],
  6:["戊","寅辰午","戊","申戌子"],3:["己","卯丑亥","己","酉未巳"],7:["丙","辰午申","丙","戌子寅"],2:["丁","巳卯丑","丁","亥酉未"]};
var LIUQIN={"同":"兄弟","生":"子孫","克":"妻財","被克":"官鬼","被生":"父母"};
var LIUSHEN=["青龍","朱雀","勾陳","螣蛇","白虎","玄武"];
var LIUSHEN_START={0:0,1:0,2:1,3:1,4:2,5:3,6:4,7:4,8:5,9:5};
var SUBJECT={wealth:{n:"求財、投資、失物",god:"妻財"},career:{n:"工作、升遷、官司",god:"官鬼"},
  loveM:{n:"感情（男問女方）",god:"妻財"},loveF:{n:"感情（女問男方）",god:"官鬼"},study:{n:"考試、文書、房屋、長輩",god:"父母"},
  health:{n:"健康、平安、子女",god:"子孫"},friend:{n:"朋友、合夥、同輩",god:"兄弟"}};
/* 用神的原神（生用神者）與忌神（剋用神者） */
var QIN_ORDER=["兄弟","子孫","妻財","官鬼","父母"];
function yuanShen(q){return QIN_ORDER[(QIN_ORDER.indexOf(q)+4)%5]}
function jiShen(q){return QIN_ORDER[(QIN_ORDER.indexOf(q)+3)%5]}

/* 三枚錢：背＝3、字＝2；6 老陰（動）、7 少陽、8 少陰、9 老陽（動）。機率 6:7:8:9＝1:3:3:1 */
function tossCoins(rng){rng=rng||C.cryptoRand;var s=0,backs=0;for(var i=0;i<3;i++){var b=rng()<0.5;if(b){s+=3;backs++}else s+=2}return {value:s,backs:backs}}
function castLines(rng){var out=[];for(var i=0;i<6;i++)out.push(tossCoins(rng).value);return out}

/* 大衍筮法（《繫辭》「大衍之數五十，其用四十有九」）：分二、掛一、揲四、歸奇，三變成一爻。
 * 分堆時左堆張數在一半上下 8 根內均勻取，使「揲四」的餘數四種等可能，
 * 三變後得 9（老陽）3/16、6（老陰）1/16、7（少陽）5/16、8（少陰）7/16，即 6:7:8:9＝1:5:7:3 */
function dayanLine(rng){
  rng=rng||C.cryptoRand;var n=49, steps=[];
  for(var k=0;k<3;k++){
    var half=Math.floor(n/2), L=half-8+Math.floor(rng()*16), R=n-L;
    var remL=L%4||4, remR=(R-1)%4||4, removed=1+remL+remR;
    steps.push({total:n,left:L,right:R,hang:1,remL:remL,remR:remR,removed:removed,rest:n-removed});
    n-=removed;
  }
  return {value:n/4,steps:steps};
}
function dayanCast(rng){var out=[];for(var i=0;i<6;i++)out.push(dayanLine(rng));return out}

/* ---------- 旺相休囚死、十二長生、進退神 ---------- */
/* 以月建（或日辰）的五行為「令」：當令者旺、令生者相、生令者休、剋令者囚、令剋者死 */
var SEASON={"同":"旺","生":"相","被生":"休","克":"死","被克":"囚"};
function wangShuai(refWx,wx){return SEASON[C.wxRel(refWx,wx)]}
/* 十二長生：六爻通行「水土同宮」，木長生亥、火寅、土申、金巳、水申，皆順行 */
var CS_START=[11,2,8,5,8], CS_NAME="長生 沐浴 冠帶 臨官 帝旺 衰 病 死 墓 絕 胎 養".split(" ");
function changSheng(wx,zhi){return CS_NAME[(zhi-CS_START[wx]+12)%12]}
/* 進神：寅→卯、巳→午、申→酉、亥→子、丑→辰、辰→未、未→戌、戌→丑；反之為退神 */
var JIN={2:3,5:6,8:9,11:0,1:4,4:7,7:10,10:1};
function jinTui(from,to){if(JIN[from]===to)return "進";if(JIN[to]===from)return "退";return null}

/* values：初爻→上爻的 6/7/8/9；ctx：{dayGan, dayZhi, monthZhi}（序號），subject：SUBJECT 的鍵 */
function liuyao(values,ctx,subject){
  if(!Array.isArray(values)||values.length!==6||values.some(function(v){return [6,7,8,9].indexOf(v)<0}))throw new Error("六爻需要六個 6～9 的數字");
  var base=values.map(function(v){return v%2}), changed=values.map(function(v){return v===6?1:v===9?0:v%2});
  var moving=values.map(function(v){return v===6||v===9});
  var H=hexByLines(base), pal=PALACE[base.join("")], palWx=TRI[pal.palace].wx;
  var lo=NAJIA[H.lowerKey], up=NAJIA[H.upperKey];
  var dayGan=ctx.dayGan, dayZhi=ctx.dayZhi, monthZhi=ctx.monthZhi;
  var xunStart=(dayZhi-dayGan+12)%12, kong=[(xunStart+10)%12,(xunStart+11)%12];
  var shenStart=LIUSHEN_START[dayGan];
  function lineInfo(lines,i,najiaLo,najiaUp,palaceWx){
    var set=i<3?najiaLo:najiaUp, zhiCh=set[i<3?1:3].charAt(i%3), zhi=C.ZHI.indexOf(zhiCh), wx=C.ZHI_WX[zhi];
    return {gan:set[i<3?0:2],zhi:zhiCh,zhiIdx:zhi,wx:C.WX[wx],wxIdx:wx,qin:LIUQIN[C.wxRel(palaceWx,wx)]};
  }
  var mWx=C.ZHI_WX[monthZhi], dWx=C.ZHI_WX[dayZhi];
  var lines=[];
  for(var i=0;i<6;i++){
    var li=lineInfo(base,i,lo,up,palWx);
    li.season=wangShuai(mWx,li.wxIdx);/* 月令對爻 */
    li.riSeason=wangShuai(dWx,li.wxIdx);/* 日辰對爻 */
    li.yuePo=Math.abs(monthZhi-li.zhiIdx)===6;
    li.riChong=Math.abs(dayZhi-li.zhiIdx)===6;
    li.yueHe=C.LIUHE[monthZhi]===li.zhiIdx;li.riHe=C.LIUHE[dayZhi]===li.zhiIdx;
    li.kong=kong.indexOf(li.zhiIdx)>=0;
    li.riRel=C.wxRel(dWx,li.wxIdx);
    li.riCs=changSheng(li.wxIdx,dayZhi);
    li.shen=LIUSHEN[(shenStart+i)%6];
    li.yang=base[i]===1;li.moving=moving[i];li.value=values[i];
    li.shi=pal.shi===i+1;li.ying=((pal.shi+2)%6)+1===i+1;
    /* 靜爻逢日沖：旺相為暗動，休囚為日破 */
    li.anDong=!li.moving&&li.riChong&&(li.season==="旺"||li.season==="相");
    li.riPo=!li.moving&&li.riChong&&!li.anDong;
    li.fu=null;li.change=null;
    lines.push(li);
  }
  var B=hexByLines(changed), changedLines=null;
  if(moving.some(Boolean)){
    var blo=NAJIA[B.lowerKey], bup=NAJIA[B.upperKey];
    changedLines=[];for(var k=0;k<6;k++)changedLines.push(lineInfo(changed,k,blo,bup,palWx));
    lines.forEach(function(l,k){
      if(!l.moving)return;var ch=changedLines[k], r=C.wxRel(ch.wxIdx,l.wxIdx);
      l.change={qin:ch.qin,gan:ch.gan,zhi:ch.zhi,zhiIdx:ch.zhiIdx,wx:ch.wx,wxIdx:ch.wxIdx,
        rel:{"生":"回頭生","克":"回頭剋","被生":"化洩","被克":"化耗","同":"比和"}[r],
        jin:jinTui(l.zhiIdx,ch.zhiIdx),kong:kong.indexOf(ch.zhiIdx)>=0,yuePo:Math.abs(monthZhi-ch.zhiIdx)===6,
        riChong:Math.abs(dayZhi-ch.zhiIdx)===6,cs:changSheng(l.wxIdx,ch.zhiIdx)};
    });
  }
  /* 伏神：本卦缺的六親，到本宮首卦（八純卦）同一爻位去找 */
  var pureNj=NAJIA[pal.palace], pureLines=TRI[pal.palace].b.concat(TRI[pal.palace].b), present={}, fushen=[];
  lines.forEach(function(l){present[l.qin]=1});
  for(var p=0;p<6;p++){
    var pf=lineInfo(pureLines,p,pureNj,pureNj,palWx);
    if(present[pf.qin])continue;
    var fei=lines[p];
    pf.pos=p+1;pf.season=wangShuai(mWx,pf.wxIdx);pf.riSeason=wangShuai(dWx,pf.wxIdx);pf.kong=kong.indexOf(pf.zhiIdx)>=0;
    pf.yuePo=Math.abs(monthZhi-pf.zhiIdx)===6;
    pf.feiRel={"同":"飛伏比和","生":"飛神生伏神","克":"飛神剋伏神","被克":"伏神剋飛神","被生":"伏神生飛神"}[C.wxRel(fei.wxIdx,pf.wxIdx)];
    fei.fu=pf;fushen.push(pf);
  }
  var res={values:values,hex:H,changed:moving.some(Boolean)?B:null,palace:TRI[pal.palace].n+"宮",palaceWx:C.WX[palWx],gen:pal.gen,
    shi:pal.shi,ying:((pal.shi+2)%6)+1,lines:lines,changedLines:changedLines,kong:kong.map(function(z){return C.ZHI[z]}),
    day:C.GAN[dayGan]+C.ZHI[dayZhi],month:C.ZHI[monthZhi],fushen:fushen,pure:hexByLines(pureLines)};
  if(subject&&SUBJECT[subject])res.judge=judge(res,subject);
  return res;
}

/* ---------- 逐爻直指：每一爻的狀態摘要（本站原創規則組合句，僅供參考） ---------- */
var POS_NAME=["初爻","二爻","三爻","四爻","五爻","上爻"];
var QIN_HINT={"父母":"文書、證件、長輩、房屋","兄弟":"同輩、競爭、開銷","子孫":"子女、福氣、解憂","妻財":"錢財、收入、伴侶（男問）","官鬼":"工作、壓力、伴侶（女問）、病痛"};
var SHEN_HINT={"青龍":"帶喜氣與助力","朱雀":"多言語、消息與文書","勾陳":"偏慢，牽涉田土或拖延","螣蛇":"多疑慮、變化不定","白虎":"偏剛猛，留意衝突或損傷","玄武":"有暗處、隱情或不透明"};
var SEASON_SCORE={"旺":2,"相":1,"休":-0.5,"囚":-1,"死":-1.5};
function lineStrength(l){
  var s=SEASON_SCORE[l.season];
  if(l.riRel==="生"||l.riRel==="同")s+=1;else if(l.riRel==="克")s-=1;
  if(l.anDong)s+=0.5;if(l.riPo)s-=1.5;if(l.yuePo)s-=2;
  return {score:s,label:s>=2.5?"旺盛有力":s>=1?"偏強":s>-1?"平平":s>-2.5?"偏弱":"衰弱無力"};
}
function lineReading(R,i){
  var l=R.lines[i], out=[], st=lineStrength(l);
  out.push(POS_NAME[i]+"・"+l.qin+" "+l.gan+l.zhi+l.wx+(l.shi?"（世爻，代表自己）":l.ying?"（應爻，代表對方或所問之事）":""));
  out.push("月令"+l.season+"、日辰"+l.riSeason+"，整體"+st.label+"。");
  out.push(l.shen+"臨爻，"+SHEN_HINT[l.shen]+"。");
  var f=[];
  if(l.kong)f.push("逢旬空，眼前像是落了空，出旬或逢沖之日才見作用");
  if(l.yuePo)f.push("被月建沖破，這個月使不上力");
  if(l.anDong)f.push("靜爻旺相又被日辰沖，屬暗動，暗中已在起變化");
  if(l.riPo)f.push("靜爻休囚又被日辰沖，屬日破，根基不穩");
  if(l.riHe)f.push("與日辰相合，有牽絆或得人照應");
  if(l.yueHe)f.push("與月建相合，得時令扶持");
  if(l.riCs==="墓")f.push("入日墓，像被收起來，暫時看不清楚");
  if(l.riCs==="絕")f.push("逢日絕，氣弱");
  if(f.length)out.push(f.join("；")+"。");
  if(l.change){
    var c=l.change, t="發動，化出"+c.qin+" "+c.gan+c.zhi+c.wx+"，";
    var rel={"回頭生":"變爻回頭生它，越變越有助力","回頭剋":"變爻回頭剋它，變化反過來壓制自己","化洩":"它去生變爻，力量慢慢洩出","化耗":"它去剋變爻，力氣向外消耗","比和":"與變爻五行相同"}[c.rel];
    t+=rel;
    if(c.jin==="進")t+="，屬化進神，事情往前推進、越來越強";
    if(c.jin==="退")t+="，屬化退神，勢頭逐漸退縮";
    if(c.kong)t+="，化入旬空，結果容易落空";
    if(c.yuePo)t+="，化出月破，後繼無力";
    if(c.cs==="墓")t+="，化入墓庫，事情容易卡住";
    if(c.cs==="絕")t+="，化絕，後勢斷氣";
    if(c.cs==="長生")t+="，化長生，後勁可期";
    out.push(t+"。");
  }else if(!l.anDong)out.push("安靜不動，按原狀發展。");
  if(l.fu){var u=l.fu;out.push("下伏"+u.qin+" "+u.gan+u.zhi+u.wx+"（"+u.feiRel+"，伏神月令"+u.season+(u.kong?"、旬空":"")+"），本卦缺"+u.qin+"，要從這裡找。")}
  out.push("主題：「"+l.qin+"」多指"+QIN_HINT[l.qin]+"。");
  return out.join(" ");
}

/* 程式化的旺衰判斷：只看用神的月令、日辰、旬空、月破、動靜與原神忌神發動，僅供參考 */
function judge(R,subject){
  var god=SUBJECT[subject].god, yuan=yuanShen(god), ji=jiShen(god), notes=[], score=0;
  var cands=R.lines.map(function(l,i){return {l:l,i:i}}).filter(function(x){return x.l.qin===god});
  if(!cands.length){
    var fu=(R.fushen||[]).filter(function(f){return f.qin===god})[0];
    var n0="用神「"+god+"」不上卦（伏藏），代表事情還不明朗，宜再觀察或換個時間再問。";
    var fn=fu?["伏神在第 "+fu.pos+" 爻 "+R.lines[fu.pos-1].gan+R.lines[fu.pos-1].zhi+R.lines[fu.pos-1].wx+" 之下："+fu.gan+fu.zhi+fu.wx+"，"+fu.feiRel+"，月令"+fu.season+(fu.kong?"、旬空":"")+"。伏神得日月生扶，或飛神被沖開時，事情才會浮上檯面。"]:[];
    return {god:god,subject:SUBJECT[subject].n,score:-1,level:"平",line:null,fu:fu||null,notes:[n0].concat(fn)};
  }
  cands.sort(function(a,b){return (b.l.moving-a.l.moving)||(b.l.shi-a.l.shi)});
  var u=cands[0].l, pos=cands[0].i+1;
  notes.push("用神取第 "+pos+" 爻 "+u.gan+u.zhi+u.wx+"（"+god+"）"+(u.moving?"，發動":"")+(u.shi?"，持世":""));
  var sv={"旺":2,"相":1,"休":-0.5,"囚":-1,"死":-1.5}[u.season];score+=sv;notes.push("月令"+R.month+"："+u.season+(sv>0?"，有根有力":"，力量不足"));
  /* riRel 是「日辰對爻」：生＝日生爻、同＝日扶爻、克＝日剋爻 */
  if(u.riRel==="生"||u.riRel==="同"){score+=1;notes.push("日辰"+R.day+"扶助用神")}
  else if(u.riRel==="克"){score-=1;notes.push("日辰"+R.day+"剋制用神")}
  if(u.anDong){score+=0.5;notes.push("用神靜而逢日沖，旺相為暗動，暗中有進展")}
  if(u.riPo){score-=1.5;notes.push("用神休囚又逢日沖，為日破")}
  if(u.yuePo){score-=2;notes.push("用神月破，力量大減")}
  if(u.kong){score-=1;notes.push("用神旬空，事情暫時落空或時候未到（出空之日再看）")}
  if(u.moving){score+=0.5}
  R.lines.forEach(function(l,i){
    if(!l.moving||i===cands[0].i)return;
    if(l.qin===yuan){score+=1;notes.push("原神"+yuan+"（第 "+(i+1)+" 爻）發動，生扶用神")}
    if(l.qin===ji){score-=1.5;notes.push("忌神"+ji+"（第 "+(i+1)+" 爻）發動，剋制用神")}
  });
  if(u.moving&&R.changedLines){
    var ch=R.changedLines[cands[0].i], rel=C.wxRel(ch.wxIdx,u.wxIdx);
    if(rel==="生"){score+=1;notes.push("用神化回頭生，越變越好")}
    else if(rel==="克"){score-=1.5;notes.push("用神化回頭剋，後勁不足")}
    if(u.change&&u.change.jin==="進"){score+=0.5;notes.push("用神化進神，事情往前推進")}
    if(u.change&&u.change.jin==="退"){score-=0.5;notes.push("用神化退神，勢頭漸退")}
  }
  var level=score>=2.5?"吉":score>=0.5?"小吉":score>-1?"平":score>-2.5?"小凶":"凶";
  return {god:god,subject:SUBJECT[subject].n,score:Math.round(score*10)/10,level:level,line:pos,notes:notes};
}

/* ---------- 梅花易數：先天數起卦，體用生剋 ---------- */
function mod(n,m){var r=n%m;return r===0?m:r}
/* up、lo 為上卦、下卦數（取 8 的餘數），mv 為動爻數（取 6 的餘數）；opt.monthZhi 有值時另算卦氣旺衰 */
var REL_NAME={"同":"體用比和","被生":"用生體","克":"體剋用","生":"體生用","被克":"用剋體"};
function cuoLines(lines){return lines.map(function(b){return 1-b})}
function zongLines(lines){return lines.slice().reverse()}
function meihua(up,lo,mv,opt){
  var R=meihuaCore(up,lo,mv);opt=opt||{};
  R.cuo=hexByLines(cuoLines(R.hex.lines));R.zong=hexByLines(zongLines(R.hex.lines));
  R.relName=REL_NAME[R.rel];
  var tiWx=TRI[R.tiKey].wx;
  /* 互卦兩個經卦、變卦的用卦，對體卦的生剋 */
  R.huRel=[R.hu.upperKey,R.hu.lowerKey].map(function(k){return {n:TRI[k].n,wx:C.WX[TRI[k].wx],rel:REL_NAME[C.wxRel(tiWx,TRI[k].wx)]}});
  var bk=R.moving<=3?R.changed.lowerKey:R.changed.upperKey;
  R.bianYong={n:TRI[bk].n,wx:C.WX[TRI[bk].wx],img:TRI[bk].img,rel:REL_NAME[C.wxRel(tiWx,TRI[bk].wx)]};
  if(opt.monthZhi!=null){
    var mw=C.ZHI_WX[opt.monthZhi];
    R.qi={month:C.ZHI[opt.monthZhi],ti:wangShuai(mw,tiWx),yong:wangShuai(mw,TRI[R.yongKey].wx)};
  }
  return R;
}
function meihuaCore(up,lo,mv){
  var U=mod(up,8), D=mod(lo,8), M=mod(mv,6);
  var lines=TRI[D].b.concat(TRI[U].b), H=hexByLines(lines);
  var hu=hexByLines(lines.slice(1,4).concat(lines.slice(2,5)));
  var ch=lines.slice();ch[M-1]=1-ch[M-1];var B=hexByLines(ch);
  var tiKey=M<=3?U:D, yongKey=M<=3?D:U, ti=TRI[tiKey], yong=TRI[yongKey];
  var rel=C.wxRel(ti.wx,yong.wx);
  var verdict={"同":["吉","體用比和，事情順利、彼此同心。"],"被生":["大吉","用生體，外力相助，事情容易成功。"],"克":["吉","體剋用，自己掌握主導權，努力可成，但要付出心力。"],
    "生":["小凶","體生用，付出多、回收慢，容易有耗損。"],"被克":["凶","用剋體，外在阻力大，宜暫緩或換個方法。"]}[rel];
  var bianTi=TRI[triKey(M<=3?ch.slice(3,6):ch.slice(0,3))];
  var bRel=C.wxRel(bianTi.wx,TRI[triKey(M<=3?ch.slice(0,3):ch.slice(3,6))].wx);
  return {hex:H,hu:hu,changed:B,moving:M,upKey:U,loKey:D,tiKey:tiKey,yongKey:yongKey,ti:{n:ti.n,wx:C.WX[ti.wx],img:ti.img},yong:{n:yong.n,wx:C.WX[yong.wx],img:yong.img},rel:rel,level:verdict[0],text:verdict[1],
    end:{"同":"結果平穩","被生":"結果有助力","克":"結果可掌握","生":"結果有耗損","被克":"結果受阻"}[bRel]};
}
/* 時間起卦（通行公式）：年支數（子＝1）＋農曆月＋日為上卦，再加時支數（子＝1）為下卦，總數除 6 為動爻 */
function meihuaByTime(yearZhi,lm,ld,hourZhi,opt){var a=yearZhi+1+lm+ld, b=a+hourZhi+1;return meihua(a,b,b,opt)}
/* 報數：一個數 n：上卦 n、下卦 n＋時、動爻 n＋時；兩個數 a、b：上卦 a、下卦 b、動爻 a＋b（預設再加時數，可關）；
 * 三個數 a、b、c：上卦 a、下卦 b、動爻 a＋b＋c */
function meihuaByNumbers(nums,hourZhi,opt){
  opt=opt||{};nums=(nums||[]).map(Number).filter(function(n){return n>0&&isFinite(n)}).map(Math.floor);var h=(hourZhi||0)+1;
  if(nums.length===1)return meihua(nums[0],nums[0]+h,nums[0]+h,opt);
  if(nums.length===2)return meihua(nums[0],nums[1],nums[0]+nums[1]+(opt.addHour===false?0:h),opt);
  if(nums.length>=3)return meihua(nums[0],nums[1],nums[0]+nums[1]+nums[2],opt);
  throw new Error("請輸入一到三個正整數");
}
/* 字數起卦：字數平分，奇數時上卦少一字（取天輕地重之意）；上下卦以字數取，總字數除 6 為動爻（可選加時數） */
function meihuaByChars(n,hourZhi,opt){
  opt=opt||{};if(!(n>=2))throw new Error("字數起卦至少要兩個字");
  var u=Math.floor(n/2), l=n-u;return meihua(u,l,n+(opt.addHour?(hourZhi||0)+1:0),opt);
}
/* ---------- 筆畫起卦 ----------
 * 筆畫資料：assets/vendor/strokes.js（全域 FT_STROKES，取自 Unicode Unihan，延遲載入）。useStrokes(S) 可注入，未注入時取全域 FT_STROKES。
 * mode：modern＝現代筆畫（Unihan kTotalStrokes，預設）；kangxi＝康熙筆畫（康熙部首原形筆畫＋《康熙字典》部外筆畫，資料 Unihan kRSKangXi）。
 * 康熙筆畫時，一到十預設依字義計（一＝1…十＝10，命名學通行算法），numerals:false 可關。 */
var STK_ALPHA="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", STK_SRC=null, STK=null;
var NUM_STROKE={"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"十":10};
function useStrokes(S){STK_SRC=S||null;STK=null;return STK_SRC}
function strokeTable(){
  var S=STK_SRC||g.FT_STROKES;if(!S||!S.m)return null;
  if(STK&&STK.src===S)return STK;
  var un=function(s){return String(s||"").replace(/~([0-9a-z]+)\./g,function(m,l){return new Array(parseInt(l,36)+1).join("0")})};
  STK={src:S,base:S.base,m:un(S.m),k:un(S.k)};return STK;
}
function hasStrokes(){return !!strokeTable()}
/* 回傳 {ch,n,src}：src＝modern／kangxi／numeral／fallback（無康熙資料改用現代筆畫）；查不到時 n 為 null */
function strokesOf(ch,opt){
  opt=opt||{};var T=strokeTable();if(!T)throw new Error("筆畫資料尚未載入");
  ch=String(ch||"").charAt(0);var i=ch?ch.charCodeAt(0)-T.base:-1;
  var m=i>=0&&i<T.m.length?STK_ALPHA.indexOf(T.m.charAt(i)):0;
  if(opt.mode==="kangxi"){
    if(opt.numerals!==false&&NUM_STROKE[ch])return {ch:ch,n:NUM_STROKE[ch],src:"numeral"};
    var k=i>=0&&i<T.k.length?STK_ALPHA.indexOf(T.k.charAt(i)):0;
    if(k>0)return {ch:ch,n:k,src:"kangxi"};
    return m>0?{ch:ch,n:m,src:"fallback"}:{ch:ch,n:null,src:null};
  }
  return m>0?{ch:ch,n:m,src:"modern"}:{ch:ch,n:null,src:null};
}
/* 依《梅花易數》卷一「字占」「一字占至十一字占」與「西林寺牌額占」：
 * 兩字：上字筆畫為上卦、下字筆畫為下卦；三字：一字為上卦、二字為下卦；更多字：字數平分，單數時上卦少一字（天輕地重），各取筆畫總和。
 * 動爻：上下卦筆畫總數除以 6 取餘。牌額占例（西 7 畫、林 8 畫，總 15 動三爻）未加時，所以預設不加；opt.addHour 可加時辰數。
 * 一字：古法以楷書左半筆畫為上卦、右半為下卦、全字筆畫取爻（opt.left＝左半筆畫）；沒給左半時比照「報一個數」：筆畫為上卦，筆畫＋時辰數為下卦與動爻。
 * 原書四到十字改用平上去入四聲、十一字以上改用字數；本站沒有古四聲資料，四字以上仍以筆畫計（今人常見做法），要照古法可改用字數起卦。 */
function meihuaByStrokes(counts,hourZhi,opt){
  opt=opt||{};counts=(counts||[]).map(Number);
  if(!counts.length)throw new Error("請至少輸入一個字");
  if(counts.some(function(n){return !(n>=1&&n<100&&n%1===0)}))throw new Error("每個字的筆畫都要是 1～99 的整數");
  var h=(hourZhi||0)+1, total=counts.reduce(function(a,b){return a+b},0), R, info;
  if(counts.length===1){
    var left=opt.left==null||opt.left===""?0:+opt.left;
    if(left){
      if(!(left>=1&&left<total&&left%1===0))throw new Error("左半部筆畫要是比全字筆畫小的正整數");
      info={rule:"leftRight",split:0,up:left,lo:total-left,total:total,mv:total+(opt.addHour?h:0)};
    }else info={rule:"single",split:0,up:total,lo:total+h,total:total,mv:total+h};
  }else{
    var u=Math.floor(counts.length/2), up=counts.slice(0,u).reduce(function(a,b){return a+b},0);
    info={rule:"halves",split:u,up:up,lo:total-up,total:total,mv:total+(opt.addHour?h:0)};
  }
  R=meihua(info.up,info.lo,info.mv,opt);R.strokes=info;return R;
}
/* 類象方位：物象取上卦、來的方位取下卦，兩卦數加時數為動爻 */
function meihuaByImage(upKey,loKey,hourZhi,opt){return meihua(upKey,loKey,upKey+loKey+(hourZhi||0)+1,opt)}
/* 把「本卦＋一個動爻」換成六爻的 6/7/8/9 */
function valuesFromCast(lines,movingList){movingList=[].concat(movingList||[]);return lines.map(function(b,i){var m=movingList.indexOf(i+1)>=0;return b?(m?9:7):(m?6:8)})}
/* 本卦＋變卦 → 6/7/8/9 */
function valuesFromPair(ben,bian){return ben.map(function(b,i){return b===bian[i]?(b?7:8):(b?9:6)})}
/* 八卦類象（取自《說卦傳》）與後天八卦方位 */
var TRI_IMAGE={1:"天、父親、老人、頭、馬、金玉、圓形物",2:"澤、少女、口舌、羊、缺口或破損之物",3:"火、中女、眼睛、雉鳥、文書、光亮之物",4:"雷、長男、腳、龍、竹木、聲響",
  5:"風、長女、大腿、雞、繩索、草木",6:"水、中男、耳朵、豬、溝渠、彎曲之物",7:"山、少男、手、狗、石頭、門",8:"地、母親、腹部、牛、布匹、方形物"};
var TRI_DIR={1:"西北",2:"西",3:"南",4:"東",5:"東南",6:"北",7:"東北",8:"西南"};

/* ---------- 周易原文（assets/data/zhouyi.js，格式見共同說明）---------- */
/* 依卦序找條目；卦序對不上時改用爻象（由初爻往上，1 陽）比對 */
function zhouyiFind(data,hex){
  if(!data||!data.length||!hex)return null;
  var lk=hex.lines.join(""), i;
  for(i=0;i<data.length;i++)if(data[i]&&data[i].no===hex.no&&(!data[i].lines||data[i].lines===lk))return data[i];
  for(i=0;i<data.length;i++)if(data[i]&&data[i].lines===lk)return data[i];
  return null;
}
/* 畫面要顯示的欄位：本卦卦辭、彖傳、大象；動爻的爻辭與小象；六爻皆動且有用九／用六（乾、坤）時加上用辭 */
function zhouyiFields(entry,movIdx){
  var f={judgment:1,tuan:1,xiang:1}, all=!!(entry&&entry.extra)&&movIdx.length===6;
  movIdx.forEach(function(i){f["yao["+i+"]"]=1;f["yaoXiang["+i+"]"]=1});
  if(all){f.extra=1;f.extraXiang=1}
  return {fields:f,useExtra:all};
}
var ZY_FIELD={judgment:"卦辭",tuan:"彖傳",xiang:"大象",extra:"用辭",extraXiang:"用辭小象"};
/* 爻題（初九、六二、上六…）；原文後面接「：」或「，」都可（否卦底本用逗號），取不到時用爻位名 */
function yaoTitle(text,i){var m=/^(初[六九]|[六九][二三四五]|上[六九]|用[六九])/.exec(String(text||""));return m?m[1]:(i==null?"":POS_NAME[i])}
/* 版本差異：舊格式字串照原樣；新格式陣列 [{field,base,comparison,changes:[{base,comparison}]}]，只列 shown 裡的欄位 */
function zhouyiDiffs(entry,shown,prefix){
  var df=entry&&entry.diff;if(!df)return [];
  if(typeof df==="string")return [df];
  if(!Array.isArray(df))return [];
  return df.filter(function(x){return x&&(!shown||shown[x.field])}).map(function(x){
    var m=/^(\w+)\[(\d+)\]$/.exec(x.field), lab=ZY_FIELD[x.field]||x.field;
    if(m)lab=yaoTitle((entry.yao||[])[+m[2]],+m[2])+(m[1]==="yao"?"爻辭":"小象");
    if(entry.extra&&(x.field==="extra"||x.field==="extraXiang"))lab=(yaoTitle(typeof entry.extra==="string"?entry.extra:entry.extra.text)||"用辭")+(x.field==="extraXiang"?"小象":"");
    var ch=(x.changes||[]).map(function(c){return c.base&&c.comparison?"底本「"+c.base+"」、校對本作「"+c.comparison+"」":c.base?"底本多「"+c.base+"」":c.comparison?"校對本多「"+c.comparison+"」":""}).filter(Boolean);
    return (prefix||"")+lab+"："+(ch.length?ch.join("，"):"底本「"+(x.base||"")+"」、校對本作「"+(x.comparison||"")+"」");
  });
}

FT.iching={meihua:meihua,meihuaByTime:meihuaByTime,TRI:TRI,KW:KW,NAMES:NAMES,READ:READ,PALACE:PALACE,SUBJECT:SUBJECT,triKey:triKey,hexByLines:hexByLines,
  hexByNo:function(no){for(var u=1;u<=8;u++)for(var l=1;l<=8;l++)if(KW[u][l-1]===no)return hexByLines(TRI[l].b.concat(TRI[u].b));return null},
  tossCoins:tossCoins,castLines:castLines,liuyao:liuyao,
  dayanLine:dayanLine,dayanCast:dayanCast,wangShuai:wangShuai,changSheng:changSheng,jinTui:jinTui,lineReading:lineReading,lineStrength:lineStrength,
  POS_NAME:POS_NAME,LIUSHEN:LIUSHEN,QIN_HINT:QIN_HINT,SHEN_HINT:SHEN_HINT,REL_NAME:REL_NAME,TRI_IMAGE:TRI_IMAGE,TRI_DIR:TRI_DIR,
  cuoLines:cuoLines,zongLines:zongLines,meihuaByNumbers:meihuaByNumbers,meihuaByChars:meihuaByChars,meihuaByImage:meihuaByImage,
  useStrokes:useStrokes,hasStrokes:hasStrokes,strokesOf:strokesOf,meihuaByStrokes:meihuaByStrokes,
  valuesFromCast:valuesFromCast,valuesFromPair:valuesFromPair,zhouyiFind:zhouyiFind,zhouyiFields:zhouyiFields,zhouyiDiffs:zhouyiDiffs,yaoTitle:yaoTitle};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
