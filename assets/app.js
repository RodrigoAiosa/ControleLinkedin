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
  el.innerHTML=entries.map(([k,v])=>`<div class="bar-row"><span>${esc(k)}</span><b>${fmt(v)}</b><div class="bar"><i style="width:${100*v/max}%"></i></div></div>`).join("");
}
let comentarios=[];
function render(){
  const busca=document.getElementById("f-busca").value.toLowerCase();
  const status=document.getElementById("f-status").value;
  const tema=document.getElementById("f-tema").value;
  const rows=comentarios.filter(c=>
    (!status||c["Status"]===status)&&(!tema||c["Tema/formato"]===tema)&&
    (!busca||JSON.stringify(c).toLowerCase().includes(busca)));
  // Doherty: feedback imediato do filtro
  document.getElementById("contador-resultados").textContent=
    rows.length===comentarios.length?`${fmt(rows.length)} comentários`:`${fmt(rows.length)} de ${fmt(comentarios.length)} comentários`;
  document.querySelector("#tabela tbody").innerHTML=rows.map(c=>`<tr>
    <td><b>${esc(c["Autor do comentário"])}</b><br><small>${esc(c["Cargo/empresa do autor"])}</small></td>
    <td><a href="${esc(c["URL do post"])}" target="_blank" rel="noopener">${esc(c["Post (título/primeira linha)"])}</a><br><small>${fmt(c["Impressões do post"])} impressões</small></td>
    <td>${esc(c["Tema/formato"])}</td><td>${esc(c["Texto do comentário"])}</td>
    <td><span class="badge ${c["Status"]==="Respondido"?"ok":"pend"}">${esc(c["Status"])}</span>${status==="Pendente"&&c["Status"]==="Pendente"?`<br><button type="button" class="btn-responder" data-responder="${comentarios.indexOf(c)}">Responder</button>`:""}</td>
    <td>${esc(c["Texto da resposta"])}</td></tr>`).join("");
}
async function carregar(){
  try{
    const [com,posts,resumo,logs]=await Promise.all([
      load("data/comentarios.csv"),load("data/posts.csv"),
      load("data/resumo_diario.csv").catch(()=>[]),load("logs/atualizacoes.csv").catch(()=>[])]);
    comentarios=com;
    const resp=com.filter(c=>c["Respondido?"]==="Sim").length;
    document.getElementById("k-comentarios").textContent=fmt(com.length);
    document.getElementById("k-respondidos").textContent=fmt(resp);
    document.getElementById("k-pendentes").textContent=fmt(com.length-resp);
    document.getElementById("k-taxa").textContent=(com.length?Math.round(100*resp/com.length):0)+"%";
    document.getElementById("k-autores").textContent=fmt(new Set(com.map(c=>c["Autor do comentário"])).size);
    document.getElementById("k-impressoes").textContent=fmt(posts.reduce((s,p)=>s+(+p["Impressões"]||0),0));
    const countBy=key=>Object.entries(com.reduce((a,c)=>(a[c[key]]=(a[c[key]]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]);
    bars(document.getElementById("chart-tema"),countBy("Tema/formato"));
    bars(document.getElementById("chart-autores"),countBy("Autor do comentário").slice(0,8));
    bars(document.getElementById("chart-evolucao"),resumo.map(r=>[r.data,+r.comentarios]));
    document.getElementById("logs").innerHTML=logs.slice(-6).reverse()
      .map(l=>`<div class="bar-row"><span>${esc(fmtDataHora(l.data_hora))}</span><b>${esc(l.status)}</b><small>${esc(l.detalhe)}</small></div>`).join("")||"<p class='muted'>Sem logs ainda.</p>";
    if(logs.length)document.getElementById("atualizado").textContent="Última atualização: "+fmtDataHora(logs[logs.length-1].data_hora)+" (horário de Brasília)";
    const sel=document.getElementById("f-tema");sel.length=1;
    [...new Set(com.map(c=>c["Tema/formato"]))].sort().forEach(t=>sel.add(new Option(t,t)));
    ["f-busca","f-status","f-tema"].forEach(id=>document.getElementById(id).addEventListener("input",render));
    render();
  }catch(e){document.body.insertAdjacentHTML("beforeend",`<p style="padding:0 32px;color:#a50e0e">Erro ao carregar os CSVs (${esc(e.message)}). Abra via GitHub Pages ou um servidor local — fetch não funciona em file://.</p>`)}
}
carregar();

// CAPA: tela inicial antes do dashboard
document.getElementById("btn-entrar").addEventListener("click",()=>{
  document.querySelector(".capa").classList.add("oculta");
  document.getElementById("dashboard").hidden=false;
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
// Equivalente ao "Run workflow": dispara o Actions via /api/atualizar,
// aguarda concluir e recarrega os CSVs já atualizados.
document.getElementById("btn-atualizar").addEventListener("click",async e=>{
  const btn=e.currentTarget;btn.disabled=true;
  const meta=document.getElementById("atualizado");
  try{
    btn.textContent="Disparando workflow…";
    const r=await fetch("/api/atualizar",{method:"POST"});
    if(!r.ok)throw new Error("api "+r.status);
    btn.textContent="Atualizando dados…";
    for(let i=0;i<60;i++){
      await new Promise(s=>setTimeout(s,5000));
      const s=await (await fetch("/api/atualizar")).json();
      if(s.status==="completed"){
        if(s.conclusao!=="success")throw new Error("workflow "+s.conclusao);
        break;
      }
      if(i===59)throw new Error("tempo esgotado aguardando o workflow");
    }
    await carregar();
    btn.textContent="Atualizado ✓";
  }catch(err){
    // Sem a API configurada, cai para o Run workflow manual no GitHub
    meta.textContent="Não foi possível disparar automaticamente ("+err.message+"). Abrindo o Actions para o Run workflow manual…";
    window.open("https://github.com/RodrigoAiosa/ControleLinkedin/actions/workflows/atualizar.yml","_blank");
    btn.textContent="Atualizar";
  }
  setTimeout(()=>{btn.disabled=false;if(btn.textContent!=="Atualizar")btn.textContent="Atualizar"},2500);
});
