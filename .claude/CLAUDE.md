# Instruções do Repositório — Gotas de Flor com Amor (`gotasdeflor.org.br`)

Este repositório publica o site institucional da ONG **Gotas de Flor com Amor** via GitHub Pages (`main`) e o app interno da equipe em `/app/`. A cada push na `main`, o workflow `site-guardian.yml` roda a auditoria e só publica se ela passar; se falhar, o site continua na versão anterior.

## Onde encontrar instruções e pendências do Antigravity
Antes de iniciar tarefas de melhoria, correção ou manutenção:
1. Verifique as **GitHub Issues abertas com a label `antigravity-audit`**:
   ```bash
   gh issue list --label antigravity-audit --state open
   ```
   Leia os detalhes da Issue alvo com `gh issue view <NUMERO>` — é lá que o Antigravity registra auditorias, regressões e checklists priorizados (P0/P1/P2).
2. Consulte a rotina completa e metas em `.github/SITE-GUARDIAN-CADENCE.md`.

## Regras obrigatórias ao editar este site
- **Repositório público (Cyber & LGPD):** nunca commitar chaves secretas (`sb_secret_*`, `service_role`, tokens de API, `.env`), CPFs ou dados bancários em texto claro (apenas a chave pública `sb_publishable_*` do Supabase é permitida no frontend). Manter `<meta name="robots" content="noindex">` em `app/index.html`.
- **SEO Técnico:** preservar `robots.txt` (bloqueando `/app/` e apontando `Sitemap:`), `sitemap.xml` (sem `/app/`), `<link rel="canonical">`, `<meta name="description">`, Open Graph e Twitter Cards em `/`, `/transparencia/` e `/privacidade/`.
- **Buscas por IA (GEO/AEO):** manter `/llms.txt` consistente com os dados oficiais (CNPJ `71.740.732/0001-66`, 1993, Rua Vicente Leporace, 495 — Campo Belo/Brooklin, São Paulo, SP), manter JSON-LD válido (`NGO`/`Organization`, `WebSite`, `DonateAction`, `FAQPage`) e o FAQ estático sincronizado no HTML.
- **Performance (Core Web Vitals):** manter imagens otimizadas em WebP/AVIF (`img/` < 2 MB no total, fotos individuais < 300 KB), `width` e `height` explícitos em todas as `<img>`, imagem hero acima da dobra sem `loading="lazy"` (usar `fetchpriority="high"`), e evitar JS pesado bloqueando o carregamento inicial.
- **Acessibilidade & UX:** manter `<main>`, hierarquia de headings sem pulos (`H1 → H2 → H3`), `scroll-margin-top` nas seções ancoradas, `alt` descritivo em fotos e logos, e preservar a identidade visual e o widget *Assistente do Gotas*.

## Validação obrigatória antes de fazer push / abrir PR
Sempre execute o verificador automatizado do repositório antes de concluir:
```bash
python3 .github/scripts/site_guardian_check.py --mode repo
```
Ao concluir uma Issue `antigravity-audit`, referencie o número da Issue no commit/PR (ex.: `Ref #1` ou `Closes #1`) e resuma o que mudou (peso de imagens/JS antes × depois e itens pendentes fora do código).

---

## Revisão Cruzada Obrigatória (Antigravity ↔ Claude)

Antes de publicar qualquer função nova ou correção em `julianigui/gotas-de-flor`, siga `REVISAO_CRUZADA.md`:

1. **Nunca faça push direto nem merge na `main`.** Crie uma branch e abra um **Pull Request** com `<!-- AUTOR:CLAUDE -->` no final da descrição e labels `autor:claude` + `revisao:antigravity`.
2. **Valide antes de abrir ou atualizar o PR:** `python3 .github/scripts/site_guardian_check.py --mode repo`.
3. **Ao revisar um PR do Antigravity (ou responder a `@claude`):**
   - Confira diff completo, segurança (repositório público — nunca commitar segredos, tokens ou dados pessoais) e regressões.
   - Responda em português claro no formato visual de `REVISAO_CRUZADA.md` (`### 🟠 Claude · Rodada N — ...` e `**Resumo:** ...`), encerrando OBRIGATORIAMENTE com um marcador:
     - `<!-- VEREDITO:CLAUDE:APROVADO -->`
     - `<!-- VEREDITO:CLAUDE:AJUSTES -->`
     - `<!-- VEREDITO:CLAUDE:PERGUNTA -->`
     - `<!-- VEREDITO:CLAUDE:RESPOSTA -->`
4. **Acesso visual:** o painel central deste repositório é a Issue `#2` (fixada na aba Issues). Se o PR tiver `precisa-humano` ou atingir 5 rodadas, pare e aguarde o dono.
