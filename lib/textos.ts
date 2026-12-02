// Mensagens prontas para WhatsApp.

import type { Cliente, Config, Orcamento, Parcela, Pedido } from "./types";
import { addDias, brl, fmtData, fmtDataCompleta } from "./format";
import { numeroFmt } from "./regras";

const primeiroNome = (nome: string) => nome.split(" ")[0];

export function textoWhatsAppOrcamento(o: Orcamento, c: Cliente, config: Config) {
  const validade = o.enviadoEm ? ` Ele vale até ${fmtDataCompleta(addDias(o.enviadoEm, o.validadeDias))}.` : "";
  return `Olá, ${primeiroNome(c.nome)}! Aqui é da ${config.nome}. Segue o orçamento nº ${numeroFmt(o.numero)} (${o.titulo}), no valor de ${brl(o.valor)}.${validade} Qualquer dúvida, é só chamar.`;
}

export function textoWhatsAppCobranca(x: Parcela, p: Pedido | undefined, c: Cliente, config: Config) {
  const venc = x.vencimento ? ` com vencimento em ${fmtData(x.vencimento)}` : "";
  const pedido = p ? ` do pedido ${numeroFmt(p.numero)} (${p.titulo})` : "";
  return `Olá, ${primeiroNome(c.nome)}! Aqui é da ${config.nome}. Passando para lembrar do pagamento de ${brl(x.valor)}${pedido}${venc}. Se já pagou, pode desconsiderar. Obrigado!`;
}

export function textoWhatsAppPedido(p: Pedido, c: Cliente, config: Config) {
  return `Olá, ${primeiroNome(c.nome)}! Aqui é da ${config.nome}. Atualização do seu pedido ${numeroFmt(p.numero)} (${p.titulo}): ${p.etapa.toLowerCase()}.`;
}
