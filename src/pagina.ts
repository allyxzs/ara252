// Página web do ARA 252: roxo vidro, semana em grade com blocos
// ocupados e a janela comum destacada em lima.
export const PAGINA = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 252 · Calendários de Grupo</title>
<style>
:root{--fundo:#1b0f2e;--vidro:rgba(196,181,253,.10);--borda:rgba(196,181,253,.30);
--roxo:#8b5cf6;--lima:#a3e635;--texto:#f5f0ff;--suave:#c4b5fd}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;color:var(--texto);
background:radial-gradient(900px 500px at 10% -10%,#4c1d95,transparent),
radial-gradient(720px 440px at 96% 0,#6d28d9,transparent),var(--fundo);min-height:100vh}
header{display:flex;align-items:center;gap:16px;padding:26px 36px 6px;flex-wrap:wrap}
.logo{width:54px;height:54px;border-radius:16px;background:linear-gradient(135deg,#a78bfa,#7c3aed);
display:grid;place-items:center;font-weight:900;font-size:21px;color:#1b0f2e}
h1{margin:0;font-size:30px}h1 span{color:#c4b5fd}
.sub{color:var(--suave)}
nav{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
.pilula{border:1px solid var(--borda);background:var(--vidro);color:var(--texto);
border-radius:999px;padding:8px 14px;cursor:pointer;font-size:13px}
.pilula.ativa{background:var(--lima);color:#1b0f2e;font-weight:700;border-color:var(--lima)}
main{padding:22px 36px 40px;max-width:1280px;margin:auto}
.numeros{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:20px}
@media(max-width:860px){.numeros{grid-template-columns:repeat(2,1fr)}}
.num{background:var(--vidro);border:1px solid var(--borda);border-radius:20px;
padding:16px;backdrop-filter:blur(10px)}
.num b{font-size:34px;display:block}.num span{color:var(--suave);font-size:13px}
.num .lima{color:var(--lima)}
.semana{display:grid;grid-template-columns:repeat(7,1fr);gap:12px}
@media(max-width:980px){.semana{grid-template-columns:repeat(2,1fr)}}
.dia{background:var(--vidro);border:1px solid var(--borda);border-radius:20px;
padding:14px;backdrop-filter:blur(10px);min-height:300px}
.dia.destacado{border-color:var(--lima);box-shadow:0 0 0 2px rgba(163,230,53,.35)}
.dia h3{margin:0 0 12px;font-size:15px;text-transform:capitalize}
.trilha{position:relative;height:240px;background:rgba(27,15,46,.55);border-radius:12px}
.bloco{position:absolute;left:6px;right:6px;border-radius:8px;background:rgba(139,92,246,.75);
font-size:11px;padding:3px 6px;overflow:hidden}
.livre{position:absolute;left:6px;right:6px;border-radius:8px;background:rgba(163,230,53,.85);
color:#1b0f2e;font-size:11px;font-weight:700;padding:3px 6px;overflow:hidden}
.legenda{color:var(--suave);font-size:13px;margin-top:16px}
footer{padding:0 36px 30px;color:var(--suave);font-size:13px;max-width:1280px;margin:auto}
</style></head><body>
<header><div class="logo">252</div>
<div><h1>Calendários <span>de Grupo</span></h1>
<div class="sub">eventos e disponibilidade compartilhados · 127.0.0.1:2520 · tudo local</div></div>
<nav id="dias" aria-label="Dias da semana"></nav></header>
<main><div class="numeros" id="numeros"></div>
<div class="semana" id="semana"></div>
<p class="legenda" id="legenda"></p></main>
<footer>ARA 252 roda só na sua máquina: agendas não saem daqui e segredos
na entrada são mascarados antes de qualquer exibição.</footer>
<script>
let dados=null, diaAtivo=-1;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const min=h=>{const p=h.split(':');return (+p[0])*60+(+p[1]);};
function desenhar(){
  const ini=min(dados.janela.inicio), fim=min(dados.janela.fim), total=fim-ini;
  const pos=h=>((min(h)-ini)/total*100)+'%';
  const alt=(a,b)=>((min(b)-min(a))/total*100)+'%';
  document.getElementById('semana').innerHTML=dados.ocupados_por_dia.map(d=>{
    const livres=dados.janelas_livres.filter(j=>j.dia===d.dia);
    return '<section class="dia'+(d.dia===diaAtivo?' destacado':'')+'"><h3>'+esc(d.dia_nome)+'</h3><div class="trilha">'+
      d.blocos.map(b=>'<div class="bloco" style="top:'+pos(b.inicio)+';height:'+alt(b.inicio,b.fim)+'">'+b.inicio+'–'+b.fim+'</div>').join('')+
      livres.map(j=>'<div class="livre" style="top:'+pos(j.inicio)+';height:'+alt(j.inicio,j.fim)+'">livre '+j.inicio+'–'+j.fim+'</div>').join('')+
      '</div></section>';
  }).join('');
  document.querySelectorAll('.pilula').forEach((p,i)=>p.classList.toggle('ativa',i===diaAtivo));
}
function trocarDia(i){ diaAtivo=(diaAtivo===i?-1:i); desenhar(); }
fetch('/api/demo').then(r=>r.json()).then(d=>{ dados=d;
  diaAtivo=d.melhor_janela?d.melhor_janela.dia:-1;
  document.getElementById('dias').innerHTML=d.ocupados_por_dia.map(x=>
    '<button class="pilula" onclick="trocarDia('+x.dia+')">'+esc(x.dia_nome.slice(0,3))+'</button>').join('');
  const m=d.melhor_janela;
  document.getElementById('numeros').innerHTML=
    '<div class="num"><b class="lima">'+(m?m.dia_nome.slice(0,3)+' '+m.inicio:'—')+'</b><span>melhor janela comum'+(m?' ('+m.minutos+' min)':'')+'</span></div>'+
    '<div class="num"><b>'+d.indice_agenda+'</b><span>índice de agenda /100</span></div>'+
    '<div class="num"><b>'+d.janelas_livres.length+'</b><span>janelas livres ≥ '+d.duracao_min+' min</span></div>'+
    '<div class="num"><b>'+d.conflitos.length+'</b><span>conflitos nos eventos</span></div>';
  document.getElementById('legenda').textContent=
    d.grupo+' · semana de '+d.semana_inicio+' · roxo = alguém ocupado · lima = todo o grupo livre'+
    (d.conflitos.length?' · conflito: '+d.conflitos.map(c=>c.evento+' × '+c.pessoa).join('; '):'');
  desenhar();
});
</script></body></html>
`;
