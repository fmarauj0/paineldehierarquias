import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MODELO_KEY, MODELO_PADRAO, montarMensagem } from "@/lib/teams-message";

export function TeamsMessageEditor({ open, modelo, onClose, onSave }: {
  open: boolean; modelo: string; onClose: () => void; onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(modelo);
  useEffect(() => setValue(modelo), [modelo]);
  const preview = montarMensagem("Maria Silva", ["ANA BEATRIZ SOUZA", "CARLOS EDUARDO LIMA"], value);
  function save() {
    try { localStorage.setItem(MODELO_KEY, value); } catch { /* sessão sem armazenamento */ }
    onSave(value);
    onClose();
  }
  return <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Modelo de mensagem do Teams</DialogTitle>
        <DialogDescription>Use {"{nome}"} para o primeiro nome, {"{lista}"} para os liderados e {"{total}"} para a quantidade. Texto entre *asteriscos* fica em negrito.</DialogDescription>
      </DialogHeader>
      <textarea aria-label="Modelo da mensagem" value={value} onChange={(event) => setValue(event.target.value)} rows={7} className="w-full rounded-md border border-input bg-background p-3 text-sm" />
      <div className="text-xs font-semibold text-muted-foreground">PRÉVIA</div>
      <div className="max-h-52 overflow-auto rounded-md border bg-muted/30 p-3 text-sm" dangerouslySetInnerHTML={{ __html: preview.html }} />
      <DialogFooter>
        <Button variant="outline" onClick={() => setValue(MODELO_PADRAO)}>Restaurar padrão</Button>
        <Button onClick={save}>Salvar modelo</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
