/* 八字神煞（FT.shensha）：依四柱干支查神煞，每個神煞附查法規則與一句白話。另含稱骨（袁天罡稱骨法）重量。
 * 純計算、不依賴曆法套件；瀏覽器與 Node 測試共用。
 * 查法採子平術通行表（《三命通會》《淵海子平》系統），有不同說法的在 rule 文字中註明。
 */
(function(g){
var FT=g.FT=g.FT||{};
var GAN="甲乙丙丁戊己庚辛壬癸".split(""), ZHI="子丑寅卯辰巳午未申酉戌亥".split("");
var POS=["年","月","日","時"];
function mod(n,m){return ((n%m)+m)%m}
/* 三合局：0 申子辰（水）1 寅午戌（火）2 巳酉丑（金）3 亥卯未（木） */
function grp(z){return [0,2,1,3,0,2,1,3,0,2,1,3][ZHI.indexOf(z)]}
function byGan(map){return function(gan){return map[gan]||[]}}
function split(s){var o={};s.split(" ").forEach(function(kv){o[kv.charAt(0)]=kv.slice(1).split("")});return o}
function byGroup(arr4){return function(z){return [arr4[grp(z)]]}}
/* 依日柱或年柱的旬，求空亡兩支 */
function xunkong(gz){var gi=GAN.indexOf(gz.charAt(0)), zi=ZHI.indexOf(gz.charAt(1));var s=mod(zi-gi,12);return [ZHI[mod(s-2,12)],ZHI[mod(s-1,12)]]}

/* type：
 *  gan  以 basis（日干／年干）查四柱地支
 *  zhi  以 basis（年支／日支）查其他各柱地支
 *  month 以月支查四柱的天干或地支（target 為干或支）
 *  day  日柱本身
 *  kong 日柱旬空，查其他三柱地支
 */
var LIST=[
  {key:"tianyi",name:"天乙貴人",type:"gan",basis:["日","年"],kind:"吉",map:byGan(split("甲丑未 戊丑未 庚丑未 乙子申 己子申 丙亥酉 丁亥酉 辛寅午 壬卯巳 癸卯巳")),
    rule:"以日干（或年干）查四柱地支：甲戊庚見丑未，乙己見子申，丙丁見亥酉，辛見寅午，壬癸見卯巳。（口訣：甲戊庚牛羊，乙己鼠猴鄉，丙丁豬雞位，壬癸兔蛇藏，六辛逢馬虎。另有「庚辛逢馬虎」之說）",plain:"最重要的貴人星，遇到困難容易有人伸手幫忙。"},
  {key:"taiji",name:"太極貴人",type:"gan",basis:["日","年"],kind:"吉",map:byGan(split("甲子午 乙子午 丙卯酉 丁卯酉 戊辰戌丑未 己辰戌丑未 庚寅亥 辛寅亥 壬巳申 癸巳申")),
    rule:"以日干（或年干）查地支：甲乙見子午，丙丁見卯酉，戊己見辰戌丑未，庚辛見寅亥，壬癸見巳申。",plain:"對玄學、宗教、哲理有興趣，悟性高。"},
  {key:"wenchang",name:"文昌貴人",type:"gan",basis:["日","年"],kind:"吉",map:byGan(split("甲巳 乙午 丙申 丁酉 戊申 己酉 庚亥 辛子 壬寅 癸卯")),
    rule:"以日干（或年干）查地支：甲巳、乙午、丙戊申、丁己酉、庚亥、辛子、壬寅、癸卯。",plain:"聰明好學，利讀書考試與文字工作。"},
  {key:"guoyin",name:"國印貴人",type:"gan",basis:["日","年"],kind:"吉",map:byGan(split("甲戌 乙亥 丙丑 丁寅 戊丑 己寅 庚辰 辛巳 壬未 癸申")),
    rule:"以日干（或年干）查地支：甲見戌、乙見亥、丙戊見丑、丁己見寅、庚見辰、辛見巳、壬見未、癸見申。",plain:"做事正派，適合在公家或制度內掌印管事。"},
  {key:"xuetang",name:"學堂",type:"gan",basis:["日"],kind:"吉",map:byGan(split("甲亥 乙午 丙寅 丁酉 戊寅 己酉 庚巳 辛子 壬申 癸卯")),
    rule:"以日干查地支，見日干的長生之位：甲亥、乙午、丙戊寅、丁己酉、庚巳、辛子、壬申、癸卯。（另有以納音論學堂者）",plain:"學習能力好，適合深造與專業鑽研。"},
  {key:"lushen",name:"祿神",type:"gan",basis:["日"],kind:"吉",map:byGan(split("甲寅 乙卯 丙巳 丁午 戊巳 己午 庚申 辛酉 壬亥 癸子")),
    rule:"以日干查地支，見日干臨官之位：甲寅、乙卯、丙戊巳、丁己午、庚申、辛酉、壬亥、癸子。在年支稱歲祿、月支建祿、日支專祿、時支歸祿。",plain:"有衣食俸祿，自己的努力容易換到實際收入。"},
  {key:"yangren",name:"羊刃",type:"gan",basis:["日"],kind:"凶",map:byGan(split("甲卯 乙辰 丙午 丁未 戊午 己未 庚酉 辛戌 壬子 癸丑")),
    rule:"以日干查地支，祿前一位：甲卯、乙辰、丙戊午、丁己未、庚酉、辛戌、壬子、癸丑。（陰干羊刃另有「乙寅、丁己巳、辛申、癸亥」之說）",plain:"個性剛強、行動力強，也容易衝動，宜懂得收斂。"},
  {key:"feiren",name:"飛刃",type:"gan",basis:["日"],kind:"凶",map:byGan(split("甲酉 乙戌 丙子 丁丑 戊子 己丑 庚卯 辛辰 壬午 癸未")),
    rule:"羊刃所沖之支：甲酉、乙戌、丙戊子、丁己丑、庚卯、辛辰、壬午、癸未。",plain:"意外與衝突的提醒，做事多一分小心。"},
  {key:"jinyu",name:"金輿",type:"gan",basis:["日"],kind:"吉",map:byGan(split("甲辰 乙巳 丙未 丁申 戊未 己申 庚戌 辛亥 壬丑 癸寅")),
    rule:"以日干查地支，祿前二位：甲辰、乙巳、丙戊未、丁己申、庚戌、辛亥、壬丑、癸寅。",plain:"生活品味好，傳統上主得配偶助力、有車馬之福。"},
  {key:"hongyan",name:"紅艷煞",type:"gan",basis:["日"],kind:"中",map:byGan(split("甲午 乙申 丙寅 丁未 戊辰 己辰 庚戌 辛酉 壬子 癸申")),
    rule:"以日干查地支：甲午、乙申、丙寅、丁未、戊己辰、庚戌、辛酉、壬子、癸申。",plain:"異性緣與魅力強，感情上要懂得分寸。"},
  {key:"yima",name:"驛馬",type:"zhi",basis:["年","日"],kind:"中",map:byGroup(["寅","申","亥","巳"]),
    rule:"以年支（或日支）的三合局查其他地支：申子辰見寅，寅午戌見申，巳酉丑見亥，亥卯未見巳。",plain:"奔波走動多，利出差、外派、搬遷與跨地區發展。"},
  {key:"taohua",name:"桃花（咸池）",type:"zhi",basis:["年","日"],kind:"中",map:byGroup(["酉","卯","午","子"]),
    rule:"以年支（或日支）的三合局查其他地支：申子辰見酉，寅午戌見卯，巳酉丑見午，亥卯未見子。",plain:"人緣好、有魅力，社交與感情機會多。"},
  {key:"huagai",name:"華蓋",type:"zhi",basis:["年","日"],kind:"中",map:byGroup(["辰","戌","丑","未"]),
    rule:"以年支（或日支）的三合局查其他地支：申子辰見辰，寅午戌見戌，巳酉丑見丑，亥卯未見未。",plain:"喜歡獨處與思考，有藝術、宗教或研究天分。"},
  {key:"jiangxing",name:"將星",type:"zhi",basis:["年","日"],kind:"吉",map:byGroup(["子","午","酉","卯"]),
    rule:"以年支（或日支）的三合局查其他地支：申子辰見子，寅午戌見午，巳酉丑見酉，亥卯未見卯。",plain:"有領導與統御能力，容易被推到帶頭的位置。"},
  {key:"jiesha",name:"劫煞",type:"zhi",basis:["年","日"],kind:"凶",map:byGroup(["巳","亥","寅","申"]),
    rule:"以年支（或日支）的三合局查其他地支：申子辰見巳，寅午戌見亥，巳酉丑見寅，亥卯未見申。",plain:"留意破財、被搶先或突發的損失。"},
  {key:"zaisha",name:"災煞",type:"zhi",basis:["年","日"],kind:"凶",map:byGroup(["午","子","卯","酉"]),
    rule:"以年支（或日支）的三合局查其他地支：申子辰見午，寅午戌見子，巳酉丑見卯，亥卯未見酉。",plain:"提醒注意意外、血光與官非，凡事守規矩。"},
  {key:"wangshen",name:"亡神",type:"zhi",basis:["年","日"],kind:"凶",map:byGroup(["亥","巳","申","寅"]),
    rule:"以年支（或日支）的三合局查其他地支：申子辰見亥，寅午戌見巳，巳酉丑見申，亥卯未見寅。",plain:"心思深沉，容易有暗中的耗損，說話做事宜謹慎。"},
  {key:"hongluan",name:"紅鸞",type:"zhi",basis:["年"],kind:"吉",map:function(z){return [ZHI[mod(3-ZHI.indexOf(z),12)]]},
    rule:"以年支查其他地支，卯上起子逆數：子年卯、丑年寅、寅年丑、卯年子、辰年亥、巳年戌、午年酉、未年申、申年未、酉年午、戌年巳、亥年辰。",plain:"喜慶與婚戀之星，遇到時容易有好事或良緣。"},
  {key:"tianxi",name:"天喜",type:"zhi",basis:["年"],kind:"吉",map:function(z){return [ZHI[mod(9-ZHI.indexOf(z),12)]]},
    rule:"紅鸞的對沖位：子年酉、丑年申、寅年未、卯年午、辰年巳、巳年辰、午年卯、未年寅、申年丑、酉年子、戌年亥、亥年戌。",plain:"與紅鸞成對，主喜事、添丁與歡樂。"},
  {key:"guchen",name:"孤辰",type:"zhi",basis:["年"],kind:"凶",map:function(z){return [["寅","寅","巳","巳","巳","申","申","申","亥","亥","亥","寅"][ZHI.indexOf(z)]]},
    rule:"以年支查其他地支：亥子丑年見寅，寅卯辰年見巳，巳午未年見申，申酉戌年見亥。",plain:"獨立性強，有時覺得孤單，宜主動經營關係。"},
  {key:"guasu",name:"寡宿",type:"zhi",basis:["年"],kind:"凶",map:function(z){return [["戌","戌","丑","丑","丑","辰","辰","辰","未","未","未","戌"][ZHI.indexOf(z)]]},
    rule:"以年支查其他地支：亥子丑年見戌，寅卯辰年見丑，巳午未年見辰，申酉戌年見未。",plain:"與孤辰同類，感情上容易聚少離多。"},
  {key:"sangmen",name:"喪門",type:"zhi",basis:["年"],kind:"凶",map:function(z){return [ZHI[mod(ZHI.indexOf(z)+2,12)]]},
    rule:"以年支查其他地支，年支前二位：子年寅、丑年卯……亥年丑。",plain:"提醒留意家中長輩健康與哀傷之事。"},
  {key:"diaoke",name:"弔客",type:"zhi",basis:["年"],kind:"凶",map:function(z){return [ZHI[mod(ZHI.indexOf(z)-2,12)]]},
    rule:"以年支查其他地支，年支後二位：子年戌、丑年亥……亥年酉。",plain:"與喪門成對，宜少參與是非與探病弔喪。"},
  {key:"tiande",name:"天德貴人",type:"month",kind:"吉",map:function(z){return [{寅:"丁",卯:"申",辰:"壬",巳:"辛",午:"亥",未:"甲",申:"癸",酉:"寅",戌:"丙",亥:"乙",子:"巳",丑:"庚"}[z]]},
    rule:"以月支查四柱干支：正月（寅）丁、二月（卯）申、三月（辰）壬、四月（巳）辛、五月（午）亥、六月（未）甲、七月（申）癸、八月（酉）寅、九月（戌）丙、十月（亥）乙、十一月（子）巳、十二月（丑）庚。",plain:"天生福德，逢凶容易化吉。"},
  {key:"tiandehe",name:"天德合",type:"month",kind:"吉",map:function(z){return [{寅:"壬",卯:"巳",辰:"丁",巳:"丙",午:"寅",未:"己",申:"戊",酉:"亥",戌:"辛",亥:"庚",子:"申",丑:"乙"}[z]]},
    rule:"與天德相合的干支：天德為天干取其五合，為地支取其六合。寅月壬、卯月巳、辰月丁、巳月丙、午月寅、未月己、申月戊、酉月亥、戌月辛、亥月庚、子月申、丑月乙。",plain:"作用與天德相近而稍弱。"},
  {key:"yuede",name:"月德貴人",type:"month",kind:"吉",map:function(z){return [["壬","庚","丙","甲","壬","庚","丙","甲","壬","庚","丙","甲"][ZHI.indexOf(z)]]},
    rule:"以月支三合局查四柱天干：寅午戌月見丙，申子辰月見壬，亥卯未月見甲，巳酉丑月見庚。",plain:"為人寬厚，容易得到照顧，災厄減輕。"},
  {key:"yuedehe",name:"月德合",type:"month",kind:"吉",map:function(z){return [["丁","乙","辛","己","丁","乙","辛","己","丁","乙","辛","己"][ZHI.indexOf(z)]]},
    rule:"月德天干的五合：寅午戌月見辛，申子辰月見丁，亥卯未月見己，巳酉丑月見乙。",plain:"作用與月德相近而稍弱。"},
  {key:"tianyiyi",name:"天醫",type:"month",kind:"吉",map:function(z){return [ZHI[mod(ZHI.indexOf(z)-1,12)]]},
    rule:"以月支查其他地支，月支的前一位：寅月見丑、卯月見寅……丑月見子。",plain:"與醫療、照護、身心調養有緣。"},
  {key:"tianshe",name:"天赦",type:"day",kind:"吉",test:function(c){var m=c.zhi[1], d=c.gan[2]+c.zhi[2];var s={寅:"戊寅",卯:"戊寅",辰:"戊寅",巳:"甲午",午:"甲午",未:"甲午",申:"戊申",酉:"戊申",戌:"戊申",亥:"甲子",子:"甲子",丑:"甲子"}[m];return d===s},
    rule:"看日柱與出生季節：春季（寅卯辰月）戊寅日、夏季（巳午未月）甲午日、秋季（申酉戌月）戊申日、冬季（亥子丑月）甲子日。",plain:"大赦之日，壓力與過失較容易被化解。"},
  {key:"kuigang",name:"魁罡",type:"day",kind:"中",days:["庚辰","庚戌","壬辰","戊戌"],
    rule:"日柱為庚辰、庚戌、壬辰、戊戌其中之一。（另有加入壬戌之說）",plain:"個性剛毅果斷、有主見，適合掌權，也容易太過強勢。"},
  {key:"yinyang",name:"陰差陽錯",type:"day",kind:"凶",days:["丙子","丙午","丁丑","丁未","戊寅","戊申","辛卯","辛酉","壬辰","壬戌","癸巳","癸亥"],
    rule:"日柱為丙子、丙午、丁丑、丁未、戊寅、戊申、辛卯、辛酉、壬辰、壬戌、癸巳、癸亥其中之一。",plain:"感情與婚姻上容易陰錯陽差，多溝通、別急著下結論。"},
  {key:"shie",name:"十惡大敗",type:"day",kind:"凶",days:["甲辰","乙巳","丙申","丁亥","戊戌","己丑","庚辰","辛巳","壬申","癸亥"],
    rule:"日柱為甲辰、乙巳、丙申、丁亥、戊戌、己丑、庚辰、辛巳、壬申、癸亥其中之一（日祿落空亡）。",plain:"理財要保守，避免借貸作保。"},
  {key:"guluan",name:"孤鸞煞",type:"day",kind:"凶",days:["乙巳","丁巳","辛亥","戊申","甲寅","壬子","丙午","戊午"],
    rule:"日柱為乙巳、丁巳、辛亥、戊申、甲寅、壬子、丙午、戊午其中之一。",plain:"感情上較難圓滿，宜晚婚或多經營相處。"},
  {key:"kongwang",name:"空亡",type:"kong",kind:"凶",
    rule:"以日柱所在的旬查其他三柱地支，例如甲子旬（甲子到癸酉）戌亥空，甲戌旬申酉空，甲申旬午未空，甲午旬辰巳空，甲辰旬寅卯空，甲寅旬子丑空。",plain:"落空亡的柱位，相關的人事力量較虛，好壞都打折。"}
];
var BY_KEY={};LIST.forEach(function(x){BY_KEY[x.key]=x});

/* pillars：[{gan,zhi,unknown}] 依年月日時；回傳 {byPillar:[[{name,key,by}]×4], items:[{key,name,kind,rule,plain,hits:[{pos,by}]}]} */
function compute(pillars){
  var c={gan:pillars.map(function(p){return p.gan}),zhi:pillars.map(function(p){return p.zhi}),unknown:pillars.map(function(p){return !!p.unknown})};
  var byPillar=[[],[],[],[]], items=[];
  function add(x,pos,by){
    if(c.unknown[pos])return;
    var it=items.filter(function(i){return i.key===x.key})[0];
    if(!it){it={key:x.key,name:x.name,kind:x.kind,rule:x.rule,plain:x.plain,hits:[]};items.push(it)}
    if(!it.hits.some(function(h){return h.pos===pos}))it.hits.push({pos:pos,by:by});
    if(!byPillar[pos].some(function(h){return h.key===x.key}))byPillar[pos].push({key:x.key,name:x.name,kind:x.kind,by:by});
  }
  LIST.forEach(function(x){
    if(x.type==="gan"){x.basis.forEach(function(b){var bi=POS.indexOf(b);if(c.unknown[bi])return;var t=x.map(c.gan[bi]);for(var i=0;i<4;i++)if(t.indexOf(c.zhi[i])>=0)add(x,i,b+"干")})}
    else if(x.type==="zhi"){x.basis.forEach(function(b){var bi=POS.indexOf(b);if(c.unknown[bi])return;var t=x.map(c.zhi[bi]);for(var i=0;i<4;i++)if(i!==bi&&t.indexOf(c.zhi[i])>=0)add(x,i,b+"支")})}
    else if(x.type==="month"){var t=x.map(c.zhi[1]);for(var i=0;i<4;i++){if(t.indexOf(c.gan[i])>=0)add(x,i,"月支");else if(i!==1&&t.indexOf(c.zhi[i])>=0)add(x,i,"月支")}}
    else if(x.type==="day"){var d=c.gan[2]+c.zhi[2];if(x.test?x.test(c):x.days.indexOf(d)>=0)add(x,2,"日柱")}
    else if(x.type==="kong"){var k=xunkong(c.gan[2]+c.zhi[2]);[0,1,3].forEach(function(i){if(k.indexOf(c.zhi[i])>=0)add(x,i,"日柱旬空")})}
  });
  return {byPillar:byPillar,items:items};
}
/* 大運、流年的干支帶到哪些神煞（以命局的日干、年干、年支、日支、月支為準） */
function forGz(pillars,gz){
  var gan=gz.charAt(0), zhi=gz.charAt(1), out=[];
  LIST.forEach(function(x){
    var hit=false;
    if(x.type==="gan")hit=x.basis.some(function(b){var bi=POS.indexOf(b);return !pillars[bi].unknown&&x.map(pillars[bi].gan).indexOf(zhi)>=0});
    else if(x.type==="zhi")hit=x.basis.some(function(b){var bi=POS.indexOf(b);return x.map(pillars[bi].zhi).indexOf(zhi)>=0});
    else if(x.type==="month"){var t=x.map(pillars[1].zhi);hit=t.indexOf(gan)>=0||t.indexOf(zhi)>=0}
    else if(x.type==="kong")hit=xunkong(pillars[2].gan+pillars[2].zhi).indexOf(zhi)>=0;
    if(hit)out.push({key:x.key,name:x.name,kind:x.kind});
  });
  return out;
}

/* ---------- 稱骨（袁天罡稱骨法）：以農曆年干支、月、日、時辰查重量，單位「錢」 ----------
 * 重量表為坊間通行版本（年、月、日、時四表）。歌訣各版本字句差異大，尚未完成校對，CHENGGU_VERSE 先留空，
 * 校對後以 {"21":"……", … "72":"……"} 補入（鍵為錢數）。 */
var CG_YEAR={甲子:12,乙丑:9,丙寅:6,丁卯:7,戊辰:12,己巳:5,庚午:9,辛未:8,壬申:7,癸酉:8,甲戌:15,乙亥:9,丙子:16,丁丑:8,戊寅:8,己卯:19,庚辰:12,辛巳:6,壬午:8,癸未:7,
  甲申:5,乙酉:15,丙戌:6,丁亥:16,戊子:15,己丑:7,庚寅:9,辛卯:12,壬辰:10,癸巳:7,甲午:15,乙未:6,丙申:5,丁酉:14,戊戌:14,己亥:9,庚子:7,辛丑:7,壬寅:9,癸卯:12,
  甲辰:8,乙巳:7,丙午:13,丁未:5,戊申:14,己酉:5,庚戌:9,辛亥:17,壬子:5,癸丑:7,甲寅:12,乙卯:8,丙辰:8,丁巳:6,戊午:19,己未:6,庚申:8,辛酉:16,壬戌:10,癸亥:6};
var CG_MONTH=[6,7,18,9,5,16,9,15,18,8,9,5];
var CG_DAY=[5,10,8,15,16,15,8,16,8,16,9,17,8,17,10,8,9,18,5,15,10,9,8,9,15,18,7,8,16,6];
var CG_HOUR={子:16,丑:6,寅:7,卯:10,辰:9,巳:16,午:10,未:8,申:8,酉:9,戌:6,亥:6};
var CHENGGU_VERSE={};
function chenggu(yearGz,lunarMonth,lunarDay,hourZhi){
  var y=CG_YEAR[yearGz], m=CG_MONTH[Math.abs(lunarMonth)-1], d=CG_DAY[lunarDay-1], h=CG_HOUR[hourZhi];
  if(y==null||m==null||d==null||h==null)return null;
  var w=y+m+d+h;
  return {qian:w,text:fmtWeight(w),parts:{year:y,month:m,day:d,hour:h},verse:CHENGGU_VERSE[w]||null};
}
function fmtWeight(q){var l=Math.floor(q/10), r=q%10, N="〇一二三四五六七八九";return (l?N[l]+"兩":"")+(r?N[r]+"錢":"")}

FT.shensha={LIST:LIST,BY_KEY:BY_KEY,compute:compute,forGz:forGz,xunkong:xunkong,chenggu:chenggu,fmtWeight:fmtWeight,CHENGGU_VERSE:CHENGGU_VERSE};
if(typeof module!=="undefined"&&module.exports)module.exports=FT;
})(typeof globalThis!=="undefined"?globalThis:this);
