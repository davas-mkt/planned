// Dados de exemplo (os mesmos do Figma), com datas calculadas a partir de hoje
// para o esboço nunca parecer parado no tempo. Inclui 6 meses de histórico
// para os relatórios terem números.

import type { Cliente, Compra, Compromisso, Config, DB, Despesa, ItemOrcamento, Material, Movimentacao, Orcamento, Parcela, Pedido } from "./types";
import { addDias, addMeses, hoje, mesDe, toIso, parseIso } from "./format";

export const VERSAO_DB = 1;

export const configPadrao: Config = {
  nome: "Planned",
  slogan: "Marcenaria sob medida",
  logo: "/marca/vertical-principal.png",
  whatsapp: "(31) 99999-0000",
  email: "contato@planned.com.br",
  endereco: "Rua dos Marceneiros, 45 · Centro",
  validadeDias: 15,
  prazoDias: 30,
  condicoes: "50% de sinal na aprovação e 50% na entrega",
  margemPadrao: 35,
  sinalPadrao: 50,
  etapas: ["Aguardando início", "Em produção", "Acabamento", "Pronto", "Entregue"],
  formas: [
    { nome: "Pix", ativo: true },
    { nome: "Dinheiro", ativo: true },
    { nome: "Cartão", ativo: true },
    { nome: "Transferência", ativo: true },
    { nome: "Boleto", ativo: false },
    { nome: "Débito automático", ativo: true },
  ],
};

// Gerador pseudoaleatório com semente fixa: o histórico sai sempre igual.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function criarSeed(): DB {
  const T = hoje();
  const d = (n: number) => addDias(T, n);
  let seq = 0;
  const id = (p: string) => `${p}${++seq}`;
  const rand = rng(42);
  const entre = (a: number, b: number) => Math.round(a + rand() * (b - a));
  const escolhe = <X,>(xs: X[]) => xs[Math.floor(rand() * xs.length)];

  /* ---------- Materiais ---------- */
  const materiais: Material[] = [
    { id: "m1", nome: "MDF branco 18 mm", detalhe: "Chapa 2,75 × 1,85 m", categoria: "Chapas", un: "chapas", qtd: 3, minimo: 6, custo: 230 },
    { id: "m2", nome: "Corrediça telescópica 45 cm", detalhe: "Par", categoria: "Ferragens", un: "pares", qtd: 24, minimo: 10, custo: 32 },
    { id: "m3", nome: "Fita de borda branca 22 mm", detalhe: "Rolo 50 m", categoria: "Acabamentos", un: "rolos", qtd: 1, minimo: 2, custo: 70 },
    { id: "m4", nome: "MDF freijó 18 mm", detalhe: "Chapa 2,75 × 1,85 m", categoria: "Chapas", un: "chapas", qtd: 5, minimo: 2, custo: 370 },
    { id: "m5", nome: "Dobradiça com amortecedor", detalhe: "Unidade", categoria: "Ferragens", un: "un.", qtd: 36, minimo: 20, custo: 11 },
    { id: "m6", nome: "Puxador perfil alumínio", detalhe: "Barra 3 m", categoria: "Ferragens", un: "barras", qtd: 9, minimo: 4, custo: 45 },
    { id: "m7", nome: "Verniz PU fosco", detalhe: "Galão 3,6 L", categoria: "Acabamentos", un: "galões", qtd: 3, minimo: 1, custo: 180 },
    { id: "m8", nome: "MDF cru 15 mm", detalhe: "Chapa 2,75 × 1,85 m", categoria: "Chapas", un: "chapas", qtd: 8, minimo: 4, custo: 160 },
    { id: "m9", nome: "Seladora", detalhe: "Galão 3,6 L", categoria: "Acabamentos", un: "galões", qtd: 2, minimo: 1, custo: 120 },
    { id: "m10", nome: "Parafuso 4 × 40", detalhe: "Caixa com 500", categoria: "Ferragens", un: "caixas", qtd: 6, minimo: 3, custo: 38 },
  ];
  const mat = (mid: string) => materiais.find((m) => m.id === mid)!;

  function itensPara(valor: number, margemAlvo: number, chapa = "m1"): { itens: ItemOrcamento[]; outrosCustos: number } {
    const custo = valor * (1 - margemAlvo);
    const linha = (mid: string, share: number): ItemOrcamento => {
      const m = mat(mid);
      return { id: id("i"), descricao: m.nome, qtd: Math.max(1, Math.round((custo * share) / m.custo)), un: m.un, custoUnit: m.custo, materialId: mid };
    };
    const itens = [linha(chapa, 0.55), linha("m5", 0.1), linha("m2", 0.08), linha("m3", 0.04)];
    const soma = itens.reduce((s, i) => s + i.qtd * i.custoUnit, 0);
    return { itens, outrosCustos: Math.max(0, Math.round(custo - soma)) };
  }

  /* ---------- Clientes ---------- */
  const cli = (cid: string, nome: string, telefone: string, bairro: string, obs: string, endereco = "", criadoEm = d(-200)): Cliente => ({ id: cid, nome, telefone, bairro, endereco, obs, criadoEm });
  const clientes: Cliente[] = [
    cli("c1", "Marcos Andrade", "(31) 98812-4410", "Centro", "Prefere acabamento fosco", "Rua Getúlio Vargas, 310"),
    cli("c2", "Luciana Reis", "(31) 99740-2271", "Pará", "Atender depois das 18h", "Rua Itabira, 88"),
    cli("c3", "Clínica Bem Estar", "(31) 3831-0920", "Major Lage", "Contato: Dra. Sônia", "Av. João Pinheiro, 1020"),
    cli("c4", "Paulo Henrique", "(31) 98455-1093", "Juca Rosa", "Indicação do Marcos"),
    cli("c5", "Juliana Costa", "(31) 99102-7734", "Areão", "Orçamento em aberto", "", d(-20)),
    cli("c6", "Beatriz Nunes", "(31) 98670-3318", "Vila Técnica", "Mesa em madeira maciça"),
    cli("c7", "Diego Martins", "(31) 99233-5806", "Fênix", ""),
    cli("c8", "Roberto Alves", "(31) 98123-5544", "Bela Vista", "Quer freijó natural", "", d(-15)),
    cli("c9", "Escritório Prado", "(31) 3834-2210", "Centro", "Falar com Renato", "", d(-6)),
    cli("c10", "Carla Mendes", "(31) 99611-4802", "Campestre", "", "", d(-3)),
    cli("c11", "Sérgio Lopes", "(31) 98744-0912", "Pedreira", ""),
    cli("c12", "Renata Prado", "(31) 99377-1288", "Belvedere", "Closet no quarto de casal", "", d(-2)),
    cli("c13", "Fernanda Lima", "(31) 99850-6631", "Água Fresca", ""),
    cli("c14", "Ana Souza", "(31) 98201-7745", "Esplanada", "Medição marcada", "Rua das Acácias, 120", d(-1)),
  ];
  const nomesHist = ["Gustavo Ribeiro", "Patrícia Gomes", "Hotel Serra Verde", "Rafael Teixeira", "Mariana Fonseca", "Eduardo Campos", "Vanessa Moura", "Thiago Barbosa", "Padaria Pão Nosso", "Aline Ferreira", "Leonardo Dias", "Camila Rocha", "Ricardo Neves", "Sandra Oliveira"];
  const bairros = ["Centro", "Areão", "Bela Vista", "Pará", "Campestre", "Fênix", "Esplanada", "Major Lage"];
  nomesHist.forEach((nome, i) =>
    clientes.push(cli(`ch${i}`, nome, `(31) 9${entre(8100, 9999)}-${entre(1000, 9999)}`, escolhe(bairros), "", "", d(-210 + i))),
  );

  /* ---------- Orçamentos, pedidos e parcelas atuais ---------- */
  const orcamentos: Orcamento[] = [];
  const pedidos: Pedido[] = [];
  const parcelas: Parcela[] = [];
  const cond = configPadrao.condicoes;

  const orc = (o: Partial<Orcamento> & Pick<Orcamento, "numero" | "clienteId" | "titulo" | "valor" | "situacao" | "criadoEm">, m: number, chapa?: string) => {
    const it = itensPara(o.valor, m, chapa);
    const full: Orcamento = { id: `o${o.numero}`, descricao: "", prazoDias: 30, validadeDias: 15, condicoes: cond, ...it, ...o };
    orcamentos.push(full);
    return full;
  };

  type Atual = [num: number, orcNum: number, cid: string, titulo: string, etapa: string, valor: number, criado: number, entrega: number, m: number];
  const atuais: Atual[] = [
    [96, 138, "c1", "Cozinha planejada em MDF branco", "Acabamento", 14200, -38, -2, 0.36],
    [95, 135, "c2", "Guarda-roupa casal, 6 portas", "Em produção", 10800, -30, -1, 0.37],
    [94, 134, "c3", "Balcão de recepção", "Pronto", 7900, -25, 2, 0.4],
    [93, 133, "c4", "Painel de TV com nichos", "Em produção", 6300, -20, 6, 0.38],
    [92, 132, "c7", "Escrivaninha e prateleiras", "Em produção", 3400, -14, 8, 0.42],
    [91, 131, "c6", "Mesa de jantar 8 lugares", "Pronto", 5200, -18, 9, 0.39],
    [90, 130, "c13", "Armário de banheiro", "Aguardando início", 2900, -5, 12, 0.41],
  ];
  for (const [num, onum, cid, titulo, etapa, valor, criado, entrega, m] of atuais) {
    const pid = `p${num}`;
    const o = orc({ numero: onum, clienteId: cid, titulo, valor, situacao: "Aprovado", criadoEm: d(criado - 12), enviadoEm: d(criado - 10), respondidoEm: d(criado), pedidoId: pid, descricao: `${titulo}. Medidas conforme visita técnica.` }, m);
    pedidos.push({ id: pid, numero: num, clienteId: cid, orcamentoId: o.id, titulo, descricao: o.descricao, valor, custoPrevisto: valor * (1 - m), etapa, criadoEm: d(criado), entrega: d(entrega), obs: "" });
  }
  const parc = (pid: string, descricao: string, valor: number, venc: number | null, forma: string, rec?: number) =>
    parcelas.push({ id: id("x"), pedidoId: pid, descricao, valor, vencimento: venc == null ? null : d(venc), forma, recebidoEm: rec == null ? undefined : d(rec) });
  parc("p96", "Sinal · 1 de 3", 7100, -38, "Pix", -38);
  parc("p96", "Parcela 2 de 3", 2300, -4, "Pix");
  parc("p96", "Parcela 3 de 3", 4800, null, "Pix");
  parc("p95", "Sinal", 5400, -30, "Pix", -30);
  parc("p95", "Pagamento final", 5400, null, "Pix");
  parc("p94", "Sinal", 3950, -25, "Transferência", -25);
  parc("p94", "Pagamento final", 3950, -1, "Transferência", -1);
  parc("p93", "Sinal · 1 de 2", 3150, -20, "Cartão", -20);
  parc("p93", "Parcela 2 de 2", 3150, 8, "Cartão");
  parc("p92", "Sinal", 1700, -1, "Dinheiro", -1);
  parc("p92", "Pagamento final", 1700, null, "Dinheiro");
  parc("p91", "Sinal", 2600, -18, "Pix", -18);
  parc("p91", "Pagamento final", 2600, 9, "Pix");
  parc("p90", "Sinal", 1450, -5, "Pix", -5);
  parc("p90", "Pagamento final", 1450, null, "Pix");

  orc({ numero: 142, clienteId: "c8", titulo: "Estante de sala em freijó", valor: 6800, situacao: "Enviado", criadoEm: d(-10), enviadoEm: d(-9), descricao: "Estante de 2,40 × 2,10 m em MDF freijó, com nichos abertos e duas portas inferiores." }, 0.38, "m4");
  orc({ numero: 141, clienteId: "c5", titulo: "Cozinha completa com ilha", valor: 17500, situacao: "Enviado", criadoEm: d(-6), enviadoEm: d(-5), descricao: "Armários superiores e inferiores, ilha central de 1,80 m com tampo, torre quente." }, 0.35);
  orc({ numero: 140, clienteId: "c9", titulo: "4 mesas e gaveteiros", valor: 4900, situacao: "Enviado", criadoEm: d(-3), enviadoEm: d(-2), descricao: "4 mesas de 1,40 × 0,70 m com gaveteiro de 3 gavetas." }, 0.41);
  orc({ numero: 139, clienteId: "c10", titulo: "Cabeceira estofada", valor: 2000, situacao: "Enviado", criadoEm: d(-2), enviadoEm: d(-1), descricao: "Cabeceira para cama king, estofada em linho cinza." }, 0.44);
  orc({ numero: 137, clienteId: "c11", titulo: "Rack e painel de TV", valor: 3600, situacao: "Recusado", criadoEm: d(-26), enviadoEm: d(-24), respondidoEm: d(-20), motivoRecusa: "Preço acima do esperado" }, 0.39);
  orc({ numero: 136, clienteId: "c12", titulo: "Closet em L", valor: 9800, situacao: "Rascunho", criadoEm: d(-1), descricao: "Closet em L com cabideiros, gaveteiro e sapateira." }, 0.36);

  const historicoAgenda: Compromisso[] = [];
  const horario = () => escolhe(["08:00", "09:30", "10:00", "14:00", "15:30", "16:00"]);

  /* ---------- Histórico de 6 meses ---------- */
  const movimentacoes: Movimentacao[] = [];
  const despesas: Despesa[] = [];
  const titulosHist = ["Cozinha planejada", "Guarda-roupa", "Painel de TV", "Home office", "Armário de lavanderia", "Closet", "Balcão de banheiro", "Estante de livros", "Rack de sala", "Mesa de jantar", "Cama com gavetas", "Armário de quarto infantil"];
  let numPed = 89;
  let numOrc = 129;
  const inicioMes = (k: number) => {
    const t = parseIso(T);
    return toIso(new Date(t.getFullYear(), t.getMonth() - k, 1));
  };
  for (let k = 6; k >= 1; k--) {
    const base = inicioMes(k);
    const nPed = entre(5, 7);
    for (let j = 0; j < nPed; j++) {
      const cid = `ch${entre(0, nomesHist.length - 1)}`;
      const titulo = escolhe(titulosHist);
      const valor = entre(25, 140) * 100;
      const m = entre(33, 42) / 100;
      const criado = addDias(base, entre(0, 27));
      const prazo = entre(14, 30);
      const entrega = addDias(criado, prazo);
      const atraso = rand() < 0.15 ? entre(1, 5) : 0;
      const entregue = addDias(entrega, atraso);
      if (entregue >= T) continue;
      const pid = id("ph");
      const o = orc({ numero: numOrc--, clienteId: cid, titulo, valor, situacao: "Aprovado", criadoEm: addDias(criado, -8), enviadoEm: addDias(criado, -7), respondidoEm: criado, pedidoId: pid }, m);
      // Medição antes do orçamento e instalação no dia da entrega (na maioria dos pedidos)
      historicoAgenda.push({ id: id("a"), tipo: "Medição", data: addDias(criado, -10), hora: horario(), titulo: titulo, clienteId: cid, endereco: "", obs: "" });
      if (rand() < 0.6) historicoAgenda.push({ id: id("a"), tipo: "Instalação", data: entregue, hora: horario(), titulo, clienteId: cid, pedidoId: pid, endereco: "", obs: "" });
      pedidos.push({ id: pid, numero: numPed--, clienteId: cid, orcamentoId: o.id, titulo, descricao: "", valor, custoPrevisto: valor * (1 - m), etapa: "Entregue", criadoEm: criado, entrega, entregueEm: entregue, obs: "" });
      const forma = escolhe(["Pix", "Pix", "Pix", "Transferência", "Cartão", "Dinheiro"]);
      parcelas.push({ id: id("x"), pedidoId: pid, descricao: "Sinal", valor: valor / 2, vencimento: criado, forma, recebidoEm: criado });
      parcelas.push({ id: id("x"), pedidoId: pid, descricao: "Pagamento final", valor: valor / 2, vencimento: null, forma, recebidoEm: entregue });
      // Material usado no pedido
      for (const it of o.itens) {
        if (!it.materialId) continue;
        movimentacoes.push({ id: id("v"), materialId: it.materialId, tipo: "Uso", qtd: -it.qtd, data: addDias(criado, entre(2, 6)), pedidoId: pid, obs: "" });
      }
    }
    const nRec = entre(1, 3);
    for (let j = 0; j < nRec; j++) {
      const enviado = addDias(base, entre(0, 25));
      const cidR = `ch${entre(0, nomesHist.length - 1)}`;
      const tituloR = escolhe(titulosHist);
      historicoAgenda.push({ id: id("a"), tipo: rand() < 0.5 ? "Medição" : "Visita", data: addDias(enviado, -3), hora: horario(), titulo: tituloR, clienteId: cidR, endereco: "", obs: "" });
      orc({ numero: numOrc--, clienteId: cidR, titulo: tituloR, valor: entre(20, 120) * 100, situacao: "Recusado", criadoEm: addDias(enviado, -1), enviadoEm: enviado, respondidoEm: addDias(enviado, entre(2, 8)), motivoRecusa: escolhe(["Preço acima do esperado", "Preço acima do esperado", "Prazo de entrega", "Fechou com outra marcenaria", "Desistiu do móvel"]) }, 0.38);
    }
    // Despesas fixas do mês
    const mes = (dia: number) => addDias(base, dia - 1);
    despesas.push({ id: id("d"), descricao: "Aluguel da oficina", detalhe: "", categoria: "Aluguel", forma: "Pix", valor: 900, vencimento: mes(1), pagoEm: mes(1) });
    despesas.push({ id: id("d"), descricao: "Cemig", detalhe: "Conta de luz da oficina", categoria: "Energia", forma: "Débito automático", valor: entre(330, 430), vencimento: mes(28), pagoEm: mes(28) });
    despesas.push({ id: id("d"), descricao: "Internet", detalhe: "Plano da oficina", categoria: "Internet e telefone", forma: "Débito automático", valor: 120, vencimento: mes(8), pagoEm: mes(8) });
    despesas.push({ id: id("d"), descricao: "Madeireira São José", detalhe: "Chapas de MDF", categoria: "Material", forma: "Boleto", valor: entre(18, 40) * 100, vencimento: mes(12), pagoEm: mes(12) });
    despesas.push({ id: id("d"), descricao: "Ferragens Itabira", detalhe: "Ferragens diversas", categoria: "Material", forma: "Pix", valor: entre(4, 12) * 100, vencimento: mes(18), pagoEm: mes(18) });
  }
  /* ---------- Fornecedores e compras ---------- */
  const fornecedores = [
    { id: "f1", nome: "Madeireira São José", telefone: "(31) 3831-4455", contato: "Seu José", obs: "Entrega em 3 dias úteis" },
    { id: "f2", nome: "Ferragens Itabira", telefone: "(31) 3834-1020", contato: "Cláudia", obs: "" },
    { id: "f3", nome: "Tintas Minas", telefone: "(31) 3832-7788", contato: "Marcelo", obs: "Desconto à vista" },
  ];
  const compras: Compra[] = [];
  const compra = (numero: number, fid: string, itens: [string, number, number, number][], data: number, prev: number, forma: string, pago?: number, vencDesp?: number) => {
    const cid = `k${numero}`;
    const c: Compra = {
      id: cid,
      numero,
      fornecedorId: fid,
      itens: itens.map(([mid, qtd, custo, rec]) => ({ id: id("ki"), materialId: mid, qtd, custoUnit: custo, recebido: rec })),
      data: d(data),
      previsao: d(prev),
      forma,
      obs: "",
    };
    const valor = c.itens.reduce((s, i) => s + i.qtd * i.custoUnit, 0);
    const forn = fornecedores.find((f) => f.id === fid)!;
    const did = id("d");
    c.despesaId = did;
    despesas.push({
      id: did,
      descricao: `Compra ${String(numero).padStart(3, "0")} · ${forn.nome}`,
      detalhe: c.itens.map((i) => `${i.qtd} ${mat(i.materialId).un} ${mat(i.materialId).nome}`).join(", "),
      categoria: "Material",
      forma,
      valor,
      vencimento: d(vencDesp ?? data),
      pagoEm: pago == null ? undefined : d(pago),
      compraId: cid,
    });
    compras.push(c);
  };
  compra(31, "f1", [["m1", 8, 230, 0]], 0, 3, "Boleto", undefined, 28);
  compra(30, "f2", [["m2", 20, 32, 20], ["m5", 40, 12, 0]], -4, 1, "Pix", undefined, 8);
  compra(29, "f3", [["m7", 2, 180, 0], ["m9", 1, 120, 0]], -7, 2, "Pix", undefined, 5);
  compra(28, "f1", [["m4", 4, 370, 4]], -12, -9, "Boleto", -12);
  compra(27, "f2", [["m6", 9, 45, 9]], -18, -15, "Pix", -18);

  /* ---------- Movimentações recentes ---------- */
  const mov = (materialId: string, tipo: Movimentacao["tipo"], qtd: number, data: number, extra: Partial<Movimentacao> = {}) =>
    movimentacoes.push({ id: id("v"), materialId, tipo, qtd, data: d(data), obs: "", ...extra });
  mov("m6", "Entrada", 9, -15, { compraId: "k27" });
  mov("m4", "Entrada", 4, -9, { compraId: "k28" });
  mov("m7", "Perda", -1, -20, { obs: "Lata danificada" });
  mov("m6", "Uso", -2, -14, { pedidoId: "p94" });
  mov("m3", "Uso", -1, -5, { pedidoId: "p93" });
  mov("m2", "Uso", -6, -4, { pedidoId: "p96" });
  mov("m2", "Entrada", 20, -2, { compraId: "k30" });
  mov("m1", "Uso", -4, -1, { pedidoId: "p95" });

  /* ---------- Despesas deste mês e contas a pagar ---------- */
  const mesAtual = mesDe(T);
  const dia1 = `${mesAtual}-01`;
  despesas.push({ id: id("d"), descricao: "Aluguel da oficina", detalhe: "", categoria: "Aluguel", forma: "Pix", valor: 900, vencimento: dia1, pagoEm: dia1 });
  despesas.push({ id: id("d"), descricao: "Cemig", detalhe: "Conta de luz da oficina", categoria: "Energia", forma: "Débito automático", valor: 380, vencimento: d(-2), pagoEm: d(-2) });
  despesas.push({ id: id("d"), descricao: "Internet", detalhe: "Plano da oficina", categoria: "Internet e telefone", forma: "Débito automático", valor: 120, vencimento: d(6) });
  despesas.push({ id: id("d"), descricao: "Aluguel da oficina", detalhe: "Próximo mês", categoria: "Aluguel", forma: "Pix", valor: 900, vencimento: addMeses(dia1, 1) });

  /* ---------- Agenda ---------- */
  const compromissos: Compromisso[] = [
    { id: "a1", tipo: "Visita", data: d(-1), hora: "16:00", titulo: "Visita", clienteId: "c11", endereco: "", obs: "" },
    { id: "a2", tipo: "Medição", data: d(0), hora: "14:00", titulo: "Medição", clienteId: "c14", endereco: "Rua das Acácias, 120", obs: "" },
    { id: "a3", tipo: "Visita", data: d(1), hora: "09:30", titulo: "Orçamento de estante", clienteId: "c8", endereco: "", obs: "" },
    { id: "a4", tipo: "Instalação", data: d(2), hora: "08:00", titulo: "Balcão de recepção", clienteId: "c3", pedidoId: "p94", endereco: "Av. João Pinheiro, 1020", obs: "" },
    { id: "a5", tipo: "Medição", data: d(2), hora: "15:00", titulo: "Cozinha", clienteId: "c5", endereco: "", obs: "" },
  ];

  compromissos.push(...historicoAgenda.filter((c) => c.data < d(-1)));

  return {
    versao: VERSAO_DB,
    clientes,
    orcamentos,
    pedidos,
    parcelas,
    compromissos,
    despesas,
    materiais,
    movimentacoes,
    fornecedores,
    compras,
    config: configPadrao,
  };
}
