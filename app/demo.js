// Modo demonstração: imita o Supabase dentro do navegador, com dados fictícios. Nada sai do aparelho.
// Use ?demo=1 (master) ou ?demo=1&papel=professor / moderador / funcionario.
import { relatorioCrianca, relatorioPatrocinio, relatorioGeral } from './relatorio.js';

const FOTOS = ['../img/horta-2.jpg', '../img/apadrinhe.jpg', '../img/padrinho.jpg', '../img/madrinha.jpg'];
const id = () => crypto.randomUUID();
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const diasUteis = (n) => { const out = []; const d = new Date(); while (out.length < n) { d.setDate(d.getDate() - 1); if (d.getDay() > 0 && d.getDay() < 6) out.push(iso(d)); } return out.reverse(); };
const agora = () => new Date().toISOString();

function seed(papel) {
  const T = {};
  const P = (nome, email, p) => ({ id: id(), user_id: id(), nome, email, papel: p, ativo: true, criado_em: agora() });
  T.gotas_perfis = [P('Você (demonstração)', 'demo@exemplo.test', papel), P('Maria Professora', 'maria@exemplo.test', 'professor'), P('João Moderador', 'joao@exemplo.test', 'moderador'), P('Ana Voluntária', 'ana@exemplo.test', 'voluntario')];
  T.gotas_salas = ['Sala de artes', 'Sala de informática', 'Quadra', 'Salão', 'Horta', 'Refeitório'].map((nome) => ({ id: id(), nome }));
  const sala = (n) => T.gotas_salas.find((s) => s.nome === n).id;
  T.gotas_atividades = [['Capoeira', '#f39a2b', 'Salão'], ['Artes', '#f78da7', 'Sala de artes'], ['Informática', '#3944ea', 'Sala de informática'], ['Horta', '#3fbf7f', 'Horta'], ['Esporte', '#fcb900', 'Quadra'], ['Yoga', '#6ccbd3', 'Salão'], ['Roda de acolhimento e floral', '#1f8f8c', 'Salão']].map(([nome, cor, s]) => ({ id: id(), nome, cor, sala_id: sala(s), ativa: true, descricao: '' }));
  T.gotas_atividade_responsaveis = [{ atividade_id: T.gotas_atividades[0].id, perfil_id: T.gotas_perfis[1].id }];
  T.gotas_familias = ['A', 'B', 'C', 'D'].map((x, i) => ({ id: id(), nome_referencia: 'Família Exemplo ' + x, bairro: i % 2 ? 'Brooklin' : 'Campo Belo', telefone: `(11) 90000-000${i + 1}`, criado_em: agora() }));
  T.gotas_familiares = T.gotas_familias.map((f, i) => ({ id: id(), familia_id: f.id, nome: 'Responsável ' + 'ABCD'[i], parentesco: 'Mãe', telefone: f.telefone, responsavel_legal: true, autorizado_buscar: true, contato_emergencia: true }));
  T.gotas_criancas = [['Ana Teste Silva', '2016-03-10', 'Adora desenhar e cuidar da horta', null, 0, 'sede'], ['Bruno Teste Silva', '2013-07-22', 'Capoeira e futebol', 'Amendoim', 0, 'sede'], ['Carla Teste Souza', '2015-01-05', 'Informática e leitura', null, 1, 'sede'], ['Davi Teste Souza', '2017-11-30', 'Música e pandeiro', 'Lactose', 1, 'sede'],
    ['Elisa Teste Lima', '2014-05-18', 'Yoga e pintura', null, 2, 'sede'], ['Felipe Teste Lima', '2012-09-02', 'Computador e esportes', null, 2, 'sede'], ['Gabi Teste Rocha', '2016-08-14', 'Dança e horta', null, 3, 'sede'], ['Heitor Teste Rocha', '2011-12-01', 'Capoeira', null, 3, 'abrigo']]
    .map(([nome, nasc, int, al, f, un]) => ({ id: id(), familia_id: T.gotas_familias[f].id, nome, primeiro_nome: nome.split(' ')[0], nascimento: nasc, interesses: int, alergias: al, unidade: un, apadrinhavel: un === 'sede', ativo: true, criado_em: agora() }));
  const kid = (n) => T.gotas_criancas.find((c) => c.primeiro_nome === n);
  T.gotas_consentimentos = [];
  T.gotas_criancas.filter((c) => c.unidade === 'sede').forEach((c) => ['uso_interno', 'relatorio_padrinho', 'site_redes', 'apadrinhamento_site'].forEach((fin) => T.gotas_consentimentos.push({ id: id(), crianca_id: c.id, finalidade: fin, concedido: !((fin === 'site_redes' && ['Bruno', 'Davi'].includes(c.primeiro_nome)) || (fin === 'relatorio_padrinho' && c.primeiro_nome === 'Gabi')), responsavel_nome: 'Responsável (exemplo)', responsavel_parentesco: 'Mãe', data_assinatura: iso(new Date()), registrado_por: T.gotas_perfis[0].id, registrado_em: agora(), revogado_em: null })));
  T.gotas_doadores = [['PF', 'Madrinha Exemplo', 'madrinha@exemplo.test', 'padrinho', 100], ['PF', 'Padrinho Exemplo', 'padrinho@exemplo.test', 'padrinho', 60], ['PF', 'Amigo Exemplo', 'amigo@exemplo.test', 'amigo', 50], ['PJ', 'Empresa Exemplo Ltda', 'empresa@exemplo.test', 'empresa', 2000], ['PF', 'Doador <b>Antigo</b> Exemplo', 'antigo@exemplo.test', 'padrinho', null], ['PF', 'Visitante Exemplo', null, 'avulso', null]]
    .map(([tipo, nome, email, plano, v], i) => ({ ca_pessoa_id: i % 3 === 2 ? null : 'demo-' + i, recorrencia: v ? 'mensal' : 'unica', email_devolvido: i === 4 ? email : null, id: id(), tipo, nome, email, telefone: '(11) 90000-1111', plano, valor_mensal: v, ativo: i !== 4, conta_azul_nome: nome.toUpperCase(), criado_em: agora() }));
  const doa = (n) => T.gotas_doadores.find((d) => d.nome.startsWith(n));
  T.gotas_apadrinhamentos = [[doa('Madrinha'), kid('Ana')], [doa('Padrinho'), kid('Ana')], [doa('Padrinho'), kid('Bruno')]].map(([d, c]) => ({ id: id(), doador_id: d.id, crianca_id: c.id, valor_mensal: d.valor_mensal, inicio: '2026-01-01', fim: null, criado_em: agora() }));
  T.gotas_patrocinios = [{ id: id(), doador_id: doa('Empresa').id, alvo: 'sala', sala_id: sala('Sala de informática'), atividade_id: null, descricao: 'Reforma dos ar-condicionados da sala de informática', valor: 2000, inicio: '2026-11-01', fim: null }];
  T.gotas_voluntarios = [{ id: id(), tipo: 'PF', nome: 'Ana Voluntária', email: 'ana@exemplo.test', area: 'Artes', status: 'aprovado', antecedentes_ok: true, termo_assinado_em: '2026-10-01', criado_em: agora() }];
  T.gotas_vagas = [['Nutricionista', 'Montar cardápios e acompanhar os nutrientes das refeições.', '🥗', true], ['Professor(a) de informática', 'Uma tarde por semana com a turma de 10 a 14 anos.', '💻', true], ['Fotógrafo(a)', 'Registrar as atividades para os relatórios dos padrinhos.', '📷', false]]
    .map(([titulo, descricao, emoji, urgente], i) => ({ id: id(), titulo, descricao, emoji, urgente, aberta: true, ordem: i + 1 }));
  T.gotas_alimentos = [['Arroz branco cozido', 128, 2.5, 28.1, 0.2, 1.6], ['Feijão carioca cozido', 76, 4.8, 13.6, 0.5, 8.5], ['Frango, peito grelhado', 159, 32, 0, 2.5, 0], ['Carne bovina moída refogada', 212, 26.7, 0, 10.9, 0], ['Alface', 11, 1.3, 1.7, 0.2, 1.8], ['Tomate', 15, 1.1, 3.1, 0.2, 1.2], ['Cenoura cozida', 30, 0.8, 6.7, 0.2, 2.6], ['Pão francês', 300, 8, 58.6, 3.1, 2.3], ['Leite integral', 61, 3.2, 4.7, 3.3, 0], ['Banana prata', 98, 1.3, 26, 0.1, 2]]
    .map(([nome, kcal, proteina_g, carboidrato_g, gordura_g, fibra_g]) => ({ id: id(), nome, kcal, proteina_g, carboidrato_g, gordura_g, fibra_g, fonte: 'TACO' }));
  const al = (n) => T.gotas_alimentos.find((a) => a.nome === n).id;
  T.gotas_receitas = ['Arroz e feijão', 'Frango grelhado', 'Carne moída com legumes', 'Salada verde', 'Pão com leite', 'Fruta'].map((nome) => ({ id: id(), nome }));
  const rc = (n) => T.gotas_receitas.find((r) => r.nome === n).id;
  T.gotas_receita_itens = [['Arroz e feijão', 'Arroz branco cozido', 120], ['Arroz e feijão', 'Feijão carioca cozido', 90], ['Frango grelhado', 'Frango, peito grelhado', 90], ['Carne moída com legumes', 'Carne bovina moída refogada', 70], ['Carne moída com legumes', 'Cenoura cozida', 30], ['Salada verde', 'Alface', 20], ['Salada verde', 'Tomate', 30], ['Pão com leite', 'Pão francês', 50], ['Pão com leite', 'Leite integral', 200], ['Fruta', 'Banana prata', 80]]
    .map(([r, a, g]) => ({ receita_id: rc(r), alimento_id: al(a), gramas_por_porcao: g }));
  const dias = diasUteis(5);
  T.gotas_presencas = []; T.gotas_refeicoes = []; T.gotas_refeicao_itens = []; T.gotas_aulas = []; T.gotas_aula_criancas = []; T.gotas_fotos = []; T.gotas_foto_criancas = [];
  const sede = T.gotas_criancas.filter((c) => c.unidade === 'sede');
  dias.forEach((d, i) => {
    T.gotas_criancas.forEach((c) => T.gotas_presencas.push({ crianca_id: c.id, data: d, presente: !(c.primeiro_nome === 'Felipe' && i >= 2) }));
    const al2 = { id: id(), data: d, tipo: 'almoco' }, la = { id: id(), data: d, tipo: 'lanche' };
    T.gotas_refeicoes.push(al2, la);
    ['Arroz e feijão', i % 2 ? 'Frango grelhado' : 'Carne moída com legumes', 'Salada verde'].forEach((r) => T.gotas_refeicao_itens.push({ refeicao_id: al2.id, receita_id: rc(r), porcoes: 1 }));
    ['Pão com leite', 'Fruta'].forEach((r) => T.gotas_refeicao_itens.push({ refeicao_id: la.id, receita_id: rc(r), porcoes: 1 }));
    T.gotas_atividades.filter((a, j) => (i + j) % 3 === 0).forEach((a) => {
      const au = { id: id(), atividade_id: a.id, sala_id: a.sala_id, data: d, resumo: `${a.nome}: trabalho em grupo`, registrado_por: T.gotas_perfis[1].id, criado_em: agora() };
      T.gotas_aulas.push(au);
      sede.filter((c, k) => (k + i) % 3 !== 0 && !(c.primeiro_nome === 'Felipe' && i >= 2)).forEach((c) => T.gotas_aula_criancas.push({ aula_id: au.id, crianca_id: c.id }));
    });
  });
  const aulas = T.gotas_aulas;
  [[0, 'aprovada', ['Ana', 'Carla'], true], [1, 'aprovada', ['Ana'], false], [2, 'pendente', ['Bruno', 'Elisa'], false], [3, 'pendente', ['Gabi'], false]].forEach(([k, st, ks, site], i) => {
    const f = { id: id(), aula_id: aulas[aulas.length - 1 - i].id, storage_path: 'demo:' + FOTOS[k], legenda: ['Colhendo alface na horta', 'Pintura em grupo', 'Roda de capoeira', 'Dança'][k], enviada_por: T.gotas_perfis[1].id, enviada_em: agora(), status: st, pode_site_redes: site, moderado_por: st === 'aprovada' ? T.gotas_perfis[2].id : null, moderado_em: st === 'aprovada' ? agora() : null };
    T.gotas_fotos.push(f); ks.forEach((n) => T.gotas_foto_criancas.push({ foto_id: f.id, crianca_id: kid(n).id }));
  });
  T.gotas_cadastros_site = [{ id: id(), tipo: 'voluntario', pessoa: 'PF', nome: 'Paula Nutricionista (exemplo)', email: 'paula@exemplo.test', telefone: '(11) 90000-2222', interesse: 'Nutricionista', mensagem: 'Posso às quartas.', status: 'novo', criado_em: agora() },
    { id: id(), tipo: 'doador', pessoa: 'PF', nome: 'Rafael Padrinho (exemplo)', email: 'rafael@exemplo.test', interesse: 'Apadrinhar Carla (11 anos) ref ' + kid('Carla').id.slice(0, 8), status: 'novo', criado_em: agora() }];
  T.gotas_chat_mensagens = [{ vid: 'v1', papel: 'user', conteudo: 'Como funciona o apadrinhamento?', criado_em: agora() }, { vid: 'v1', papel: 'assistant', conteudo: 'Você escolhe a criança pelo primeiro nome, idade e interesses e recebe toda semana um relatório…', criado_em: agora() }];
  T.gotas_visitas = Array.from({ length: 40 }, (_, i) => ({ id: id(), visitante: 'v' + (i % 23), criado_em: new Date(Date.now() - i * 15 * 36e5).toISOString(), origem: i % 3 ? 'https://www.instagram.com/' : '', aparelho: i % 4 ? 'celular' : 'computador', duracao_s: 30 + (i * 17) % 200, rolagem: 40 + i % 60, secoes: { 'quem-somos': 8000, 'como-ajudar': 12000 + i * 100, voluntariado: 6000 }, cliques: i % 5 ? {} : { doe_agora: 1, whatsapp: i % 2 } }));
  T.gotas_despesas = [['Compra de hortifrúti', 'Alimentação', 640, null], ['Material de artes', 'Material pedagógico', 280, sala('Sala de artes')], ['Manutenção ar-condicionado', 'Manutenção', 1450, sala('Sala de informática')], ['Gás de cozinha', 'Alimentação', 130, null]]
    .map(([descricao, categoria, valor, sala_id], i) => ({ id: id(), chave: 'demo' + i, data: dias[i] || dias[0], descricao, categoria, valor, sala_id, atividade_id: null }));
  T.gotas_recebimentos = [{ id: id(), chave: 'r1', data_pagamento: dias[3], valor: 100, pagador_nome: 'MADRINHA EXEMPLO', doador_id: doa('Madrinha').id, agradecimento_status: 'pendente' }, { id: id(), chave: 'r2', data_pagamento: dias[4], valor: 80, pagador_nome: 'FULANO SEM CADASTRO', doador_id: null, agradecimento_status: 'sem_doador' }];
  T.gotas_envios = [];
  T.gotas_importacoes = [];
  return T;
}

export function criarDemo() {
  const papel = new URLSearchParams(location.search).get('papel') || 'master';
  const T = seed(papel), EU = T.gotas_perfis[0], arquivos = {};
  const temC = (c, fin) => { const r = T.gotas_consentimentos.filter((x) => x.crianca_id === c && x.finalidade === fin && !x.revogado_em).sort((a, b) => b.registrado_em.localeCompare(a.registrado_em))[0]; return !!(r && r.concedido); };
  const macros = () => T.gotas_refeicoes.map((r) => {
    const its = T.gotas_refeicao_itens.filter((i) => i.refeicao_id === r.id); const m = { refeicao_id: r.id, data: r.data, tipo: r.tipo, kcal: 0, proteina_g: 0, carboidrato_g: 0, gordura_g: 0, fibra_g: 0 };
    its.forEach((i) => T.gotas_receita_itens.filter((x) => x.receita_id === i.receita_id).forEach((x) => { const a = T.gotas_alimentos.find((y) => y.id === x.alimento_id); const f = x.gramas_por_porcao * i.porcoes / 100; ['kcal', 'proteina_g', 'carboidrato_g', 'gordura_g', 'fibra_g'].forEach((k) => { m[k] = Math.round((m[k] + a[k] * f) * 10) / 10; }); }));
    m.pratos = its.map((i) => T.gotas_receitas.find((x) => x.id === i.receita_id)?.nome).sort().join(', '); return m;
  });
  const tabela = (t) => t === 'gotas_v_refeicao_macros' ? macros() : (T[t] ||= []);
  const DEF = { gotas_fotos: () => ({ status: 'pendente', pode_site_redes: false, enviada_por: EU.id, enviada_em: agora() }), gotas_aulas: () => ({ registrado_por: EU.id, criado_em: agora() }), gotas_consentimentos: () => ({ registrado_por: EU.id, registrado_em: agora() }), gotas_criancas: () => ({ ativo: true, criado_em: agora() }), gotas_doadores: () => ({ ativo: true, criado_em: agora() }), gotas_apadrinhamentos: () => ({ criado_em: agora(), inicio: iso(new Date()) }), gotas_cadastros_site: () => ({ status: 'novo' }) };
  const SEM_ID = ['gotas_presencas', 'gotas_aula_criancas', 'gotas_foto_criancas', 'gotas_refeicao_itens', 'gotas_receita_itens', 'gotas_atividade_responsaveis'];
  const res = (data, error) => ({ data, error: error ? { message: error } : null });

  class Q {
    constructor(t) { this.t = t; this.f = []; this.op = 'select'; this.ord = []; }
    select(c, o) { if (this.op === 'select') { this.head = o?.head; this.cnt = o?.count; } else this.ret = true; return this; }
    eq(k, v) { this.f.push((r) => String(r[k]) === String(v)); return this; }
    neq(k, v) { this.f.push((r) => String(r[k]) !== String(v)); return this; }
    in(k, a) { const s = a.map(String); this.f.push((r) => s.includes(String(r[k]))); return this; }
    gte(k, v) { this.f.push((r) => r[k] != null && String(r[k]) >= String(v)); return this; }
    gt(k, v) { this.f.push((r) => r[k] != null && Number(r[k]) > Number(v)); return this; }
    lte(k, v) { this.f.push((r) => r[k] != null && String(r[k]) <= String(v)); return this; }
    is(k, v) { this.f.push((r) => (r[k] ?? null) === v); return this; }
    not(k, op, v) { this.f.push((r) => (r[k] ?? null) !== v); return this; }
    or() { return this; }
    order(k, o) { this.ord.push([k, o?.ascending !== false]); return this; }
    limit(n) { this.lim = n; return this; }
    range(a, b) { this.ini = a; this.lim = b + 1; return this; }
    single() { this.one = 's'; return this; }
    maybeSingle() { this.one = 'm'; return this; }
    insert(r) { this.op = 'insert'; this.rows = [].concat(r); return this; }
    update(o) { this.op = 'update'; this.patch = o; return this; }
    upsert(r, o) { this.op = 'upsert'; this.rows = [].concat(r); this.conf = (o?.onConflict || 'id').split(','); return this; }
    delete() { this.op = 'delete'; return this; }
    then(ok, er) { let r; try { r = this.run(); } catch (e) { r = res(null, e.message); } return Promise.resolve(r).then(ok, er); }
    run() {
      const tab = tabela(this.t), filtra = (r) => this.f.every((f) => f(r));
      let out;
      if (this.op === 'select') out = tab.filter(filtra);
      else if (this.op === 'insert') {
        out = this.rows.map((r) => { const n = { ...(DEF[this.t]?.() || {}), ...(SEM_ID.includes(this.t) ? {} : { id: id() }), ...r }; tab.push(n); return n; });
        if (this.t === 'gotas_perfis' && papel !== 'master') return res(null, 'permission denied (row-level security)');
      } else if (this.op === 'upsert') {
        out = this.rows.map((r) => { const ex = tab.find((x) => this.conf.every((k) => String(x[k]) === String(r[k]))); if (ex) return Object.assign(ex, r); const n = { ...(SEM_ID.includes(this.t) ? {} : { id: id() }), ...r }; tab.push(n); return n; });
      } else if (this.op === 'update') {
        out = tab.filter(filtra);
        if (this.t === 'gotas_fotos' && 'status' in this.patch && !['master', 'moderador'].includes(papel)) return res(null, 'Só moderador aprova fotos.');
        out.forEach((r) => { Object.assign(r, this.patch); if (this.t === 'gotas_fotos' && ('status' in this.patch)) { r.moderado_por = EU.id; r.moderado_em = agora(); } });
      } else if (this.op === 'delete') { out = tab.filter(filtra); T[this.t] = tab.filter((r) => !filtra(r)); }
      if (this.op !== 'select' && !this.ret) return res(null);
      out = out.map((r) => ({ ...r }));
      for (const [k, asc] of this.ord.slice().reverse()) out.sort((a, b) => (String(a[k] ?? '') < String(b[k] ?? '') ? -1 : String(a[k] ?? '') > String(b[k] ?? '') ? 1 : 0) * (asc ? 1 : -1));
      if (this.lim) out = out.slice(this.ini || 0, this.lim);
      if (this.head) return { data: null, count: out.length, error: null };
      if (this.one) return out.length || this.one === 'm' ? res(out[0] ?? null) : res(null, 'Registro não encontrado');
      return res(out);
    }
  }

  const ent = (ini, fim) => (d) => d >= ini && d <= fim;
  const fotoRel = (fs) => fs.filter((f) => f.status === 'aprovada' && T.gotas_foto_criancas.filter((x) => x.foto_id === f.id).every((x) => temC(x.crianca_id, 'relatorio_padrinho'))).map((f) => ({ path: f.storage_path, legenda: f.legenda, data: f.enviada_em.slice(0, 10) }));
  const RPC = {
    gotas_entrar: () => ({ id: EU.id, nome: EU.nome, papel: EU.papel, email: EU.email }),
    gotas_painel: () => ({ criancas_ativas: T.gotas_criancas.filter((c) => c.ativo).length, presentes_hoje: T.gotas_presencas.filter((p) => p.data === iso(new Date()) && p.presente).length, fotos_pendentes: T.gotas_fotos.filter((f) => f.status === 'pendente').length,
      cadastros_novos: T.gotas_cadastros_site.filter((c) => c.status === 'novo').length, sem_padrinho: T.gotas_criancas.filter((c) => c.apadrinhavel && !T.gotas_apadrinhamentos.some((a) => a.crianca_id === c.id)).length,
      sem_consentimento: T.gotas_criancas.filter((c) => c.ativo && !temC(c.id, 'relatorio_padrinho')).length, faltas_seguidas: T.gotas_criancas.filter((c) => c.primeiro_nome === 'Felipe').map((c) => ({ id: c.id, nome: c.nome })),
      mes_despesas: T.gotas_despesas.reduce((s, d) => s + d.valor, 0), mes_recebido: T.gotas_recebimentos.reduce((s, d) => s + d.valor, 0) }),
    gotas_tem_consentimento: ({ c, fin }) => temC(c, fin),
    gotas_relatorio_crianca: ({ c, ini, fim }) => {
      const k = T.gotas_criancas.find((x) => x.id === c), dentro = ent(ini, fim);
      const pres = T.gotas_presencas.filter((p) => p.crianca_id === c && p.presente && dentro(p.data)).map((p) => p.data);
      const aulas = T.gotas_aulas.filter((a) => dentro(a.data) && T.gotas_aula_criancas.some((x) => x.aula_id === a.id && x.crianca_id === c));
      return { crianca: { id: c, primeiro_nome: k.primeiro_nome, idade: new Date().getFullYear() - +k.nascimento.slice(0, 4) }, periodo: { ini, fim }, dias_presente: pres.length, dias_com_atividade: new Set(T.gotas_presencas.filter((p) => dentro(p.data)).map((p) => p.data)).size,
        atividades: aulas.sort((a, b) => a.data.localeCompare(b.data)).map((a) => { const t = T.gotas_atividades.find((x) => x.id === a.atividade_id); return { data: a.data, atividade: t.nome, cor: t.cor, resumo: a.resumo }; }),
        fotos: fotoRel(T.gotas_fotos.filter((f) => T.gotas_foto_criancas.some((x) => x.foto_id === f.id && x.crianca_id === c))),
        refeicoes: macros().filter((m) => pres.includes(m.data)) };
    },
    gotas_relatorio_patrocinio: ({ pid, ini, fim }) => {
      const p = T.gotas_patrocinios.find((x) => x.id === pid), dentro = ent(ini, fim);
      const aulas = T.gotas_aulas.filter((a) => dentro(a.data) && (p.alvo === 'geral' || (p.alvo === 'sala' && a.sala_id === p.sala_id) || (p.alvo === 'atividade' && a.atividade_id === p.atividade_id)));
      const ids = aulas.map((a) => a.id);
      return { patrocinio: { alvo: p.alvo, descricao: p.descricao, sala: T.gotas_salas.find((s) => s.id === p.sala_id)?.nome, atividade: T.gotas_atividades.find((s) => s.id === p.atividade_id)?.nome }, periodo: { ini, fim },
        aulas: aulas.map((a) => { const t = T.gotas_atividades.find((x) => x.id === a.atividade_id); return { data: a.data, atividade: t.nome, cor: t.cor, resumo: a.resumo, criancas: T.gotas_aula_criancas.filter((x) => x.aula_id === a.id).length }; }),
        criancas_atendidas: new Set(T.gotas_aula_criancas.filter((x) => ids.includes(x.aula_id)).map((x) => x.crianca_id)).size,
        fotos: fotoRel(T.gotas_fotos.filter((f) => ids.includes(f.aula_id))), despesas: T.gotas_despesas.filter((d) => dentro(d.data) && ((p.alvo === 'sala' && d.sala_id === p.sala_id) || (p.alvo === 'atividade' && d.atividade_id === p.atividade_id))) };
    },
    gotas_relatorio_geral: ({ ini, fim }) => {
      const dentro = ent(ini, fim), pres = T.gotas_presencas.filter((p) => p.presente && dentro(p.data));
      const at = {}; T.gotas_aulas.filter((a) => dentro(a.data)).forEach((a) => { const t = T.gotas_atividades.find((x) => x.id === a.atividade_id); (at[t.nome] ||= { atividade: t.nome, cor: t.cor, aulas: 0, k: new Set() }).aulas++; T.gotas_aula_criancas.filter((x) => x.aula_id === a.id).forEach((x) => at[t.nome].k.add(x.crianca_id)); });
      const cat = {}; T.gotas_despesas.forEach((d) => { cat[d.categoria] = (cat[d.categoria] || 0) + d.valor; });
      return { periodo: { ini, fim }, criancas_atendidas: new Set(pres.map((p) => p.crianca_id)).size, presencas: pres.length, refeicoes_servidas: pres.length * 2,
        atividades: Object.values(at).map((a) => ({ atividade: a.atividade, cor: a.cor, aulas: a.aulas, criancas: a.k.size })), fotos: fotoRel(T.gotas_fotos).slice(0, 6), cardapio: [],
        despesas_por_categoria: Object.entries(cat).map(([categoria, valor]) => ({ categoria, valor })) };
    },
    gotas_importar: ({ p_tipo, p_linhas }) => {
      let novas = 0, rep = 0, sem = 0; const tab = p_tipo === 'despesas' ? T.gotas_despesas : T.gotas_recebimentos;
      p_linhas.forEach((l) => { if (tab.some((x) => x.chave === l.chave)) return rep++; novas++;
        if (p_tipo === 'despesas') tab.push({ id: id(), ...l });
        else { const d = T.gotas_doadores.find((x) => (x.conta_azul_nome || x.nome).toLowerCase() === String(l.pagador_nome || '').toLowerCase().trim()); if (!d) sem++; tab.push({ id: id(), ...l, doador_id: d?.id || null, agradecimento_status: d ? 'pendente' : 'sem_doador' }); } });
      return { novas, repetidas: rep, sem_doador: sem };
    },
  };
  const comUrl = (r) => { (r.fotos || []).forEach((f) => { f.url = f.path.startsWith('demo:') ? f.path.slice(5) : arquivos[f.path]; }); return r; };
  const FN = {
    'gotas-relatorios': ({ acao, envio_id }) => {
      if (acao === 'link') return { ok: true, link: location.origin + location.pathname + '#relatorio-demo' };
      if (acao === 'enviar') return { ok: true, envios: [{ id: envio_id, status: 'rascunho', erro: 'No modo demonstração nada é enviado.' }] };
      const fim = iso(new Date(Date.now() - 864e5)), ini = iso(new Date(Date.now() - 7 * 864e5)), out = [];
      const novo = (e) => { const n = { id: id(), status: 'rascunho', criado_em: agora(), periodo_ini: ini, periodo_fim: fim, ...e }; T.gotas_envios.unshift(n); out.push({ id: n.id, status: 'rascunho' }); };
      if (acao === 'semanal') {
        T.gotas_apadrinhamentos.forEach((a) => { if (!temC(a.crianca_id, 'relatorio_padrinho')) return out.push({ pulado: 'sem autorização' }); const r = comUrl(RPC.gotas_relatorio_crianca({ c: a.crianca_id, ini, fim })); novo({ tipo: 'semanal_padrinho', doador_id: a.doador_id, crianca_id: a.crianca_id, assunto: `A semana de ${r.crianca.primeiro_nome} no Gotas`, html: relatorioCrianca(r, { saudacao: 'Olá!' }) }); });
        T.gotas_patrocinios.forEach((p) => novo({ tipo: 'semanal_patrocinio', doador_id: p.doador_id, patrocinio_id: p.id, assunto: 'Relatório semanal do seu patrocínio no Gotas', html: relatorioPatrocinio(comUrl(RPC.gotas_relatorio_patrocinio({ pid: p.id, ini, fim }))) }));
      } else T.gotas_recebimentos.filter((r) => r.agradecimento_status === 'pendente' && r.doador_id && !T.gotas_envios.some((e) => e.recebimento_id === r.id)).forEach((r) =>
        novo({ tipo: 'agradecimento', doador_id: r.doador_id, recebimento_id: r.id, assunto: 'Obrigado pela sua doação ao Gotas! 🌼', html: relatorioGeral(comUrl(RPC.gotas_relatorio_geral({ ini, fim })), { intro: `Recebemos sua doação de R$ ${r.valor}. Muito obrigado!` }) }));
      return { ok: true, envios: out };
    },
    'gotas-contaazul': ({ acao, doador_id }) => {
      if (acao === 'cobrar_doador') { const d = T.gotas_doadores.find((x) => x.id === doador_id); const v = Number(d?.valor_cobranca || d?.valor_mensal || 0); const venc = iso(new Date(Date.now() + 5 * 864e5));
        tabela('gotas_ca_cobrancas').push({ id: id(), doador_id, vencimento: venc, valor: v, status: 'simulado' }); return { ok: true, modo: 'teste', simulado: true, parcelas: 1, primeiro_vencimento: venc, valor: v }; }
      if (acao === 'status') return { ok: true, app_configurado: false, conectado: false, emissao: 'teste', ultima_sync: null, ultimo_erro: '', cobrancas_geradas: 0 };
      return { ok: false, erro: 'No modo demonstração o Conta Azul não é chamado.' };
    },
    'gotas-admin': ({ acao, nome, email, papel: p }) => { if (acao === 'criar') T.gotas_perfis.push({ id: id(), nome, email, papel: p, ativo: true, user_id: null }); return { ok: true }; },
  };
  return {
    from: (t) => new Q(t),
    rpc: (n, a) => Promise.resolve(RPC[n] ? res(RPC[n](a || {})) : res(null, 'função ' + n + ' não existe no demo')),
    auth: { getSession: async () => ({ data: { session: { user: { email: EU.email } } } }), signInWithPassword: async () => ({ error: null }), signOut: async () => ({}), updateUser: async () => ({ error: null }) },
    functions: { invoke: async (n, { body }) => ({ data: FN[n](body), error: null }) },
    storage: { from: () => ({
      upload: async (path, blob) => { arquivos[path] = URL.createObjectURL(blob); return res({ path }); },
      createSignedUrl: async (path) => res({ signedUrl: path.startsWith('demo:') ? path.slice(5) : arquivos[path] || FOTOS[0] }),
      createSignedUrls: async (paths) => res(paths.map((path) => ({ path, signedUrl: path.startsWith('demo:') ? path.slice(5) : arquivos[path] || FOTOS[0] }))),
    }) },
  };
}
