# Contexto do projeto Planned (para continuar em outra conta do Claude)

Anexe este arquivo numa conversa nova e peça: "Leia o CONTEXTO.md e continue o projeto Planned".

## O que é
Sistema de gestão para a marcenaria Planned, cliente do João. Hoje o dono organiza tudo num caderninho e não entende muito de tecnologia, então o sistema precisa ser simples e funcionar bem no celular.

## Decisões já tomadas
- Orçamentos e Pedidos ficam em telas separadas. "Converter em pedido" leva todos os dados do orçamento.
- Primeira versão: Início, Orçamentos, Pedidos, Clientes, Recebimentos e Dados da Planned.
- Segunda versão: Agenda, Financeiro ampliado e Relatórios gerais.
- Estoque/Compras e Usuários só se o cliente pedir.
- Cada módulo tem uma aba "Relatório" própria, e existe também a tela Relatórios gerais. No código deve ser um único componente de relatório com filtros, reutilizado.
- Orçamento em PDF para enviar pelo WhatsApp é prioridade.
- Mostrar custo de material e margem no orçamento.
- No celular, a barra inferior tem Início, Orçamentos, Pedidos, Clientes e Mais.
- Modo claro e escuro: botão só com ícone no canto superior direito (sol no claro, lua no escuro, com animação de troca). O seletor completo, com a opção Automático, fica só em Configurações.

## Design
- Figma: arquivo "Sistema Planned", na conta Figma do João. Para abrir em outra conta, compartilhe o arquivo com ela.
- Fonte: Futura PT, com Jost como alternativa.
- Cores do modo claro: fundo #F4F1EC, texto #1C1A17, texto secundário #6B645B, bordas #E3DDD3, menu lateral #1F1B17, destaque (terracota) #A4491F, verde #2F6B3F, vermelho #B42318.
- As cores do modo escuro estão em app/globals.css.
- Estilo sóbrio, sem gradientes nem emojis, com cartões brancos de borda fina.

## Código
- Next.js 16, Tailwind CSS 4, TypeScript, next-themes, lucide-react, @supabase/supabase-js.
- app/: uma pasta por tela.
- components/ui.tsx: componentes base. components/forms.tsx: janelas de cadastro.
- lib/types.ts: modelo de dados. lib/regras.ts: regras de negócio. lib/seed.ts: dados de exemplo.
- lib/store.tsx: camada de dados (useDB para ler, useAcoes para gravar). Escolhe sozinho o modo:
  - sem .env.local: modo de teste, dados no navegador;
  - com as chaves do Supabase: login, dados no banco, gravação automática do que mudou.
- lib/nuvem.ts: leitura e gravação no Supabase. supabase/schema.sql: tabelas e regras de acesso.
- components/Login.tsx (login, erro, primeiro acesso) e components/Conta.tsx (status "Tudo salvo", aviso de erro, sair).

## Estado atual
- Todas as telas funcionam de verdade: criar, editar, excluir, filtros, relatórios, PDF do orçamento.
- Supabase criado: projeto "planned" na organização DAVAS (sa-east-1, ref bqfevmkovrdsykacygoy), plano gratuito. Tabelas aplicadas e acesso restrito a quem está na tabela `equipe` (testado). Dados e passos no README, seção "Supabase".
- Tela de login com visual próprio (components/Login.tsx): tela dividida, à esquerda a prancha escura com o desenho técnico de um guarda-roupa que se traça ao abrir, à direita o formulário. Tem mostrar senha, aviso de Caps Lock, lembra o último e-mail, "Esqueci minha senha" em tela própria e "Criar nova senha" ao abrir o link de recuperação. As telas de erro e primeiro acesso usam a mesma moldura. No primeiro acesso, a escolha é gravada na hora; se o banco recusar (login fora da tabela `equipe`), aparece a tela "Acesso ainda não liberado" com o e-mail, em vez de voltar ao primeiro acesso a cada recarga.
- Logo da Planned aplicada (arquivos do Drive: Clientes > P > Planned > Identidade Visual > Logo > Sem fundo, recortados em public/marca/): vertical clara no menu lateral e no login; horizontal no topo da tela inicial do celular (principal no claro, clara no escuro); vertical principal como logo padrão do PDF do orçamento (config.logo, dá para trocar em Configurações); símbolo da marca como ícone da aba e da tela inicial do celular (app/icon.png e app/apple-icon.png).
- Corrigido: link dentro de link nas listas do celular (erro de hidratação). Adicionado ícone da aba.
- Menu lateral (desktop) e conteúdo rolam de forma independente: com o mouse no menu, só o menu rola; com o mouse no conteúdo, só o conteúdo. A rolagem do menu nunca passa para a página, mesmo quando ele chega ao fim ou cabe inteiro. Lógica no hook useRolagemSoNoMenu, em components/Sidebar.tsx.
- Menu lateral se ajusta à altura da janela: os espaçamentos encolhem de forma contínua entre 840px (tamanho cheio) e 600px (compacto), então ele cabe inteiro em janelas de até ~590px de altura. Abaixo disso rola por conta própria. Valores nas variáveis --menu-* da classe .menu-lateral, em app/globals.css.
- Relatórios: entre 768px e 1023px de largura (tablet, janela reduzida) as abas de módulo viram botões que quebram linha, como no celular. Antes as últimas abas ficavam cortadas. Testado de 768px a 1440px em todas as telas, sem nada vazando para os lados.
- Campo de cliente (orçamento, pedido, agenda) virou busca: digita e filtra por nome, bairro ou telefone, sem diferenciar acento. Se nada bate, aparece o botão "Adicionar", que abre o cadastro com o nome digitado e já escolhe o cliente novo. O botão "Novo" ao lado do campo saiu. Teclado: setas, Enter e Esc. Componente ClienteSelect, em components/forms.tsx.
- Menu lateral: Compras fica no grupo de cima, logo depois de Pedidos (saiu de Gestão). No celular a barra inferior continua Início, Orçamentos, Pedidos, Clientes e Mais (lista fixa em navBarraCelular, lib/nav.ts); Compras é o primeiro item da tela Mais.
- Botão de tema (components/BotaoTema.tsx) no canto superior direito: no computador fica fixo na margem direita, fora do conteúdo; no celular fica no topo da página e sobe ao rolar. Animação em app/globals.css (.botao-tema), só roda depois do primeiro clique. Saíram o seletor Claro/Escuro do menu lateral e o cartão Aparência da tela Mais.

## Próximos passos
1. Equipe liberada até agora: joao@davas.com. Cada novo login precisa ser criado no Supabase e o e-mail colocado na tabela `equipe` (README > Supabase).
2. Desligar o cadastro aberto no Supabase.
3. Publicar na Vercel com as variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY e testar com dados reais.
4. Com o endereço da Vercel definido, colocar ele no Supabase em Authentication > URL Configuration > Site URL (senão o link de "Esqueci minha senha" aponta para o lugar errado).
5. Logo no Storage do Supabase (hoje vai como imagem pequena dentro da configuração).
6. Faltam no Figma: versões mobile de Relatórios, Configurações e Ajuda e a tela de login (já existe no código).

## Fluxo de trabalho (obrigatório)
- Repositório oficial: https://github.com/davas-mkt/planned (branch main).
- Antes de mexer: `git pull` para partir da versão mais nova.
- Toda alteração termina com commit em português explicando o que mudou e push para a main.
- Toda alteração também atualiza este CONTEXTO.md: "Estado atual", "Próximos passos" e uma linha no "Histórico" abaixo.

## Histórico
- 2026-12-02: integração com Supabase (login, gravação automática, modo de teste local), correção de link dentro de link no celular, ícone da aba.
- 2026-12-04: repositório oficial é o davas-mkt/planned (o joaozzns/planned ficou na versão anterior ao Supabase); fluxo de trabalho definido.
- 2026-12-04: menu lateral passa a acompanhar a rolagem da página.
- 2026-12-04: menu lateral e conteúdo passam a rolar de forma independente (substitui a mudança anterior, a pedido do João).
- 2026-12-04: menu lateral se ajusta à altura da janela; abas de Relatórios quebram linha em tablet e janela reduzida.
- 2026-12-04: campo de cliente com busca e botão "Adicionar" quando o cliente não existe (substitui o botão "Novo").
- 2026-12-04: Compras sobe para o grupo de cima do menu, depois de Pedidos.
- 2026-12-04: troca de tema vira um ícone animado no canto superior direito (sai do menu lateral e da tela Mais).
- 2026-12-21: projeto Supabase criado, tabelas aplicadas, acesso restrito à lista da equipe.

- 2026-12-21: tela de login redesenhada com as cores do sistema; fluxo completo de recuperação de senha.
- 2026-12-21: logo da Planned no menu, no login, no celular, no PDF e no ícone da aba.
- 2026-12-21: logo da tela de login diminuída (150 px no computador, 108 px no celular).
- 2026-12-21: logo diminuída também no menu lateral (116 px) e no topo da tela inicial do celular (124 px).
- 2026-12-21: corrigido o primeiro acesso voltando a cada recarga (login fora da equipe); joao@davas.com liberado; nova tela "Acesso ainda não liberado".
## Preferências do João
- Respostas curtas e diretas, em português do Brasil.
- Sem travessão.
- Gosta de receber o trabalho pronto, em vez de muitas perguntas.
