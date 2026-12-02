import { Button, Card } from "./ui";

export function NaoEncontrado({ oque, voltar }: { oque: string; voltar: string }) {
  return (
    <Card className="flex flex-col items-center gap-4 py-12 text-center">
      <p className="text-lg font-medium">{oque} não encontrado</p>
      <p className="text-sm text-muted">Pode ter sido excluído.</p>
      <Button href={voltar} variant="secondary" icon={null}>
        Voltar
      </Button>
    </Card>
  );
}
