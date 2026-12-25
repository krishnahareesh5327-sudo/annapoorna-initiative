// Plain script (not a module) so index.html also works when opened directly from a folder.
(async()=>{
const config=window.FIREBASE_CONFIG;
const V='https://www.gstatic.com/firebasejs/10.12.2/';
const {initializeApp}=await import(V+'firebase-app.js');
const A=await import(V+'firebase-auth.js');
const F=await import(V+'firebase-firestore.js');
const fb=initializeApp(config),auth=A.getAuth(fb),db=F.getFirestore(fb);

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const draft={};
const val=k=>String(draft[k]??'').trim();
const field=(k,l,t='text')=>`<label for="${k}">${l}</label><input id="${k}" type="${t}" value="${esc(draft[k])}">`;
const btn=(a,l,id='',c='')=>`<button data-a="${a}" data-id="${id}" class="${c}">${l}</button>`;
let me=null,D=[],C=[],stops=[],myPos=null,pin=null,watch=null,lastSent=0,signup=false,otps={};

function note(t){$('note').textContent=t;$('note').hidden=false;setTimeout(()=>$('note').hidden=true,7000)}
function km(a,b){const r=x=>x*Math.PI/180;const h=Math.sin(r(b.lat-a.lat)/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(r(b.lng-a.lng)/2)**2;return 12742*Math.asin(Math.sqrt(h))}
const map=(p,label)=>!(Number.isFinite(p.lat)&&Number.isFinite(p.lng))?'':`<iframe title="${label}" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${p.lng-.005},${p.lat-.004},${p.lng+.005},${p.lat+.004}&marker=${p.lat},${p.lng}"></iframe><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}">${label}: get directions</a>`;

function form(){
  let h='';
  if(!me){
    h=`<div class="box"><h2>${signup?'Create account':'Log in'}</h2>${field('email','Gmail','email')}${field('pass','Password (6 or more characters)','password')}`;
    if(signup)h+=`${field('name','Your name')}${field('phone','Mobile number','tel')}
      <label for="role">I am a</label><select id="role">${[['donor','Donor'],['receiver','Receiver (trust, home, holy place)'],['vol','Volunteer']].map(([v,l])=>`<option value="${v}" ${draft.role===v?'selected':''}>${l}</option>`).join('')}</select>
      ${field('org','Trust or group name (donors and individuals can leave empty)')}`;
    h+=btn(signup?'register':'login',signup?'Create account':'Log in')+btn('swap',signup?'I already have an account':'New here? Create account','','alt')+'</div>';
  }else{
    h=`<p>${esc(me.name)}${me.org?', '+esc(me.org):''} ${btn('logout','Log out','','alt')}</p>`;
    if(me.role==='donor')h+=`<div class="box"><h2>Donate food</h2>${field('qty','Food for how many people?','number')}${field('food','Food name (mention allergens)')}${field('address','Pickup address')}
      ${btn('live',watch===null?'Enable live location':'Live location is on','','alt')}
      ${field('hours','Safe to eat for how many hours?','number')}
      <label><input type="checkbox" id="agree" style="width:auto" ${draft.agree?'checked':''}> The food is fresh, not plate leftovers, and my details are true. My name, phone and location will be shown to logged-in helpers.</label>
      ${btn('donate','Post donation')}</div>`;
    else h+=btn('near',myPos?'Showing food within 25 km':'Show food near me','','alt');
  }
  $('form').innerHTML=h;
}

const open=d=>Date.now()<d.releaseAt, expired=d=>Date.now()>d.expiresAt;
const words={reserved:'Waiting for pickup',picked:'Picked up',delivered:'Delivered',bio:'Sent to biogas'};
function claimRow(c,d,mine){
  let h=`<hr><b>${c.qty} meals: ${words[c.status]}</b><br>`;
  if(!mine)return h+`${esc(c.name)} (${c.role==='vol'?'Volunteer':'Receiver'}${c.org?', from '+esc(c.org):''})<br><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a><br>${c.status==='delivered'?'':map(c,'Helper location')}`;
  if(c.status==='reserved')h+=field('o'+c.id,'OTP from donor','tel')+btn('pick','Confirm pickup',c.id);
  if(c.status==='picked')h+=btn('done','Mark delivered',c.id)+btn('bio','Spoiled: send to biogas',c.id,'alt');
  if(c.status==='reserved'||c.status==='picked')h+=btn('share','Share my location',c.id,'alt');
  return h;
}
function card(d){
  const donor=me.role==='donor',mine=C.filter(c=>c.donationId===d.id);
  let h=`<div class="box"><b>${esc(d.food)}</b>: ${d.left} of ${d.qty} meals left<br>${esc(d.address)}<br>From ${esc(d.name)}, <a href="tel:${esc(d.phone)}">${esc(d.phone)}</a>`;
  if(myPos&&d.lat!=null)h+=`<br>${km(myPos,d).toFixed(1)} km away`;
  h+=`<br>${expired(d)?'Past safe time: biogas only':open(d)?'Open to receivers':'Open to volunteers'}`;
  if(donor){
    h+=`<p>Pickup OTP: <b>${otps[d.id]||'...'}</b></p>`+mine.map(c=>claimRow(c,d)).join('');
    if(d.left&&open(d))h+=btn('release','Send to volunteers now',d.id,'alt');
  }else{
    h+=map(d,'Pickup point')+mine.map(c=>claimRow(c,d,true)).join('');
    if(d.left&&me.role==='receiver'&&open(d)&&!expired(d))h+=field('n'+d.id,'Meals you need','number')+btn('claim','Claim',d.id);
    if(d.left&&me.role==='vol'&&(!open(d)||expired(d)))h+=btn('claim',expired(d)?'Collect for biogas':`Take ${d.left} meals`,d.id);
  }
  return h+'</div>';
}
function list(){
  if(!me){$('list').innerHTML='';return}
  const f=document.activeElement?.id;
  const rows=D.filter(d=>me.role==='donor'?d.donorId===me.uid:C.some(c=>c.donationId===d.id)||(d.left>0&&(!myPos||d.lat==null||km(myPos,d)<=25))).sort((a,b)=>b.createdAt-a.createdAt);
  let h='';
  if(me.role==='vol')h=`<p>People you served: <b>${C.filter(c=>c.status==='delivered').reduce((s,c)=>s+c.qty,0)}</b></p>`;
  $('list').innerHTML=h+(rows.map(card).join('')||'<p>No food listed yet.</p>');
  if(f)$(f)?.focus();
}

const getPos=()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lng:p.coords.longitude}),()=>no(Error('Please allow location in your browser.')),{enableHighAccuracy:true,timeout:15000}));
function track(save){
  return navigator.geolocation.watchPosition(p=>{const at={lat:p.coords.latitude,lng:p.coords.longitude};pin=at;
    if(Date.now()-lastSent>15000){lastSent=Date.now();save(at)}},()=>note('Please allow location in your browser.'),{enableHighAccuracy:true});
}
let shareId=null,busy=false,run=0;
const messages={'auth/invalid-credential':'Wrong email or password.','auth/invalid-email':'Enter a valid Gmail address.',
  'auth/email-already-in-use':'This Gmail already has an account. Please log in.','auth/weak-password':'Password needs 6 or more characters.',
  'auth/operation-not-allowed':'Enable Email/Password sign-in in the Firebase console.','auth/network-request-failed':'No internet connection.',
  'permission-denied':'Not allowed. The food may be taken or past its time. If this happens everywhere, publish firestore.rules in Firebase.'};
const say=x=>note(messages[x.code]||x.message);

async function act(a,id){
  if(a==='swap'){signup=!signup;form();return}
  if(a==='login')return A.signInWithEmailAndPassword(auth,val('email'),val('pass'));
  if(a==='register'){
    const role=$('role').value;
    if(!val('name')||!/^\d{10}$/.test(val('phone'))||!/@gmail\.com$/i.test(val('email')))throw Error('Enter your name, 10-digit mobile number and Gmail.');
    const profile={name:val('name'),phone:val('phone'),org:val('org'),role};
    busy=true;
    try{
      let u;
      try{u=(await A.createUserWithEmailAndPassword(auth,val('email'),val('pass'))).user}
      catch(x){
        if(x.code!=='auth/email-already-in-use')throw x;
        // finish an earlier sign-up that stopped before the profile was saved
        u=(await A.signInWithEmailAndPassword(auth,val('email'),val('pass'))).user;
      }
      if(!(await F.getDoc(F.doc(db,'users',u.uid))).exists())await F.setDoc(F.doc(db,'users',u.uid),profile);
      busy=false;await start(u);
    }finally{busy=false}
    return;
  }
  if(a==='logout'){await A.signOut(auth);location.reload();return}
  if(a==='near'){myPos=await getPos();form();list();return}
  if(a==='live'){pin=await getPos();if(watch===null)watch=track(at=>D.filter(d=>d.donorId===me.uid&&d.left>0).forEach(d=>F.updateDoc(F.doc(db,'donations',d.id),at)));form();return}
  if(a==='donate'){
    const qty=Math.floor(+val('qty')),hours=+val('hours');
    if(!(qty>0&&hours>0&&hours<=24&&val('food')&&val('address')))throw Error('Fill quantity, food, address and safe hours (up to 24).');
    if(!pin)throw Error('Tap Enable live location first.');
    if(!draft.agree)throw Error('Please tick the agreement.');
    const ref=F.doc(F.collection(db,'donations')),now=Date.now(),b=F.writeBatch(db);
    b.set(ref,{donorId:me.uid,name:me.name,phone:me.phone,food:val('food'),address:val('address'),qty,left:qty,createdAt:now,releaseAt:now+240000,expiresAt:now+hours*36e5,...pin});
    const otp=String(Math.floor(1000+Math.random()*9000));
    b.set(F.doc(db,'secrets',ref.id),{donorId:me.uid,otp});otps[ref.id]=otp;
    await b.commit();['qty','food','address','hours','agree'].forEach(k=>delete draft[k]);form();note('Donation posted.');return;
  }
  if(a==='release')return F.updateDoc(F.doc(db,'donations',id),{releaseAt:Date.now()});
  if(a==='claim'){
    const dref=F.doc(db,'donations',id),cref=F.doc(F.collection(db,'claims'));
    await F.runTransaction(db,async t=>{
      const d=(await t.get(dref)).data(),qty=me.role==='vol'?d.left:Math.floor(+val('n'+id));
      if(!(qty>0&&qty<=d.left))throw Error(`Enter a number from 1 to ${d.left}.`);
      t.update(dref,{left:d.left-qty,lastClaim:cref.id});
      t.set(cref,{donationId:id,donorId:d.donorId,claimerId:me.uid,name:me.name,phone:me.phone,org:me.org,role:me.role,qty,status:expired(d)?'bio':'reserved'});
    });delete draft['n'+id];return;
  }
  const ref=F.doc(db,'claims',id);
  if(a==='pick')return F.updateDoc(ref,{status:'picked',otp:val('o'+id)}).catch(()=>{throw Error('Wrong OTP or food is past safe time.')});
  if(a==='done')return F.updateDoc(ref,{status:'delivered'});
  if(a==='bio')return F.updateDoc(ref,{status:'bio'});
  if(a==='share'){const at=await getPos();await F.updateDoc(ref,at);if(watch!==null)navigator.geolocation.clearWatch(watch);shareId=id;
    watch=track(p=>{const c=C.find(x=>x.id===shareId);if(c&&(c.status==='reserved'||c.status==='picked'))F.updateDoc(ref,p)});note('Sharing location while this page is open.')}
}

document.addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;b.disabled=true;
  try{await act(b.dataset.a,b.dataset.id)}catch(x){say(x)}b.disabled=false});
document.addEventListener('input',e=>{if(e.target.id)draft[e.target.id]=e.target.type==='checkbox'?e.target.checked:e.target.value});

async function start(user){
  const mine=++run;
  stops.forEach(s=>s());stops=[];
  if(!user){me=null;form();list();return}
  const snap=await F.getDoc(F.doc(db,'users',user.uid));
  if(mine!==run)return; // a newer login replaced this one
  if(!snap.exists()){
    if(busy)return; // sign-up is still saving the profile
    await A.signOut(auth);signup=true;form();note('Please finish creating your account.');return;
  }
  me={uid:user.uid,...snap.data()};form();
  const rows=s=>s.docs.map(x=>({id:x.id,...x.data()}));
  const fail=say;
  let first=true;
  stops.push(F.onSnapshot(F.query(F.collection(db,'donations'),F.where('createdAt','>',Date.now()-864e5)),s=>{
    D=rows(s);
    if(!first&&me.role!=='donor')s.docChanges().filter(c=>c.type==='added').forEach(c=>note(`New food: ${c.doc.data().food}, ${c.doc.data().qty} meals`));
    first=false;
    if(me.role==='donor')D.filter(d=>d.donorId===me.uid&&!otps[d.id]).forEach(d=>F.getDoc(F.doc(db,'secrets',d.id)).then(o=>{otps[d.id]=o.data()?.otp;list()}).catch(say));
    list();
  },fail));
  stops.push(F.onSnapshot(F.query(F.collection(db,'claims'),F.where(me.role==='donor'?'donorId':'claimerId','==',me.uid)),s=>{C=rows(s);list()},fail));
}
A.onAuthStateChanged(auth,u=>start(u).catch(x=>{me=null;form();list();say(x)}));
let sig='';
setInterval(()=>{const s=D.map(d=>d.id+open(d)+expired(d)).join();if(s!==sig){sig=s;list()}},5000);
})().catch(e=>{console.error(e);document.getElementById('list').textContent='The app could not start. Check your internet connection and reload.';});
