// Modelo de dados do Planned. Cada tipo vira uma tabela quando o Supabase entrar.
// Datas são strings "AAAA-MM-DD"; valores em reais.

export type Tone = "accent" | "green" | "red" | "gray" | "blue";

export type Cliente = {
  id: string;
  nome: string;
  telefone: string;
  bairro: string;
  endereco: string;
  obs: string;
  criadoEm: string;
};

export type ItemOrcamento = {
  id: string;
  descricao: string;
  qtd: number;
  un: string;
  custoUnit: number;
  materialId?: string;
};

export type SituacaoOrcamento = "Rascunho" | "Enviado" | "Aprovado" | "Recusado";

export type Orcamento = {
  id: string;
  numero: number;
  clienteId: string;
  titulo: string;
  /** Texto que o cliente lê no PDF: medidas, acabamento, o que está incluso. */
  descricao: string;
  itens: ItemOrcamento[];
  /** Mão de obra terceirizada, frete, instalação etc. */
  outrosCustos: number;
  valor: number;
  prazoDias: number;
  validadeDias: number;
  condicoes: string;
  situacao: SituacaoOrcamento;
  criadoEm: string;
  enviadoEm?: string;
  respondidoEm?: string;
  motivoRecusa?: string;
  pedidoId?: string;
};

export type Pedido = {
  id: string;
  numero: number;
  clienteId: string;
  orcamentoId?: string;
  titulo: string;
  descricao: string;
  valor: number;
  custoPrevisto: number;
  etapa: string;
  criadoEm: string;
  entrega: string;
  entregueEm?: string;
  obs: string;
};

export type Parcela = {
  id: string;
  pedidoId: string;
  descricao: string;
  valor: number;
  /** null = paga na entrega */
  vencimento: string | null;
  forma: string;
  recebidoEm?: string;
};

export type TipoCompromisso = "Entrega" | "Instalação" | "Medição" | "Visita";

export type Compromisso = {
  id: string;
  tipo: Exclude<TipoCompromisso, "Entrega">;
  data: string;
  hora: string;
  titulo: string;
  clienteId?: string;
  pedidoId?: string;
  endereco: string;
  obs: string;
};

export type Despesa = {
  id: string;
  descricao: string;
  detalhe: string;
  categoria: string;
  forma: string;
  valor: number;
  vencimento: string;
  pagoEm?: string;
  compraId?: string;
};

export type CategoriaMaterial = "Chapas" | "Ferragens" | "Acabamentos" | "Outros";

export type Material = {
  id: string;
  nome: string;
  detalhe: string;
  categoria: CategoriaMaterial;
  un: string;
  qtd: number;
  minimo: number;
  custo: number;
};

export type TipoMov = "Entrada" | "Uso" | "Perda" | "Ajuste";

export type Movimentacao = {
  id: string;
  materialId: string;
  tipo: TipoMov;
  /** Positivo soma ao estoque, negativo tira. */
  qtd: number;
  data: string;
  pedidoId?: string;
  compraId?: string;
  obs: string;
};

export type Fornecedor = {
  id: string;
  nome: string;
  telefone: string;
  contato: string;
  obs: string;
};

export type ItemCompra = {
  id: string;
  materialId: string;
  qtd: number;
  custoUnit: number;
  recebido: number;
};

export type Compra = {
  id: string;
  numero: number;
  fornecedorId: string;
  itens: ItemCompra[];
  data: string;
  previsao: string;
  forma: string;
  despesaId?: string;
  obs: string;
};

export type Config = {
  nome: string;
  slogan: string;
  whatsapp: string;
  email: string;
  endereco: string;
  logo?: string;
  validadeDias: number;
  prazoDias: number;
  condicoes: string;
  margemPadrao: number;
  sinalPadrao: number;
  etapas: string[];
  formas: { nome: string; ativo: boolean }[];
};

export type DB = {
  versao: number;
  clientes: Cliente[];
  orcamentos: Orcamento[];
  pedidos: Pedido[];
  parcelas: Parcela[];
  compromissos: Compromisso[];
  despesas: Despesa[];
  materiais: Material[];
  movimentacoes: Movimentacao[];
  fornecedores: Fornecedor[];
  compras: Compra[];
  config: Config;
};
