// Perfiles y guardado en GitHub. Cada perfil es un archivo JSON en un repositorio de datos aparte.
// La clave de acceso la escribe cada persona en su navegador; nunca va en estos archivos.
{
const PERFILES={lola:'Lola',hugo:'Hugo'},PRE='examenes:';
// Contraseñas: solo su huella (sal:PBKDF2), nunca el texto. Para cambiarlas, ver README.
const HUELLAS={
 lola:'6990bfd48f3072774b1e2485a88cb06c:3838bdf8e45b549165a47bbccafcdaf6c188382acb9fa1c0601f38523103d868',
 hugo:'2e9e35412f5f11af73306d5461379d11:348aaa7d884a778a07bf6715194dff154033a8460852b96b545d966e02312830',
};
async function deriva(p,sal){const t=x=>new TextEncoder().encode(x),k=await crypto.subtle.importKey('raw',t(p),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:t(sal),iterations:600000},k,256);return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const abre=async(q,p)=>{const[sal,h]=HUELLAS[q].split(':');return await deriva(p,sal)===h};
const huella=async p=>{const sal=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');return sal+':'+await deriva(p,sal)};
const ls={get(k){try{return JSON.parse(localStorage.getItem(PRE+k))}catch{return null}},set(k,v){try{localStorage.setItem(PRE+k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem(PRE+k)}catch{}}};
let quien=null;try{quien=sessionStorage.getItem(PRE+'perfil')}catch{}
if(!PERFILES[quien])quien=null;
const b64=s=>{let o='';for(const c of new TextEncoder().encode(s))o+=String.fromCharCode(c);return btoa(o)};
const de64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const J=JSON.stringify;

/* D: clave -> {t: cuándo cambió, v: valor o null si se quitó}. Al unir dos copias gana lo más reciente de cada clave. */
const plano=S=>{const o={};for(const[p,k]of[['p','progress'],['a','avail'],['r','prio']])for(const id in S[k])o[p+'/'+id]=S[k][id];return o};
function marca(D,S,t){const f=plano(S);let n=0;for(const k of new Set([...Object.keys(f),...Object.keys(D)])){const v=k in f?f[k]:null;if(J(v)!==J(D[k]?D[k].v:null)){D[k]={t,v:JSON.parse(J(v))};n++}}return n}
function une(A,B){const o={...A};for(const k in B)if(!o[k]||B[k].t>o[k].t)o[k]=B[k];return o}
function vuelca(D){const S={progress:{},avail:{},prio:{}},m={p:'progress',a:'avail',r:'prio'};for(const k in D)if(D[k].v!=null&&m[k[0]])S[m[k[0]]][k.slice(2)]=JSON.parse(J(D[k].v));return S}
const orden=D=>Object.fromEntries(Object.keys(D).sort().map(k=>[k,D[k]]));

let conf=ls.get('github'),app=null,D={},estado='',reloj=0,enCurso=null,otra=false,ultimo=0;
class Fallo extends Error{}
async function api(ruta,op={},c=conf){
  let r;try{r=await fetch('https://api.github.com/repos/'+encodeURIComponent(c.de)+'/'+encodeURIComponent(c.repo)+ruta,{cache:'no-store',...op,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+c.clave}})}catch{throw new Fallo('Sin conexión con GitHub. Lo tienes guardado en este navegador.')}
  if(r.status===401)throw new Fallo('GitHub no acepta la clave: está mal copiada o ha caducado. Conecta otra vez.');
  if(r.status===403||r.status===429)throw new Fallo('La clave no tiene permiso para guardar, o GitHub pide esperar un poco.');
  return r;
}
const frases=(A,B)=>{const o=[];for(const k in B)if(!A[k]||J(A[k].v)!==J(B[k].v)){const id=k.slice(2),v=B[k].v,a=A[k]&&A[k].v||{};
  if(k[0]==='p')o.push(v&&v.done?(a.done?'avanza en ':'estudia ')+app.titulo(id):(a.done?'vuelve a dejar pendiente ':'practica ')+app.titulo(id));else if(k[0]==='r')o.push('cambia la importancia de '+app.titulo(id));else o.push('cambia el horario del '+id)}return o};
async function unaVez(){
  for(let i=0;i<4;i++){
    const r=await api(`/contents/${quien}.json`);let R={},sha;
    if(r.ok){const j=await r.json();sha=j.sha;try{R=JSON.parse(de64(j.content)).datos||{}}catch{throw new Fallo(`El archivo ${quien}.json de GitHub está dañado. Revísalo antes de seguir.`)}}
    else if(r.status!==404)throw new Fallo('GitHub ha respondido con un error ('+r.status+').');
    else if(ultimo===0&&!(await api('')).ok)throw new Fallo('No encuentro el repositorio de datos, o la clave no llega a él.');
    if(marca(D,app.S,Date.now()))ls.set(quien+':datos',D);
    const N=orden(une(D,R)),cambia=J(vuelca(N))!==J(vuelca(orden(D)));D=N;ls.set(quien+':datos',D);
    if(cambia)app.recibe(vuelca(D));
    if(J(N)===J(orden(R))){ultimo=Date.now();return}
    const f=frases(R,N),msg=PERFILES[quien]+': '+(f.length?f[0]+(f.length>1?` y ${f.length-1} más`:''):'guarda');
    const p=await api(`/contents/${quien}.json`,{method:'PUT',body:J({message:msg,content:b64(J({perfil:PERFILES[quien],guardado:new Date().toISOString(),datos:N},null,1)),...(sha?{sha}:{})})});
    if(p.ok){ultimo=Date.now();return}
    if(p.status!==409&&p.status!==422)throw new Fallo(p.status===404?'La clave puede leer pero no guardar. Dale permiso Contents: Read and write.':'GitHub ha respondido con un error ('+p.status+').');
    await new Promise(z=>setTimeout(z,400*(i+1)));   // otro dispositivo guardó a la vez: se vuelve a leer y a unir
  }
  throw new Fallo('No he podido guardar en GitHub. Lo reintento luego.');
}
function sinc(){
  clearTimeout(reloj);if(!conf||!quien||!app)return Promise.resolve();
  if(enCurso){otra=true;return enCurso}
  pon('Guardando…');
  return enCurso=unaVez().then(()=>pon('Guardado en GitHub'),e=>{pon(e instanceof Fallo?e.message:'No se ha podido guardar en GitHub.',true);if(navigator.onLine)reloj=setTimeout(sinc,60e3)}).finally(()=>{enCurso=null;if(otra){otra=false;reloj=setTimeout(sinc,1500)}});
}
function cambio(){if(!app)return;if(marca(D,app.S,Date.now()))ls.set(quien+':datos',D);if(conf){if(enCurso)otra=true;else{clearTimeout(reloj);reloj=setTimeout(sinc,3000)}}}

/* ---------- pantallas ---------- */
let barra=null;
function pon(t,mal){estado=t;if(barra){const s=barra.querySelector('[data-s]');s.textContent=mal?'Sin guardar en GitHub':t;s.title=t;s.className=mal?'mal':''}const m=document.querySelector('#nube-e');if(m){m.textContent=t;m.className=mal?'mal':''}}
function elige(){
  document.querySelector('#app').hidden=true;document.querySelector('#strip').hidden=true;document.querySelector('#nav').hidden=true;document.querySelector('#co').style.display='none';
  const d=document.createElement('section');d.className='quien';
  d.innerHTML='<h2>¿Quién estudia hoy?</h2><div>'+Object.entries(PERFILES).map(([k,n])=>{const e=ls.get(k+':datos')||{},c=Object.keys(e).filter(x=>x.startsWith('p/')&&e[x].v&&e[x].v.done).length;return`<button type="button" data-q="${k}"><b>${n}</b><span>${c?c+(c===1?' tema estudiado':' temas estudiados'):'Entrar'}</span></button>`}).join('')+'</div><p>Cada uno tiene su plan, su progreso y sus respuestas.</p>';
  const lista=d.innerHTML;
  d.onclick=e=>{
    if(e.target.closest('[data-v]')){d.innerHTML=lista;return}
    const b=e.target.closest('[data-q]');if(!b)return;const q=b.dataset.q;
    d.innerHTML=`<h2>Hola, ${PERFILES[q]}</h2><form><label for="cl">Contraseña</label><input id="cl" type="password" autocomplete="current-password" required><p class="mal" role="alert"></p><button class="b1 big">Entrar</button><button type="button" class="b2" data-v>Volver</button></form>`;
    const f=d.querySelector('form'),i=d.querySelector('#cl'),m=d.querySelector('.mal'),bt=f.querySelector('.b1');i.focus();
    f.onsubmit=async e=>{e.preventDefault();bt.disabled=true;bt.textContent='Comprobando…';m.textContent='';let ok=false,x='Contraseña incorrecta. Prueba otra vez.';
      try{ok=await abre(q,i.value)}catch{x='Este navegador no puede comprobar la contraseña. Abre la web con https.'}
      if(ok){try{sessionStorage.setItem(PRE+'perfil',q)}catch{}location.hash='';location.reload();return}
      m.textContent=x;bt.disabled=false;bt.textContent='Entrar';i.select()};
  };
  document.querySelector('header').after(d);
}
function ventana(){
  const de=conf?conf.de:location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]:'',v=document.createElement('dialog');v.className='nube';
  const ver=conf?`<p id="nube-e">${estado}</p><p><a target="_blank" rel="noopener" href="https://github.com/${encodeURIComponent(conf.de)}/${encodeURIComponent(conf.repo)}/commits/HEAD/${quien}.json">Ver el registro de ${PERFILES[quien]}</a></p><div class="row"><button type="button" class="b1" data-a="ya">Guardar ahora</button><button type="button" class="b2" data-a="fuera">Desconectar este navegador</button></div>`
  :`<p>Ahora el progreso se queda en este navegador. Conéctalo una vez por dispositivo y se guardará en GitHub.</p><form><label>Usuario de GitHub<input name="de" required autocomplete="off" autocapitalize="none" spellcheck="false"></label><label>Repositorio de datos<input name="repo" required value="estudio-datos" autocomplete="off" autocapitalize="none" spellcheck="false"></label><label>Clave de acceso<input name="clave" type="password" required autocomplete="off" placeholder="github_pat_…"></label><p class="peq">El README explica cómo crearla. Se queda solo en este navegador: no lo hagas en un ordenador compartido.</p><p id="nube-e" class="mal" role="alert"></p><button class="b1">Conectar</button></form>`;
  v.innerHTML=`<div class="ch"><h3>Guardado en GitHub</h3><button type="button" class="b2" data-a="x">Cerrar</button></div>${ver}`;
  document.body.append(v);v.showModal();v.onclose=()=>v.remove();
  const f=v.querySelector('form');if(f){f.de.value=de;f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button'),m=v.querySelector('#nube-e'),c={de:f.de.value.trim(),repo:f.repo.value.trim(),clave:f.clave.value.trim()};b.disabled=true;m.textContent='';
    try{const r=await api('',{},c);if(!r.ok)throw new Fallo('No encuentro ese repositorio, o la clave no llega a él.');const j=await r.json();if(!j.private&&!confirm('Ese repositorio es público: cualquiera podrá ver el progreso. ¿Seguir igualmente?')){b.disabled=false;return}
      conf=c;ls.set('github',c);v.close();sinc()}catch(x){m.textContent=x instanceof Fallo?x.message:'No se ha podido conectar.';b.disabled=false}}}
  v.onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a==='x')v.close();if(a==='ya')sinc();if(a==='fuera'){clearTimeout(reloj);conf=null;ls.del('github');pon('Solo en este navegador');v.close()}};
}
function empieza(a){
  app=a;D=ls.get(quien+':datos')||{};
  barra=document.createElement('div');barra.className='perfil';
  barra.innerHTML=`<button type="button" data-n><span data-s role="status"></span></button><button type="button" data-c><b>${PERFILES[quien]}</b> · Cambiar</button>`;
  barra.querySelector('[data-n]').onclick=ventana;
  barra.querySelector('[data-c]').onclick=async()=>{if(conf){const p=sinc();await Promise.race([p,new Promise(z=>setTimeout(z,4000))])}try{sessionStorage.removeItem(PRE+'perfil')}catch{}location.hash='';location.reload()};
  document.querySelector('.top').append(barra);pon(conf?'Conectando…':'Solo en este navegador');sinc();
  document.addEventListener('visibilitychange',()=>{if(document.hidden?reloj:Date.now()-ultimo>30e3)sinc()});addEventListener('online',sinc);
}
window.Nube={huella,get quien(){return quien},pre:()=>PRE+quien+':',elige,empieza,cambio,_:{marca,une,vuelca}};
}
