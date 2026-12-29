"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const say=m=>{$("status").innerHTML=m?`<div class="note">${esc(m)}</div>`:""};
const day=s=>s?new Date(s).toLocaleDateString("en-CA",{timeZone:"Asia/Riyadh"}):"—";
const C=window.CONFIG;
let sb,users=[],tickets=[],q="";

function usersRows(){
  $("users").innerHTML=users.filter(u=>(u.name+" "+u.email).toLowerCase().includes(q.toLowerCase())).map(u=>
    `<tr><td>${esc(u.name)}</td><td dir="ltr">${esc(u.email)}</td><td>${day(u.created_at)}</td><td>${day(u.last_seen)}</td><td>${u.invoices}</td><td><button data-reset="${esc(u.email)}">أرسل رابط استعادة</button></td></tr>`).join("");
}
async function load(){
  const [s,u,t]=await Promise.all([sb.rpc("admin_stats"),sb.rpc("admin_users"),sb.from("tickets").select("*,profiles(name,email)").order("id",{ascending:false}).limit(100)]);
  if(s.error||u.error||t.error){$("view").innerHTML='<div class="card">هذي الصفحة للمدير فقط. سجل دخول بحساب المدير من <a href="./">الصفحة الرئيسية</a>.</div>';return}
  users=u.data;tickets=t.data;
  const st=s.data,max=Math.max(1,...st.days.map(d=>d.n));
  $("view").innerHTML=`<div class="grid">${[["الزوار (أجهزة مختلفة)",st.visitors],["زوار اليوم",st.today],["المسجلين",st.users],["الفواتير المحفوظة",st.invoices]].map(([l,n])=>`<div class="stat"><span class="mute">${l}</span><b>${n}</b></div>`).join("")}</div>
  <div class="card"><h2>الزوار آخر 14 يوم</h2><table><tbody>${st.days.map(d=>`<tr><td>${esc(d.day)}</td><td style="width:70%"><div class="bar" style="width:${d.n/max*100}%"></div></td><td>${d.n}</td></tr>`).join("")}</tbody></table></div>
  <div class="card"><h2>المسجلين</h2><input id="search" placeholder="ابحث بالاسم أو الإيميل"><div class="scroll"><table><thead><tr><th>الاسم</th><th>الإيميل</th><th>التسجيل</th><th>آخر ظهور</th><th>الفواتير</th><th></th></tr></thead><tbody id="users"></tbody></table></div></div>
  <div class="card"><h2>رسائل الدعم</h2>${tickets.length?tickets.map(t=>`<div class="card"><p><b>${esc(t.profiles?.name)}</b> <span class="mute">${esc(t.profiles?.email)} · ${day(t.created_at)}</span></p><p class="msg">${esc(t.body)}</p><textarea id="r${t.id}" maxlength="2000" placeholder="ردك">${esc(t.reply)}</textarea><button class="pri" data-reply="${t.id}">${t.reply?"حدّث الرد":"أرسل الرد"}</button></div>`).join(""):'<p class="mute">ما فيه رسائل.</p>'}</div>`;
  usersRows();
}
document.addEventListener("input",e=>{if(e.target.id==="search"){q=e.target.value;usersRows()}});
document.addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b)return;
  b.disabled=true;
  if(b.dataset.reset){
    const {error}=await sb.auth.resetPasswordForEmail(b.dataset.reset,{redirectTo:new URL("./",location.href).href});
    say(error?"ما انرسل: "+error.message:"انرسل رابط الاستعادة إلى "+b.dataset.reset);scrollTo(0,0);
  }else if(b.dataset.reply){
    const id=b.dataset.reply,{error}=await sb.from("tickets").update({reply:$("r"+id).value.trim()||null}).eq("id",id);
    say(error?"ما انحفظ الرد.":"انحفظ الرد، وبيشوفه المستخدم في صفحة الدعم.");scrollTo(0,0);
  }
  b.disabled=false;
});
(async()=>{
  if(!/^https:\/\//.test(C.SUPABASE_URL)){$("view").innerHTML='<div class="card">الموقع ما انربط بقاعدة البيانات للحين.</div>';return}
  sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_KEY);
  await load();
})();
