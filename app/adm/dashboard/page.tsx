"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type CampanhaItem = {
  id: string;
  titulo: string;
  imagem: string;
  hidden: boolean;
};

type CampanhaData = {
  titulo: string;
  subtitulo: string;
  descricao: string;
  ativa: boolean;
  campanhas: CampanhaItem[];
};

function getCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift() || "";
  return "";
}

export default function AdminDashboard() {
  const router = useRouter();
  const [username, setUsername] = useState("");

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfMsg, setPdfMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pdfDragging, setPdfDragging] = useState(false);

  const [campanha, setCampanha] = useState<CampanhaData>({
    titulo: "",
    subtitulo: "",
    descricao: "",
    ativa: true,
    campanhas: [],
  });
  const [itemTitles, setItemTitles] = useState<Record<string, string>>({});
  const [itemFiles, setItemFiles] = useState<Record<string, File | null>>({});
  const [novoTitulo, setNovoTitulo] = useState("");
  const [novaImagem, setNovaImagem] = useState<File | null>(null);
  const novaImagemRef = useRef<HTMLInputElement>(null);

  const [campanhaLoading, setCampanhaLoading] = useState(false);
  const [campanhaMsg, setCampanhaMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [fetchingCampanha, setFetchingCampanha] = useState(true);

  useEffect(() => {
    const user = getCookie("adm_user");
    if (user) setUsername(decodeURIComponent(user));
  }, []);

  const syncItemState = (data: CampanhaData) => {
    const titles: Record<string, string> = {};
    data.campanhas.forEach((item) => {
      titles[item.id] = item.titulo;
    });
    setItemTitles(titles);
  };

  useEffect(() => {
    fetch("/api/adm/campanha")
      .then((r) => r.json())
      .then((data: CampanhaData) => {
        setCampanha(data);
        syncItemState(data);
        setFetchingCampanha(false);
      })
      .catch(() => setFetchingCampanha(false));
  }, []);

  const handleLogout = async () => {
    await fetch("/api/adm/logout", { method: "POST" });
    router.push("/adm");
  };

  const handlePdfDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setPdfDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === "application/pdf") {
      setPdfFile(file);
      setPdfMsg(null);
    } else {
      setPdfMsg({ type: "err", text: "Apenas arquivos PDF são aceitos." });
    }
  };

  const handlePdfUpload = async () => {
    if (!pdfFile) return;
    setPdfLoading(true);
    setPdfMsg(null);

    const form = new FormData();
    form.append("pdf", pdfFile);

    const res = await fetch("/api/adm/upload-pdf", { method: "POST", body: form });
    const data = await res.json();

    if (res.ok) {
      setPdfMsg({ type: "ok", text: "PDF atualizado com sucesso!" });
      setPdfFile(null);
      if (pdfInputRef.current) pdfInputRef.current.value = "";
    } else {
      setPdfMsg({ type: "err", text: data.error || "Erro ao enviar PDF." });
    }
    setPdfLoading(false);
  };

  const handleMetaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCampanhaLoading(true);
    setCampanhaMsg(null);

    const form = new FormData();
    form.append("action", "update-meta");
    form.append("titulo", campanha.titulo);
    form.append("subtitulo", campanha.subtitulo);
    form.append("descricao", campanha.descricao);
    form.append("ativa", String(campanha.ativa));

    const res = await fetch("/api/adm/campanha", { method: "POST", body: form });
    const data = await res.json();

    if (res.ok) {
      setCampanha(data.data);
      syncItemState(data.data);
      setCampanhaMsg({ type: "ok", text: "Dados principais da campanha atualizados." });
    } else {
      setCampanhaMsg({ type: "err", text: data.error || "Erro ao salvar campanha." });
    }

    setCampanhaLoading(false);
  };

  const handleCriarCampanha = async () => {
    if (!novoTitulo.trim()) {
      setCampanhaMsg({ type: "err", text: "Informe o título da nova campanha." });
      return;
    }
    if (!novaImagem) {
      setCampanhaMsg({ type: "err", text: "Selecione a imagem da nova campanha." });
      return;
    }

    setCampanhaLoading(true);
    setCampanhaMsg(null);

    const form = new FormData();
    form.append("action", "create-item");
    form.append("itemTitulo", novoTitulo.trim());
    form.append("imagem", novaImagem);

    const res = await fetch("/api/adm/campanha", { method: "POST", body: form });
    const data = await res.json();

    if (res.ok) {
      setCampanha(data.data);
      syncItemState(data.data);
      setNovoTitulo("");
      setNovaImagem(null);
      if (novaImagemRef.current) novaImagemRef.current.value = "";
      setCampanhaMsg({ type: "ok", text: "Nova campanha criada com sucesso." });
    } else {
      setCampanhaMsg({ type: "err", text: data.error || "Erro ao criar campanha." });
    }

    setCampanhaLoading(false);
  };

  const handleSalvarItem = async (itemId: string) => {
    setCampanhaLoading(true);
    setCampanhaMsg(null);

    const form = new FormData();
    form.append("action", "update-item");
    form.append("itemId", itemId);
    form.append("itemTitulo", itemTitles[itemId] || "");
    if (itemFiles[itemId]) {
      form.append("imagem", itemFiles[itemId] as File);
    }

    const res = await fetch("/api/adm/campanha", { method: "POST", body: form });
    const data = await res.json();

    if (res.ok) {
      setCampanha(data.data);
      syncItemState(data.data);
      setItemFiles((prev) => ({ ...prev, [itemId]: null }));
      setCampanhaMsg({ type: "ok", text: "Campanha atualizada com sucesso." });
    } else {
      setCampanhaMsg({ type: "err", text: data.error || "Erro ao atualizar campanha." });
    }

    setCampanhaLoading(false);
  };

  const handleToggleHidden = async (itemId: string, nextHidden: boolean) => {
    setCampanhaLoading(true);
    setCampanhaMsg(null);

    const form = new FormData();
    form.append("action", "update-item");
    form.append("itemId", itemId);
    form.append("hidden", String(nextHidden));

    const res = await fetch("/api/adm/campanha", { method: "POST", body: form });
    const data = await res.json();

    if (res.ok) {
      setCampanha(data.data);
      syncItemState(data.data);
      setCampanhaMsg({
        type: "ok",
        text: nextHidden ? "Campanha ocultada com sucesso." : "Campanha reativada com sucesso.",
      });
    } else {
      setCampanhaMsg({ type: "err", text: data.error || "Erro ao alterar visibilidade." });
    }

    setCampanhaLoading(false);
  };

  const handleExcluirItem = async (itemId: string) => {
    setCampanhaLoading(true);
    setCampanhaMsg(null);

    const form = new FormData();
    form.append("action", "delete-item");
    form.append("itemId", itemId);

    const res = await fetch("/api/adm/campanha", { method: "POST", body: form });
    const data = await res.json();

    if (res.ok) {
      setCampanha(data.data);
      syncItemState(data.data);
      setCampanhaMsg({ type: "ok", text: "Campanha excluída (ocultada) com sucesso." });
    } else {
      setCampanhaMsg({ type: "err", text: data.error || "Erro ao excluir campanha." });
    }

    setCampanhaLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#284C97] to-[#1DAAE7] shadow-lg">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <div>
              <span className="block text-sm font-bold text-white leading-tight">Painel Administrativo</span>
              <span className="block text-xs text-white/70">Salina Supermercados</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {username && (
              <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5">
                <div className="h-6 w-6 rounded-full bg-white/30 flex items-center justify-center text-xs font-bold text-white">
                  {username[0]}
                </div>
                <span className="text-sm font-medium text-white">{username}</span>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/25"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
              </svg>
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8 space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Olá, {username || "Administrador"} 👋
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Gerencie o PDF de ofertas e as campanhas do site.
          </p>
        </div>

        <section className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-100 px-7 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#284C97]/10 text-[#284C97]">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Atualizar PDF de Ofertas</h3>
              <p className="text-xs text-slate-500">Substitui o jornal semanal exibido no site</p>
            </div>
          </div>

          <div className="px-7 py-6 space-y-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setPdfDragging(true);
              }}
              onDragLeave={() => setPdfDragging(false)}
              onDrop={handlePdfDrop}
              onClick={() => pdfInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
                pdfDragging
                  ? "border-[#284C97] bg-[#284C97]/5"
                  : pdfFile
                  ? "border-green-400 bg-green-50"
                  : "border-slate-200 bg-slate-50 hover:border-[#284C97]/40 hover:bg-[#284C97]/5"
              }`}
            >
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setPdfFile(file);
                  setPdfMsg(null);
                }}
              />
              {pdfFile ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2 text-green-600">
                    <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="font-semibold text-green-700 text-sm">{pdfFile.name}</p>
                  <p className="text-xs text-slate-500">
                    {(pdfFile.size / (1024 * 1024)).toFixed(2)} MB - Clique para trocar
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-center">
                    <svg className="h-10 w-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-slate-600">
                    Arraste o PDF aqui ou clique para selecionar
                  </p>
                  <p className="text-xs text-slate-400">Somente arquivos .pdf - Max. 30MB</p>
                </div>
              )}
            </div>

            {pdfMsg && (
              <div
                className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${
                  pdfMsg.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
                }`}
              >
                {pdfMsg.text}
              </div>
            )}

            <button
              onClick={handlePdfUpload}
              disabled={!pdfFile || pdfLoading}
              className="w-full rounded-xl bg-[#284C97] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#284C97]/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {pdfLoading ? "Enviando..." : "Publicar PDF"}
            </button>
          </div>
        </section>

        <section className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-100 px-7 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E02D30]/10 text-[#E02D30]">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Gerenciar Campanha (CRUD)</h3>
              <p className="text-xs text-slate-500">Crie, edite, oculte/exclua e reative campanhas</p>
            </div>
          </div>

          {fetchingCampanha ? (
            <div className="flex items-center justify-center py-16">Carregando...</div>
          ) : (
            <div className="px-7 py-6 space-y-8">
              <form onSubmit={handleMetaSubmit} className="space-y-6">
                <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Status da seção de campanhas</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {campanha.ativa ? "A seção está visível no site" : "A seção está oculta"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCampanha((p) => ({ ...p, ativa: !p.ativa }))}
                    className={`relative inline-flex h-7 items-center rounded-full transition-colors ${
                      campanha.ativa ? "bg-green-500" : "bg-slate-300"
                    }`}
                    style={{ width: "52px" }}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${
                        campanha.ativa ? "translate-x-7" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Rótulo (pill)</label>
                    <input
                      type="text"
                      value={campanha.subtitulo}
                      onChange={(e) => setCampanha((p) => ({ ...p, subtitulo: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Título principal</label>
                    <input
                      type="text"
                      value={campanha.titulo}
                      onChange={(e) => setCampanha((p) => ({ ...p, titulo: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Descrição</label>
                  <textarea
                    value={campanha.descricao}
                    onChange={(e) => setCampanha((p) => ({ ...p, descricao: e.target.value }))}
                    rows={3}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={campanhaLoading}
                  className="rounded-xl bg-[#284C97] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Salvar dados principais
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <h4 className="text-sm font-bold text-slate-800">Criar nova campanha</h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Título da campanha"
                    value={novoTitulo}
                    onChange={(e) => setNovoTitulo(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  />
                  <input
                    ref={novaImagemRef}
                    type="file"
                    accept="image/*"
                    className="block w-full text-xs text-slate-500"
                    onChange={(e) => setNovaImagem(e.target.files?.[0] || null)}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCriarCampanha}
                  disabled={campanhaLoading}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Criar campanha
                </button>
              </div>

              <div className="space-y-4">
                {campanha.campanhas.map((item) => (
                  <div key={item.id} className={`rounded-2xl border p-4 ${item.hidden ? "bg-slate-100 border-slate-200 opacity-70" : "bg-white border-slate-200"}`}>
                    <div className="grid gap-4 md:grid-cols-[180px_1fr]">
                      <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
                        <img src={item.imagem} alt={item.titulo} className="h-28 w-full object-cover" />
                      </div>
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={itemTitles[item.id] ?? item.titulo}
                          onChange={(e) => setItemTitles((prev) => ({ ...prev, [item.id]: e.target.value }))}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                        />
                        <input
                          type="file"
                          accept="image/*"
                          className="block w-full text-xs text-slate-500"
                          onChange={(e) => setItemFiles((prev) => ({ ...prev, [item.id]: e.target.files?.[0] || null }))}
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleSalvarItem(item.id)}
                            disabled={campanhaLoading}
                            className="rounded-lg bg-[#284C97] px-3 py-2 text-xs font-semibold text-white"
                          >
                            Salvar item
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleHidden(item.id, !item.hidden)}
                            disabled={campanhaLoading}
                            className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white"
                          >
                            {item.hidden ? "Mostrar" : "Ocultar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExcluirItem(item.id)}
                            disabled={campanhaLoading || item.hidden}
                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
                          >
                            Excluir (hidden)
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {campanhaMsg && (
                <div
                  className={`rounded-xl px-4 py-3 text-sm ${
                    campanhaMsg.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
                  }`}
                >
                  {campanhaMsg.text}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
