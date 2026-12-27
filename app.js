const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const api = async (url, options={}) => {
  const res = await fetch(url, { credentials:'same-origin', headers:{'Content-Type':'application/json', ...(options.headers||{})}, ...options });
  const data = await res.json().catch(()=>({error:'Respons server tidak valid.'}));
  if (!res.ok) throw new Error(data.error || 'Permintaan gagal.');
  return data;
};
const tools = [
  ['Dashboard','⌂','Akun','yellow'],['AM premium','◉','Lainnya','blue'],['Paket','▣','Akun','pink'],['Chat','☏','Akun','mint'],['Musik','♫','Lainnya','yellow'],['iikky motion','▹','Editor','blue'],
  ['HD Status','HD','Downloader','pink'],['HD In','HA','Editor','mint'],['Kompres Video','⤢','Editor','yellow'],['Get Web','</>','Downloader','blue'],['TikTok DL','⇩','Downloader','pink'],['Alightmotion Find','⌕','Downloader','mint'],
  ['Template CapCut','▦','Lainnya','blue'],['Link DL','↗','Downloader','pink'],['Menu Tools','🔧','Lainnya','mint'],['SVG to XML','</>','Editor','yellow'],['Bot WhatsApp','☏','Lainnya','blue'],['Reseller','▣','Akun','pink'],
  ['Daftar User','♙','Akun','mint'],['Pengaturan','⚙','Akun','yellow'],['Pantau Server','∿','Lainnya','blue'],['Story','▢','Editor','pink'],['Preset','▹','Editor','mint'],['Lainnya','</>','Lainnya','yellow'],['Profil Developer','E','Akun','blue']
].map(([name,icon,category,color])=>({name,icon,category,color}));
let currentUser=null, activeCategory='Semua', toastTimer;
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function setAuthMode(mode){$$('.auth-tab').forEach(b=>b.classList.toggle('active',b.dataset.auth===mode));$('#loginForm').classList.toggle('hidden',mode!=='login');$('#registerForm').classList.toggle('hidden',mode!=='register');$('#authMessage').textContent=''}
function showAuth(){ $('#appView').classList.add('hidden');$('#authView').classList.remove('hidden'); }
function showApp(user){currentUser=user;$('#authView').classList.add('hidden');$('#appView').classList.remove('hidden');$('#profileName').textContent=user.displayName||user.username;$('#avatarLetter').textContent=(user.displayName||user.username||'E').slice(0,1).toUpperCase();$('#roleBadge').textContent=user.role==='developer'?'DEVELOPER':'MEMBER';$('#roleBadge').style.background=user.role==='developer'?'#ffd21f':'#c9f8d9';renderTools();goPage('Beranda');}
function renderTools(){let list=activeCategory==='Semua'?tools:tools.filter(t=>t.category===activeCategory);if(currentUser?.role!=='developer')list=list.filter(t=>t.name!=='Daftar User'&&t.name!=='Profil Developer');$('#toolsCount').textContent=list.length;$('#sectionTitle').textContent=activeCategory==='Semua'?'Semua Tools':activeCategory+' Tools';$('#toolGrid').innerHTML=list.map(t=>`<button class="tool-card ${t.color}" data-open="${escapeHtml(t.name)}"><span class="tool-icon">${t.icon}</span><span class="tool-title">${escapeHtml(t.name)}</span><span class="status">SIAP</span></button>`).join('');$('#contentPanel').classList.add('hidden');$('#toolGrid').classList.remove('hidden');}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function setCategory(cat){activeCategory=cat;$$('.category').forEach(b=>b.classList.toggle('active',b.dataset.category===cat));$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page==='Beranda'));renderTools();}
function goPage(page){$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));if(page==='Beranda'){setCategory(activeCategory);return;}$('#toolGrid').classList.add('hidden');$('#contentPanel').classList.remove('hidden');$('#sectionTitle').textContent=page;$('#toolsCount').textContent='01';$('#contentPanel').innerHTML=pageMarkup(page);}
function pageMarkup(page){
 if(page==='AM premium')return `<div class="eyebrow">KOLEKSI TEMPLATE</div><h2>AM Premium</h2><p>Area koleksi dan informasi template Alight Motion ERYZZK.</p><div class="field"><label>CATATAN</label><textarea readonly>Tambahkan tautan template resmi atau milik sendiri di sini. Hindari membagikan materi yang tidak memiliki izin.</textarea></div><button class="btn yellow" data-action="contact">Hubungi Developer</button>`;
 if(page==='Chat')return `<div class="eyebrow">RUANG PESAN</div><h2>Chat ERYZZK</h2><p class="muted">Chat ini tersimpan di browser perangkat ini dan belum menjadi chat online antaranggota.</p><div id="chatLog" class="chat-log" style="max-height:260px;overflow:auto;border:2px solid #111;padding:10px;margin:12px 0;background:#fafafa"></div><form id="chatForm"><div class="field"><label>PESAN</label><input name="message" maxlength="300" placeholder="Tulis pesan..." required></div><button class="btn yellow" type="submit">Kirim pesan</button></form>`;
 if(page==='Musik')return `<div class="eyebrow">PEMUTAR AUDIO</div><h2>Musik</h2><p>Pilih file audio dari perangkat kamu untuk diputar di sini.</p><div class="field"><label>PILIH AUDIO</label><input id="audioFile" type="file" accept="audio/*"></div><audio id="audioPlayer" controls style="width:100%"></audio><p class="notice">File diputar langsung dari perangkat; tidak diunggah ke server.</p>`;
 if(page==='Paket')return `<div class="eyebrow">INFORMASI AKUN</div><h2>Paket ERYZZK</h2><p>Dashboard tools dasar tersedia untuk semua member. Pengaturan akses tambahan hanya dilakukan Developer.</p><button class="btn yellow" data-action="contact">Tanya Developer via WhatsApp</button>`;
 if(page==='iikky motion')return `<div class="eyebrow">VIDEO PLAYER</div><h2>iikky motion</h2><p>Pilih video dari perangkat untuk melihat pratinjau.</p><div class="field"><label>PILIH VIDEO</label><input id="videoFile" type="file" accept="video/*"></div><video id="videoPlayer" controls playsinline style="width:100%;max-height:320px;background:#111"></video>`;
 return profileMarkup();
}
function profileMarkup(){return `<div class="eyebrow">AKUN KAMU</div><h2>Profil</h2><div class="user-row"><b>Username</b><span>${escapeHtml(currentUser.username)}</span></div><div class="user-row"><b>Nama</b><span>${escapeHtml(currentUser.displayName||currentUser.username)}</span></div><div class="user-row"><b>Role</b><span class="tag ${currentUser.role==='developer'?'dev':''}">${currentUser.role.toUpperCase()}</span></div><div class="user-row"><b>Developer</b><span>ERYZZK</span></div><div class="field"><label>KONTAK DEVELOPER</label><input value="087817942978" readonly></div><button class="btn yellow" data-action="contact">WhatsApp Developer ↗</button> <button class="btn" data-action="logout">Keluar</button>${currentUser.role==='developer'?'<button class="btn green" data-action="admin">Panel Developer</button>':''}`;}
function openModal(title,body){$('#modalTitle').textContent=title;$('#modalBody').innerHTML=body;$('#modalBackdrop').classList.remove('hidden');}
function closeModal(){$('#modalBackdrop').classList.add('hidden');}
function openTool(name){
 if(name==='Dashboard'){setCategory('Semua');return;}
 if(name==='Profil Developer'){goPage('Profil');return;}
 if(name==='Daftar User'){adminPanel();return;}
 const definitions={
 'Template AM':`<p>Halaman koleksi Template AM.</p><p class="muted">Masukkan tautan template yang kamu miliki atau punya izin untuk dibagikan.</p><button class="btn yellow" data-action="contact">Kontak Developer</button>`,
 'HD Status':`<p>Buat status dari media milik sendiri. Pilih video atau gambar pada perangkat untuk melihat pratinjau.</p><input class="field" id="statusFile" type="file" accept="image/*,video/*">`,
 'HD In':`<p>Tips: gunakan file asli dengan resolusi tinggi agar hasil status tetap jelas.</p>`,
 'Kompres Video':`<p>Alat kompresi video penuh memerlukan pemrosesan media tambahan. Untuk saat ini, kamu dapat memilih video untuk memeriksa pratinjaunya.</p><input id="compressFile" type="file" accept="video/*">`,
 'Get Web':`<p>Buka alamat website dengan aman.</p><div class="field"><label>URL WEBSITE</label><input id="webUrl" placeholder="https://contoh.com"></div><button class="btn yellow" data-action="open-url">Buka Website ↗</button>`,
 'TikTok DL':`<p>Untuk menyimpan video, gunakan fitur berbagi atau unduh yang disediakan oleh pemilik dan aplikasi resmi. ERYZZK tidak mengambil konten privat atau menghapus watermark.</p><button class="btn yellow" data-action="open-tiktok">Buka TikTok ↗</button>`,
 'Alightmotion Find':`<p>Cari panduan dan informasi Alight Motion melalui situs resmi.</p><button class="btn yellow" data-action="open-am">Buka Alight Motion ↗</button>`,
 'Template CapCut':`<p>Gunakan template yang dibagikan publik oleh pembuatnya.</p><button class="btn yellow" data-action="open-capcut">Buka CapCut ↗</button>`,
 'Link DL':`<p>Masukkan tautan langsung ke file yang memang boleh kamu unduh.</p><div class="field"><label>TAUTAN FILE</label><input id="downloadUrl" placeholder="https://.../file.zip"></div><button class="btn yellow" data-action="download-link">Buka Tautan ↗</button>`,
 'Menu Tools':`<p>Menu Editor, Downloader, Akun, dan Lainnya tersedia melalui tombol kategori di dashboard.</p>`,
 'SVG to XML':`<p>Tempel kode SVG milikmu untuk memeriksa format XML dan mengunduhnya.</p><div class="field"><label>KODE SVG</label><textarea id="svgInput" placeholder="&lt;svg xmlns=...&gt;...&lt;/svg&gt;"></textarea></div><button class="btn yellow" data-action="svg-check">Periksa & Unduh XML</button>`,
 'Bot WhatsApp':`<p>Bot WhatsApp memerlukan nomor, server, dan integrasi resmi. Menu ini belum terhubung ke layanan bot.</p><button class="btn yellow" data-action="contact">Hubungi Developer</button>`,
 'Reseller':`<p>Informasi reseller ERYZZK.</p><button class="btn yellow" data-action="contact">Tanya via WhatsApp</button>`,
 'Pengaturan':`<p>Pengaturan akun dan sesi.</p><button class="btn" data-action="profile">Lihat Profil</button> <button class="btn yellow" data-action="logout">Keluar Akun</button>`,
 'Pantau Server':`<p>Status dashboard: <b style="color:#13964a">ONLINE</b></p><p class="muted">Informasi ini menunjukkan aplikasi berhasil dimuat, bukan pemantauan uptime eksternal.</p>`,
 'Story':`<p>Bagikan cerita dan media milikmu. Pilih file untuk pratinjau.</p><input id="storyFile" type="file" accept="image/*,video/*">`,
 'Preset':`<p>Koleksi preset dapat ditambahkan oleh Developer.</p><button class="btn yellow" data-action="contact">Minta Informasi Preset</button>`,
 'Lainnya':`<p>Tools tambahan akan muncul di sini saat Developer menambahkannya.</p>`,
 'AM premium':pageMarkup('AM premium'), 'Chat':pageMarkup('Chat'), 'Musik':pageMarkup('Musik'), 'Paket':pageMarkup('Paket'), 'iikky motion':pageMarkup('iikky motion'),
 'Kompres Video':`<p>Untuk versi ini, kompresi video otomatis belum diaktifkan. Pilih aplikasi editor video tepercaya untuk melakukan kompresi.</p>`
 };
 openModal(name,definitions[name]||'<p>Fitur ini sedang disiapkan.</p>');
}
async function adminPanel(){
 if(currentUser.role!=='developer'){toast('Menu ini khusus Developer.');return;}
 openModal('Panel Developer','<p>Memuat daftar akun...</p>');
 try{const {users}=await api('/api/admin/users');$('#modalBody').innerHTML=`<p class="muted">Kelola akses akun yang terdaftar. Akun utama ERYZZK tidak dapat diturunkan.</p><div>${users.map(u=>`<div class="user-row"><div><b>${escapeHtml(u.displayName||u.username)}</b><small style="display:block;font-weight:500">@${escapeHtml(u.username)}</small></div><div style="display:flex;align-items:center;gap:6px"><span class="tag ${u.role==='developer'?'dev':''}">${u.role.toUpperCase()}</span>${u.username!=='eryzzk'?`<button class="btn" data-role-id="${u.id}" data-role-next="${u.role==='member'?'developer':'member'}">${u.role==='member'?'Jadikan Dev':'Jadikan Member'}</button>`:''}</div></div>`).join('')}</div>`;
 }catch(e){$('#modalBody').textContent=e.message;}
}
async function submitAuth(form, endpoint){const data=Object.fromEntries(new FormData(form).entries());$('#authMessage').textContent='Memproses...';try{const result=await api(endpoint,{method:'POST',body:JSON.stringify(data)});showApp(result.user);toast(endpoint.endsWith('register')?'Akun berhasil dibuat.':'Berhasil masuk.');}catch(e){$('#authMessage').textContent=e.message;}}
function chatStore(){return `eryzzk-chat-${currentUser.id}`;}
function renderChat(){const box=$('#chatLog');if(!box)return;const items=JSON.parse(localStorage.getItem(chatStore())||'[]');box.innerHTML=items.length?items.map(m=>`<p style="margin:7px 0"><b>${escapeHtml(m.name)}:</b> ${escapeHtml(m.text)}</p>`).join(''):'<p class="muted">Belum ada pesan. Chat ini hanya tersimpan pada perangkat kamu.</p>';box.scrollTop=box.scrollHeight;}
function handleAction(action){
 if(action==='contact'){window.open('https://wa.me/6287817942978','_blank','noopener');}
 if(action==='logout'){api('/api/logout',{method:'POST'}).catch(()=>{}).finally(()=>{currentUser=null;closeModal();showAuth();setAuthMode('login')});}
 if(action==='profile'){closeModal();goPage('Profil');}
 if(action==='admin'){closeModal();adminPanel();}
 if(action==='open-url'){const value=$('#webUrl')?.value.trim();try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol))throw 0;window.open(u.href,'_blank','noopener');}catch{toast('Masukkan URL http atau https yang valid.');}}
 if(action==='download-link'){const value=$('#downloadUrl')?.value.trim();try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol))throw 0;window.open(u.href,'_blank','noopener');}catch{toast('Tautan tidak valid.');}}
 if(action==='open-tiktok')window.open('https://www.tiktok.com/','_blank','noopener');
 if(action==='open-am')window.open('https://alightmotion.com/','_blank','noopener');
 if(action==='open-capcut')window.open('https://www.capcut.com/','_blank','noopener');
 if(action==='svg-check'){const value=$('#svgInput')?.value.trim();if(!value||!value.includes('<svg')){toast('Kode SVG belum valid.');return;}const blob=new Blob([value],{type:'image/svg+xml'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='eryzzk-export.svg';a.click();URL.revokeObjectURL(a.href);toast('File SVG berhasil dibuat.');}
}

document.addEventListener('click',async e=>{
 const auth=e.target.closest('[data-auth]');if(auth){setAuthMode(auth.dataset.auth);return;}
 const cat=e.target.closest('[data-category]');if(cat){setCategory(cat.dataset.category);return;}
 const nav=e.target.closest('[data-page]');if(nav){goPage(nav.dataset.page);return;}
 const open=e.target.closest('[data-open]');if(open){openTool(open.dataset.open);return;}
 const action=e.target.closest('[data-action]');if(action){handleAction(action.dataset.action);return;}
 const role=e.target.closest('[data-role-id]');if(role){try{await api('/api/admin/users/'+encodeURIComponent(role.dataset.roleId),{method:'PATCH',body:JSON.stringify({role:role.dataset.roleNext})});toast('Role akun berhasil diperbarui.');await adminPanel();}catch(err){toast(err.message);}return;}
});
$('#loginForm').addEventListener('submit',e=>{e.preventDefault();submitAuth(e.currentTarget,'/api/login')});
$('#registerForm').addEventListener('submit',e=>{e.preventDefault();submitAuth(e.currentTarget,'/api/register')});
$('#profileButton').addEventListener('click',()=>{goPage('Profil')});
$('#modalClose').addEventListener('click',closeModal);$('#modalBackdrop').addEventListener('click',e=>{if(e.target.id==='modalBackdrop')closeModal()});
$('#contentPanel').addEventListener('submit',e=>{if(e.target.id==='chatForm'){e.preventDefault();const input=e.target.elements.message;const items=JSON.parse(localStorage.getItem(chatStore())||'[]');items.push({name:currentUser.displayName||currentUser.username,text:input.value.trim()});localStorage.setItem(chatStore(),JSON.stringify(items.slice(-100)));input.value='';renderChat();}});
$('#contentPanel').addEventListener('change',e=>{if(e.target.id==='audioFile'){const player=$('#audioPlayer');if(e.target.files[0])player.src=URL.createObjectURL(e.target.files[0]);}if(e.target.id==='videoFile'){const player=$('#videoPlayer');if(e.target.files[0])player.src=URL.createObjectURL(e.target.files[0]);}});
const observer=new MutationObserver(()=>{if(!$('#contentPanel').classList.contains('hidden')&&$('#chatLog'))renderChat()});observer.observe($('#contentPanel'),{childList:true,subtree:true});
(async()=>{try{const data=await api('/api/me');if(data.user)showApp(data.user);else{showAuth();setAuthMode('login')}}catch{showAuth();setAuthMode('login')}})();
