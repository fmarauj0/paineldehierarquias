import { useState } from "react";
import { X } from "lucide-react";
import { MODELO_PADRAO, MODELO_KEY, montarMensagemEquipe } from "@/lib/teams-message";

const EXEMPLO = [{ name: "ANA BEATRIZ SOUZA" }, { name: "CARLOS EDUARDO LIMA" }];

export function EditorMensagem({
  modelo,
  onSalvar,
  onFechar,
}: {
  modelo: string;
  onSalvar: (value: string) => void;
  onFechar: () => void;
}) {
  const [texto, setTexto] = useState(modelo);
  const { html } = montarMensagemEquipe("SARA RODOLFO DA SILVA", EXEMPLO, texto);
  function salvar() {
    try {
      localStorage.setItem(MODELO_KEY, texto);
      onSalvar(texto);
      onFechar();
    } catch {
      window.alert("Não foi possível salvar a mensagem neste navegador.");
    }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={onFechar}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="message-editor-title"
        className="w-full max-w-2xl rounded-2xl border border-border bg-background p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="message-editor-title" className="text-xl font-bold">Editar mensagem do Teams</h2>
          <button aria-label="Fechar editor" onClick={onFechar}><X className="size-5" /></button>
        </div>
        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
          Use <b>{"{nome}"}</b> para o primeiro nome do gestor, <b>{"{lista}"}</b> para os liderados e <b>{"{total}"}</b> para a quantidade. Texto entre *asteriscos* aparece em negrito.
        </p>
        <textarea
          aria-label="Modelo da mensagem"
          value={texto}
          onChange={(event) => setTexto(event.target.value)}
          rows={7}
          className="w-full rounded-xl border border-border bg-card p-3 text-sm"
        />
        <div className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Prévia</div>
        <div className="mt-2 max-h-48 overflow-auto rounded-xl border border-border bg-card p-3 text-sm" dangerouslySetInnerHTML={{ __html: html }} />
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button onClick={() => setTexto(MODELO_PADRAO)} className="h-10 rounded-lg border border-border px-4 text-xs font-semibold">Restaurar padrão</button>
          <button onClick={salvar} className="h-10 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground">Salvar mensagem</button>
        </div>
      </section>
    </div>
  );
}
