/* 與 Supabase 溝通：登入、會員資料、排盤、贊助回報 */
var API=(function(){
  var cfg=window.APP_CONFIG||{}, sb=null;
  var ready=!!(cfg.supabaseUrl&&cfg.supabaseAnonKey&&window.supabase&&window.supabase.createClient);
  if(ready)sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
  function need(){if(!ready)throw new Error("會員系統尚未設定：請在 docs/assets/config.js 填入 Supabase 網址與金鑰。")}
  function fail(error){if(error)throw new Error(error.message||"連線失敗，請稍後再試")}
  async function session(){if(!ready)return null;var r=await sb.auth.getSession();return r.data.session}
  return {
    ready:ready,
    async analyze(action,input,params){
      need();
      var s=await session(), headers={"Content-Type":"application/json",apikey:cfg.supabaseAnonKey};
      if(s)headers.Authorization="Bearer "+s.access_token;
      var res;
      try{res=await fetch(cfg.supabaseUrl+"/functions/v1/analyze",{method:"POST",headers:headers,body:JSON.stringify({action:action,input:input,params:params||{}})})}
      catch(e){throw new Error("連不上伺服器，請確認網路連線後再試一次。")}
      var j={};try{j=await res.json()}catch(e){}
      if(!res.ok){var err=new Error(j.error||"伺服器暫時無法回應，請稍後再試。");err.need=j.need;err.status=res.status;throw err}
      return j;
    },
    async user(){var s=await session();return s?s.user:null},
    onAuth(cb){if(ready)sb.auth.onAuthStateChange(function(ev,s){cb(ev,s?s.user:null)})},
    async signIn(email){
      need();
      var r=await sb.auth.signInWithOtp({email:email,options:{emailRedirectTo:location.origin+location.pathname}});fail(r.error);
    },
    async signOut(){if(ready)await sb.auth.signOut()},
    async profile(){
      var u=await this.user();if(!u)return null;
      var r=await sb.from("profiles").select("email,tier,tier_expires_at,is_admin").eq("id",u.id).single();fail(r.error);
      var p=r.data;if(p.tier!=="free"&&p.tier_expires_at&&new Date(p.tier_expires_at)<=new Date())p.expired=true;
      return p;
    },
    // 記住的生辰：只有本人讀得到（birth_profiles 的資料列權限），欄位名稱跟表單的 readInput 對應
    async birth(){
      var u=await this.user();if(!u)return null;
      var r=await sb.from("birth_profiles").select("*").eq("user_id",u.id).maybeSingle();fail(r.error);
      var b=r.data;if(!b)return null;
      return {date:b.birth_date,time:b.no_time||!b.birth_time?null:b.birth_time.slice(0,5),noTime:b.no_time,gender:b.gender,city:b.city,name:b.name||"",q:b.question,yrs:b.years,solar:b.solar};
    },
    async saveBirth(inp){
      var u=await this.user();if(!u)throw new Error("請先登入");
      var r=await sb.from("birth_profiles").upsert({user_id:u.id,birth_date:inp.date,birth_time:inp.noTime?null:inp.time,no_time:inp.noTime,gender:inp.gender,city:inp.city,name:inp.name||null,question:inp.q,years:inp.yrs,solar:inp.solar,updated_at:new Date().toISOString()});fail(r.error);
    },
    async deleteBirth(){
      var u=await this.user();if(!u)return;
      var r=await sb.from("birth_profiles").delete().eq("user_id",u.id);fail(r.error);
    },
    // 命例簿：只有本人讀得到（cases 的資料列權限）。資料表欄位 ↔ 前端欄位（與 readInput 相同的生辰欄位，加上稱呼等）
    cases:{
      fromRow:function(r){return {id:r.id,label:r.label,relation:r.relation,group:r.group_name||"",tags:r.tags||[],note:r.note||"",events:r.events||[],deletedAt:r.deleted_at,updatedAt:r.updated_at,
        date:r.birth_date,time:r.no_time||!r.birth_time?null:r.birth_time.slice(0,5),noTime:r.no_time,gender:r.gender,city:r.city,name:r.name||"",solar:r.solar}},
      toRow:function(c){return {label:c.label,relation:c.relation,group_name:c.group||null,tags:c.tags||[],note:c.note||null,events:c.events||[],
        birth_date:c.date,birth_time:c.noTime?null:c.time,no_time:!!c.noTime,gender:c.gender,city:c.city,name:c.name||null,solar:c.solar!==false,updated_at:new Date().toISOString()}},
      async list(){
        var u=await API.user();if(!u)return [];
        var r=await sb.from("cases").select("*").eq("user_id",u.id).order("updated_at",{ascending:false});fail(r.error);
        return r.data.map(this.fromRow);
      },
      async save(c){
        var u=await API.user();if(!u)throw new Error("請先登入");
        var row=this.toRow(c), r;
        if(c.id)r=await sb.from("cases").update(row).eq("id",c.id).eq("user_id",u.id);
        else{row.user_id=u.id;r=await sb.from("cases").insert(row)}
        fail(r.error);
      },
      async softDelete(id){var r=await sb.from("cases").update({deleted_at:new Date().toISOString()}).eq("id",id);fail(r.error)},
      async restore(id){var r=await sb.from("cases").update({deleted_at:null}).eq("id",id);fail(r.error)},
      async destroy(id){var r=await sb.from("cases").delete().eq("id",id);fail(r.error)},
      // 最近刪除超過 30 天的命例永久刪除
      async purgeOld(){var u=await API.user();if(!u)return;var r=await sb.from("cases").delete().eq("user_id",u.id).lt("deleted_at",new Date(Date.now()-30*864e5).toISOString());fail(r.error)}
    },
    // 問卦紀錄：每次起卦的問題與結果，事後回填應驗（hit／partial／miss）與心得
    divs:{
      async list(){
        var u=await API.user();if(!u)return [];
        var r=await sb.from("divinations").select("id,question,result,outcome,outcome_note,created_at").eq("user_id",u.id).is("deleted_at",null).order("created_at",{ascending:false}).limit(500);fail(r.error);
        return r.data;
      },
      async add(question,result){
        var u=await API.user();if(!u)return null;
        var r=await sb.from("divinations").insert({user_id:u.id,question:question,result:result}).select("id,question,result,outcome,outcome_note,created_at").single();fail(r.error);return r.data;
      },
      async mark(id,outcome,note){var r=await sb.from("divinations").update({outcome:outcome||null,outcome_note:note||null}).eq("id",id);fail(r.error)},
      async remove(id){var r=await sb.from("divinations").delete().eq("id",id);fail(r.error)}
    },
    async plans(){need();var r=await sb.from("plans").select("*").order("sort");fail(r.error);return r.data},
    async submitPayment(o){
      var u=await this.user();if(!u)throw new Error("請先登入");
      var r=await sb.from("payment_requests").insert({user_id:u.id,plan:o.plan,amount:0,method:o.method,reference:o.reference,payer_name:o.payer_name||null,note:o.note||null});fail(r.error);
    },
    async myRequests(){
      var u=await this.user();if(!u)return [];
      var r=await sb.from("payment_requests").select("plan,amount,method,reference,status,reject_reason,created_at").eq("user_id",u.id).order("created_at",{ascending:false}).limit(10);fail(r.error);return r.data;
    },
    admin:{
      async requests(status){var q=sb.from("payment_requests").select("*").order("created_at",{ascending:status==="pending"}).limit(200);if(status)q=q.eq("status",status);var r=await q;fail(r.error);return r.data},
      async members(){var r=await sb.from("profiles").select("id,email,tier,tier_expires_at,is_admin,created_at").order("created_at",{ascending:false}).limit(500);fail(r.error);return r.data},
      async approve(id){var r=await sb.rpc("approve_payment",{request_id:id});fail(r.error)},
      async reject(id,reason){var r=await sb.rpc("reject_payment",{request_id:id,reason:reason});fail(r.error)}
    }
  };
})();
