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

- Nada de criança inventada ou apresentada como afilhada: até existir o vínculo no sistema, o bloco é "Um dia no Gotas".
- Os nutrientes são de um prato de referência (estimativa). Trocar por dados reais quando houver refeições registradas no app.
