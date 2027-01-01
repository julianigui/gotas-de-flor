# E-mail mensal do apadrinhamento (modelo em revisão)

Arquivo: `cobranca-mensal.html`. Ainda não é enviado por nenhum sistema.

| Variável | Conteúdo |
|---|---|
| `{{primeiro_nome}}` | primeiro nome do doador |
| `{{mes}}` | mês de competência, por extenso |
| `{{valor}}` | valor da parcela, ex.: `500,00` |
| `{{vencimento}}` | data `dd/mm/aaaa` |
| `{{link_boleto}}` | link da fatura no Conta Azul (nunca commitar um link real) |
| `{{convite_complemento}}` | se valor < 640: ` Com mais R$ X por mês, a sua contribuição cobre uma criança inteira.` (X = 640 − valor). Senão: ` Se quiser ir além, ajuda quem ainda está na fila.` |

## Regras de conteúdo

- O card "A última semana no Gotas da sua afilhada" e o bloco "Para onde vai a sua doação" repetem o que está no site (seção Transparência). Se os números do site mudarem, atualizar aqui.
- Enquanto não houver vínculo padrinho–criança no sistema, o card **mantém o subtítulo "Exemplo do relatório semanal ao padrinho"**. Não apresentar como dado real de uma criança.
- O relatório se refere à **última semana em que houve aula**, não à semana do calendário anterior ao envio (férias e recessos). Quando houver dados reais, buscar a última semana com registro.
- O aviso abaixo do botão de pagamento (Conta Azul) deve continuar junto do link da fatura.
- Todo endereço de resposta do e-mail é `guilherme@gotasdeflor.org.br`.
