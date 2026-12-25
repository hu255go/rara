// Planificador: función pura. Dado el progreso y el tiempo libre, reparte lo pendiente hasta cada examen.
(function(root){
const SUBJ={
 al:{n:'Álgebra Lineal',s:'Lineal',exam:'2027-01-08'},
 inf:{n:'Informática',s:'Informática',exam:'2027-01-11'},
 cal:{n:'Cálculo Infinitesimal',s:'Cálculo',exam:'2027-01-15'},
 qui:{n:'Química',s:'Química',exam:'2027-01-18'},
 bas:{n:'Álgebra Básica',s:'Básica',exam:'2027-01-20'},
 fis:{n:'Física',s:'Física',exam:'2027-01-22'}};
const ORDER=['al','inf','cal','qui','bas','fis'];
const FIRST='2026-12-25',LAST='2027-01-22';
const FIJO={'2026-12-25':{M:0},'2026-12-27':{T:0},'2026-12-31':{T:0},'2027-01-01':{M:0,T:0},'2027-01-06':{M:0,T:0},'2027-01-22':{M:0,T:0}};
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const day=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const add=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((day(b)-day(a))/864e5);
const IV={1:[2,5,9],2:[4,9],3:[8]};
const isExam=d=>ORDER.find(s=>SUBJ[s].exam===d);

function cap(date,slot,avail){
  const o=avail&&avail[date];
  if(o&&o[slot]!=null)return o[slot];
  if(FIJO[date]&&FIJO[date][slot]!=null)return FIJO[date][slot];
  if(isExam(date))return slot==='M'?0:150;   // supone el examen por la mañana
  return date<FIRST||date>LAST?0:180;
}
// minutos que quedan de verdad hoy en cada turno
function capHoy(slot,now,avail,progress){
  const date=iso(now),c=cap(date,slot,avail),m=now.getHours()*60+now.getMinutes(),o=avail&&avail[date];
  if(o&&o[slot]!=null&&o.at){
    let used=0;for(const k in progress){const p=progress[k];if(p.at&&p.at>=o.at&&p.min)used+=p.min}
    if(slot==='M'&&m>=15*60)return 0;
    return Math.max(0,Math.min(c-used,(slot==='M'?15*60:24*60)-m));
  }
  return Math.max(0,Math.min(c,(slot==='M'?14*60:21*60+30)-m));
}
function nextReview(b,p){
  if(!p||!p.done||p.ya||b.fin)return null;
  const n=(p.rev||[]).length,iv=IV[p.rate||2][n];
  if(iv==null)return null;
  const last=n?p.rev[n-1]:p.done,d=add(last,iv),ex=SUBJ[b.s].exam;
  if(d>=ex){return (p.rate===1&&diff(last,ex)>1)?add(ex,-1):null}
  return d;
}
function pace(blocks,progress){
  const r=[];for(const b of blocks){const p=progress[b.id];if(p&&p.done&&p.min>=10&&!b.fin)r.push(p.min/b.min)}
  if(r.length<3)return 1;
  r.sort((a,b)=>a-b);const m=r[r.length>>1];return Math.min(1.6,Math.max(.6,m));
}
function build(blocks,st,now,sinVispera){
  const progress=st.progress||{},avail=st.avail||{},prio=st.prio||{};
  const today=iso(now),k=pace(blocks,progress);
  const start=today<FIRST?FIRST:today;
  const slots=[];
  for(let d=start;d<=LAST;d=add(d,1))for(const s of['M','T']){
    const c=d===today?capHoy(s,now,avail,progress):cap(d,s,avail);
    slots.push({date:d,slot:s,cap:c,free:c,items:[]});
  }
  const lim=s=>{const e=SUBJ[s].exam;let i=slots.findIndex(x=>x.date>=e);return i<0?(e<start?0:slots.length):i};
  const sinAsignar=[];
  // 1) simulacro y repaso final: pegados al examen
  for(const s of ORDER){
    const L=lim(s);if(!L)continue;
    const fin=blocks.filter(b=>b.s===s&&b.fin&&!(progress[b.id]&&progress[b.id].done));
    let tope=L-1;
    for(const b of fin.slice().reverse()){
      let j=-1;
      for(let i=tope;i>=Math.max(0,L-7);i--)if(slots[i].free>=b.min*.85){j=i;break}
      if(j<0){let best=0;for(let i=tope;i>=Math.max(0,L-7);i--)if(slots[i].free>best){best=slots[i].free;j=i}if(best<30)j=-1}
      if(j<0){sinAsignar.push(b.id);continue}
      const m=Math.min(b.min,slots[j].free);
      slots[j].items.push({id:b.id,s,min:m,kind:'fin'});slots[j].free-=m;tope=j;
    }
  }
  // 2) repasos espaciados ya ganados
  for(const b of blocks){
    const r=nextReview(b,progress[b.id]);if(!r)continue;
    const L=lim(b.s),m=progress[b.id].rate===1?35:20;
    for(let i=0;i<L;i++)if(slots[i].date>=r&&slots[i].free>=m){slots[i].items.push({id:b.id,s:b.s,min:m,kind:'rev'});slots[i].free-=m;break}
  }
  // reserva para repasos que aún no existen
  for(const x of slots)if(x.date>add(start,1)&&x.free>=120)x.free-=15;
  // 3) contenido pendiente, recortando si no cabe
  const pend={};
  for(const s of ORDER){
    pend[s]=lim(s)?blocks.filter(b=>b.s===s&&!b.fin&&!(progress[b.id]&&progress[b.id].done)).map((b,i)=>({b,i,p:Math.max(0,Math.min(4,b.p-(prio[b.id]||0))),min:Math.round(b.min*k/5)*5,exp:false})):[];
    pend[s].sort((x,y)=>(prio[y.b.id]||0)-(prio[x.b.id]||0)||x.i-y.i);
  }
  const freeTo=(a,z)=>{let t=0;for(let i=a;i<z;i++)t+=slots[i].free;return t};
  const need=s=>pend[s].reduce((t,x)=>t+x.min,0);
  let recortados=0;
  for(const s of ORDER){
    const L=lim(s);if(!L)continue;
    const upto=ORDER.slice(0,ORDER.indexOf(s)+1);
    const falta=()=>upto.reduce((t,x)=>t+need(x),0)-freeTo(0,L)*.95;
    for(const[pr,f]of[[3,.5],[2,.6],[1,.7],[2,.35],[1,.5]]){
      if(falta()<=0)break;
      for(const x of upto.slice().reverse())for(const y of pend[x].slice().reverse()){
        if(falta()<=0)break;
        const m=Math.max(20,Math.round(y.b.min*k*f/5)*5);
        if((pr===3?y.p>=3:y.p===pr||(pr===1&&y.p<1))&&y.min>m){if(!y.exp)recortados++;y.exp=true;y.min=m}
      }
    }
  }
  if(recortados)for(const s of ORDER)pend[s].sort((x,y)=>Math.max(0,prio[y.b.id]||0)-Math.max(0,prio[x.b.id]||0)||(x.p>=3)-(y.p>=3)||x.i-y.i);
  let margen=Infinity,critica=null;
  for(const s of ORDER){const L=lim(s);if(!L)continue;const u=ORDER.slice(0,ORDER.indexOf(s)+1);const g=freeTo(0,L)-u.reduce((t,x)=>t+need(x),0);if(g<margen){margen=g;critica=s}}
  let prev=null;
  for(let i=0;i<slots.length;i++){
    const x=slots[i];let guard=0;
    while(x.free>=25&&guard++<12){
      let act=ORDER.filter(s=>pend[s].length&&lim(s)>i);
      if(!act.length)break;
      for(const s of ORDER){                      // si una fecha va justa, manda ella
        const L=lim(s);if(L<=i)continue;
        const u=ORDER.slice(0,ORDER.indexOf(s)+1),n=u.reduce((t,y)=>t+need(y),0);
        if(n&&n>=freeTo(i,L)*.9){const f=act.filter(y=>u.includes(y));if(f.length){act=f;break}}
      }
      const vis=isExam(add(x.date,1));             // víspera: solo ese examen, salvo que no quepa el resto
      if(vis&&margen>240&&!sinVispera){act=act.filter(s=>s===vis);if(!act.length)break}
      const hoy=slots.filter(y=>y.date===x.date).flatMap(y=>y.items).map(y=>y.s);
      act=act.map(s=>{
        const L=lim(s),d=diff(x.date,SUBJ[s].exam);
        let v=need(s)/Math.max(60,freeTo(i,L))*(1+4/Math.max(1,d));
        if(s===prev)v*=.6;
        if(!hoy.includes(s)&&new Set(hoy).size>=3)v*=.3;
        return{s,v};
      }).sort((a,b)=>b.v-a.v);
      let ok=false;
      for(const{s}of act){
        const q=pend[s][0];
        if(q.min<=x.free+20||(x.free>=60&&q.min*.62<=x.free)){
          pend[s].shift();x.items.push({id:q.b.id,s,min:q.min,kind:'new',exp:q.exp});x.free=Math.max(0,x.free-q.min);prev=s;ok=true;break;
        }
      }
      if(!ok)break;
    }
  }
  for(const s of ORDER)for(const y of pend[s])sinAsignar.push(y.b.id);
  if(sinAsignar.length&&margen>240&&!sinVispera){const o=build(blocks,st,now,true);if(o.sinAsignar.length<sinAsignar.length)return o}  // mejor mezclar en vísperas que dejar temas fuera
  // 4) si sobra tiempo: práctica de examen de la próxima asignatura
  for(const x of slots)if(x.free>=45){
    const s=ORDER.find(s=>SUBJ[s].exam>x.date);if(!s)continue;
    const m=Math.min(90,x.free);x.items.push({id:'prac-'+s,s,min:m,kind:'prac'});x.free-=m;
  }
  const ord={rev:0,new:1,prac:2,fin:3},pos=Object.fromEntries(blocks.map((b,i)=>[b.id,i]));
  for(const x of slots)x.items.sort((a,b)=>ord[a.kind]-ord[b.kind]||(a.kind==='fin'?pos[a.id]-pos[b.id]:0));
  return{slots,margen,critica,recortados,sinAsignar,pace:k,today};
}
root.Plan={SUBJ,ORDER,FIRST,LAST,build,cap,capHoy,nextReview,iso,day,add,diff,isExam};
if(typeof module!=='undefined')module.exports=root.Plan;
})(typeof globalThis!=='undefined'?globalThis:this);
