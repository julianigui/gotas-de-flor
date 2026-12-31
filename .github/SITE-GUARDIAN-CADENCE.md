# 🌼 Cadência de Manutenção e Auditoria — Gotas de Flor com Amor

Este documento define a rotina contínua para manter **https://gotasdeflor.org.br/** rápido, seguro, em conformidade com a LGPD e bem posicionado no Google e em buscas por IA (ChatGPT, Perplexity, Gemini e AI Overviews).

---

## 1. Cadência Operacional

| Frequência | Quem executa | O que é verificado |
| :--- | :--- | :--- |
| **A cada push / PR** | GitHub Actions (`site-guardian.yml`) | Segredos/CPFs no repo público, `noindex` em `/app/`, `robots.txt`, `sitemap.xml`, `llms.txt`, metadados, JSON-LD, `<main>`, `width`/`height` nas `<img>` e orçamento de imagens (`< 2 MB`). |
| **Após cada deploy / PR do Claude Code** | **Antigravity** (skill `gotas-site-guardian`) | Auditoria completa antes × depois (código + produção + navegador desktop/mobile + Core Web Vitals + acessibilidade). Se encontrar pendências, registra em uma Issue com a label `antigravity-audit`. |
| **Semanal — Base determinística (Segundas, 08:00 BRT / `0 11 * * 1` UTC)** | GitHub Actions (`site-guardian.yml`) | Checagem automática do site ao vivo: HTTP 200, redirecionamento `http → https` (301) e `www → raiz`, validade do certificado TLS (> 21 dias), headers de segurança e endpoints `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/transparencia/`, `/privacidade/`. Gera artefato `site-guardian-report`. |
| **Semanal — Altíssima Disponibilidade (Segundas, 08:30 BRT / `30 8 * * 1` `America/Sao_Paulo`)** | **Antigravity (Gemini)** → revisado pelo **Claude (Opus)** | Consome o artefato das 08:00 BRT sem duplicar checagens; executa navegador real (desktop/mobile, console, rede, CWV), Supabase MCP (Performance & Security Advisors, slow queries, logs) e segurança ao vivo. Correções reversíveis abrem PR (`rotina:disponibilidade`, nunca auto-merge). |
| **Semanal — Cibersegurança (Quintas, 09:00 BRT / `0 12 * * 4` UTC)** | **Claude (Opus)** via workflow central em repo privado (`lembretes-whatsapp`) → revisado pelo **Antigravity (Gemini)** | Scanners determinísticos (`zizmor`, `pip-audit`, `npm audit`, varredura estática de segredos) + análise SAST/AppSec/workflows/supply-chain/LGPD. Achados críticos seguem política de **non-disclosure** (Issue privada `seguranca:privado`, nunca em Issue/PR/log público). PRs de hardening levam `rotina:cybersec` (nunca auto-merge). |
| **Mensal (Dia 1, 09h BRT)** | GitHub Actions abre Issue automática (`antigravity-audit`) | Atualização de números mensais (Conta Azul / fallback estático), vagas de voluntariado, revisão do `/llms.txt` e Google Search Console. |
| **Trimestral (Jan / Abr / Jul / Out)** | Incluído na Issue mensal automática | Revisão de dependências/CDNs externos, headers de segurança/Cloudflare, LGPD (`/privacidade/` e DPO) e consistência da entidade em diretórios externos (Atados, Google Perfil da Empresa, Instagram). |

---

## 2. Metas e Padrões Obrigatórios (DoD)

### Cibersegurança & LGPD
- **Zero segredos** no repositório público (`julianigui/gotas-de-flor` é público — apenas `sb_publishable_*` do Supabase é permitido no client-side; nunca commitar `sb_secret_*`, `service_role`, tokens ou `.env`).
- **Zero CPFs ou contas bancárias** em texto claro no código ou em PDFs públicos (`docs/`).
- **`Enforce HTTPS`** ativo no GitHub Pages (`http://gotasdeflor.org.br/` deve retornar `301`).
- **`/app/`** sempre com `<meta name="robots" content="noindex">` e bloqueado no `robots.txt`.
- **`/privacidade/`** sem placeholders pendentes (Encarregado/DPO definido).

### SEO Técnico & Buscas por IA (GEO / AEO)
- `/robots.txt` (`200`), `/sitemap.xml` (`200`, sem `/app/`) e `/llms.txt` (`200`) sempre presentes e atualizados.
- `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph (`og:*`) e Twitter Cards (`twitter:*`) em `/`, `/transparencia/` e `/privacidade/`.
- JSON-LD válido na home com `NGO`/`Organization` (`taxID`, `foundingDate`, `address`, `sameAs`), `WebSite`, `DonateAction` e `FAQPage`.
- Seção de **FAQ estática** no HTML espelhando as principais perguntas do *Assistente do Gotas*.
- Métricas mensais de transparência com valores fallback legíveis no HTML inicial (nunca depender 100% de JS para crawlers).

### Performance (Core Web Vitals) & Acessibilidade
- Peso total da pasta `img/` abaixo de **2,0 MB** (preferencialmente `< 1,5 MB`), formato **WebP/AVIF** e fotos individuais `< 300 KB`.
- **100% das `<img>`** com `width` e `height` explícitos; imagem hero acima da dobra sem `loading="lazy"` e com `fetchpriority="high"`.
- JS inicial enxuto (`< 150 KB` gzip; evitar carregar bibliotecas pesadas como Three.js no caminho crítico).
- `<main>`, link *skip-to-content*, hierarquia `H1 → H2 → H3` sem pulos, `scroll-margin-top` nas âncoras e `alt` descritivo (incluindo nomes dos apoiadores).

---

## 3. Protocolo de Integração: Antigravity ↔ Claude Code

O ponto de encontro oficial entre o **Antigravity** (auditor/validador) e o **Claude Code** (executor no código) são as **GitHub Issues com a label `antigravity-audit`**:

1. **Antigravity** audita produção + repositório e cria/atualiza uma Issue com a label **`antigravity-audit`** contendo os itens priorizados (P0/P1/P2) e critérios de aceite.
2. **Claude Code** lê as Issues abertas com `gh issue list --label antigravity-audit --state open`, implementa as correções em uma branch/PR (ou commit) e roda localmente:
   ```bash
   python3 .github/scripts/site_guardian_check.py --mode repo
   ```
3. **GitHub Actions** valida automaticamente o PR/push.
4. **Antigravity** faz a validação final pós-deploy (incluindo navegador desktop/mobile) e comenta o resultado antes × depois na Issue.
