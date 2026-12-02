import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Upload, FileSpreadsheet, X, ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { fromRows, parseCsv, channelOf, type Employee, type Source } from "@/lib/hierarchy";
import { saveSource } from "@/lib/hierarchy.functions";

export function ImportDialog({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: (source: Source) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [candidate, setCandidate] = useState<{ filename: string; employees: Employee[] } | null>(
    null,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveSource);
  const queryClient = useQueryClient();
  async function read(file: File) {
    setError("");
    setCandidate(null);
    setBusy(true);
    try {
      if (file.size > 15 * 1024 * 1024) throw new Error("O arquivo deve ter no máximo 15 MB.");
      let employees: Employee[];
      if (/\.xlsx$/i.test(file.name)) {
        const { readSheet } = await import("read-excel-file/browser");
        employees = fromRows(await readSheet(file));
      } else if (/\.csv$/i.test(file.name)) {
        const bytes = await file.arrayBuffer();
        let text = new TextDecoder("utf-8").decode(bytes);
        if (text.includes("\uFFFD")) text = new TextDecoder("windows-1252").decode(bytes);
        employees = parseCsv(text);
      } else throw new Error("Selecione uma planilha CSV ou Excel (.xlsx).");
      setCandidate({ filename: file.name, employees });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível ler a planilha.");
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!candidate) return;
    setBusy(true);
    setError("");
    try {
      const source = await save({ data: candidate });
      queryClient.setQueryData(["hierarchy-source", source.id], source);
      onImported(source);
      setCandidate(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao importar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value && !busy) onClose();
      }}
    >
      <DialogContent className="sm:max-w-[520px] p-7">
        <DialogTitle className="font-display text-2xl">
          Atualizar planilha<span className="text-primary">.</span>
        </DialogTitle>
        <DialogDescription>Nova versão dos dados de equipes</DialogDescription>
        <input
          ref={input}
          type="file"
          accept=".csv,.xlsx"
          className="hidden"
          aria-label="Selecionar planilha"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void read(file);
            event.target.value = "";
          }}
        />
        <div
          className="dropzone"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files[0];
            if (file && !busy) void read(file);
          }}
        >
          {busy ? (
            <LoaderCircle className="size-8 animate-spin text-primary" />
          ) : (
            <FileSpreadsheet className="size-8 text-primary" />
          )}
          <span className="text-sm font-medium text-center break-all">
            {candidate?.filename ?? "Planilha de gerenciamento de equipes"}
          </span>
          <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
            <Upload />
            {candidate ? "Trocar arquivo" : "Selecionar arquivo"}
          </Button>
          <span className="text-xs text-muted-foreground">CSV ou Excel · até 15 MB</span>
        </div>
        {candidate && (
          <div className="my-4 flex gap-6 text-sm">
            <span>
              <strong>{candidate.employees.length.toLocaleString("pt-BR")}</strong> colaboradores
            </span>
            <span>
              <strong>
                {
                  new Set(candidate.employees.map((row) => channelOf(row.branch)).filter(Boolean))
                    .size
                }
              </strong>{" "}
              canais
            </span>
          </div>
        )}
        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
          Substituição integral nesta versão. Os links compartilhados anteriormente mantêm os dados
          da versão anterior.
        </p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-primary">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={!candidate || busy} onClick={() => void confirm()}>
            {busy ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}Importar planilha
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
