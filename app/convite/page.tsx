// No modo nuvem, o StoreProvider abre a tela de convite antes de chegar aqui.
// Esta página só aparece no modo de teste (sem banco), onde não há convites.
export default function Convite() {
  return <p className="py-16 text-center text-[15px] text-muted">Convites funcionam quando o sistema está ligado ao banco de dados.</p>;
}
