const KEY='gado-data-v1';
const SB_URL='https://ucswynbqdrugqgumtgrr.supabase.co';
const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjc3d5bmJxZHJ1Z3FndW10Z3JyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NjE1NzIsImV4cCI6MjExNDAzNzU3Mn0.ERFtZsNO4AD-8KttgETq3PsefvR33DeHHguaPqN3mAI';
function sbHeaders(extra){return Object.assign({'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY,'Content-Type':'application/json'},extra||{})}
async function pullRemote(){try{const r=await fetch(SB_URL+'/rest/v1/app_state?id=eq.gado&select=data',{headers:sbHeaders()});if(!r.ok)return null;const rows=await r.json();return rows.length?rows[0].data:null}catch(e){return null}}
let pushTimer=null;
function pushRemote(){clearTimeout(pushTimer);pushTimer=setTimeout(async()=>{try{const data=Object.assign({},db);delete data.session;await fetch(SB_URL+'/rest/v1/app_state',{method:'POST',headers:sbHeaders({'Prefer':'resolution=merge-duplicates'}),body:JSON.stringify({id:'gado',data:data,updated_at:new Date().toISOString()})})}catch(e){}},400)}
let db=load();
let stack=[{screen:'home'}];
function load(){try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}}
function save(){localStorage.setItem(KEY,JSON.stringify(db));pushRemote()}
function uid(){return Math.random().toString(36).slice(2,10)}
function inviteCode(){return Array.from({length:6},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*31)]).join('')}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function seed(){db={members:[],invites:[],prayers:[],meetings:[],announcements:[],session:null};save()}
if(!db)seed();
function me(){return db.session?db.members.find(m=>m.id===db.session):null}
function isAdmin(){const m=me();return !!(m&&m.role==='admin')}
function member(id){return db.members.find(m=>m.id===id)}
function nav(screen,params){stack.push(Object.assign({screen:screen},params||{}));render()}
function back(){if(stack.length>1)stack.pop();render()}
function goHome(){stack=[{screen:'home'}];render()}
function tab(screen){stack=[{screen:screen}];render()}
const appEl=document.getElementById('app'),topbarEl=document.getElementById('topbar'),bottomEl=document.getElementById('bottomnav');
function header(title,showBack){
  const m=me();
  topbarEl.innerHTML=(showBack?'<button class="back" onclick="back()">رجوع</button>':'')+'<h1>Gado ⭐</h1>'+(m?'<span class="who">'+esc(m.name)+'</span>':'');
  if(!m){bottomEl.innerHTML='';return}
  const cur=stack[stack.length-1].screen;
  bottomEl.innerHTML=[['home','الرئيسية'],['members','الأعضاء'],['prayers','الصلاة'],['meetings','الاجتماعات'],['announcements','الإعلانات'],['account','حسابي']].map(function(pair){return '<button class="'+(cur===pair[0]?'active':'')+'" onclick="tab(\''+pair[0]+'\')">'+pair[1]+'</button>'}).join('');
}
function render(){
  const v=stack[stack.length-1];
  if(!me())return screenLogin();
  const screens={home:screenHome,members:screenMembers,member:screenMember,prayers:screenPrayers,prayer:screenPrayer,meetings:screenMeetings,meeting:screenMeeting,announcements:screenAnnouncements,announcement:screenAnnouncement,account:screenAccount,invites:screenInvites,form:screenForm};
  (screens[v.screen]||screenHome)(v);
  if(typeof window!=='undefined'&&window.scrollTo)window.scrollTo(0,0);
}
function screenLogin(){
  header('Gado',false);
  const first=!db.members.length;
  appEl.innerHTML='<div class="card welcome"><div class="star">⭐</div><h2>أهلاً بك في Gado ⭐</h2>'
  +'<p>الدخول بالاسم والإيميل، والانضمام الجديد بدعوة فقط.</p>'
  +(first?'<p class="muted">أنت أول واحد يدخل، فبتكون المشرف الرئيسي.</p>':'')
  +'<label>الاسم</label><input id="f-name" placeholder="اسمك">'
  +'<label>الإيميل</label><input id="f-email" type="email" placeholder="name@email.com">'
  +(first?'':'<label>رمز الدعوة (للانضمام أول مرة)</label><input id="f-code" placeholder="رمز الدعوة">')
  +'<button style="width:100%" onclick="doLogin()">دخول</button></div>';
}
function doLogin(){
  const name=document.getElementById('f-name').value.trim();
  const email=document.getElementById('f-email').value.trim().toLowerCase();
  if(!name)return alert('اكتب اسمك');
  if(!email||email.indexOf('@')<1)return alert('اكتب إيميل صحيح');
  let m=db.members.find(x=>x.email===email);
  if(m){db.session=m.id;save();goHome();return}
  if(!db.members.length){
    m={id:uid(),name:name,email:email,role:'admin',joined:new Date().toISOString()};
    db.members.push(m);db.session=m.id;save();goHome();return;
  }
  const codeEl=document.getElementById('f-code');
  const code=codeEl?codeEl.value.trim().toUpperCase():'';
  const inv=db.invites.find(i=>i.code===code&&!i.usedBy);
  if(!inv)return alert('الانضمام الجديد بدعوة فقط. اكتب رمز دعوة صحيح.');
  m={id:uid(),name:name,email:email,role:'member',joined:new Date().toISOString()};
  db.members.push(m);inv.usedBy=m.id;db.session=m.id;save();goHome();
}
function logout(){db.session=null;save();stack=[{screen:'home'}];render()}
function upcomingMeetings(){const today=new Date().toISOString().slice(0,10);return db.meetings.filter(m=>m.date>=today).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))}
function screenHome(){
  header('Gado',false);
  const open=db.prayers.filter(p=>!p.answered).length;
  let h='<div class="card welcome"><div class="star">⭐</div><h2>أهلاً '+esc(me().name)+'</h2></div>';
  h+='<div class="grid">'
  +'<div class="card" onclick="tab(\'members\')"><div class="big">'+db.members.length+'</div><div>الأعضاء</div></div>'
  +'<div class="card" onclick="tab(\'prayers\')"><div class="big">'+open+'</div><div>طلبات صلاة مفتوحة</div></div>'
  +'<div class="card" onclick="tab(\'meetings\')"><div class="big">'+upcomingMeetings().length+'</div><div>اجتماعات قادمة</div></div>'
  +'<div class="card" onclick="tab(\'announcements\')"><div class="big">'+db.announcements.length+'</div><div>الإعلانات</div></div>'
  +'</div>';
  if(isAdmin())h+='<div class="card"><button style="width:100%" onclick="nav(\'invites\')">دعوة أعضاء جدد</button></div>';
  appEl.innerHTML=h;
}
function screenMembers(){
  header('الأعضاء',false);
  let h='<div class="row"><h2 class="grow">الأعضاء</h2><span class="badge">'+db.members.length+'</span></div>';
  h+='<input id="q" placeholder="ابحث بالاسم" oninput="filterMembers(this.value)">';
  h+='<div id="members-list">'+membersList('')+'</div>';
  appEl.innerHTML=h;
}
function membersList(q){
  const list=db.members.filter(m=>!q||m.name.indexOf(q)>-1);
  if(!list.length)return '<div class="card">ما في أعضاء بهالاسم.</div>';
  return list.map(m=>'<div class="card row"><div class="grow"><b>'+esc(m.name)+'</b><div class="muted">'+esc(m.email)+'</div></div>'
  +'<span class="badge'+(m.role==='admin'?' admin':'')+'">'+(m.role==='admin'?'مشرف':'عضو')+'</span>'
  +'<button class="secondary" onclick="nav(\'member\',{mid:\''+m.id+'\'})">فتح</button></div>').join('');
}
function filterMembers(q){document.getElementById('members-list').innerHTML=membersList(q.trim())}
function screenMember(v){
  const m=member(v.mid);
  header('عضو',true);
  if(!m){appEl.innerHTML='<div class="card">هذا العضو غير موجود.</div>';return}
  let h='<div class="card"><h2>'+esc(m.name)+'</h2>'
  +'<div class="kv"><b>الإيميل:</b> '+esc(m.email)+'</div>'
  +'<div class="kv"><b>الدور:</b> '+(m.role==='admin'?'مشرف':'عضو')+'</div></div>';
  if(isAdmin()&&m.id!==me().id){
    if(m.role!=='admin')h+='<div class="card"><button style="width:100%" onclick="makeAdmin(\''+m.id+'\')">تحويله لمشرف</button></div>';
    h+='<div class="card"><button class="danger" style="width:100%" onclick="delMember(\''+m.id+'\')">حذف العضو</button></div>';
  }
  appEl.innerHTML=h;
}
function makeAdmin(id){const m=member(id);if(m)m.role='admin';save();render()}
function delMember(id){if(!confirm('حذف هذا العضو؟'))return;db.members=db.members.filter(m=>m.id!==id);save();back()}
function screenInvites(){
  header('الدعوات',true);
  let h='<div class="card"><h2>دعوة عضو جديد</h2><p>ولّد رمز دعوة وابعته للعضو الجديد. كل رمز لمرة واحدة، ويدخل فيه بالاسم والإيميل.</p>'
  +'<button style="width:100%" onclick="genInvite()">توليد رمز دعوة</button></div>';
  const open=db.invites.filter(i=>!i.usedBy);
  h+='<h2>رموز لسا ما استُعملت</h2>';
  if(!open.length)h+='<div class="card">ما في رموز مفتوحة.</div>';
  open.forEach(i=>{h+='<div class="card"><div class="code">'+esc(i.code)+'</div><p><button class="danger" style="width:100%" onclick="delInvite(\''+i.code+'\')">إلغاء هذا الرمز</button></p></div>'});
  appEl.innerHTML=h;
}
function genInvite(){db.invites.push({code:inviteCode(),usedBy:null,createdBy:me().id});save();render()}
function delInvite(code){db.invites=db.invites.filter(i=>i.code!==code);save();render()}
function screenPrayers(){
  header('طلبات الصلاة',false);
  let h='<div class="row"><h2 class="grow">طلبات الصلاة</h2><button onclick="nav(\'form\',{kind:\'prayer\'})">+ طلب جديد</button></div>';
  const list=db.prayers.slice().sort((a,b)=>(a.answered-b.answered)||b.created.localeCompare(a.created));
  if(!list.length)h+='<div class="card">لسا ما في طلبات صلاة.</div>';
  list.forEach(p=>{
    const owner=member(p.ownerId);
    h+='<div class="card row"><div class="grow"><b>'+esc(p.title)+'</b><div class="muted">'+esc(owner?owner.name:'')+'</div></div>'
    +(p.answered?'<span class="badge done">مُجاب</span>':'<span class="badge">مفتوح</span>')
    +'<button class="secondary" onclick="nav(\'prayer\',{pid:\''+p.id+'\'})">فتح</button></div>';
  });
  appEl.innerHTML=h;
}
function screenPrayer(v){
  const p=db.prayers.find(x=>x.id===v.pid);
  header('طلب صلاة',true);
  if(!p){appEl.innerHTML='<div class="card">هذا الطلب غير موجود.</div>';return}
  const owner=member(p.ownerId);
  let h='<div class="card"><h2>'+esc(p.title)+'</h2><p>'+esc(p.details)+'</p>'
  +'<div class="kv"><b>صاحب الطلب:</b> '+esc(owner?owner.name:'')+'</div>'
  +'<div class="kv"><b>الحالة:</b> '+(p.answered?'مُجاب، الحمد لله':'مفتوح')+'</div></div>';
  if(!p.answered&&(p.ownerId===me().id||isAdmin()))h+='<div class="card"><button style="width:100%" onclick="answerPrayer(\''+p.id+'\')">تعليمه كمُجاب</button></div>';
  if(p.ownerId===me().id||isAdmin())h+='<div class="card"><button class="danger" style="width:100%" onclick="delPrayer(\''+p.id+'\')">حذف الطلب</button></div>';
  appEl.innerHTML=h;
}
function answerPrayer(id){const p=db.prayers.find(x=>x.id===id);if(p)p.answered=true;save();render()}
function delPrayer(id){if(!confirm('حذف طلب الصلاة؟'))return;db.prayers=db.prayers.filter(p=>p.id!==id);save();back()}
function screenMeetings(){
  header('الاجتماعات',false);
  let h='<div class="row"><h2 class="grow">الاجتماعات</h2>'+(isAdmin()?'<button onclick="nav(\'form\',{kind:\'meeting\'})">+ اجتماع</button>':'')+'</div>';
  const list=db.meetings.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  if(!list.length)h+='<div class="card">لسا ما في اجتماعات.</div>';
  list.forEach(m=>{
    h+='<div class="card row"><div class="grow"><b>'+esc(m.title)+'</b><div class="muted">'+esc(m.date)+' · '+esc(m.time)+' · '+esc(m.place)+'</div></div>'
    +'<button class="secondary" onclick="nav(\'meeting\',{mid:\''+m.id+'\'})">فتح</button></div>';
  });
  appEl.innerHTML=h;
}
function screenMeeting(v){
  const m=db.meetings.find(x=>x.id===v.mid);
  header('اجتماع',true);
  if(!m){appEl.innerHTML='<div class="card">هذا الاجتماع غير موجود.</div>';return}
  let h='<div class="card"><h2>'+esc(m.title)+'</h2>'
  +'<div class="kv"><b>التاريخ:</b> '+esc(m.date)+'</div>'
  +'<div class="kv"><b>الوقت:</b> '+esc(m.time)+'</div>'
  +'<div class="kv"><b>المكان:</b> '+esc(m.place)+'</div></div>';
  if(isAdmin())h+='<div class="card"><button class="danger" style="width:100%" onclick="delMeeting(\''+m.id+'\')">حذف الاجتماع</button></div>';
  appEl.innerHTML=h;
}
function delMeeting(id){if(!confirm('حذف هذا الاجتماع؟'))return;db.meetings=db.meetings.filter(m=>m.id!==id);save();back()}
function screenAnnouncements(){
  header('الإعلانات',false);
  let h='<div class="row"><h2 class="grow">الإعلانات</h2>'+(isAdmin()?'<button onclick="nav(\'form\',{kind:\'announcement\'})">+ إعلان</button>':'')+'</div>';
  const list=db.announcements.slice().sort((a,b)=>b.created.localeCompare(a.created));
  if(!list.length)h+='<div class="card">لسا ما في إعلانات.</div>';
  list.forEach(a=>{
    h+='<div class="card row"><div class="grow"><b>'+esc(a.title)+'</b><div class="muted">'+esc(a.created.slice(0,10))+'</div></div>'
    +'<button class="secondary" onclick="nav(\'announcement\',{aid:\''+a.id+'\'})">فتح</button></div>';
  });
  appEl.innerHTML=h;
}
function screenAnnouncement(v){
  const a=db.announcements.find(x=>x.id===v.aid);
  header('إعلان',true);
  if(!a){appEl.innerHTML='<div class="card">هذا الإعلان غير موجود.</div>';return}
  let h='<div class="card"><h2>'+esc(a.title)+'</h2><p>'+esc(a.text)+'</p><div class="muted">'+esc(a.created.slice(0,10))+'</div></div>';
  if(isAdmin())h+='<div class="card"><button class="danger" style="width:100%" onclick="delAnnouncement(\''+a.id+'\')">حذف الإعلان</button></div>';
  appEl.innerHTML=h;
}
function delAnnouncement(id){if(!confirm('حذف هذا الإعلان؟'))return;db.announcements=db.announcements.filter(a=>a.id!==id);save();back()}
function screenAccount(){
  const m=me();
  header('حسابي',false);
  appEl.innerHTML='<div class="card"><h2>'+esc(m.name)+'</h2>'
  +'<div class="kv"><b>الإيميل:</b> '+esc(m.email)+'</div>'
  +'<div class="kv"><b>الدور:</b> '+(m.role==='admin'?'مشرف':'عضو')+'</div></div>'
  +(isAdmin()?'<div class="card"><button style="width:100%" onclick="nav(\'invites\')">دعوة أعضاء جدد</button></div>':'')
  +'<div class="card"><button class="danger" style="width:100%" onclick="logout()">تسجيل خروج</button></div>';
}
function screenForm(v){
  const titles={prayer:'طلب صلاة جديد',meeting:'اجتماع جديد',announcement:'إعلان جديد'};
  header(titles[v.kind]||'جديد',true);
  let h='<div class="card">';
  if(v.kind==='prayer'){
    h+='<label>عنوان الطلب</label><input id="f-title" placeholder="عنوان الطلب">'
    +'<label>التفاصيل</label><textarea id="f-details" rows="4" placeholder="تفاصيل طلب الصلاة"></textarea>';
  }
  if(v.kind==='meeting'){
    h+='<label>عنوان الاجتماع</label><input id="f-title" placeholder="عنوان الاجتماع">'
    +'<label>التاريخ</label><input id="f-date" type="date">'
    +'<label>الوقت</label><input id="f-time" type="time">'
    +'<label>المكان</label><input id="f-place" placeholder="المكان">';
  }
  if(v.kind==='announcement'){
    h+='<label>عنوان الإعلان</label><input id="f-title" placeholder="عنوان الإعلان">'
    +'<label>نص الإعلان</label><textarea id="f-text" rows="4" placeholder="نص الإعلان"></textarea>';
  }
  h+='<button style="width:100%" onclick="submitForm(\''+v.kind+'\')">حفظ</button></div>';
  appEl.innerHTML=h;
}
function val(id){const el=document.getElementById(id);return el?el.value.trim():''}
function submitForm(kind){
  if(kind==='prayer'){
    if(!val('f-title'))return alert('اكتب عنوان الطلب');
    db.prayers.push({id:uid(),title:val('f-title'),details:val('f-details'),ownerId:me().id,answered:false,created:new Date().toISOString()});
  }
  if(kind==='meeting'){
    if(!val('f-title')||!val('f-date'))return alert('اكتب عنوان الاجتماع وتاريخه');
    db.meetings.push({id:uid(),title:val('f-title'),date:val('f-date'),time:val('f-time'),place:val('f-place')});
  }
  if(kind==='announcement'){
    if(!val('f-title')||!val('f-text'))return alert('اكتب عنوان الإعلان ونصه');
    db.announcements.push({id:uid(),title:val('f-title'),text:val('f-text'),created:new Date().toISOString()});
  }
  save();back();
}
(async function init(){
  render();
  const remote=await pullRemote();
  if(remote&&remote.members){
    const sess=db.session;
    db=remote;db.session=sess;
    localStorage.setItem(KEY,JSON.stringify(db));
    render();
  }else if(db.members.length){
    pushRemote();
  }
  setInterval(async()=>{
    const cur=stack[stack.length-1].screen;
    if(cur==='form')return;
    const r=await pullRemote();
    if(r&&r.members){
      const mine=Object.assign({},db);delete mine.session;
      if(JSON.stringify(r)!==JSON.stringify(mine)){
        const sess=db.session;db=r;db.session=sess;
        localStorage.setItem(KEY,JSON.stringify(db));
        render();
      }
    }
  },15000);
})();
