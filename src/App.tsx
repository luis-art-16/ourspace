import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { hasSupabaseConfig, supabase } from "./lib/supabase";
import {
  ArrowDownRight, ArrowRight, Bell, CalendarDays, Check, CheckCheck,
  ChevronDown, CircleHelp, Clock3, FileText,
  FolderHeart, Goal, Heart, Image, LayoutDashboard,
  ListTodo, MoreHorizontal, Palette, Plus, Search, Settings2, Sparkles,
  StickyNote, Sun, Plane, Wallet, X, Menu, 
  CheckCircle2, SlidersHorizontal, MoveUpRight, BookOpen, Trash2, Paintbrush
} from "lucide-react";
import "./App.css";

type Task = {
  id: string;
  title: string;
  time?: string;
  done: boolean;
  tag?: string;
};

type NavItem = { label: string; icon: typeof LayoutDashboard; group?: string };
type CustomPage = { id: string; title: string; icon: string; color: string; quote: string; content: string; parent_id?: string | null; cover_image_path?: string | null; cover_position_x?: number; cover_position_y?: number; coverImageUrl?: string | null }; 
const pageColors = [
  { name: "Cream", value: "#FAF7F0" }, { name: "Blush", value: "#F3DDE1" },
  { name: "Sage", value: "#DDE8D9" }, { name: "Lavender", value: "#E8E1F3" },
  { name: "Butter", value: "#F6EBCB" }, { name: "Powder blue", value: "#DCE8F0" },
];
const starterPages: CustomPage[] = [
  { id: "life", title: "Life", icon: "♡", color: "#F3DDE1", quote: "Make room for the life you want.", content: "Quick links\n\nPlans\n\nTo plan · To track · To remember" },
  { id: "our-home", title: "Our Future Home", icon: "⌂", color: "#DDE8D9", quote: "A little place of our own.", content: "Moving checklist\n\nThings to buy\n\nIdeas for our home" },
  { id: "recipe-box", title: "Recipe Box", icon: "♡", color: "#F6EBCB", quote: "Good food, good mood.", content: "Meals\n\nTo try\n\nSnacks\n\nFavourite recipes" },
];

const navItems: NavItem[] = [
  { label: "Home", icon: LayoutDashboard },
  { label: "Tasks & Agenda", icon: ListTodo },
  { label: "Notes", icon: StickyNote },
  { label: "Creative Studio", icon: Palette },
  { label: "Inspiration", icon: Image },
  { label: "Trips", icon: Plane },
  { label: "Goals", icon: Goal },
  { label: "Finances", icon: Wallet },
];

const initialTasks = [
  {
    title: "Rever ideias para o fim de semana",
    time_label: "Hoje · 11:30",
    done: false,
    tag: "Pessoal",
    seed_key: "initial-1",
  },
  {
    title: "Organizar referências do moodboard",
    time_label: "Hoje · 15:00",
    done: false,
    tag: "Studio",
    seed_key: "initial-2",
  },
  {
    title: "Confirmar alojamento da próxima viagem",
    time_label: "Hoje · 18:00",
    done: true,
    tag: "Viagens",
    seed_key: "initial-3",
  },
  {
    title: "Rever orçamento mensal",
    time_label: "Amanhã",
    done: false,
    tag: "Finanças",
    seed_key: "initial-4",
  },
];

const initialProjects = [
  { title: "Brand identity", subtitle: "Projeto de design · Atualizado hoje", color: "peach", initials: "BI", progress: 72 },
  { title: "Summer in Italy", subtitle: "Viagem · 8 notas", color: "sage", initials: "IT", progress: 38 },
  { title: "Portfolio refresh", subtitle: "Projeto criativo · 4 referências", color: "lilac", initials: "PR", progress: 54 },
];

const inspirationItems = [
  { title: "Soft shapes & earthy tones", source: "Pinterest · Identidade visual", color: "inspire-one", label: "COLOUR & FORM" },
  { title: "Editorial layout study", source: "Behance · Layout", color: "inspire-two", label: "EDITORIAL" },
  { title: "Quiet moments", source: "Coleção guardada", color: "inspire-three", label: "MOODBOARD" },
];

type DbPage = { id: string; workspace_id: string; parent_id: string | null; title: string; icon: string; color: string; quote: string; content: string; cover_image_path?: string | null; cover_position_x?: number | null; cover_position_y?: number | null };

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("Our little world");
  const [inviteCode, setInviteCode] = useState("");
  const [workspaceMessage, setWorkspaceMessage] = useState("");

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let alive = true;
    async function loadWorkspace() {
      if (!supabase || !session?.user) { setWorkspaceId(null); return; }
      setWorkspaceLoading(true);
      const { data, error } = await supabase.from("workspace_members").select("workspace_id, workspaces(name)").eq("user_id", session.user.id).limit(1).maybeSingle();
      if (!alive) return;
      if (error) setWorkspaceMessage(error.message);
      if (data) {
        setWorkspaceId(data.workspace_id);
        const related = data.workspaces as unknown as { name?: string } | null;
        if (related?.name) setWorkspaceName(related.name);
        setWorkspaceMessage("");
      } else setWorkspaceId(null);
      setWorkspaceLoading(false);
    }
    void loadWorkspace();
    return () => { alive = false; };
  }, [session?.user?.id]);

  const submitAuth = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setAuthMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword })
      : await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
    setAuthBusy(false);
    if (result.error) setAuthMessage(result.error.message);
    else if (authMode === "signup" && !result.data.session) setAuthMessage("Conta criada. Confirma o email e depois inicia sessão.");
    else setAuthMessage(authMode === "signup" ? "Conta criada com sucesso." : "Sessão iniciada.");
  };


  const [workspaceBusy, setWorkspaceBusy] = useState(false);
  const setupWorkspace = async (mode: "create" | "join") => {
    if (!supabase) return;
    setWorkspaceBusy(true); setWorkspaceMessage("");
    const code = inviteCode.trim();
    if (mode === "join" && !code) { setWorkspaceMessage("Introduz o código de convite que te foi enviado."); setWorkspaceBusy(false); return; }
    const finalCode = mode === "create" ? (code || `OUR-${crypto.randomUUID().slice(0, 8)}`) : code;
    const result = mode === "create"
      ? await supabase.rpc("create_workspace", { p_name: workspaceName.trim() || "Our little world", p_invite_code: finalCode })
      : await supabase.rpc("join_workspace", { p_invite_code: finalCode });
    setWorkspaceBusy(false);
    if (result.error) { setWorkspaceMessage(result.error.message); return; }
    setWorkspaceId(result.data as string);
    if (mode === "create") setInviteCode(finalCode);
    setWorkspaceMessage(mode === "create" ? `Espaço criado. Código de convite: ${finalCode}. Guarda-o e partilha-o com a outra pessoa.` : "Entraste no espaço partilhado.");
  };

  if (!hasSupabaseConfig || !supabase) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark auth-mark">♡</div><p className="eyebrow">OURSPACE · CONFIGURAÇÃO</p><h1>Vamos ligar o vosso espaço.</h1><p>Adiciona o URL e a chave pública do Supabase ao ficheiro <code>.env</code> na raiz do projeto e reinicia o Vite.</p><p className="auth-hint">Usa apenas a chave publishable/anon. Nunca coloques a service_role key no frontend.</p></div></div>;
  if (authLoading) return <div className="auth-screen"><div className="auth-card">A carregar OURSPACE…</div></div>;
  if (!session) return <div className="auth-screen"><form className="auth-card" onSubmit={submitAuth}><div className="brand-mark auth-mark">♡</div><p className="eyebrow">YOUR SHARED SPACE</p><h1>{authMode === "signin" ? "Bem-vindos de volta." : "Criem a vossa conta."}</h1><p>Um espaço partilhado para tudo o que importa.</p><label>Email<input type="email" required autoComplete="email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="you@example.com" /></label><label>Palavra-passe<input type="password" required minLength={6} autoComplete={authMode === "signin" ? "current-password" : "new-password"} value={authPassword} onChange={e => setAuthPassword(e.target.value)} placeholder="Pelo menos 6 caracteres" /></label>{authMessage && <p className="auth-message">{authMessage}</p>}<button className="button-primary auth-submit" disabled={authBusy}>{authBusy ? "A processar…" : authMode === "signin" ? "Iniciar sessão" : "Criar conta"}</button><button type="button" className="auth-switch" onClick={() => { setAuthMode(authMode === "signin" ? "signup" : "signin"); setAuthMessage(""); }}>{authMode === "signin" ? "Ainda não tens conta? Criar conta" : "Já tens conta? Iniciar sessão"}</button></form></div>;
  if (workspaceLoading) return <div className="auth-screen"><div className="auth-card">A procurar o vosso espaço…</div></div>;
  if (!workspaceId) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark auth-mark">♡</div><p className="eyebrow">OURSPACE · ESPAÇO PARTILHADO</p><h1>Vamos juntar-vos.</h1><p>Uma pessoa cria o espaço e partilha o código com a outra. Ambos precisam de ter uma conta.</p><label>Nome do espaço<input value={workspaceName} onChange={e => setWorkspaceName(e.target.value)} placeholder="Our little world" /></label><label>Código de convite<input value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="Para criar: deixa vazio ou define um código" /></label>{workspaceMessage && <p className="auth-message">{workspaceMessage}</p>}<button className="button-primary auth-submit" disabled={workspaceBusy} onClick={() => void setupWorkspace("create")}>Criar espaço</button><button className="button-secondary auth-submit" disabled={workspaceBusy} onClick={() => void setupWorkspace("join")}>Entrar com código</button><button className="auth-switch" onClick={() => void supabase?.auth.signOut()}>Terminar sessão</button><p className="auth-hint">Ao criares o espaço, guarda o código para convidar a outra pessoa. Se definires um código manual, usa o mesmo para ela entrar.</p></div></div>;
  return <WorkspaceApp workspaceId={workspaceId} userEmail={session.user.email ?? ""} onSignOut={() => void supabase?.auth.signOut()} />;
}

function WorkspaceApp({ workspaceId, userEmail, onSignOut }: { workspaceId: string; userEmail: string; onSignOut: () => void }) {
  const [activeNav, setActiveNav] = useState("Home");
  const [pages, setPages] = useState<CustomPage[]>([]);
  const [pagesLoading, setPagesLoading] = useState(true);
  const [pageSyncMessage, setPageSyncMessage] = useState("");
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [pageModalOpen, setPageModalOpen] = useState(false);
  const [pageName, setPageName] = useState("");
  const [pageIcon, setPageIcon] = useState("✳");
  const [pageColor, setPageColor] = useState("#E8E1F3");
  const [pageCoverFile, setPageCoverFile] = useState<File | null>(null);
  const [pageCoverPreview, setPageCoverPreview] = useState<string | null>(null);
  const [coverBusy, setCoverBusy] = useState(false);
  const activePage = pages.find((page) => page.id === activePageId) ?? null;
  useEffect(() => { if (!pageCoverFile) { setPageCoverPreview(null); return; } const url = URL.createObjectURL(pageCoverFile); setPageCoverPreview(url); return () => URL.revokeObjectURL(url); }, [pageCoverFile]);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const loadPages = async () => {
      const { data, error } = await supabase!.from("pages").select("id, workspace_id, parent_id, title, icon, color, quote, content, cover_image_path, cover_position_x, cover_position_y").eq("workspace_id", workspaceId).order("created_at", { ascending: true });
      if (!alive) return;
      if (error) { setPageSyncMessage(`Erro a carregar páginas: ${error.message}`); setPagesLoading(false); return; }
      if (data && data.length === 0) {
        const defaults = starterPages.map(({ id: _id, ...page }) => ({ ...page, workspace_id: workspaceId, parent_id: null }));
        const inserted = await supabase!.from("pages").insert(defaults).select("id, workspace_id, parent_id, title, icon, color, quote, content, cover_image_path, cover_position_x, cover_position_y");
        if (inserted.error) setPageSyncMessage(`Não foi possível criar as páginas iniciais: ${inserted.error.message}`);
        else if (alive) setPages(await Promise.all((inserted.data ?? []).map(async (p: DbPage) => ({ id: p.id, parent_id: p.parent_id, title: p.title, icon: p.icon, color: p.color, quote: p.quote, content: p.content, cover_image_path: p.cover_image_path ?? null, cover_position_x: p.cover_position_x ?? 50, cover_position_y: p.cover_position_y ?? 50, coverImageUrl: await getPageCoverUrl(p.cover_image_path) }))));
      } else setPages(await Promise.all((data ?? []).map(async (p: DbPage) => ({ id: p.id, parent_id: p.parent_id, title: p.title, icon: p.icon, color: p.color, quote: p.quote, content: p.content, cover_image_path: p.cover_image_path ?? null, cover_position_x: p.cover_position_x ?? 50, cover_position_y: p.cover_position_y ?? 50, coverImageUrl: await getPageCoverUrl(p.cover_image_path) }))));
      setPagesLoading(false);
    };
    void loadPages();
    const channel = supabase.channel(`pages-${workspaceId}`).on("postgres_changes", { event: "*", schema: "public", table: "pages", filter: `workspace_id=eq.${workspaceId}` }, () => { void loadPages(); }).subscribe();
    return () => { alive = false; void supabase!.removeChannel(channel); };
  }, [workspaceId]);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const loadNote = async () => {
      const { data } = await supabase!.from("shared_notes").select("content").eq("workspace_id", workspaceId).maybeSingle();
      if (alive && data) setQuickNote(data.content);
    };
    void loadNote();
    const channel = supabase.channel(`notes-${workspaceId}`).on("postgres_changes", { event: "*", schema: "public", table: "shared_notes", filter: `workspace_id=eq.${workspaceId}` }, payload => {
      const row = payload.new as { content?: string };
      if (row.content !== undefined) setQuickNote(row.content);
    }).subscribe();
    return () => { alive = false; void supabase!.removeChannel(channel); };
  }, [workspaceId]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [newTask, setNewTask] = useState("");
  const [showAddTask, setShowAddTask] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [widgetsOpen, setWidgetsOpen] = useState(false);
  const [hiddenWidgets, setHiddenWidgets] = useState<string[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [quickNote, setQuickNote] = useState("Ideias para tornar o próximo fim de semana especial…");
  const [noteSaved, setNoteSaved] = useState(false);

  const completedTasks = tasks.filter((task) => task.done).length;
  const visibleTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter((task) => `${task.title} ${task.tag ?? ""}`.toLowerCase().includes(q));
  }, [tasks, search]);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  };

  useEffect(() => {
  if (!supabase) {
    setTasksLoading(false);
    return;
  }

  let alive = true;

  const loadTasks = async () => {
    const { data, error } = await supabase!
      .from("tasks")
      .select("id, title, time_label, done, tag, seed_key")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false });

    if (!alive) return;

    if (error) {
      console.error("Erro ao carregar tarefas:", error.message);
      setTasksLoading(false);
      return;
    }

    // Criar tarefas iniciais apenas se o espaço estiver vazio.
    if (data && data.length === 0) {
      const { error: seedError } = await supabase!
        .from("tasks")
        .upsert(
          initialTasks.map((task) => ({
            ...task,
            workspace_id: workspaceId,
          })),
          {
            onConflict: "workspace_id,seed_key",
            ignoreDuplicates: true,
          }
        );

      if (seedError) {
        console.error(
          "Erro ao criar tarefas iniciais:",
          seedError.message
        );
      }

      if (!alive) return;

      // Voltar a consultar para obter os IDs gerados pela base de dados.
      const { data: refreshed, error: refreshError } = await supabase!
        .from("tasks")
        .select("id, title, time_label, done, tag, seed_key")
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false });

      if (refreshError) {
        console.error(
          "Erro ao atualizar tarefas:",
          refreshError.message
        );
        setTasksLoading(false);
        return;
      }
      
      {tasksLoading ? (
        <p className="task-loading">A carregar tarefas...</p>
      ) : null}
      
      if (alive) {
        setTasks(
          (refreshed ?? []).map((task) => ({
            id: task.id,
            title: task.title,
            time: task.time_label,
            done: task.done,
            tag: task.tag ?? undefined,
          }))
        );
      }
    } else {
      setTasks(
        (data ?? []).map((task) => ({
          id: task.id,
          title: task.title,
          time: task.time_label,
          done: task.done,
          tag: task.tag ?? undefined,
        }))
      );
    }

    if (alive) setTasksLoading(false);
  };

  void loadTasks();

  const channel = supabase
    .channel(`tasks-${workspaceId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "tasks",
        filter: `workspace_id=eq.${workspaceId}`,
      },
      () => {
        void loadTasks();
      }
    )
    .subscribe();

  return () => {
    alive = false;
    void supabase!.removeChannel(channel);
  };
}, [workspaceId]);

  const toggleTask = async (id: string) => {
  if (!supabase) return;

  const task = tasks.find((item) => item.id === id);
  if (!task) return;

  const nextDone = !task.done;

  const { data, error } = await supabase
    .from("tasks")
    .update({
      done: nextDone,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Erro ao atualizar tarefa:", error.message);
    notify(`Erro ao guardar tarefa: ${error.message}`);
    return;
  }

  if (!data) {
    notify("A tarefa não foi atualizada. Verifica as permissões.");
    return;
  }

  setTasks((current) =>
    current.map((item) =>
      item.id === id ? { ...item, done: nextDone } : item
    )
  );
};

  const addTask = async () => {
    const title = newTask.trim();

    if (!title || !supabase) return;

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      notify("Não foi possível identificar a tua conta.");
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        workspace_id: workspaceId,
        title,
        time_label: "Sem data",
        done: false,
        tag: "Nova tarefa",
        created_by: userData.user.id,
      })
      .select("id, title, time_label, done, tag")
      .single();

    if (error) {
      console.error("Erro ao criar tarefa:", error.message);
      notify(`Erro ao guardar tarefa: ${error.message}`);
      return;
    }

    setTasks((current) => [
      {
        id: data.id,
        title: data.title,
        time: data.time_label,
        done: data.done,
        tag: data.tag ?? undefined,
      },
      ...current,
    ]);

    setNewTask("");
    setShowAddTask(false);
    notify("Tarefa guardada");
  };


  const getPageCoverUrl = async (path?: string | null): Promise<string | null> => { if (!supabase || !path) return null; const { data, error } = await supabase.storage.from("page-covers").createSignedUrl(path, 604800); if (error) { console.error("Erro ao obter capa:", error.message); return null; } return data.signedUrl; };

  const createPage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = pageName.trim();
    if (!title) return;
    if (!supabase) return;
    if (pageCoverFile && !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(pageCoverFile.type)) { notify("Escolhe uma imagem JPG, PNG, WebP ou GIF."); return; }
    if (pageCoverFile && pageCoverFile.size > 8 * 1024 * 1024) { notify("A imagem deve ter no máximo 8 MB."); return; }
    const { data, error } = await supabase.from("pages").insert({ workspace_id: workspaceId, parent_id: null, title, icon: pageIcon, color: pageColor, quote: "A little space for what matters.", content: "Start writing your ideas here…", cover_image_path: null, cover_position_x: 50, cover_position_y: 50 }).select("id, title, icon, color, quote, content, parent_id, cover_image_path, cover_position_x, cover_position_y").single();
    if (error || !data) { notify(`Não foi possível criar a página: ${error?.message ?? "erro desconhecido"}`); return; }
    const page: CustomPage = { ...data, cover_image_path: data.cover_image_path ?? null, cover_position_x: data.cover_position_x ?? 50, cover_position_y: data.cover_position_y ?? 50, coverImageUrl: null };
    setPages((current) => [...current, page]);
    setActivePageId(page.id);
    setActiveNav(page.title);
    setPageName(""); setPageIcon("✳"); setPageColor("#E8E1F3"); setPageCoverFile(null); setPageModalOpen(false); setMobileMenuOpen(false);
    notify("Página partilhada criada");
    if (pageCoverFile) void uploadPageCover(page.id, pageCoverFile);
  };
  const updateActivePage = (changes: Partial<CustomPage>) => {
    if (!activePageId) return;
    const dbChanges = { ...changes } as Partial<CustomPage>;
    delete dbChanges.coverImageUrl;
    setPages((current) => current.map((page) => page.id === activePageId ? { ...page, ...changes } : page));
    if (changes.title !== undefined) setActiveNav(changes.title);
    if (supabase && Object.keys(dbChanges).length) void supabase.from("pages").update(dbChanges).eq("id", activePageId).eq("workspace_id", workspaceId).then(({ error }) => { if (error) setPageSyncMessage(`Erro a guardar: ${error.message}`); });
  };
  const uploadPageCover = async (pageId: string, file: File) => {
    if (!supabase) return;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) { notify("Escolhe uma imagem JPG, PNG, WebP ou GIF."); return; }
    if (file.size > 8 * 1024 * 1024) { notify("A imagem deve ter no máximo 8 MB."); return; }
    setCoverBusy(true);
    const previousPath = pages.find(page => page.id === pageId)?.cover_image_path ?? null;
    const path = `${workspaceId}/${pageId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error: uploadError } = await supabase.storage.from("page-covers").upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) { setCoverBusy(false); notify(`Erro ao carregar imagem: ${uploadError.message}`); return; }
    const { error: saveError } = await supabase.from("pages").update({ cover_image_path: path }).eq("id", pageId).eq("workspace_id", workspaceId);
    if (saveError) { await supabase.storage.from("page-covers").remove([path]); setCoverBusy(false); notify(`Imagem carregada, mas não foi possível guardar a capa: ${saveError.message}`); return; }
    const coverImageUrl = await getPageCoverUrl(path);
    setPages(current => current.map(page => page.id === pageId ? { ...page, cover_image_path: path, coverImageUrl } : page));
    if (previousPath) { const { error: cleanupError } = await supabase.storage.from("page-covers").remove([previousPath]); if (cleanupError) console.warn("Capa anterior não removida do Storage:", cleanupError.message); }
    setCoverBusy(false); notify("Capa guardada e partilhada!");
  };
  const removePageCover = async () => {
    if (!activePage || !supabase) return;
    const oldPath = activePage.cover_image_path;
    const { error } = await supabase.from("pages").update({ cover_image_path: null }).eq("id", activePage.id).eq("workspace_id", workspaceId);
    if (error) { notify(`Não foi possível remover a capa: ${error.message}`); return; }
    setPages(current => current.map(page => page.id === activePage.id ? { ...page, cover_image_path: null, coverImageUrl: null } : page));
    if (oldPath) { const { error: removeError } = await supabase.storage.from("page-covers").remove([oldPath]); if (removeError) console.warn("Capa antiga não removida do Storage:", removeError.message); }
    notify("Capa removida.");
  };
  const deleteActivePage = async () => {
    if (!activePage || !supabase) return;
    const { error } = await supabase.from("pages").delete().eq("id", activePage.id).eq("workspace_id", workspaceId);
    if (error) { notify(`Não foi possível eliminar a página: ${error.message}`); return; }
    if (activePage.cover_image_path) await supabase.storage.from("page-covers").remove([activePage.cover_image_path]);
    setPages((current) => current.filter((page) => page.id !== activePage.id));
    setActivePageId(null); setActiveNav("Home"); notify("Página eliminada");
  };

  const toggleWidget = (name: string) => {
    setHiddenWidgets((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  };

  const widgetVisible = (name: string) => !hiddenWidgets.includes(name);

  const selectNav = (label: string) => {
    setActivePageId(null);
    setActiveNav(label);
    setMobileMenuOpen(false);
    if (label !== "Home") notify(`${label} — pré-visualização`);
  };

  return (
    <div className="app-shell">
      {mobileMenuOpen && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMobileMenuOpen(false)} />}
      <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Heart size={17} strokeWidth={2.3} /></div>
          <div className="brand-name">ourspace<span>.</span><small>YOUR SHARED SPACE</small></div>
          <button className="icon-button sidebar-close" aria-label="Fechar menu" onClick={() => setMobileMenuOpen(false)}><X size={18}/></button>
        </div>

        <button className="workspace-switch" onClick={() => notify("Espaço partilhado por sticho_vuitton e sticha_gucci")}>
          <div className="workspace-avatar"><Heart size={16}/></div>
          <div className="workspace-copy"><strong>Our little world</strong><span>Espaço partilhado</span></div>
          <ChevronDown size={15} className="muted-icon"/>
        </button>

        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Navegação principal">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${activeNav === label ? "active" : ""}`} onClick={() => selectNav(label)}>
              <Icon size={18} strokeWidth={1.8}/><span>{label}</span>
              {label === "Tasks & Agenda" && <span className="nav-count">{tasks.filter(t => !t.done).length}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-section-heading"><span>YOUR PAGES</span><button className="tiny-icon" aria-label="Criar página" title="Criar página" onClick={() => setPageModalOpen(true)}><Plus size={15}/></button></div>
        <div className="custom-pages-nav">
          {pages.map((page) => <button key={page.id} className={`collection-item ${activePageId === page.id ? "page-nav-active" : ""}`} onClick={() => { setActivePageId(page.id); setActiveNav(page.title); setMobileMenuOpen(false); }}><span className="page-nav-icon" style={{ background: page.color }}>{page.icon}</span><span>{page.title}</span></button>)}
          <button className="collection-item create-page-link" onClick={() => setPageModalOpen(true)}><span className="create-page-plus"><Plus size={13}/></span><span>Create a page</span></button>
        </div>

        <div className="sidebar-bottom">
          <div className="invite-card">
            <div className="invite-icon"><Sparkles size={17}/></div>
            <strong>Make it yours</strong>
            <p>Um espaço para todas as ideias, grandes ou pequenas.</p>
            <button onClick={() => setWidgetsOpen(true)}>Personalizar <ArrowRight size={14}/></button>
          </div>
          <button className="nav-item settings-link" onClick={() => notify(`Sessão: ${userEmail}`)}><Settings2 size={18}/><span>{userEmail}</span></button><button className="nav-item settings-link" onClick={onSignOut}><X size={18}/><span>Terminar sessão</span></button>
          <div className="profile-row">
            <div className="avatar avatar-luis">S</div><div className="avatar avatar-sticha">G</div>
            <div className="profile-copy"><strong>Sticho & Sticha</strong><span>2 membros</span></div>
            <button className="tiny-icon" aria-label="Ajuda" onClick={() => notify("OURSPACE está em versão inicial")}><CircleHelp size={17}/></button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu-trigger" aria-label="Abrir menu" onClick={() => setMobileMenuOpen(true)}><Menu size={20}/></button>
          <div className="breadcrumbs"><span>Our little world</span><span className="crumb-slash">/</span><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            {searchOpen && <input className="search-input" autoFocus placeholder="Pesquisar tarefas…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setSearchOpen(false); setSearch(""); }}} />}
            <button className={`icon-button ${searchOpen ? "selected" : ""}`} aria-label="Pesquisar" onClick={() => { setSearchOpen(!searchOpen); if (searchOpen) setSearch(""); }}><Search size={18}/></button>
            <button className="icon-button notification-button" aria-label="Notificações" onClick={() => notify("Não tens notificações novas")}><Bell size={18}/><i/></button>
            <div className="topbar-divider"/>
            <div className="avatar-stack" title="sticho_vuitton e sticha_gucci"><div className="avatar avatar-luis">S</div><div className="avatar avatar-sticha">G</div></div>
            <button className="icon-button topbar-settings" aria-label="Personalizar widgets" onClick={() => setWidgetsOpen(true)}><SlidersHorizontal size={18}/></button>
          </div>
        </header>

        {!activePage && activeNav !== "Home" && (
          <div className="section-preview">
            <div className="section-preview-icon"><Sparkles size={20}/></div>
            <div><span className="eyebrow">A SEGUIR</span><h2>{activeNav}</h2><p>Estamos a preparar este espaço. Para já, podes explorar o dashboard e experimentar os widgets disponíveis.</p></div>
            <button className="button-secondary" onClick={() => setActiveNav("Home")}>Voltar à Home</button>
          </div>
        )}

        {pageSyncMessage && <div className="sync-warning">{pageSyncMessage}</div>}
        {pagesLoading && <div className="sync-warning">A sincronizar páginas partilhadas…</div>}
        {activePage && <div className="custom-page-content">
          <div className="custom-page-cover" style={{ background: activePage.color, ...(activePage.coverImageUrl ? { backgroundImage: `linear-gradient(180deg, #00000008 45%, #00000035 100%), url("${activePage.coverImageUrl}")`, backgroundSize: "cover", backgroundPosition: `${activePage.cover_position_x ?? 50}% ${activePage.cover_position_y ?? 50}%` } : {}) }}>
            <span className="custom-page-cover-icon">{activePage.icon}</span>
            <span className="cover-label">{activePage.coverImageUrl ? "YOUR COVER" : "YOUR PAGE"}</span>
          </div>
          <div className="custom-page-editor">
            <div className="custom-page-toolbar"><span><BookOpen size={15}/> Custom page</span><button className="delete-page-button" onClick={deleteActivePage}><Trash2 size={14}/> Delete page</button></div>
            <input className="page-title-input" aria-label="Título da página" value={activePage.title} onChange={(e) => updateActivePage({ title: e.target.value })} />
            <div className="page-customization"><label><span><Paintbrush size={14}/> Cover colour</span><div className="page-color-options">{pageColors.map((color) => <button key={color.value} type="button" aria-label={color.name} title={color.name} className={`page-color-swatch ${activePage.color === color.value ? "selected" : ""}`} style={{ background: color.value }} onClick={() => updateActivePage({ color: color.value })}/>)}</div></label><div className="cover-upload-row"><label className="cover-upload-button"><Image size={15}/>{coverBusy ? "A carregar imagem…" : activePage.coverImageUrl ? "Alterar imagem" : "Carregar imagem do PC"}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={coverBusy} onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadPageCover(activePage.id, file); e.currentTarget.value = ""; }}/></label>{activePage.coverImageUrl && <button type="button" className="cover-remove-button" onClick={() => void removePageCover()}>Remover capa</button>}<span className="cover-upload-hint">JPG, PNG, WebP ou GIF · Máx. 8 MB</span></div>{activePage.coverImageUrl && <div className="cover-position-controls"><label>Posição horizontal <strong>{activePage.cover_position_x ?? 50}%</strong><input type="range" min="0" max="100" value={activePage.cover_position_x ?? 50} onChange={(e) => updateActivePage({ cover_position_x: Number(e.target.value) })}/></label><label>Posição vertical <strong>{activePage.cover_position_y ?? 50}%</strong><input type="range" min="0" max="100" value={activePage.cover_position_y ?? 50} onChange={(e) => updateActivePage({ cover_position_y: Number(e.target.value) })}/></label><button type="button" className="cover-remove-button" onClick={() => { updateActivePage({ cover_position_x: 50, cover_position_y: 50 }); }}>Centrar imagem</button></div>}</div>
            <label className="page-field-label">QUOTE / PAGE INTRODUCTION<input value={activePage.quote} onChange={(e) => updateActivePage({ quote: e.target.value })} placeholder="A quote for this page…" /></label>
            <label className="page-field-label page-content-label">YOUR CONTENT<textarea value={activePage.content} onChange={(e) => updateActivePage({ content: e.target.value })} placeholder="Write ideas, plans, lists and notes…" /></label>
            <div className="page-save-note"><CheckCircle2 size={14}/> Alterações guardadas na base de dados partilhada.</div>
          </div>
        </div>}
        {!activePage && <div className="dashboard-content">
          <section className="welcome-section">
            <div>
              <div className="date-line"><Sun size={15}/> SEGUNDA-FEIRA, 19 DE OUTUBRO</div>
              <h1>Olá, vocês <span className="welcome-heart">♡</span></h1>
              <p className="welcome-subtitle">Um cantinho para organizar a vida e dar espaço às ideias.</p>
            </div>
            <button className="button-primary" onClick={() => setShowAddTask(true)}><Plus size={17}/> Nova tarefa</button>
          </section>

          <section className="hero-grid">
            {widgetVisible("focus") && <div className="focus-card">
              <div className="focus-topline"><span className="eyebrow">A VOSSA SEMANA</span><span className="mini-pill"><Sparkles size={12}/> Pequenos passos</span></div>
              <h2>As melhores ideias<br/>começam <em>em algum lugar.</em></h2>
              <p>Este é o vosso espaço para planear, criar e guardar o que importa.</p>
              <button className="text-link" onClick={() => selectNav("Creative Studio")}>Explorar o Studio <ArrowRight size={15}/></button>
              <div className="hero-decoration decor-circle-one"/><div className="hero-decoration decor-circle-two"/><div className="hero-decoration decor-star">✳</div>
            </div>}
            {widgetVisible("agenda") && <div className="agenda-card">
              <div className="card-heading"><div><span className="eyebrow">A NÃO ESQUECER</span><h3>Próximos dias</h3></div><button className="tiny-icon" aria-label="Ver agenda" onClick={() => selectNav("Tasks & Agenda")}><ArrowUpRightIcon/></button></div>
              <div className="agenda-event"><div className="event-date"><span>OUT</span><strong>21</strong></div><div className="event-info"><strong>Planear o fim de semana</strong><span><Clock3 size={13}/> Quarta-feira · 18:30</span></div><span className="event-dot peach-dot"/></div>
              <div className="agenda-event"><div className="event-date lavender-date"><span>OUT</span><strong>24</strong></div><div className="event-info"><strong>Dia de inspiração</strong><span><Clock3 size={13}/> Sábado · Sem horário</span></div><span className="event-dot purple-dot"/></div>
              <button className="card-footer-link" onClick={() => selectNav("Tasks & Agenda")}>Abrir agenda <ArrowRight size={14}/></button>
            </div>}
          </section>

          <section className="stats-row">
            {widgetVisible("tasks") && <button className="stat-card" onClick={() => selectNav("Tasks & Agenda")}><div className="stat-icon task-icon"><CheckCheck size={18}/></div><div className="stat-text"><span>Tarefas por fazer</span><strong>{tasks.filter(t => !t.done).length.toString().padStart(2, "0")} <small>tarefas</small></strong></div><ArrowDownRight className="stat-trend" size={17}/></button>}
            {widgetVisible("projects") && <button className="stat-card" onClick={() => selectNav("Creative Studio")}><div className="stat-icon project-icon"><Palette size={18}/></div><div className="stat-text"><span>Projetos ativos</span><strong>03 <small>projetos</small></strong></div><ArrowDownRight className="stat-trend" size={17}/></button>}
            {widgetVisible("goals") && <button className="stat-card" onClick={() => selectNav("Goals")}><div className="stat-icon goals-icon"><Goal size={18}/></div><div className="stat-text"><span>Objetivos em curso</span><strong>04 <small>objetivos</small></strong></div><ArrowDownRight className="stat-trend" size={17}/></button>}
          </section>

          <section className="content-grid">
            {widgetVisible("todo") && <div className="panel tasks-panel">
              <div className="panel-heading"><div><span className="eyebrow">UM PASSO DE CADA VEZ</span><h3>As vossas tarefas <span className="heading-count">{tasks.filter(t => !t.done).length}</span></h3></div><button className="tiny-icon" aria-label="Adicionar tarefa" onClick={() => setShowAddTask(true)}><Plus size={18}/></button></div>
              {showAddTask && <form className="add-task-form" onSubmit={(e) => { e.preventDefault(); addTask(); }}><input autoFocus value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="O que precisam de fazer?" aria-label="Nova tarefa"/><button type="submit" aria-label="Guardar tarefa"><Check size={16}/></button><button type="button" className="cancel-add" aria-label="Cancelar" onClick={() => { setShowAddTask(false); setNewTask(""); }}><X size={16}/></button></form>}
              <div className="task-progress"><div className="progress-track"><div className="progress-fill" style={{ width: `${tasks.length ? (completedTasks / tasks.length) * 100 : 0}%` }}/></div><span>{completedTasks} de {tasks.length} concluídas</span></div>
              <div className="task-list">
                {visibleTasks.slice(0, 5).map((task) => <div className={`task-row ${task.done ? "task-done" : ""}`} key={task.id}>
                  <button className={`task-checkbox ${task.done ? "checked" : ""}`} aria-label={task.done ? "Marcar por fazer" : "Concluir tarefa"} onClick={() => toggleTask(task.id)}>{task.done && <Check size={13}/>}</button>
                  <div className="task-copy"><span>{task.title}</span><small><Clock3 size={12}/>{task.time}</small></div><span className={`task-tag ${task.tag === "Studio" ? "tag-lilac" : task.tag === "Viagens" ? "tag-green" : ""}`}>{task.tag}</span>
                </div>)}
                {visibleTasks.length === 0 && <div className="empty-state">Não encontrámos tarefas com esse nome.</div>}
              </div>
              <button className="panel-footer" onClick={() => selectNav("Tasks & Agenda")}>Ver todas as tarefas <ArrowRight size={15}/></button>
            </div>}

            {widgetVisible("projects") && <div className="panel projects-panel">
              <div className="panel-heading"><div><span className="eyebrow">EM QUE ESTÃO A TRABALHAR?</span><h3>Projetos recentes</h3></div><button className="tiny-icon" aria-label="Mais projetos" onClick={() => selectNav("Creative Studio")}><MoreHorizontal size={19}/></button></div>
              <div className="project-list">
                {initialProjects.map((project) => <button className="project-row" key={project.title} onClick={() => { selectNav("Creative Studio"); notify(`A abrir ${project.title}`); }}>
                  <div className={`project-thumb ${project.color}`}><span>{project.initials}</span><div className="thumb-sparkle">✳</div></div>
                  <div className="project-info"><strong>{project.title}</strong><span>{project.subtitle}</span><div className="project-progress"><div style={{ width: `${project.progress}%` }}/></div></div>
                  <ArrowRight size={15} className="project-arrow"/>
                </button>)}
              </div>
              <button className="panel-footer" onClick={() => selectNav("Creative Studio")}>Ver todos os projetos <ArrowRight size={15}/></button>
            </div>}
          </section>

          <section className="lower-grid">
            {widgetVisible("notes") && <div className="panel note-panel">
              <div className="panel-heading"><div><span className="eyebrow">CAPTURAR UM PENSAMENTO</span><h3>Nota rápida <span className="note-spark">✳</span></h3></div><div className="note-icon"><FileText size={17}/></div></div>
              <textarea value={quickNote} onChange={(e) => { setQuickNote(e.target.value); setNoteSaved(false); }} aria-label="Nota rápida" />
              <div className="note-bottom"><span>{noteSaved ? <><Check size={13}/> Guardada nesta sessão</> : "As ideias não precisam de estar perfeitas."}</span><button className="button-soft" onClick={async () => { if (!supabase) return; const { error } = await supabase.from("shared_notes").update({ content: quickNote, updated_by: (await supabase.auth.getUser()).data.user?.id, updated_at: new Date().toISOString() }).eq("workspace_id", workspaceId); if (error) notify(`Erro a guardar nota: ${error.message}`); else { setNoteSaved(true); notify("Nota guardada e partilhada"); } }}>Guardar nota <ArrowRight size={14}/></button></div>
            </div>}

            {widgetVisible("inspiration") && <div className="panel inspiration-panel">
              <div className="panel-heading"><div><span className="eyebrow">GUARDADO COM CARINHO</span><h3>Inspiração</h3></div><button className="tiny-icon" aria-label="Ver inspiração" onClick={() => selectNav("Inspiration")}><ArrowUpRightIcon/></button></div>
              <div className="inspiration-grid">
                {inspirationItems.map((item) => <button className="inspiration-item" key={item.title} onClick={() => { selectNav("Inspiration"); notify(`Referência: ${item.title}`); }}>
                  <div className={`inspiration-art ${item.color}`}><span>{item.label}</span><div className="art-shape art-shape-a"/><div className="art-shape art-shape-b"/><div className="art-shape art-shape-c"/></div>
                  <strong>{item.title}</strong><small>{item.source}</small>
                </button>)}
              </div>
            </div>}
          </section>

          {widgetVisible("finances") && <section className="finance-strip">
            <div className="finance-icon"><Wallet size={19}/></div><div className="finance-copy"><span className="eyebrow">FINANÇAS PARTILHADAS</span><strong>Um olhar tranquilo sobre o vosso dinheiro.</strong><small>Despesas, orçamentos e objetivos de poupança num só lugar.</small></div><button className="button-secondary" onClick={() => selectNav("Finances")}>Abrir finanças <ArrowRight size={15}/></button><div className="finance-decoration">€</div>
          </section>}

          <footer className="dashboard-footer"><span>Feito para vocês, com ♡</span><span>OURSPACE <i>·</i> versão 0.1</span></footer>
        </div>}
      </main>

      {pageModalOpen && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setPageModalOpen(false); }}>
        <form className="widgets-modal create-page-modal" onSubmit={createPage} role="dialog" aria-modal="true" aria-labelledby="create-page-title">
          <div className="modal-heading"><div><span className="eyebrow">MAKE IT YOURS</span><h2 id="create-page-title">Create a page</h2><p>Cria um novo espaço para uma ideia, plano ou projeto.</p></div><button type="button" className="icon-button" aria-label="Fechar" onClick={() => setPageModalOpen(false)}><X size={19}/></button></div>
          <label className="create-page-label">Page name<input autoFocus value={pageName} onChange={(e) => setPageName(e.target.value)} placeholder="e.g. Vision Board" required maxLength={70}/></label>
          <label className="create-page-label">Icon <input value={pageIcon} onChange={(e) => setPageIcon(e.target.value.slice(0, 4))} maxLength={4} placeholder="✳" /></label>
          <div className="create-page-label"><span>Cover colour</span><div className="page-color-options create-colors">{pageColors.map((color) => <button key={color.value} type="button" aria-label={color.name} title={color.name} className={`page-color-swatch ${pageColor === color.value ? "selected" : ""}`} style={{ background: color.value }} onClick={() => setPageColor(color.value)}/>)}</div></div>
          <label className="create-page-label">Cover image (optional)<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setPageCoverFile(e.target.files?.[0] ?? null)}/><span className="cover-upload-hint">Podes escolher uma imagem do teu PC. JPG, PNG, WebP ou GIF · Máx. 8 MB.</span>{pageCoverPreview && <img className="cover-upload-preview" src={pageCoverPreview} alt="Pré-visualização da capa"/>}</label>
          <div className="modal-footer"><span>Can be edited later</span><button className="button-primary" type="submit"><Plus size={15}/> Create page</button></div>
        </form>
      </div>}

      {widgetsOpen && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setWidgetsOpen(false); }}>
        <div className="widgets-modal" role="dialog" aria-modal="true" aria-labelledby="widgets-title">
          <div className="modal-heading"><div><span className="eyebrow">A VOSSA HOME</span><h2 id="widgets-title">Personalizar widgets</h2><p>Escolham o que querem ver no dashboard.</p></div><button className="icon-button" aria-label="Fechar" onClick={() => setWidgetsOpen(false)}><X size={19}/></button></div>
          <div className="widget-options">
            {[["focus","Mensagem de boas-vindas","Uma pequena introdução ao vosso espaço",Sparkles],["agenda","Próximos dias","Eventos e compromissos",CalendarDays],["tasks","Resumo de tarefas","Número de tarefas por fazer",CheckCheck],["todo","Lista de tarefas","Acompanhar o que falta fazer",ListTodo],["projects","Projetos recentes","Continuar de onde ficaram",FolderHeart],["goals","Objetivos","Ver progresso dos vossos goals",Goal],["notes","Nota rápida","Apontar uma ideia sem perder tempo",FileText],["inspiration","Inspiração","Referências visuais guardadas",Image],["finances","Finanças partilhadas","Acesso rápido ao orçamento",Wallet]].map(([name, title, description, Icon]) => {
              const IconComponent = Icon as typeof LayoutDashboard;
              return <label className="widget-option" key={name as string}><span className="widget-option-icon"><IconComponent size={17}/></span><span className="widget-option-copy"><strong>{title as string}</strong><small>{description as string}</small></span><input type="checkbox" checked={widgetVisible(name as string)} onChange={() => toggleWidget(name as string)}/><span className="custom-toggle"/></label>;
            })}
          </div>
          <div className="modal-footer"><span>{9 - hiddenWidgets.length} widgets visíveis</span><button className="button-primary" onClick={() => setWidgetsOpen(false)}>Concluído <Check size={15}/></button></div>
        </div>
      </div>}

      {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
    </div>
  );
}

function ArrowUpRightIcon() {
  return <MoveUpRight size={17} />;
}

