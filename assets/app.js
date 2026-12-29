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
const fmt=n=>Number(n||0).toLocaleString("pt-BR");
const esc=s=>(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function load(p){const r=await fetch(p);if(!r.ok)throw new Error(p);return parseCSV(await r.text())}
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
    <td><span class="badge ${c["Status"]==="Respondido"?"ok":"pend"}">${esc(c["Status"])}</span></td>
    <td>${esc(c["Texto da resposta"])}</td></tr>`).join("");
}
(async()=>{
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
      .map(l=>`<div class="bar-row"><span>${esc(l.data_hora)}</span><b>${esc(l.status)}</b><small>${esc(l.detalhe)}</small></div>`).join("")||"<p class='muted'>Sem logs ainda.</p>";
    if(logs.length)document.getElementById("atualizado").textContent="Última atualização: "+logs[logs.length-1].data_hora;
    const sel=document.getElementById("f-tema");
    [...new Set(com.map(c=>c["Tema/formato"]))].sort().forEach(t=>sel.add(new Option(t,t)));
    ["f-busca","f-status","f-tema"].forEach(id=>document.getElementById(id).addEventListener("input",render));
    render();
  }catch(e){document.body.insertAdjacentHTML("beforeend",`<p style="padding:0 32px;color:#a50e0e">Erro ao carregar os CSVs (${esc(e.message)}). Abra via GitHub Pages ou um servidor local — fetch não funciona em file://.</p>`)}
})();
