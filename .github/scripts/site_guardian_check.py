#!/usr/bin/env python3
"""
Site Guardian — Verificação automatizada de Cibersegurança, LGPD, SEO Técnico,
Buscas por IA (GEO/AEO) e Performance para gotasdeflor.org.br.

Usa apenas a biblioteca padrão do Python 3.
Modos:
  --mode repo   : Valida arquivos locais do repositório (push / pull_request).
  --mode live   : Valida o site publicado em produção (cron semanal / manual).
  --mode all    : Executa repo + live.
  --strict      : Retorna exit code 1 também em alertas de SEO/GEO/Performance
                  (por padrão, apenas falhas críticas de Segurança/LGPD quebram o build).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import socket
import ssl
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE_URL = "https://gotasdeflor.org.br"
SITE_HOST = "gotasdeflor.org.br"

PUBLIC_PAGES = [
    ("Home (/)", Path("index.html"), f"{SITE_URL}/"),
    ("Transparência (/transparencia/)", Path("transparencia/index.html"), f"{SITE_URL}/transparencia/"),
    ("Privacidade (/privacidade/)", Path("privacidade/index.html"), f"{SITE_URL}/privacidade/"),
]

# Padrões de segredos reais (ignora sb_publishable_ que é chave pública do Supabase)
SECRET_PATTERNS = [
    ("Supabase Secret Key", re.compile(r"sb_secret_[A-Za-z0-9_\-]{12,}")),
    ("Supabase service_role", re.compile(r"service_role[\"'\s:=]+[A-Za-z0-9._\-]{16,}", re.I)),
    ("GitHub Token", re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}\b")),
    ("OpenAI/Anthropic Key", re.compile(r"\bsk-(?:proj-|ant-)?[A-Za-z0-9_\-]{20,}\b")),
    ("Google API Key", re.compile(r"\bAIza[0-9A-Za-z\-_]{35}\b")),
    ("Private Key PEM", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
]

CPF_PATTERN = re.compile(r"\b\d{3}\.\d{3}\.\d{3}-\d{2}\b")
IGNORED_SCAN_DIRS = {".git", "node_modules", ".github"}
IGNORED_CPF_FILES = {"app/demo.js"}

IMAGE_BUDGET_MB = 2.0
SINGLE_IMAGE_WARN_KB = 300.0


class AuditReport:
    def __init__(self) -> None:
        self.rows: list[tuple[str, str, str, str]] = []  # (pilar, status, item, detalhe)
        self.critical_failures = 0
        self.warnings = 0

    def ok(self, pilar: str, item: str, detalhe: str) -> None:
        self.rows.append((pilar, "✅", item, detalhe))

    def warn(self, pilar: str, item: str, detalhe: str) -> None:
        self.warnings += 1
        self.rows.append((pilar, "⚠️", item, detalhe))

    def fail(self, pilar: str, item: str, detalhe: str, critical: bool = True) -> None:
        if critical:
            self.critical_failures += 1
        else:
            self.warnings += 1
        self.rows.append((pilar, "❌", item, detalhe))

    def to_markdown(self) -> str:
        lines = [
            "## 🌼 Gotas Site Guardian — Relatório Automatizado",
            "",
            f"- **Data (UTC):** `{datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}`",
            f"- **Falhas críticas:** `{self.critical_failures}` | **Alertas:** `{self.warnings}`",
            "",
            "| Pilar | Status | Verificação | Detalhe |",
            "| :--- | :---: | :--- | :--- |",
        ]
        for pilar, status, item, detalhe in self.rows:
            safe_detalhe = detalhe.replace("|", "\\|").replace("\n", " ")
            lines.append(f"| {pilar} | {status} | {item} | {safe_detalhe} |")
        return "\n".join(lines) + "\n"


def is_valid_cpf(cpf_str: str) -> bool:
    digits = [int(c) for c in cpf_str if c.isdigit()]
    if len(digits) != 11 or len(set(digits)) == 1:
        return False
    for check_idx in (9, 10):
        total = sum(digits[i] * (check_idx + 1 - i) for i in range(check_idx))
        expected = (total * 10) % 11
        if expected == 10:
            expected = 0
        if digits[check_idx] != expected:
            return False
    return True


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace")


def check_repo(report: AuditReport) -> None:
    # 1. Cibersegurança & LGPD: segredos e CPFs no repo público
    secret_hits: list[str] = []
    cpf_hits: list[str] = []
    for p in ROOT.rglob("*"):
        if not p.is_file():
            continue
        rel = p.relative_to(ROOT)
        if any(part in IGNORED_SCAN_DIRS for part in rel.parts):
            continue
        if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".ico", ".pdf", ".woff", ".woff2", ".mp4"}:
            continue
        content = read_text(p)
        for label, rx in SECRET_PATTERNS:
            if rx.search(content):
                secret_hits.append(f"{rel} ({label})")
        if str(rel) not in IGNORED_CPF_FILES:
            if any(is_valid_cpf(m.group(0)) for m in CPF_PATTERN.finditer(content)):
                cpf_hits.append(str(rel))

    if secret_hits:
        report.fail("Cyber", "Varredura de segredos no repo público", f"Possível segredo em: {', '.join(secret_hits[:5])}", critical=True)
    else:
        report.ok("Cyber", "Varredura de segredos no repo público", "Nenhuma chave secreta/token crítico detectado")

    if cpf_hits:
        report.fail("LGPD", "CPFs em texto claro no código público", f"Padrão de CPF detectado em: {', '.join(cpf_hits[:5])}", critical=True)
    else:
        report.ok("LGPD", "CPFs em texto claro no código público", "Nenhum CPF exposto nos arquivos de texto")

    # 2. /app/ deve permanecer noindex
    app_html = ROOT / "app" / "index.html"
    if app_html.exists():
        app_txt = read_text(app_html)
        if re.search(r'<meta[^>]+name=["\']robots["\'][^>]+noindex', app_txt, re.I):
            report.ok("Cyber/SEO", "Área restrita /app/ protegida (noindex)", "`meta robots noindex` presente")
        else:
            report.fail("Cyber/SEO", "Área restrita /app/ protegida (noindex)", "`noindex` ausente em `app/index.html`", critical=True)

    # 3. Placeholder de Encarregado (DPO) em /privacidade/
    priv_html = ROOT / "privacidade" / "index.html"
    if priv_html.exists():
        priv_txt = read_text(priv_html)
        if "a ser indicado" in priv_txt.lower():
            report.warn("LGPD", "Encarregado de Dados (DPO) em /privacidade/", "Placeholder 'a ser indicado' ainda presente")
        else:
            report.ok("LGPD", "Encarregado de Dados (DPO) em /privacidade/", "Sem placeholder pendente")

    # 4. Arquivos de SEO e IA: robots.txt, sitemap.xml, llms.txt
    robots = ROOT / "robots.txt"
    if robots.exists():
        rtxt = read_text(robots)
        missing = []
        if "sitemap:" not in rtxt.lower():
            missing.append("diretiva Sitemap")
        if "/app/" not in rtxt:
            missing.append("Disallow: /app/")
        if missing:
            report.warn("SEO", "robots.txt", f"Presente, mas faltando: {', '.join(missing)}")
        else:
            report.ok("SEO", "robots.txt", "Presente com Sitemap e bloqueio de /app/")
    else:
        report.warn("SEO", "robots.txt", "Arquivo `robots.txt` ausente na raiz")

    sitemap = ROOT / "sitemap.xml"
    if sitemap.exists():
        try:
            tree = ET.parse(sitemap)
            root_el = tree.getroot()
            locs = [el.text.strip() for el in root_el.iter() if el.tag.endswith("loc") and el.text]
            has_app = any("/app/" in u for u in locs)
            if has_app:
                report.warn("SEO", "sitemap.xml", "XML válido, mas contém `/app/` (remover)")
            elif len(locs) < 3:
                report.warn("SEO", "sitemap.xml", f"XML válido, mas lista apenas {len(locs)} URL(s)")
            else:
                report.ok("SEO", "sitemap.xml", f"XML válido com {len(locs)} URLs públicas")
        except ET.ParseError as exc:
            report.fail("SEO", "sitemap.xml", f"Erro de sintaxe XML: {exc}", critical=False)
    else:
        report.warn("SEO", "sitemap.xml", "Arquivo `sitemap.xml` ausente na raiz")

    llms = ROOT / "llms.txt"
    if llms.exists():
        ltxt = read_text(llms)
        checks = ["71.740.732/0001-66", "transparencia", "privacidade"]
        missing = [c for c in checks if c.lower() not in ltxt.lower()]
        if missing:
            report.warn("GEO/IA", "llms.txt", f"Presente ({len(ltxt)} chars), faltam referências: {', '.join(missing)}")
        else:
            report.ok("GEO/IA", "llms.txt", f"Presente e consistente ({len(ltxt)} chars)")
    else:
        report.warn("GEO/IA", "llms.txt", "Arquivo `llms.txt` ausente na raiz")

    # 5. Metadados por página pública
    for label, rel_path, expected_canonical in PUBLIC_PAGES:
        fp = ROOT / rel_path
        if not fp.exists():
            report.fail("SEO", f"Página {label}", f"`{rel_path}` não encontrado", critical=True)
            continue
        html = read_text(fp)
        missing = []
        if not re.search(r"<title>[^<]+</title>", html, re.I):
            missing.append("title")
        if not re.search(r'<meta[^>]+name=["\']description["\'][^>]+content=["\'][^"\']+', html, re.I):
            missing.append("meta description")
        if not re.search(rf'<link[^>]+rel=["\']canonical["\'][^>]+href=["\']{re.escape(expected_canonical)}["\']', html, re.I):
            missing.append("canonical")
        if not re.search(r'property=["\']og:title["\']', html, re.I):
            missing.append("og:title")
        if not re.search(r'name=["\']twitter:card["\']', html, re.I):
            missing.append("twitter:card")
        if missing:
            report.warn("SEO", f"Metadados — {label}", f"Faltando: {', '.join(missing)}")
        else:
            report.ok("SEO", f"Metadados — {label}", "Title, description, canonical, OG e Twitter ok")

    # 6. Home: JSON-LD, <main>, imagens e performance
    home_fp = ROOT / "index.html"
    if home_fp.exists():
        home_html = read_text(home_fp)

        # <main>
        if re.search(r"<main\b", home_html, re.I):
            report.ok("Acessibilidade", "Landmark `<main>` na home", "Presente")
        else:
            report.warn("Acessibilidade", "Landmark `<main>` na home", "Tag `<main>` ausente em `index.html`")

        # JSON-LD
        ld_blocks = re.findall(r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', home_html, re.S | re.I)
        if not ld_blocks:
            report.warn("GEO/IA", "Dados Estruturados (JSON-LD)", "Nenhum bloco `application/ld+json` encontrado na home")
        else:
            types_found: set[str] = set()
            parse_err = None
            for blk in ld_blocks:
                try:
                    data = json.loads(blk)
                    nodes = data.get("@graph", [data]) if isinstance(data, dict) else (data if isinstance(data, list) else [])
                    for node in nodes:
                        if isinstance(node, dict) and "@type" in node:
                            t = node["@type"]
                            if isinstance(t, list):
                                types_found.update(str(x) for x in t)
                            else:
                                types_found.add(str(t))
                except json.JSONDecodeError as exc:
                    parse_err = str(exc)
            if parse_err:
                report.fail("GEO/IA", "Dados Estruturados (JSON-LD)", f"JSON inválido: {parse_err}", critical=False)
            else:
                has_org = bool(types_found & {"NGO", "Organization", "NonprofitType"})
                has_faq = "FAQPage" in types_found
                if has_org and has_faq:
                    report.ok("GEO/IA", "Dados Estruturados (JSON-LD)", f"Válido com tipos: {', '.join(sorted(types_found))}")
                else:
                    report.warn("GEO/IA", "Dados Estruturados (JSON-LD)", f"Válido ({', '.join(sorted(types_found))}), recomendado incluir NGO + FAQPage")

        # <img> width/height (ignora strings dentro de <script>)
        home_no_scripts = re.sub(r"<script\b[^>]*>.*?</script>", "", home_html, flags=re.S | re.I)
        img_tags = re.findall(r"<img\b[^>]*>", home_no_scripts, re.I)
        missing_dims = [t for t in img_tags if not (re.search(r"\bwidth=", t, re.I) and re.search(r"\bheight=", t, re.I))]
        if missing_dims:
            report.warn("Performance", "Dimensões explícitas em `<img>` (CLS)", f"{len(missing_dims)}/{len(img_tags)} imagens sem width/height")
        elif img_tags:
            report.ok("Performance", "Dimensões explícitas em `<img>` (CLS)", f"Todas as {len(img_tags)} imagens HTML com width e height")

        # preconnect fonts.gstatic.com
        if "fonts.gstatic.com" in home_html:
            report.ok("Performance", "Preconnect Google Fonts", "`fonts.gstatic.com` configurado")
        else:
            report.warn("Performance", "Preconnect Google Fonts", "Falta `<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>`")

        # Three.js check no carregamento inicial da home
        if "three.module.js" in home_html:
            report.warn("Performance", "Peso de JS (Three.js)", "`three.module.js` ainda referenciado na home — confirmar se é lazy-loaded ou substituível")
        else:
            report.ok("Performance", "Peso de JS (Three.js)", "Sem carregamento síncrono de Three.js na home")

    # 7. Orçamento de imagens em img/
    img_dir = ROOT / "img"
    if img_dir.exists():
        modern_files = [f for f in img_dir.rglob("*") if f.is_file() and f.suffix.lower() in {".webp", ".avif"}]
        legacy_files = [f for f in img_dir.rglob("*") if f.is_file() and f.suffix.lower() in {".jpg", ".jpeg", ".png"}]
        if modern_files:
            modern_mb = sum(f.stat().st_size for f in modern_files) / (1024 * 1024)
            heavy_modern = sorted([(f.stat().st_size / 1024, str(f.relative_to(ROOT))) for f in modern_files if f.stat().st_size > 250 * 1024], reverse=True)
            if heavy_modern or modern_mb > 2.5:
                top = ", ".join(f"{name} ({kb:.0f} KB)" for kb, name in heavy_modern[:3])
                report.warn("Performance", "Orçamento de imagens modernas (WebP/AVIF)", f"{len(modern_files)} arqs = {modern_mb:.2f} MB. Acima de 250 KB: {top or 'nenhum'}")
            else:
                report.ok("Performance", "Orçamento de imagens modernas (WebP/AVIF)", f"{len(modern_files)} variantes WebP/AVIF = {modern_mb:.2f} MB (fallbacks legados: {len(legacy_files)} arqs)")
        else:
            total_mb = sum(f.stat().st_size for f in legacy_files) / (1024 * 1024)
            heavy = sorted([(f.stat().st_size / 1024, str(f.relative_to(ROOT))) for f in legacy_files if f.stat().st_size > SINGLE_IMAGE_WARN_KB * 1024], reverse=True)
            top = ", ".join(f"{name} ({kb:.0f} KB)" for kb, name in heavy[:3])
            report.warn("Performance", "Orçamento de imagens (`img/`)", f"Sem WebP/AVIF. Total legado {total_mb:.2f} MB ({len(legacy_files)} arqs). Maiores: {top or 'nenhum'}")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def http_fetch(url: str, follow_redirects: bool = False) -> tuple[int, dict[str, str], str]:
    opener = urllib.request.build_opener() if follow_redirects else urllib.request.build_opener(NoRedirect)
    req = urllib.request.Request(url, headers={"User-Agent": "GotasSiteGuardian/1.0"})
    try:
        with opener.open(req, timeout=15) as resp:
            hdrs = {k.lower(): v for k, v in resp.headers.items()}
            body = resp.read(2048).decode("utf-8", errors="replace")
            return resp.status, hdrs, body
    except urllib.error.HTTPError as err:
        hdrs = {k.lower(): v for k, v in err.headers.items()}
        return err.code, hdrs, ""
    except Exception as exc:
        return 0, {"error": str(exc)}, ""


def check_live(report: AuditReport) -> None:
    # 1. Disponibilidade HTTPS + headers
    code, hdrs, _ = http_fetch(f"{SITE_URL}/", follow_redirects=False)
    if code == 200:
        report.ok("Produção", "Disponibilidade HTTPS", f"`{SITE_URL}/` respondeu HTTP 200")
    else:
        report.fail("Produção", "Disponibilidade HTTPS", f"`{SITE_URL}/` respondeu HTTP {code} ({hdrs.get('error', '')})", critical=True)

    # 2. HTTP -> HTTPS redirect
    http_code, http_hdrs, _ = http_fetch(f"http://{SITE_HOST}/", follow_redirects=False)
    loc = http_hdrs.get("location", "")
    if http_code in (301, 308) and loc.startswith("https://"):
        report.ok("Cyber", "Redirecionamento HTTP → HTTPS", f"HTTP {http_code} para `{loc}`")
    else:
        report.fail("Cyber", "Redirecionamento HTTP → HTTPS", f"`http://{SITE_HOST}/` retornou HTTP {http_code} (ativar Enforce HTTPS no GitHub Pages)", critical=True)

    # 3. www -> apex redirect
    www_code, www_hdrs, _ = http_fetch(f"https://www.{SITE_HOST}/", follow_redirects=False)
    if www_code in (301, 308) and www_hdrs.get("location", "").startswith(f"{SITE_URL}/"):
        report.ok("SEO", "Redirecionamento www → domínio raiz", f"HTTP {www_code} para `{www_hdrs.get('location')}`")
    else:
        report.warn("SEO", "Redirecionamento www → domínio raiz", f"`https://www.{SITE_HOST}/` retornou HTTP {www_code}")

    # 4. Validade do certificado TLS
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((SITE_HOST, 443), timeout=10) as sock:
            with ctx.wrap_socket(sock, server_hostname=SITE_HOST) as ssock:
                cert = ssock.getpeercert()
        not_after = datetime.strptime(cert["notAfter"], "%b %d %H:%M:%S %Y %Z").replace(tzinfo=timezone.utc)
        days_left = (not_after - datetime.now(timezone.utc)).days
        if days_left < 21:
            report.fail("Cyber", "Certificado TLS", f"Expira em apenas {days_left} dias ({not_after.date()})", critical=True)
        else:
            report.ok("Cyber", "Certificado TLS", f"Válido por mais {days_left} dias (até {not_after.date()})")
    except Exception as exc:
        report.fail("Cyber", "Certificado TLS", f"Falha ao validar TLS: {exc}", critical=True)

    # 5. Headers de segurança
    sec_headers = ["strict-transport-security", "x-content-type-options", "x-frame-options", "referrer-policy", "content-security-policy"]
    present = [h for h in sec_headers if h in hdrs]
    missing = [h for h in sec_headers if h not in hdrs]
    if not missing:
        report.ok("Cyber", "Headers de Segurança HTTP", "Todos os 5 headers recomendados presentes")
    else:
        report.warn("Cyber", "Headers de Segurança HTTP", f"Ausentes ({len(missing)}/5): {', '.join(missing)} (recomendado usar Cloudflare)")

    # 6. Endpoints públicos de SEO & IA ao vivo
    for path, pilar in [("/robots.txt", "SEO"), ("/sitemap.xml", "SEO"), ("/llms.txt", "GEO/IA"), ("/transparencia/", "SEO"), ("/privacidade/", "LGPD")]:
        c, _, _ = http_fetch(f"{SITE_URL}{path}", follow_redirects=False)
        if c == 200:
            report.ok(pilar, f"Produção `{path}`", "HTTP 200")
        else:
            report.warn(pilar, f"Produção `{path}`", f"HTTP {c} (esperado 200)")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["repo", "live", "all"], default="repo")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()

    report = AuditReport()
    if args.mode in ("repo", "all"):
        check_repo(report)
    if args.mode in ("live", "all"):
        check_live(report)

    md = report.to_markdown()
    print(md)

    summary_file = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_file:
        with open(summary_file, "a", encoding="utf-8") as f:
            f.write(md)

    if report.critical_failures > 0:
        return 1
    if args.strict and report.warnings > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
