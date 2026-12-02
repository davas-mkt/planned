// Dados de exemplo, iguais aos do design no Figma.
// Trocar por consultas ao banco (ex.: Supabase) quando o backend existir.

export type Tone = "accent" | "green" | "red" | "gray" | "blue";

export const resumoInicio = [
  { label: "Pedidos em andamento", value: "7", note: "2 atrasados", alert: true },
  { label: "Entregas esta semana", value: "3", note: "Próxima: sexta, 4/12" },
  { label: "Orçamentos sem resposta", value: "4", note: "R$ 31.200 em aberto" },
  { label: "A receber", value: "R$ 18.450", note: "R$ 2.300 vencido", alert: true },
];

export const etapaTone: Record<string, Tone> = {
  "Aguardando início": "gray",
  "Em produção": "accent",
  Acabamento: "accent",
  Pronto: "green",
  Entregue: "green",
};

export const pedidos = [
  { n: "096", cliente: "Marcos Andrade", movel: "Cozinha planejada em MDF branco", etapa: "Acabamento", valor: "R$ 14.200", recebido: "R$ 9.500", entrega: "30/11 · 2 dias atrasado", atrasado: true },
  { n: "095", cliente: "Luciana Reis", movel: "Guarda-roupa casal, 6 portas", etapa: "Em produção", valor: "R$ 10.800", recebido: "R$ 5.400", entrega: "01/12 · 1 dia atrasado", atrasado: true },
  { n: "094", cliente: "Clínica Bem Estar", movel: "Balcão de recepção", etapa: "Pronto", valor: "R$ 7.900", recebido: "R$ 7.900", entrega: "Sex, 4/12" },
  { n: "093", cliente: "Paulo Henrique", movel: "Painel de TV com nichos", etapa: "Em produção", valor: "R$ 6.300", recebido: "R$ 3.150", entrega: "Ter, 8/12" },
  { n: "092", cliente: "Diego Martins", movel: "Escrivaninha e prateleiras", etapa: "Em produção", valor: "R$ 3.400", recebido: "R$ 1.700", entrega: "Qui, 10/12" },
  { n: "091", cliente: "Beatriz Nunes", movel: "Mesa de jantar 8 lugares", etapa: "Pronto", valor: "R$ 5.200", recebido: "R$ 2.600", entrega: "Sex, 11/12" },
  { n: "090", cliente: "Fernanda Lima", movel: "Armário de banheiro", etapa: "Aguardando início", valor: "R$ 2.900", recebido: "R$ 1.450", entrega: "Seg, 14/12" },
];

export const orcamentoTone: Record<string, Tone> = {
  Enviado: "accent",
  Aprovado: "green",
  Recusado: "red",
  Rascunho: "gray",
};

export const orcamentos = [
  { n: "142", cliente: "Roberto Alves", movel: "Estante de sala em freijó", valor: "R$ 6.800", margem: "38%", enviado: "23/11", validade: "08/12", vencendo: true, situacao: "Enviado", dias: "enviado há 9 dias" },
  { n: "141", cliente: "Juliana Costa", movel: "Cozinha completa com ilha", valor: "R$ 17.500", margem: "35%", enviado: "27/11", validade: "12/12", situacao: "Enviado", dias: "enviado há 5 dias" },
  { n: "140", cliente: "Escritório Prado", movel: "4 mesas e gaveteiros", valor: "R$ 4.900", margem: "41%", enviado: "30/11", validade: "15/12", situacao: "Enviado", dias: "enviado há 2 dias" },
  { n: "139", cliente: "Carla Mendes", movel: "Cabeceira estofada", valor: "R$ 2.000", margem: "44%", enviado: "01/12", validade: "16/12", situacao: "Enviado", dias: "enviado ontem" },
  { n: "138", cliente: "Marcos Andrade", movel: "Cozinha planejada em MDF branco", valor: "R$ 14.200", margem: "36%", enviado: "10/11", validade: "25/11", situacao: "Aprovado", dias: "" },
  { n: "137", cliente: "Sérgio Lopes", movel: "Rack e painel de TV", valor: "R$ 3.600", margem: "39%", enviado: "08/11", validade: "23/11", situacao: "Recusado", dias: "" },
  { n: "136", cliente: "Renata Prado", movel: "Closet em L", valor: "R$ 9.800", margem: "—", enviado: "—", validade: "—", situacao: "Rascunho", dias: "" },
];

export const clientes = [
  { nome: "Marcos Andrade", obs: "Prefere acabamento fosco", tel: "(31) 98812-4410", bairro: "Centro", pedidos: 3, ultimo: "Cozinha planejada · nov", total: "R$ 22.600" },
  { nome: "Luciana Reis", obs: "Atender depois das 18h", tel: "(31) 99740-2271", bairro: "Pará", pedidos: 1, ultimo: "Guarda-roupa casal · nov", total: "R$ 10.800" },
  { nome: "Clínica Bem Estar", obs: "Contato: Dra. Sônia", tel: "(31) 3831-0920", bairro: "Major Lage", pedidos: 2, ultimo: "Balcão de recepção · out", total: "R$ 12.400" },
  { nome: "Paulo Henrique", obs: "Indicação do Marcos", tel: "(31) 98455-1093", bairro: "Juca Rosa", pedidos: 1, ultimo: "Painel de TV · nov", total: "R$ 6.300" },
  { nome: "Juliana Costa", obs: "Orçamento em aberto", tel: "(31) 99102-7734", bairro: "Areão", pedidos: 0, ultimo: "—", total: "R$ 0" },
  { nome: "Beatriz Nunes", obs: "Mesa em madeira maciça", tel: "(31) 98670-3318", bairro: "Vila Técnica", pedidos: 2, ultimo: "Mesa de jantar · nov", total: "R$ 8.700" },
  { nome: "Diego Martins", obs: "—", tel: "(31) 99233-5806", bairro: "Fênix", pedidos: 1, ultimo: "Escrivaninha · nov", total: "R$ 3.400" },
];

export const recebimentos = [
  { cliente: "Marcos Andrade", pedido: "Pedido 096 · Cozinha planejada", parcela: "2 de 3", forma: "Pix", venc: "28/11", valor: "R$ 2.300", situacao: "Vencido" },
  { cliente: "Luciana Reis", pedido: "Pedido 095 · Guarda-roupa", parcela: "Pagamento final", forma: "Pix", venc: "Na entrega", valor: "R$ 5.400", situacao: "Pendente" },
  { cliente: "Paulo Henrique", pedido: "Pedido 093 · Painel de TV", parcela: "2 de 2", forma: "Cartão", venc: "10/12", valor: "R$ 3.150", situacao: "Pendente" },
  { cliente: "Diego Martins", pedido: "Pedido 092 · Escrivaninha", parcela: "Pagamento final", forma: "Dinheiro", venc: "Na entrega", valor: "R$ 1.700", situacao: "Pendente" },
  { cliente: "Beatriz Nunes", pedido: "Pedido 091 · Mesa de jantar", parcela: "Pagamento final", forma: "Pix", venc: "11/12", valor: "R$ 2.600", situacao: "Pendente" },
  { cliente: "Fernanda Lima", pedido: "Pedido 090 · Armário de banheiro", parcela: "Pagamento final", forma: "Pix", venc: "Na entrega", valor: "R$ 1.450", situacao: "Pendente" },
  { cliente: "Clínica Bem Estar", pedido: "Pedido 094 · Balcão", parcela: "Pagamento final", forma: "Transferência", venc: "01/12", valor: "R$ 3.950", situacao: "Recebido" },
];

export const recebimentoTone: Record<string, Tone> = { Vencido: "red", Pendente: "gray", Recebido: "green" };

export type Compromisso = { tipo: "Entrega" | "Instalação" | "Medição" | "Visita"; titulo: string; detalhe: string };
export const tipoTone: Record<Compromisso["tipo"], Tone> = { Entrega: "accent", Instalação: "green", Medição: "blue", Visita: "gray" };

export const semana: { dia: string; num: string; hoje?: boolean; itens: Compromisso[] }[] = [
  { dia: "Seg", num: "30", itens: [{ tipo: "Entrega", titulo: "Cozinha planejada", detalhe: "Marcos Andrade · atrasado" }] },
  { dia: "Ter", num: "1", itens: [{ tipo: "Entrega", titulo: "Guarda-roupa casal", detalhe: "Luciana Reis · atrasado" }, { tipo: "Visita", titulo: "16:00", detalhe: "Sérgio Lopes" }] },
  { dia: "Qua", num: "2", hoje: true, itens: [{ tipo: "Medição", titulo: "14:00", detalhe: "Ana Souza · Rua das Acácias, 120" }] },
  { dia: "Qui", num: "3", itens: [{ tipo: "Visita", titulo: "09:30", detalhe: "Roberto Alves · estante" }] },
  { dia: "Sex", num: "4", itens: [{ tipo: "Instalação", titulo: "08:00", detalhe: "Clínica Bem Estar · balcão" }, { tipo: "Medição", titulo: "15:00", detalhe: "Juliana Costa · cozinha" }] },
  { dia: "Sáb", num: "5", itens: [] },
  { dia: "Dom", num: "6", itens: [] },
];

export const lancamentos = [
  { data: "02/12", desc: "Compra 031 · Madeireira São José", det: "8 chapas MDF branco 18 mm", cat: "Material", forma: "Boleto", valor: "− R$ 1.840", entrada: false },
  { data: "01/12", desc: "Clínica Bem Estar", det: "Pedido 094 · pagamento final", cat: "Recebimento", forma: "Transferência", valor: "+ R$ 3.950", entrada: true },
  { data: "01/12", desc: "Aluguel da oficina", det: "Dezembro", cat: "Aluguel", forma: "Pix", valor: "− R$ 900", entrada: false },
  { data: "01/12", desc: "Diego Martins", det: "Pedido 092 · sinal", cat: "Recebimento", forma: "Dinheiro", valor: "+ R$ 900", entrada: true },
  { data: "30/11", desc: "Cemig", det: "Conta de luz da oficina", cat: "Energia", forma: "Débito", valor: "− R$ 380", entrada: false },
  { data: "29/11", desc: "Ferragens Itabira", det: "Dobradiças e corrediças", cat: "Material", forma: "Pix", valor: "− R$ 640", entrada: false },
];

export const materiais = [
  { nome: "MDF branco 18 mm", det: "Chapa 2,75 × 1,85 m", cat: "Chapas", qtd: 3, min: 6, un: "chapas", mov: "Uso · Pedido 095 · 01/12" },
  { nome: "Corrediça telescópica 45 cm", det: "Par", cat: "Ferragens", qtd: 4, min: 10, un: "pares", mov: "Uso · Pedido 096 · 28/11" },
  { nome: "Fita de borda branca 22 mm", det: "Rolo 50 m", cat: "Acabamentos", qtd: 1, min: 2, un: "rolo", mov: "Uso · Pedido 093 · 27/11" },
  { nome: "MDF freijó 18 mm", det: "Chapa 2,75 × 1,85 m", cat: "Chapas", qtd: 5, min: 2, un: "chapas", mov: "Entrada · Compra 030 · 25/11" },
  { nome: "Dobradiça com amortecedor", det: "Unidade", cat: "Ferragens", qtd: 36, min: 20, un: "un.", mov: "Entrada · Compra 029 · 20/11" },
  { nome: "Puxador perfil alumínio", det: "Barra 3 m", cat: "Ferragens", qtd: 9, min: 4, un: "barras", mov: "Uso · Pedido 094 · 18/11" },
  { nome: "Verniz PU fosco", det: "Galão 3,6 L", cat: "Acabamentos", qtd: 3, min: 1, un: "galões", mov: "Perda · 12/11" },
];

export const compras = [
  { n: "031", forn: "Madeireira São José", itens: "8 chapas MDF branco 18 mm, 2 chapas MDF freijó", valor: "R$ 1.840", data: "02/12", prev: "05/12", situacao: "Aguardando" },
  { n: "030", forn: "Ferragens Itabira", itens: "20 pares de corrediça, 40 dobradiças", valor: "R$ 1.120", data: "28/11", prev: "03/12", situacao: "Parcialmente recebida" },
  { n: "029", forn: "Tintas Minas", itens: "2 galões verniz PU, 1 galão seladora", valor: "R$ 690", data: "25/11", prev: "04/12", situacao: "Aguardando" },
  { n: "028", forn: "Madeireira São José", itens: "4 chapas MDF freijó 18 mm", valor: "R$ 1.480", data: "20/11", prev: "—", situacao: "Recebida" },
  { n: "027", forn: "Ferragens Itabira", itens: "Puxadores perfil alumínio", valor: "R$ 410", data: "14/11", prev: "—", situacao: "Recebida" },
];

export const compraTone: Record<string, Tone> = { Aguardando: "gray", "Parcialmente recebida": "accent", Recebida: "green" };

export const agendaHoje = [
  { dia: "Hoje", hora: "14:00", tipo: "Medição", quem: "Ana Souza · Rua das Acácias, 120" },
  { dia: "Qui, 3/12", hora: "09:30", tipo: "Visita", quem: "Roberto Alves · orçamento de estante" },
  { dia: "Sex, 4/12", hora: "08:00", tipo: "Instalação", quem: "Clínica Bem Estar · balcão de recepção" },
];
