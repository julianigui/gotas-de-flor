// App da equipe do Gotas de Flor com Amor (PWA). Supabase + JS puro.
// ?demo=1 abre com dados fictícios, sem login (para conhecer e testar as telas).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { relatorioCrianca, relatorioPatrocinio, relatorioGeral, textoWhatsApp } from './relatorio.js';
import { FILTROS, passa, contar, validos, situacaoEmail } from './filtros.js';

const SB_URL = 'https://hshberyfphbrccrnltyw.supabase.co';
const SB_KEY = 'sb_publishable_hgwv56dGj34FneBXpL2P8g_ibJpFj2g';
const DEMO = new URLSearchParams(location.search).has('demo');
const sb = DEMO ? (await import('./demo.js')).criarDemo() : createClient(SB_URL, SB_KEY);
if ('serviceWorker' in navigator && !DEMO && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// ---------- utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const somaDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const dataBR = (s) => s ? String(s).slice(0, 10).split('-').reverse().join('/') : '';
const dataHora = (s) => s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const idade = (n) => { if (!n) return ''; const d = new Date(n + 'T12:00:00'), h = new Date(); let a = h.getFullYear() - d.getFullYear(); if (h < new Date(h.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
const uuid = () => crypto.randomUUID();
function toast(msg, erro) { const t = document.createElement('div'); t.className = 'toast' + (erro ? ' erro' : ''); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), erro ? 6000 : 3000); }
function falha(e) {
  const m = String(e?.message || e || 'Erro');
  if (/row-level security|permission denied|42501/i.test(m)) return toast('Seu acesso não permite esta ação.', true);
  if (/duplicate key/i.test(m)) return toast('Já existe um registro igual.', true);
  if (/violates check constraint|abrigo_nao_apadrinha/i.test(m)) return toast('Valor não permitido: ' + m.replace(/^.*constraint\s*/i, ''), true);
  toast(m, true);
}
async function q(p) { const { data, error } = await p; if (error) throw error; return data; }
const PAPEL = { master: 'Master', moderador: 'Moderador(a)', funcionario: 'Funcionário(a)', professor: 'Professor(a)', voluntario: 'Voluntário(a)', doador_pf: 'Doador PF', doador_pj: 'Doador PJ' };
const TIPO_REF = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche', jantar: 'Jantar' };
const FIN = { uso_interno: 'Somente para uso interno', relatorio_padrinho: 'Fotos e relatório para padrinhos', site_redes: 'Fotos no site e redes sociais', apadrinhamento_site: 'Aparecer na lista de apadrinhamento do site' };

let EU = null; // perfil logado
const eh = (...p) => EU && p.includes(EU.papel);
const GESTAO = ['master', 'moderador', 'funcionario'], EQUIPE = [...GESTAO, 'professor', 'voluntario'];

// ---------- entrada ----------
async function iniciar() {
  const qs = new URLSearchParams(location.search);
  if (qs.get('token_hash') && qs.get('type') === 'recovery') { // link do e-mail "esqueci minha senha"
    history.replaceState(null, '', location.pathname);
    const { error } = await sb.auth.verifyOtp({ token_hash: qs.get('token_hash'), type: 'recovery' });
    if (error) return telaLogin('Este link para criar nova senha expirou ou já foi usado. Peça outro em “Esqueci minha senha”.');
    return telaCriarSenha('Crie a sua nova senha.');
  }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return telaLogin();
  try { EU = await q(sb.rpc('gotas_entrar')); } catch (e) { EU = null; }
  if (!EU) return telaSemAcesso(session.user?.email);
  if (EU.trocar_senha) return telaCriarSenha('Este é o seu primeiro acesso (ou a senha foi trocada pelo responsável). Crie agora a sua senha pessoal.');
  if (!EQUIPE.includes(EU.papel)) return telaSemAcesso(session.user?.email, 'Este app é para a equipe. Padrinhos recebem o relatório por e-mail e WhatsApp.');
  montar();
}
function telaLogin(msg) {
  $('#app').innerHTML = `<div class="login"><div class="logo">🌼</div><h1>Gotas · Equipe</h1><p class="sub">Entre com o e-mail e a senha que o Gotas cadastrou para você.</p>
  <form id="fl"><label class="f">E-mail<input name="e" type="email" autocomplete="username" required></label>
  <label class="f">Senha<input name="s" type="password" autocomplete="current-password" required></label>
  <button class="btn" style="width:100%">Entrar</button></form>
  <p class="sub" style="margin-top:14px"><a href="#" id="esq">Esqueci minha senha</a></p>
  ${msg ? `<p class="tag no">${esc(msg)}</p>` : ''}
  <p class="sub" style="margin-top:24px"><a href="?demo=1">Conhecer o app com dados de exemplo</a></p></div>`;
  $('#esq').onclick = (ev) => { ev.preventDefault(); telaEsqueci($('#fl').e.value.trim()); };
  $('#fl').onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target; f.querySelector('button').disabled = true;
    const { error } = await sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.s.value });
    if (error) { f.querySelector('button').disabled = false; return toast(/invalid/i.test(error.message) ? 'E-mail ou senha incorretos.' : error.message, true); }
    iniciar();
  };
}
function telaEsqueci(email) {
  $('#app').innerHTML = `<div class="login"><div class="logo">🌼</div><h1>Esqueci minha senha</h1><p class="sub">Digite o seu e-mail. Se ele for da equipe do Gotas, você recebe em instantes um link para criar uma nova senha.</p>
  <form id="fe"><label class="f">E-mail<input name="e" type="email" autocomplete="username" required value="${esc(email || '')}"></label><button class="btn" style="width:100%">Enviar link</button></form>
  <p class="sub" style="margin-top:14px"><a href="#" id="vl">‹ Voltar para a entrada</a></p></div>`;
  $('#vl').onclick = (ev) => { ev.preventDefault(); telaLogin(); };
  $('#fe').onsubmit = async (ev) => {
    ev.preventDefault(); const b = ev.target.querySelector('button'); b.disabled = true; b.textContent = 'Enviando…';
    try { await sb.functions.invoke('gotas-admin', { body: { acao: 'esqueci', email: ev.target.e.value.trim() } }); } catch (_) { /* resposta é sempre a mesma */ }
    $('#app').innerHTML = `<div class="login"><div class="logo">📬</div><h1>Confira o seu e-mail</h1><p class="sub">Se <b>${esc(ev.target.e.value.trim())}</b> for da equipe, enviamos um link para criar uma nova senha. Ele vale por 1 hora. Olhe também a caixa de spam.</p><button class="btn sec" id="vl2">Voltar para a entrada</button></div>`;
    $('#vl2').onclick = () => telaLogin();
  };
}
function telaCriarSenha(msg) {
  $('#app').innerHTML = `<div class="login"><div class="logo">🔑</div><h1>Criar sua senha</h1><p class="sub">${esc(msg)}</p>
  <form id="fs"><label class="f">Nova senha (mínimo 8 caracteres)<input name="s" type="password" minlength="8" autocomplete="new-password" required></label>
  <label class="f">Repita a nova senha<input name="s2" type="password" minlength="8" autocomplete="new-password" required></label>
  <button class="btn" style="width:100%">Salvar e entrar</button></form>
  <p class="sub" style="margin-top:14px"><a href="#" id="sx">Sair</a></p></div>`;
  $('#sx').onclick = async (ev) => { ev.preventDefault(); await sb.auth.signOut(); telaLogin(); };
  $('#fs').onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target;
    if (f.s.value !== f.s2.value) return toast('As duas senhas não são iguais.', true);
    f.querySelector('button').disabled = true;
    const { error } = await sb.auth.updateUser({ password: f.s.value });
    if (error) { f.querySelector('button').disabled = false; return toast(/different|same/i.test(error.message) ? 'A nova senha precisa ser diferente da provisória.' : /weak|short|least/i.test(error.message) ? 'Senha fraca: use pelo menos 8 caracteres, misturando letras e números.' : error.message, true); }
    await sb.rpc('gotas_senha_trocada');
    toast('Senha criada. Bem-vindo(a)!'); iniciar();
  };
}
function telaSemAcesso(email, msg) {
  $('#app').innerHTML = `<div class="login"><div class="logo">🌼</div><h1>Acesso não liberado</h1><p class="sub">${esc(msg || `O e-mail ${email || ''} ainda não está liberado na equipe do Gotas. Peça ao responsável (master).`)}</p><button class="btn sec" id="sair">Sair</button></div>`;
  $('#sair').onclick = async () => { await sb.auth.signOut(); telaLogin(); };
}

// ---------- casca e navegação ----------
const podeAba = (a) => a[2].includes(EU.papel) && (!EU.abas?.length || ['inicio', 'conta'].includes(a[0]) || EU.abas.includes(a[0]));
const ABAS = [
  ['inicio', 'Início', EQUIPE], ['presenca', 'Presença', EQUIPE], ['atividades', 'Atividades e fotos', EQUIPE],
  ['fotos', 'Aprovar fotos', ['master', 'moderador']], ['cardapio', 'Cardápio', EQUIPE],
  ['cadastros', 'Cadastros', GESTAO], ['site', 'Site', GESTAO], ['financeiro', 'Financeiro', ['master', 'funcionario']],
  ['relatorios', 'Relatórios', GESTAO], ['conta', 'Minha conta', EQUIPE],
];
function montar() {
  $('#app').innerHTML = `${DEMO ? '<div class="demo">MODO DEMONSTRAÇÃO · dados fictícios, nada é salvo de verdade</div>' : ''}
  <header class="top"><div class="bar"><div style="font-size:24px">🌼</div><div style="flex:1"><b>Gotas · Equipe</b><br><small>${esc(EU.nome)} · ${esc(PAPEL[EU.papel])}</small></div><button class="sair" id="sair">Sair</button></div>
  <nav class="abas" id="abas">${ABAS.filter(podeAba).map((a) => `<a href="#/${a[0]}" data-a="${a[0]}">${a[1]}</a>`).join('')}</nav></header><main id="main"></main>`;
  $('#sair').onclick = async () => { await sb.auth.signOut(); location.hash = ''; DEMO ? location.reload() : telaLogin(); };
  window.onhashchange = rota; rota();
}
const TELAS = {};
async function rota() {
  const [nome, ...resto] = (location.hash.replace(/^#\/?/, '') || 'inicio').split('/');
  const aba = ABAS.find((a) => a[0] === nome && podeAba(a)) ? nome : 'inicio';
  document.querySelectorAll('#abas a').forEach((a) => a.classList.toggle('on', a.dataset.a === aba));
  const el = $('#abas a.on'); if (el) el.scrollIntoView({ block: 'nearest', inline: 'center' });
  const main = $('#main'); main.innerHTML = '<div class="vazio">Carregando…</div>';
  try { await TELAS[aba](main, resto.map(decodeURIComponent)); } catch (e) { console.error(e); main.innerHTML = `<div class="card"><b>Não foi possível abrir esta tela.</b><p class="sub">${esc(e.message || e)}</p></div>`; }
}

// listas de apoio
const cache = {};
async function lista(t, cols, ord, filtro) {
  const k = t + cols + ord + JSON.stringify(filtro || {});
  if (cache[k]) return cache[k];
  let p = sb.from(t).select(cols).order(ord);
  for (const [c, v] of Object.entries(filtro || {})) p = p.eq(c, v);
  return (cache[k] = await q(p));
}
const limpaCache = () => Object.keys(cache).forEach((k) => delete cache[k]);
const criancasAtivas = () => lista('gotas_criancas', 'id,nome,primeiro_nome,unidade,nascimento,alergias,restricoes_alimentares', 'nome', { ativo: true });
async function consentimentos() {
  const rows = await q(sb.from('gotas_consentimentos').select('crianca_id,finalidade,concedido,revogado_em,registrado_em').order('registrado_em', { ascending: false }));
  const m = {}; // regra igual à do banco: o registro mais recente vale, se não revogado
  for (const r of rows) { const k = r.crianca_id + '|' + r.finalidade; if (!(k in m)) m[k] = r.revogado_em ? null : r; }
  return (c, fin) => { const r = m[c + '|' + fin]; return !!(r && r.concedido); };
}

// ---------- INÍCIO ----------
TELAS.inicio = async (main) => {
  const p = await q(sb.rpc('gotas_painel'));
  const k = (v, l, href, alerta) => v == null ? '' : `<a class="kpi${alerta && v ? ' alerta' : ''}" href="${href || '#/inicio'}"><b>${esc(v)}</b><span>${l}</span></a>`;
  main.innerHTML = `<h1>Olá, ${esc(EU.nome.split(' ')[0])}!</h1><p class="sub">${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
  <div class="grid">${k(p.presentes_hoje + ' / ' + p.criancas_ativas, 'presentes hoje', '#/presenca')}${k(p.fotos_pendentes, 'fotos aguardando aprovação', eh('master', 'moderador') ? '#/fotos' : '#/atividades', true)}
  ${k(p.cadastros_novos, 'cadastros novos do site', '#/site', true)}${k(p.sem_padrinho, 'crianças sem padrinho', '#/cadastros/apadrinhamentos')}
  ${k(p.sem_consentimento, 'sem autorização de relatório', '#/cadastros/consentimentos', true)}
  ${p.mes_despesas != null ? k(brl(p.mes_recebido), 'recebido no mês', '#/financeiro') + k(brl(p.mes_despesas), 'gasto no mês', '#/financeiro') : ''}</div>
  ${(p.faltas_seguidas || []).length ? `<h2>⚠️ Faltaram nos 3 últimos dias</h2><div class="lista">${p.faltas_seguidas.map((c) => `<div class="item"><div class="t"><b>${esc(c.nome)}</b><span>Vale um contato com a família.</span></div></div>`).join('')}</div>` : ''}
  <h2>Atalhos</h2><div class="acoes"><a class="btn" href="#/presenca">✔ Fazer a chamada</a><a class="btn lar" href="#/atividades">📷 Registrar atividade</a>${eh(...GESTAO) ? '<a class="btn sec" href="#/cardapio">🍲 Cardápio do dia</a>' : ''}</div>`;
};

// ---------- PRESENÇA ----------
TELAS.presenca = async (main) => {
  let data = hoje(), unidade = 'sede', marc = {};
  main.innerHTML = `<h1>Presença</h1><p class="sub">Toque ✔ ou ✖ para cada criança e depois em Salvar.</p>
  <div class="row"><label class="f">Dia<input type="date" id="pd" value="${data}" max="${hoje()}"></label><label class="f">Unidade<select id="pu"><option value="sede">Sede</option><option value="abrigo">Abrigo</option></select></label></div>
  <div class="acoes" style="margin-bottom:12px"><button class="btn sec peq" id="todos">Marcar todos presentes</button><span class="sub" id="cont" style="margin:8px 0 0"></span></div>
  <div class="lista" id="pl"></div><div class="acoes" style="position:sticky;bottom:12px"><button class="btn ok" id="ps" style="flex:1">Salvar chamada</button></div>`;
  const kids = await criancasAtivas();
  async function carrega() {
    const ps = await q(sb.from('gotas_presencas').select('crianca_id,presente').eq('data', data));
    marc = Object.fromEntries(ps.map((p) => [p.crianca_id, p.presente]));
    desenha();
  }
  function desenha() {
    const vis = kids.filter((k) => k.unidade === unidade);
    $('#pl').innerHTML = vis.map((k) => `<div class="item" style="cursor:default"><div class="t"><b>${esc(k.nome)}</b><span>${idade(k.nascimento)} anos${k.alergias ? ` · <span class="tag wa">alergia: ${esc(k.alergias)}</span>` : ''}</span></div>
      <div class="pres" data-c="${k.id}"><button class="sim${marc[k.id] === true ? ' on' : ''}" aria-label="presente">✔</button><button class="nao${marc[k.id] === false ? ' on' : ''}" aria-label="faltou">✖</button></div></div>`).join('') || '<div class="vazio">Nenhuma criança ativa nesta unidade.</div>';
    const pres = vis.filter((k) => marc[k.id] === true).length, falt = vis.filter((k) => marc[k.id] === false).length;
    $('#cont').textContent = `${pres} presentes · ${falt} faltas · ${vis.length - pres - falt} sem marcar`;
  }
  $('#pl').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const c = b.parentElement.dataset.c; const v = b.classList.contains('sim'); marc[c] = marc[c] === v ? undefined : v; desenha(); };
  $('#todos').onclick = () => { kids.filter((k) => k.unidade === unidade).forEach((k) => { if (marc[k.id] === undefined) marc[k.id] = true; }); desenha(); };
  $('#pd').onchange = (e) => { data = e.target.value; carrega(); };
  $('#pu').onchange = (e) => { unidade = e.target.value; desenha(); };
  $('#ps').onclick = async () => {
    const rows = Object.entries(marc).filter(([, v]) => v !== undefined).map(([c, v]) => ({ crianca_id: c, data, presente: v }));
    if (!rows.length) return toast('Marque pelo menos uma criança.', true);
    try { await q(sb.from('gotas_presencas').upsert(rows, { onConflict: 'crianca_id,data' })); toast(`Chamada salva (${rows.length}).`); } catch (e) { falha(e); }
  };
  carrega();
};

// ---------- ATIVIDADES E FOTOS ----------
async function reduzir(file, max = 1600) {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return file;
  const r = Math.min(1, max / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * r), height: Math.round(img.height * r) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return await new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', 0.82));
}
TELAS.atividades = async (main) => {
  const [ativs, kids] = await Promise.all([lista('gotas_atividades', 'id,nome,cor,sala_id', 'nome', { ativa: true }), criancasAtivas()]);
  let data = hoje(), part = new Set(), fotos = []; // fotos: {file, url, legenda, tags:Set}
  main.innerHTML = `<h1>Registrar atividade</h1><p class="sub">Escolha a atividade, quem participou e tire as fotos. As fotos só vão para relatórios depois da aprovação do moderador.</p>
  <div class="card"><div class="row"><label class="f">Atividade<select id="aa">${ativs.map((a) => `<option value="${a.id}">${esc(a.nome)}</option>`).join('')}</select></label>
  <label class="f">Dia<input type="date" id="ad" value="${data}" max="${hoje()}"></label></div>
  <label class="f">O que fizeram (aparece no relatório do padrinho)<textarea id="ar" maxlength="400" placeholder="Ex.: aprenderam a ginga e tocaram pandeiro na roda."></textarea></label>
  <div class="f" style="font-size:12px;font-weight:600;color:var(--muted);margin-bottom:6px">Quem participou <button class="btn sec peq" id="apt" style="margin-left:8px">todos os presentes</button></div><div class="chips" id="ap"></div></div>
  <div class="card"><b>Fotos</b><p class="sub" style="margin:4px 0 10px">Em cada foto, toque nos nomes de quem aparece. Isso garante que só vão para relatórios as fotos de crianças com autorização da família.</p>
  <div class="acoes"><label class="btn lar">📷 Tirar foto<input type="file" accept="image/*" capture="environment" hidden id="fc"></label><label class="btn sec">🖼 Da galeria<input type="file" accept="image/*" multiple hidden id="fg"></label></div>
  <div class="fotos" id="af" style="margin-top:12px"></div></div>
  <div class="acoes"><button class="btn ok" id="as" style="flex:1">Salvar atividade</button></div><p class="sub" id="aprog"></p>
  <h2>Últimas atividades</h2><div class="lista" id="ah"></div>`;
  async function presentes() {
    const ps = await q(sb.from('gotas_presencas').select('crianca_id').eq('data', data).eq('presente', true));
    return new Set(ps.map((p) => p.crianca_id));
  }
  function chips() {
    $('#ap').innerHTML = kids.filter((k) => k.unidade === 'sede' || part.has(k.id)).map((k) => `<button class="chip${part.has(k.id) ? ' on' : ''}" data-c="${k.id}">${esc(k.nome.split(' ')[0])} ${esc(k.nome.split(' ').slice(-1)[0][0] || '')}.</button>`).join('');
    desenhaFotos();
  }
  function desenhaFotos() {
    const ps = kids.filter((k) => part.has(k.id));
    $('#af').innerHTML = fotos.map((f, i) => `<div class="foto"><img src="${f.url}" alt=""><div class="c"><label class="f" style="margin-bottom:8px">Legenda<input data-l="${i}" value="${esc(f.legenda)}" maxlength="140"></label>
      <div class="chips">${ps.map((k) => `<button class="chip${f.tags.has(k.id) ? ' on' : ''}" data-f="${i}" data-c="${k.id}">${esc(k.nome.split(' ')[0])}</button>`).join('') || '<span class="sub">Marque antes quem participou.</span>'}</div>
      <div class="acoes"><button class="btn del peq" data-x="${i}">Remover foto</button></div></div></div>`).join('');
  }
  $('#ap').onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; const c = b.dataset.c; part.has(c) ? part.delete(c) : part.add(c); fotos.forEach((f) => { if (!part.has(c)) f.tags.delete(c); }); chips(); };
  $('#apt').onclick = async () => { (await presentes()).forEach((c) => part.add(c)); chips(); };
  $('#ad').onchange = async (e) => { data = e.target.value; part = await presentes(); chips(); };
  $('#af').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { URL.revokeObjectURL(fotos[b.dataset.x].url); fotos.splice(+b.dataset.x, 1); return desenhaFotos(); } const f = fotos[b.dataset.f]; f.tags.has(b.dataset.c) ? f.tags.delete(b.dataset.c) : f.tags.add(b.dataset.c); b.classList.toggle('on'); };
  $('#af').oninput = (e) => { if (e.target.dataset.l) fotos[e.target.dataset.l].legenda = e.target.value; };
  const addFotos = (fl) => { [...fl].forEach((file) => fotos.push({ file, url: URL.createObjectURL(file), legenda: '', tags: new Set() })); desenhaFotos(); };
  $('#fc').onchange = (e) => { addFotos(e.target.files); e.target.value = ''; };
  $('#fg').onchange = (e) => { addFotos(e.target.files); e.target.value = ''; };
  $('#as').onclick = async () => {
    if (!part.size) return toast('Marque quem participou.', true);
    const bt = $('#as'); bt.disabled = true; const prog = $('#aprog');
    try {
      const at = ativs.find((a) => a.id === $('#aa').value);
      const aula = await q(sb.from('gotas_aulas').insert({ atividade_id: at.id, sala_id: at.sala_id, data, resumo: $('#ar').value.trim() || null }).select('id').single());
      await q(sb.from('gotas_aula_criancas').insert([...part].map((c) => ({ aula_id: aula.id, crianca_id: c }))));
      for (let i = 0; i < fotos.length; i++) {
        prog.textContent = `Enviando foto ${i + 1} de ${fotos.length}…`;
        const f = fotos[i], path = `${aula.id}/${uuid()}.jpg`;
        await q(sb.storage.from('gotas-fotos').upload(path, await reduzir(f.file), { contentType: 'image/jpeg' }));
        const ft = await q(sb.from('gotas_fotos').insert({ aula_id: aula.id, storage_path: path, legenda: f.legenda || null }).select('id').single());
        if (f.tags.size) await q(sb.from('gotas_foto_criancas').insert([...f.tags].map((c) => ({ foto_id: ft.id, crianca_id: c }))));
      }
      prog.textContent = ''; toast(`Atividade salva${fotos.length ? ` com ${fotos.length} foto(s) para aprovação` : ''}.`);
      fotos.forEach((f) => URL.revokeObjectURL(f.url)); fotos = []; $('#ar').value = ''; desenhaFotos(); historico();
    } catch (e) { falha(e); prog.textContent = ''; } finally { bt.disabled = false; }
  };
  async function historico() {
    const aulas = await q(sb.from('gotas_aulas').select('id,data,resumo,atividade_id').order('data', { ascending: false }).order('criado_em', { ascending: false }).limit(15));
    const ids = aulas.map((a) => a.id);
    const [ac, fs] = ids.length ? await Promise.all([q(sb.from('gotas_aula_criancas').select('aula_id').in('aula_id', ids)), q(sb.from('gotas_fotos').select('aula_id,status').in('aula_id', ids))]) : [[], []];
    const n = (arr, id) => arr.filter((x) => x.aula_id === id).length;
    $('#ah').innerHTML = aulas.map((a) => { const at = ativs.find((x) => x.id === a.atividade_id); return `<div class="item" style="cursor:default"><span style="width:12px;height:12px;border-radius:6px;background:${esc(at?.cor || '#999')}"></span><div class="t"><b>${esc(at?.nome || 'Atividade')} · ${dataBR(a.data)}</b><span>${n(ac, a.id)} crianças · ${n(fs, a.id)} fotos${fs.some((f) => f.aula_id === a.id && f.status === 'pendente') ? ' <span class="tag wa">aguardando aprovação</span>' : ''}${a.resumo ? ' · ' + esc(a.resumo) : ''}</span></div></div>`; }).join('') || '<div class="vazio">Nenhuma atividade registrada ainda.</div>';
  }
  part = await presentes(); chips(); historico();
};

// ---------- APROVAR FOTOS (moderação + direito de imagem) ----------
TELAS.fotos = async (main, [aba = 'pendente']) => {
  main.innerHTML = `<h1>Aprovar fotos</h1><p class="sub">Confira quem aparece em cada foto. O sistema só libera para relatórios e redes as crianças com autorização assinada pela família, e registra quem aprovou.</p>
  <div class="acoes" style="margin-bottom:14px">${[['pendente', 'Aguardando'], ['aprovada', 'Aprovadas'], ['rejeitada', 'Rejeitadas']].map(([k, l]) => `<a class="btn peq ${k === aba ? '' : 'sec'}" href="#/fotos/${k}">${l}</a>`).join('')}</div><div class="fotos" id="fl"></div>`;
  const [fs, kids, perfis, aulas, ativs, tem] = await Promise.all([
    q(sb.from('gotas_fotos').select('id,aula_id,storage_path,legenda,status,pode_site_redes,enviada_por,enviada_em,moderado_por,moderado_em,motivo_rejeicao').eq('status', aba).order('enviada_em', { ascending: aba === 'pendente' }).limit(60)),
    criancasAtivas(), lista('gotas_perfis', 'id,nome', 'nome'), q(sb.from('gotas_aulas').select('id,data,atividade_id').order('data', { ascending: false }).limit(500)),
    lista('gotas_atividades', 'id,nome', 'nome'), consentimentos()]);
  const tags = fs.length ? await q(sb.from('gotas_foto_criancas').select('foto_id,crianca_id').in('foto_id', fs.map((f) => f.id))) : [];
  const urls = fs.length ? await q(sb.storage.from('gotas-fotos').createSignedUrls(fs.map((f) => f.storage_path), 3600)) : [];
  const nome = (arr, id, c = 'nome') => arr.find((x) => x.id === id)?.[c] || '';
  function card(f, i) {
    const t = tags.filter((x) => x.foto_id === f.id).map((x) => x.crianca_id);
    const okRel = t.every((c) => tem(c, 'relatorio_padrinho')), okSite = t.every((c) => tem(c, 'site_redes'));
    const au = aulas.find((a) => a.id === f.aula_id);
    return `<div class="foto" data-id="${f.id}"><img src="${esc(urls[i]?.signedUrl || '')}" alt="" loading="lazy"><div class="c">
      <b>${esc(nome(ativs, au?.atividade_id))} · ${dataBR(au?.data)}</b><div class="sub" style="margin:2px 0 8px">Enviada por ${esc(nome(perfis, f.enviada_por) || '—')} ${f.legenda ? '· ' + esc(f.legenda) : ''}</div>
      <div style="margin-bottom:8px">${t.length ? t.map((c) => `<div style="margin:3px 0"><b style="font-size:13px">${esc(nome(kids, c))}</b> <span class="tag ${tem(c, 'relatorio_padrinho') ? 'ok' : 'no'}">relatório ${tem(c, 'relatorio_padrinho') ? '✔' : '✖'}</span><span class="tag ${tem(c, 'site_redes') ? 'ok' : 'no'}">site/redes ${tem(c, 'site_redes') ? '✔' : '✖'}</span>${f.status === 'pendente' ? `<a href="#" data-tira="${c}" style="font-size:12px">tirar</a>` : ''}</div>`).join('') : '<span class="tag wa">Ninguém marcado na foto</span>'}</div>
      ${f.status === 'pendente' ? `<select data-poe style="width:100%;padding:8px;border-radius:10px;border:1px solid var(--line);margin-bottom:8px"><option value="">+ marcar criança que aparece…</option>${kids.filter((k) => !t.includes(k.id)).map((k) => `<option value="${k.id}">${esc(k.nome)}</option>`).join('')}</select>
      <div class="acoes"><button class="btn ok peq" data-ap="rel" ${okRel ? '' : 'disabled title="Falta autorização de alguma criança"'}>Aprovar p/ relatórios</button><button class="btn peq" data-ap="site" ${okRel && okSite ? '' : 'disabled title="Falta autorização de site/redes"'}>Aprovar + site e redes</button><button class="btn del peq" data-rej>Rejeitar</button></div>
      ${!okRel ? '<p class="sub" style="margin-top:6px">Há criança sem autorização para relatório: rejeite ou tire a marcação (e a foto não poderá mostrar a criança).</p>' : ''}`
      : `<div class="sub">${f.status === 'aprovada' ? 'Aprovada' : 'Rejeitada'} por <b>${esc(nome(perfis, f.moderado_por) || '—')}</b> em ${dataHora(f.moderado_em)}${f.status === 'aprovada' ? ` · site/redes: <b>${f.pode_site_redes ? 'sim' : 'não'}</b>` : ''}${f.motivo_rejeicao ? ' · ' + esc(f.motivo_rejeicao) : ''}</div>
      <div class="acoes">${f.status === 'aprovada' ? `<button class="btn del peq" data-rev>Retirar aprovação</button>${f.pode_site_redes ? `<a class="btn sec peq" href="${esc(urls[i]?.signedUrl || '#')}" download target="_blank">Baixar p/ redes</a>` : ''}` : '<button class="btn sec peq" data-volta>Voltar para análise</button>'}</div>`}
    </div></div>`;
  }
  $('#fl').innerHTML = fs.map(card).join('') || '<div class="vazio">Nada por aqui. 🎉</div>';
  const muda = async (id, patch, msg) => { try { await q(sb.from('gotas_fotos').update(patch).eq('id', id)); toast(msg); rota(); } catch (e) { falha(e); } };
  $('#fl').onclick = async (e) => {
    const el = e.target.closest('[data-ap],[data-rej],[data-rev],[data-volta],[data-tira]'); if (!el) return; e.preventDefault();
    const id = el.closest('.foto').dataset.id;
    if (el.dataset.tira) { try { await q(sb.from('gotas_foto_criancas').delete().eq('foto_id', id).eq('crianca_id', el.dataset.tira)); rota(); } catch (x) { falha(x); } return; }
    if (el.dataset.ap) return muda(id, { status: 'aprovada', pode_site_redes: el.dataset.ap === 'site' }, 'Foto aprovada.');
    if ('rej' in el.dataset) { const m = prompt('Motivo (opcional):') ?? null; if (m === null) return; return muda(id, { status: 'rejeitada', pode_site_redes: false, motivo_rejeicao: m || null }, 'Foto rejeitada.'); }
    if ('rev' in el.dataset) { if (!confirm('Retirar a aprovação? A foto deixa de aparecer nos próximos relatórios.')) return; return muda(id, { status: 'rejeitada', pode_site_redes: false, motivo_rejeicao: 'aprovação retirada' }, 'Aprovação retirada.'); }
    if ('volta' in el.dataset) return muda(id, { status: 'pendente', motivo_rejeicao: null }, 'Foto voltou para análise.');
  };
  $('#fl').onchange = async (e) => { if (!('poe' in e.target.dataset) || !e.target.value) return; try { await q(sb.from('gotas_foto_criancas').insert({ foto_id: e.target.closest('.foto').dataset.id, crianca_id: e.target.value })); rota(); } catch (x) { falha(x); } };
};

// ---------- CARDÁPIO ----------
TELAS.cardapio = async (main) => {
  let data = hoje(); const pode = eh(...GESTAO);
  const recs = await lista('gotas_receitas', 'id,nome', 'nome');
  main.innerHTML = `<h1>Cardápio</h1><p class="sub">O que foi servido em cada dia. Os nutrientes saem da tabela de alimentos (TACO) e vão para o relatório dos padrinhos.</p>
  <div class="row"><label class="f">Dia<input type="date" id="cd" value="${data}"></label></div><div id="cl"></div>
  ${pode ? `<div class="card"><b>Adicionar prato</b><div class="row" style="margin-top:10px"><label class="f">Refeição<select id="ct">${Object.entries(TIPO_REF).map(([k, v]) => `<option value="${k}"${k === 'almoco' ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
  <label class="f">Prato<select id="cr">${recs.map((r) => `<option value="${r.id}">${esc(r.nome)}</option>`).join('')}</select></label><label class="f">Porções por criança<input id="cp" type="number" min="0.25" step="0.25" value="1"></label></div>
  <div class="acoes"><button class="btn" id="ca">Adicionar</button><button class="btn sec" id="cc">Copiar do dia anterior</button><a class="btn sec" href="#/cadastros/receitas">Pratos e ingredientes</a></div></div>` : ''}`;
  async function carrega() {
    const refs = await q(sb.from('gotas_refeicoes').select('id,tipo').eq('data', data));
    const ids = refs.map((r) => r.id);
    const [itens, mac] = ids.length ? await Promise.all([q(sb.from('gotas_refeicao_itens').select('refeicao_id,receita_id,porcoes').in('refeicao_id', ids)), q(sb.from('gotas_v_refeicao_macros').select('*').in('refeicao_id', ids))]) : [[], []];
    const ordem = Object.keys(TIPO_REF);
    refs.sort((a, b) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo));
    const tot = mac.reduce((s, m) => ({ kcal: s.kcal + +m.kcal, p: s.p + +m.proteina_g, c: s.c + +m.carboidrato_g, g: s.g + +m.gordura_g, f: s.f + +m.fibra_g }), { kcal: 0, p: 0, c: 0, g: 0, f: 0 });
    $('#cl').innerHTML = refs.map((r) => { const m = mac.find((x) => x.refeicao_id === r.id) || {}; return `<div class="card"><b>${TIPO_REF[r.tipo]}</b>
      <div style="margin-top:6px">${itens.filter((i) => i.refeicao_id === r.id).map((i) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">${esc(recs.find((x) => x.id === i.receita_id)?.nome)} <span class="sub" style="margin:0">${i.porcoes} porção ${pode ? `<a href="#" data-del="${r.id}|${i.receita_id}">remover</a>` : ''}</span></div>`).join('')}</div>
      <div class="macro"><span><b>${Math.round(m.kcal || 0)}</b> kcal</span><span>proteína <b>${(+m.proteina_g || 0).toFixed(1)} g</b></span><span>carboidrato <b>${(+m.carboidrato_g || 0).toFixed(1)} g</b></span><span>gordura <b>${(+m.gordura_g || 0).toFixed(1)} g</b></span><span>fibra <b>${(+m.fibra_g || 0).toFixed(1)} g</b></span></div></div>`; }).join('')
      + (refs.length ? `<div class="card" style="background:var(--navy);color:#fff"><b>Total do dia por criança</b><div class="macro" style="color:#cfd3f5"><span><b style="color:#fff">${Math.round(tot.kcal)}</b> kcal</span><span>proteína <b style="color:#fff">${tot.p.toFixed(1)} g</b></span><span>carboidrato <b style="color:#fff">${tot.c.toFixed(1)} g</b></span><span>gordura <b style="color:#fff">${tot.g.toFixed(1)} g</b></span><span>fibra <b style="color:#fff">${tot.f.toFixed(1)} g</b></span></div></div>` : '<div class="vazio">Nada lançado neste dia.</div>');
  }
  $('#cd').onchange = (e) => { data = e.target.value; carrega(); };
  $('#cl').onclick = async (e) => { const a = e.target.closest('[data-del]'); if (!a) return; e.preventDefault(); const [r, rc] = a.dataset.del.split('|'); try { await q(sb.from('gotas_refeicao_itens').delete().eq('refeicao_id', r).eq('receita_id', rc)); carrega(); } catch (x) { falha(x); } };
  async function refeicao(tipo) {
    const ex = await q(sb.from('gotas_refeicoes').select('id').eq('data', data).eq('tipo', tipo).maybeSingle());
    return ex?.id || (await q(sb.from('gotas_refeicoes').insert({ data, tipo }).select('id').single())).id;
  }
  if (pode) {
    $('#ca').onclick = async () => { try { const id = await refeicao($('#ct').value); await q(sb.from('gotas_refeicao_itens').upsert({ refeicao_id: id, receita_id: $('#cr').value, porcoes: +$('#cp').value || 1 }, { onConflict: 'refeicao_id,receita_id' })); carrega(); toast('Prato adicionado.'); } catch (x) { falha(x); } };
    $('#cc').onclick = async () => {
      try {
        let ant = somaDias(data, -1), refs = [];
        for (let i = 0; i < 7 && !refs.length; i++, ant = somaDias(ant, -1)) refs = await q(sb.from('gotas_refeicoes').select('id,tipo').eq('data', ant));
        if (!refs.length) return toast('Não achei cardápio nos 7 dias anteriores.', true);
        const itens = await q(sb.from('gotas_refeicao_itens').select('refeicao_id,receita_id,porcoes').in('refeicao_id', refs.map((r) => r.id)));
        for (const r of refs) { const id = await refeicao(r.tipo); const its = itens.filter((i) => i.refeicao_id === r.id).map((i) => ({ refeicao_id: id, receita_id: i.receita_id, porcoes: i.porcoes })); if (its.length) await q(sb.from('gotas_refeicao_itens').upsert(its, { onConflict: 'refeicao_id,receita_id' })); }
        carrega(); toast('Cardápio copiado.');
      } catch (x) { falha(x); }
    };
  }
  carrega();
};

// ---------- CADASTROS (genérico) ----------
const SIM = 'bool';
const tagEmail = (r) => ({ sem: ' <span class="tag">sem e-mail</span>', errado: ' <span class="tag no">e-mail errado ou devolvido</span>' }[situacaoEmail(r)] || '');
// os textos do cadastro podem vir do formulário do site ou do Conta Azul: entram na lista sempre escapados
const seguro = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'string' ? esc(v) : v]));
const ENT = {
  criancas: { t: 'gotas_criancas', nome: 'Crianças', ord: 'nome', lin: (r) => [r.nome, `${r.unidade === 'abrigo' ? 'Abrigo' : 'Sede'} · ${idade(r.nascimento)} anos${r.ativo === false ? ' · inativa' : ''}${r.apadrinhavel ? '' : ' · não apadrinhável'}`],
    campos: [['nome', 'Nome completo', 'text', 1], ['nascimento', 'Nascimento', 'date'], ['unidade', 'Unidade', 'sel:sede=Sede,abrigo=Abrigo (não é apadrinhada)', 1], ['escola', 'Escola'], ['serie', 'Série'], ['turno', 'Turno na escola', 'sel:manhã,tarde,integral'],
      ['interesses', 'Do que gosta (aparece para quem vai apadrinhar)', 'area'], ['alergias', 'Alergias', 'area'], ['restricoes_alimentares', 'Restrições alimentares', 'area'], ['saude_obs', 'Saúde (observações)', 'area'], ['apadrinhavel', 'Pode ser apadrinhada', SIM, 0, true], ['ativo', 'Frequenta o Gotas', SIM, 0, true], ['entrada', 'Entrou em', 'date'], ['saida', 'Saiu em', 'date']],
    links: (r) => [[`#/cadastros/apadrinhamentos/crianca_id=${r.id}`, 'Padrinhos desta criança']] },
  familias: { t: 'gotas_familias', nome: 'Famílias', ord: 'nome_referencia', lin: (r) => [r.nome_referencia, [r.bairro, r.telefone].filter(Boolean).join(' · ')],
    campos: [['nome_referencia', 'Nome da família (ex.: Família Silva)', 'text', 1], ['telefone', 'Telefone', 'tel'], ['email', 'E-mail', 'email'], ['endereco', 'Endereço'], ['bairro', 'Bairro'], ['renda_familiar', 'Renda familiar (R$)', 'num'], ['pessoas_na_casa', 'Pessoas na casa', 'num'], ['nis', 'NIS'], ['observacoes', 'Observações', 'area']],
    links: (r) => [[`#/cadastros/familiares/familia_id=${r.id}`, 'Responsáveis e contatos'], [`#/cadastros/criancas/familia_id=${r.id}`, 'Crianças']] },
  familiares: { t: 'gotas_familiares', nome: 'Responsáveis', ord: 'nome', lin: (r) => [r.nome, [r.parentesco, r.telefone, r.responsavel_legal ? 'responsável legal' : '', r.autorizado_buscar ? 'pode buscar' : ''].filter(Boolean).join(' · ')],
    campos: [['familia_id', 'Família', 'fk:gotas_familias:nome_referencia', 1], ['nome', 'Nome', 'text', 1], ['parentesco', 'Parentesco'], ['telefone', 'Telefone', 'tel'], ['documento', 'Documento'], ['responsavel_legal', 'Responsável legal', SIM], ['autorizado_buscar', 'Autorizado a buscar a criança', SIM], ['contato_emergencia', 'Contato de emergência', SIM]] },
  consentimentos: { t: 'gotas_consentimentos', nome: 'Autorizações (LGPD e imagem)', ord: 'registrado_em', desc: true, novoSo: true, lin: (r, x) => [`${x.nomeFk('crianca_id', r.crianca_id)} · ${FIN[r.finalidade]}`, `${r.concedido ? '✔ autorizado' : '✖ não autorizado'}${r.revogado_em ? ' · REVOGADO' : ''} · ${r.responsavel_nome} · ${dataBR(r.data_assinatura || r.registrado_em)}${r.documento_path ? ' · 📎 termo' : ' · sem termo anexado'}`],
    ajuda: 'Cada autorização fica registrada com quem assinou e quem lançou no sistema. Para mudar, lance uma nova (a mais recente vale) ou marque como revogada.',
    campos: [['crianca_id', 'Criança', 'fk:gotas_criancas:nome', 1], ['finalidade', 'Para quê', 'sel:' + Object.entries(FIN).map(([k, v]) => `${k}=${v}`).join(','), 1], ['concedido', 'A família autorizou', SIM, 0, true], ['responsavel_nome', 'Quem assinou (responsável legal)', 'text', 1], ['responsavel_parentesco', 'Parentesco'], ['data_assinatura', 'Data da assinatura', 'date'], ['documento_path', 'Termo assinado (foto ou PDF)', 'file:gotas-termos'], ['revogado_em', 'Revogado em', 'datetime']] },
  doadores: { t: 'gotas_doadores', nome: 'Doadores', ord: 'nome', lin: (r) => [r.nome, `${r.tipo} · ${r.plano || 'sem plano'}${r.valor_mensal ? ' · ' + brl(r.valor_mensal) + '/mês' : ''}${r.forma_pagamento ? ' · ' + (r.forma_pagamento === 'pix' ? 'PIX automático' : 'boleto') : ''}${r.ativo === false ? ' · inativo' : ''}${tagEmail(r)}${r.ca_pessoa_id ? '' : ' <span class="tag">fora do Conta Azul</span>'}`],
    ajuda: 'Nome, e-mail e WhatsApp de quem está no Conta Azul são atualizados sozinhos nos dois sistemas.',
    campos: [['tipo', 'Tipo', 'sel:PF=Pessoa física,PJ=Empresa', 1], ['nome', 'Nome / razão social', 'text', 1], ['documento', 'CPF / CNPJ'], ['email', 'E-mail (recebe os relatórios)', 'email'], ['telefone', 'WhatsApp', 'tel'], ['contato_nome', 'Pessoa de contato (empresa)'], ['conta_azul_nome', 'Nome igual ao do Conta Azul (para casar os pagamentos)'], ['plano', 'Plano', 'sel:amigo=Amigo do Gotas,padrinho=Padrinho/Madrinha,empresa=Empresa Amiga,avulso=Doação avulsa'], ['valor_mensal', 'Valor mensal (R$)', 'num'], ['forma_pagamento', 'Como paga', 'sel:boleto=Boleto (o Conta Azul envia todo mês),pix=PIX (o sistema envia o QR code todo mês)'], ['dia_cobranca', 'Dia do mês do QR code PIX (1 a 28)', 'num'], ['ativo', 'Ativo', SIM, 0, true], ['origem', 'Como chegou']],
    links: (r) => [[`#/cadastros/apadrinhamentos/doador_id=${r.id}`, 'Afilhados'], [`#/cadastros/patrocinios/doador_id=${r.id}`, 'Patrocínios']] },
  apadrinhamentos: { t: 'gotas_apadrinhamentos', nome: 'Apadrinhamentos', ord: 'criado_em', desc: true, lin: (r, x) => [`${x.nomeFk('crianca_id', r.crianca_id)} ← ${x.nomeFk('doador_id', r.doador_id)}`, `${r.valor_mensal ? brl(r.valor_mensal) + '/mês · ' : ''}desde ${dataBR(r.inicio)}${r.fim ? ' até ' + dataBR(r.fim) : ''}`],
    ajuda: 'Uma criança pode ter vários padrinhos. Crianças do abrigo não são apadrinhadas.',
    campos: [['crianca_id', 'Criança', 'fk:gotas_criancas:nome', 1], ['doador_id', 'Padrinho / madrinha', 'fk:gotas_doadores:nome', 1], ['valor_mensal', 'Valor mensal (R$)', 'num'], ['inicio', 'Início', 'date'], ['fim', 'Fim', 'date']] },
  patrocinios: { t: 'gotas_patrocinios', nome: 'Patrocínios de empresas', ord: 'inicio', desc: true, lin: (r, x) => [`${x.nomeFk('doador_id', r.doador_id)} → ${r.alvo === 'sala' ? x.nomeFk('sala_id', r.sala_id) : r.alvo === 'atividade' ? x.nomeFk('atividade_id', r.atividade_id) : 'Gotas (geral)'}`, `${r.descricao || ''}${r.valor ? ' · ' + brl(r.valor) : ''}`],
    ajuda: 'A empresa recebe toda semana o relatório da atividade ou da sala que patrocina (ex.: reforma do ar-condicionado da sala de informática → todas as atividades daquela sala).',
    campos: [['doador_id', 'Empresa / doador', 'fk:gotas_doadores:nome', 1], ['alvo', 'O que patrocina', 'sel:atividade=Uma atividade,sala=Uma sala,geral=O Gotas em geral', 1], ['atividade_id', 'Atividade', 'fk:gotas_atividades:nome'], ['sala_id', 'Sala', 'fk:gotas_salas:nome'], ['descricao', 'Descrição (ex.: reforma dos ar-condicionados)'], ['valor', 'Valor (R$)', 'num'], ['inicio', 'Início', 'date'], ['fim', 'Fim', 'date']] },
  voluntarios: { t: 'gotas_voluntarios', nome: 'Voluntários', ord: 'nome', lin: (r) => [r.nome, `${r.tipo || 'PF'} · ${r.area || ''} · ${r.status || ''}${r.antecedentes_ok ? ' · antecedentes ok' : ''}${r.termo_assinado_em ? ' · termo assinado' : ''}`],
    ajuda: 'Para o voluntário lançar presença e fotos no app, crie também o acesso dele em Equipe.',
    campos: [['tipo', 'Tipo', 'sel:PF=Pessoa física,PJ=Empresa'], ['nome', 'Nome', 'text', 1], ['documento', 'CPF / CNPJ'], ['email', 'E-mail', 'email'], ['telefone', 'WhatsApp', 'tel'], ['area', 'Área'], ['disponibilidade', 'Disponibilidade'], ['mensagem', 'Observações', 'area'], ['status', 'Situação', 'sel:novo=Novo,em_analise=Em análise,aprovado=Aprovado,inativo=Inativo'], ['antecedentes_ok', 'Atestado de antecedentes conferido', SIM], ['termo_assinado_em', 'Termo de voluntariado assinado em', 'date']] },
  vagas: { t: 'gotas_vagas', nome: 'Vagas de voluntariado (site)', ord: 'ordem', lin: (r) => [`${r.emoji || ''} ${r.titulo}`, `${r.aberta ? 'aberta' : 'fechada'}${r.urgente ? ' · urgente' : ''}`], ajuda: 'O que estiver como aberta aparece na hora no site e o assistente do site também passa a falar dela.',
    campos: [['titulo', 'Título', 'text', 1], ['descricao', 'Descrição', 'area'], ['emoji', 'Emoji'], ['urgente', 'Urgente', SIM], ['aberta', 'Aberta (aparece no site)', SIM, 0, true], ['ordem', 'Ordem', 'num']] },
  atividades: { t: 'gotas_atividades', nome: 'Atividades', ord: 'nome', lin: (r, x) => [r.nome, `${x.nomeFk('sala_id', r.sala_id) || 'sem sala'}${r.ativa === false ? ' · inativa' : ''}`],
    campos: [['nome', 'Nome', 'text', 1], ['descricao', 'Descrição', 'area'], ['cor', 'Cor', 'color'], ['sala_id', 'Sala', 'fk:gotas_salas:nome'], ['ativa', 'Ativa', SIM, 0, true]],
    links: (r) => [[`#/cadastros/responsaveis/atividade_id=${r.id}`, 'Professores e voluntários responsáveis']] },
  responsaveis: { t: 'gotas_atividade_responsaveis', nome: 'Responsáveis por atividade', pk: ['atividade_id', 'perfil_id'], ord: 'atividade_id', lin: (r, x) => [x.nomeFk('perfil_id', r.perfil_id), x.nomeFk('atividade_id', r.atividade_id)],
    campos: [['atividade_id', 'Atividade', 'fk:gotas_atividades:nome', 1], ['perfil_id', 'Pessoa da equipe', 'fk:gotas_perfis:nome', 1]] },
  salas: { t: 'gotas_salas', nome: 'Salas', ord: 'nome', lin: (r) => [r.nome, ''], campos: [['nome', 'Nome', 'text', 1]] },
  alimentos: { t: 'gotas_alimentos', nome: 'Alimentos (por 100 g)', ord: 'nome', lin: (r) => [r.nome, `${r.kcal} kcal · P ${r.proteina_g} · C ${r.carboidrato_g} · G ${r.gordura_g} · F ${r.fibra_g}`], ajuda: 'Valores por 100 g, da Tabela TACO (Unicamp). A nutricionista deve conferir.',
    campos: [['nome', 'Alimento', 'text', 1], ['kcal', 'kcal', 'num'], ['proteina_g', 'Proteína (g)', 'num'], ['carboidrato_g', 'Carboidrato (g)', 'num'], ['gordura_g', 'Gordura (g)', 'num'], ['fibra_g', 'Fibra (g)', 'num'], ['fonte', 'Fonte']] },
  receitas: { t: 'gotas_receitas', nome: 'Pratos', ord: 'nome', lin: (r) => [r.nome, r.obs || ''], campos: [['nome', 'Nome do prato', 'text', 1], ['obs', 'Observações', 'area']],
    links: (r) => [[`#/cadastros/ingredientes/receita_id=${r.id}`, 'Ingredientes por porção']] },
  ingredientes: { t: 'gotas_receita_itens', nome: 'Ingredientes por porção', pk: ['receita_id', 'alimento_id'], ord: 'receita_id', lin: (r, x) => [`${x.nomeFk('alimento_id', r.alimento_id)} · ${r.gramas_por_porcao} g`, x.nomeFk('receita_id', r.receita_id)],
    campos: [['receita_id', 'Prato', 'fk:gotas_receitas:nome', 1], ['alimento_id', 'Alimento', 'fk:gotas_alimentos:nome', 1], ['gramas_por_porcao', 'Gramas por porção', 'num', 1]] },
  equipe: { t: 'gotas_perfis', nome: 'Equipe e acessos', ord: 'nome', especial: true },
};
const GRUPOS = [['Crianças e famílias', ['criancas', 'familias', 'familiares']], ['Doadores', ['doadores', 'apadrinhamentos', 'patrocinios']], ['Voluntariado', ['voluntarios', 'vagas']], ['Atividades', ['atividades', 'responsaveis', 'salas']], ['Alimentação', ['alimentos', 'receitas', 'ingredientes']], ['Acessos', ['equipe']]];

async function opcoesFk(spec) { const [, t, c] = spec.split(':'); return lista(t, `id,${c}`, c); }
async function auxFk(e) {
  const m = {};
  for (const [k, , tipo] of e.campos) if (String(tipo).startsWith('fk:')) m[k] = Object.fromEntries((await opcoesFk(tipo)).map((o) => [o.id, o[tipo.split(':')[2]]]));
  return { nomeFk: (k, id) => esc(m[k]?.[id] ?? '') };
}
TELAS.cadastros = async (main, [ent, arg, aba]) => {
  if (!ent || !ENT[ent]) {
    main.innerHTML = `<h1>Cadastros</h1><p class="sub">Tudo o que a equipe de gestão mantém.</p>` + GRUPOS.map(([g, es]) => `<h2>${g}</h2><div class="lista">${es.map((k) => `<a class="item" href="#/cadastros/${k}" style="text-decoration:none;color:inherit"><div class="t"><b>${ENT[k].nome}</b></div><span>›</span></a>`).join('')}</div>`).join('');
    return;
  }
  const e = ENT[ent];
  if (e.especial) return telaEquipe(main);
  if (ent === 'criancas' && arg && (arg.startsWith('id=') || arg === 'novo')) return fichaCrianca(main, arg === 'novo' ? null : arg.slice(3), aba);
  if (arg && arg.startsWith('id=')) return formEnt(main, ent, arg.slice(3));
  if (arg === 'novo' || (arg && arg.startsWith('novo&'))) return formEnt(main, ent, null, Object.fromEntries(new URLSearchParams(arg.slice(5))));
  const filtro = arg && arg.includes('=') ? Object.fromEntries([arg.split('=')]) : null;
  const pk = e.pk || ['id'];
  const busca = () => { let p = sb.from(e.t).select('*').order(e.ord, { ascending: !e.desc }); for (const k of pk) p = p.order(k); for (const [k, v] of Object.entries(filtro || {})) p = p.eq(k, v); return p; };
  const [rows, x] = await Promise.all([todas(busca), auxFk(e)]);
  const grupos = FILTROS[ent] || [], chave = 'gotas-filtro-' + ent;
  let est = {}; try { est = JSON.parse(sessionStorage.getItem(chave)) || {}; } catch { /* começa sem filtro */ }
  let marc = validos(grupos, est.marc), aberto = !!est.aberto;
  const linhas = rows.map((r) => { const l = e.lin(seguro(r), x); return { r, l, txt: [l[0], l[1], esc(r.email || '')].join(' ').replace(/<[^>]*>/g, ' ').toLowerCase() }; });
  main.innerHTML = `<a class="voltar" href="#/cadastros">‹ Cadastros</a><h1>${e.nome}</h1><p class="sub">${e.ajuda || ''}</p>
  <div class="ferr"><input id="cb" type="search" aria-label="Buscar" placeholder="Buscar por nome" value="${esc(est.txt || '')}">
    ${grupos.length ? '<button type="button" class="btn sec" id="cf" aria-controls="cp"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filtros<span class="n" id="cn"></span></button>' : ''}
    <a class="btn" href="#/cadastros/${ent}/novo${filtro ? '&' + new URLSearchParams(filtro) : ''}">+ Novo</a></div>
  ${grupos.length ? `<div class="painel" id="cp"><div><div class="card">${grupos.map(([g, t, ops]) => `<div class="grupo" role="group" aria-label="${t}"><b>${t}</b><div class="chips">${ops.map(([v, l]) => `<button type="button" class="chip" data-g="${g}" data-v="${v}">${l} <i></i></button>`).join('')}</div></div>`).join('')}</div></div></div>` : ''}
  ${filtro ? `<p class="sub">Mostrando só os ligados ao registro anterior. <a href="#/cadastros/${ent}">Ver todos</a></p>` : ''}
  <div class="resumo"><span id="cr" role="status"></span><span class="chips" id="ca"></span></div><div class="lista" id="cl"></div>`;
  const desenha = () => {
    const bruto = $('#cb').value, t = esc(bruto.trim().toLowerCase()), base = linhas.filter((o) => !t || o.txt.includes(t));
    const vis = base.filter((o) => passa(grupos, marc, o.r)), n = Object.values(marc).reduce((s, v) => s + v.length, 0);
    try { sessionStorage.setItem(chave, JSON.stringify({ marc, aberto, txt: bruto })); } catch { /* sem armazenamento: só não lembra */ }
    $('#cl').innerHTML = vis.map(({ r, l }) =>
      `<a class="item" style="text-decoration:none;color:inherit" href="#/cadastros/${ent}/id=${encodeURIComponent(pk.map((k) => r[k]).join('|'))}"><div class="t"><b>${l[0]}</b><span>${l[1]}</span></div><span>›</span></a>`).join('') || `<div class="vazio">${rows.length ? 'Nenhum cadastro com esses filtros.' : 'Nada cadastrado.'}</div>`;
    $('#cr').textContent = vis.length === rows.length ? `${rows.length} ${rows.length === 1 ? 'cadastro' : 'cadastros'}` : `${vis.length} de ${rows.length}`;
    if (!grupos.length) return;
    const cont = contar(grupos, marc, base.map((o) => o.r));
    main.querySelectorAll('#cp .chip').forEach((b) => { const on = !!marc[b.dataset.g]?.includes(b.dataset.v), c = cont[b.dataset.g][b.dataset.v]; b.classList.toggle('on', on); b.classList.toggle('zero', !c && !on); b.setAttribute('aria-pressed', on); b.querySelector('i').textContent = c; });
    $('#ca').innerHTML = n ? grupos.flatMap(([g, t2, ops]) => ops.filter(([v]) => marc[g]?.includes(v)).map(([v, l]) => `<button type="button" class="chip on" data-g="${g}" data-v="${v}" aria-label="Tirar filtro ${t2}: ${l}">${l} ×</button>`)).join('') + '<button type="button" class="chip" data-limpa>Limpar</button>' : '';
    $('#cn').textContent = n || ''; $('#cf').setAttribute('aria-expanded', aberto); $('#cf').classList.toggle('on', aberto); $('#cp').classList.toggle('aberto', aberto); $('#cp').inert = !aberto;
  };
  const clique = (ev) => {
    const b = ev.target.closest('.chip'); if (!b) return;
    if ('limpa' in b.dataset) marc = {};
    else { const { g, v } = b.dataset, a = marc[g] || []; marc = validos(grupos, { ...marc, [g]: a.includes(v) ? a.filter((y) => y !== v) : [...a, v] }); }
    desenha();
  };
  if (grupos.length) { $('#cf').onclick = () => { aberto = !aberto; desenha(); }; $('#cp').onclick = clique; $('#ca').onclick = clique; }
  $('#cb').oninput = desenha; desenha();
};
async function formEnt(main, ent, id, pre = {}, emb = false) {
  const e = ENT[ent], pk = e.pk || ['id'];
  let r = { ...pre };
  if (id) { let p = sb.from(e.t).select('*'); id.split('|').forEach((v, i) => { p = p.eq(pk[i], v); }); r = await q(p.single()); }
  else for (const [k, , tipo, , def] of e.campos) if (def !== undefined && r[k] === undefined) r[k] = def;
  const opts = {};
  for (const [k, , tipo] of e.campos) if (String(tipo).startsWith('fk:')) opts[k] = await opcoesFk(tipo);
  const campo = ([k, rot, tipo = 'text', obrig]) => {
    const v = r[k] ?? '', req = obrig ? ' required' : '';
    if (tipo === SIM) return `<label class="chk"><input type="checkbox" name="${k}" ${r[k] ? 'checked' : ''}> ${rot}</label>`;
    if (tipo === 'area') return `<label class="f">${rot}<textarea name="${k}"${req}>${esc(v)}</textarea></label>`;
    if (tipo.startsWith('sel:')) return `<label class="f">${rot}<select name="${k}"${req}><option value=""></option>${tipo.slice(4).split(',').map((o) => { const [a, b] = o.split('='); return `<option value="${esc(a)}" ${String(v) === a ? 'selected' : ''}>${esc(b || a)}</option>`; }).join('')}</select></label>`;
    if (tipo.startsWith('fk:')) { const c = tipo.split(':')[2]; return `<label class="f">${rot}<select name="${k}"${req}><option value=""></option>${opts[k].map((o) => `<option value="${o.id}" ${v === o.id ? 'selected' : ''}>${esc(o[c])}</option>`).join('')}</select></label>`; }
    if (tipo.startsWith('file:')) return `<label class="f">${rot}<input type="file" name="${k}" accept="image/*,application/pdf">${v ? `<span class="sub" style="display:block;margin-top:4px">Já anexado. <a href="#" data-ver="${esc(v)}" data-b="${tipo.slice(5)}">ver termo</a></span>` : ''}</label>`;
    const ty = { num: 'number" step="any', date: 'date', datetime: 'datetime-local', email: 'email', tel: 'tel', color: 'color' }[tipo] || 'text';
    const val = tipo === 'datetime' && v ? String(v).slice(0, 16) : v;
    return `<label class="f">${rot}<input type="${ty}" name="${k}" value="${esc(val)}"${req}></label>`;
  };
  const voltar = `#/cadastros/${ent}`;
  main.innerHTML = `${emb ? '' : `<a class="voltar" href="${voltar}">‹ ${e.nome}</a><h1>${id ? 'Editar' : 'Novo'}</h1>${e.ajuda ? `<p class="sub">${e.ajuda}</p>` : ''}`}
  ${ent === 'doadores' && id && situacaoEmail(r) === 'errado' ? `<div class="card" role="alert" style="border-color:#f3c6cc"><b>E-mail errado ou devolvido.</b> As mensagens para ${esc(r.email)} não chegam. Corrija abaixo e salve.</div>` : ''}
  <form class="card" id="fe">${e.campos.map(campo).join('')}<div class="acoes"><button class="btn ok">Salvar</button>${id && !e.novoSo ? '<button type="button" class="btn del" id="fx">Excluir</button>' : ''}</div></form>
  ${id && e.links ? `<div class="acoes">${e.links(r).map(([h, l]) => `<a class="btn sec" href="${h}">${l}</a>`).join('')}</div>` : ''}`;
  $('#fe').onclick = async (ev) => { const a = ev.target.closest('[data-ver]'); if (!a) return; ev.preventDefault(); try { const u = await q(sb.storage.from(a.dataset.b).createSignedUrl(a.dataset.ver, 300)); window.open(u.signedUrl, '_blank'); } catch (x) { falha(x); } };
  $('#fe').onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target, o = {};
    for (const [k, , tipo = 'text'] of e.campos) {
      const el = f.elements[k];
      if (tipo === SIM) o[k] = el.checked;
      else if (tipo.startsWith('file:')) { if (el.files[0]) { const file = el.files[0], path = `${f.elements.crianca_id?.value || 'geral'}/${uuid()}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`; try { await q(sb.storage.from(tipo.slice(5)).upload(path, file)); o[k] = path; } catch (x) { return falha(x); } } }
      else if (tipo === 'num') o[k] = el.value === '' ? null : Number(el.value);
      else if (tipo === 'datetime') o[k] = el.value ? new Date(el.value).toISOString() : null;
      else o[k] = el.value.trim() === '' ? null : el.value.trim();
    }
    try {
      if (id) { let p = sb.from(e.t).update(o); id.split('|').forEach((v, i) => { p = p.eq(pk[i], v); }); await q(p); }
      let novoId = null;
      if (id) { /* atualizado acima */ } else if (emb) novoId = (await q(sb.from(e.t).insert(o).select('id').single())).id; else await q(sb.from(e.t).insert(o));
      limpaCache(); toast('Salvo.');
      if (emb) { if (novoId) location.hash = `#/cadastros/criancas/id=${novoId}/familia`; else rota(); } else location.hash = voltar;
    } catch (x) { falha(x); }
  };
  if ($('#fx')) $('#fx').onclick = async () => {
    if (!confirm('Excluir este registro? Não dá para desfazer.')) return;
    try { let p = sb.from(e.t).delete(); id.split('|').forEach((v, i) => { p = p.eq(pk[i], v); }); await q(p); limpaCache(); toast('Excluído.'); location.hash = voltar; } catch (x) { falha(x); }
  };
}
async function chamaFn(nome, body) {
  const { data, error } = await sb.functions.invoke(nome, { body });
  if (error) { let m = error.message; try { m = (await error.context.json()).erro || m; } catch (_) { /* */ } throw new Error(m); }
  if (data && data.ok === false) throw new Error(data.erro);
  return data;
}
async function telaEquipe(main) {
  const [ps, mods] = await Promise.all([q(sb.from('gotas_perfis').select('id,nome,email,papel,telefone,ativo,user_id,modelo_id,trocar_senha').order('nome')), q(sb.from('gotas_modelos_acesso').select('*').order('nome')).catch(() => [])]);
  const opPapeis = (sel, semDoador) => Object.entries(PAPEL).filter(([k]) => !semDoador || !k.startsWith('doador')).map(([k, v]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${v}</option>`).join('') + mods.map((m) => `<option value="m:${m.id}" ${sel === 'm:' + m.id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('');
  const master = eh('master');
  main.innerHTML = `<a class="voltar" href="#/cadastros">‹ Cadastros</a><h1>Equipe e acessos</h1><p class="sub">Quem entra no app e o que cada um pode fazer. Só o master cria acessos e troca senhas.</p>
  <div class="lista">${ps.map((p) => `<div class="item" style="cursor:default" data-id="${p.id}"><div class="t"><b>${esc(p.nome)}</b><span>${esc(p.email)} · ${esc(mods.find((m) => m.id === p.modelo_id)?.nome || PAPEL[p.papel])}${p.ativo ? '' : ' · <span class="tag no">desativado</span>'}${p.trocar_senha ? ' · <span class="tag wa">ainda não criou a senha</span>' : ''}</span></div>
   ${master ? `<select data-papel style="padding:6px;border-radius:10px;border:1px solid var(--line)">${opPapeis(p.modelo_id ? 'm:' + p.modelo_id : p.papel)}</select><button class="btn sec peq" data-senha>Nova senha</button><button class="btn ${p.ativo ? 'del' : 'sec'} peq" data-at="${p.ativo ? 'desativar' : 'ativar'}">${p.ativo ? 'Desativar' : 'Ativar'}</button>` : ''}</div>`).join('')}</div>
  ${master ? `<h2>Novo acesso</h2><form class="card" id="na"><div class="row"><label class="f">Nome<input name="nome" required></label><label class="f">E-mail<input name="email" type="email" required></label></div>
  <div class="row"><label class="f">Papel<select name="papel">${opPapeis('professor', true)}</select></label><label class="f">WhatsApp<input name="telefone" type="tel"></label></div>
  <label class="f">Senha provisória (mín. 8). Vai por e-mail para a pessoa, que cria a dela no primeiro acesso<input name="senha" type="text" minlength="8" required autocomplete="off"></label>
  <p class="sub"><b>Professor e voluntário:</b> presença, atividades, fotos e cardápio. <b>Moderador:</b> também aprova fotos e cuida dos cadastros. <b>Funcionário:</b> cadastros e financeiro. <b>Master:</b> tudo, inclusive acessos.</p>
  <button class="btn ok">Criar acesso</button></form>
  <h2>Perfis de acesso (papéis)</h2><p class="sub">Crie perfis com nome próprio (ex.: Nutricionista, Fotógrafo) escolhendo em quais telas do app ele entra. Eles aparecem na lista de papéis acima.</p>
  <div class="lista">${mods.map((m) => `<div class="item" style="cursor:default" data-mid="${m.id}"><div class="t"><b>${esc(m.nome)}</b><span>Base: ${PAPEL[m.base]} · telas: ${m.abas.map((k) => ABAS.find((a) => a[0] === k)?.[1] || k).join(', ') || 'só Início e Minha conta'}</span></div><button class="btn del peq" data-mx>Excluir</button></div>`).join('') || '<div class="vazio">Nenhum perfil próprio ainda.</div>'}</div>
  <form class="card" id="nm"><label class="f">Nome do perfil<input name="nome" required></label>
  <label class="f">Nível de acesso aos dados (define o que ele pode ler e gravar)<select name="base"><option value="voluntario">Voluntário(a): lança presença, atividades e fotos</option><option value="professor">Professor(a): igual ao voluntário, nas suas atividades</option><option value="funcionario">Funcionário(a): cadastros e financeiro</option><option value="moderador">Moderador(a): cadastros e aprovação de fotos</option></select></label>
  <div class="f">Telas que ele vê (Início e Minha conta sempre aparecem)${ABAS.filter((a) => !['inicio', 'conta'].includes(a[0])).map((a) => `<label class="chk"><input type="checkbox" data-aba="${a[0]}"> ${a[1]}</label>`).join('')}</div>
  <p class="sub">O nível escolhido limita de verdade o que a pessoa acessa; as telas marcadas só reduzem o que ela enxerga dentro desse limite.</p><button class="btn ok">Criar perfil</button></form>` : ''}`;
  if (!master) return;
  $('#na').onsubmit = async (ev) => { ev.preventDefault(); const f = ev.target; try { const r = await chamaFn('gotas-admin', { acao: 'criar', nome: f.nome.value, email: f.email.value, papel: (mods.find((m) => 'm:' + m.id === f.papel.value)?.base) || f.papel.value, telefone: f.telefone.value || null, senha: f.senha.value }); if (f.papel.value.startsWith('m:')) await q(sb.from('gotas_perfis').update({ modelo_id: f.papel.value.slice(2) }).eq('email', f.email.value.trim().toLowerCase())); toast(r.email_enviado ? 'Acesso criado. A pessoa recebeu um e-mail com as instruções.' : 'Acesso criado, mas o e-mail não saiu (' + (r.email_erro || 'erro') + '). Passe o e-mail e a senha provisória para ela.', !r.email_enviado); limpaCache(); rota(); } catch (x) { falha(x); } };
  $('#nm').onsubmit = async (ev) => { ev.preventDefault(); const f = ev.target; try { await q(sb.from('gotas_modelos_acesso').insert({ nome: f.nome.value.trim(), base: f.base.value, abas: [...f.querySelectorAll('[data-aba]:checked')].map((o) => o.dataset.aba) })); toast('Perfil criado.'); rota(); } catch (x) { falha(x); } };
  document.querySelectorAll('[data-mx]').forEach((b) => { b.onclick = async () => { if (!confirm('Excluir este perfil? Quem o usa volta ao nível de acesso base.')) return; try { await q(sb.from('gotas_modelos_acesso').delete().eq('id', b.closest('[data-mid]').dataset.mid)); rota(); } catch (x) { falha(x); } }; });
  main.querySelector('.lista').onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const id = b.closest('[data-id]').dataset.id;
    try {
      if ('senha' in b.dataset) { const pp = ps.find((x) => x.id === id), eu = pp.id === EU.id; const s = prompt(eu ? 'Sua nova senha (mínimo 8 caracteres):' : `Nova senha provisória para ${pp.nome} (mínimo 8 caracteres). Ela vai por e-mail para ${pp.email}, que cria a própria senha ao entrar:`); if (!s) return; const r = await chamaFn('gotas-admin', { acao: 'senha', perfil_id: id, senha: s, boas_vindas: !!pp.trocar_senha }); toast(eu ? 'Senha trocada.' : r.email_enviado ? `Senha provisória enviada por e-mail para ${pp.email}.` : 'Senha trocada, mas o e-mail não saiu (' + (r.email_erro || 'erro') + '). Passe a senha para a pessoa.', !eu && !r.email_enviado); rota(); }
      if (b.dataset.at) { if (!confirm(`${b.dataset.at === 'desativar' ? 'Desativar' : 'Ativar'} este acesso?`)) return; await chamaFn('gotas-admin', { acao: b.dataset.at, perfil_id: id }); toast('Feito.'); rota(); }
    } catch (x) { falha(x); }
  };
  main.querySelector('.lista').onchange = async (ev) => { if (!('papel' in ev.target.dataset)) return; try { const v = ev.target.value, m = mods.find((x) => 'm:' + x.id === v); await q(sb.from('gotas_perfis').update({ papel: m ? m.base : v, modelo_id: m ? m.id : null }).eq('id', ev.target.closest('[data-id]').dataset.id)); toast('Papel alterado.'); } catch (x) { falha(x); } };
}

// ---------- SITE (cadastros, conversas, acessos) ----------
TELAS.site = async (main, [aba = 'cadastros']) => {
  main.innerHTML = `<h1>Site</h1><p class="sub">O que chega pelo site: cadastros de voluntários e doadores, perguntas ao assistente e visitas.</p>
  <div class="acoes" style="margin-bottom:14px">${[['cadastros', 'Cadastros'], ['conversas', 'Conversas do assistente'], ['visitas', 'Visitas']].map(([k, l]) => `<a class="btn peq ${k === aba ? '' : 'sec'}" href="#/site/${k}">${l}</a>`).join('')}</div><div id="sv"></div>`;
  const sv = $('#sv');
  if (aba === 'cadastros') {
    const cs = await q(sb.from('gotas_cadastros_site').select('*').order('criado_em', { ascending: false }).limit(200));
    sv.innerHTML = `<div class="lista">${cs.map((c) => `<div class="item" style="cursor:default;flex-wrap:wrap" data-id="${c.id}"><div class="t"><b>${esc(c.nome)} <span class="tag ${c.status === 'novo' ? 'wa' : c.status === 'convertido' ? 'ok' : ''}">${c.status}</span></b>
      <span>${c.tipo === 'doador' ? (c.valor ? `<b>Quer doar ${brl(c.valor)}${c.recorrencia === 'unica' ? ' (uma vez)' : '/mês'}</b> por ${c.forma === 'pix' ? 'PIX' : 'boleto'}` : 'Quer doar') : 'Quer ser voluntário'} (${c.pessoa})${c.empresa ? ' · ' + esc(c.empresa) : ''}${c.documento ? ' · doc ' + esc(c.documento) : ''} · ${esc(c.interesse || '')} · ${dataHora(c.criado_em)}<br>${esc(c.email)}${c.telefone ? ' · ' + esc(c.telefone) : ''}${c.mensagem ? '<br>“' + esc(c.mensagem) + '”' : ''}</span></div>
      ${c.status === 'novo' ? `<div class="acoes"><button class="btn ok peq" data-conv>${c.tipo === 'doador' ? 'Cadastrar como doador' : 'Cadastrar como voluntário'}</button><button class="btn sec peq" data-desc>Descartar</button>${c.telefone ? `<a class="btn sec peq" target="_blank" href="https://wa.me/55${esc(String(c.telefone).replace(/\D/g, '').replace(/^55/, ''))}">WhatsApp</a>` : ''}</div>` : ''}</div>`).join('') || '<div class="vazio">Nenhum cadastro ainda.</div>'}</div>`;
    sv.onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const c = cs.find((x) => x.id === b.closest('[data-id]').dataset.id);
      try {
        if ('desc' in b.dataset) { await q(sb.from('gotas_cadastros_site').update({ status: 'descartado' }).eq('id', c.id)); return rota(); }
        if (c.tipo === 'doador') {
          const ap = c.plano ? c.plano === 'padrinho' : /^Apadrinhar/.test(c.interesse || ''), em = c.plano ? c.plano === 'empresa' : /Empresa/.test(c.interesse || '') || c.pessoa === 'PJ';
          const v = (c.interesse || '').match(/R\$\s*([\d.]+)/), valor = c.valor ?? (v ? Number(v[1].replace('.', '')) : null);
          const [d] = await q(sb.from('gotas_doadores').insert({ tipo: c.pessoa, nome: c.empresa || c.nome, contato_nome: c.empresa ? c.nome : null, documento: c.documento || null, email: c.email, telefone: c.telefone, plano: ap ? 'padrinho' : em ? 'empresa' : 'amigo', valor_mensal: c.recorrencia === 'unica' ? null : valor, origem: 'site: ' + (c.interesse || ''), aceite_lgpd_em: c.criado_em, recorrencia: c.recorrencia === 'unica' ? 'unica' : 'mensal', valor_cobranca: valor, forma_pagamento: c.forma === 'pix' ? 'pix' : 'boleto', dia_cobranca: Math.min(28, Number(hoje().slice(8, 10))) }).select('id'));
          let ligado = false;
          if (ap && c.crianca_ref) {
            const cr = (await q(sb.from('gotas_criancas').select('id').eq('ativo', true))).find((x) => x.id.startsWith(c.crianca_ref));
            if (cr) { await q(sb.from('gotas_apadrinhamentos').insert({ doador_id: d.id, crianca_id: cr.id, valor_mensal: valor, inicio: hoje() })); ligado = true; }
          }
          let cob = '';
          if (valor >= 5 && eh('master', 'funcionario')) { // cobrança no Conta Azul (boleto); em modo teste só simula
            try { const r = await chamaFn('gotas-contaazul', { acao: 'cobrar_doador', doador_id: d.id }); cob = r.simulado ? ` Cobrança simulada (modo teste): ${r.parcelas} parcela(s) a partir de ${dataBR(r.primeiro_vencimento)}.` : ` Cobrança criada no Conta Azul: ${r.parcelas} parcela(s), ${r.boletos} boleto(s) gerado(s).`; }
            catch (x) { cob = ' Boleto não gerado: ' + x.message; }
          }
          toast((ligado ? 'Doador cadastrado e apadrinhamento criado.' : ap ? 'Doador cadastrado. Agora crie o apadrinhamento com a criança escolhida.' : 'Doador cadastrado.') + (cob || ' Emita o boleto no Conta Azul.'));
        } else {
          await q(sb.from('gotas_voluntarios').insert({ tipo: c.pessoa, nome: c.nome, email: c.email, telefone: c.telefone, area: c.interesse, mensagem: c.mensagem, status: 'em_analise', origem: 'site' }));
          toast('Voluntário cadastrado (em análise).');
        }
        await q(sb.from('gotas_cadastros_site').update({ status: 'convertido' }).eq('id', c.id)); limpaCache(); rota();
      } catch (x) { falha(x); }
    };
  } else if (aba === 'conversas') {
    const ms = await q(sb.from('gotas_chat_mensagens').select('vid,papel,conteudo,criado_em').order('criado_em', { ascending: false }).limit(400));
    const conv = {}; ms.slice().reverse().forEach((m) => (conv[m.vid] ||= []).push(m));
    const ks = Object.keys(conv).sort((a, b) => conv[b].at(-1).criado_em.localeCompare(conv[a].at(-1).criado_em));
    sv.innerHTML = ks.map((k) => `<div class="card"><div class="sub" style="margin-bottom:8px">${dataHora(conv[k][0].criado_em)} · ${conv[k].filter((m) => m.papel === 'user').length} perguntas</div>${conv[k].map((m) => `<p style="margin:6px 0;${m.papel === 'user' ? 'font-weight:600' : 'color:var(--muted);font-size:14px'}">${m.papel === 'user' ? '🙋 ' : '🤖 '}${esc(m.conteudo)}</p>`).join('')}</div>`).join('') || '<div class="vazio">Ninguém conversou com o assistente ainda.</div>';
  } else {
    const desde = new Date(Date.now() - 30 * 864e5).toISOString();
    const vs = await q(sb.from('gotas_visitas').select('visitante,criado_em,origem,aparelho,duracao_s,rolagem,secoes,cliques').gte('criado_em', desde).limit(5000));
    const pessoas = new Set(vs.map((v) => v.visitante)).size, d7 = vs.filter((v) => Date.parse(v.criado_em) > Date.now() - 7 * 864e5).length;
    const soma = (f) => vs.reduce((m, v) => { for (const [k, n] of Object.entries(v[f] || {})) m[k] = (m[k] || 0) + Number(n); return m; }, {});
    const sec = soma('secoes'), cl = soma('cliques'), org = {};
    vs.forEach((v) => { let o = 'direto'; try { if (v.origem) o = new URL(v.origem).hostname.replace(/^www\./, ''); } catch (_) { /* */ } org[o] = (org[o] || 0) + 1; });
    const top = (m, fmt) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `<tr><td>${esc(k)}</td><td style="text-align:right">${fmt ? fmt(n) : n}</td></tr>`).join('') || '<tr><td colspan="2">—</td></tr>';
    const NOMES_CL = { doe_agora: 'Doe agora', whatsapp: 'WhatsApp', cadastro: 'Cadastro enviado', apadrinhar: 'Quero apadrinhar (criança)', chat: 'Abriu o assistente', menu: 'Menu', email: 'E-mail' };
    sv.innerHTML = `<div class="grid"><div class="kpi"><b>${vs.length}</b><span>visitas em 30 dias</span></div><div class="kpi"><b>${pessoas}</b><span>pessoas diferentes</span></div><div class="kpi"><b>${d7}</b><span>visitas em 7 dias</span></div>
      <div class="kpi"><b>${vs.length ? Math.round(vs.reduce((s, v) => s + v.duracao_s, 0) / vs.length) : 0}s</b><span>tempo médio</span></div><div class="kpi"><b>${vs.length ? Math.round(100 * vs.filter((v) => v.aparelho === 'celular').length / vs.length) : 0}%</b><span>pelo celular</span></div></div>
      <div class="row" style="align-items:flex-start;margin-top:14px"><div><h2>Seções mais vistas</h2><div class="rolar"><table class="t">${top(sec, (n) => Math.round(n / 1000) + ' s')}</table></div></div>
      <div><h2>Cliques</h2><div class="rolar"><table class="t">${top(Object.fromEntries(Object.entries(cl).map(([k, v]) => [NOMES_CL[k] || k, v])))}</table></div></div><div><h2>De onde vieram</h2><div class="rolar"><table class="t">${top(org)}</table></div></div></div>`;
  }
};

// ---------- FINANCEIRO ----------
const MAPA = {
  doadores: [['nome', 'Nome', 1, /^nome|raz[aã]o|cliente/i], ['email', 'E-mail', 0, /e-?mail/i], ['documento', 'CPF/CNPJ', 0, /cpf|cnpj|documento/i], ['telefone', 'Telefone', 0, /telefone|celular|fone/i], ['tipo', 'Tipo de pessoa (PF/PJ)', 0, /tipo.*pessoa|^tipo$/i], ['valor', 'Valor da doação', 0, /valor/i], ['dia', 'Dia da cobrança', 0, /^dia|vencimento/i], ['id', 'Código no Conta Azul', 0, /^id$|c[oó]digo|ca_pessoa/i]],
  despesas: [['data', 'Data', 1, /data.*(pag|venc|compet)|^data$/i], ['valor', 'Valor', 1, /valor|total/i], ['descricao', 'Descrição', 0, /descri|hist/i], ['categoria', 'Categoria', 0, /categ/i], ['centro_custo', 'Centro de custo', 0, /centro/i], ['fornecedor', 'Fornecedor', 0, /fornec|cliente|contato|nome/i], ['id', 'Identificador (se houver)', 0, /^(id|c[oó]d|identif|n[uú]mero)/i]],
  recebimentos: [['data_pagamento', 'Data do pagamento', 1, /data.*(pag|baixa|receb|cr[eé]d)|^data$/i], ['valor', 'Valor pago', 1, /valor.*(pago|receb)|valor|total/i], ['pagador_nome', 'Nome do pagador', 1, /cliente|pagador|sacado|nome|contato/i], ['pagador_documento', 'CPF/CNPJ', 0, /cpf|cnpj|documento/i], ['pagador_email', 'E-mail', 0, /e-?mail/i], ['descricao', 'Descrição', 0, /descri|hist/i], ['id', 'Nosso número / identificador', 0, /nosso|^(id|c[oó]d|identif|n[uú]mero)/i]],
};
// Importa o cadastro de clientes exportado do Conta Azul para Doadores. Não repete quem já existe (mesmo e-mail, CPF/CNPJ ou código).
async function importaDoadores(linhas, m) {
  const g = (l, k) => (m[k] === '' || m[k] === undefined ? '' : String(l[m[k]] ?? '').trim());
  const dig = (v) => v.replace(/\D/g, '');
  const ex = await q(sb.from('gotas_doadores').select('email,documento,ca_pessoa_id'));
  const emails = new Set(ex.map((d) => (d.email || '').toLowerCase()).filter(Boolean)), docs = new Set(ex.map((d) => dig(d.documento || '')).filter(Boolean)), ids = new Set(ex.map((d) => d.ca_pessoa_id).filter(Boolean));
  const novos = []; let rep = 0;
  for (const l of linhas) {
    const nome = g(l, 'nome'); if (!nome) continue;
    const email = (g(l, 'email').match(/[^\s,;]+@[^\s,;]+/) || [''])[0].toLowerCase(), doc = dig(g(l, 'documento')), id = g(l, 'id');
    if ((email && emails.has(email)) || (doc && docs.has(doc)) || (id && ids.has(id))) { rep++; continue; }
    const t = g(l, 'tipo'), pj = /^pj|jur/i.test(t) || doc.length === 14, v = numBR(g(l, 'valor')), dia = parseInt(g(l, 'dia').replace(/^.*?(\d{1,2})\D.*$/, '$1'), 10);
    novos.push({ tipo: pj ? 'PJ' : 'PF', nome, conta_azul_nome: nome, email: email || null, documento: doc || null, telefone: dig(g(l, 'telefone')) || null, plano: pj ? 'empresa' : 'padrinho',
      valor_cobranca: v > 0 ? v : null, valor_mensal: v > 0 ? v : null, dia_cobranca: dia >= 1 && dia <= 31 ? Math.min(dia, 28) : null, origem: 'conta_azul', ca_pessoa_id: id || null });
    if (email) emails.add(email); if (doc) docs.add(doc); if (id) ids.add(id);
  }
  if (!novos.length) return toast(`Nada novo: ${rep} já estavam cadastrados.`);
  if (!confirm(`Gravar ${novos.length} doadores novos? (${rep} já existiam e ficam como estão)`)) return;
  try { for (let i = 0; i < novos.length; i += 200) await q(sb.from('gotas_doadores').insert(novos.slice(i, i + 200))); limpaCache(); toast(`${novos.length} doadores importados.`); location.hash = '#/cadastros/doadores'; } catch (x) { falha(x); }
}
const numBR = (v) => typeof v === 'number' ? v : Number(String(v ?? '').replace(/[R$\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
function dataISO(v) {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'number') return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
  const s = String(v ?? '').trim(); let m;
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[0];
  return null;
}
async function hash(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join(''); }
TELAS.financeiro = async (main, [aba = 'importar']) => {
  main.innerHTML = `<h1>Financeiro</h1><p class="sub">Despesas e pagamentos de boletos vêm do Conta Azul. Ligando despesas a salas e atividades, cada patrocinador vê para onde foi o dinheiro.</p>
  <div class="acoes" style="margin-bottom:14px">${[['importar', 'Importar do Conta Azul'], ['site', 'Para onde vai a doação (site)'], ['recebimentos', 'Pagamentos recebidos'], ['despesas', 'Despesas'], ['resumo', 'Resumo do mês'], ['contaazul', 'Conta Azul'], ['respostas', 'Respostas dos doadores']].map(([k, l]) => `<a class="btn peq ${k === aba ? '' : 'sec'}" href="#/financeiro/${k}">${l}</a>`).join('')}</div><div id="fv"></div>`;
  const fv = $('#fv');
  if (aba === 'site') return abaTransparencia(fv);
  if (aba === 'contaazul') return abaContaAzul(fv);
  if (aba === 'respostas') return abaRespostas(fv);
  if (aba === 'importar') {
    let linhas = [], cab = [];
    fv.innerHTML = `<div class="card"><div class="row"><label class="f">O que é o arquivo<select id="it"><option value="recebimentos">Baixas de boletos (pagamentos recebidos)</option><option value="despesas">Despesas (contas pagas)</option><option value="doadores">Clientes do Conta Azul (cadastro de doadores)</option></select></label>
      <label class="f">Planilha exportada do Conta Azul (.xlsx, .xls ou .csv)<input type="file" id="ia" accept=".xlsx,.xls,.csv"></label></div>
      <p class="sub">No Conta Azul: Financeiro → filtre o período → Exportar. Para doadores: Cadastros → Clientes → Exportar. Pode importar o mesmo arquivo de novo: linhas repetidas são ignoradas.</p><div id="im"></div></div>`;
    const mapear = () => {
      const tipo = $('#it').value;
      $('#im').innerHTML = !cab.length ? '' : `<h2>Quais colunas são quais?</h2><div class="row">${MAPA[tipo].map(([k, l, ob, re]) => { const g = cab.findIndex((c) => re.test(c)); return `<label class="f">${l}${ob ? ' *' : ''}<select data-k="${k}"><option value="">—</option>${cab.map((c, i) => `<option value="${i}" ${i === g ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`; }).join('')}</div>
        <div id="ip"></div><div class="acoes"><button class="btn ok" id="ii">Importar ${linhas.length} linhas</button></div>`;
      const prev = () => { const m = Object.fromEntries([...$('#im').querySelectorAll('select')].map((s) => [s.dataset.k, s.value])); $('#ip').innerHTML = `<div class="rolar"><table class="t"><tr>${MAPA[tipo].map((c) => `<th>${c[1]}</th>`).join('')}</tr>${linhas.slice(0, 6).map((l) => `<tr>${MAPA[tipo].map(([k]) => { const v = m[k] !== '' ? l[m[k]] : ''; return `<td>${esc(/^data/.test(k) ? dataBR(dataISO(v)) : k === 'valor' ? brl(numBR(v)) : v instanceof Date ? dataBR(dataISO(v)) : v)}</td>`; }).join('')}</tr>`).join('')}</table></div>`; return m; };
      $('#im').onchange = prev; prev();
      $('#ii').onclick = async () => {
        const m = prev(); const falta = MAPA[tipo].filter(([k, , ob]) => ob && m[k] === '').map((c) => c[1]);
        if (falta.length) return toast('Escolha a coluna de: ' + falta.join(', '), true);
        if (tipo === 'doadores') return importaDoadores(linhas, m);
        const out = [];
        for (const l of linhas) {
          const g = (k) => (m[k] === '' || m[k] === undefined ? null : l[m[k]]);
          const valor = numBR(g('valor')), dt = dataISO(g(tipo === 'despesas' ? 'data' : 'data_pagamento'));
          if (!dt || !isFinite(valor) || !valor) continue;
          const o = Object.fromEntries(MAPA[tipo].filter(([k]) => !['id', 'valor', 'data', 'data_pagamento'].includes(k)).map(([k]) => [k, g(k) == null ? null : String(g(k)).trim()]));
          o.valor = Math.abs(valor); o[tipo === 'despesas' ? 'data' : 'data_pagamento'] = dt;
          o.chave = tipo.slice(0, 3) + ':' + (g('id') ? String(g('id')).trim() : await hash([dt, o.valor, o.descricao, o.fornecedor || o.pagador_nome].join('|')));
          out.push(o);
        }
        if (!out.length) return toast('Não achei linhas com data e valor.', true);
        try { const r = await q(sb.rpc('gotas_importar', { p_tipo: tipo, p_arquivo: $('#ia').files[0]?.name || '', p_linhas: out })); toast(`Importado: ${r.novas} novas, ${r.repetidas} repetidas${r.sem_doador ? `, ${r.sem_doador} sem doador identificado` : ''}.`); location.hash = '#/financeiro/' + tipo; } catch (x) { falha(x); }
      };
    };
    $('#it').onchange = mapear;
    $('#ia').onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      try {
        const XLSX = await import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs');
        let wb;
        if (/\.(csv|txt)$/i.test(f.name)) { // CSV: texto puro (datas e números no formato brasileiro), acentos em UTF-8 ou Windows
          const buf = await f.arrayBuffer(); let txt = new TextDecoder('utf-8').decode(buf);
          if (txt.includes('�')) txt = new TextDecoder('windows-1252').decode(buf);
          wb = XLSX.read(txt.replace(/^﻿/, ''), { type: 'string', raw: true, FS: (txt.split('\n').find((l) => l.includes(';')) ? ';' : ',') });
        } else wb = XLSX.read(await f.arrayBuffer(), { cellDates: true });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
        const h = rows.findIndex((r) => r.filter((c) => String(c).trim()).length >= 3);
        cab = rows[h].map((c) => String(c).trim()); linhas = rows.slice(h + 1).filter((r) => r.some((c) => String(c).trim()));
        if (['Tipo', 'Categoria 1', 'Valor (R$)', 'Situação'].every((c) => cab.includes(c))) return importaExtrato($('#im'), cab, linhas, f.name);
        mapear();
      } catch (x) { falha(x); }
    };
  } else if (aba === 'recebimentos') {
    const [rs, ds] = await Promise.all([q(sb.from('gotas_recebimentos').select('*').order('data_pagamento', { ascending: false }).limit(200)), lista('gotas_doadores', 'id,nome', 'nome')]);
    fv.innerHTML = `<p class="sub">Pagamento sem doador? Escolha quem é: o nome do Conta Azul fica guardado no doador para os próximos.</p><div class="lista">${rs.map((r) => `<div class="item" style="cursor:default;flex-wrap:wrap" data-id="${r.id}"><div class="t"><b>${brl(r.valor)} · ${esc(r.pagador_nome || '')}</b><span>${dataBR(r.data_pagamento)} · ${esc(r.descricao || '')} · agradecimento: <span class="tag ${r.agradecimento_status === 'enviado' ? 'ok' : r.agradecimento_status === 'sem_doador' || r.agradecimento_status === 'erro' ? 'no' : 'wa'}">${{ pendente: 'a gerar', sem_doador: 'falta ligar ao doador', enviado: 'enviado', erro: 'erro', ignorado: 'não enviar' }[r.agradecimento_status] || r.agradecimento_status}</span></span></div>
      <select data-doa style="max-width:240px;padding:8px;border-radius:10px;border:1px solid var(--line)"><option value="">${r.doador_id ? '' : '— escolher doador —'}</option>${ds.map((d) => `<option value="${d.id}" ${d.id === r.doador_id ? 'selected' : ''}>${esc(d.nome)}</option>`).join('')}</select></div>`).join('') || '<div class="vazio">Nenhum pagamento importado ainda.</div>'}</div>`;
    fv.onchange = async (ev) => {
      if (!('doa' in ev.target.dataset) || !ev.target.value) return; const r = rs.find((x) => x.id === ev.target.closest('[data-id]').dataset.id);
      try { await q(sb.from('gotas_recebimentos').update({ doador_id: ev.target.value, agradecimento_status: r.agradecimento_status === 'enviado' ? 'enviado' : 'pendente' }).eq('id', r.id));
        if (r.pagador_nome) await sb.from('gotas_doadores').update({ conta_azul_nome: r.pagador_nome }).eq('id', ev.target.value).is('conta_azul_nome', null);
        toast('Doador ligado ao pagamento.'); } catch (x) { falha(x); }
    };
  } else if (aba === 'despesas') {
    const [dsp, salas, ativs] = await Promise.all([q(sb.from('gotas_despesas').select('*').order('data', { ascending: false }).limit(300)), lista('gotas_salas', 'id,nome', 'nome'), lista('gotas_atividades', 'id,nome', 'nome')]);
    const sel = (k, arr, v) => `<select data-k="${k}" style="padding:7px;border-radius:10px;border:1px solid var(--line);max-width:170px"><option value="">${k === 'sala_id' ? 'sala…' : 'atividade…'}</option>${arr.map((a) => `<option value="${a.id}" ${a.id === v ? 'selected' : ''}>${esc(a.nome)}</option>`).join('')}</select>`;
    fv.innerHTML = `<p class="sub">Ligue a despesa a uma sala ou atividade quando ela for de um patrocínio (aparece no relatório da empresa).</p><div class="lista">${dsp.map((d) => `<div class="item" style="cursor:default;flex-wrap:wrap" data-id="${d.id}"><div class="t"><b>${brl(d.valor)} · ${esc(d.descricao || '')}</b><span>${dataBR(d.data)} · ${esc(d.categoria || 'sem categoria')}${d.fornecedor ? ' · ' + esc(d.fornecedor) : ''}</span></div>${sel('sala_id', salas, d.sala_id)}${sel('atividade_id', ativs, d.atividade_id)}</div>`).join('') || '<div class="vazio">Nenhuma despesa importada ainda.</div>'}</div>`;
    fv.onchange = async (ev) => { const k = ev.target.dataset.k; if (!k) return; try { await q(sb.from('gotas_despesas').update({ [k]: ev.target.value || null }).eq('id', ev.target.closest('[data-id]').dataset.id)); toast('Salvo.'); } catch (x) { falha(x); } };
  } else {
    const ini = hoje().slice(0, 8) + '01';
    const [dsp, rec] = await Promise.all([q(sb.from('gotas_despesas').select('valor,categoria').gte('data', ini)), q(sb.from('gotas_recebimentos').select('valor,doador_id').gte('data_pagamento', ini))]);
    const cat = {}; dsp.forEach((d) => { cat[d.categoria || 'Outros'] = (cat[d.categoria || 'Outros'] || 0) + Number(d.valor); });
    const tD = dsp.reduce((s, d) => s + Number(d.valor), 0), tR = rec.reduce((s, d) => s + Number(d.valor), 0);
    fv.innerHTML = `<div class="grid"><div class="kpi"><b>${brl(tR)}</b><span>recebido no mês</span></div><div class="kpi"><b>${brl(tD)}</b><span>gasto no mês</span></div><div class="kpi ${tR - tD < 0 ? 'alerta' : ''}"><b>${brl(tR - tD)}</b><span>saldo do mês</span></div></div>
      <h2>Gastos por categoria</h2><div class="card">${Object.entries(cat).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:14px"><span>${esc(c)}</span><b>${brl(v)}</b></div><div style="height:8px;background:var(--paper);border-radius:4px"><div style="height:8px;width:${tD ? Math.round(100 * v / tD) : 0}%;background:var(--orange);border-radius:4px"></div></div></div>`).join('') || '<div class="vazio">Sem despesas neste mês.</div>'}</div>`;
  }
};

// ---------- CONTA AZUL (ligação direta pela API) ----------
async function abaContaAzul(fv) {
  let st; try { st = await chamaFn('gotas-contaazul', { acao: 'status' }); } catch (x) { fv.innerHTML = `<p class="sub">${esc(x.message)}</p>`; return; }
  const master = eh('master'), real = st.emissao === 'real';
  const [cps, cobs, ds] = await Promise.all([
    q(sb.from('gotas_contas_pagar').select('id,descricao,vencimento,status_traduzido,total,em_aberto,categoria,fornecedor').gt('em_aberto', 0).order('vencimento').limit(300)),
    q(sb.from('gotas_ca_cobrancas').select('id,doador_id,vencimento,valor,status,url,erro').order('vencimento', { ascending: false }).limit(200)),
    lista('gotas_doadores', 'id,nome', 'nome')]);
  const nomeD = Object.fromEntries(ds.map((d) => [d.id, d.nome])), h = hoje();
  const atras = cps.filter((c) => c.vencimento < h), aVencer = cps.filter((c) => c.vencimento >= h);
  const soma = (a) => a.reduce((s, c) => s + Number(c.em_aberto || 0), 0);
  const TAG = { simulado: '', a_gerar: 'wa', gerado: 'wa', pago: 'ok', erro: 'alerta', cancelado: '' };
  fv.innerHTML = `<div class="card"><h2 style="margin-top:0">Ligação</h2>
    <p>${st.conectado ? '<span class="tag ok">conectado</span>' : '<span class="tag wa">não conectado</span>'} · Boletos: <b>${real ? 'emissão real' : 'modo teste (só simula)'}</b>${st.ultima_sync ? ' · última atualização ' + dataHora(st.ultima_sync) : ''}</p>
    ${st.ultimo_erro ? `<p class="sub" style="color:#b3261e">Último erro: ${esc(st.ultimo_erro)}</p>` : ''}
    ${master ? `<details ${st.app_configurado ? '' : 'open'}><summary>Dados do app no Conta Azul</summary>
      <p class="sub">No Portal do Desenvolvedor do Conta Azul, crie um app com o endereço de retorno abaixo e cole aqui o Client ID e o Client Secret.</p>
      <p><code style="word-break:break-all">https://hshberyfphbrccrnltyw.supabase.co/functions/v1/gotas-contaazul</code></p>
      <div class="row"><label class="f">Client ID<input id="cid" autocomplete="off" placeholder="${st.app_configurado ? '(já salvo)' : ''}"></label><label class="f">Client Secret<input id="csec" type="password" autocomplete="off" placeholder="${st.app_configurado ? '(já salvo)' : ''}"></label></div>
      <div class="acoes"><button class="btn sec peq" id="csal">Salvar</button></div></details>
    <details><summary>Aviso automático do Conta Azul</summary>
      <p class="sub">No Portal do Desenvolvedor, abra o app, seção Webhooks, use o mesmo endereço acima e marque parcela.criada e parcela.atualizada. Depois de salvar lá, copie o Segredo de assinatura e cole aqui.</p>
      <p id="cwst" class="sub"></p>
      <label class="f">Segredo de assinatura<input id="cwseg" type="password" autocomplete="off" placeholder="whsec_..."></label>
      <div class="acoes"><button class="btn sec peq" id="cwsal">Salvar</button></div></details>` : ''}
    <div class="acoes">${master ? `<button class="btn peq" id="ccon">${st.conectado ? 'Conectar de novo' : 'Conectar ao Conta Azul'}</button>` : ''}
      <button class="btn sec peq" id="csync" ${st.conectado ? '' : 'disabled'}>Atualizar agora</button>
      ${master ? `<button class="btn sec peq" id="cmodo">${real ? 'Voltar ao modo teste' : 'Ligar emissão real de boletos'}</button>` : ''}</div></div>
  <div class="grid"><div class="kpi alerta"><b>${brl(soma(atras))}</b><span>${atras.length} contas atrasadas</span></div><div class="kpi"><b>${brl(soma(aVencer))}</b><span>${aVencer.length} contas a vencer</span></div><div class="kpi"><b>${st.cobrancas_geradas || 0}</b><span>boletos gerados</span></div></div>
  <h2>Contas a pagar em aberto</h2><div class="rolar"><table class="t"><tr><th>Vencimento</th><th>Descrição</th><th>Fornecedor</th><th>Categoria</th><th>Em aberto</th></tr>
    ${cps.map((c) => `<tr${c.vencimento < h ? ' style="color:#b3261e"' : ''}><td>${dataBR(c.vencimento)}</td><td>${esc(c.descricao)}</td><td>${esc(c.fornecedor || '')}</td><td>${esc(c.categoria || '')}</td><td>${brl(c.em_aberto)}</td></tr>`).join('') || '<tr><td colspan="5">Nada em aberto.</td></tr>'}</table></div>
  <h2>Cobranças de doadores</h2><div class="lista">${cobs.map((c) => `<div class="item" style="cursor:default"><div class="t"><b>${esc(nomeD[c.doador_id] || 'Doador')} <span class="tag ${TAG[c.status] ?? ''}">${c.status}</span></b><span>${brl(c.valor)} · vence ${dataBR(c.vencimento)}${c.erro ? ' · ' + esc(c.erro) : ''}</span></div>${c.url ? `<a class="btn sec peq" target="_blank" rel="noopener" href="${esc(c.url)}">Boleto</a>` : ''}</div>`).join('') || '<p class="sub">Nenhuma cobrança ainda. Elas aparecem quando um doador novo é cadastrado (Site → Cadastros).</p>'}</div>`;
  if ($('#csal')) $('#csal').onclick = async () => { try { await q(sb.rpc('gotas_contaazul_config', { p_client_id: $('#cid').value, p_client_secret: $('#csec').value })); toast('Salvo.'); rota(); } catch (x) { falha(x); } };
  if ($('#cwsal')) {
    const mostra = (r) => { if ($('#cwst')) $('#cwst').textContent = (r.configurado ? 'Segredo já salvo.' : 'Ainda não configurado.') + (r.ultimo ? ' Último aviso recebido: ' + dataHora(r.ultimo.split(' ')[0]) : ''); };
    q(sb.rpc('gotas_contaazul_webhook')).then(mostra).catch(() => {});
    $('#cwsal').onclick = async () => { try { mostra(await q(sb.rpc('gotas_contaazul_webhook', { p_segredo: $('#cwseg').value }))); $('#cwseg').value = ''; toast('Salvo.'); } catch (x) { falha(x); } };
  }
  if ($('#ccon')) $('#ccon').onclick = async () => { try { const r = await chamaFn('gotas-contaazul', { acao: 'autorizar_url' }); location.href = r.url; } catch (x) { falha(x); } };
  $('#csync').onclick = async (ev) => { ev.target.disabled = true; ev.target.textContent = 'Atualizando…'; try { const r = await chamaFn('gotas-contaazul', { acao: 'sincronizar' }); toast(`Pronto: ${r.contas_pagar} contas a pagar, ${r.despesas_pagas} despesas pagas.`); rota(); } catch (x) { falha(x); ev.target.disabled = false; ev.target.textContent = 'Atualizar agora'; } };
  if ($('#cmodo')) $('#cmodo').onclick = async () => {
    if (!real && !confirm('Com a emissão real ligada, cada doador novo cadastrado gera boletos de verdade no Conta Azul. Ligar?')) return;
    try { await q(sb.rpc('gotas_contaazul_config', { p_emissao: real ? 'teste' : 'real' })); toast(real ? 'Modo teste ligado.' : 'Emissão real ligada.'); rota(); } catch (x) { falha(x); }
  };
}

async function abaRespostas(fv) {
  const rs = await q(sb.from('gotas_respostas_email').select('*').order('criado_em', { ascending: false }).limit(200));
  const TAG = { aplicada: 'ok', revisar: 'wa', ignorada: '', recebida: '' };
  fv.innerHTML = `<p class="sub">Respostas aos e-mails de cobrança e de volta. Quando o doador escreve o valor e o dia, o sistema atualiza sozinho (<b>aplicada</b>). Se houver dúvida, fica em <b>revisar</b> para alguém da equipe olhar.</p>
  <div class="lista">${rs.map((r) => `<div class="item" style="cursor:default;flex-wrap:wrap" data-id="${r.id}"><div class="t"><b>${esc(r.remetente)} <span class="tag ${TAG[r.status] ?? ''}">${r.status}</span></b>
    <span>${dataHora(r.recebido_em || r.criado_em)}${r.valor_novo ? ' · ' + brl(r.valor_novo) : ''}${r.dia_novo ? ' · dia ' + r.dia_novo : ''}${r.motivo ? ' · ' + esc(r.motivo) : ''}</span>
    <span style="white-space:pre-wrap;color:var(--muted)">${esc((r.texto || '').slice(0, 400))}</span></div>
    ${r.status === 'revisar' ? `<div class="acoes"><button class="btn sec peq" data-ok>Já resolvi</button></div>` : ''}</div>`).join('') || '<p class="sub">Nenhuma resposta ainda.</p>'}</div>`;
  fv.onclick = async (ev) => {
    const b = ev.target.closest('[data-ok]'); if (!b) return;
    try { await q(sb.from('gotas_respostas_email').update({ status: 'ignorada', motivo: 'resolvido pela equipe' }).eq('id', b.closest('[data-id]').dataset.id)); toast('Marcado.'); rota(); } catch (x) { falha(x); }
  };
}

// ---------- RELATÓRIOS ----------
async function comUrls(r) { const fs = r?.fotos || []; if (fs.length) { const u = await q(sb.storage.from('gotas-fotos').createSignedUrls(fs.map((f) => f.path), 3600)); fs.forEach((f, i) => { f.url = u[i]?.signedUrl; }); } return r; }
TELAS.relatorios = async (main, [aba = 'previa']) => {
  main.innerHTML = `<h1>Relatórios</h1><p class="sub">Toda semana o padrinho recebe o que o afilhado fez e comeu; a empresa recebe o que aconteceu na atividade ou sala que apoia; e quem paga um boleto recebe um agradecimento com relatório.</p>
  <div class="acoes" style="margin-bottom:14px">${[['previa', 'Ver relatório'], ['envios', 'Envios da semana']].map(([k, l]) => `<a class="btn peq ${k === aba ? '' : 'sec'}" href="#/relatorios/${k}">${l}</a>`).join('')}</div><div id="rv"></div>`;
  const rv = $('#rv');
  if (aba === 'previa') {
    const [kids, pats, ds] = await Promise.all([criancasAtivas(), q(sb.from('gotas_patrocinios').select('id,doador_id,descricao')), lista('gotas_doadores', 'id,nome', 'nome')]);
    const fim = somaDias(hoje(), -1), ini = somaDias(fim, -6);
    rv.innerHTML = `<div class="card"><div class="row"><label class="f">Tipo<select id="rt"><option value="crianca">Padrinho (uma criança)</option><option value="patrocinio">Empresa (patrocínio)</option><option value="geral">Geral (doador sem afilhado)</option></select></label>
      <label class="f" id="rql">Criança<select id="rq"></select></label><label class="f">De<input type="date" id="ri" value="${ini}"></label><label class="f">Até<input type="date" id="rf" value="${fim}"></label></div>
      <button class="btn" id="rg">Montar relatório</button></div><iframe class="prev" id="rp" title="Prévia do relatório"></iframe>`;
    const opc = () => { const t = $('#rt').value; $('#rql').style.display = t === 'geral' ? 'none' : ''; $('#rql').firstChild.textContent = t === 'crianca' ? 'Criança' : 'Patrocínio';
      $('#rq').innerHTML = t === 'crianca' ? kids.filter((k) => k.unidade === 'sede').map((k) => `<option value="${k.id}">${esc(k.nome)}</option>`).join('') : pats.map((p) => `<option value="${p.id}">${esc(ds.find((d) => d.id === p.doador_id)?.nome)} · ${esc(p.descricao || '')}</option>`).join(''); };
    $('#rt').onchange = opc; opc();
    $('#rg').onclick = async () => {
      const t = $('#rt').value, a = { ini: $('#ri').value, fim: $('#rf').value };
      try {
        let html;
        if (t === 'crianca') html = relatorioCrianca(await comUrls(await q(sb.rpc('gotas_relatorio_crianca', { c: $('#rq').value, ...a }))), { saudacao: 'Olá!' });
        else if (t === 'patrocinio') html = relatorioPatrocinio(await comUrls(await q(sb.rpc('gotas_relatorio_patrocinio', { pid: $('#rq').value, ...a }))));
        else html = relatorioGeral(await comUrls(await q(sb.rpc('gotas_relatorio_geral', a))));
        $('#rp').srcdoc = html;
      } catch (x) { falha(x); }
    };
    $('#rg').click();
  } else {
    const [es, ds] = await Promise.all([q(sb.from('gotas_envios').select('id,tipo,doador_id,assunto,status,erro,criado_em,enviado_em,periodo_ini,periodo_fim').order('criado_em', { ascending: false }).limit(100)), q(sb.from('gotas_doadores').select('id,nome,telefone,email'))]);
    const TIPOS = { semanal_padrinho: 'Padrinho', semanal_patrocinio: 'Empresa', agradecimento: 'Agradecimento', geral: 'Geral' };
    rv.innerHTML = `<div class="card"><b>Gerar agora</b><p class="sub" style="margin:4px 0 10px">Os relatórios ficam como <b>rascunho</b> para revisar; depois envie por e-mail ou WhatsApp. (O envio automático por e-mail liga quando o provedor de e-mail for configurado.)</p>
      <div class="acoes"><button class="btn" id="gs">Relatórios da última semana</button><button class="btn lar" id="ga">Agradecimentos dos pagamentos</button></div></div>
      <div class="lista">${es.map((e) => { const d = ds.find((x) => x.id === e.doador_id) || {}; return `<div class="item" style="cursor:default;flex-wrap:wrap" data-id="${e.id}" data-tel="${esc(d.telefone || '')}"><div class="t"><b>${esc(e.assunto || '')}</b><span>${TIPOS[e.tipo]} · ${esc(d.nome || '')} ${d.email ? '· ' + esc(d.email) : ''} · <span class="tag ${e.status === 'enviado' ? 'ok' : e.status === 'erro' ? 'no' : 'wa'}">${{ rascunho: 'rascunho (revisar)', enviado: 'enviado', erro: 'erro' }[e.status] || e.status}</span> ${dataHora(e.criado_em)}${e.erro ? '<br>' + esc(e.erro) : ''}</span></div>
        <div class="acoes"><button class="btn sec peq" data-ver>Ver</button>${d.telefone ? '<button class="btn sec peq" data-wa>WhatsApp</button>' : ''}${e.status !== 'enviado' && d.email ? '<button class="btn peq" data-env>Enviar e-mail</button>' : ''}</div></div>`; }).join('') || '<div class="vazio">Nada gerado ainda.</div>'}</div><iframe class="prev" id="ep" style="display:none;margin-top:12px" title="Relatório"></iframe>`;
    const gera = async (acao, b) => { b.disabled = true; try { const r = await chamaFn('gotas-relatorios', { acao }); const n = (r.envios || []).filter((x) => x.id).length, p = (r.envios || []).filter((x) => x.pulado).length; toast(`${n} relatório(s) gerado(s)${p ? `, ${p} pulado(s) por falta de autorização da família` : ''}.`); rota(); } catch (x) { falha(x); b.disabled = false; } };
    $('#gs').onclick = (ev) => gera('semanal', ev.target); $('#ga').onclick = (ev) => gera('agradecimentos', ev.target);
    rv.querySelector('.lista').onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const it = b.closest('[data-id]'), id = it.dataset.id;
      try {
        if ('ver' in b.dataset) { const e = await q(sb.from('gotas_envios').select('html').eq('id', id).single()); $('#ep').style.display = ''; $('#ep').srcdoc = e.html; $('#ep').scrollIntoView({ behavior: 'smooth' }); }
        if ('wa' in b.dataset) { const { link } = await chamaFn('gotas-relatorios', { acao: 'link', envio_id: id }); const tel = it.dataset.tel.replace(/\D/g, '').replace(/^55/, ''); const e = es.find((x) => x.id === id);
          window.open(`https://wa.me/55${tel}?text=${encodeURIComponent(`Olá! ${e.assunto} 🌼\nVeja aqui: ${link}`)}`, '_blank'); }
        if ('env' in b.dataset) { const r = await chamaFn('gotas-relatorios', { acao: 'enviar', envio_id: id }); const x = r.envios[0]; x.status === 'enviado' ? toast('E-mail enviado.') : toast(x.erro || 'Não enviado.', true); rota(); }
      } catch (x) { falha(x); }
    };
  }
};

// ---------- MINHA CONTA ----------
TELAS.conta = async (main) => {
  main.innerHTML = `<h1>Minha conta</h1><p class="sub">${esc(EU.nome)} · ${esc(EU.email)} · ${PAPEL[EU.papel]}</p>
  <form class="card" id="ts"><b>Trocar senha</b><label class="f" style="margin-top:10px">Nova senha (mín. 8)<input name="s" type="password" minlength="8" autocomplete="new-password" required></label><label class="f">Repita<input name="s2" type="password" minlength="8" autocomplete="new-password" required></label><button class="btn">Trocar senha</button></form>
  <div class="card"><b>Instalar no celular</b><p class="sub" style="margin-top:6px">iPhone: no Safari, toque em Compartilhar → “Adicionar à Tela de Início”. Android: no Chrome, menu ⋮ → “Instalar app”.</p></div>`;
  $('#ts').onsubmit = async (ev) => { ev.preventDefault(); const f = ev.target; if (f.s.value !== f.s2.value) return toast('As senhas não conferem.', true); const { error } = await sb.auth.updateUser({ password: f.s.value }); if (error) return falha(error); f.reset(); toast('Senha trocada.'); };
};

iniciar();

// ---------- botão "olho" em todo campo de senha ----------
function olhos() {
  document.querySelectorAll('input[type=password]:not([data-olho])').forEach((i) => {
    i.dataset.olho = '1';
    const w = document.createElement('span'); w.style.cssText = 'position:relative;display:block';
    i.parentNode.insertBefore(w, i); w.appendChild(i); i.style.paddingRight = '52px';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '👁'; b.title = 'Mostrar senha'; b.setAttribute('aria-label', 'Mostrar senha');
    b.style.cssText = 'position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;background:none;font-size:20px;cursor:pointer;padding:6px;opacity:.7;width:auto;min-width:0';
    b.onclick = () => { const ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; b.textContent = ver ? '🙈' : '👁'; b.title = ver ? 'Esconder senha' : 'Mostrar senha'; b.style.opacity = ver ? 1 : .7; };
    w.appendChild(b);
  });
}
new MutationObserver(olhos).observe(document.documentElement, { childList: true, subtree: true }); olhos();

// ---------- FICHA DA CRIANÇA (abas: Dados, Família, Responsáveis, Autorizações) ----------
async function fichaCrianca(main, id, aba) {
  aba = aba || 'dados';
  const c = id ? await q(sb.from('gotas_criancas').select('*').eq('id', id).single()) : null;
  const abas = [['dados', 'Dados'], ['familia', 'Família'], ['resp', 'Responsáveis'], ['lgpd', 'Autorizações (LGPD e imagem)']];
  main.innerHTML = `<a class="voltar" href="#/cadastros/criancas">‹ Crianças</a><h1>${c ? esc(c.nome) : 'Nova criança'}</h1>
  <div class="acoes" style="margin-bottom:14px">${abas.map(([k, l]) => c ? `<a class="btn peq ${k === aba ? '' : 'sec'}" href="#/cadastros/criancas/id=${id}/${k}">${l}</a>` : `<span class="btn peq sec" style="opacity:${k === 'dados' ? 1 : .45};${k === 'dados' ? 'background:var(--navy,#232a5c);color:#fff' : ''};cursor:default">${l}</span>`).join('')}</div>${c ? '' : '<p class="sub">Salve os dados da criança para liberar as abas Família, Responsáveis e Autorizações.</p>'}
  <div id="fa"></div>`;
  const fa = $('#fa');
  if (!c || aba === 'dados') return formEnt(fa, 'criancas', id, {}, true);
  if (aba === 'familia') return abaFamilia(fa, c);
  if (aba === 'resp') return abaResp(fa, c);
  return abaLgpd(fa, c);
}
async function abaFamilia(fa, c) {
  const fams = await q(sb.from('gotas_familias').select('*').order('nome_referencia'));
  const f = fams.find((x) => x.id === c.familia_id);
  const irmaos = f ? await q(sb.from('gotas_criancas').select('id,nome').eq('familia_id', f.id).neq('id', c.id).order('nome')) : [];
  fa.innerHTML = `<p class="sub">Uma família pode ter várias crianças (irmãos). Escolha uma já cadastrada ou crie uma nova.</p>
  <div class="card"><label class="f">Família desta criança<select id="fs"><option value="">— sem família —</option>${fams.map((x) => `<option value="${x.id}" ${x.id === c.familia_id ? 'selected' : ''}>${esc(x.nome_referencia)}</option>`).join('')}<option value="__nova">+ Criar nova família…</option></select></label></div>
  <div id="ff"></div>
  ${irmaos.length ? `<p class="sub">Outras crianças desta família: ${irmaos.map((i) => `<a href="#/cadastros/criancas/id=${i.id}/familia">${esc(i.nome)}</a>`).join(', ')}</p>` : ''}`;
  const campos = [['nome_referencia', 'Nome da família (ex.: Família Silva)', 1], ['telefone', 'Telefone'], ['email', 'E-mail'], ['endereco', 'Endereço'], ['bairro', 'Bairro'], ['renda_familiar', 'Renda familiar (R$)', 0, 'number'], ['pessoas_na_casa', 'Pessoas na casa', 0, 'number'], ['nis', 'NIS'], ['observacoes', 'Observações']];
  const desenha = (fam) => {
    $('#ff').innerHTML = `<form class="card" id="ffm"><b>${fam ? 'Dados da família' : 'Nova família'}</b>${campos.map(([k, r, ob, ty]) => `<label class="f">${r}<input name="${k}" type="${ty || 'text'}" step="any" value="${esc(fam?.[k] ?? '')}" ${ob ? 'required' : ''}></label>`).join('')}<button class="btn ok">${fam ? 'Salvar dados da família' : 'Criar e vincular'}</button></form>`;
    $('#ffm').onsubmit = async (ev) => {
      ev.preventDefault(); const o = {};
      for (const [k, , , ty] of campos) { const v = ev.target.elements[k].value.trim(); o[k] = v === '' ? null : ty === 'number' ? Number(v) : v; }
      try {
        if (fam) await q(sb.from('gotas_familias').update(o).eq('id', fam.id));
        else { const n = await q(sb.from('gotas_familias').insert(o).select('id').single()); await q(sb.from('gotas_criancas').update({ familia_id: n.id }).eq('id', c.id)); }
        limpaCache(); toast('Salvo.'); rota();
      } catch (x) { falha(x); }
    };
  };
  if (f) desenha(f);
  $('#fs').onchange = async (ev) => {
    const v = ev.target.value;
    if (v === '__nova') { $('#ff').innerHTML = ''; return desenha(null); }
    try { await q(sb.from('gotas_criancas').update({ familia_id: v || null }).eq('id', c.id)); limpaCache(); toast('Família vinculada.'); rota(); } catch (x) { falha(x); }
  };
}
async function abaResp(fa, c) {
  const [lig, todos] = await Promise.all([
    q(sb.from('gotas_crianca_familiares').select('familiar_id,parentesco').eq('crianca_id', c.id)),
    q(sb.from('gotas_familiares').select('*').order('nome')),
  ]);
  const ids = new Set(lig.map((l) => l.familiar_id));
  const meus = todos.filter((f) => ids.has(f.id));
  const livres = todos.filter((f) => !ids.has(f.id));
  const tag = (f) => [f.responsavel_legal ? 'responsável legal' : '', f.autorizado_buscar ? 'pode buscar' : '', f.contato_emergencia ? 'emergência' : ''].filter(Boolean).join(' · ');
  fa.innerHTML = `<p class="sub">Pais, avós e outros que respondem por ${esc(c.primeiro_nome || c.nome)}. A mesma pessoa pode ser responsável por mais de uma criança: é só escolher “já cadastrado” abaixo.</p>
  <div class="lista">${meus.map((f) => { const l = lig.find((x) => x.familiar_id === f.id); return `<div class="item" style="cursor:default" data-id="${f.id}"><div class="t"><b>${esc(f.nome)}</b><span>${esc([l.parentesco || f.parentesco, f.telefone, tag(f)].filter(Boolean).join(' · '))}</span></div><a class="btn sec peq" href="#/cadastros/familiares/id=${f.id}">Editar</a><button class="btn del peq" data-tira>Desvincular</button></div>`; }).join('') || '<div class="vazio">Nenhum responsável vinculado.</div>'}</div>
  ${livres.length ? `<div class="card"><b>Vincular alguém já cadastrado</b><div class="row"><label class="f">Pessoa<select id="rl">${livres.map((f) => `<option value="${f.id}">${esc(f.nome)}${f.telefone ? ' · ' + esc(f.telefone) : ''}</option>`).join('')}</select></label><label class="f">Parentesco com esta criança<input id="rp" placeholder="mãe, avó, tio…"></label></div><button class="btn" id="rv">Vincular</button></div>` : ''}
  <form class="card" id="rn"><b>Cadastrar novo responsável</b><div class="row"><label class="f">Nome<input name="nome" required></label><label class="f">Parentesco<input name="parentesco" placeholder="mãe, avó, tio…"></label></div>
  <div class="row"><label class="f">Telefone<input name="telefone" type="tel"></label><label class="f">Documento (CPF/RG)<input name="documento"></label></div>
  <label class="chk"><input type="checkbox" name="responsavel_legal"> Responsável legal</label><label class="chk"><input type="checkbox" name="autorizado_buscar"> Autorizado a buscar a criança</label><label class="chk"><input type="checkbox" name="contato_emergencia"> Contato de emergência</label>
  <button class="btn ok">Cadastrar e vincular</button></form>`;
  const liga = async (fid, par) => { await q(sb.from('gotas_crianca_familiares').insert({ crianca_id: c.id, familiar_id: fid, parentesco: par || null })); limpaCache(); toast('Vinculado.'); rota(); };
  if ($('#rv')) $('#rv').onclick = () => liga($('#rl').value, $('#rp').value.trim()).catch(falha);
  $('#rn').onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target.elements;
    try {
      const n = await q(sb.from('gotas_familiares').insert({ familia_id: c.familia_id || null, nome: f.nome.value.trim(), parentesco: f.parentesco.value.trim() || null, telefone: f.telefone.value.trim() || null, documento: f.documento.value.trim() || null, responsavel_legal: f.responsavel_legal.checked, autorizado_buscar: f.autorizado_buscar.checked, contato_emergencia: f.contato_emergencia.checked }).select('id').single());
      await liga(n.id, f.parentesco.value.trim());
    } catch (x) { falha(x); }
  };
  fa.querySelector('.lista').onclick = async (ev) => {
    const b = ev.target.closest('[data-tira]'); if (!b) return;
    if (!confirm('Desvincular esta pessoa da criança? O cadastro dela continua existindo.')) return;
    try { await q(sb.from('gotas_crianca_familiares').delete().eq('crianca_id', c.id).eq('familiar_id', b.closest('[data-id]').dataset.id)); limpaCache(); rota(); } catch (x) { falha(x); }
  };
}
async function abaLgpd(fa, c) {
  const [rs, lig] = await Promise.all([
    q(sb.from('gotas_consentimentos').select('*').eq('crianca_id', c.id).order('registrado_em', { ascending: false })),
    q(sb.from('gotas_crianca_familiares').select('gotas_familiares(nome,parentesco)').eq('crianca_id', c.id)),
  ]);
  const quem = lig.map((l) => l.gotas_familiares).filter(Boolean);
  fa.innerHTML = `<p class="sub">Cada autorização fica registrada com quem assinou. Para mudar, lance uma nova (a mais recente vale) ou marque a antiga como revogada.</p>
  <div class="lista">${rs.map((r) => `<div class="item" style="cursor:default" data-id="${r.id}"><div class="t"><b>${esc(FIN[r.finalidade] || r.finalidade)}</b><span>${r.concedido ? '✔ autorizado' : '✖ não autorizado'}${r.revogado_em ? ' · REVOGADO' : ''} · ${esc(r.responsavel_nome)} · ${dataBR(r.data_assinatura || r.registrado_em)}${r.documento_path ? ' · <a href="#" data-ver="' + esc(r.documento_path) + '">ver termo</a>' : ''}</span></div>${r.revogado_em ? '' : '<button class="btn sec peq" data-rev>Revogar</button>'}</div>`).join('') || '<div class="vazio">Nenhuma autorização lançada.</div>'}</div>
  <form class="card" id="ln"><b>Lançar autorização</b>
  <div class="f" id="lf">Para quê (marque quantas a família autorizou)${Object.entries(FIN).map(([k, v]) => `<label class="chk"><input type="checkbox" data-fin="${k}" ${k === 'uso_interno' ? 'checked' : ''}> ${esc(v)}</label>`).join('')}</div>
  <label class="chk"><input type="checkbox" name="concedido" checked> A família autorizou</label>
  <div class="row"><label class="f">Quem assinou<input name="responsavel_nome" list="lq" required><datalist id="lq">${quem.map((p) => `<option value="${esc(p.nome)}">`).join('')}</datalist></label><label class="f">Parentesco<input name="responsavel_parentesco"></label></div>
  <div class="row"><label class="f">Data da assinatura<input name="data_assinatura" type="date" value="${new Date().toISOString().slice(0, 10)}"></label><label class="f">Termo assinado (foto ou PDF)<input name="arq" type="file" accept="image/*,application/pdf"></label></div>
  <button class="btn ok">Registrar</button></form>`;
  fa.onclick = async (ev) => {
    const v = ev.target.closest('[data-ver]'); if (v) { ev.preventDefault(); try { const u = await q(sb.storage.from('gotas-termos').createSignedUrl(v.dataset.ver, 300)); window.open(u.signedUrl, '_blank'); } catch (x) { falha(x); } return; }
    const b = ev.target.closest('[data-rev]'); if (!b) return;
    if (!confirm('Marcar esta autorização como revogada?')) return;
    try { await q(sb.from('gotas_consentimentos').update({ revogado_em: new Date().toISOString() }).eq('id', b.closest('[data-id]').dataset.id)); limpaCache(); rota(); } catch (x) { falha(x); }
  };
  $('#lf').onchange = (ev) => { const i = ev.target; if (!i.dataset.fin) return; if (i.checked) document.querySelectorAll('#lf [data-fin]').forEach((o) => { if (o !== i && ((i.dataset.fin === 'uso_interno') || o.dataset.fin === 'uso_interno')) o.checked = false; }); };
  $('#ln').onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target.elements;
    const fins = [...document.querySelectorAll('#lf [data-fin]:checked')].map((o) => o.dataset.fin);
    if (!fins.length) return toast('Marque pelo menos uma finalidade.', true);
    try {
      let path = null;
      if (f.arq.files[0]) { const file = f.arq.files[0]; path = `${c.id}/${uuid()}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`; await q(sb.storage.from('gotas-termos').upload(path, file)); }
      await q(sb.from('gotas_consentimentos').insert(fins.map((fin) => ({ crianca_id: c.id, finalidade: fin, concedido: f.concedido.checked, responsavel_nome: f.responsavel_nome.value.trim(), responsavel_parentesco: f.responsavel_parentesco.value.trim() || null, data_assinatura: f.data_assinatura.value || null, documento_path: path }))));
      limpaCache(); toast('Autorização registrada.'); rota();
    } catch (x) { falha(x); }
  };
}

// ---------- EXTRATO DO CONTA AZUL (formato completo, detectado sozinho) ----------
const CLS = { alimentacao: ['Alimentação', '#5fb878'], educacao: ['Educadores e oficinas', '#6fc3cf'], estrutura: ['Estrutura e manutenção da casa', '#e9a24a'], psicologico: ['Acompanhamento psicológico e floral', '#e893a8'], gestao: ['Gestão e administração', '#9a9ae6'], outros: ['Outros', '#9aa0b4'], fora: ['Não entra no custo', '#c9ccd6'] };
const PAGO = ['Conciliado', 'Quitado'];
async function importaExtrato(box, cab, linhas, arquivo) {
  const ix = (n) => cab.indexOf(n);
  const I = { mov: ix('Data movimento'), comp: ix('Data de competência'), nome: ix('Nome do fornecedor/cliente'), desc: ix('Descrição'), tipo: ix('Tipo'), orig: ix('Origem do lançamento'), valor: ix('Valor (R$)'), saldo: ix('Saldo conta (R$)'), sit: ix('Situação'), c1: ix('Categoria 1'), v1: ix('Valor na Categoria 1'), cc1: ix('Centro de Custo 1'), c2: ix('Categoria 2'), v2: ix('Valor na Categoria 2') };
  const cont = { pagas: 0, abertas: 0, transf: 0, receitas: 0 };
  const out = [];
  for (const l of linhas) {
    const g = (k) => (I[k] < 0 ? '' : l[I[k]] ?? '');
    if (g('tipo') !== 'Despesa') { cont.receitas++; continue; }
    if (g('orig') === 'Transferência') { cont.transf++; continue; }
    if (!PAGO.includes(g('sit'))) { cont.abertas++; continue; }
    const data = dataISO(g('comp')) || dataISO(g('mov')); if (!data) continue;
    cont.pagas++;
    const partes = [[g('c1'), g('v1')], [g('c2'), g('v2')]].filter(([c, v]) => c && v !== '' && Number(numBR(v)));
    if (!partes.length) partes.push([g('c1'), g('valor')]);
    const base = [g('mov'), g('nome'), g('desc'), g('valor'), g('saldo')].join('|');
    for (const [i, [cat, v]] of partes.entries()) {
      out.push({ chave: 'ca:' + (await hash(base + '|' + i)), data, descricao: String(g('desc')).trim() || null, categoria: String(cat).trim() || null, centro_custo: String(g('cc1')).trim() || null, fornecedor: String(g('nome')).trim() || null, valor: Math.abs(numBR(v)) });
    }
  }
  const total = out.reduce((s, o) => s + o.valor, 0);
  const datas = out.map((o) => o.data).sort();
  box.innerHTML = `<h2>Extrato do Conta Azul reconhecido</h2>
  <div class="grid"><div class="kpi"><b>${cont.pagas}</b><span>despesas pagas (entram)</span></div><div class="kpi"><b>${brl(total)}</b><span>${datas.length ? dataBR(datas[0]) + ' a ' + dataBR(datas[datas.length - 1]) : ''}</span></div>
  <div class="kpi"><b>${cont.abertas}</b><span>em aberto, atrasadas ou desconsideradas (ficam fora)</span></div><div class="kpi"><b>${cont.transf}</b><span>transferências entre contas (ficam fora)</span></div></div>
  <p class="sub">As ${cont.receitas} receitas do arquivo não entram aqui. O sistema classifica cada despesa sozinho nas categorias do site; o que ficar em dúvida vai para “Outros”, que você revisa antes de publicar. Pode importar o mesmo arquivo de novo: nada se repete.</p>
  <div class="acoes"><button class="btn ok" id="ie">Importar ${out.length} despesas</button></div>`;
  $('#ie').onclick = async () => {
    $('#ie').disabled = true; $('#ie').textContent = 'Importando…';
    try {
      let novas = 0, rep = 0;
      for (let i = 0; i < out.length; i += 400) { const r = await q(sb.rpc('gotas_importar', { p_tipo: 'despesas', p_arquivo: arquivo, p_linhas: out.slice(i, i + 400) })); novas += r.novas; rep += r.repetidas; }
      toast(`Importado: ${novas} novas, ${rep} já existiam.`); location.hash = '#/financeiro/site';
    } catch (x) { $('#ie').disabled = false; $('#ie').textContent = `Importar ${out.length} despesas`; falha(x); }
  };
}

// ---------- PARA ONDE VAI A DOAÇÃO: prévia, Outros em bloco, publicar ----------
async function todas(montar) { let r = [], i = 0; for (;;) { const p = await q(montar().range(i, i + 999)); r = r.concat(p); if (p.length < 1000) return r; i += 1000; } }
const mesISO = (d) => d.slice(0, 7);
const fimDoMes = (m) => { const [a, b] = m.split('-').map(Number); return new Date(Date.UTC(a, b, 0)).toISOString().slice(0, 10); };
async function abaTransparencia(fv, est) {
  const [ult, pub, ativas] = await Promise.all([
    q(sb.from('gotas_despesas').select('data').order('data', { ascending: false }).limit(1)),
    q(sb.from('gotas_transparencia').select('dados,publicado_em').order('publicado_em', { ascending: false }).limit(1)),
    sb.from('gotas_criancas').select('id', { count: 'exact', head: true }).eq('ativo', true).then((r) => r, () => null),
  ]);
  if (!ult.length) { fv.innerHTML = '<div class="vazio">Importe primeiro o extrato do Conta Azul (aba Importar).</div>'; return; }
  const ultima = pub[0]?.dados;
  if (!est) {
    const max = ult[0].data; let fim = mesISO(max);
    if (max !== fimDoMes(fim)) { const d = new Date(fim + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 1); fim = d.toISOString().slice(0, 7); }
    const d0 = new Date(fim + '-01T00:00:00Z'); d0.setUTCMonth(d0.getUTCMonth() - 11);
    est = { ini: d0.toISOString().slice(0, 7), fim, n: ultima?.criancas || '' };
  }
  const p_ini = est.ini + '-01', p_fim = fimDoMes(est.fim);
  fv.innerHTML = `<p class="sub">O site mostra a média mensal do período, dividida pelo número de crianças atendidas. Confira, ajuste o que estiver em “Outros” e publique.</p>
  <div class="card"><div class="row"><label class="f">De<input type="month" id="ti" value="${est.ini}"></label><label class="f">Até<input type="month" id="tf" value="${est.fim}"></label>
  <label class="f">Crianças atendidas (para dividir)<input type="number" min="1" id="tn" value="${esc(est.n)}" placeholder="${ativas?.count ? ativas.count + ' cadastradas ativas' : 'ex.: 120'}"></label></div>
  <button class="btn sec" id="ta">Atualizar prévia</button></div><div id="tp"></div>`;
  $('#ta').onclick = () => abaTransparencia(fv, { ini: $('#ti').value, fim: $('#tf').value, n: $('#tn').value });
  const tp = $('#tp');
  if (!est.n) { tp.innerHTML = `<div class="card"><b>Falta o número de crianças.</b><p class="sub">${ativas?.count ? `Há ${ativas.count} crianças ativas cadastradas no app. ` : ''}Informe quantas crianças o Gotas atende (sede e abrigo, se as despesas dos dois estiverem juntas) e clique em Atualizar prévia.</p></div>`; return; }
  let pv; try { pv = await q(sb.rpc('gotas_transparencia_previa', { p_ini, p_fim, p_criancas: Number(est.n) })); } catch (x) { tp.innerHTML = ''; return falha(x); }
  const [outros, cats] = await Promise.all([
    todas(() => sb.from('gotas_despesas').select('id,data,categoria,descricao,fornecedor,valor').eq('classe', 'outros').gte('data', p_ini).lte('data', p_fim).order('data', { ascending: false })),
    todas(() => sb.from('gotas_despesas').select('categoria,classe,valor').gte('data', p_ini).lte('data', p_fim)),
  ]);
  const porCat = {}; cats.forEach((c) => { const k = c.categoria || '(sem categoria)'; porCat[k] = porCat[k] || { total: 0, cls: {} }; porCat[k].total += Number(c.valor); porCat[k].cls[c.classe] = (porCat[k].cls[c.classe] || 0) + 1; });
  const opCls = (sel, semOutros) => Object.entries(CLS).filter(([k]) => !semOutros || k !== 'outros').map(([k, [n]]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${n}</option>`).join('');
  tp.innerHTML = `
  <div class="card" style="background:#1f2350;color:#fff;margin-top:14px"><div style="letter-spacing:.18em;font-size:12px;color:#aab0ff;font-weight:700">PRÉVIA · PARA ONDE VAI A SUA DOAÇÃO</div>
   <div style="font-size:46px;font-weight:800;line-height:1.1;margin:6px 0 14px">${brl(pv.custo_crianca_mes)} <small style="font-size:16px;font-weight:400;opacity:.8">/ criança / mês</small></div>
   ${pv.classes.map((c) => `<div style="margin:10px 0"><div style="display:flex;justify-content:space-between;font-weight:600"><span>${CLS[c.classe][0]}</span><span>${brl(c.por_crianca_mes)} · ${String(c.pct).replace('.', ',')}%</span></div><div style="height:10px;background:#ffffff1f;border-radius:9px;margin-top:6px"><div style="height:10px;width:${c.pct}%;background:${CLS[c.classe][1]};border-radius:9px"></div></div></div>`).join('')}
   <p style="opacity:.7;font-size:13px;margin-top:12px">Média de ${pv.meses} meses (${dataBR(p_ini)} a ${dataBR(p_fim)}), ${pv.criancas} crianças. Custo total médio: ${brl(pv.custo_mensal)}/mês.</p>
   <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;text-align:center;margin-top:10px">${[[pv.refeicoes_mes ? Math.round(pv.refeicoes_mes) : '—', 'refeições no mês'], [pv.presenca_media != null ? pv.presenca_media + '%' : '—', 'presença média'], [pv.oficinas_mes || '—', 'oficinas no mês']].map(([v, l]) => `<div style="border:1px solid #ffffff2e;border-radius:16px;padding:12px"><b style="font-size:22px">${v}</b><div style="opacity:.75;font-size:13px">${l}</div></div>`).join('')}</div>
   <p style="opacity:.6;font-size:12px;margin-top:8px">Os três números são do mês ${dataBR(pv.mes_indicadores).slice(3)}, tirados do que a equipe registra no app (cardápio, presença e atividades). Sem registro, o site mostra “—”.</p></div>
  <div class="acoes" style="margin:12px 0"><button class="btn ok" id="tpub">Aprovar e publicar no site</button>${ultima ? `<span class="sub">No site hoje: ${brl(ultima.custo_crianca_mes)}/criança/mês, publicado em ${dataHora(pub[0].publicado_em)}.</span>` : '<span class="sub">Ainda não há nada publicado: o site mostra a divisão ilustrativa.</span>'}</div>
  <h2>Outros (${outros.length}) ${outros.length ? '· ' + brl(outros.reduce((s, o) => s + Number(o.valor), 0)) : ''}</h2>
  ${outros.length ? `<p class="sub">O sistema não teve certeza destas. Marque várias, escolha a categoria do site e reclassifique de uma vez. O que ficar aqui aparece como “Outros” no site.</p>
  <div class="card"><div class="row" style="align-items:flex-end"><label class="f" style="margin:0">Mover os marcados para<select id="oc">${opCls('educacao', true)}</select></label>
   <div style="flex:0 0 auto"><button class="btn" id="ob">Reclassificar marcados</button></div></div>
   <label class="chk"><input type="checkbox" id="ol" checked> Ensinar o sistema: vale também para as próximas importações (todas as despesas da mesma categoria do Conta Azul)</label></div>
  <div class="rolar"><table class="t"><tr><th><input type="checkbox" id="oa" title="Marcar todos"></th><th>Data</th><th>Categoria no Conta Azul</th><th>Descrição</th><th>Fornecedor</th><th style="text-align:right">Valor</th></tr>
  ${outros.map((o) => `<tr><td><input type="checkbox" data-o="${o.id}" data-cat="${esc(o.categoria || '')}"></td><td>${dataBR(o.data)}</td><td>${esc(o.categoria || '—')}</td><td>${esc(o.descricao || '')}</td><td>${esc(o.fornecedor || '')}</td><td style="text-align:right">${brl(o.valor)}</td></tr>`).join('')}</table></div>` : '<div class="vazio">Nada em Outros. 👍</div>'}
  <details style="margin-top:18px"><summary style="cursor:pointer;font-weight:700">Ver e corrigir a classificação por categoria do Conta Azul</summary>
  <p class="sub">Mudou aqui, muda para todas as despesas daquela categoria, agora e nas próximas importações.</p>
  <div class="rolar"><table class="t"><tr><th>Categoria no Conta Azul</th><th style="text-align:right">Total no período</th><th>Vai para</th></tr>
  ${Object.entries(porCat).sort((a, b) => b[1].total - a[1].total).map(([k, v]) => { const atual = Object.entries(v.cls).sort((a, b) => b[1] - a[1])[0][0]; return `<tr><td>${esc(k)}</td><td style="text-align:right">${brl(v.total)}</td><td>${k === '(sem categoria)' ? CLS[atual][0] : `<select data-rc="${esc(k)}" style="padding:6px;border-radius:10px;border:1px solid var(--line)">${opCls(atual)}</select>`}</td></tr>`; }).join('')}</table></div></details>`;
  const recarrega = () => abaTransparencia(fv, est);
  $('#tpub').onclick = async () => {
    if (outros.length && !confirm(`Ainda há ${outros.length} despesas em “Outros”. Publicar assim mesmo?`)) return;
    if (!confirm(`Publicar no site: ${brl(pv.custo_crianca_mes)} por criança por mês?`)) return;
    try { await q(sb.rpc('gotas_transparencia_publicar', { p_ini, p_fim, p_criancas: Number(est.n) })); toast('Publicado. O site já mostra os novos números.'); recarrega(); } catch (x) { falha(x); }
  };
  if ($('#oa')) $('#oa').onchange = (ev) => tp.querySelectorAll('[data-o]').forEach((c) => { c.checked = ev.target.checked; });
  if ($('#ob')) $('#ob').onclick = async () => {
    const marc = [...tp.querySelectorAll('[data-o]:checked')]; if (!marc.length) return toast('Marque pelo menos uma despesa.', true);
    const cl = $('#oc').value;
    try {
      const semCat = marc.filter((c) => !c.dataset.cat).map((c) => c.dataset.o);
      if ($('#ol').checked) { for (const cat of new Set(marc.map((c) => c.dataset.cat).filter(Boolean))) await q(sb.rpc('gotas_regra_classe', { p_categoria: cat, p_classe: cl })); }
      const ids = $('#ol').checked ? semCat : marc.map((c) => c.dataset.o);
      for (let i = 0; i < ids.length; i += 200) await q(sb.from('gotas_despesas').update({ classe: cl, classe_manual: true }).in('id', ids.slice(i, i + 200)));
      toast(`${marc.length} despesas movidas para ${CLS[cl][0]}.`); recarrega();
    } catch (x) { falha(x); }
  };
  tp.querySelectorAll('[data-rc]').forEach((s) => { s.onchange = async () => { try { const n = await q(sb.rpc('gotas_regra_classe', { p_categoria: s.dataset.rc, p_classe: s.value })); toast(`${n} despesas reclassificadas.`); recarrega(); } catch (x) { falha(x); } }; });
}
