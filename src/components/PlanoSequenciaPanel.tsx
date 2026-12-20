import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Film,
  ListOrdered,
  Loader2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { CinemaNewsItem, PlanoSequenciaForm } from '../types';
import { formatDuration, formatIsoDatePtBr, getSuggestedEditorialWeek } from '../lib/validators';
import { safeHref } from '../lib/urlSafety';

const inputClass = 'gr-input';
const labelClass = 'gr-label';

export function PlanoSequenciaPanel({
  form,
  onChange,
  onNotify,
}: {
  form: PlanoSequenciaForm;
  onChange: (next: PlanoSequenciaForm) => void;
  onNotify: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}) {
  const [searchingNews, setSearchingNews] = useState(false);
  const [newsQueryExtra, setNewsQueryExtra] = useState('');
  const [showManualNews, setShowManualNews] = useState(false);
  const [manualNews, setManualNews] = useState({
    titulo: '',
    notaRadiofonica: '',
    porqueImporta: '',
    fonteNome: '',
    fonteUrl: '',
    dataPublicacao: '',
    dataAcontecimento: '',
  });

  const totalTarget = form.tempoParte1Segundos + form.tempoParte2Segundos;
  const selectedNewsCount = form.noticias.filter((n) => n.selected).length;

  async function handleSearchNews() {
    if (!form.semanaInicio || !form.semanaFim || form.semanaInicio > form.semanaFim) {
      onNotify('Defina uma semana de referência válida antes de buscar notícias.', 'error');
      return;
    }

    setSearchingNews(true);
    try {
      const resp = await fetch('/api/plano-sequencia/search-news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          semanaInicio: form.semanaInicio,
          semanaFim: form.semanaFim,
          queryExtra: newsQueryExtra.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        onChange({
          ...form,
          giroAviso: data.error || 'Pesquisa indisponível. Adicione notícias manualmente.',
        });
        onNotify(data.error || 'Pesquisa web indisponível.', 'error');
        return;
      }

      const incoming: CinemaNewsItem[] = Array.isArray(data.noticias) ? data.noticias : [];
      const manualExisting = form.noticias.filter((n) => n.origem === 'equipe');
      onChange({
        ...form,
        noticias: [...incoming, ...manualExisting],
        giroAviso: data.aviso,
        giroOrigemResumo:
          incoming.length > 0 && manualExisting.length > 0
            ? 'misto'
            : incoming.length > 0
              ? 'pesquisa_web'
              : manualExisting.length > 0
                ? 'somente_equipe'
                : 'vazio',
      });
      onNotify(
        incoming.length > 0
          ? `${incoming.length} notícia(s) encontrada(s) na busca web. Confira datas e links antes de gerar.`
          : 'Nenhuma notícia verificada encontrada no período. Tente ampliar a semana ou adicionar manualmente.',
        incoming.length > 0 ? 'success' : 'info'
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Falha de rede na pesquisa de notícias.',
        'error'
      );
    } finally {
      setSearchingNews(false);
    }
  }

  function handleAddManualNews() {
    if (!manualNews.titulo.trim() || !manualNews.fonteNome.trim()) {
      onNotify('Informe ao menos o título da notícia e o nome da fonte.', 'error');
      return;
    }
    const item: CinemaNewsItem = {
      id: `news-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      selected: true,
      titulo: manualNews.titulo.trim(),
      notaRadiofonica: manualNews.notaRadiofonica.trim() || manualNews.titulo.trim(),
      porqueImporta: manualNews.porqueImporta.trim(),
      fonteNome: manualNews.fonteNome.trim(),
      fonteUrl: manualNews.fonteUrl.trim() || undefined,
      dataPublicacao: manualNews.dataPublicacao.trim() || undefined,
      dataAcontecimento: manualNews.dataAcontecimento.trim() || undefined,
      origem: 'equipe',
    };
    const nextList = [...form.noticias, item];
    const hasWeb = nextList.some((n) => n.origem === 'pesquisa_web');
    onChange({
      ...form,
      noticias: nextList,
      giroOrigemResumo: hasWeb ? 'misto' : 'somente_equipe',
    });
    setManualNews({
      titulo: '',
      notaRadiofonica: '',
      porqueImporta: '',
      fonteNome: '',
      fonteUrl: '',
      dataPublicacao: '',
      dataAcontecimento: '',
    });
    setShowManualNews(false);
    onNotify('Notícia manual adicionada ao giro semanal.', 'success');
  }

  function moveNews(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= form.noticias.length) return;
    const copy = [...form.noticias];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChange({ ...form, noticias: copy });
  }

  return (
    <div className="space-y-5">
      {/* PARTE 1 — CONTEÚDO PRINCIPAL */}
      <section className="gr-card">
        <div className="border-b border-[#E8E4D8] dark:border-[#255240] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#102C22] dark:text-[#F7F5EE]">
              Parte 1 — Conteúdo Principal sobre Cinema
            </h2>
            <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8]">
              Escolha o formato desta edição. O programa não precisa ser resenha de filme em todos os episódios.
            </p>
          </div>
          <span className="text-xs font-medium text-[#374E44] dark:text-[#D4DFD8] tabular-nums">
            Meta Parte 1: {formatDuration(form.tempoParte1Segundos)}
          </span>
        </div>

        <div className="p-5 space-y-5">
          {/* Format Switcher */}
          <div className="grid gap-3 md:grid-cols-2" role="radiogroup" aria-label="Formato da primeira parte">
            <button
              type="button"
              role="radio"
              aria-checked={form.formatoParte1 === 'filme'}
              onClick={() => onChange({ ...form, formatoParte1: 'filme' })}
              className={`flex items-start gap-3 rounded-lg border p-4 text-left transition-colors ${
                form.formatoParte1 === 'filme'
                  ? 'border-[#E53935] bg-[#E53935]/8 dark:bg-[#E53935]/15'
                  : 'border-[#DCD8CB] dark:border-[#255240] bg-white dark:bg-[#122F24] hover:bg-[#FBF9F4] dark:hover:bg-[#1B4234]/60'
              }`}
            >
              <Film
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  form.formatoParte1 === 'filme'
                    ? 'text-[#C12724] dark:text-[#FFC629]'
                    : 'text-[#586F64] dark:text-[#9CB4A8]'
                }`}
              />
              <div>
                <div className="text-sm font-bold text-[#102C22] dark:text-[#F7F5EE]">
                  Filme em destaque — Resenha / Crítica
                </div>
                <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8]">
                  Análise contextualizada e opinião editorial sobre uma obra específica.
                </p>
              </div>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={form.formatoParte1 === 'tematico'}
              onClick={() => onChange({ ...form, formatoParte1: 'tematico' })}
              className={`flex items-start gap-3 rounded-lg border p-4 text-left transition-colors ${
                form.formatoParte1 === 'tematico'
                  ? 'border-[#E53935] bg-[#E53935]/8 dark:bg-[#E53935]/15'
                  : 'border-[#DCD8CB] dark:border-[#255240] bg-white dark:bg-[#122F24] hover:bg-[#FBF9F4] dark:hover:bg-[#1B4234]/60'
              }`}
            >
              <ListOrdered
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  form.formatoParte1 === 'tematico'
                    ? 'text-[#C12724] dark:text-[#FFC629]'
                    : 'text-[#586F64] dark:text-[#9CB4A8]'
                }`}
              />
              <div>
                <div className="text-sm font-bold text-[#102C22] dark:text-[#F7F5EE]">
                  Episódio temático — Lista / Ranking / Análise
                </div>
                <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8]">
                  Seleções por franquia, diretor, gênero, período, movimento ou comparação.
                </p>
              </div>
            </button>
          </div>

          {form.formatoParte1 === 'filme' ? (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label htmlFor="ps-filme-titulo" className={labelClass}>
                    Título do filme
                  </label>
                  <input
                    id="ps-filme-titulo"
                    type="text"
                    value={form.filmeTitulo}
                    onChange={(e) => onChange({ ...form, filmeTitulo: e.target.value })}
                    placeholder="Ex.: Nome oficial do filme"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ps-filme-ano" className={labelClass}>
                    Ano de lançamento
                  </label>
                  <input
                    id="ps-filme-ano"
                    type="text"
                    value={form.filmeAno}
                    onChange={(e) => onChange({ ...form, filmeAno: e.target.value })}
                    placeholder="Ex.: 2026"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="ps-filme-dir" className={labelClass}>Direção</label>
                  <input id="ps-filme-dir" type="text" value={form.filmeDirecao} onChange={(e) => onChange({ ...form, filmeDirecao: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="ps-filme-pais" className={labelClass}>País(es)</label>
                  <input id="ps-filme-pais" type="text" value={form.filmePais} onChange={(e) => onChange({ ...form, filmePais: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="ps-filme-gen" className={labelClass}>Gênero</label>
                  <input id="ps-filme-gen" type="text" value={form.filmeGenero} onChange={(e) => onChange({ ...form, filmeGenero: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="ps-filme-dur" className={labelClass}>Duração do filme</label>
                  <input id="ps-filme-dur" type="text" value={form.filmeDuracao} onChange={(e) => onChange({ ...form, filmeDuracao: e.target.value })} placeholder="Ex.: 1h52min" className={inputClass} />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="ps-filme-elenco" className={labelClass}>Elenco / nomes relevantes (opcional)</label>
                  <input id="ps-filme-elenco" type="text" value={form.filmeElenco} onChange={(e) => onChange({ ...form, filmeElenco: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="ps-filme-spoilers" className={labelClass}>Tratamento de spoilers</label>
                  <select
                    id="ps-filme-spoilers"
                    value={form.filmeSpoilers}
                    onChange={(e) =>
                      onChange({
                        ...form,
                        filmeSpoilers: e.target.value as PlanoSequenciaForm['filmeSpoilers'],
                      })
                    }
                    className={inputClass}
                  >
                    <option value="sem_spoilers">Sem spoilers (padrão seguro)</option>
                    <option value="com_aviso">Com aviso explícito antes de comentar</option>
                    <option value="autorizado">Spoilers autorizados pela equipe</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ps-filme-sinopse" className={labelClass}>Sinopse ou ponto de partida</label>
                <textarea id="ps-filme-sinopse" rows={2} value={form.filmeSinopse} onChange={(e) => onChange({ ...form, filmeSinopse: e.target.value })} className={inputClass} />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="ps-filme-aspectos" className={labelClass}>Aspectos a comentar (direção, fotografia, trilha, atuação...)</label>
                  <textarea id="ps-filme-aspectos" rows={2} value={form.filmeAspectos} onChange={(e) => onChange({ ...form, filmeAspectos: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="ps-filme-opiniao" className={labelClass}>Opinião crítica do apresentador</label>
                  <textarea
                    id="ps-filme-opiniao"
                    rows={2}
                    value={form.filmeOpiniaoCritica}
                    onChange={(e) => onChange({ ...form, filmeOpiniaoCritica: e.target.value })}
                    placeholder="A IA não atribuirá opiniões que você não informou aqui."
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ps-filme-rec" className={labelClass}>Recomendação de público (opcional)</label>
                <input id="ps-filme-rec" type="text" value={form.filmeRecomendacao} onChange={(e) => onChange({ ...form, filmeRecomendacao: e.target.value })} className={inputClass} />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="ps-tema-central" className={labelClass}>Tema ou pergunta central</label>
                  <input
                    id="ps-tema-central"
                    type="text"
                    value={form.temaCentral}
                    onChange={(e) => onChange({ ...form, temaCentral: e.target.value })}
                    placeholder="Ex.: Cinco melhores filmes de ficção científica dos anos noventa"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ps-tema-recorte" className={labelClass}>Recorte (franquia, diretor, gênero, período, país)</label>
                  <input
                    id="ps-tema-recorte"
                    type="text"
                    value={form.temaRecorte}
                    onChange={(e) => onChange({ ...form, temaRecorte: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label htmlFor="ps-tema-formato" className={labelClass}>Formato editorial</label>
                  <select
                    id="ps-tema-formato"
                    value={form.temaFormato}
                    onChange={(e) =>
                      onChange({
                        ...form,
                        temaFormato: e.target.value as PlanoSequenciaForm['temaFormato'],
                      })
                    }
                    className={inputClass}
                  >
                    <option value="lista">Lista comentada</option>
                    <option value="ranking">Ranking editorial</option>
                    <option value="selecao_comentada">Seleção temática</option>
                    <option value="comparacao">Comparação entre obras</option>
                    <option value="analise">Análise temática</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ps-tema-qtd" className={labelClass}>Quantidade de itens (se lista)</label>
                  <input id="ps-tema-qtd" type="text" value={form.temaQuantidadeItens} onChange={(e) => onChange({ ...form, temaQuantidadeItens: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="ps-tema-criterios" className={labelClass}>Critérios de seleção ou classificação</label>
                  <input id="ps-tema-criterios" type="text" value={form.temaCriterios} onChange={(e) => onChange({ ...form, temaCriterios: e.target.value })} placeholder="Ex.: Impacto cultural e direção" className={inputClass} />
                </div>
              </div>

              <div>
                <label htmlFor="ps-tema-obras" className={labelClass}>Filmes e cineastas que a equipe quer abordar</label>
                <textarea id="ps-tema-obras" rows={2} value={form.temaObras} onChange={(e) => onChange({ ...form, temaObras: e.target.value })} className={inputClass} />
              </div>

              <div>
                <label htmlFor="ps-tema-args" className={labelClass}>Argumentos e observações do apresentador</label>
                <textarea id="ps-tema-args" rows={2} value={form.temaArgumentos} onChange={(e) => onChange({ ...form, temaArgumentos: e.target.value })} className={inputClass} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* PARTE 2 — GIRO SEMANAL DE NOTÍCIAS (OBRIGATÓRIO) */}
      <section className="gr-card">
        <div className="border-b border-[#E8E4D8] dark:border-[#255240] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#102C22] dark:text-[#F7F5EE]">
              Parte 2 — Giro de Notícias da Semana (Obrigatório)
            </h2>
            <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8]">
              {selectedNewsCount} selecionada(s) · Presente em todos os episódios do Plano Sequência (não pode ser removida).
            </p>
          </div>
          <span className="text-xs font-medium text-[#374E44] dark:text-[#D4DFD8] tabular-nums">
            Meta Parte 2: {formatDuration(form.tempoParte2Segundos)}
          </span>
        </div>

        <div className="p-5 space-y-4">
          {/* Reference Week & Web Search */}
          <div className="grid gap-3 md:grid-cols-[160px_160px_1fr_auto_auto] items-end rounded-md border border-[#E8E4D8] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] p-3.5">
            <div>
              <label htmlFor="ps-sem-ini" className={labelClass}>Início da semana</label>
              <input
                id="ps-sem-ini"
                type="date"
                value={form.semanaInicio}
                onChange={(e) => onChange({ ...form, semanaInicio: e.target.value })}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="ps-sem-fim" className={labelClass}>Fim da semana</label>
              <input
                id="ps-sem-fim"
                type="date"
                value={form.semanaFim}
                onChange={(e) => onChange({ ...form, semanaFim: e.target.value })}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="ps-query" className={labelClass}>Foco opcional da busca</label>
              <input
                id="ps-query"
                type="text"
                value={newsQueryExtra}
                onChange={(e) => setNewsQueryExtra(e.target.value)}
                placeholder="Ex.: cinema brasileiro, festivais, Oscar..."
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const w = getSuggestedEditorialWeek();
                onChange({ ...form, semanaInicio: w.start, semanaFim: w.end });
              }}
              className="gr-btn-secondary px-3 py-2 text-xs whitespace-nowrap"
            >
              Semana atual
            </button>
            <button
              type="button"
              disabled={searchingNews}
              onClick={() => void handleSearchNews()}
              className="gr-btn-primary px-3.5 py-2 text-xs disabled:opacity-50 whitespace-nowrap"
            >
              {searchingNews ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              {searchingNews ? 'Buscando...' : 'Buscar notícias'}
            </button>
          </div>

          {form.giroAviso && (
            <div className="flex items-start gap-2 rounded-md border border-[#FFC629]/60 bg-[#FFC629]/15 dark:bg-[#FFC629]/10 px-3 py-2 text-xs text-[#6B4100] dark:text-[#FFE08A]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#B54E00] dark:text-[#FFC629]" />
              <span>{form.giroAviso}</span>
            </div>
          )}

          {/* Add manual news button & form */}
          <div className="flex flex-wrap justify-between items-center gap-2">
            <span className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
              Origem do giro:{' '}
              <strong className="text-[#102C22] dark:text-[#F7F5EE]">
                {form.giroOrigemResumo === 'pesquisa_web'
                  ? 'Pesquisa na web com fundamentação'
                  : form.giroOrigemResumo === 'somente_equipe'
                    ? 'Somente materiais fornecidos pela equipe'
                    : form.giroOrigemResumo === 'misto'
                      ? 'Pesquisa web + materiais da equipe'
                      : 'Nenhuma notícia adicionada'}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setShowManualNews((v) => !v)}
              className="gr-btn-secondary px-3 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar notícia manual
            </button>
          </div>

          {showManualNews && (
            <div className="rounded-md border border-[#DCD8CB] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] p-4 space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Manchete / título</label>
                  <input type="text" value={manualNews.titulo} onChange={(e) => setManualNews({ ...manualNews, titulo: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Nome da fonte / veículo</label>
                  <input type="text" value={manualNews.fonteNome} onChange={(e) => setManualNews({ ...manualNews, fonteNome: e.target.value })} className={inputClass} />
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <div>
                  <label className={labelClass}>Link da fonte (opcional)</label>
                  <input type="url" value={manualNews.fonteUrl} onChange={(e) => setManualNews({ ...manualNews, fonteUrl: e.target.value })} placeholder="https://..." className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Data de publicação</label>
                  <input type="date" value={manualNews.dataPublicacao} onChange={(e) => setManualNews({ ...manualNews, dataPublicacao: e.target.value })} className={`${inputClass} tabular-nums`} />
                </div>
                <div>
                  <label className={labelClass}>Data do acontecimento (se diferente)</label>
                  <input type="date" value={manualNews.dataAcontecimento} onChange={(e) => setManualNews({ ...manualNews, dataAcontecimento: e.target.value })} className={`${inputClass} tabular-nums`} />
                </div>
              </div>
              <textarea
                rows={2}
                value={manualNews.notaRadiofonica}
                onChange={(e) => setManualNews({ ...manualNews, notaRadiofonica: e.target.value })}
                placeholder="Resumo factual da notícia (o que aconteceu)..."
                className={inputClass}
              />
              <input
                type="text"
                value={manualNews.porqueImporta}
                onChange={(e) => setManualNews({ ...manualNews, porqueImporta: e.target.value })}
                placeholder="Por que merece atenção do ouvinte?"
                className={inputClass}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualNews(false)}
                  className="rounded-md px-3 py-1.5 text-xs font-medium text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234]"
                >
                  Cancelar
                </button>
                <button type="button" onClick={handleAddManualNews} className="gr-btn-primary px-3.5 py-1.5 text-xs">
                  Incluir no giro
                </button>
              </div>
            </div>
          )}

          {/* News List */}
          {form.noticias.length === 0 ? (
            <div className="rounded-md border border-dashed border-[#DCD8CB] dark:border-[#255240] px-4 py-6 text-center text-xs text-[#586F64] dark:text-[#9CB4A8]">
              Nenhuma notícia no giro ainda. Clique em <strong>Buscar notícias</strong> para pesquisar o período de {formatIsoDatePtBr(form.semanaInicio)} a {formatIsoDatePtBr(form.semanaFim)} ou adicione notícias fornecidas pela equipe.
            </div>
          ) : (
            <div className="divide-y divide-[#E8E4D8] dark:divide-[#255240] rounded-md border border-[#E8E4D8] dark:border-[#255240]">
              {form.noticias.map((item, idx) => (
                <div key={item.id} className="p-3.5 space-y-2 hover:bg-[#FBF9F4] dark:hover:bg-[#1B4234]/40 transition-colors">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={(e) =>
                        onChange({
                          ...form,
                          noticias: form.noticias.map((n) =>
                            n.id === item.id ? { ...n, selected: e.target.checked } : n
                          ),
                        })
                      }
                      aria-label={`Selecionar notícia ${item.titulo}`}
                      className="mt-1 h-4 w-4 accent-[#174C36] dark:accent-[#8BCF36]"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <input
                        type="text"
                        value={item.titulo}
                        onChange={(e) =>
                          onChange({
                            ...form,
                            noticias: form.noticias.map((n) =>
                              n.id === item.id ? { ...n, titulo: e.target.value } : n
                            ),
                          })
                        }
                        aria-label={`Título da notícia ${idx + 1}`}
                        className="w-full rounded border border-transparent hover:border-[#DCD8CB] dark:hover:border-[#255240] focus:border-[#2E8B3C] dark:focus:border-[#FFC629] bg-transparent px-1 py-0.5 text-sm font-semibold text-[#102C22] dark:text-[#F7F5EE] focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={item.notaRadiofonica}
                        onChange={(e) =>
                          onChange({
                            ...form,
                            noticias: form.noticias.map((n) =>
                              n.id === item.id ? { ...n, notaRadiofonica: e.target.value } : n
                            ),
                          })
                        }
                        aria-label={`Resumo da notícia ${idx + 1}`}
                        className="gr-input text-xs"
                      />
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#586F64] dark:text-[#9CB4A8] tabular-nums">
                        <span className="font-semibold text-[#102C22] dark:text-[#F7F5EE]">{item.fonteNome}</span>
                        <span>
                          {item.origem === 'pesquisa_web' ? 'Pesquisa web' : 'Fornecida pela equipe'}
                        </span>
                        {item.dataPublicacao && <span>Publicação: {formatIsoDatePtBr(item.dataPublicacao)}</span>}
                        {item.dataAcontecimento && item.dataAcontecimento !== item.dataPublicacao && (
                          <span>Fato: {formatIsoDatePtBr(item.dataAcontecimento)}</span>
                        )}
                        {safeHref(item.fonteUrl) && (
                          <a
                            href={safeHref(item.fonteUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#174C36] dark:text-[#8BCF36] hover:underline"
                          >
                            Abrir fonte <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      {item.divergencia && (
                        <p className="text-[11px] text-[#B54E00] dark:text-[#FFC629] font-medium">
                          Divergência sinalizada: {item.divergencia}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveNews(idx, -1)}
                        aria-label="Subir notícia"
                        className="rounded p-1 text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === form.noticias.length - 1}
                        onClick={() => moveNews(idx, 1)}
                        aria-label="Descer notícia"
                        className="rounded p-1 text-[#374E44] dark:text-[#D4DFD8] hover:bg-[#EFECE3] dark:hover:bg-[#1B4234] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...form,
                            noticias: form.noticias.filter((n) => n.id !== item.id),
                          })
                        }
                        aria-label={`Excluir notícia ${item.titulo}`}
                        className="rounded p-1 text-[#C12724] dark:text-[#FF7875] hover:bg-[#E53935]/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Flexible Time Budget & Editable Framing */}
          <div className="border-t border-[#E8E4D8] dark:border-[#255240] pt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#102C22] dark:text-[#F7F5EE]">
                Divisão flexível de tempo (alvo total: 05:00 a 06:00)
              </span>
              <span
                className={`text-xs font-semibold tabular-nums ${
                  totalTarget >= 300 && totalTarget <= 360
                    ? 'text-[#174C36] dark:text-[#8BCF36]'
                    : 'text-[#B54E00] dark:text-[#FFC629]'
                }`}
              >
                Soma alvo: {formatDuration(totalTarget)}
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-xs text-[#374E44] dark:text-[#D4DFD8] space-y-1">
                <span className="flex justify-between tabular-nums">
                  <span>Parte 1 (conteúdo principal)</span>
                  <strong>{formatDuration(form.tempoParte1Segundos)}</strong>
                </span>
                <input
                  type="range"
                  min={120}
                  max={280}
                  step={10}
                  value={form.tempoParte1Segundos}
                  onChange={(e) => onChange({ ...form, tempoParte1Segundos: Number(e.target.value) })}
                  className="w-full accent-[#E53935] dark:accent-[#FFC629]"
                />
              </label>
              <label className="text-xs text-[#374E44] dark:text-[#D4DFD8] space-y-1">
                <span className="flex justify-between tabular-nums">
                  <span>Parte 2 (giro semanal)</span>
                  <strong>{formatDuration(form.tempoParte2Segundos)}</strong>
                </span>
                <input
                  type="range"
                  min={60}
                  max={200}
                  step={10}
                  value={form.tempoParte2Segundos}
                  onChange={(e) => onChange({ ...form, tempoParte2Segundos: Number(e.target.value) })}
                  className="w-full accent-[#E53935] dark:accent-[#FFC629]"
                />
              </label>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label htmlFor="ps-abertura" className={labelClass}>
                  Abertura editável (não é assinatura oficial)
                </label>
                <textarea
                  id="ps-abertura"
                  rows={2}
                  value={form.aberturaEditavel}
                  onChange={(e) => onChange({ ...form, aberturaEditavel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ps-transicao" className={labelClass}>
                  Transição entre Parte 1 e Parte 2
                </label>
                <textarea
                  id="ps-transicao"
                  rows={2}
                  value={form.transicaoEditavel}
                  onChange={(e) => onChange({ ...form, transicaoEditavel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ps-enc" className={labelClass}>
                  Encerramento editável (não é assinatura oficial)
                </label>
                <textarea
                  id="ps-enc"
                  rows={2}
                  value={form.encerramentoEditavel}
                  onChange={(e) => onChange({ ...form, encerramentoEditavel: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
