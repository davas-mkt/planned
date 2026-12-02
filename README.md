# Planned · Sistema de gestão da marcenaria

Next.js 16 + Tailwind CSS 4, feito a partir do design do Figma "Sistema Planned".

Esboço funcional: todas as telas funcionam, mas os dados ficam salvos **no navegador** (localStorage). Ainda não tem banco de dados nem login.

## Rodar

```bash
npm install
npm run dev
```

Abra http://localhost:3000

Os scripts usam `NODE_OPTIONS=--no-experimental-webstorage`, porque o Node 25+ cria um `localStorage` no servidor que quebra a geração das páginas.

## O que funciona

- **Orçamentos:** criar e editar com materiais do estoque, custo, margem e preço sugerido. Enviar (PDF e WhatsApp), aprovar (vira pedido com as parcelas), recusar com motivo, duplicar.
- **Pedidos:** etapas configuráveis, plano de pagamento (sinal, parcelas ou na entrega), baixa de material, agenda do pedido.
- **Clientes:** ficha com pedidos, orçamentos, pagamentos pendentes e compromissos.
- **Recebimentos:** registrar pagamento (inclusive parcial), cobrar pelo WhatsApp.
- **Agenda:** semana e mês. Entregas dos pedidos aparecem sozinhas.
- **PDF do orçamento:** sai pela impressão do navegador ("Salvar como PDF"), com a logo e os dados das Configurações.
- **Estoque:** entrada, uso, perda e contagem, com histórico por material.
- **Compras:** fornecedores, nova compra (vira conta a pagar), confirmar chegada (soma no estoque).
- **Financeiro:** entradas (dos recebimentos), despesas, contas a pagar, por mês.
- **Relatórios:** calculados dos dados, por período. Cada módulo também tem a aba "Relatório".
- **Configurações:** dados da marcenaria, logo, padrões do orçamento, etapas, formas de pagamento, restaurar dados de exemplo.

## Estrutura

- `app/` uma pasta por tela, com `[id]` para os detalhes
- `components/ui.tsx` componentes de interface; `components/forms.tsx` janelas de cadastro
- `lib/types.ts` modelo de dados (cada tipo vira uma tabela no Supabase)
- `lib/store.tsx` camada de dados: `useDB()` para ler, `useAcoes()` para gravar
- `lib/regras.ts` regras de negócio (atrasos, situação das parcelas, margens)
- `lib/seed.ts` dados de exemplo, com datas relativas a hoje e 6 meses de histórico
- `app/globals.css` cores do modo claro e escuro e estilo de impressão

## Fonte

A pilha de fontes é `Futura PT`, com `Jost` como alternativa. Se a Futura PT estiver instalada (ou carregada pelo Adobe Fonts), ela é usada. Senão, entra a Jost.

## Próximos passos

- Supabase: criar as tabelas a partir de `lib/types.ts` e trocar a implementação de `lib/store.tsx`
- Login e usuários
- Preencher o contato de suporte em `app/ajuda/page.tsx` (`SUPORTE`)
