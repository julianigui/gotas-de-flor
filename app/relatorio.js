// Modelos dos relatórios (e-mail). Funções puras: rodam no app (prévia) e na função de envio (Deno).
// Fotos já devem vir com .url (link assinado).
const C = { navy: '#23285f', teal: '#1f8f8c', orange: '#f39a2b', ink: '#1d2147', muted: '#5d6280', paper: '#f7f8fb' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const TIPO = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche', jantar: 'Jantar' };
const d = (s) => { const [y, m, dd] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, dd); };
const dm = (s) => { const x = d(s); return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}`; };
const dia = (s) => DIAS[d(s).getDay()];
const brl = (v) => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n0 = (v) => Math.round(Number(v || 0));

function casca(titulo, pre, corpo, rodape) {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title></head>
<body style="margin:0;background:${C.paper};font-family:Arial,Helvetica,sans-serif;color:${C.ink}">
<div style="display:none;max-height:0;overflow:hidden">${esc(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:18px;overflow:hidden">
<tr><td style="background:${C.navy};padding:22px 26px;color:#fff"><div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.75">Gotas de Flor com Amor</div>
<div style="font-size:24px;font-weight:bold;margin-top:6px">${esc(titulo)}</div></td></tr>
${corpo}
<tr><td style="padding:22px 26px;background:${C.paper};font-size:12px;color:${C.muted};line-height:1.6">${rodape || ''}
Gotas de Flor com Amor · Brooklin/Campo Belo, São Paulo · WhatsApp (11) 98879-2324 · gotasdeflor@gotasdeflor.org.br<br>
Fotos publicadas somente com autorização da família. Por favor, não compartilhe as imagens das crianças.</td></tr>
</table></td></tr></table></body></html>`;
}
const bloco = (titulo, html) => `<tr><td style="padding:22px 26px 6px"><div style="font-size:13px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:${C.teal};margin-bottom:12px">${esc(titulo)}</div>${html}</td></tr>`;
const numeros = (itens) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${itens.map(([v, l]) =>
  `<td align="center" style="padding:14px 6px;background:${C.paper};border-radius:12px;border:4px solid #fff"><div style="font-size:26px;font-weight:bold;color:${C.navy}">${esc(v)}</div><div style="font-size:12px;color:${C.muted}">${esc(l)}</div></td>`).join('')}</tr></table>`;
function fotos(lista) {
  const f = (lista || []).filter((x) => x.url).slice(0, 6);
  if (!f.length) return '';
  let h = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">';
  for (let i = 0; i < f.length; i += 2) {
    h += '<tr>' + [f[i], f[i + 1]].map((x) => x ? `<td width="50%" valign="top" style="padding:4px"><img src="${esc(x.url)}" alt="" width="270" style="width:100%;max-width:270px;height:auto;border-radius:12px;display:block">${x.legenda ? `<div style="font-size:12px;color:${C.muted};margin-top:4px">${esc(x.legenda)}</div>` : ''}</td>` : '<td width="50%"></td>').join('') + '</tr>';
  }
  return bloco('Fotos da semana', h + '</table>');
}
const linhaAtiv = (a, extra) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eceef5"><span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${esc(a.cor || C.teal)};margin-right:8px"></span><b>${esc(a.atividade)}</b> <span style="color:${C.muted};font-size:13px">· ${esc(dia(a.data))} ${dm(a.data)}</span>${a.resumo ? `<div style="font-size:13px;color:${C.muted};margin:3px 0 0 18px">${esc(a.resumo)}</div>` : ''}${extra || ''}</td></tr>`;

export function relatorioCrianca(r, opt = {}) {
  const nome = r.crianca?.primeiro_nome || 'Seu afilhado';
  const ref = (r.refeicoes || []);
  const kcal = ref.length ? n0(ref.reduce((s, x) => s + Number(x.kcal || 0), 0) / Math.max(1, r.dias_presente || 1)) : 0;
  const prot = ref.length ? n0(ref.reduce((s, x) => s + Number(x.proteina_g || 0), 0) / Math.max(1, r.dias_presente || 1)) : 0;
  const porDia = {};
  ref.forEach((x) => { (porDia[x.data] ||= []).push(x); });
  const cardapio = Object.keys(porDia).sort().map((k) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eceef5;font-size:13px"><b style="text-transform:capitalize">${esc(dia(k))} ${dm(k)}</b><br>${porDia[k].map((x) => `${esc(TIPO[x.tipo] || x.tipo)}: ${esc(x.pratos)} <span style="color:${C.muted}">(${n0(x.kcal)} kcal)</span>`).join('<br>')}</td></tr>`).join('');
  const corpo =
    `<tr><td style="padding:24px 26px 4px;font-size:16px;line-height:1.6">${esc(opt.saudacao || 'Olá!')} Veja como foi a semana de <b>${esc(nome)}</b>${r.crianca?.idade ? ` (${esc(r.crianca.idade)} anos)` : ''} no Gotas, de ${dm(r.periodo.ini)} a ${dm(r.periodo.fim)}. Obrigado por fazer parte disso. 🌼</td></tr>` +
    bloco('A semana em números', numeros([[`${r.dias_presente || 0}/${r.dias_com_atividade || 0}`, 'dias presente'], [(r.atividades || []).length, 'atividades'], [kcal ? `${kcal}` : '—', 'kcal por dia no Gotas'], [prot ? `${prot} g` : '—', 'proteína por dia']])) +
    ((r.atividades || []).length ? bloco('O que fez', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${r.atividades.map((a) => linhaAtiv(a)).join('')}</table>`) : '') +
    fotos(r.fotos) +
    (cardapio ? bloco('O que comeu', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cardapio}</table>`) : '');
  return casca(`A semana de ${nome}`, `${nome} esteve presente em ${r.dias_presente || 0} dias e participou de ${(r.atividades || []).length} atividades.`, corpo, opt.rodape);
}

export function relatorioPatrocinio(r, opt = {}) {
  const p = r.patrocinio || {};
  const alvo = p.alvo === 'sala' ? `a ${p.sala}` : p.alvo === 'atividade' ? `a atividade ${p.atividade}` : 'o Gotas';
  const desp = (r.despesas || []);
  const corpo =
    `<tr><td style="padding:24px 26px 4px;font-size:16px;line-height:1.6">${esc(opt.saudacao || 'Olá!')} Este é o relatório de ${dm(r.periodo.ini)} a ${dm(r.periodo.fim)} sobre <b>${esc(alvo)}</b>, que a sua empresa apoia${p.descricao ? ` (${esc(p.descricao)})` : ''}.</td></tr>` +
    bloco('Resumo', numeros([[(r.aulas || []).length, 'atividades realizadas'], [r.criancas_atendidas || 0, 'crianças atendidas'], [desp.length ? brl(desp.reduce((s, x) => s + Number(x.valor || 0), 0)) : '—', 'investido no período']])) +
    ((r.aulas || []).length ? bloco('Atividades', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${r.aulas.map((a) => linhaAtiv(a, `<div style="font-size:12px;color:${C.muted};margin-left:18px">${esc(a.criancas)} crianças</div>`)).join('')}</table>`) : '') +
    fotos(r.fotos) +
    (desp.length ? bloco('Para onde foi o recurso', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${desp.map((x) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eceef5;font-size:13px">${dm(x.data)} · ${esc(x.descricao)}</td><td align="right" style="padding:6px 0;border-bottom:1px solid #eceef5;font-size:13px;white-space:nowrap">${brl(x.valor)}</td></tr>`).join('')}</table>`) : '');
  return casca('Relatório do seu patrocínio', `${(r.aulas || []).length} atividades e ${r.criancas_atendidas || 0} crianças atendidas no período.`, corpo, opt.rodape);
}

export function relatorioGeral(r, opt = {}) {
  const cats = (r.despesas_por_categoria || []);
  const tot = cats.reduce((s, x) => s + Number(x.valor || 0), 0);
  const corpo =
    `<tr><td style="padding:24px 26px 4px;font-size:16px;line-height:1.6">${esc(opt.saudacao || 'Olá!')} ${esc(opt.intro || 'Muito obrigado pela sua doação.')} Veja o que ela ajudou a fazer no Gotas de ${dm(r.periodo.ini)} a ${dm(r.periodo.fim)}.</td></tr>` +
    bloco('A semana em números', numeros([[r.criancas_atendidas || 0, 'crianças atendidas'], [r.refeicoes_servidas || 0, 'refeições servidas'], [(r.atividades || []).reduce((s, a) => s + Number(a.aulas || 0), 0), 'atividades']])) +
    ((r.atividades || []).length ? bloco('Atividades', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${r.atividades.map((a) => `<tr><td style="padding:7px 0;border-bottom:1px solid #eceef5;font-size:14px"><span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${esc(a.cor || C.teal)};margin-right:8px"></span>${esc(a.atividade)}</td><td align="right" style="padding:7px 0;border-bottom:1px solid #eceef5;font-size:13px;color:${C.muted}">${esc(a.aulas)} aulas · ${esc(a.criancas)} crianças</td></tr>`).join('')}</table>`) : '') +
    fotos(r.fotos) +
    (tot ? bloco('Como usamos o dinheiro neste mês', `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cats.map((x) => { const p = Math.round(100 * x.valor / tot); return `<tr><td style="padding:6px 0;font-size:13px">${esc(x.categoria)}<div style="height:8px;background:#eceef5;border-radius:4px;margin-top:4px"><div style="height:8px;width:${p}%;background:${C.orange};border-radius:4px"></div></div></td><td align="right" valign="bottom" style="padding:6px 0 6px 12px;font-size:13px;white-space:nowrap">${p}%</td></tr>`; }).join('')}</table>`) : '');
  return casca('Notícias do Gotas', `${r.criancas_atendidas || 0} crianças atendidas e ${r.refeicoes_servidas || 0} refeições servidas na semana.`, corpo, opt.rodape);
}

export function textoWhatsApp(tipo, r, link) {
  if (tipo === 'crianca') return `Olá! Chegou o relatório da semana de ${r.crianca?.primeiro_nome} no Gotas de Flor 🌼: ${r.dias_presente} dias presente e ${(r.atividades || []).length} atividades. Veja as fotos e o cardápio: ${link}`;
  if (tipo === 'patrocinio') return `Olá! Relatório do patrocínio no Gotas de Flor: ${(r.aulas || []).length} atividades e ${r.criancas_atendidas} crianças atendidas. Veja: ${link}`;
  return `Olá! Notícias do Gotas de Flor 🌼: ${r.criancas_atendidas} crianças atendidas e ${r.refeicoes_servidas} refeições servidas na semana. Veja: ${link}`;
}
