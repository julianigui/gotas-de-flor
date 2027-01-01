// Filtros das telas de cadastro. Cada grupo: [id, título, [[valor, rótulo, teste(registro)], ...]].
// Dentro do grupo vale qualquer uma das opções marcadas; entre grupos, todas precisam valer.
const EMAIL = /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]{2,}$/;
const vazio = (v) => v === null || v === undefined || String(v).trim() === '';
// 'sem' | 'errado' (mal escrito, ou o servidor devolveu) | 'ok'
export const situacaoEmail = (r) => vazio(r.email) ? 'sem' : !EMAIL.test(String(r.email).trim()) || String(r.email_devolvido || '').toLowerCase() === String(r.email).trim().toLowerCase() ? 'errado' : 'ok';
const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const vigente = (r) => !r.fim || r.fim >= hoje();

const SITUACAO = (campo, sim, nao) => ['situacao', 'Situação', [['sim', sim, (r) => r[campo] !== false], ['nao', nao, (r) => r[campo] === false]]];
const DO_EMAIL = ['email', 'E-mail', [['ok', 'Certo', (r) => situacaoEmail(r) === 'ok'], ['errado', 'Errado ou devolvido', (r) => situacaoEmail(r) === 'errado'], ['sem', 'Sem e-mail', (r) => situacaoEmail(r) === 'sem']]];
const SEM_FONE = ['sem_telefone', 'Sem telefone', (r) => vazio(r.telefone)];
const TIPO = ['tipo', 'Tipo', [['PF', 'Pessoa física', (r) => r.tipo !== 'PJ'], ['PJ', 'Empresa', (r) => r.tipo === 'PJ']]];

export const FILTROS = {
  doadores: [SITUACAO('ativo', 'Ativo', 'Inativo'),
    ['ca', 'Conta Azul', [['sim', 'Está no Conta Azul', (r) => !vazio(r.ca_pessoa_id)], ['nao', 'Não está no Conta Azul', (r) => vazio(r.ca_pessoa_id)]]],
    DO_EMAIL,
    ['plano', 'Plano', [['padrinho', 'Padrinho ou madrinha'], ['amigo', 'Amigo do Gotas'], ['empresa', 'Empresa amiga'], ['avulso', 'Doação avulsa']].map(([v, l]) => [v, l, (r) => r.plano === v]).concat([['sem', 'Sem plano', (r) => vazio(r.plano)]])],
    ['freq', 'Frequência', [['mensal', 'Mensal', (r) => r.recorrencia === 'mensal'], ['unica', 'Uma vez', (r) => r.recorrencia === 'unica']]],
    TIPO, ['falta', 'Falta preencher', [SEM_FONE, ['sem_doc', 'Sem CPF ou CNPJ', (r) => vazio(r.documento)]]]],
  criancas: [SITUACAO('ativo', 'Frequenta', 'Não frequenta'),
    ['unidade', 'Unidade', [['sede', 'Sede', (r) => r.unidade !== 'abrigo'], ['abrigo', 'Abrigo', (r) => r.unidade === 'abrigo']]],
    ['apad', 'Apadrinhamento', [['sim', 'Pode ser apadrinhada', (r) => !!r.apadrinhavel], ['nao', 'Não pode', (r) => !r.apadrinhavel]]],
    ['cuidado', 'Cuidados', [['alergia', 'Tem alergia', (r) => !vazio(r.alergias)], ['restricao', 'Restrição alimentar', (r) => !vazio(r.restricoes_alimentares)], ['saude', 'Observação de saúde', (r) => !vazio(r.saude_obs)]]],
    ['falta', 'Falta preencher', [['nasc', 'Sem nascimento', (r) => vazio(r.nascimento)], ['escola', 'Sem escola', (r) => vazio(r.escola)]]]],
  familias: [DO_EMAIL, ['falta', 'Falta preencher', [SEM_FONE, ['bairro', 'Sem bairro', (r) => vazio(r.bairro)], ['renda', 'Sem renda', (r) => vazio(r.renda_familiar)]]]],
  familiares: [['papel', 'Papel', [['legal', 'Responsável legal', (r) => !!r.responsavel_legal], ['buscar', 'Pode buscar', (r) => !!r.autorizado_buscar], ['emerg', 'Contato de emergência', (r) => !!r.contato_emergencia]]],
    ['falta', 'Falta preencher', [SEM_FONE, ['sem_doc', 'Sem documento', (r) => vazio(r.documento)]]]],
  consentimentos: [['resposta', 'Resposta', [['sim', 'Autorizado', (r) => !!r.concedido && !r.revogado_em], ['nao', 'Não autorizado', (r) => !r.concedido], ['rev', 'Revogado', (r) => !!r.revogado_em]]],
    ['termo', 'Termo', [['sim', 'Com termo anexado', (r) => !vazio(r.documento_path)], ['nao', 'Sem termo', (r) => vazio(r.documento_path)]]]],
  apadrinhamentos: [['situacao', 'Situação', [['sim', 'Em andamento', vigente], ['nao', 'Encerrado', (r) => !vigente(r)]]], ['falta', 'Falta preencher', [['valor', 'Sem valor', (r) => !Number(r.valor_mensal)]]]],
  patrocinios: [['situacao', 'Situação', [['sim', 'Em andamento', vigente], ['nao', 'Encerrado', (r) => !vigente(r)]]],
    ['alvo', 'O que patrocina', [['atividade', 'Atividade'], ['sala', 'Sala'], ['geral', 'Gotas em geral']].map(([v, l]) => [v, l, (r) => r.alvo === v])]],
  voluntarios: [['status', 'Situação', [['novo', 'Novo'], ['em_analise', 'Em análise'], ['aprovado', 'Aprovado'], ['inativo', 'Inativo']].map(([v, l]) => [v, l, (r) => (r.status || 'novo') === v])],
    ['docs', 'Documentos', [['ant', 'Falta atestado de antecedentes', (r) => !r.antecedentes_ok], ['termo', 'Falta termo assinado', (r) => vazio(r.termo_assinado_em)], ['ok', 'Tudo certo', (r) => !!r.antecedentes_ok && !vazio(r.termo_assinado_em)]]],
    DO_EMAIL, TIPO],
  vagas: [['situacao', 'Situação', [['sim', 'Aberta', (r) => !!r.aberta], ['nao', 'Fechada', (r) => !r.aberta]]], ['urg', 'Prioridade', [['sim', 'Urgente', (r) => !!r.urgente]]]],
  atividades: [SITUACAO('ativa', 'Ativa', 'Inativa'), ['sala', 'Sala', [['sim', 'Com sala', (r) => !vazio(r.sala_id)], ['nao', 'Sem sala', (r) => vazio(r.sala_id)]]]],
};

// marcados: { grupo: [valores] }. menos: ignora um grupo (para contar as opções dele).
export function passa(grupos, marcados, r, menos) {
  return grupos.every(([g, , ops]) => { const m = marcados[g]; return g === menos || !m?.length || ops.some(([v, , teste]) => m.includes(v) && teste(r)); });
}
export function contar(grupos, marcados, linhas) {
  return Object.fromEntries(grupos.map(([g, , ops]) => { const base = linhas.filter((r) => passa(grupos, marcados, r, g)); return [g, Object.fromEntries(ops.map(([v, , teste]) => [v, base.filter(teste).length]))]; }));
}
// guardado de uma visita anterior: descarta o que não existe mais
export function validos(grupos, m) {
  const o = {};
  for (const [g, , ops] of grupos) { const v = (Array.isArray(m?.[g]) ? m[g] : []).filter((x) => ops.some(([y]) => y === x)); if (v.length) o[g] = v; }
  return o;
}
