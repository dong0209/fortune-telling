/* 占卜抽牌與擲筊：塔羅牌陣、雷諾曼、盧恩、擲筊、求籤。抽牌用密碼學亂數；每日一牌用日期種子，同一天結果相同 */
(function(g){
var FT=g.FT=g.FT||{};
var C=FT.core;
var SPREADS={
  one:{n:"單張指引",desc:"快速回答一件事，或作為今天的提醒。",pos:["指引"]},
  yesno:{n:"是非牌",desc:"問一個「要不要」的問題，看傾向與條件。",pos:["傾向"]},
  three:{n:"時間之流",desc:"過去、現在、未來，看事情的來龍去脈。",pos:["過去","現在","未來"]},
  choice:{n:"二選一",desc:"在兩個選項之間比較。",pos:["現況","選擇 A 的發展","選擇 A 的結果","選擇 B 的發展","選擇 B 的結果"]},
  love:{n:"關係牌陣",desc:"看兩人關係的現況與方向。",pos:["你的想法","對方的想法","關係現況","阻礙","未來發展"]},
  celtic:{n:"凱爾特十字",desc:"經典十張牌陣，全面分析一件事。",pos:["現況","阻礙","目標（意識）","根基（潛意識）","過去","近未來","自己的態度","環境與他人","希望與恐懼","最終結果"]}
};
/* 抽塔羅：deck 為 FT_DATA.tarot；opt.reversed 預設開啟逆位（機率 1/2）；opt.majorOnly 只用大牌 */
function tarot(deck,spreadKey,opt){
  opt=opt||{};var sp=SPREADS[spreadKey]||SPREADS.one, rng=opt.rng||C.cryptoRand;
  var pool=opt.majorOnly?deck.filter(function(c){return c.arcana==="major"}):deck;
  var cards=C.shuffle(pool,rng).slice(0,sp.pos.length);
  return {spread:spreadKey,name:sp.n,cards:cards.map(function(c,i){return {pos:sp.pos[i],card:c,rev:opt.reversed===false?false:rng()<0.5}})};
}
/* 是非牌的傾向：正位大多為「是」，逆位為「否」；少數牌本身代表等待 */
var WAIT=["major-02","major-12","major-20","swords-04","pentacles-07","cups-04"];
function yesNo(pick){if(WAIT.indexOf(pick.card.id)>=0)return "再等等";return pick.rev?"傾向否":"傾向是"}
function dailyCard(deck,key,date){var rng=C.seeded("card|"+key+"|"+C.ymd(date));var c=deck[Math.floor(rng()*deck.length)];return {card:c,rev:rng()<0.3}}
function lenormand(deck,n,rng){return C.shuffle(deck,rng||C.cryptoRand).slice(0,n||3)}
function runes(list,n,rng){rng=rng||C.cryptoRand;return C.shuffle(list,rng).slice(0,n||1).map(function(r){return {rune:r,rev:r.reversible!==false&&r.rev!=null&&rng()<0.5}})}
/* 擲筊：每片筊平面（陽）朝上的機率約 1/2。一平一凸＝聖筊、兩平＝笑筊、兩凸＝陰筊 */
function jiaobei(rng){rng=rng||C.cryptoRand;var a=rng()<0.5,b=rng()<0.5;var r=a!==b?"聖筊":a?"笑筊":"陰筊";
  return {a:a,b:b,result:r,text:{聖筊:"神明允諾，可以這樣做。",笑筊:"神明笑而不答，問題可能不夠清楚，或答案你心裡已經知道。",陰筊:"神明不同意，或時機未到，可以換個方式再問。"}[r]}}
/* 求籤：先抽出籤號，再連擲三次聖筊確認（擲到非聖筊就重新抽籤） */
function drawLot(total,rng){rng=rng||C.cryptoRand;return 1+Math.floor(rng()*total)}
FT.draw={SPREADS:SPREADS,tarot:tarot,yesNo:yesNo,dailyCard:dailyCard,lenormand:lenormand,runes:runes,jiaobei:jiaobei,drawLot:drawLot};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
