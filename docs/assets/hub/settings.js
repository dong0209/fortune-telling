/* 平台設定：主題色、字級、字型、二十四節氣背景、署名、介面語言（繁／簡）、盤面工具列開關。
 * 其他模組用：
 *   SETTINGS.get(k) / SETTINGS.set(k,v) / SETTINGS.all() / SETTINGS.signature() → {text,logo,name,contact,site,url}
 *   SETTINGS.onChange(fn(k,v))
 *   UI.onRender(fn(view,key,params))   每頁 render 完要做的事（app.js route() 會呼叫 UI.afterRender）
 *   UI.isEmbed()                        是否在並排比較的 iframe 裡（embed=1）
 * 設定存在 localStorage「wanxiang.settings」，並登記到命例匯出。
 * 純函式（繁簡轉換、節氣判斷、背景 SVG、設定驗證）放在 UICORE，Node 測試可直接 require 本檔。 */
(function(root){
"use strict";
var KEY="wanxiang.settings", MAX_LOGO=200000;
/* ---------- 選項 ---------- */
var THEME_VARS=["--void","--sky","--panel","--panel-solid","--line","--line-gold","--gold","--gold-bright","--gold-soft"];
var THEMES={
  gold:{n:"星夜金",sw:["#05070F","#F1D58E"],v:null},
  jade:{n:"青碧",sw:["#041210","#9BE3C8"],v:{"--void":"#041210","--sky":"#08201B","--panel":"rgba(10,34,30,.8)","--panel-solid":"#0B2420","--line":"#1F4A40","--line-gold":"rgba(108,198,168,.34)","--gold":"#6CC6A8","--gold-bright":"#9BE3C8","--gold-soft":"rgba(108,198,168,.14)"}},
  cinnabar:{n:"朱砂",sw:["#12060A","#F4A58A"],v:{"--void":"#12060A","--sky":"#1E0B10","--panel":"rgba(40,14,18,.8)","--panel-solid":"#2A0F14","--line":"#4E2630","--line-gold":"rgba(224,122,95,.34)","--gold":"#E07A5F","--gold-bright":"#F4A58A","--gold-soft":"rgba(224,122,95,.14)"}},
  azure:{n:"青花",sw:["#040814","#B5CEF6"],v:{"--void":"#040814","--sky":"#08122A","--panel":"rgba(12,22,48,.8)","--panel-solid":"#0C1834","--line":"#22355F","--line-gold":"rgba(127,168,232,.34)","--gold":"#7FA8E8","--gold-bright":"#B5CEF6","--gold-soft":"rgba(127,168,232,.14)"}},
  violet:{n:"紫氣",sw:["#0A0614","#D8C6F7"],v:{"--void":"#0A0614","--sky":"#140C26","--panel":"rgba(26,16,46,.8)","--panel-solid":"#1A1030","--line":"#3A2A5C","--line-gold":"rgba(183,154,230,.34)","--gold":"#B79AE6","--gold-bright":"#D8C6F7","--gold-soft":"rgba(183,154,230,.14)"}},
  silver:{n:"月白",sw:["#0B0D10","#F2F5FA"],v:{"--void":"#0B0D10","--sky":"#14171C","--panel":"rgba(24,27,33,.82)","--panel-solid":"#181B21","--line":"#333944","--line-gold":"rgba(201,209,222,.32)","--gold":"#C9D1DE","--gold-bright":"#F2F5FA","--gold-soft":"rgba(201,209,222,.12)"}}
};
var FONT_SIZES={s:{n:"小",z:0.92},m:{n:"中",z:1},l:{n:"大",z:1.12},xl:{n:"特大",z:1.26}};
var FONTS={
  auto:{n:"預設搭配",d:"標題宋體、內文黑體、解說楷體",f:null},
  serif:{n:"思源宋體",d:"Noto Serif TC",f:'"Noto Serif TC","Songti TC","PMingLiU",serif'},
  kai:{n:"霞鶩文楷",d:"LXGW WenKai TC",f:'"LXGW WenKai TC","Kaiti TC","DFKai-SB",serif'},
  sans:{n:"思源黑體",d:"Noto Sans TC",f:'"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif'}
};
var THEME_BG={taiwan:{n:"台灣山海",d:"層層山稜與海浪"},japan:{n:"日式",d:"青海波紋與紅日"},world:{n:"世界",d:"經緯線與星點"},mood:{n:"意境",d:"水墨遠山與孤舟"}};
var BG_MODES=["auto","term","taiwan","japan","world","mood","off"];
var DEFAULTS={theme:"gold",fontSize:"m",font:"auto",bg:"auto",bgTerm:"lichun",lang:"hant",sigText:"",sigLogo:"",shareName:"",shareContact:"",toolbar:true};

/* ---------- 二十四節氣：key、名稱、季節、配色（底色兩色＋紋樣兩色）、紋樣 ---------- */
var TERMS=[
  ["lichun","立春",0,"#0B1A17","#16291F","#8FD6A6","#F0B9C6",["sprout"],"東風解凍，萬物開始萌芽"],
  ["yushui","雨水",0,"#0A1820","#13262B","#9ECFE0","#8FD6A6",["rain","sprout"],"雨量漸多，草木吸飽水氣"],
  ["jingzhe","驚蟄",0,"#0F1420","#1A2230","#E8D27A","#9ECFE0",["thunder","rain"],"春雷乍響，蟄伏的蟲醒來"],
  ["chunfen","春分",0,"#141322","#241D2E","#F2A7B8","#8FD6A6",["petal"],"晝夜等長，花開正盛"],
  ["qingming","清明",0,"#0E1A1A","#1A2A27","#B8E0C8","#DDE8E0",["mist","willow"],"天清地明，柳色如煙"],
  ["guyu","穀雨",0,"#0C1A15","#18291C","#9ED38A","#A9D3E6",["rain","grain"],"雨生百穀，春天最後一個節氣"],
  ["lixia","立夏",1,"#0E1A12","#1C2A18","#F2C46B","#7FCB9A",["sun","sprout"],"夏天開始，萬物長大"],
  ["xiaoman","小滿",1,"#141A0E","#262A14","#E6D27A","#9ED38A",["grain"],"麥粒漸滿，還未全熟"],
  ["mangzhong","芒種",1,"#16180C","#2A2814","#F0C35A","#C9DE8A",["grain","rain"],"有芒的作物收成、播種"],
  ["xiazhi","夏至",1,"#1A140A","#2E1E0E","#FFC266","#FF8A5B",["rays","sun"],"白天最長，陽氣最盛"],
  ["xiaoshu","小暑",1,"#0A1A1E","#10282C","#6FD3CF","#FFC266",["wave"],"暑氣上升，溫風吹來"],
  ["dashu","大暑",1,"#1E0E0A","#301610","#FF8A5B","#FFC266",["sun","rays","wave"],"一年最熱的時候"],
  ["liqiu","立秋",2,"#1A160A","#2A2110","#E8B24F","#C9DE8A",["leaf"],"秋天開始，涼風將至"],
  ["chushu","處暑",2,"#18130C","#26201A","#E0B486","#C8CDD8",["cloud","leaf"],"暑氣到此為止"],
  ["bailu","白露",2,"#0E141C","#18202C","#DDE6F2","#E8B24F",["dew"],"夜涼，草葉上結出露水"],
  ["qiufen","秋分",2,"#160F0C","#261A14","#F2C88C","#E07A50",["moon","leaf"],"晝夜再度等長，秋色平分"],
  ["hanlu","寒露",2,"#0E1018","#1A1A26","#C9D6EA","#E07A50",["dew","leaf"],"露水更冷，快要凝結"],
  ["shuangjiang","霜降",2,"#120E14","#221A24","#E8EEF6","#C9604A",["frost","leaf"],"開始降霜，秋天最後一個節氣"],
  ["lidong","立冬",3,"#0B0F18","#151C2A","#B9C8E0","#E8EEF6",["cloud","frost"],"冬天開始，萬物收藏"],
  ["xiaoxue","小雪",3,"#0A0E1A","#141B2E","#DCE8FF","#9FB8E6",["snow"],"北方開始飄雪"],
  ["daxue","大雪",3,"#080C18","#121A30","#F2F6FF","#B9C8E0",["snow","snowheavy"],"雪下得更大更密"],
  ["dongzhi","冬至",3,"#07091A","#10142E","#F6E7B0","#DCE8FF",["moon","snow"],"黑夜最長，此後白天漸長"],
  ["xiaohan","小寒",3,"#080D16","#101A28","#CFE3F5","#8FB3E8",["ice","snow"],"天氣寒冷，還未到極點"],
  ["dahan","大寒",3,"#06090F","#0E1520","#E6F0FA","#F0B9C6",["ice","frost","snow"],"最冷的時候，春天就在後面"]
];
var TERM_INDEX={}, NAME2KEY={};
var SIMP_NAMES=["立春","雨水","惊蛰","春分","清明","谷雨","立夏","小满","芒种","夏至","小暑","大暑","立秋","处暑","白露","秋分","寒露","霜降","立冬","小雪","大雪","冬至","小寒","大寒"];
TERMS.forEach(function(t,i){TERM_INDEX[t[0]]=i;NAME2KEY[t[1]]=t[0];NAME2KEY[SIMP_NAMES[i]]=t[0]});
var SEASONS=["春","夏","秋","冬"];
function termList(){return TERMS.map(function(t){return {key:t[0],name:t[1],season:SEASONS[t[2]],color:t[5],text:t[8]}})}
/* 給日期回傳當天所在節氣的 key（節氣當天就算新節氣）。SolarLib 是 lunar-javascript 的 Solar */
function termKey(date,SolarLib){
  var s=SolarLib.fromYmd(date.getFullYear(),date.getMonth()+1,date.getDate()), l=s.getLunar();
  var jq=l.getPrevJieQi(true), name=jq.getName();
  if(NAME2KEY[name])return NAME2KEY[name];
  if(/^[A-Z_]+$/.test(name)){var k=name.toLowerCase().replace(/_/g,"");if(TERM_INDEX[k]!=null)return k}
  return null;
}

/* ---------- 背景 SVG（程式產生，原創抽象圖樣） ---------- */
function seeded(str){var h=5381;for(var i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))|0;var s=h>>>0||1;
  return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function n0(x){return Math.round(x)}
function n1(x){return Math.round(x*10)/10}
var MOTIF={
  sprout:function(r,a,b,d){var s="";for(var i=0;i<12*d;i++){var x=r()*1200,h=90+r()*240,bd=(r()-0.5)*90;
    s+='<path d="M'+n0(x)+' 800Q'+n0(x+bd)+' '+n0(800-h*0.6)+' '+n0(x+bd*1.5)+' '+n0(800-h)+'" stroke="'+a+'" stroke-width="2" stroke-opacity=".24" fill="none"/>'+
      '<ellipse cx="'+n0(x+bd*1.2)+'" cy="'+n0(800-h*0.72)+'" rx="15" ry="5" fill="'+a+'" fill-opacity=".2" transform="rotate('+n0(r()*60-30)+' '+n0(x+bd*1.2)+' '+n0(800-h*0.72)+')"/>'}return s},
  rain:function(r,a,b,d){var s='<g stroke="'+b+'" stroke-width="1.2" stroke-opacity=".16">';for(var i=0;i<80*d;i++){var x=r()*1300,y=r()*800,l=26+r()*42;s+='<line x1="'+n0(x)+'" y1="'+n0(y)+'" x2="'+n0(x-9)+'" y2="'+n0(y+l)+'"/>'}return s+'</g>'},
  thunder:function(r,a){var s="";for(var k=0;k<2;k++){var x=250+r()*700,y=0,p=[n0(x)+","+0];for(var i=0;i<7;i++){y+=50+r()*60;x+=(i%2?1:-1)*(25+r()*50);p.push(n0(x)+","+n0(y))}
    s+='<polyline points="'+p.join(" ")+'" stroke="'+a+'" stroke-width="14" stroke-opacity=".05" fill="none"/><polyline points="'+p.join(" ")+'" stroke="'+a+'" stroke-width="2.5" stroke-opacity=".3" fill="none"/>'}return s},
  petal:function(r,a,b,d){var s="";for(var i=0;i<46*d;i++){var x=r()*1200,y=r()*800,c=r()<0.75?a:b;s+='<ellipse cx="'+n0(x)+'" cy="'+n0(y)+'" rx="'+n0(7+r()*8)+'" ry="'+n0(4+r()*3)+'" fill="'+c+'" fill-opacity="'+n1(0.08+r()*0.18)+'" transform="rotate('+n0(r()*180)+' '+n0(x)+' '+n0(y)+')"/>'}return s},
  mist:function(r,a,b){var s='<g filter="url(#bl)">';for(var i=0;i<6;i++)s+='<ellipse cx="'+n0(r()*1200)+'" cy="'+n0(320+r()*440)+'" rx="'+n0(380+r()*320)+'" ry="'+n0(40+r()*50)+'" fill="'+b+'" fill-opacity=".07"/>';return s+'</g>'},
  willow:function(r,a){var s="";for(var i=0;i<9;i++){var x=r()*1200,h=260+r()*360;s+='<path d="M'+n0(x)+' 0C'+n0(x+30)+' '+n0(h*0.35)+' '+n0(x-30)+' '+n0(h*0.7)+' '+n0(x+12)+' '+n0(h)+'" stroke="'+a+'" stroke-width="1.6" stroke-opacity=".22" stroke-dasharray="7 9" fill="none"/>'}return s},
  grain:function(r,a,b,d){var s="";for(var i=0;i<70*d;i++){var x=r()*1200,h=60+r()*170,t=800-h;s+='<line x1="'+n0(x)+'" y1="800" x2="'+n0(x+6)+'" y2="'+n0(t)+'" stroke="'+a+'" stroke-opacity=".16" stroke-width="1.5"/><ellipse cx="'+n0(x+6)+'" cy="'+n0(t)+'" rx="3" ry="11" fill="'+a+'" fill-opacity=".26"/>'}return s},
  sun:function(r,a){return '<circle cx="960" cy="170" r="230" fill="url(#gl)"/><circle cx="960" cy="170" r="110" fill="'+a+'" fill-opacity=".16"/><circle cx="960" cy="170" r="160" fill="none" stroke="'+a+'" stroke-opacity=".14"/><circle cx="960" cy="170" r="215" fill="none" stroke="'+a+'" stroke-opacity=".08"/>'},
  rays:function(r,a){var s='<g stroke="'+a+'" stroke-opacity=".05">';for(var i=0;i<16;i++){var ang=(100+i*6+r()*3)*Math.PI/180;s+='<line x1="1150" y1="-40" x2="'+n0(1150+1500*Math.cos(ang))+'" y2="'+n0(-40+1500*Math.sin(ang))+'" stroke-width="'+n0(18+r()*36)+'"/>'}return s+'</g>'},
  wave:function(r,a,b){var s="";for(var i=0;i<7;i++){var y=430+i*55,amp=10+r()*16,ph=r()*100,dd="M-100 "+y;for(var x=-100;x<1300;x+=100)dd+="Q"+n0(x+50+ph%50)+" "+n0(y+((x/100)%2?amp:-amp))+" "+(x+100)+" "+y;
    s+='<path d="'+dd+'" stroke="'+(i%2?b:a)+'" stroke-width="2" stroke-opacity="'+n1(0.08+i*0.02)+'" fill="none"/>'}return s},
  leaf:function(r,a,b,d){var s="";for(var i=0;i<24*d;i++){var x=r()*1200,y=r()*800,sc=0.8+r()*1.6,c=r()<0.6?a:b;
    s+='<g transform="translate('+n0(x)+' '+n0(y)+') rotate('+n0(r()*360)+') scale('+n1(sc)+')"><path d="M0-18C12-8 12 8 0 18C-12 8-12-8 0-18Z" fill="'+c+'" fill-opacity="'+n1(0.1+r()*0.16)+'"/><line x1="0" y1="-16" x2="0" y2="16" stroke="'+c+'" stroke-opacity=".25"/></g>'}return s},
  cloud:function(r,a,b){var s="";for(var i=0;i<5;i++){var x=r()*1200,y=60+r()*500,w=60+r()*60;s+='<g fill="'+b+'" fill-opacity=".06"><circle cx="'+n0(x)+'" cy="'+n0(y)+'" r="'+n0(w)+'"/><circle cx="'+n0(x+w)+'" cy="'+n0(y+10)+'" r="'+n0(w*0.8)+'"/><circle cx="'+n0(x-w*0.9)+'" cy="'+n0(y+16)+'" r="'+n0(w*0.7)+'"/><rect x="'+n0(x-w*1.6)+'" y="'+n0(y+10)+'" width="'+n0(w*3.3)+'" height="'+n0(w*0.75)+'" rx="'+n0(w*0.37)+'"/></g>'}return s},
  dew:function(r,a,b,d){var s="";for(var i=0;i<56*d;i++){var x=r()*1200,y=r()*800,rr=2+r()*6;s+='<circle cx="'+n0(x)+'" cy="'+n0(y)+'" r="'+n1(rr)+'" fill="none" stroke="'+a+'" stroke-opacity=".3"/><circle cx="'+n1(x-rr*0.3)+'" cy="'+n1(y-rr*0.3)+'" r="'+n1(rr*0.3)+'" fill="'+a+'" fill-opacity=".4"/>'}return s},
  moon:function(r,a){return '<circle cx="880" cy="210" r="210" fill="url(#gl)"/><circle cx="880" cy="210" r="88" fill="'+a+'" fill-opacity=".22"/><path d="M0 700Q200 620 420 680T860 650T1200 690V800H0Z" fill="#000" fill-opacity=".25"/>'},
  frost:function(r,a,b,d){var s='<g stroke="'+a+'" stroke-width="1" stroke-opacity=".3">';for(var i=0;i<28*d;i++){var x=r()*1200,y=r()*800,l=8+r()*14;for(var k=0;k<3;k++){var g=k*Math.PI/3+r()*0.2,dx=l*Math.cos(g),dy=l*Math.sin(g);s+='<line x1="'+n1(x-dx)+'" y1="'+n1(y-dy)+'" x2="'+n1(x+dx)+'" y2="'+n1(y+dy)+'"/>'}}return s+'</g>'},
  snow:function(r,a,b,d){var s="";for(var i=0;i<100*d;i++)s+='<circle cx="'+n0(r()*1200)+'" cy="'+n0(r()*800)+'" r="'+n1(0.8+r()*2.6)+'" fill="'+a+'" fill-opacity="'+n1(0.22+r()*0.4)+'"/>';return s},
  snowheavy:function(r,a,b){var s="";for(var i=0;i<8;i++){var x=r()*1200,y=r()*800,l=14+r()*14;s+='<g stroke="'+b+'" stroke-opacity=".35" stroke-width="1.4">';for(var k=0;k<3;k++){var g=k*Math.PI/3,dx=l*Math.cos(g),dy=l*Math.sin(g);s+='<line x1="'+n1(x-dx)+'" y1="'+n1(y-dy)+'" x2="'+n1(x+dx)+'" y2="'+n1(y+dy)+'"/>'}s+='</g>'}return s+'<path d="M0 740Q300 700 600 735T1200 720V800H0Z" fill="'+a+'" fill-opacity=".08"/>'},
  ice:function(r,a){var s='<g stroke="'+a+'" stroke-width="1.2" stroke-opacity=".17" fill="none">';for(var i=0;i<7;i++){var x=r()*1200,y=r()*800,p=[n0(x)+","+n0(y)];for(var k=0;k<6;k++){var g=r()*Math.PI*2,l=40+r()*90;x+=l*Math.cos(g);y+=l*Math.sin(g);p.push(n0(x)+","+n0(y))}s+='<polyline points="'+p.join(" ")+'"/>'}return s+'</g>'}
};
function svgWrap(c0,c1,glow,body,mark,markColor){
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">'+
    '<defs><linearGradient id="bg" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="'+c0+'"/><stop offset="1" stop-color="'+c1+'"/></linearGradient>'+
    '<radialGradient id="gl"><stop offset="0" stop-color="'+glow+'" stop-opacity=".28"/><stop offset="1" stop-color="'+glow+'" stop-opacity="0"/></radialGradient>'+
    '<filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="28"/></filter></defs>'+
    '<rect width="1200" height="800" fill="url(#bg)"/>'+body+
    (mark?'<text x="1130" y="80" font-size="112" font-family="serif" fill="'+markColor+'" fill-opacity=".07" writing-mode="tb" letter-spacing="14">'+mark+'</text>':"")+'</svg>';
}
function termSVG(key){
  var t=TERMS[TERM_INDEX[key]];if(!t)return null;
  var r=seeded("term-"+key), body="";
  t[7].forEach(function(m,i){body+=MOTIF[m](r,t[5],t[6],i===0?1:0.6)});
  return svgWrap(t[3],t[4],t[5],body,t[1],t[5]);
}
function themeSVG(key){
  var r=seeded("theme-"+key), s="";
  if(key==="taiwan"){
    s='<circle cx="300" cy="190" r="200" fill="url(#gl)"/><circle cx="300" cy="190" r="46" fill="#F6E7B0" fill-opacity=".18"/>';
    var layers=[["#16324A",.55,430,180],["#10283D",.7,500,140],["#0A1D2E",.85,570,110]];
    layers.forEach(function(L,li){var d="M0 800L0 "+L[2];for(var x=0;x<=1200;x+=60){var peak=(li===0&&x>540&&x<720)?L[3]*1.6:L[3];d+="L"+x+" "+n0(L[2]-r()*peak+(x%120?20:0))}d+="L1200 800Z";s+='<path d="'+d+'" fill="'+L[0]+'" fill-opacity="'+L[1]+'"/>'});
    for(var i=0;i<6;i++){var y=650+i*26,dd="M-60 "+y;for(var x2=-60;x2<1260;x2+=80)dd+="q40 "+(i%2?-8:8)+" 80 0";s+='<path d="'+dd+'" stroke="#7FD3E0" stroke-opacity="'+n1(0.08+i*0.03)+'" stroke-width="1.6" fill="none"/>'}
    return svgWrap("#081426","#0E2A3A","#F6E7B0",s,"","");
  }
  if(key==="japan"){
    s='<circle cx="880" cy="240" r="250" fill="url(#gl)"/><circle cx="880" cy="240" r="120" fill="#D9644B" fill-opacity=".3"/>';
    s+='<g fill="none" stroke="#C9D6EA" stroke-opacity=".1" stroke-width="2">';
    for(var row=0;row<6;row++){var yy=480+row*55;for(var x3=(row%2?-60:0);x3<1300;x3+=120){[58,42,26].forEach(function(rr){s+='<path d="M'+(x3-rr)+' '+yy+'a'+rr+' '+rr+' 0 0 1 '+(rr*2)+' 0"/>'})}}
    s+='</g>';
    for(var c=0;c<3;c++){var cy=120+c*110+r()*30,cx=r()*700;s+='<rect x="'+n0(cx)+'" y="'+n0(cy)+'" width="'+n0(260+r()*200)+'" height="16" rx="8" fill="#E8D9B0" fill-opacity=".08"/>'}
    return svgWrap("#0B1028","#1A1638","#D9644B",s,"","");
  }
  if(key==="world"){
    s='<g fill="none" stroke="#7FA8E8" stroke-opacity=".16" stroke-width="1.4"><circle cx="820" cy="420" r="300"/>';
    for(var m=1;m<6;m++)s+='<ellipse cx="820" cy="420" rx="'+n0(300*Math.cos(m*Math.PI/12))+'" ry="300"/>';
    for(var p=-2;p<=2;p++){var yy2=420+p*100,hw=Math.sqrt(300*300-(p*100)*(p*100));s+='<line x1="'+n0(820-hw)+'" y1="'+yy2+'" x2="'+n0(820+hw)+'" y2="'+yy2+'"/>'}
    s+='</g><circle cx="820" cy="420" r="340" fill="url(#gl)"/>';
    var pts=[];for(var k=0;k<60;k++){var px=r()*1200,py=r()*800;pts.push([px,py]);s+='<circle cx="'+n0(px)+'" cy="'+n0(py)+'" r="'+n1(0.8+r()*1.8)+'" fill="#DCE8FF" fill-opacity="'+n1(0.25+r()*0.4)+'"/>'}
    s+='<polyline points="'+pts.slice(0,6).map(function(q){return n0(q[0])+","+n0(q[1])}).join(" ")+'" stroke="#DCE8FF" stroke-opacity=".12" fill="none"/>';
    return svgWrap("#040A1C","#0A1A36","#7FA8E8",s,"","");
  }
  if(key==="mood"){
    s='<g filter="url(#bl)">';for(var b=0;b<5;b++)s+='<ellipse cx="'+n0(r()*1200)+'" cy="'+n0(200+r()*400)+'" rx="'+n0(160+r()*260)+'" ry="'+n0(60+r()*90)+'" fill="#B9C2C8" fill-opacity=".06"/>';s+='</g>';
    s+='<path d="M0 520Q120 420 240 470T480 420T760 480T1000 410T1200 470V800H0Z" fill="#2A3036" fill-opacity=".45"/><path d="M0 590Q180 520 380 570T760 540T1200 580V800H0Z" fill="#14181C" fill-opacity=".6"/>';
    for(var w=0;w<5;w++)s+='<line x1="'+n0(150+r()*300)+'" y1="'+(640+w*22)+'" x2="'+n0(700+r()*400)+'" y2="'+(640+w*22)+'" stroke="#C9D1DE" stroke-opacity=".08"/>';
    s+='<path d="M720 662h70l-10 10h-50z" fill="#C9D1DE" fill-opacity=".22"/><line x1="752" y1="662" x2="752" y2="630" stroke="#C9D1DE" stroke-opacity=".22"/>';
    s+='<g stroke="#C9D1DE" stroke-opacity=".3" stroke-width="1.6" fill="none"><path d="M300 200q10-8 20 0q10-8 20 0"/><path d="M350 170q7-6 14 0q7-6 14 0"/><path d="M270 235q6-5 12 0q6-5 12 0"/></g>';
    return svgWrap("#0E1114","#1C2126","#C9D1DE",s,"","");
  }
  return null;
}
var svgCache={};
function bgSVG(key){if(!svgCache[key])svgCache[key]=TERM_INDEX[key]!=null?termSVG(key):themeSVG(key);return svgCache[key]}
function bgURL(key){var s=bgSVG(key);return s?'url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)+'")':"none"}

/* ---------- 繁簡轉換（字對字；table 是 vendor/zh-chars.js 的 ZH_CHARS） ---------- */
var mapCache={};
function charMap(table,dir){
  if(!table||!table[dir])return null;
  var c=mapCache[dir];if(c&&c.src===table)return c.m;
  var a=table[dir][0], b=table[dir][1], m={};
  for(var i=0;i<a.length;i++)m[a.charAt(i)]=b.charAt(i);
  mapCache[dir]={src:table,m:m};return m;
}
function conv(str,table,dir){
  if(!str)return str;var m=charMap(table,dir);if(!m)return str;
  var out="",ch,hit=false;
  for(var i=0;i<str.length;i++){ch=str.charAt(i);if(m[ch]){out+=m[ch];hit=true}else out+=ch}
  return hit?out:str;
}
function toSimp(str,table){return conv(str,table||root.ZH_CHARS,"t2s")}
function toTrad(str,table){return conv(str,table||root.ZH_CHARS,"s2t")}

/* ---------- 設定存取與驗證 ---------- */
function cut(s,n){var a=Array.from?Array.from(s):s.split("");return a.slice(0,n).join("")}
function str(v){return v==null?"":String(v)}
function sanitize(k,v){
  switch(k){
    case "theme":return THEMES[v]?v:DEFAULTS.theme;
    case "fontSize":return FONT_SIZES[v]?v:DEFAULTS.fontSize;
    case "font":return FONTS[v]?v:DEFAULTS.font;
    case "bg":return BG_MODES.indexOf(v)>=0?v:DEFAULTS.bg;
    case "bgTerm":return TERM_INDEX[v]!=null?v:DEFAULTS.bgTerm;
    case "lang":return v==="hans"?"hans":"hant";
    case "sigText":return cut(str(v).replace(/[\r\n\t]+/g," ").trim(),10);
    case "sigLogo":return typeof v==="string"&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(v)&&v.length<=MAX_LOGO?v:"";
    case "shareName":return cut(str(v).replace(/[\r\n\t]+/g," ").trim(),20);
    case "shareContact":return cut(str(v).replace(/[\r\n\t]+/g," ").trim(),40);
    case "toolbar":return !(v===false||v==="0"||v==="false"||v===0);
  }
  return undefined;
}
function createStore(storage){
  function read(){
    var o={};try{o=JSON.parse(storage.getItem(KEY))||{}}catch(e){o={}}
    var r={};Object.keys(DEFAULTS).forEach(function(k){r[k]=o[k]===undefined?DEFAULTS[k]:sanitize(k,o[k])});return r;
  }
  return {
    all:read,
    get:function(k){return read()[k]},
    set:function(k,v){
      if(!Object.prototype.hasOwnProperty.call(DEFAULTS,k))throw new Error("沒有這個設定："+k);
      var o=read();o[k]=sanitize(k,v);
      try{storage.setItem(KEY,JSON.stringify(o))}catch(e){throw new Error("儲存失敗，可能是瀏覽器空間不足（LOGO 圖片請縮小）")}
      return o[k];
    },
    reset:function(){storage.removeItem(KEY)}
  };
}

var CORE={KEY:KEY,MAX_LOGO:MAX_LOGO,DEFAULTS:DEFAULTS,THEMES:THEMES,FONT_SIZES:FONT_SIZES,FONTS:FONTS,THEME_BG:THEME_BG,BG_MODES:BG_MODES,
  terms:termList,termKey:termKey,bgSVG:bgSVG,bgURL:bgURL,toSimp:toSimp,toTrad:toTrad,sanitize:sanitize,createStore:createStore};
root.UICORE=CORE;
if(typeof module!=="undefined"&&module.exports)module.exports=CORE;
if(typeof document==="undefined"||typeof root.HUB==="undefined")return;

/* =================== 以下只在瀏覽器執行 =================== */
var HUB=root.HUB, esc=HUB.esc, store=createStore(localStorage), listeners=[];
var UI=root.UI=root.UI||{};
UI.hooks=UI.hooks||[];
UI.onRender=function(fn){UI.hooks.push(fn)};
UI.afterRender=function(view,key,params){UI.hooks.forEach(function(fn){try{fn(view,key,params||{})}catch(e){console.error(e)}})};
/* embed 模式（並排比較的 iframe）：隱藏 header、底部分頁與工具列；在 iframe 內換頁也保持 */
var EMBED=false;
function syncEmbed(){var p=HUB.parse().params;EMBED=p.embed==="1"||(EMBED&&root.top!==root.self);document.body.classList.toggle("wx-embed",EMBED)}
UI.isEmbed=function(){return EMBED};
root.addEventListener("hashchange",syncEmbed);syncEmbed();

function signature(){var a=store.all();return {text:a.sigText,logo:a.sigLogo,name:a.shareName||a.sigText,contact:a.shareContact,site:"萬象羅盤",
  url:location.host?location.host+location.pathname.replace(/index\.html$/,""):""}}
root.SETTINGS={
  get:store.get,all:store.all,signature:signature,
  set:function(k,v){var r=store.set(k,v);apply();listeners.forEach(function(fn){try{fn(k,r)}catch(e){console.error(e)}});return r},
  reset:function(){store.reset();apply();listeners.forEach(function(fn){try{fn(null,null)}catch(e){}})},
  onChange:function(fn){listeners.push(fn)},
  currentTerm:function(){try{return termKey(new Date(),root.Solar)}catch(e){return null}}
};
if(root.CASES&&CASES.registerExport)CASES.registerExport(KEY);

/* ---------- 套用 ---------- */
var bgEl=null, langOn=false, obs=null;
function bgKeyOf(a){
  if(a.bg==="off")return null;
  if(a.bg==="auto")return SETTINGS.currentTerm();
  if(a.bg==="term")return a.bgTerm;
  return a.bg;
}
function applyBg(a){
  var k=bgKeyOf(a||store.all());
  document.body.classList.toggle("wx-has-bg",!!k);
  if(!k){if(bgEl){bgEl.remove();bgEl=null}return}
  if(!bgEl){bgEl=document.createElement("div");bgEl.id="wxBg";bgEl.setAttribute("aria-hidden","true");document.body.insertBefore(bgEl,document.body.firstChild)}
  if(bgEl.getAttribute("data-k")!==k){bgEl.setAttribute("data-k",k);bgEl.style.backgroundImage=bgURL(k)}
}
function apply(){
  var a=store.all(), de=document.documentElement, st=de.style, t=THEMES[a.theme].v;
  THEME_VARS.forEach(function(v){st.removeProperty(v)});
  if(t)Object.keys(t).forEach(function(k){st.setProperty(k,t[k])});
  var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",t?t["--void"]:"#05070F");
  st.setProperty("--wx-zoom",String(FONT_SIZES[a.fontSize].z));
  de.setAttribute("data-wx-fs",a.fontSize);
  var f=FONTS[a.font].f;
  if(f){st.setProperty("--f-body",f);st.setProperty("--f-read",f)}else{st.removeProperty("--f-body");st.removeProperty("--f-read")}
  applyBg(a);
  applyLang(a.lang);
}
/* ---------- 簡體介面：DOM 文字節點即時轉換 ---------- */
var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1};
var ATTRS=["placeholder","title","aria-label"];
function convEl(el){
  ATTRS.forEach(function(a){var v=el.getAttribute&&el.getAttribute(a);if(v){var n=toSimp(v);if(n!==v)el.setAttribute(a,n)}});
  if(el.tagName==="INPUT"&&(el.type==="button"||el.type==="submit")&&el.value){var n=toSimp(el.value);if(n!==el.value)el.value=n}
}
function skipped(node){for(var e=node.nodeType===1?node:node.parentNode;e&&e!==document.body;e=e.parentNode){if(SKIP[e.tagName]||e.isContentEditable||(e.hasAttribute&&e.hasAttribute("data-no-conv")))return true}return false}
function convertTree(node){
  if(!node)return;
  if(node.nodeType===3){if(!skipped(node)){var v=node.nodeValue,n=toSimp(v);if(n!==v)node.nodeValue=n}return}
  if(node.nodeType!==1||skipped(node))return;
  convEl(node);
  var w=document.createTreeWalker(node,5,{acceptNode:function(x){if(x.nodeType===1)return SKIP[x.tagName]||x.hasAttribute("data-no-conv")||x.isContentEditable?2:1;return 1}});
  var x;while((x=w.nextNode())){if(x.nodeType===3){var v2=x.nodeValue,n2=toSimp(v2);if(n2!==v2)x.nodeValue=n2}else convEl(x)}
}
function convTitle(){var t=toSimp(document.title);if(t!==document.title)document.title=t}
function applyLang(l){
  if(l==="hans"){
    if(langOn)return;langOn=true;
    HUB.load("assets/vendor/zh-chars.js").then(function(){
      if(!langOn)return;
      document.documentElement.lang="zh-Hans";
      convertTree(document.body);convTitle();
      obs=new MutationObserver(function(recs){
        recs.forEach(function(r){
          if(r.type==="characterData")convertTree(r.target);
          else if(r.type==="attributes")convEl(r.target);
          else for(var i=0;i<r.addedNodes.length;i++)convertTree(r.addedNodes[i]);
        });
      });
      obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
      var te=document.querySelector("title");if(te)new MutationObserver(function(){if(langOn)convTitle()}).observe(te,{childList:true,characterData:true,subtree:true});
    }).catch(function(e){console.error(e);langOn=false});
  }else if(langOn){
    /* 改回繁體：重新載入，讓所有文字回到原文 */
    langOn=false;if(obs)obs.disconnect();location.reload();
  }
}
UI.onRender(function(){applyBg()});

/* ---------- 頁首「設定」入口 ---------- */
(function(){
  var nav=document.querySelector(".top-nav"), top=document.querySelector(".hub-top"), acc=document.getElementById("account");
  if(nav&&!nav.querySelector('[data-tab="settings"]')){var a=document.createElement("a");a.href="#/settings";a.setAttribute("data-tab","settings");a.textContent="設定";nav.appendChild(a)}
  if(top&&acc&&!document.getElementById("wxGear")){var g=document.createElement("a");g.id="wxGear";g.className="wx-gear";g.href="#/settings";g.setAttribute("aria-label","設定");g.innerHTML='<span aria-hidden="true">⚙</span>';top.insertBefore(g,acc)}
})();

/* ---------- 設定頁 ---------- */
function readLogo(file){
  return new Promise(function(res,rej){
    if(!file||!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type))return rej(new Error("請選擇 PNG、JPG、WebP 或 GIF 圖片"));
    if(file.size>3*1024*1024)return rej(new Error("圖片太大，請小於 3 MB"));
    var fr=new FileReader();
    fr.onerror=function(){rej(new Error("讀取圖片失敗"))};
    fr.onload=function(){
      var img=new Image();
      img.onerror=function(){rej(new Error("無法辨識這張圖片"))};
      img.onload=function(){
        var max=256, s=Math.min(1,max/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height));
        var c=document.createElement("canvas");c.width=Math.max(1,Math.round((img.naturalWidth||img.width)*s));c.height=Math.max(1,Math.round((img.naturalHeight||img.height)*s));
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        var d=c.toDataURL("image/png");
        if(d.length>MAX_LOGO){d=c.toDataURL("image/webp",0.85);if(d.indexOf("data:image/webp")!==0||d.length>MAX_LOGO)d=c.toDataURL("image/jpeg",0.85)}
        if(d.length>MAX_LOGO)return rej(new Error("壓縮後仍超過 150 KB，請換一張較簡單的圖"));
        res(d);
      };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}
function radios(name,opts,cur,cls){
  return '<div class="wx-opts '+(cls||"")+'" role="radiogroup">'+Object.keys(opts).map(function(k){var o=opts[k];
    return '<label class="wx-opt'+(k===cur?" on":"")+'"><input type="radio" name="'+name+'" value="'+k+'"'+(k===cur?" checked":"")+'><span>'+esc(o.n)+'</span>'+(o.d?'<small>'+esc(o.d)+'</small>':"")+'</label>'}).join("")+'</div>';
}
function sigPreview(){
  var s=signature();
  return '<div class="wx-sigprev">'+(s.logo?'<img src="'+esc(s.logo)+'" alt="LOGO">':'<span class="wx-sigprev-ph">LOGO</span>')+
    '<div><b>'+esc(s.name||"（尚未填寫名字）")+'</b><small>'+esc(s.contact||"聯絡方式")+'</small></div><span class="wx-sigprev-site">萬象羅盤<small>'+esc(s.url)+'</small></span></div>';
}
HUB.register("settings",{title:"設定",tab:"settings",render:function(el){
  var a=store.all(), terms=termList(), cur=SETTINGS.currentTerm(), curT=cur?terms[TERM_INDEX[cur]]:null;
  var sw=Object.keys(THEMES).map(function(k){var t=THEMES[k];
    return '<label class="wx-swatch'+(k===a.theme?" on":"")+'"><input type="radio" name="wxTheme" value="'+k+'"'+(k===a.theme?" checked":"")+'><i style="background:linear-gradient(135deg,'+t.sw[0]+' 0 50%,'+t.sw[1]+' 50%)"></i><span>'+esc(t.n)+'</span></label>'}).join("");
  var fontOpts={};Object.keys(FONTS).forEach(function(k){fontOpts[k]={n:FONTS[k].n,d:FONTS[k].d}});
  var thumbs=terms.map(function(t){var on=(a.bg==="term"&&a.bgTerm===t.key);
    return '<button type="button" class="wx-thumb'+(on?" on":"")+'" data-bg="term" data-term="'+t.key+'" style="background-image:'+esc(bgURL(t.key))+'" title="'+esc(t.name+"："+t.text)+'"><b>'+esc(t.name)+'</b>'+(t.key===cur?'<small>今天</small>':"")+'</button>'}).join("");
  var themesT=Object.keys(THEME_BG).map(function(k){var t=THEME_BG[k];
    return '<button type="button" class="wx-thumb wide'+(a.bg===k?" on":"")+'" data-bg="'+k+'" style="background-image:'+esc(bgURL(k))+'" title="'+esc(t.d)+'"><b>'+esc(t.n)+'</b><small>'+esc(t.d)+'</small></button>'}).join("");
  el.innerHTML='<header class="page-head"><div class="crumbs"><a href="#/">萬象羅盤</a> · <a href="#/me">我的</a></div><h1>設定</h1><p>外觀、背景、署名與介面語言。設定只存在這台裝置，匯出命例時會一起備份。</p></header>'+
    '<section class="panel-box pad"><h2 class="wx-h2">主題色</h2><div class="wx-swatches" role="radiogroup" aria-label="主題色">'+sw+'</div>'+
      '<h2 class="wx-h2">字級</h2>'+radios("wxFs",FONT_SIZES,a.fontSize,"row")+
      '<h2 class="wx-h2">字型</h2>'+radios("wxFont",fontOpts,a.font)+
      '<p class="wx-fontprev" id="wxFontPrev">天地玄黃，宇宙洪荒。日月盈昃，辰宿列張。<br><span class="small muted">這段文字會用你選的字型顯示。</span></p></section>'+
    '<section class="panel-box pad"><h2 class="wx-h2">背景</h2><p class="small muted" style="margin-top:0">背景圖樣由程式依節氣的色調與意象產生（原創抽象圖，不使用照片）。'+(curT?'今天是「'+esc(curT.name)+'」：'+esc(curT.text)+'。':"")+'</p>'+
      '<div class="wx-opts row" role="radiogroup" aria-label="背景模式">'+
        '<button type="button" class="wx-opt'+(a.bg==="auto"?" on":"")+'" data-bg="auto"><span>依節氣自動更換</span></button>'+
        '<button type="button" class="wx-opt'+(a.bg==="off"?" on":"")+'" data-bg="off"><span>關閉（只留星空）</span></button></div>'+
      '<h3 class="wx-h3">固定一個節氣</h3><div class="wx-thumbs">'+thumbs+'</div>'+
      '<h3 class="wx-h3">主題背景</h3><div class="wx-thumbs">'+themesT+'</div></section>'+
    '<section class="panel-box pad"><h2 class="wx-h2">署名</h2><p class="small muted" style="margin-top:0">署名會出現在命盤中宮（盤面署名）與分享圖底部。適合老師、工作室使用。</p>'+
      '<div class="form-grid">'+
        '<div class="field"><label for="wxSigText">盤面署名（最多 10 字）</label><input id="wxSigText" maxlength="10" value="'+esc(a.sigText)+'" placeholder="例如 星語工作室"><small class="muted" id="wxSigCnt"></small></div>'+
        '<div class="field"><label for="wxShareName">分享圖名字（留空就用盤面署名）</label><input id="wxShareName" maxlength="20" value="'+esc(a.shareName)+'"></div>'+
        '<div class="field"><label for="wxShareContact">聯絡方式</label><input id="wxShareContact" maxlength="40" value="'+esc(a.shareContact)+'" placeholder="例如 LINE ID 或網址"></div>'+
      '</div>'+
      '<div class="field"><span class="lab">LOGO（PNG、JPG、WebP，會自動縮到 256 像素以內，上限 150 KB）</span><div class="wx-logo-row"><input type="file" id="wxLogo" accept="image/png,image/jpeg,image/webp,image/gif"><button type="button" class="btn-text" id="wxLogoDel"'+(a.sigLogo?"":" hidden")+'>移除 LOGO</button><span class="small muted" role="status" id="wxLogoMsg"></span></div></div>'+
      '<p class="small muted" style="margin:10px 0 4px">分享圖底部預覽</p><div id="wxSigPrev">'+sigPreview()+'</div>'+
      '<p style="margin:10px 0 0"><button type="button" class="btn-line" id="wxSigTest">產生範例分享圖</button></p></section>'+
    '<section class="panel-box pad"><h2 class="wx-h2">介面語言</h2>'+radios("wxLang",{hant:{n:"繁體中文（台灣）"},hans:{n:"简体中文"}},a.lang,"row")+
      '<p class="small muted">簡體是把畫面文字逐字轉換，命理專有名詞（干支、乾卦等）保持原字。日文、韓文介面目前不提供。</p></section>'+
    '<section class="panel-box pad"><h2 class="wx-h2">盤面工具列</h2><label class="check"><input type="checkbox" id="wxToolbar"'+(a.toolbar?" checked":"")+'>在命盤與占卜頁右下角顯示「存圖／分享、畫筆標註、並排比較」</label></section>'+
    '<section class="panel-box pad"><button type="button" class="btn-text" id="wxReset">全部回復預設值</button> <span class="small muted">（不會刪除命例）</span></section>';
  function mark(sel,fn){el.querySelectorAll(sel).forEach(function(x){x.classList.toggle("on",fn(x))})}
  function refreshBg(){var b=store.get("bg"),t=store.get("bgTerm");mark("[data-bg]",function(x){var v=x.getAttribute("data-bg");return v===b&&(v!=="term"||x.getAttribute("data-term")===t)})}
  el.addEventListener("change",function(e){
    var t=e.target;
    if(t.name==="wxTheme"){SETTINGS.set("theme",t.value);mark(".wx-swatch",function(x){return x.querySelector("input").checked})}
    else if(t.name==="wxFs"||t.name==="wxFont"||t.name==="wxLang"){SETTINGS.set({wxFs:"fontSize",wxFont:"font",wxLang:"lang"}[t.name],t.value);
      el.querySelectorAll('input[name="'+t.name+'"]').forEach(function(x){x.parentNode.classList.toggle("on",x.checked)})}
    else if(t.id==="wxToolbar")SETTINGS.set("toolbar",t.checked);
    else if(t.id==="wxLogo"&&t.files&&t.files[0]){
      var msg=document.getElementById("wxLogoMsg");msg.textContent="處理中…";
      readLogo(t.files[0]).then(function(d){SETTINGS.set("sigLogo",d);msg.textContent="已儲存";document.getElementById("wxLogoDel").hidden=false;document.getElementById("wxSigPrev").innerHTML=sigPreview()})
        .catch(function(err){msg.textContent=err.message});t.value="";
    }
  });
  el.addEventListener("click",function(e){
    var b=e.target.closest("[data-bg]");
    if(b){var v=b.getAttribute("data-bg");if(v==="term")SETTINGS.set("bgTerm",b.getAttribute("data-term"));SETTINGS.set("bg",v);refreshBg();return}
    if(e.target.id==="wxLogoDel"){SETTINGS.set("sigLogo","");e.target.hidden=true;document.getElementById("wxSigPrev").innerHTML=sigPreview()}
    if(e.target.id==="wxReset"&&confirm("要把外觀、背景、署名與語言設定全部回復預設嗎？")){var wasHans=store.get("lang")==="hans";SETTINGS.reset();if(wasHans)location.reload();else HUB.route()}
    if(e.target.id==="wxSigTest"){
      if(!HUB.shareImage){alert("分享圖功能尚未載入");return}
      HUB.shareImage(document.getElementById("wxFontPrev"),{title:"範例分享圖",filename:"萬象羅盤-範例"}).catch(function(err){alert(err.message)});
    }
  });
  function bindText(id,k){var i=document.getElementById(id);i.addEventListener("input",function(){SETTINGS.set(k,i.value);document.getElementById("wxSigPrev").innerHTML=sigPreview();cnt()})}
  function cnt(){var v=document.getElementById("wxSigText").value;document.getElementById("wxSigCnt").textContent=cut(v,99).length+"／10 字"}
  bindText("wxSigText","sigText");bindText("wxShareName","shareName");bindText("wxShareContact","shareContact");cnt();
}});

apply();
})(typeof globalThis!=="undefined"?globalThis:this);
