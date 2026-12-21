# Planned · Sistema de gestão da marcenaria

Next.js 16 + Tailwind CSS 4, feito a partir do design do Figma "Sistema Planned".

Todas as telas funcionam. O sistema tem dois modos:

- **Modo de teste** (sem `.env.local`): dados de exemplo salvos só no navegador (localStorage).
- **Modo nuvem** (com as chaves do Supabase): login, dados no banco e gravação automática.

## Rodar

```bash
npm install
npm run dev
```

Abra http://localhost:3000

Os scripts usam `NODE_OPTIONS=--no-experimental-webstorage`, porque o Node 25+ cria um `localStorage` no servidor que quebra a geração das páginas.

## Supabase

Projeto **planned** na organização DAVAS (região São Paulo), já criado e com as tabelas de `supabase/schema.sql` aplicadas.

- URL: `https://bqfevmkovrdsykacygoy.supabase.co`
- Chave pública (publishable): `sb_publishable_OBTjjneY4QMtzt4vnBV7kA_i6zCk0us`

As duas são públicas por natureza (vão para o navegador); quem protege os dados são as regras do banco.

**Arquivos SQL, na ordem**: `schema.sql`, `equipe.sql`, `historico.sql`, `storage.sql`, `permissoes.sql` (todos já aplicados no projeto "planned").

**Dar acesso a uma pessoa**: pelo próprio sistema, em **Equipe** (só administradores). Dá para gerar um link de convite (a pessoa cria e-mail e senha) ou criar a conta na hora. Precisa do `supabase/equipe.sql` aplicado e da Edge Function `equipe` publicada (pasta `supabase/functions/equipe`, com "Verify JWT" desligado).

**Link de "Esqueci minha senha"**: em Authentication > URL Configuration, coloque em "Site URL" o endereço onde o sistema roda (o da Vercel). O link do e-mail leva para lá e abre a tela "Criar nova senha".

**Cadastro aberto desligado** (feito em 2026-12-21): Authentication > Sign In / Providers > "Allow new users to sign up" desmarcado. Convites e contas criadas pelo admin continuam funcionando, porque passam pela função "equipe".

**Ligar o sistema ao banco**: cadastre `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (com os valores acima) na Vercel (Settings > Environment Variables) ou num `.env.local` para rodar no computador. Sem elas o sistema abre no modo de teste. No primeiro acesso, escolha "Começar do zero" ou "Enviar os dados deste aparelho".

Como funciona: o app carrega todas as tabelas ao entrar e, a cada alteração, compara com o último estado salvo e grava só o que mudou (`lib/nuvem.ts`). Ao voltar para a aba, recarrega para pegar o que foi feito em outro aparelho. Se a gravação falhar, aparece um aviso com "Tentar de novo". Na hora de publicar (Vercel), cadastre as mesmas duas variáveis lá.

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
- `lib/store.tsx` camada de dados: `useDB()` para ler, `useAcoes()` para gravar; escolhe modo local ou nuvem
- `lib/nuvem.ts` leitura e gravação no Supabase (conversão de colunas e diferenças)
- `supabase/schema.sql` tabelas e regras de acesso
- `components/Login.tsx` login, erro e primeiro acesso; `components/Conta.tsx` status de gravação e sair
- `lib/regras.ts` regras de negócio (atrasos, situação das parcelas, margens)
- `lib/seed.ts` dados de exemplo, com datas relativas a hoje e 6 meses de histórico
- `app/globals.css` cores do modo claro e escuro e estilo de impressão

## Fonte

A pilha de fontes é `Futura PT`, com `Jost` como alternativa. Se a Futura PT estiver instalada (ou carregada pelo Adobe Fonts), ela é usada. Senão, entra a Jost.

## Próximos passos

- Criar o projeto no Supabase e testar com dados reais
- Publicar na Vercel
- Logo no Storage do Supabase (hoje vai como imagem pequena dentro da configuração)
- Preencher o contato de suporte em `app/ajuda/page.tsx` (`SUPORTE`)
