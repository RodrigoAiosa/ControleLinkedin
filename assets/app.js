function parseCSV(text){
  const rows=[];let row=[],cur="",q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c=='"'){if(text[i+1]=='"'){cur+='"';i++}else q=false}else cur+=c}
    else if(c=='"')q=true;
    else if(c==','){row.push(cur);cur=""}
    else if(c=='\n'){row.push(cur);rows.push(row);row=[];cur=""}
    else if(c!='\r')cur+=c}
  if(cur||row.length){row.push(cur);rows.push(row)}
  const head=rows.shift();
  return rows.filter(r=>r.length>1).map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]||""])));
}

// Data no formato dd/mm/aaaa hh:mm:ss, fuso de Brasília
const fmtDataHora=v=>{
  const d=new Date(v);if(isNaN(d))return v||"";
  return new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",
    day:"2-digit",month:"2-digit",year:"numeric",
    hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false})
    .format(d).replace(",","");
};
const fmt=n=>Number(n||0).toLocaleString("pt-BR");
const esc=s=>(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function load(p){const r=await fetch(p+"?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw new Error(p);return parseCSV(await r.text())}
function bars(el,entries){
  const max=Math.max(...entries.map(e=>e[1]),1);
  el.innerHTML=entries.map(([k,v,tip])=>`<div class="bar-row" data-tip="${esc(tip||(k+": "+fmt(v)))}" tabindex="0"><span>${esc(k)}</span><b>${fmt(v)}</b><div class="bar"><i style="width:${100*v/max}%"></i></div></div>`).join("");
}

// GRÁFICOS TRADICIONAIS (SVG, sem biblioteca): colunas, linha e rosca, com tooltip
const CORES=["#0b5ed7","#198754","#fd7e14","#6f42c1","#d63384","#0dcaf0","#ffc107","#6c757d","#20c997","#e83e8c","#6610f2","#adb5bd"];
function graficoColunas(el,dados,unidade=""){
  const W=560,H=240,base=205,topo=18,max=Math.max(...dados.map(d=>d[1]),1);
  const passo=W/dados.length,larg=Math.min(34,passo*.62);
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img">`+
   [0,.25,.5,.75,1].map(f=>{const y=base-(base-topo)*f;return `<line x1="0" x2="${W}" y1="${y}" y2="${y}" class="grade"/><text x="2" y="${y-3}" class="eixo">${fmt(Math.round(max*f))}</text>`}).join("")+
   dados.map((d,i)=>{const h=(base-topo)*d[1]/max,x=i*passo+(passo-larg)/2;
     return `<g class="ponto"><title>${esc(d[2]||(d[0]+": "+fmt(d[1])+unidade))}</title><rect x="${x}" y="${base-h}" width="${larg}" height="${Math.max(h,1)}" rx="3" fill="${CORES[i%CORES.length]}"/><text x="${x+larg/2}" y="${base-h-5}" text-anchor="middle" class="valor">${fmt(d[1])}</text><text x="${x+larg/2}" y="${base+16}" text-anchor="middle" class="eixo">${esc(d[0].slice(0,3))}</text></g>`}).join("")+"</svg>";
}
function graficoLinha(el,dados,unidade=""){
  const W=560,H=240,base=205,topo=18,max=Math.max(...dados.map(d=>d[1]),1),passo=W/(dados.length-1||1);
  const pts=dados.map((d,i)=>[i*passo,base-(base-topo)*d[1]/max]);
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img">`+
   [0,.25,.5,.75,1].map(f=>{const y=base-(base-topo)*f;return `<line x1="0" x2="${W}" y1="${y}" y2="${y}" class="grade"/><text x="2" y="${y-3}" class="eixo">${fmt(Math.round(max*f))}</text>`}).join("")+
   `<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" stroke="#0b5ed7" stroke-width="3" stroke-linejoin="round"/>`+
   dados.map((d,i)=>`<g class="ponto"><title>${esc(d[2]||(d[0]+": "+fmt(d[1])+unidade))}</title><circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="5" fill="#fff" stroke="#0b5ed7" stroke-width="3"/><text x="${pts[i][0]}" y="${pts[i][1]-11}" text-anchor="middle" class="valor">${fmt(d[1])}</text><text x="${pts[i][0]}" y="${base+16}" text-anchor="middle" class="eixo">${esc(d[0].slice(0,3))}</text></g>`).join("")+"</svg>";
}
function graficoRosca(el,dados){
  const total=dados.reduce((s,d)=>s+d[1],0)||1;let ang=-Math.PI/2;
  const cx=110,cy=110,r=88,ri=54;
  const arcos=dados.map((d,i)=>{const frac=d[1]/total,a2=ang+frac*Math.PI*2;
    const p=(rad,a)=>[cx+rad*Math.cos(a),cy+rad*Math.sin(a)];
    const grande=frac>.5?1:0;
    const path=`M ${p(r,ang)} A ${r} ${r} 0 ${grande} 1 ${p(r,a2)} L ${p(ri,a2)} A ${ri} ${ri} 0 ${grande} 0 ${p(ri,ang)} Z`;
    ang=a2;
    return `<path d="${path}" fill="${CORES[i%CORES.length]}" class="ponto"><title>${esc(d[0]+": "+fmt(d[1])+" ("+Math.round(100*frac)+"%)")}</title></path>`}).join("");
  el.innerHTML=`<div class="rosca-wrap"><svg viewBox="0 0 220 220" class="grafico rosca" role="img">${arcos}<text x="${cx}" y="${cy-2}" text-anchor="middle" class="rosca-total">${fmt(total)}</text><text x="${cx}" y="${cy+18}" text-anchor="middle" class="eixo">comentários</text></svg>`+
   `<ul class="legenda">${dados.map((d,i)=>`<li><i style="background:${CORES[i%CORES.length]}"></i>${esc(d[0])} <b>${fmt(d[1])}</b></li>`).join("")}</ul></div>`;
}
let comentarios=[];
function mesRef(c){const e=(c["Data/hora do comentário (exata)"]||"").slice(3,10);if(e)return e;const m=c["Mês referência"]||"";return m.length===7?m.slice(5,7)+"/"+m.slice(0,4):""}
function render(){
  const busca=document.getElementById("f-busca").value.toLowerCase();
  const status=document.getElementById("f-status").value;
  const tema=document.getElementById("f-tema").value;
  const mes=document.getElementById("f-mes").value;
  const ano=document.getElementById("f-ano").value;
  const rows=comentarios.filter(c=>
    (!status||c["Status"]===status)&&(!tema||c["Tema/formato"]===tema)&&
    (!mes||mesRef(c).slice(0,2)===mes)&&
    (!ano||mesRef(c).slice(3,7)===ano)&&
    (!busca||JSON.stringify(c).toLowerCase().includes(busca)));
  // Doherty: feedback imediato do filtro
  atualizarIndicadores(rows);
  const nomeMes={"01":"Janeiro","02":"Fevereiro","03":"Março","04":"Abril","05":"Maio","06":"Junho","07":"Julho","08":"Agosto","09":"Setembro","10":"Outubro","11":"Novembro","12":"Dezembro"};
  const ativos=[];
  if(busca)ativos.push(["Busca",document.getElementById("f-busca").value,"f-busca"]);
  if(status)ativos.push(["Status",status,"f-status"]);
  if(tema)ativos.push(["Tema",tema,"f-tema"]);
  if(ano)ativos.push(["Ano",ano,"f-ano"]);
  if(mes)ativos.push(["Mês",nomeMes[mes],"f-mes"]);
  document.getElementById("filtros-ativos").innerHTML=
    `<span class="fa-rotulo">Filtros:</span>`+
    (ativos.length?ativos.map(([k,v,id])=>`<span class="chip">${esc(k)}: <b>${esc(v)}</b><button type="button" data-limpar="${id}" aria-label="Remover filtro ${esc(k)}">×</button></span>`).join("")
    :`<span class="chip chip-vazio">Nenhum filtro selecionado</span>`)+
    (ativos.length?`<button type="button" class="chip-limpar-todos" id="limpar-filtros">Limpar todos</button>`:"");
  document.getElementById("contador-resultados").textContent=
    rows.length===comentarios.length?`${fmt(rows.length)} comentários`:`${fmt(rows.length)} de ${fmt(comentarios.length)} comentários`;
  document.querySelector("#tabela tbody").innerHTML=rows.map(c=>`<tr data-detalhe="${comentarios.indexOf(c)}" tabindex="0" title="Clique para ver os detalhes">
    <td style="white-space:nowrap"><b>${esc((c["Data/hora do comentário (exata)"]||c["Data do post (aprox.)"]||"").slice(0,10))}</b><br><small>${esc((c["Data/hora do comentário (exata)"]||"").slice(11))}</small></td>
    <td><b>${esc(c["Autor do comentário"])}</b><br><small>${esc(c["Cargo/empresa do autor"])}</small></td>
    <td><a href="${esc(c["URL do post"])}" target="_blank" rel="noopener">${esc(c["Post (título/primeira linha)"])}</a><br><small>${fmt(c["Impressões do post"])} impressões</small></td>
    <td>${esc(c["Tema/formato"])}</td><td>${esc(c["Texto do comentário"])}</td>
    <td><span class="badge ${c["Status"]==="Respondido"?"ok":"pend"}">${esc(c["Status"])}</span>${status==="Pendente"&&c["Status"]==="Pendente"?`<br><button type="button" class="btn-responder" data-responder="${comentarios.indexOf(c)}">Responder</button>`:""}</td>
    <td style="white-space:nowrap">${esc(c["Data/hora da resposta (exata)"]||"—")}</td>
    <td style="white-space:nowrap"><b>${esc(c["Tempo de resposta"]||"—")}</b></td>
    <td>${esc(c["Texto da resposta"])}</td></tr>`).join("");
}
function atualizarIndicadores(com){
const resp=com.filter(c=>c["Respondido?"]==="Sim").length;
document.getElementById("k-comentarios").textContent=fmt(com.length);
document.getElementById("k-respondidos").textContent=fmt(resp);
document.getElementById("k-pendentes").textContent=fmt(com.length-resp);
document.getElementById("k-taxa").textContent=(com.length?Math.round(100*resp/com.length):0)+"%";
document.getElementById("k-autores").textContent=fmt(new Set(com.map(c=>c["Autor do comentário"])).size);
const postsUnicos={};com.forEach(c=>postsUnicos[c["URL do post"]]=+c["Impressões do post"]||0);
document.getElementById("k-impressoes").textContent=fmt(Object.values(postsUnicos).reduce((s,v)=>s+v,0));
const NOMES=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const todosMeses=[...new Set(comentarios.map(mesRef).filter(Boolean))].sort((a,b)=>a.slice(3).localeCompare(b.slice(3))||a.slice(0,2).localeCompare(b.slice(0,2)));
const mesesAno=[];if(todosMeses.length){let[a,b]=[todosMeses[0],todosMeses[todosMeses.length-1]];let y=+a.slice(3),m=+a.slice(0,2);while(y<+b.slice(3)||(y===+b.slice(3)&&m<=+b.slice(0,2))){mesesAno.push(String(m).padStart(2,"0")+"/"+y);m++;if(m>12){m=1;y++}}}
const rotulo=m=>NOMES[+m.slice(0,2)-1]+"/"+m.slice(5,7);
if(mesesAno.length)document.querySelectorAll(".periodo").forEach(el=>el.textContent=rotulo(mesesAno[0])+" a "+rotulo(mesesAno[mesesAno.length-1]));
const countBy=key=>Object.entries(com.reduce((a,c)=>(a[c[key]]=(a[c[key]]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]);
graficoRosca(document.getElementById("chart-tema"),countBy("Tema/formato").slice(0,8));
bars(document.getElementById("chart-autores"),countBy("Autor do comentário").slice(0,8));
graficoLinha(document.getElementById("chart-evolucao"),mesesAno.map(m=>{
  const cs=com.filter(c=>mesRef(c)===m);
  const resp=cs.filter(c=>c["Status"]==="Respondido").length;
  const pct=cs.length?Math.round(100*resp/cs.length):0;
  return [rotulo(m),pct,`${rotulo(m)}\nTaxa de resposta: ${pct}%\nRespondidos: ${resp} de ${cs.length}\nPendentes: ${cs.length-resp}`]}));
// Tempo de resposta exato + SLA de 10 minutos
const parseDH=s=>{const m=(s||"").match(/(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})/);return m?new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5],+m[6]):null};
const tempos=com.map(c=>{const a=parseDH(c["Data/hora do comentário (exata)"]),b=parseDH(c["Data/hora da resposta (exata)"]);return a&&b?(b-a)/60000:null}).filter(v=>v!=null).sort((x,y)=>x-y);
if(!tempos.length){document.getElementById("k-tempo-medio").textContent="–";
document.getElementById("k-tempo-mediana").textContent="sem respostas no filtro";
document.getElementById("tempo-resumo").textContent="Meta: responder em até 10 minutos.";
bars(document.getElementById("chart-tempo"),[["Até 10 min",0],["10 min a 1 h",0],["1 h a 24 h",0],["Mais de 24 h",0]]);}
if(tempos.length){
  const med=tempos[Math.floor(tempos.length/2)];
  const media=tempos.reduce((s,v)=>s+v,0)/tempos.length;
  const pct=lim=>Math.round(100*tempos.filter(v=>v<=lim).length/tempos.length);
  const fmtT=m=>m<60?Math.round(m)+" min":m<1440?(m/60).toFixed(1).replace(".",",")+" h":(m/1440).toFixed(1).replace(".",",")+" d";
  document.getElementById("k-tempo-medio").textContent=fmtT(media);
  document.getElementById("k-tempo-mediana").textContent="mediana: "+fmtT(med);
  document.getElementById("tempo-resumo").textContent=
    `Média ${fmtT(media)} · mediana ${fmtT(med)} · ${pct(10)}% em até 10 min (meta) · ${pct(60)}% em até 1 h`;
  bars(document.getElementById("chart-tempo"),[
    ["Até 10 min",tempos.filter(v=>v<=10).length],
    ["10 min a 1 h",tempos.filter(v=>v>10&&v<=60).length],
    ["1 h a 24 h",tempos.filter(v=>v>60&&v<=1440).length],
    ["Mais de 24 h",tempos.filter(v=>v>1440).length]]);
}
const porDia=Object.entries(com.reduce((a,c)=>{const d=(c["Data/hora do comentário (exata)"]||"").slice(0,10);if(d)a[d]=(a[d]||0)+1;return a},{}))
  .sort((a,b)=>a[0].slice(6).localeCompare(b[0].slice(6))||a[0].slice(3,5).localeCompare(b[0].slice(3,5))||a[0].slice(0,2).localeCompare(b[0].slice(0,2)));
bars(document.getElementById("chart-dia"),porDia.slice(-14));
// Horário de chegada dos comentários (faixas de 3h)
const faixas=["00–03h","03–06h","06–09h","09–12h","12–15h","15–18h","18–21h","21–24h"];
const porHora=faixas.map((f,i)=>[f,com.filter(c=>{const h=+(c["Data/hora do comentário (exata)"]||"").slice(11,13);return h>=i*3&&h<i*3+3}).length]);
graficoColunas(document.getElementById("chart-hora"),porHora.map(([f,v])=>[f,v,`${f}\nComentários: ${v}`]));
// Alcance médio por tema (posts únicos com comentários)
const vistos=new Set(),alc={};
com.forEach(c=>{const k=c["URL do post"];if(vistos.has(k))return;vistos.add(k);
  const t=c["Tema/formato"];alc[t]=alc[t]||[];alc[t].push(+c["Impressões do post"]||0)});
bars(document.getElementById("chart-alcance"),
  Object.entries(alc).map(([t,v])=>[t,Math.round(v.reduce((s,x)=>s+x,0)/v.length)]).sort((a,b)=>b[1]-a[1]));
bars(document.getElementById("chart-quem"),countBy("Quem respondeu"));
// Série mensal dinâmica, do primeiro ao último mês com dados
const meses=mesesAno;
const mesDe=mesRef;
graficoColunas(document.getElementById("chart-mes"),meses.map(m=>{const cs=com.filter(c=>mesDe(c)===m);
  const resp=cs.filter(c=>c["Status"]==="Respondido").length;
  return [rotulo(m),cs.length,`${rotulo(m)}\nComentários: ${cs.length}\nRespondidos: ${resp}\nPendentes: ${cs.length-resp}\nComentaristas: ${new Set(cs.map(c=>c["Autor do comentário"])).size}`]}));
const temposMes=m=>com.filter(c=>mesDe(c)===m).map(c=>{
  const a=parseDH(c["Data/hora do comentário (exata)"]),b=parseDH(c["Data/hora da resposta (exata)"]);
  return a&&b?(b-a)/60000:null}).filter(v=>v!=null).sort((x,y)=>x-y);
const fmtH=m=>Math.round(m/60*10)/10;
graficoColunas(document.getElementById("chart-tempo-mes"),meses.map(m=>{const t=temposMes(m);
  const media=t.length?t.reduce((s,v)=>s+v,0)/t.length:0,med=t.length?t[Math.floor(t.length/2)]:0;
  const f=v=>v<60?Math.round(v)+" min":(v/60).toFixed(1).replace(".",",")+" h";
  return [rotulo(m),t.length?fmtH(media):0,`${rotulo(m)}\nTempo médio: ${t.length?f(media):"sem dados"}\nMediana: ${t.length?f(med):"sem dados"}\nRespostas: ${t.length}`]}));
const det=meses.map(m=>{const t=temposMes(m);if(!t.length)return null;
  const med=t[Math.floor(t.length/2)];
  return `${m}: média ${(t.reduce((s,v)=>s+v,0)/t.length/60).toFixed(1).replace(".",",")} h, mediana ${med<60?Math.round(med)+" min":(med/60).toFixed(1).replace(".",",")+" h"}`}).filter(Boolean);
if(det.length)document.getElementById("tempo-mes-resumo").textContent=det.join(" · ");
graficoLinha(document.getElementById("chart-sla-mes"),meses.map(m=>{const t=temposMes(m);
  const dentro=t.filter(v=>v<=10).length,pct=t.length?Math.round(100*dentro/t.length):0;
  return [rotulo(m),pct,`${rotulo(m)}\nMeta de 10 min: ${pct}%\nDentro da meta: ${dentro} de ${t.length} respostas`]}));
}
async function carregar(){
  try{
    const [com,posts,resumo,logs,monitoramento]=await Promise.all([
      load("data/comentarios.csv"),load("data/posts.csv"),
      load("data/resumo_diario.csv").catch(()=>[]),load("logs/atualizacoes.csv").catch(()=>[]),load("logs/monitoramento.csv").catch(()=>[])]);
    comentarios=com;
    document.getElementById("logs").innerHTML=logs.slice(-6).reverse()
      .map(l=>`<div class="bar-row"><span>${esc(fmtDataHora(l.data_hora))}</span><b>${esc(l.status)}</b><small>${esc(l.detalhe)}</small></div>`).join("")||"<p class='muted'>Sem logs ainda.</p>";
    if(logs.length)document.getElementById("atualizado").textContent="Última atualização: "+fmtDataHora(logs[logs.length-1].data_hora)+" (horário de Brasília)";
    if(monitoramento.length)document.getElementById("ultimo-monitoramento").textContent="Último monitoramento: "+fmtDataHora(monitoramento[monitoramento.length-1].data_hora)+" (horário de Brasília)";
    const sel=document.getElementById("f-tema");sel.length=1;
    [...new Set(com.map(c=>c["Tema/formato"]))].sort().forEach(t=>sel.add(new Option(t,t)));
    ["f-busca","f-status","f-tema","f-mes","f-ano"].forEach(id=>document.getElementById(id).addEventListener("input",render));
    render();
  }catch(e){document.body.insertAdjacentHTML("beforeend",`<p style="padding:0 32px;color:#a50e0e">Erro ao carregar os CSVs (${esc(e.message)}). Abra via GitHub Pages ou um servidor local — fetch não funciona em file://.</p>`)}
}
carregar();

// CAPA: tela inicial antes do dashboard
document.getElementById("btn-entrar").addEventListener("click",()=>{
  document.querySelector(".capa").classList.add("oculta");
  document.getElementById("dashboard").hidden=false;
  document.getElementById("btn-home").hidden=false;
  window.scrollTo(0,0);
});

// RESPONDER: abre modal com sugestão editável, copia e leva ao post
const modal=document.getElementById("modal-responder");
function fecharModal(){modal.hidden=true}
document.addEventListener("click",e=>{
  const btn=e.target.closest("[data-responder]");
  if(!btn)return;
  const c=comentarios[+btn.dataset.responder];
  const primeiro=(c["Autor do comentário"]||"").split(" ")[0];
  document.getElementById("modal-autor").textContent=
    `${c["Autor do comentário"]} · ${c["Cargo/empresa do autor"]||""} · post: ${c["Post (título/primeira linha)"]}`;
  document.getElementById("modal-comentario").textContent=c["Texto do comentário"];
  document.getElementById("modal-texto").value=
    c["Texto da resposta"]||`${primeiro}, obrigado pelo comentário! `;
  document.getElementById("modal-abrir").href=c["URL do post"]||"#";
  modal.hidden=false;
  document.getElementById("modal-texto").focus();
});
document.getElementById("modal-cancelar").addEventListener("click",fecharModal);
modal.addEventListener("click",e=>{if(e.target===modal)fecharModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")fecharModal()});
async function copiarResposta(){
  const txt=document.getElementById("modal-texto").value;
  try{await navigator.clipboard.writeText(txt)}catch(_){
    const ta=document.getElementById("modal-texto");ta.select();document.execCommand("copy")}
}
document.getElementById("modal-copiar").addEventListener("click",async e=>{
  await copiarResposta();e.target.textContent="Copiado!";
  setTimeout(()=>e.target.textContent="Copiar resposta",1800);
});
document.getElementById("modal-abrir").addEventListener("click",()=>{copiarResposta()});

// ATUALIZAR (capa): recarrega os CSVs sem sair da tela

// HOME: volta para a capa
document.getElementById("btn-home").addEventListener("click",()=>{
  document.getElementById("dashboard").hidden=true;
  document.getElementById("btn-home").hidden=true;
  document.querySelector(".capa").classList.remove("oculta");
  window.scrollTo(0,0);
});

// DETALHES DA LINHA: drawer lateral com todos os campos (Tesler: complexidade fora da tela principal)
const drawer=document.getElementById("drawer"),drawerFundo=document.getElementById("drawer-fundo");
function fecharDrawer(){drawer.hidden=true;drawerFundo.hidden=true}
function abrirDetalhe(c){
  const linha=(k,v)=>v?`<div class="det-linha"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`:"";
  document.getElementById("drawer-corpo").innerHTML=`
   <div class="det-grupo"><h3>Comentário</h3>
     ${linha("Autor",c["Autor do comentário"])}${linha("Cargo/empresa",c["Cargo/empresa do autor"])}
     ${linha("Data/hora",c["Data/hora do comentário (exata)"])}${linha("Status",c["Status"])}
     <p class="det-texto">${esc(c["Texto do comentário"])}</p></div>
   <div class="det-grupo"><h3>Resposta</h3>
     ${linha("Data/hora",c["Data/hora da resposta (exata)"])}${linha("Tempo de resposta",c["Tempo de resposta"])}
     ${linha("Quem respondeu",c["Quem respondeu"])}
     ${c["Texto da resposta"]?`<p class="det-texto">${esc(c["Texto da resposta"])}</p>`:"<p class='leitura'>Ainda sem resposta.</p>"}</div>
   <div class="det-grupo"><h3>Post</h3>
     ${linha("Título",c["Post (título/primeira linha)"])}${linha("Tema",c["Tema/formato"])}
     ${linha("Impressões",fmt(c["Impressões do post"]))}${linha("Reações",fmt(c["Reações do post"]))}
     ${c["URL do post"]?`<p><a href="${esc(c["URL do post"])}" target="_blank" rel="noopener">Abrir post no LinkedIn</a></p>`:""}</div>
   <div class="det-grupo"><h3>Registro</h3>
     ${linha("Mês",c["Mês referência"])}${linha("Tipo",c["Tipo"])}${linha("Sensível",c["Sensível?"])}
     ${linha("Observações",c["Observações"])}${linha("Fonte",c["Fonte/coleta"])}</div>`;
  drawer.hidden=false;drawerFundo.hidden=false;
  document.getElementById("drawer-fechar").focus();
}
document.addEventListener("click",e=>{
  const tr=e.target.closest("[data-detalhe]");
  if(tr&&!e.target.closest("a,button"))abrirDetalhe(comentarios[+tr.dataset.detalhe]);
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape")fecharDrawer();
  const tr=e.target.closest&&e.target.closest("[data-detalhe]");
  if(tr&&(e.key==="Enter"||e.key===" ")){e.preventDefault();abrirDetalhe(comentarios[+tr.dataset.detalhe])}
});
document.getElementById("drawer-fechar").addEventListener("click",fecharDrawer);
drawerFundo.addEventListener("click",fecharDrawer);

// MENU RETRÁTIL: recolhe/expande a sidebar de filtros
const btnMenu=document.getElementById("btn-menu");
btnMenu.addEventListener("click",()=>{
  const app=document.querySelector(".app");
  const recolhido=app.classList.toggle("collapsed");
  btnMenu.setAttribute("aria-expanded",String(!recolhido));
  btnMenu.setAttribute("aria-label",recolhido?"Expandir menu de filtros":"Recolher menu de filtros");
});

// Chips de filtros ativos: remover um ou limpar todos
document.addEventListener("click",e=>{
  const btn=e.target.closest("[data-limpar]");
  if(btn){document.getElementById(btn.dataset.limpar).value="";render();return}
  if(e.target.id==="limpar-filtros"){
    ["f-busca","f-status","f-tema","f-mes","f-ano"].forEach(id=>document.getElementById(id).value="");
    render();
  }
});

// Celular: filtros começam recolhidos para o conteúdo aparecer primeiro
if(window.innerWidth<=720){
  document.querySelector(".app").classList.add("collapsed");
  btnMenu.setAttribute("aria-expanded","false");
  btnMenu.setAttribute("aria-label","Expandir menu de filtros");
}
