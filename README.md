# Planned · Sistema de gestão da marcenaria

Front-end em Next.js 16 + Tailwind CSS 4, feito a partir do design do Figma "Sistema Planned".

## Rodar

```bash
npm install
npm run dev
```

Abra http://localhost:3000

## Estrutura

- `app/` uma pasta por tela: Início, Orçamentos, Pedidos, Clientes, Recebimentos, Agenda, Financeiro, Estoque, Compras, Relatórios, Configurações, Ajuda e Mais (menu do celular)
- `components/` menu lateral, barra inferior do celular, seletor de tema e componentes de interface
- `lib/data.ts` dados de exemplo (trocar por Supabase)
- `lib/nav.ts` itens do menu
- `app/globals.css` cores do modo claro e do modo escuro

## Fonte

A pilha de fontes é `Futura PT`, com `Jost` como alternativa. Se a Futura PT estiver instalada (ou carregada pelo Adobe Fonts), ela é usada. Senão, entra a Jost.

## Próximos passos

- Conectar ao Supabase (tabelas de clientes, orçamentos, pedidos, recebimentos, materiais, compras)
- Telas de criar e editar (novo orçamento, novo pedido etc.)
- Gerar o PDF do orçamento
