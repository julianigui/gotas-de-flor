# Redirecionamentos 301 recomendados (Cloudflare)

O GitHub Pages não envia redirecionamentos HTTP 301. Hoje os endereços do WordPress são resolvidos por
páginas com `meta refresh` ou pelo `404.html` (JavaScript). Isso funciona para pessoas, mas as que passam
pelo `404.html` respondem com status 404 e os buscadores tendem a tirá-las do índice.

Com o domínio atrás do Cloudflare, crie as regras abaixo em **Rules > Redirect Rules**, todas com
status **301** e "Preserve query string" ligado. Cada uma vale com e sem a barra final.

| Endereço antigo | Destino |
|---|---|
| `/quem-somos/gotas-de-flor/` | `https://gotasdeflor.org.br/#quem-somos` |
| `/quem-somos/transparencia/` | `https://gotasdeflor.org.br/transparencia/` |
| `/quem-somos/como-tudo-comecou/` | `https://gotasdeflor.org.br/#quem-somos` |
| `/quem-somos/depoimentos/` | `https://gotasdeflor.org.br/#historias` |
| `/como-ajudar/voluntariado/` | `https://gotasdeflor.org.br/#voluntariado` |
| `/como-ajudar/amigo-do-gotas/` | `https://gotasdeflor.org.br/#doar-amigo` |
| `/contato/` | `https://gotasdeflor.org.br/#contato` |
| `/fique-por-dentro/` | `https://gotasdeflor.org.br/` |

Expressão de exemplo para uma regra:

```
(http.request.uri.path in {"/quem-somos/transparencia" "/quem-somos/transparencia/"})
```

## Antes de ligar o Cloudflare

1. O DNS do domínio está hoje no Route 53 (AWS). Usar o Cloudflare exige trocar os servidores de nomes no registro do domínio.
2. Copie todos os registros antes da troca, principalmente os **MX do Google Workspace** e os TXT (SPF, DKIM), senão o e-mail `@gotasdeflor.org.br` para.
3. Use SSL/TLS no modo **Full (strict)**, para não criar um ciclo de redirecionamentos.

## Conferir depois

```
curl -sI https://gotasdeflor.org.br/quem-somos/transparencia/
```

A resposta deve trazer `301` e o `location` da tabela. Em seguida, envie o `sitemap.xml` no Google Search Console.
