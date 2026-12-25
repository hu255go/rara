// Lee las lecciones: cada línea empieza por un marcador (?,-,+,*,=,!,#,~,&,>,<) y lo demás continúa el bloque anterior.
(function(root){
function parse(txt){
  const out=[];let L=null,cur=null,fence=false;
  const put=(k,v)=>{if(k==='>'){const[q,src]=v.split(/ \| (?=[^|]*$)/);cur={q,src:src||'',a:''};L.ex.push(cur);cur._k='q'}
    else if(k==='<'){const e=L.ex[L.ex.length-1];e.a=v;cur=e;cur._k='a'}
    else{cur={t:v,_k:'t'};(L[k]=L[k]||[]).push(cur)}};
  for(const line of txt.split('\n')){
    if(!fence&&line[0]==='@'){const[id,t,min,p,doc,f]=line.slice(1).split('|');
      L={id,s:id.replace(/\d+$/,''),t,min:+min,p:+p,fin:f==='final',ex:[],doc:(doc||'').split(',').filter(Boolean).map(d=>{const[k,r]=d.split(':');const[a,b]=(r||'').split('-').map(Number);return{k,a,b:b||a}})};out.push(L);cur=null;continue}
    if(!L)continue;
    if(!fence&&/^[?\-+*=!#~&><] /.test(line)){put(line[0],line.slice(2))}
    else if(cur)cur[cur._k]+='\n'+line;
    if((line.match(/```/g)||[]).length%2)fence=!fence;
  }
  for(const l of out)for(const k in l)if(Array.isArray(l[k])&&k!=='doc')l[k].forEach(x=>{delete x._k;for(const y in x)if(typeof x[y]==='string')x[y]=x[y].trim()});
  return out;
}
root.parseLessons=parse;if(typeof module!=='undefined')module.exports=parse;
})(typeof globalThis!=='undefined'?globalThis:this);
