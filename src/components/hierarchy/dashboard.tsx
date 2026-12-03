import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Building2,
  Factory,
  Mountain,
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

const icons = { sede: Building2, foods: Factory, "cerro-verde": Mountain, "cd-melo": Warehouse };
export function Dashboard({ channel, sourceId }: { channel: ChannelId; sourceId: string }) {
  const { data: source } = useSuspenseQuery(sourceQuery(sourceId));
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const [messageModel, setMessageModel] = useState(() => carregarModelo());
  const [messageEditorOpen, setMessageEditorOpen] = useState(false);
  const [messageCopied, setMessageCopied] = useState(false);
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
  async function copyName(name: string) {