"use client";

// Histórico (só administradores): tudo o que foi criado, alterado ou excluído, por quem e quando.

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button, Card, Field, PageHeader, Select } from "@/components/ui";
import { ListaHistorico } from "@/components/Historico";
import { useConta } from "@/lib/store";
import { AREAS, listarHistorico, type Registro } from "@/lib/historico";
import { listarEquipe } from "@/lib/equipe";

const POR_PAGINA = 50;

export default function Historico() {
  const { modo } = useConta();
  const [pessoas, setPessoas] = useState<{ value: string; label: string }[]>([]);
  const [email, setEmail] = useState("");
  const [area, setArea] = useState(AREAS[0].nome);
  const [lista, setLista] = useState<Registro[] | null>(null);
  const [temMais, setTemMais] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(
    async (de: number) => {
      setCarregando(true);
      setErro("");
      try {
        const tabelas = AREAS.find((a) => a.nome === area)?.tabelas ?? [];
        const novos = await listarHistorico({ de, ate: de + POR_PAGINA - 1, email: email || undefined, tabelas });
        setLista((atual) => (de === 0 ? novos : [...(atual ?? []), ...novos]));
        setTemMais(novos.length === POR_PAGINA);
      } catch {
        setErro("Não foi possível carregar o histórico. Confira a internet.");
      }
      setCarregando(false);
    },
    [email, area],
  );

  useEffect(() => {
    if (modo === "nuvem") carregar(0);
  }, [modo, carregar]);

  useEffect(() => {
    if (modo !== "nuvem") return;
    listarEquipe()
      .then((m) => setPessoas(m.map((x) => ({ value: x.email, label: x.nome || x.email }))))
      .catch(() => null);
  }, [modo]);

  if (modo === "local")
    return (
      <>
        <PageHeader back title="Histórico" sub="Quem fez o quê no sistema" />
        <Card>
          <p className="text-[15px] text-muted">O histórico funciona quando o sistema está ligado ao banco de dados. No modo de teste não há login.</p>
        </Card>
      </>
    );

  return (
    <>
      <PageHeader
        back
        title="Histórico"
        sub="Quem criou, alterou ou excluiu cada coisa no sistema"
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={() => carregar(0)}>
            Atualizar
          </Button>
        }
      />

      <div className="grid gap-3 md:grid-cols-[240px_260px]">
        <Field label="Pessoa">
          <Select value={email} onChange={(e) => setEmail(e.target.value)} options={[{ value: "", label: "Todas as pessoas" }, ...pessoas]} />
        </Field>
        <Field label="Área">
          <Select value={area} onChange={(e) => setArea(e.target.value)} options={AREAS.map((a) => a.nome)} />
        </Field>
      </div>

      <Card>
        {erro ? (
          <p className="text-[15px] text-red">{erro}</p>
        ) : lista === null ? (
          <p className="py-6 text-center text-sm text-muted">Carregando…</p>
        ) : lista.length === 0 ? (
          <p className="py-6 text-center text-[15px] text-muted">Nenhuma alteração registrada{email || area !== AREAS[0].nome ? " com estes filtros" : " ainda"}.</p>
        ) : (
          <>
            <ListaHistorico registros={lista} />
            {temMais && (
              <div className="flex justify-center pt-4">
                <Button variant="secondary" icon={null} onClick={() => carregar(lista.length)} disabled={carregando}>
                  {carregando ? "Carregando…" : "Carregar mais"}
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
    </>
  );
}
