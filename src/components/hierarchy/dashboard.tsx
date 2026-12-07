import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Building2,
  Factory,
  Truck,
  Warehouse,
  Network,
  Upload,
  UsersRound,
  UserRoundCheck,
  Layers3,
  ArrowUpRight,
  ChevronRight,
  Search,
  Copy,
  Check,
  Share2,
  FileSpreadsheet,
  CircleHelp,
  UserRound,
  ArrowDown,
  MessageSquare,
  Pencil,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  CHANNELS,
  channelOf,
  cleanLabel,
  evaluatorsFor,
  initials,
  normalize,
  type ChannelId,
  type Source,
} from "@/lib/hierarchy";
import { sourceQuery } from "@/lib/hierarchy-query";
import { ImportDialog } from "./import-dialog";
import { EditorMensagem } from "./message-editor";
import {
  carregarModelo,
  copiarRico,
  emailTeams,
  linkTeams,
  montarMensagemEquipe,
  salvarLinkManual,
} from "@/lib/teams-message";

const icons = { sede: Building2, foods: Factory, "cerro-verde": Truck, "cd-melo": Warehouse };
export function Dashboard({ channel, sourceId }: { channel: ChannelId; sourceId: string }) {
  const { data: source } = useSuspenseQuery(sourceQuery(sourceId));
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const [messageModel, setMessageModel] = useState("");
  const [messageEditorOpen, setMessageEditorOpen] = useState(false);
  const [messageCopied, setMessageCopied] = useState(false);
  useEffect(() => setMessageModel(carregarModelo()), []);
  const teamRef = useRef<HTMLElement>(null);
  const local = useMemo(
    () => source.employees.filter((row) => channelOf(row.branch) === channel),
    [source, channel],
  );
  const evaluators = useMemo(() => evaluatorsFor(source.employees, channel), [source, channel]);
  const sectors = [
    ...new Set(evaluators.filter((group) => !group.unassigned).map((group) => group.sector)),
  ];
  const normalizedSearch = normalize(search);
  const filtered = evaluators.filter(
    (group) =>
      (sector === "all" || group.sector === sector) &&
      (!search ||
        normalize(group.name).includes(normalizedSearch) ||
        group.employees.some((row) => normalize(row.name).includes(normalizedSearch))),
  );
  const selected = filtered.find((group) => group.key === selectedKey) ?? filtered[0];
  const grouped = new Map<string, typeof filtered>();
  for (const evaluator of filtered)
    grouped.set(evaluator.sector, [...(grouped.get(evaluator.sector) ?? []), evaluator]);
  const active = CHANNELS.find((item) => item.id === channel) ?? CHANNELS[0];
  const members =
    selected?.employees.filter(
      (row) =>
        !search ||
        normalize(selected.name).includes(normalizedSearch) ||
        normalize(row.name).includes(normalizedSearch),
    ) ?? [];
  const noLeader = local.filter(
    (row) => !row.leader || normalize(row.leader) === "NAO INFORMADO",
  ).length;
  // Clipboard access stays inside browser event handlers, never during SSR rendering.
  async function copyName(name: string) {
    try {
      await navigator.clipboard.writeText(name);
      setCopied(name);
      toast.success("Nome completo copiado");
      setTimeout(() => setCopied(""), 2200);
    } catch {
      toast.error("Não foi possível copiar o nome. Verifique a permissão do navegador.");
    }
  }
  async function copyTeamMessage() {
    if (!selected || selected.unassigned) return;
    const { texto, html } = montarMensagemEquipe(selected.name, selected.employees, messageModel);
    try {
      await copiarRico(texto, html);
      setMessageCopied(true);
      toast.success("Mensagem copiada");
      window.setTimeout(() => setMessageCopied(false), 2200);
    } catch {
      toast.error("Não foi possível copiar a mensagem.");
    }
  }
  async function openTeams() {
    if (!selected || selected.unassigned) return;
    const { texto, html } = montarMensagemEquipe(selected.name, selected.employees, messageModel);
    let url = linkTeams(selected.name, texto);
    if (!url) {
      const entered = window.prompt(`Cole o link do Teams ou o e-mail de ${selected.name}:`);
      if (entered === null) return;
      if (!salvarLinkManual(selected.name, entered)) {
        toast.error("Link inválido. Informe um e-mail ou link do Teams com users=...");
        return;
      }
      url = linkTeams(selected.name, texto);
    }
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
    void copiarRico(texto, html).then(
      () => toast.success("Conversa aberta e mensagem copiada para revisão."),
      () => toast.error("Conversa aberta, mas não foi possível copiar a mensagem."),
    );
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/canal/${channel}?fonte=${source.id}`,
      );
      toast.success(`Link do canal ${active.name} copiado`);
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }
  function imported(next: Source) {
    setSearch("");
    setSector("all");
    setSelectedKey(null);
    void navigate({ to: "/canal/$channel", params: { channel }, search: { fonte: next.id } });
    toast.success("Planilha atualizada integralmente");
  }
  return (
    <>
      {messageEditorOpen && (
        <EditorMensagem
          modelo={messageModel || carregarModelo()}
          onSalvar={setMessageModel}
          onFechar={() => setMessageEditorOpen(false)}
        />
      )}
      <header className="app-header">
        <div className="page-width flex h-20 items-center justify-between gap-4">
          <Link
            to="/"
            search={{ fonte: source.id }}
            className="flex items-center gap-3"
            aria-label="Painel de hierarquias"
          >
            <span className="brand-symbol">
              <Network className="size-5" />
            </span>
            <span className="font-display text-sm font-bold leading-tight">
              GRUPO MUFFATO
              <span className="header-subtitle mt-1 block font-sans text-[10px] font-normal text-muted-foreground">
                GESTÃO DE PESSOAS
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="header-subtitle mr-3 flex items-center gap-2 text-[11px] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" />
              Visão organizacional
            </span>
            <Button
              variant="outline"
              className="h-10 rounded-lg text-xs"
              onClick={() => setImportOpen(true)}
            >
              <Upload />
              Atualizar planilha
            </Button>
          </div>
        </div>
      </header>
      <main className="page-width pb-10 pt-10">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="eyebrow mb-4 flex items-center gap-2">
              <span className="text-primary">PESSOAS</span>
              <ChevronRight className="size-3" />
              ESTRUTURA DE EQUIPES
            </div>
            <h1 className="page-title">
              Painel de hierarquias<span className="text-primary">.</span>
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Organograma de equipes do Grupo Muffato
            </p>
          </div>
          <span className="mb-1 flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-2 text-[10px] text-muted-foreground">
            <FileSpreadsheet className="size-3.5" />
            Base importada
            <span className="h-3 border-l border-border" />
            {source.employees.length.toLocaleString("pt-BR")} registros
          </span>
        </div>
        <div className="stat-grid">
          {[
            { value: local.length, label: "Colaboradores no canal", icon: UsersRound },
            {
              value: evaluators.filter((group) => !group.unassigned).length,
              label: "Avaliadores",
              icon: UserRoundCheck,
            },
            {
              value: new Set(local.map((row) => row.department)).size,
              label: "Setores",
              icon: Layers3,
            },
            { value: noLeader, label: "Sem avaliador informado", icon: UserRound },
          ].map((stat) => (
            <div key={stat.label} className="stat-item">
              <div className="flex items-center gap-3">
                <span className="stat-value">{stat.value.toLocaleString("pt-BR")}</span>
                <stat.icon className="size-4 text-muted-foreground" />
              </div>
              <div className="stat-label">{stat.label}</div>
            </div>
          ))}
        </div>
        <div className="mb-3 flex items-center justify-between">
          <span className="eyebrow">CANAIS</span>
          <span className="text-[10px] text-muted-foreground">04 unidades</span>
        </div>
        <nav className="channel-grid" aria-label="Canais">
          {CHANNELS.map((item) => {
            const Icon = icons[item.id];
            const total = source.employees.filter(
              (row) => channelOf(row.branch) === item.id,
            ).length;
            return (
              <Link
                key={item.id}
                to="/canal/$channel"
                params={{ channel: item.id }}
                search={{ fonte: source.id }}
                className="channel-link"
                data-active={item.id === channel}
                aria-current={item.id === channel ? "page" : undefined}
                onClick={() => {
                  setSearch("");
                  setSector("all");
                  setSelectedKey(null);
                }}
              >
                <span className="channel-icon">
                  <Icon className="size-[18px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-[13px] font-bold">{item.name}</div>
                  <div className="mt-1 text-[10px] opacity-65">
                    {total.toLocaleString("pt-BR")} colaboradores
                  </div>
                </div>
                <ArrowUpRight className="size-3.5 shrink-0 opacity-60" />
              </Link>
            );
          })}
        </nav>
        <section className="mt-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-primary">01 /</span>
              <h2 className="font-display text-2xl font-bold">{active.label}</h2>
            </div>
            <Button
              variant="ghost"
              className="h-9 text-xs text-muted-foreground"
              onClick={() => void share()}
            >
              <Share2 />
              Compartilhar canal
            </Button>
          </div>
          <div className="workspace">
            <aside className="evaluator-panel">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">Avaliadores</h3>
                <span className="rounded-full bg-secondary px-2 py-1 text-[10px] text-muted-foreground">
                  {filtered.filter((group) => !group.unassigned).length}
                </span>
              </div>
              <div className="search-wrap">
                <Search />
                <input
                  className="field"
                  placeholder="Buscar avaliador ou colaborador"
                  aria-label="Buscar avaliador ou colaborador"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <select
                aria-label="Filtrar por setor"
                className="field mt-2 text-muted-foreground"
                value={sector}
                onChange={(event) => setSector(event.target.value)}
              >
                <option value="all">Todos os setores</option>
                {sectors.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
              <div className="evaluator-scroll">
                {[...grouped.entries()].map(([name, groups]) => (
                  <div key={name}>
                    <div className="sector-title">
                      <span className="min-w-0 break-words">{name.toUpperCase()}</span>
                      <span className="shrink-0">{groups.length.toString().padStart(2, "0")}</span>
                    </div>
                    {groups.map((group) => (
                      <Button
                        key={group.key}
                        variant="ghost"
                        className="evaluator-button"
                        data-selected={group.key === selected?.key}
                        aria-pressed={group.key === selected?.key}
                        onClick={() => {
                          setSelectedKey(group.key);
                          if (window.matchMedia("(max-width: 760px)").matches)
                            teamRef.current?.scrollIntoView({
                              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                                .matches
                                ? "instant"
                                : "smooth",
                              block: "start",
                            });
                        }}
                      >
                        <span className="avatar">
                          {group.unassigned ? (
                            <CircleHelp className="size-4" />
                          ) : (
                            initials(group.name)
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[10px] font-semibold leading-relaxed">
                            {group.name}
                          </span>
                          <span className="tag mt-1.5">{group.sector}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground">
                          {group.employees.length}
                          <ChevronRight className="size-3" />
                        </span>
                      </Button>
                    ))}
                  </div>
                ))}
                {!filtered.length && (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    {local.length
                      ? "Nenhum resultado encontrado."
                      : "Nenhum avaliador nesta planilha."}
                  </p>
                )}
              </div>
            </aside>
            <section
              ref={teamRef}
              className="team-panel scroll-mt-6"
              aria-label="Equipe do avaliador"
            >
              {selected ? (
                <>
                  <div className="team-heading">
                    <div className="eyebrow mb-4 flex items-center gap-2">
                      <Network className="size-3.5 text-primary" />
                      {selected.unassigned ? "SEM VÍNCULO" : "AVALIADOR SELECIONADO"}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="avatar team-avatar">
                        {selected.unassigned ? (
                          <CircleHelp className="size-6" />
                        ) : (
                          initials(selected.name)
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-semibold leading-snug break-words">
                          {selected.name}
                        </h3>
                        <span className="mt-2 block text-[10px] text-muted-foreground">
                          {selected.sector}
                        </span>
                      </div>
                      {!selected.unassigned && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Copiar nome completo do avaliador"
                          aria-label="Copiar nome completo do avaliador"
                          onClick={() => void copyName(selected.name)}
                        >
                          <Copy className="text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                  </div>
                  {!selected.unassigned && (
                    <div className="border-b border-border px-6 py-4">
                      <div className="mb-3 flex flex-wrap items-center gap-2 text-[10px]">
                        {emailTeams(selected.name) ? (
                          <span className="rounded-full bg-primary/10 px-2.5 py-1 font-medium text-primary">
                            Contato Teams cadastrado
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-300">
                            1 contato pendente — será solicitado ao abrir a conversa
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          className="h-9 text-xs"
                          onClick={() => void copyTeamMessage()}
                        >
                          <MessageSquare /> {messageCopied ? "Mensagem copiada" : "Copiar mensagem"}
                        </Button>
                        <Button className="h-9 text-xs" onClick={() => void openTeams()}>
                          <Send /> Abrir conversa no Teams
                        </Button>
                        <Button
                          variant="ghost"
                          className="h-9 text-xs"
                          onClick={() => setMessageEditorOpen(true)}
                        >
                          <Pencil /> Editar mensagem
                        </Button>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      <UsersRound className="size-4 text-primary" />
                      {selected.unassigned ? "Colaboradores sem avaliador" : "Liderados"}
                      <span className="ml-1 rounded-full bg-secondary px-2 py-1 text-[10px] text-muted-foreground">
                        {members.length}
                      </span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      A — Z<ArrowDown className="size-3" />
                    </span>
                  </div>
                  <div className="member-list">
                    {members.map((member, index) => (
                      <div className="member-row" key={member.id}>
                        <span className="w-5 shrink-0 font-display text-[10px] text-muted-foreground">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="avatar !size-8 !text-[10px]">{initials(member.name)}</span>
                        <div className="min-w-0 flex-1">
                          <Button
                            variant="ghost"
                            className="name-button"
                            title="Copiar nome completo"
                            onClick={() => void copyName(member.name)}
                          >
                            {member.name}
                          </Button>
                          <div className="mt-1.5">
                            <span className="tag">{cleanLabel(member.role)}</span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0 text-muted-foreground"
                          title={copied === member.name ? "Nome copiado" : "Copiar nome completo"}
                          aria-label={`Copiar nome completo de ${member.name}`}
                          onClick={() => void copyName(member.name)}
                        >
                          {copied === member.name ? (
                            <Check className="text-primary" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between gap-3 border-t border-border bg-secondary px-6 py-3 text-[9px] text-muted-foreground">
                    <span>
                      {active.name} / {selected.sector}
                    </span>
                    <span className="shrink-0">{members.length} registros</span>
                  </div>
                </>
              ) : (
                <div className="empty-state">
                  <span className="avatar team-avatar mb-5">
                    <UsersRound className="size-6" />
                  </span>
                  <h3 className="text-xl font-semibold">
                    {local.length ? "Nenhum resultado" : "Canal sem colaboradores"}
                  </h3>
                  <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted-foreground">
                    {local.length
                      ? "Nenhum avaliador ou colaborador corresponde à busca."
                      : `A planilha atual não contém registros de ${active.name}.`}
                  </p>
                  {local.length > 0 && (
                    <Button
                      variant="outline"
                      className="mt-5"
                      onClick={() => {
                        setSearch("");
                        setSector("all");
                      }}
                    >
                      Limpar filtros
                    </Button>
                  )}
                </div>
              )}
            </section>
          </div>
        </section>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-[10px] text-muted-foreground">
          <span className="flex min-w-0 items-center gap-2">
            <FileSpreadsheet className="size-3.5 shrink-0" />
            <span className="break-all">{source.filename}</span>
          </span>
          <span>
            {source.createdAt
              ? `Importada em ${new Date(source.createdAt).toLocaleDateString("pt-BR")}`
              : "Planilha inicial"}
            <span className="mx-2">·</span>Grupo Muffato
          </span>
        </footer>
      </main>
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onImported={imported} />
    </>
  );
}
