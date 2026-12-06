/* 命例與卦例資料層（只存在這台裝置的 localStorage）。所有模組共用：
 *   CASES.list({group,tag,q,client,includeDeleted,onlyDeleted})   命例清單（預設不含已刪除）
 *   CASES.get(id) / CASES.save(c) / CASES.remove(id)（移到最近刪除）/ CASES.restore(id) / CASES.purge(id)
 *   CASES.self()           標記為「自己」的命例（沒有就用舊版 wanxiang.profile 轉入）
 *   CASES.subject(params)  頁面要排誰的盤：params.case 有值就用該命例，否則用自己；都沒有回傳 null
 *   CASES.readings.list({type,caseId}) / .get(id) / .save(r) / .remove(id)   卦例（占卜紀錄）
 *   CASES.exportAll() / CASES.importAll(obj,{merge:true})   匯入預設是合併：不刪除現有資料，同一筆取較新的
 *   CASES.registerExport(key[,mergeFn])   其他模組登記要一起備份的 localStorage 鍵（mergeFn(舊字串,新字串)→字串）
 * 第二期新增：
 *   CASES.updateMany(ids,fn) / removeMany(ids) / restoreMany(ids) / purgeMany(ids)   整批處理
 *   CASES.upsert(c)        同 id 就合併更新（搬家匯入用），沒有就新增
 *   CASES.relate(a,b,type) / unrelate(a,b) / relations(id)   親屬關係，雙向自動建立
 *     type 表示「b 是 a 的…」：配偶、父母、子女、手足、親戚、介紹人、介紹對象
 *   CASES.addEvent(id,{year,month,text}) / removeEvent(id,eventId)   年表事件
 *   CASES.download(filename,text,mime)   下載檔案（瀏覽器）
 * 命例欄位：{id,name,nick,gender,date,time,noTime,city,solar,isSelf,isClient,group:["一層","二層"],tags:[],note,
 *   events:[{id,year,month,text}],relations:[{id,type}],createdAt,updatedAt,deletedAt}
 * 卦例欄位：{id,type,title,question,caseId,createdAt,data:{...各模組重繪所需},summary,interpretation,outcome,outcomeDate}
 */
var CASES=(function(){
  var KC="wanxiang.cases", KR="wanxiang.readings", KP="wanxiang.profile", KEEP_DAYS=30;
  var REL_INV={配偶:"配偶",父母:"子女",子女:"父母",手足:"手足",親戚:"親戚",介紹人:"介紹對象",介紹對象:"介紹人"};
  var REL_TYPES=["配偶","父母","子女","手足","親戚","介紹人","介紹對象"];
  function read(k){try{var v=JSON.parse(localStorage.getItem(k));return Array.isArray(v)?v:[]}catch(e){return []}}
  function write(k,v){localStorage.setItem(k,JSON.stringify(v))}
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
  function now(){return new Date().toISOString()}
  function uniq(a){var o=[];(a||[]).forEach(function(x){if(x!==""&&x!=null&&o.indexOf(x)<0)o.push(x)});return o}
  /* 舊資料轉入：wanxiang.profile → 自己；wanxiang.others → 一般命例。只做一次 */
  function migrate(){
    if(localStorage.getItem("wanxiang.casesMigrated"))return;
    var list=read(KC), p=null, o=[];
    try{p=JSON.parse(localStorage.getItem(KP))}catch(e){}
    try{o=JSON.parse(localStorage.getItem("wanxiang.others"))||[]}catch(e){}
    if(p&&p.date&&!list.some(function(c){return c.isSelf}))list.push(norm(Object.assign({},p,{isSelf:true,nick:p.nick||"我"})));
    if(Array.isArray(o))o.forEach(function(x){if(x&&x.date)list.push(norm(Object.assign({},x,{group:["親友"]})))});
    write(KC,list);localStorage.setItem("wanxiang.casesMigrated","1");
  }
  function norm(c){
    c=Object.assign({group:[],tags:[],events:[],relations:[],note:""},c);
    if(!c.id)c.id=uid();if(!c.createdAt)c.createdAt=now();c.updatedAt=now();
    return c;
  }
  /* 超過 30 天的已刪除命例自動清掉，並拿掉別人指向它的關係 */
  function all(){
    migrate();
    var l=read(KC), lim=Date.now()-KEEP_DAYS*864e5;
    var keep=l.filter(function(c){return c&&(!c.deletedAt||Date.parse(c.deletedAt)>lim)});
    if(keep.length!==l.length){cleanRel(keep);write(KC,keep)}
    return keep;
  }
  function cleanRel(l){var ids={};l.forEach(function(c){ids[c.id]=1});l.forEach(function(c){c.relations=(c.relations||[]).filter(function(r){return ids[r.id]})})}
  /* 「自己」的命例同步一份到舊版 wanxiang.profile，讓還沒改用 CASES 的頁面也讀得到 */
  function syncProfile(l){
    var s=l.filter(function(c){return c.isSelf&&!c.deletedAt})[0];
    if(s)localStorage.setItem(KP,JSON.stringify(s));else localStorage.removeItem(KP);
  }
  function list(f){
    f=f||{};var q=(f.q||"").trim().toLowerCase();
    return all().filter(function(c){
      if(f.onlyDeleted)return !!c.deletedAt;
      if(!f.includeDeleted&&c.deletedAt)return false;
      if(f.group&&(c.group||[]).indexOf(f.group)<0)return false;
      if(f.tag&&(c.tags||[]).indexOf(f.tag)<0)return false;
      if(f.client&&!c.isClient)return false;
      if(q&&((c.name||"")+" "+(c.nick||"")+" "+(c.note||"")+" "+(c.tags||[]).join(" ")+" "+(c.group||[]).join(" ")+" "+(c.date||"")).toLowerCase().indexOf(q)<0)return false;
      return true;
    });
  }
  function get(id){return all().filter(function(c){return c.id===id})[0]||null}
  function save(c){
    var l=all();c=norm(c);
    if(c.isSelf)l.forEach(function(x){if(x.id!==c.id)x.isSelf=false});
    var i=l.findIndex(function(x){return x.id===c.id});if(i>=0)l[i]=c;else l.push(c);
    write(KC,l);syncProfile(l);
    return c;
  }
  function updateMany(ids,fn){
    var set={}, l=all(), t=now();(ids||[]).forEach(function(i){set[i]=1});
    l.forEach(function(c){if(set[c.id]){fn(c);c.updatedAt=t}});
    if(l.filter(function(c){return c.isSelf&&!c.deletedAt}).length>1){var first=true;l.forEach(function(c){if(c.isSelf&&!c.deletedAt){if(!first)c.isSelf=false;first=false}})}
    write(KC,l);syncProfile(l);
  }
  function removeMany(ids){var t=now();updateMany(ids,function(c){c.deletedAt=t})}
  function restoreMany(ids){updateMany(ids,function(c){c.deletedAt=null})}
  function purgeMany(ids){var set={};(ids||[]).forEach(function(i){set[i]=1});var l=all().filter(function(c){return !set[c.id]});cleanRel(l);write(KC,l);syncProfile(l)}
  function remove(id){removeMany([id])}
  function restore(id){restoreMany([id])}
  function purge(id){purgeMany([id])}
  /* 同 id 合併：新資料有值的欄位蓋過去，標籤聯集，分組只在原本沒有時才套用；已刪除的會一併還原 */
  function upsert(c){
    var ex=get(c.id);if(!ex)return save(c);
    var m=Object.assign({},ex);
    Object.keys(c).forEach(function(k){
      var v=c[k];if(v==null||v===""||(Array.isArray(v)&&!v.length))return;
      if(k==="tags")m.tags=uniq((ex.tags||[]).concat(v));
      else if(k==="group"){if(!(ex.group||[]).length)m.group=v}
      else if(k==="events"||k==="relations")return;
      else m[k]=v;
    });
    if(c.noTime===false||c.time)m.noTime=!c.time;
    m.deletedAt=null;
    return save(m);
  }
  function self(){var s=list().filter(function(c){return c.isSelf})[0];if(s)return s;
    try{var p=JSON.parse(localStorage.getItem(KP));return p&&p.date?p:null}catch(e){return null}}
  function subject(params){if(params&&params.case){var c=get(params.case);if(c&&!c.deletedAt)return c}return self()}
  function groups(){var s={};list().forEach(function(c){var g=c.group||[];if(g[0]){s[g[0]]=s[g[0]]||{};if(g[1])s[g[0]][g[1]]=1}});return s}
  function tags(){var s={};list().forEach(function(c){(c.tags||[]).forEach(function(t){s[t]=(s[t]||0)+1})});return s}
  /* 親屬關係 */
  function relate(a,b,type){
    if(!a||!b||a===b)throw new Error("請選另一位命例");
    var l=all(), A=l.filter(function(c){return c.id===a})[0], B=l.filter(function(c){return c.id===b})[0];
    if(!A||!B)throw new Error("找不到命例");
    A.relations=(A.relations||[]).filter(function(r){return r.id!==b});B.relations=(B.relations||[]).filter(function(r){return r.id!==a});
    A.relations.push({id:b,type:type});B.relations.push({id:a,type:REL_INV[type]||type});
    A.updatedAt=B.updatedAt=now();write(KC,l);syncProfile(l);
  }
  function unrelate(a,b){
    var l=all();l.forEach(function(c){if(c.id===a||c.id===b){var o=c.id===a?b:a, n=(c.relations||[]).length;c.relations=(c.relations||[]).filter(function(r){return r.id!==o});if(c.relations.length!==n)c.updatedAt=now()}});
    write(KC,l);syncProfile(l);
  }
  function relations(id,opt){
    var c=get(id);if(!c)return [];var l=all(), map={};l.forEach(function(x){map[x.id]=x});
    return (c.relations||[]).map(function(r){return {id:r.id,type:r.type,c:map[r.id]}}).filter(function(x){return x.c&&(opt&&opt.includeDeleted||!x.c.deletedAt)});
  }
  /* 年表事件 */
  function addEvent(id,e){
    var c=get(id);if(!c)throw new Error("找不到命例");
    e=Object.assign({id:uid()},e);e.year=+e.year;e.month=e.month?+e.month:null;
    if(!(e.year>=1800&&e.year<=2200))throw new Error("年份不正確");
    c.events=(c.events||[]).concat([e]);return save(c);
  }
  function removeEvent(id,eid){var c=get(id);if(!c)return;c.events=(c.events||[]).filter(function(e,i){return e.id!==eid&&String(i)!==String(eid)});return save(c)}
  /* 卦例 */
  var readings={
    list:function(f){f=f||{};return read(KR).filter(function(r){return (!f.type||r.type===f.type)&&(!f.caseId||r.caseId===f.caseId)}).sort(function(a,b){return a.createdAt<b.createdAt?1:-1})},
    get:function(id){return read(KR).filter(function(r){return r.id===id})[0]||null},
    save:function(r){var l=read(KR);r=Object.assign({},r);if(!r.id)r.id=uid();if(!r.createdAt)r.createdAt=now();r.updatedAt=now();
      var i=l.findIndex(function(x){return x.id===r.id});if(i>=0)l[i]=r;else l.push(r);write(KR,l);return r},
    remove:function(id){write(KR,read(KR).filter(function(r){return r.id!==id}))}
  };
  function exportAll(){return {app:"wanxiang",version:1,exportedAt:now(),cases:all(),readings:read(KR),extra:extraExport()}}
  /* 其他模組（客戶收款、學理筆記、設定）可登記自己的匯出鍵 */
  var EXTRA=[], MERGE={};
  function registerExport(key,mergeFn){if(EXTRA.indexOf(key)<0)EXTRA.push(key);if(typeof mergeFn==="function")MERGE[key]=mergeFn}
  function extraExport(){var o={};EXTRA.forEach(function(k){var v=localStorage.getItem(k);if(v!=null)o[k]=v});return o}
  function newer(a,b){return (b.updatedAt||"")>(a.updatedAt||"")}
  function mergeArr(a,b,keyFn){var out=(a||[]).slice(), seen={};out.forEach(function(x){seen[keyFn(x)]=1});(b||[]).forEach(function(x){var k=keyFn(x);if(!seen[k]){seen[k]=1;out.push(x)}});return out}
  /* 兩份同 id 的命例合併：較新的為主，標籤、事件、關係取聯集 */
  function mergeCase(a,b){
    var base=newer(a,b)?Object.assign({},b):Object.assign({},a);
    base.tags=uniq((a.tags||[]).concat(b.tags||[]));
    base.events=mergeArr(a.events,b.events,function(e){return e.id||(e.year+"|"+(e.month||"")+"|"+e.text)});
    base.relations=mergeArr(a.relations,b.relations,function(r){return r.id});
    return base;
  }
  /* 沒登記合併方式的鍵：兩邊都是有 id 的陣列就聯集，否則保留這台裝置原本的值 */
  function defaultMerge(oldStr,newStr){
    try{var o=JSON.parse(oldStr), n=JSON.parse(newStr);
      if(Array.isArray(o)&&Array.isArray(n)){var out=o.slice(), idx={};out.forEach(function(x,i){if(x&&x.id)idx[x.id]=i});
        n.forEach(function(x){if(x&&x.id&&idx[x.id]!=null){if(newer(out[idx[x.id]],x))out[idx[x.id]]=x}else if(!out.some(function(y){return JSON.stringify(y)===JSON.stringify(x)}))out.push(x)});
        return JSON.stringify(out)}
    }catch(e){}
    return oldStr;
  }
  var lastImport=null;
  function importAll(obj,opt){
    opt=opt||{};if(!obj||!Array.isArray(obj.cases))throw new Error("檔案格式不對：找不到命例資料");
    var l=opt.replace?[]:all(), n=0, added=0, updated=0;
    obj.cases.forEach(function(c){if(!c||!c.date)return;if(!c.id)c=norm(c);
      var i=l.findIndex(function(x){return x.id===c.id});
      if(i>=0){l[i]=mergeCase(l[i],c);updated++}else{l.push(c);added++}n++});
    if(l.filter(function(c){return c.isSelf&&!c.deletedAt}).length>1){
      var keep=l.filter(function(c){return c.isSelf&&!c.deletedAt}).sort(function(a,b){return newer(a,b)?1:-1})[0];
      l.forEach(function(c){if(c.isSelf&&c!==keep)c.isSelf=false});
    }
    cleanRelSoft(l);write(KC,l);syncProfile(l);
    var r=opt.replace?[]:read(KR), rn=0;(obj.readings||[]).forEach(function(x){if(!x||!x.id)return;var i=r.findIndex(function(y){return y.id===x.id});if(i>=0){if(newer(r[i],x))r[i]=x}else r.push(x);rn++});write(KR,r);
    var keys=[];
    if(obj.extra)Object.keys(obj.extra).forEach(function(k){
      if(!/^wanxiang\./.test(k)||/^wanxiang\.(cases|readings|profile|others|casesMigrated)$/.test(k))return;
      var cur=localStorage.getItem(k), v=obj.extra[k];
      if(opt.replace||cur==null)localStorage.setItem(k,v);
      else localStorage.setItem(k,(MERGE[k]||defaultMerge)(cur,v));
      keys.push(k);
    });
    lastImport={cases:n,added:added,updated:updated,readings:rn,extra:keys};
    return n;
  }
  /* 匯入後：指向不存在命例的關係先保留（對方可能晚點才匯入），只補齊對方存在但缺少的反向關係 */
  function cleanRelSoft(l){
    var map={};l.forEach(function(c){map[c.id]=c});
    l.forEach(function(c){(c.relations||[]).forEach(function(r){var o=map[r.id];if(o&&!(o.relations||[]).some(function(x){return x.id===c.id})){o.relations=(o.relations||[]).concat([{id:c.id,type:REL_INV[r.type]||r.type}])}})});
  }
  function download(filename,text,mime){
    var blob=new Blob([text],{type:mime||"application/json"}), a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);
  }
  return {list:list,get:get,save:save,remove:remove,restore:restore,purge:purge,self:self,subject:subject,groups:groups,tags:tags,
    readings:readings,exportAll:exportAll,importAll:importAll,registerExport:registerExport,uid:uid,KEEP_DAYS:KEEP_DAYS,
    updateMany:updateMany,removeMany:removeMany,restoreMany:restoreMany,purgeMany:purgeMany,upsert:upsert,
    relate:relate,unrelate:unrelate,relations:relations,REL_TYPES:REL_TYPES,REL_INV:REL_INV,addEvent:addEvent,removeEvent:removeEvent,
    download:download,lastImport:function(){return lastImport},mergeCase:mergeCase};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=CASES;
