(function(){
  var SB='https://hshberyfphbrccrnltyw.supabase.co', KEY='sb_publishable_hgwv56dGj34FneBXpL2P8g_ibJpFj2g', GA4='';
  var H={'apikey':KEY,'Content-Type':'application/json'};
  var rpc=function(fn,body,keep){return fetch(SB+'/rest/v1/rpc/'+fn,{method:'POST',headers:H,body:JSON.stringify(body||{}),keepalive:!!keep})};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var uid=function(){return (crypto.randomUUID&&crypto.randomUUID())||'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,function(){return(Math.random()*16|0).toString(16)})};
  var ls=function(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
  var vis=ls('gotas_vid');if(!vis){vis=uid();ls('gotas_vid',vis)}
  var cl={};var clique=function(k){cl[k]=(cl[k]||0)+1};
  var slug=function(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')};
  var rotaPlano=[['amigo',/amigo/i],['padrinho',/apadrinhar/i],['empresa',/empresa/i]];
  var sgn=document.querySelector('#voluntariado .signup');if(sgn)sgn.remove();
  document.querySelectorAll('#como-ajudar .plan a.go').forEach(function(a){rotaPlano.forEach(function(r){if(r[1].test(a.textContent)&&!(r[0]==='amigo'&&/empresa/i.test(a.textContent)))a.setAttribute('href','#doar-'+r[0])})});

  /* cards de números: estrutura montada já (os efeitos leem os cards ao carregar), valores chegam do sistema */
  var stEl=document.querySelector('#quem-somos .stats'), ST={};
  if(stEl){
    stEl.innerHTML='<div class="stat"><b>30+</b><span>anos de história, desde 1993</span></div>'+
      '<div class="stat" data-k="criancas"><b>130</b><span>crianças de 6 a 14 anos atendidas</span></div>'+
      '<div class="stat" data-k="refeicoes" style="display:none"><b></b><span>refeições servidas</span></div>'+
      '<div class="stat" data-k="oficinas" style="display:none"><b></b><span>oficinas realizadas</span></div>'+
      '<div class="stat wide" data-k="custo"><b>R$ 640</b><span>custo mensal de cada criança</span></div>';
    stEl.querySelectorAll('[data-k]').forEach(function(e){ST[e.dataset.k]=e});
  }
  var MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  var mmmaa=function(s){var p=String(s).split('-');return MES[+p[1]-1]+'/'+p[0].slice(2)};
  var poeStat=function(k,v,txt,quando){var e=ST[k];if(!e)return;e.style.display='';e.querySelector('b').textContent=v;e.querySelector('span').innerHTML=esc(txt)+(quando?'<small>'+esc(quando)+'</small>':'')};
  rpc('gotas_site_numeros').then(function(r){return r.ok?r.json():null}).then(function(n){
    if(!n)return;var q=mmmaa(n.mes),f=function(v){return Math.round(v).toLocaleString('pt-BR')};
    if(n.criancas>0)poeStat('criancas',f(n.criancas),'crianças atendidas',q);
    if(n.refeicoes>0)poeStat('refeicoes',f(n.refeicoes),'refeições servidas',q);
    if(n.oficinas>0)poeStat('oficinas',f(n.oficinas),'oficinas realizadas',q);
  }).catch(function(){});

  /* vagas abertas, direto do sistema */
  var needs=document.querySelector('#voluntariado .needs');
  if(needs){fetch(SB+'/rest/v1/gotas_vagas?select=titulo,descricao,emoji,urgente&aberta=eq.true&order=ordem',{headers:H}).then(function(r){return r.ok?r.json():null}).then(function(v){
    if(!v||!v.length)return;
    needs.innerHTML=v.map(function(x){return '<a class="need reveal in" href="#vaga-'+slug(x.titulo)+'" style="text-decoration:none;color:inherit;cursor:pointer"><span class="em">'+esc(x.emoji||'🤝')+'</span><div><b>'+esc(x.titulo)+'</b><span>'+esc(x.descricao)+'</span><span class="urg'+(x.urgente?'':' ok')+'">'+(x.urgente?'Urgente':'Aberta')+'</span> <span class="urg" style="background:#e6f6f7;color:#17605e">Quero ajudar →</span></div></a>'}).join('')+'<a class="need reveal in" href="#vaga-outra" style="text-decoration:none;color:inherit;cursor:pointer;border-style:dashed"><span class="em">🤝</span><div><b>Não achei a minha área</b><span>Conte o que você sabe fazer e a equipe encontra um lugar para você.</span><span class="urg" style="background:#e6f6f7;color:#17605e">Quero ajudar →</span></div></a>';
    var nota=needs.nextElementSibling;if(nota&&/exemplo/i.test(nota.textContent))nota.remove();
    var ar=document.getElementById('area');if(ar&&!document.querySelector('#tabs button[data-t="d"].on'))ar.innerHTML=v.map(function(x){return '<option>'+esc(x.titulo)+'</option>'}).join('')+'<option>Outra</option>';
    window.__gotasVagas=v;
    var fv=document.querySelector('[data-tr="vagas"]'),nv=v.map(function(x){return x.titulo.replace(/[!.]+$/,'')});if(fv)fv.textContent=nv.length>1?nv.slice(0,-1).join(', ')+' e '+nv[nv.length-1]:nv[0];
  }).catch(function(){})}

  var CUSTO=640, KIDS=null;
  // transparência: números aprovados e publicados pela equipe no app (sem depender de ids no HTML)
  rpc('gotas_site_transparencia').then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||!d.custo_crianca_mes)return;
    var brl=function(v){return 'R$ '+Math.round(v).toLocaleString('pt-BR')};
    var cor={alimentacao:'var(--green)',educacao:'var(--aqua)',estrutura:'var(--orange)',psicologico:'var(--pink)',gestao:'var(--sky)',outros:'#9aa0b4'};
    var nome={alimentacao:'Alimentação',educacao:'Equipe, educadores e oficinas',estrutura:'Estrutura e manutenção da casa',psicologico:'Acompanhamento psicológico e floral',gestao:'Gestão, contabilidade e bancos',outros:'Outros'};
    var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),t,nodes=[];while((t=w.nextNode()))if(/R\$ (538|640)\b/.test(t.nodeValue))nodes.push(t);
    nodes.forEach(function(n){n.nodeValue=n.nodeValue.replace(/R\$ (538|640)\b/g,brl(d.custo_crianca_mes))});
    CUSTO=d.custo_crianca_mes;poeStat('custo',brl(d.custo_crianca_mes),'custo mensal de cada criança','média até '+mmmaa(d.periodo_fim));
    var b=document.querySelector('.bars');
    if(b&&d.classes&&d.classes.length){b.innerHTML=d.classes.filter(function(c){return nome[c.classe]&&c.pct>0}).map(function(c){
      return '<div class="bar"><label><span>'+nome[c.classe]+'</span><span>'+brl(c.por_crianca_mes)+'</span></label><div><span style="width:'+c.pct+'%;background:'+cor[c.classe]+'"></span></div></div>'}).join('')}
    var mes=function(s){var p=String(s).split('-');return ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][+p[1]-1]+'/'+p[0]};
    document.querySelectorAll('.note').forEach(function(n){
      var x=n.textContent.trim();
      if(x.indexOf('Divisão ilustrativa')===0||x.indexOf('Média mensal de')===0)n.textContent='Média mensal de '+mes(d.periodo_ini)+' a '+mes(d.periodo_fim)+', com '+d.criancas+' crianças atendidas, a partir das contas pagas no Conta Azul.';
        if(n.parentNode.hasAttribute('data-ind'))return;
      var v=null;
      if(x==='refeições no mês'&&d.refeicoes_mes)v=Math.round(d.refeicoes_mes).toLocaleString('pt-BR');
      if(x==='presença média'&&d.presenca_media!=null)v=d.presenca_media+'%';
      if(x==='horas de oficina'){n.textContent='oficinas no mês';if(d.oficinas_mes)v=d.oficinas_mes}
      if(v!=null&&n.previousElementSibling)n.previousElementSibling.textContent=v;
    });
    /* página nova: indicadores do mês quando existirem; senão, os totais publicados. FAQ com os mesmos números */
    var mil=function(v){return Math.round(v/1000).toLocaleString('pt-BR')+' mil'},tot=function(k){var c=(d.classes||[]).filter(function(x){return x.classe===k})[0];return c&&c.total},
      per=mes(d.periodo_ini).split('/')[0]+' a '+mes(d.periodo_fim),ind=function(k,v,t){var e=document.querySelector('[data-ind="'+k+'"]');if(e&&v){e.querySelector('b').textContent=v;e.querySelector('.note').textContent=t}};
    if(d.refeicoes_mes)ind('refeicoes',Math.round(d.refeicoes_mes).toLocaleString('pt-BR'),'refeições no mês');else if(tot('alimentacao'))ind('refeicoes',mil(tot('alimentacao')),'reais em alimentação, '+per);
    if(d.presenca_media!=null)ind('presenca',d.presenca_media+'%','presença média');else ind('presenca',d.criancas,'crianças atendidas');
    if(d.oficinas_mes)ind('oficinas',d.oficinas_mes,'oficinas no mês');else if(tot('educacao'))ind('oficinas',mil(tot('educacao')),'reais em equipe e oficinas, '+per);
    var LG=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],pl=function(s){var p=String(s).split('-');return [LG[+p[1]-1],p[0]]},pi=pl(d.periodo_ini),pf=pl(d.periodo_fim);
    var tr={criancas:d.criancas,periodo:pi[0]+(pi[1]!==pf[1]?' de '+pi[1]:'')+' a '+pf[0]+' de '+pf[1]};(d.classes||[]).forEach(function(c){tr[c.classe]=brl(c.por_crianca_mes)});
    document.querySelectorAll('[data-tr]').forEach(function(e){if(tr[e.dataset.tr])e.textContent=tr[e.dataset.tr]});
  }).catch(function(){});

  /* crianças esperando padrinho (só 1º nome, idade e interesses) */
  var form=document.querySelector('#voluntariado form'), plans=document.querySelector('#como-ajudar .plans'), escolhida=null;
  if(plans){var box=document.createElement('div');box.className='apad';box.id='apadrinhe';
    box.innerHTML='<h3>Crianças esperando um <b>padrinho</b></h3><p class="sub">Para proteger as crianças, mostramos só o primeiro nome, a idade e o que elas gostam. Fotos chegam pelo relatório semanal, com autorização da família.</p><div class="kids"></div>';
    plans.parentNode.insertBefore(box,plans.nextSibling);

    rpc('gotas_site_apadrinhar').then(function(r){return r.ok?r.json():[]}).then(function(k){
      KIDS=k||[];if(!k||!k.length){box.remove();return}
      box.querySelector('.kids').innerHTML=k.slice(0,12).map(function(c){return '<div class="kid"><span class="ag">'+esc(c.idade)+' anos</span><span class="nm">'+esc(c.primeiro_nome)+'</span><p>'+esc(c.interesses||'')+'</p><span class="pd">'+(c.padrinhos?c.padrinhos+' padrinho'+(c.padrinhos>1?'s':'')+' até agora':'Ainda sem padrinho')+'</span><button type="button" data-r="'+esc(c.ref)+'" data-n="'+esc(c.primeiro_nome)+'" data-i="'+esc(c.idade)+'">Quero apadrinhar</button></div>'}).join('');
      box.querySelectorAll('.kid button').forEach(function(b){b.onclick=function(){clique('apadrinhar');DO.kid=b.dataset.r;location.hash='doar-padrinho'}});
    }).catch(function(){KIDS=[];box.remove()});
  }
  function marca(){if(!form)return;var e=form.querySelector('.escolha');if(!e)return;
    if(escolhida){e.style.display='block';e.innerHTML='Você escolheu apadrinhar <b>'+esc(escolhida.nome)+'</b>, '+esc(escolhida.idade)+' anos.<a>trocar</a>';e.querySelector('a').onclick=function(){escolhida=null;marca();document.getElementById('apadrinhe').scrollIntoView({behavior:'smooth'})};
      var ar=document.getElementById('area');if(ar)ar.selectedIndex=0}
    else e.style.display='none'}

  /* telas de doação: #doar-amigo, #doar-padrinho, #doar-empresa */
  var DO={kid:null}, gd=document.getElementById('gdoar'), gi=gd.querySelector('.in');
  var brl0=function(v){return 'R$ '+Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2})};
  var dias=function(v){var d=Math.max(1,Math.round(v/(CUSTO/22)));return d>=22?'cuida de '+(Math.round(v/CUSTO*10)/10).toString().replace('.',',')+' criança'+(v/CUSTO>=1.5?'s':'')+' por um mês inteiro':'≈ '+d+' dia'+(d>1?'s':'')+' de cuidado completo de uma criança: refeições, oficinas e acompanhamento'};
  var CORES=['#1f8f8c','#f39a2b','#656fef','#f78da7','#3fbf7f','#6ccbd3'];
  var TIT={amigo:['💧','#e6f6f7','Seja <b>Amigo do Gotas</b>','Sua doação mantém as oficinas, a alimentação e a estrutura da casa. Você recebe um relatório mensal de impacto e o recibo para a sua declaração.'],
    padrinho:['🌼','#ffeed8','Apadrinhe uma <b>criança</b>','Escolha quem você vai acompanhar. Toda semana chega um relatório com fotos, atividades e o que ela comeu, com autorização da família.'],
    empresa:['🏢','#e8eaff','Sua empresa como <b>Empresa Amiga</b>','Programa Gotas de Sustentabilidade: patrocine uma atividade ou sala e receba o relatório do que ela fez acontecer.']};
  function abre(pl){
    var t=TIT[pl];if(!t)return;DO.pl=pl;DO.rec='mensal';DO.val=pl==='amigo'?(DO.amigo||100):pl==='padrinho'?100:1000;if(pl!=='padrinho')DO.kid=null;
    gi.innerHTML='<div class="hd"><span class="ic" style="background:'+t[1]+'">'+t[0]+'</span><h2>'+t[2]+'</h2><p>'+t[3]+'</p></div>'+
      (pl==='padrinho'?'<div class="card"><h4 aria-level="3">1. Escolha a criança</h4><div class="kidsf"><button class="on" data-f="0">Todas</button><button data-f="6-8">6 a 8 anos</button><button data-f="9-11">9 a 11 anos</button><button data-f="12-99">12 anos ou mais</button></div><div class="kg"></div></div>':'')+
      '<div class="card"><h4 aria-level="3">'+(pl==='padrinho'?'2. ':'1. ')+'Quanto você quer doar</h4>'+(pl==='amigo'?'<div class="seg"><button class="on" data-r="mensal">Todo mês</button><button data-r="unica">Uma vez</button></div>':'')+'<div class="vals"></div><div class="imp"></div></div>'+
      '<div class="card"><h4 aria-level="3">'+(pl==='padrinho'?'3. ':'2. ')+'Seus dados</h4><form novalidate>'+
      (pl==='empresa'?'<label class="f full">Empresa (razão social)<input name="empresa" required maxlength="160"></label><label class="f">CNPJ<input name="documento" inputmode="numeric" required maxlength="18" placeholder="00.000.000/0000-00"></label><label class="f">Seu nome<input name="nome" required maxlength="120" autocomplete="name"></label>':'<label class="f">Nome completo<input name="nome" required maxlength="120" autocomplete="name"></label><label class="f">CPF <span style="font-weight:400">(para o recibo)</span><input name="documento" inputmode="numeric" maxlength="14" placeholder="000.000.000-00"></label>')+
      '<label class="f">E-mail<input name="email" type="email" required maxlength="160" autocomplete="email"></label><label class="f">WhatsApp<input name="telefone" type="tel" maxlength="20" autocomplete="tel" placeholder="(11) 90000-0000"></label>'+
      (pl==='empresa'?'<label class="f full">Onde a doação será aplicada<select name="onde"><option>Onde for mais necessário</option><option>Patrocinar uma atividade (ex.: capoeira, música, informática)</option><option>Patrocinar uma sala (ex.: sala de informática)</option><option>Doação dedutível do IR (lucro real, até 2% do lucro operacional)</option></select></label>':'')+
      '<div class="full"><div class="formas"><label><input type="radio" name="forma" value="boleto" checked><b>Boleto</b><span class="fb">Enviado pelo nosso sistema financeiro para o seu e-mail.</span></label><label><input type="radio" name="forma" value="pix"><b>PIX</b>QR code na hora e todo mês no seu e-mail.</label></div></div>'+
      '<textarea name="mensagem" class="full" rows="2" maxlength="1000" aria-label="Quer deixar um recado? (opcional)" placeholder="Quer deixar um recado? (opcional)"></textarea>'+
      '<label class="ok2 full"><input type="checkbox" required> <span>Autorizo o Gotas de Flor com Amor a usar estes dados para processar a doação e me enviar recibos e relatórios, conforme a <a href="/privacidade/" target="_blank">Política de privacidade</a>. Posso pedir a exclusão a qualquer momento.</span></label>'+
      '<div class="resumo"></div><div class="er"></div><button class="enviar">Confirmar</button></form><p class="seg2">🔒 Você paga pelo app do seu banco (PIX) ou pelo boleto enviado por e-mail. Nenhum dado de cartão ou conta passa por esta página.</p></div>';
    gi.querySelectorAll('.seg button').forEach(function(b){b.onclick=function(){gi.querySelectorAll('.seg button').forEach(function(x){x.classList.toggle('on',x===b)});DO.rec=b.dataset.r;valores()}});
    if(pl==='padrinho')kids('0');
    valores();
    var f=gi.querySelector('form');f.onsubmit=function(e){e.preventDefault();enviaDoacao(f)};
    f.querySelectorAll('input[name=forma]').forEach(function(r){r.onchange=resumo});
    gd.classList.add('on');gd.scrollTop=0;document.documentElement.style.overflow='hidden';clique('doar_'+pl);
  }
  function valores(){
    var op=DO.pl==='amigo'?[30,50,100,200,500]:DO.pl==='padrinho'?[60,100,200,Math.round(CUSTO)]:[500,1000,2500,5000];
    var v=gi.querySelector('.vals');
    v.innerHTML=op.map(function(x){return '<button type="button" class="val'+(x==DO.val?' on':'')+'" data-v="'+x+'"><b>'+brl0(x)+'</b><span>'+(DO.pl==='padrinho'&&x===Math.round(CUSTO)?'custo integral de uma criança':DO.pl==='amigo'||DO.pl==='padrinho'?(DO.rec==='mensal'?'por mês':'uma vez'):'por mês')+'</span></button>'}).join('')+
      '<div class="val'+(op.indexOf(DO.val)<0?' on':'')+'" data-o><span>Outro valor</span><input inputmode="decimal" aria-label="Outro valor, em reais" placeholder="R$" value="'+(op.indexOf(DO.val)<0?DO.val:'')+'"></div>';
    v.querySelectorAll('button.val').forEach(function(b){b.onclick=function(){DO.val=+b.dataset.v;valores()}});
    var o=v.querySelector('[data-o]'),oi=o.querySelector('input');
    o.onclick=function(){oi.focus()};
    oi.oninput=function(){DO.val=Number(oi.value.replace(/\./g,'').replace(',','.'))||0;v.querySelectorAll('.val').forEach(function(x){x.classList.toggle('on',x===o)});imp()};
    imp();
  }
  function imp(){var e=gi.querySelector('.imp');
    e.innerHTML=DO.val>=10?(DO.pl==='empresa'?'🏢 '+brl0(DO.val)+' por mês '+dias(DO.val)+'. Sua empresa recebe o relatório da atividade e o logo entra no quadro de apoiadores.':'🌱 '+brl0(DO.val)+(DO.rec==='mensal'?' por mês ':' ')+dias(DO.val)+'.'):'Escolha um valor a partir de R$ 10.';resumo()}
  function resumo(){var r=gi.querySelector('.resumo');if(!r)return;var k=DO.kid&&(KIDS||[]).filter(function(x){return x.ref===DO.kid})[0];
    var fp=gi.querySelector('input[name=forma]:checked');
    r.innerHTML='<b>Resumo:</b> '+(DO.pl==='padrinho'?'apadrinhar '+(k?'<b>'+esc(k.primeiro_nome)+'</b>, '+esc(k.idade)+' anos':'uma criança escolhida pelo Gotas'):DO.pl==='empresa'?'Empresa Amiga':'Amigo do Gotas')+' · <b>'+(DO.val>=10?brl0(DO.val):'—')+(DO.rec==='mensal'?' por mês':' (uma vez)')+'</b> · '+(fp&&fp.value==='pix'?'PIX':'boleto');
    var b=gi.querySelector('.enviar');if(b)b.textContent='Confirmar doação'+(DO.val>=10?' de '+brl0(DO.val)+(DO.rec==='mensal'?'/mês':''):'')}
  function kids(fx){
    var g=gi.querySelector('.kg'),lst=(KIDS||[]).filter(function(c){if(fx==='0')return true;var a=fx.split('-');return c.idade>=+a[0]&&c.idade<=+a[1]});
    g.innerHTML=lst.map(function(c,i){return '<button type="button" class="kc'+(DO.kid===c.ref?' on':'')+'" data-r="'+esc(c.ref)+'"><span class="av" style="background:'+CORES[(c.primeiro_nome||'?').charCodeAt(0)%CORES.length]+'">'+esc((c.primeiro_nome||'?')[0])+'</span><span class="ag">'+esc(c.idade)+' anos</span><b>'+esc(c.primeiro_nome)+'</b><p>'+esc(c.interesses||'')+'</p><span class="pd">'+(c.padrinhos?c.padrinhos+' padrinho'+(c.padrinhos>1?'s':'')+' até agora':'Ainda sem padrinho')+'</span></button>'}).join('')+
      '<button type="button" class="kc'+(!DO.kid?' on':'')+'" data-r=""><span class="av" style="background:var(--navy)">🌼</span><span class="ag">quem mais precisa</span><b>Deixe o Gotas escolher</b><p>'+(KIDS&&KIDS.length?'A equipe indica a criança que está há mais tempo esperando um padrinho.':'A lista de crianças está sendo atualizada. A equipe apresenta a criança para você por e-mail.')+'</p></button>';
    g.querySelectorAll('.kc').forEach(function(b){b.onclick=function(){DO.kid=b.dataset.r||null;g.querySelectorAll('.kc').forEach(function(x){x.classList.toggle('on',x===b)});resumo();gi.querySelectorAll('.card')[1].scrollIntoView({behavior:'smooth',block:'start'})}});
    gi.querySelectorAll('.kidsf button').forEach(function(b){b.classList.toggle('on',b.dataset.f===fx);b.onclick=function(){kids(b.dataset.f)}});
    resumo();
  }
  var tlv=function(i,v){return i+('0'+v.length).slice(-2)+v};
  function crc16(t){var c=0xFFFF;for(var i=0;i<t.length;i++){c^=t.charCodeAt(i)<<8;for(var b=0;b<8;b++)c=(c&0x8000)?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return ('000'+c.toString(16).toUpperCase()).slice(-4)}
  function pixPayload(chave,valor){var c=tlv('00','01')+tlv('01','11')+tlv('26',tlv('00','br.gov.bcb.pix')+tlv('01',chave))+tlv('52','0000')+tlv('53','986')+tlv('54',Number(valor).toFixed(2))+tlv('58','BR')+tlv('59','GOTAS DE FLOR COM AMOR')+tlv('60','SAO PAULO')+tlv('62',tlv('05','GOTASSITE'))+'6304';return c+crc16(c)}
  function enviaDoacao(f){
    var er=f.querySelector('.er'),bt=f.querySelector('.enviar'),v=function(n){var x=f.querySelector('[name='+n+']');return x?x.value.trim():''};
    var falta=!v('nome')||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))||!f.querySelector('.ok2 input').checked||(DO.pl==='empresa'&&(!v('empresa')||v('documento').replace(/\D/g,'').length!==14));
    var doc=v('documento').replace(/\D/g,'');
    er.style.display='none';
    if(DO.val<10)return mostraErro(er,'Escolha um valor a partir de R$ 10.');
    if(falta)return mostraErro(er,DO.pl==='empresa'?'Preencha empresa, CNPJ, nome e e-mail, e marque a autorização.':'Preencha nome e e-mail e marque a autorização.');
    if(doc&&doc.length!==11&&doc.length!==14)return mostraErro(er,'Confira o CPF.');
    var k=DO.kid&&(KIDS||[]).filter(function(x){return x.ref===DO.kid})[0], forma=f.querySelector('input[name=forma]:checked').value;
    var p={tipo:'doador',plano:DO.pl,pessoa:DO.pl==='empresa'?'PJ':'PF',nome:v('nome'),email:v('email'),telefone:v('telefone'),documento:doc,empresa:v('empresa'),valor:String(DO.val),recorrencia:DO.rec,forma:forma,crianca_ref:DO.kid||'',
      interesse:(DO.pl==='padrinho'?'Apadrinhar '+(k?k.primeiro_nome+' ('+k.idade+' anos) ref '+k.ref:'(o Gotas escolhe)'):DO.pl==='empresa'?'Empresa Amiga: '+v('onde'):'Amigo do Gotas')+' · R$ '+DO.val+(DO.rec==='mensal'?'/mês':' (única)')+' · '+forma,mensagem:v('mensagem')};
    bt.disabled=true;bt.textContent='Enviando…';
    rpc('gotas_cadastro_site',{p:p}).then(function(r){return r.json()}).then(function(j){
      if(!j||!j.ok){bt.disabled=false;resumo();return mostraErro(er,(j&&j.erro)||'Não deu certo. Tente de novo ou fale pelo WhatsApp.')}
      clique('doacao_'+DO.pl);
      var pn=p.nome.split(' ')[0];
      gi.innerHTML='<div class="fim"><div class="big">🌼</div><h2>Obrigado, <b>'+esc(pn)+'</b>!</h2><p style="color:var(--muted);line-height:1.7;font-size:15px">'+
        (DO.pl==='padrinho'?(k?'Você escolheu apadrinhar <b>'+esc(k.primeiro_nome)+'</b>. ':'')+'Recebemos o seu pedido de apadrinhamento de <b>'+brl0(DO.val)+' por mês</b>.':DO.pl==='empresa'?'Recebemos o interesse da <b>'+esc(p.empresa)+'</b> em ser Empresa Amiga com <b>'+brl0(DO.val)+' por mês</b>. A equipe vai falar com você em até 2 dias úteis.':'Recebemos a sua doação de <b>'+brl0(DO.val)+(DO.rec==='mensal'?' por mês':'')+'</b>.')+'</p>'+
        (forma==='pix'&&j.pix_chave?(function(){var pl=pixPayload(j.pix_chave,DO.val);return '<div class="pix" style="text-align:center"><b>Pague agora com PIX: '+brl0(DO.val)+'</b><br><br><img alt="QR code do PIX" width="220" height="220" style="border-radius:12px;background:#fff" src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data='+encodeURIComponent(pl)+'"><div style="font-size:12px;color:var(--muted);margin:10px 0">Abra o app do seu banco e escolha Pix → Ler QR code</div><button type="button" data-cp="'+esc(pl)+'">Copiar o código Pix (copia e cola)</button><div style="font-size:12px;color:var(--muted);margin-top:12px">Favorecido: '+esc(j.pix_nome||'Gotas de Flor com Amor')+'</div></div><p style="color:var(--muted);font-size:14px;line-height:1.6">Também enviamos este QR code para <b>'+esc(p.email)+'</b>.'+(DO.rec==='mensal'?' <b>Todo mês, no mesmo dia, enviamos um novo QR code</b> com o valor escolhido. Para pausar ou cancelar, é só responder o e-mail.':'')+'</p>'})():
          '<p style="color:var(--muted);line-height:1.7;font-size:15px">'+(forma==='boleto'?'O <b>boleto'+(DO.rec==='mensal'?' mensal':'')+'</b> chega no e-mail <b>'+esc(p.email)+'</b> enviado pelo nosso sistema financeiro'+(DO.rec==='mensal'?', todo mês':'')+'. ':'Em até 2 dias úteis você recebe no e-mail <b>'+esc(p.email)+'</b> os dados para o PIX. ')+(DO.pl==='padrinho'?'Depois do primeiro pagamento começa a chegar o relatório semanal.':'')+'</p>')+
        '<p style="margin-top:26px"><button type="button" class="vt" data-x>Voltar ao site</button></p></div>';
      var cp=gi.querySelector('[data-cp]');if(cp)cp.onclick=function(){var t=cp.getAttribute('data-cp');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){cp.textContent='Código copiado ✓'}).catch(function(){cp.textContent=t})};
      gd.scrollTop=0;
    }).catch(function(){bt.disabled=false;resumo();mostraErro(er,'Sem conexão. Tente de novo ou fale pelo WhatsApp.')});
  }
  function mostraErro(er,t){er.textContent=t;er.style.display='block';er.scrollIntoView({behavior:'smooth',block:'center'})}
  function fecha(){gd.classList.remove('on');document.documentElement.style.overflow='';var vg=/^#vaga-/.test(location.hash),c=document.getElementById(vg?'voluntariado':'como-ajudar');if(/^#(doar|vaga)-/.test(location.hash)){history.replaceState(null,'',location.pathname+location.search+(vg?'#voluntariado':'#como-ajudar'))}if(c)c.scrollIntoView()}
  gd.addEventListener('click',function(e){if(e.target.closest('[data-x]'))fecha()});
  addEventListener('keydown',function(e){if(e.key==='Escape'&&gd.classList.contains('on'))fecha()});
  function rota(){var mv=location.hash.match(/^#vaga-([a-z0-9-]+)$/);if(mv){abreVaga(mv[1]);return}var m=location.hash.match(/^#doar-(amigo|padrinho|empresa)$/);if(!m){if(gd.classList.contains('on'))fecha();return}
    if(m[1]==='amigo'){var on=document.querySelector('#amigo button.on');if(on)DO.amigo=+on.textContent.replace(/\D/g,'')||100}
    if(m[1]==='padrinho'&&KIDS===null){var t=setInterval(function(){if(KIDS!==null){clearInterval(t);abre('padrinho')}},150);setTimeout(function(){clearInterval(t);if(KIDS===null){KIDS=[];abre('padrinho')}},4000);return}
    abre(m[1])}
  addEventListener('hashchange',rota);
  document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#doar-"],a[href^="#vaga-"]');if(a&&a.getAttribute('href')===location.hash){e.preventDefault();rota()}});
  if(/^#(doar|vaga)-/.test(location.hash))setTimeout(rota,300);
  if(!plans)KIDS=[];

  /* candidatura a uma vaga: #vaga-<nome> */
  (function(){var st=document.createElement('style');st.textContent=
    '#gdoar .vg{display:flex;gap:16px;align-items:center}#gdoar .vg .em{font-size:38px}#gdoar .vg b{font-size:20px;color:var(--navy)}#gdoar .vg p{margin:4px 0 0;color:var(--muted);font-size:14px;line-height:1.5}'+
    '#gdoar .chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}#gdoar .chips button{border:2px solid #e3e6f1;background:#fff;border-radius:99px;padding:10px 16px;font:600 13px Montserrat,Arial,sans-serif;color:var(--navy);cursor:pointer;transition:.15s}#gdoar .chips button.on{border-color:var(--teal);background:#eef9f8;color:#17605e}'+
    '#gdoar .sub{font-size:12px;font-weight:700;color:var(--muted);margin:18px 0 8px;letter-spacing:.04em}'+
    '#gdoar .gr{display:grid;grid-template-columns:78px repeat(7,1fr);gap:6px;user-select:none;touch-action:manipulation}#gdoar .gr .h{font-size:12px;font-weight:800;color:var(--navy);text-align:center;padding:4px 0}#gdoar .gr .r{font-size:12px;font-weight:700;color:var(--muted);display:flex;align-items:center}'+
    '#gdoar .gr .c{height:44px;border-radius:12px;border:2px solid #e3e6f1;background:#fff;cursor:pointer;transition:.12s;padding:0}#gdoar .gr .c:hover{border-color:var(--aqua)}#gdoar .gr .c.on{background:var(--teal);border-color:var(--teal);box-shadow:0 4px 12px rgba(31,143,140,.3)}'+
    '#gdoar .dica{font-size:12.5px;color:var(--muted);margin:12px 0 0;line-height:1.5}#gdoar .qk{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#gdoar .qk button{border:0;background:#eef0f7;border-radius:99px;padding:7px 13px;font:600 12px Montserrat,Arial,sans-serif;color:var(--navy);cursor:pointer}'+
    '#gdoar .step{display:inline-flex;align-items:center;gap:14px;background:#f2f4fa;border-radius:99px;padding:6px}#gdoar .step button{width:40px;height:40px;border-radius:50%;border:0;background:#fff;font:700 20px Montserrat,Arial,sans-serif;color:var(--navy);cursor:pointer}#gdoar .step b{min-width:90px;text-align:center;color:var(--navy);font-size:15px}'+
    '@media(max-width:600px){#gdoar .gr{grid-template-columns:54px repeat(7,1fr);gap:4px}#gdoar .gr .c{height:40px;border-radius:9px}}';
    document.head.appendChild(st)})();
  var DIAS=[['seg','Seg'],['ter','Ter'],['qua','Qua'],['qui','Qui'],['sex','Sex'],['sab','Sáb'],['dom','Dom']], PER=[['m','Manhã'],['t','Tarde'],['n','Noite']];
  var DIAN={seg:'seg',ter:'ter',qua:'qua',qui:'qui',sex:'sex',sab:'sáb',dom:'dom'}, PERN={m:'manhã',t:'tarde',n:'noite'};
  var FREQ=[['semana','Toda semana'],['quinzena','A cada 15 dias'],['mes','Uma vez por mês'],['pontual','Só em eventos e mutirões']];
  function abreVaga(sl){
    var lista=window.__gotasVagas||[], v=lista.filter(function(x){return slug(x.titulo)===sl})[0];
    if(!v&&sl!=='outra'&&!window.__gotasVagas){var t0=window.__vt=(window.__vt||0)+1;if(t0<30){setTimeout(function(){if(/^#vaga-/.test(location.hash))abreVaga(sl)},150);return}}
    if(!v)v={titulo:'Quero ajudar onde for preciso',descricao:'Conte o que você sabe fazer e a equipe encontra o melhor lugar para você.',emoji:'🤝'};
    var S={freq:'semana',g:{},sem:[],tempo:'2 horas',mod:'presencial',vem:0};
    gi.innerHTML='<div class="hd"><span class="ic" style="background:#e6f6f7">'+esc(v.emoji||'🤝')+'</span><h2>Seja <b>voluntário(a)</b></h2><p>Falta pouco! Diga quando você pode e deixe seus dados. A equipe do Gotas entra em contato para combinar o primeiro dia.</p></div>'+
    '<div class="card"><h4 aria-level="3">Sua vaga</h4><div class="vg"><span class="em">'+esc(v.emoji||'🤝')+'</span><div><b>'+esc(v.titulo)+'</b><p>'+esc(v.descricao)+'</p></div></div></div>'+
    '<div class="card"><h4 aria-level="3">1. Quando você pode ajudar</h4><div class="sub" style="margin-top:0">Com que frequência?</div><div class="chips" data-k="freq">'+FREQ.map(function(f,i){return '<button type="button" data-v="'+f[0]+'"'+(i?'':' class="on"')+'>'+f[1]+'</button>'}).join('')+'</div>'+
    '<div class="sub" data-t="gr">Toque nos dias e períodos em que você costuma poder <span class="dsm">(toda semana)</span></div><div class="gr" data-t="gr"><span></span>'+DIAS.map(function(d){return '<span class="h">'+d[1]+'</span>'}).join('')+
      PER.map(function(p){return '<span class="r">'+p[1]+'</span>'+DIAS.map(function(d){return '<button type="button" class="c" data-d="'+d[0]+'" data-p="'+p[0]+'" aria-label="'+d[1]+' '+p[1]+'"></button>'}).join('')}).join('')+'</div>'+
    '<div class="qk" data-t="gr"><button type="button" data-q="util">Dias úteis</button><button type="button" data-q="fim">Fins de semana</button><button type="button" data-q="tudo">Qualquer horário</button><button type="button" data-q="limpa">Limpar</button></div>'+
    '<div data-t="sem" style="display:none"><div class="sub">Em quais semanas do mês?</div><div class="chips" data-k="sem"><button type="button" data-v="1">1ª semana</button><button type="button" data-v="2">2ª semana</button><button type="button" data-v="3">3ª semana</button><button type="button" data-v="4">4ª semana</button></div></div>'+
    '<div class="sub">Quanto tempo por vez?</div><div class="chips" data-k="tempo">'+['1 hora','2 horas','3 horas','Meio período','O dia todo'].map(function(t){return '<button type="button" data-v="'+t+'"'+(t==='2 horas'?' class="on"':'')+'>'+t+'</button>'}).join('')+'</div>'+
    '<p class="dica">Sem pressa e sem compromisso fixo: a equipe confirma o melhor horário com você.</p></div>'+
    '<div class="card"><h4 aria-level="3">2. Como você prefere ajudar</h4><div class="chips" data-k="mod"><button type="button" data-v="presencial" class="on">🏠 Presencial</button><button type="button" data-v="online">💻 Online</button><button type="button" data-v="ambos">Tanto faz</button></div>'+
    '<div class="sub">Você vem…</div><div class="chips" data-k="vem0"><button type="button" data-v="0" class="on">Sozinho(a)</button><button type="button" data-v="1">Com mais gente</button></div>'+
    '<div data-t="vem" style="display:none"><div class="sub">Quantas pessoas vêm com você?</div><div class="step"><button type="button" data-s="-1" aria-label="Menos">−</button><b></b><button type="button" data-s="1" aria-label="Mais">+</button></div></div></div>'+
    '<div class="card"><h4 aria-level="3">3. Seus dados</h4><form novalidate><label class="f full">Nome completo<input name="nome" required maxlength="120" autocomplete="name"></label>'+
    '<label class="f">E-mail<input name="email" type="email" required maxlength="160" autocomplete="email"></label><label class="f">WhatsApp<input name="telefone" type="tel" maxlength="20" autocomplete="tel" placeholder="(11) 90000-0000"></label>'+
    '<label class="f full">Empresa ou grupo <span style="font-weight:500">(opcional)</span><input name="empresa" maxlength="160"></label>'+
    '<textarea name="mensagem" class="full" rows="2" maxlength="600" aria-label="Quer contar algo sobre você ou sua experiência? (opcional)" placeholder="Quer contar algo sobre você ou sua experiência? (opcional)"></textarea>'+
    '<label class="ok2 full"><input type="checkbox" required> <span>Autorizo o Gotas de Flor com Amor a usar estes dados para entrar em contato sobre voluntariado, conforme a <a href="/privacidade/" target="_blank">Política de privacidade</a>. Posso pedir a exclusão a qualquer momento.</span></label>'+
    '<div class="resumo"></div><div class="er"></div><button class="enviar">Quero ser voluntário(a)</button></form></div>';
    var sub=function(sel){return gi.querySelectorAll(sel)};
    var resumoTxt=function(){
      var fr=FREQ.filter(function(f){return f[0]===S.freq})[0][1], partes=[fr];
      if(S.freq!=='pontual'){
        var dd=DIAS.map(function(d){var ps=PER.filter(function(p){return S.g[d[0]+p[0]]}).map(function(p){return PERN[p[0]]});return ps.length?DIAN[d[0]]+' ('+ps.join(', ')+')':''}).filter(Boolean);
        if(dd.length)partes.push(dd.join(', '));
        if(S.freq==='mes'&&S.sem.length)partes.push('semanas '+S.sem.join('ª, ')+'ª');
        partes.push(S.tempo.toLowerCase()+' por vez');
      }
      partes.push({presencial:'presencial',online:'online',ambos:'presencial ou online'}[S.mod]);
      partes.push(S.vem>0?'vem com mais '+S.vem+(S.vem>1?' pessoas':' pessoa'):'vem sozinho(a)');
      return partes.join(' · ');
    };
    function refresca(){
      var pont=S.freq==='pontual';
      sub('[data-t="gr"]').forEach(function(e){e.style.display=pont?'none':(e.classList.contains('gr')?'grid':e.classList.contains('qk')?'flex':'block')});
      sub('[data-t="sem"]')[0].style.display=S.freq==='mes'?'block':'none';
      sub('.dsm')[0].textContent={semana:'(toda semana)',quinzena:'(a cada 15 dias)',mes:'(uma vez por mês)'}[S.freq]||'';
      sub('[data-d]').forEach(function(c){c.classList.toggle('on',!!S.g[c.dataset.d+c.dataset.p])});
      sub('[data-t="vem"]')[0].style.display=S.vem>0?'block':'none';
      sub('[data-t="vem"] b')[0].textContent=S.vem+(S.vem===1?' pessoa':' pessoas');
      sub('.resumo')[0].innerHTML='<b>Sua disponibilidade:</b> '+esc(resumoTxt());
    }
    function chips(k,fn){sub('.chips[data-k="'+k+'"] button').forEach(function(b){b.onclick=function(){fn(b.dataset.v,b);if(k!=='sem')sub('.chips[data-k="'+k+'"] button').forEach(function(x){x.classList.toggle('on',x===b)});refresca()}})}
    chips('freq',function(x){S.freq=x});chips('tempo',function(x){S.tempo=x});chips('mod',function(x){S.mod=x});
    chips('vem0',function(x){S.vem=+x?Math.max(S.vem,1):0});
    chips('sem',function(x,b){var n=+x,i=S.sem.indexOf(n);if(i<0)S.sem.push(n);else S.sem.splice(i,1);S.sem.sort();b.classList.toggle('on',i<0)});
    sub('[data-s]').forEach(function(b){b.onclick=function(){S.vem=Math.max(1,Math.min(50,S.vem+(+b.dataset.s)));refresca()}});
    var down=null;
    sub('[data-d]').forEach(function(c){
      var k=c.dataset.d+c.dataset.p;
      c.onpointerdown=function(e){e.preventDefault();down=!S.g[k];S.g[k]=down;refresca();try{c.releasePointerCapture(e.pointerId)}catch(_){}};
      c.onpointerenter=function(){if(down===null)return;S.g[k]=down;refresca()};
    });
    addEventListener('pointerup',function(){down=null});
    sub('[data-q]').forEach(function(b){b.onclick=function(){
      var q=b.dataset.q;S.g={};
      DIAS.forEach(function(d,i){PER.forEach(function(p){if(q==='tudo'||(q==='util'&&i<5)||(q==='fim'&&i>=5))S.g[d[0]+p[0]]=true})});refresca()}});
    var f=sub('form')[0],bt=f.querySelector('.enviar'),er=f.querySelector('.er');
    f.onsubmit=function(e){e.preventDefault();er.style.display='none';
      var val=function(n){return(f.elements[n].value||'').trim()};
      if(val('nome').length<3||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val('email')))return mostraErro(er,'Preencha o nome e um e-mail válido.');
      if(!f.querySelector('input[type=checkbox]').checked)return mostraErro(er,'Marque a autorização para continuarmos.');
      var grade={};DIAS.forEach(function(d){var ps=PER.filter(function(p){return S.g[d[0]+p[0]]}).map(function(p){return p[0]}).join('');if(ps)grade[d[0]]=ps});
      if(S.freq==='pontual')grade={};if(S.freq==='mes'&&S.sem.length)grade.semanas=S.sem.join('');
      var p={tipo:'voluntario',pessoa:'PF',nome:val('nome'),email:val('email'),telefone:val('telefone'),empresa:val('empresa'),vaga:v.titulo,interesse:v.titulo,
        mensagem:val('mensagem'),disponibilidade:resumoTxt(),modalidade:S.mod,frequencia:S.freq,acompanhantes:String(S.vem),tempo:S.freq==='pontual'?'':S.tempo,grade:grade};
      bt.disabled=true;bt.textContent='Enviando…';
      rpc('gotas_cadastro_site',{p:p}).then(function(r){return r.json()}).then(function(j){
        if(!j||!j.ok){bt.disabled=false;bt.textContent='Quero ser voluntário(a)';return mostraErro(er,(j&&j.erro)||'Não deu certo. Tente de novo ou fale pelo WhatsApp.')}
        clique('cadastro');clique('voluntario_'+slug(v.titulo));
        gi.innerHTML='<div class="fim"><div class="big">🌼</div><h2>Obrigado, <b>'+esc(p.nome.split(' ')[0])+'</b>!</h2><p style="color:var(--muted);line-height:1.7;font-size:15px">Recebemos a sua candidatura para <b>'+esc(v.titulo)+'</b>. A equipe do Gotas vai falar com você em breve, pelo WhatsApp ou e-mail, para combinar o primeiro dia.</p><p style="margin-top:26px"><button type="button" class="vt" data-x>Voltar ao site</button></p></div>';gd.scrollTop=0;
      }).catch(function(){bt.disabled=false;bt.textContent='Quero ser voluntário(a)';mostraErro(er,'Sem conexão. Tente de novo ou fale pelo WhatsApp.')});
    };
    refresca();gd.classList.add('on');gd.scrollTop=0;document.documentElement.style.overflow='hidden';clique('vaga_'+slug(v.titulo));
  }

  /* cadastro do site -> sistema */
  if(form){
    form.removeAttribute('onsubmit');form.onsubmit=null;
    var ins=form.querySelectorAll('input');if(ins[0])ins[0].name='nome';if(ins[1])ins[1].name='email';if(ins[2])ins[2].name='telefone';
    ins.forEach(function(i){if(i.name!=='telefone')i.required=true});
    var bt=form.querySelector('button:last-of-type');
    var esc1=document.createElement('div');esc1.className='escolha';form.insertBefore(esc1,form.firstChild);
    var msg=document.createElement('textarea');msg.name='mensagem';msg.className='full';msg.rows=2;msg.maxLength=1000;msg.placeholder='Quer contar algo? (opcional)';msg.style.cssText='resize:vertical';form.insertBefore(msg,bt);
    var lg=document.createElement('label');lg.className='lgpd';lg.innerHTML='<input type="checkbox" required> <span>Autorizo o Gotas de Flor com Amor a usar estes dados para entrar em contato sobre voluntariado e doações, conforme a <a href="/privacidade/" target="_blank">Política de privacidade</a>. Posso pedir a exclusão a qualquer momento.</span>';form.insertBefore(lg,bt);
    var out=document.createElement('div');out.className='fmsg';form.appendChild(out);
    document.querySelectorAll('#tabs button').forEach(function(b){b.addEventListener('click',function(){setTimeout(function(){if(b.dataset.t!=='d'){escolhida=null;if(window.__gotasVagas){document.getElementById('area').innerHTML=window.__gotasVagas.map(function(x){return '<option>'+esc(x.titulo)+'</option>'}).join('')+'<option>Outra</option>'}}marca()},0)})});
    form.addEventListener('submit',function(ev){ev.preventDefault();
      var doar=!!document.querySelector('#tabs button[data-t="d"].on'), pj=/PJ|Empresa/.test(document.getElementById('sel').value);
      var p={tipo:doar?'doador':'voluntario',pessoa:pj?'PJ':'PF',nome:ins[0].value,email:ins[1].value,telefone:ins[2]?ins[2].value:'',
        interesse:(escolhida?'Apadrinhar '+escolhida.nome+' ('+escolhida.idade+' anos) ref '+escolhida.ref:document.getElementById('area').value),mensagem:msg.value};
      bt.disabled=true;bt.textContent='Enviando…';out.className='fmsg';
      rpc('gotas_cadastro_site',{p:p}).then(function(r){return r.json()}).then(function(j){
        if(j&&j.ok){out.className='fmsg ok';out.textContent='Obrigado, '+p.nome.split(' ')[0]+'! Recebemos seu cadastro e a equipe do Gotas vai falar com você em breve. 🌼';form.reset();escolhida=null;marca();clique('cadastro')}
        else{out.className='fmsg er';out.textContent=(j&&j.erro)||'Não deu certo. Tente de novo ou fale pelo WhatsApp.'}
      }).catch(function(){out.className='fmsg er';out.textContent='Sem conexão. Tente de novo ou fale pelo WhatsApp.'}).then(function(){bt.disabled=false;bt.textContent='Enviar cadastro'});
    });
  }

  /* medição própria de acessos (anônima) */
  var pv=uid(), t0=Date.now(), rol=0, secMs={}, cur=null, tc=Date.now(), q=new URLSearchParams(location.search);
  var ses=sessionStorage.getItem('gotas_ses');if(!ses){ses=uid();sessionStorage.setItem('gotas_ses',ses)}
  var ua=navigator.userAgent, nav=/Edg\//.test(ua)?'Edge':/Chrome\//.test(ua)?'Chrome':/Safari\//.test(ua)?'Safari':/Firefox\//.test(ua)?'Firefox':'Outro';
  var secs=[].slice.call(document.querySelectorAll('section[id],footer[id]'));
  function conta(){var now=Date.now();if(cur)secMs[cur]=(secMs[cur]||0)+(now-tc);tc=now;var y=innerHeight*.4,n=null;secs.forEach(function(s){var r=s.getBoundingClientRect();if(r.top<=y&&r.bottom>y)n=s.id});cur=n}
  addEventListener('scroll',function(){var h=document.documentElement;rol=Math.max(rol,Math.round((h.scrollTop+innerHeight)/h.scrollHeight*100));conta()},{passive:true});
  function envia(keep){conta();rpc('gotas_track',{p:{id:pv,visitante:vis,sessao:ses,caminho:location.pathname,origem:document.referrer,utm_source:q.get('utm_source'),utm_medium:q.get('utm_medium'),utm_campaign:q.get('utm_campaign'),
    aparelho:/Mobi|Android/i.test(ua)?'celular':'computador',navegador:nav,idioma:navigator.language,duracao_s:Math.round((Date.now()-t0)/1000),rolagem:rol,secoes:secMs,cliques:cl}},keep).catch(function(){})}
  document.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var h=a.getAttribute('href')||'';if(/wa\.me/.test(h))clique('whatsapp');else if(/^#/.test(h))clique(/como-ajudar/.test(h)&&/doe/i.test(a.textContent)?'doe_agora':'menu');else if(/^mailto/.test(h))clique('email')});
  setTimeout(function(){envia()},3000);setInterval(function(){if(!document.hidden)envia()},20000);
  addEventListener('visibilitychange',function(){if(document.hidden)envia(true)});

  /* aviso de cookies + GA4 só com permissão */
  var ck=document.getElementById('gcookie'), cv=ls('gotas_consent');
  function ga(){if(!GA4||window.gtag)return;var s=document.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id='+GA4;document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',GA4,{anonymize_ip:true})}
  if(!cv)ck.style.display='block';else if(cv==='all')ga();
  ck.querySelectorAll('button').forEach(function(b){b.onclick=function(){ls('gotas_consent',b.dataset.c);ck.style.display='none';if(b.dataset.c==='all')ga()}});

  /* assistente */
  var cb=document.getElementById('gchatb'), cw=document.getElementById('gchat'), ms=cw.querySelector('.ms'), cf=cw.querySelector('form'), ci=cf.querySelector('input'), hist=[], ocup=false;
  cb.onclick=function(){cw.classList.toggle('on');if(cw.classList.contains('on')){clique('chat');ci.focus()}};
  cw.querySelector('.hd button').onclick=function(){cw.classList.remove('on')};
  cw.querySelectorAll('.sg button').forEach(function(b){b.onclick=function(){pergunta(b.textContent)}});
  cf.onsubmit=function(e){e.preventDefault();pergunta(ci.value)};
  function bolha(c,t){var d=document.createElement('div');d.className='m '+c;d.textContent=t;ms.appendChild(d);ms.scrollTop=ms.scrollHeight;return d}
  function fmt(el,t){el.innerHTML=esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>')}
  function pergunta(t){t=(t||'').trim();if(!t||ocup)return;ocup=true;ci.value='';var sg=ms.querySelector('.sg');if(sg)sg.remove();
    bolha('u',t);hist.push({role:'user',content:t});var a=bolha('a','…'),txt='';
    fetch(SB+'/functions/v1/gotas-site-chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({vid:vis,teste:/[?&]teste=1/.test(location.search),mensagens:hist.slice(-10)})}).then(function(r){
      if(!r.ok||!/event-stream/.test(r.headers.get('content-type')||''))return r.json().then(function(j){a.textContent=(j&&j.erro)||'Não consegui responder agora.'});
      var rd=r.body.getReader(),dec=new TextDecoder(),buf='';
      return (function lê(){return rd.read().then(function(x){if(x.done)return;buf+=dec.decode(x.value,{stream:true});var ps=buf.split('\n\n');buf=ps.pop();
        ps.forEach(function(p){if(p.indexOf('data:')!==0)return;try{var o=JSON.parse(p.slice(5));if(o.t){txt+=o.t;fmt(a,txt);ms.scrollTop=ms.scrollHeight}if(o.erro)a.textContent=o.erro}catch(e){}});return lê()})})();
    }).catch(function(){a.textContent='Sem conexão. Tente de novo.'}).then(function(){if(txt)hist.push({role:'assistant',content:txt});ocup=false});
  }
})();
