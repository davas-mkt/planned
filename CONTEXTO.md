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
- Equipe e permissões (só no modo nuvem): tela /equipe para administradores (app/equipe/page.tsx). Adicionar pessoa com nome, cargo, tipo de acesso (Administrador ou Colaborador) e módulos liberados (lib/permissoes.ts, com atalhos Vendas/Produção/Financeiro). Duas formas de dar acesso: link de convite (vale 7 dias, uso único; a pessoa abre /convite?c=..., põe e-mail e cria a senha) ou criar a conta na hora com e-mail e senha. Na ficha da pessoa: editar, definir nova senha, desativar. O menu, a barra do celular e a tela Mais escondem o que a pessoa não pode ver; abrir a rota direto mostra "Você não tem acesso a esta área".
- Banco: supabase/equipe.sql (colunas cargo, papel, permissoes, ativo, user_id na equipe; tabela convites; só admin lê a equipe toda e os convites; trava que impede ficar sem administrador). Função no servidor supabase/functions/equipe (Edge Function "equipe", Verify JWT desligado): ver-convite, aceitar-convite, criar-conta, alterar-senha. Administrador atual: joao@davas.com.
- Permissões no banco (supabase/permissoes.sql): cada tabela só abre para quem tem um módulo que depende dela (função privado.pode_algum), então o app nem recebe dados de módulos não liberados. Acessos que vêm junto: Pedidos traz materiais e agenda, mas não os pagamentos; Orçamentos gera pedido e parcelas ao aprovar; Compras vê só as despesas das compras (aluguel etc. só com Financeiro); Configurações altera os nomes das etapas nos pedidos; config é lida por todos e só Configurações grava. Sem acesso a pagamentos (lib/permissoes.ts vePagamentos), o app esconde o quadro Pagamentos, a coluna Recebido, "Novo pedido" e "Excluir pedido". Testado com vendedor, montador, produção+compras e financeiro.
- Botão de tema virou um interruptor (sol e lua lado a lado, bolinha desliza para o modo ativo), alinhado à borda direita do conteúdo, no espaço acima do título (computador) e ao lado da data no topo (celular); rola junto com a página.
- Busca geral (components/Busca.tsx, motor em lib/busca.ts): abre com ⌘K / Ctrl+K, pelo botão "Buscar" do menu lateral ou pela lupa no topo do celular. Procura em clientes (nome, telefone, bairro), orçamentos e pedidos (número, título, cliente), compras, fornecedores e materiais; ignora acentos e maiúsculas; setas e Enter. Sem texto, mostra ações rápidas e atalhos para os módulos. Respeita as permissões. Compra, fornecedor e material abrem a janela do item na tela certa (lib/abrir.ts: ?abrir=<id> ou evento quando já está na tela).
- Histórico de quem fez o quê: gatilho no banco (supabase/historico.sql) grava cada criação, alteração e exclusão com quem fez e só os campos que mudaram; ninguém apaga ou forja. Tela /historico (só admin) com filtro por pessoa e área, agrupada por dia, frases legíveis (lib/historico.ts) e link para o item. Quadro "Histórico" no pedido (inclui as parcelas) e no orçamento, só para admin.
- Meu dia (components/MeuDia.tsx): quem não tem o módulo Início vê uma tela inicial montada pelos módulos liberados: agenda dos próximos 7 dias, produção (atrasados primeiro), orçamentos sem resposta, a receber (vencidas e próximos 7 dias), materiais acabando, compras a receber; saudação com nome e cargo e resumo do dia. A rota "/" agora é livre para todos.
- Logo no Supabase Storage (supabase/storage.sql): pasta pública "marca" (PNG, JPG, WebP até 3 MB; só a equipe envia). Em Configurações, no modo nuvem, a logo vai em até 1200 px e o endereço fica em config.logo; a antiga é apagada ao salvar. No modo de teste continua como imagem pequena no navegador.
- Corrigido: link dentro de link nas listas do celular (erro de hidratação). Adicionado ícone da aba.
- Menu lateral (desktop) e conteúdo rolam de forma independente: com o mouse no menu, só o menu rola; com o mouse no conteúdo, só o conteúdo. A rolagem do menu nunca passa para a página, mesmo quando ele chega ao fim ou cabe inteiro. Lógica no hook useRolagemSoNoMenu, em components/Sidebar.tsx.
- Menu lateral se ajusta à altura da janela: os espaçamentos encolhem de forma contínua entre 840px (tamanho cheio) e 600px (compacto), então ele cabe inteiro em janelas de até ~590px de altura. Abaixo disso rola por conta própria. Valores nas variáveis --menu-* da classe .menu-lateral, em app/globals.css.
- Relatórios: entre 768px e 1023px de largura (tablet, janela reduzida) as abas de módulo viram botões que quebram linha, como no celular. Antes as últimas abas ficavam cortadas. Testado de 768px a 1440px em todas as telas, sem nada vazando para os lados.
- Campo de cliente (orçamento, pedido, agenda) virou busca: digita e filtra por nome, bairro ou telefone, sem diferenciar acento. Se nada bate, aparece o botão "Adicionar", que abre o cadastro com o nome digitado e já escolhe o cliente novo. O botão "Novo" ao lado do campo saiu. Teclado: setas, Enter e Esc. Componente ClienteSelect, em components/forms.tsx.
- Menu lateral: Compras fica no grupo de cima, logo depois de Pedidos (saiu de Gestão). No celular a barra inferior continua Início, Orçamentos, Pedidos, Clientes e Mais (lista fixa em navBarraCelular, lib/nav.ts); Compras é o primeiro item da tela Mais.
- Botão de tema (components/BotaoTema.tsx) no canto superior direito: no computador fica fixo na margem direita, fora do conteúdo; no celular fica no topo da página e sobe ao rolar. Animação em app/globals.css (.botao-tema), só roda depois do primeiro clique. Saíram o seletor Claro/Escuro do menu lateral e o cartão Aparência da tela Mais.

## Próximos passos
1. Testar a Equipe de ponta a ponta na Vercel: gerar um convite, abrir o link em outra janela anônima, criar o acesso; criar uma conta direto; trocar senha; desativar.
2. Publicar na Vercel com as variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY e testar com dados reais.
- Antes de colocar em uso de verdade: apagar os dados de exemplo do banco (28 clientes fictícios e tudo ligado a eles), mantendo equipe e config. Decisão de 2026-12-21: manter por enquanto, sistema em teste e desenvolvimento.
3. Com o endereço da Vercel definido, colocar ele no Supabase em Authentication > URL Configuration > Site URL (senão o link de "Esqueci minha senha" aponta para o lugar errado).
4. Logo no Storage do Supabase (hoje vai como imagem pequena dentro da configuração).
5. Faltam no Figma: versões mobile de Relatórios, Configurações e Ajuda e a tela de login (já existe no código).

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
- 2026-12-21: cadastro aberto desligado no Supabase (só entra quem o admin convida ou cria).
- 2026-12-21: revisão do banco (sem tabelas abertas, regra da equipe otimizada).
- 2026-12-21: permissões separadas por tabela no banco (permissoes.sql) e app ajustado para quem não vê pagamentos.
- 2026-12-21: tela Equipe (convite por link e criação de conta, cargo, permissões por módulo), tela de convite, menu filtrado por permissão; botão de tema alinhado ao conteúdo.
- 2026-12-21: botão de tema vira interruptor visível com sol e lua (mais fácil de perceber).
- 2026-12-21: busca geral (⌘K / Ctrl+K) em clientes, orçamentos, pedidos, compras, fornecedores e materiais.
- 2026-12-21: histórico de quem fez o quê (banco + tela + quadro no pedido e orçamento), Meu dia por cargo, logo no Supabase Storage.
## Preferências do João
- Respostas curtas e diretas, em português do Brasil.
- Sem travessão.
- Gosta de receber o trabalho pronto, em vez de muitas perguntas.
