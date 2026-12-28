import React, { useState } from 'react';
import { AlertTriangle, Calendar, CheckCircle2, Loader2 } from 'lucide-react';
import type {
  AgendeSeForm,
  IfrnAssuntoForm,
  QuizQuestion,
  RespondeRepassaForm,
} from '../types';
import {
  RESPONDE_CLOSING_BASE,
  RESPONDE_OPENING_BASE,
  checkDateFreshness,
} from '../lib/validators';
import { GeRadioPictogram } from './brand/GeRadioPictograms';
import { parseApiResponse } from '../lib/apiClient';

const inputClass = 'gr-input';
const labelClass = 'gr-label';

/* 1. IFRN É O ASSUNTO */
export function IfrnAssuntoFormPanel({
  form,
  onChange,
}: {
  form: IfrnAssuntoForm;
  onChange: (next: IfrnAssuntoForm) => void;
}) {
  const validity = checkDateFreshness(form.dataValidade);

  return (
    <section className="gr-card">
      <div className="border-b border-[#E8E4D8] dark:border-[#255240] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#102C22] dark:text-[#F7F5EE]">
            Dados da Notícia — IFRN É o Assunto
          </h2>
          <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8]">
            Padrão jornalístico objetivo e conciso (antigo Boletim Informa). Data de validade obrigatória para finalizar.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102C22] dark:text-[#F7F5EE] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.isBolsa)}
            onChange={(e) => onChange({ ...form, isBolsa: e.target.checked })}
            className="h-4 w-4 accent-[#174C36] dark:accent-[#8BCF36]"
          />
          Pauta de edital / bolsa
        </label>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid gap-4 md:grid-cols-[1fr_240px] items-start">
          <div>
            <label htmlFor="ifrn-pauta" className={labelClass}>
              Assunto ou pauta
            </label>
            <input
              id="ifrn-pauta"
              type="text"
              value={form.pauta}
              onChange={(e) => onChange({ ...form, pauta: e.target.value })}
              placeholder="Ex.: Resultado do programa de extensão ou edital de monitoria"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ifrn-validade" className={labelClass}>
              Data de validade
            </label>
            <input
              id="ifrn-validade"
              type="date"
              value={form.dataValidade}
              onChange={(e) => onChange({ ...form, dataValidade: e.target.value })}
              className={`${inputClass} tabular-nums ${
                validity.status === 'expired'
                  ? '!border-[#E53935]'
                  : validity.status === 'missing'
                    ? '!border-[#FF8A24]'
                    : ''
              }`}
            />
            <p
              className={`mt-1 text-[11px] font-medium flex items-center gap-1 ${
                validity.status === 'expired'
                  ? 'text-[#C12724] dark:text-[#FF7875]'
                  : validity.status === 'expiring_soon'
                    ? 'text-[#B54E00] dark:text-[#FFC629]'
                    : validity.status === 'valid'
                      ? 'text-[#174C36] dark:text-[#8BCF36]'
                      : 'text-[#B54E00] dark:text-[#FFC629]'
              }`}
            >
              {validity.status === 'valid' ? (
                <CheckCircle2 className="h-3 w-3 shrink-0" />
              ) : (
                <AlertTriangle className="h-3 w-3 shrink-0" />
              )}
              {validity.status === 'missing' ? 'Obrigatória para finalizar' : validity.label}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="ifrn-oque" className={labelClass}>
              O que aconteceu ou acontecerá (WHAT)
            </label>
            <textarea
              id="ifrn-oque"
              rows={2}
              value={form.oQue}
              onChange={(e) => onChange({ ...form, oQue: e.target.value })}
              placeholder="Descreva o fato principal com clareza..."
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ifrn-quem" className={labelClass}>
              Quem está envolvido (WHO)
            </label>
            <textarea
              id="ifrn-quem"
              rows={2}
              value={form.quem}
              onChange={(e) => onChange({ ...form, quem: e.target.value })}
              placeholder="Setor, campus, projeto, estudantes, servidores..."
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ifrn-quando" className={labelClass}>
              Quando (WHEN)
            </label>
            <input
              id="ifrn-quando"
              type="text"
              value={form.quando}
              onChange={(e) => onChange({ ...form, quando: e.target.value })}
              placeholder="Data, período ou prazo confirmado"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ifrn-onde" className={labelClass}>
              Onde (WHERE)
            </label>
            <input
              id="ifrn-onde"
              type="text"
              value={form.onde}
              onChange={(e) => onChange({ ...form, onde: e.target.value })}
              placeholder="Campus, cidade, auditório ou ambiente digital"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="ifrn-porque" className={labelClass}>
            Por que o assunto é relevante (WHY)
          </label>
          <textarea
            id="ifrn-porque"
            rows={2}
            value={form.porQue}
            onChange={(e) => onChange({ ...form, porQue: e.target.value })}
            placeholder="Qual o impacto ou benefício para a comunidade acadêmica?"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="ifrn-comp" className={labelClass}>
            Informações complementares (opcional)
          </label>
          <textarea
            id="ifrn-comp"
            rows={2}
            value={form.informacoesComplementares}
            onChange={(e) => onChange({ ...form, informacoesComplementares: e.target.value })}
            placeholder="Canais oficiais, contatos confirmados ou orientações adicionais..."
            className={inputClass}
          />
        </div>

        {form.isBolsa && (
          <div className="border-t border-[#E8E4D8] dark:border-[#255240] pt-4 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#102C22] dark:text-[#F7F5EE]">
                Lista de conferência — Oportunidade de Bolsa / Edital
              </h3>
              <p className="text-xs text-[#586F64] dark:text-[#9CB4A8]">
                Preencha apenas o que constar nos materiais oficiais. Campos vazios não serão inventados pela IA.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {(
                [
                  ['bolsaCampus', 'Campus responsável'],
                  ['bolsaSetor', 'Setor / coordenação'],
                  ['bolsaPublico', 'Público elegível'],
                  ['bolsaVagas', 'Quantidade de vagas'],
                  ['bolsaValor', 'Valor da bolsa'],
                  ['bolsaDuracao', 'Duração'],
                  ['bolsaPeriodoInscricao', 'Período de inscrição'],
                  ['bolsaFormaInscricao', 'Forma de candidatura'],
                  ['bolsaCanais', 'Canais oficiais'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={`ifrn-${key}`} className={labelClass}>
                    {label}
                  </label>
                  <input
                    id={`ifrn-${key}`}
                    type="text"
                    value={form[key] || ''}
                    onChange={(e) => onChange({ ...form, [key]: e.target.value })}
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {(
                [
                  ['bolsaRequisitos', 'Requisitos'],
                  ['bolsaDocumentos', 'Documentos exigidos'],
                  ['bolsaEtapas', 'Etapas / resultado'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={`ifrn-${key}`} className={labelClass}>
                    {label}
                  </label>
                  <textarea
                    id={`ifrn-${key}`}
                    rows={2}
                    value={form[key] || ''}
                    onChange={(e) => onChange({ ...form, [key]: e.target.value })}
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* 2. AGENDE-SE */
export function AgendeSeFormPanel({
  form,
  onChange,
}: {
  form: AgendeSeForm;
  onChange: (next: AgendeSeForm) => void;
}) {
  const eventFresh = checkDateFreshness(form.dataEventoFimIso || form.dataEventoInicioIso);
  const regFresh = checkDateFreshness(form.prazoInscricaoIso);

  return (
    <section className="gr-card">
      <div className="border-b border-[#E8E4D8] dark:border-[#255240] px-5 py-4">
        <h2 className="text-base font-bold text-[#102C22] dark:text-[#F7F5EE]">
          Dados do Evento ou Oportunidade
        </h2>
        <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8]">
          Campos flexíveis — preencha apenas o que for confirmado e pertinente. Abertura e encerramento fixos ainda não foram definidos.
        </p>
      </div>

      <div className="p-5 space-y-4">
        {(eventFresh.status === 'expired' || regFresh.status === 'expired') && (
          <div className="rounded-md border border-[#E53935]/40 bg-[#E53935]/8 dark:bg-[#E53935]/15 p-3 text-xs text-[#991B1B] dark:text-[#FCA5A5] space-y-1">
            {eventFresh.status === 'expired' && (
              <p className="font-semibold flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                Atenção: a data do evento já passou ({eventFresh.label}). Não recomende veiculação.
              </p>
            )}
            {regFresh.status === 'expired' && (
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Atenção: o prazo de inscrição está encerrado ({regFresh.label}).
              </p>
            )}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="ag-nome" className={labelClass}>
              Nome oficial da atividade
            </label>
            <input
              id="ag-nome"
              type="text"
              value={form.nomeOficial}
              onChange={(e) => onChange({ ...form, nomeOficial: e.target.value })}
              placeholder="Ex.: Semana de Ciência e Tecnologia do Campus"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ag-org" className={labelClass}>
              Organização ou responsável
            </label>
            <input
              id="ag-org"
              type="text"
              value={form.organizacao}
              onChange={(e) => onChange({ ...form, organizacao: e.target.value })}
              placeholder="Ex.: Diretoria de Extensão"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="ag-desc" className={labelClass}>
            O que vai acontecer
          </label>
          <textarea
            id="ag-desc"
            rows={2}
            value={form.descricao}
            onChange={(e) => onChange({ ...form, descricao: e.target.value })}
            placeholder="Resumo objetivo da programação..."
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="ag-periodo" className={labelClass}>
              Data ou período (texto)
            </label>
            <input
              id="ag-periodo"
              type="text"
              value={form.dataOuPeriodo}
              onChange={(e) => onChange({ ...form, dataOuPeriodo: e.target.value })}
              placeholder="Ex.: 20 a 22 de novembro"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ag-ev-ini" className={labelClass}>
              Data início (controle)
            </label>
            <input
              id="ag-ev-ini"
              type="date"
              value={form.dataEventoInicioIso}
              onChange={(e) => onChange({ ...form, dataEventoInicioIso: e.target.value })}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="ag-ev-fim" className={labelClass}>
              Data término (controle)
            </label>
            <input
              id="ag-ev-fim"
              type="date"
              value={form.dataEventoFimIso}
              onChange={(e) => onChange({ ...form, dataEventoFimIso: e.target.value })}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="ag-horario" className={labelClass}>
              Horário
            </label>
            <input
              id="ag-horario"
              type="text"
              value={form.horario}
              onChange={(e) => onChange({ ...form, horario: e.target.value })}
              placeholder="Ex.: das 14h às 17h"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="ag-local" className={labelClass}>
              Local, campus ou plataforma
            </label>
            <input
              id="ag-local"
              type="text"
              value={form.local}
              onChange={(e) => onChange({ ...form, local: e.target.value })}
              placeholder="Ex.: Auditório central / YouTube"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ag-formato" className={labelClass}>
              Formato
            </label>
            <select
              id="ag-formato"
              value={form.formato}
              onChange={(e) =>
                onChange({ ...form, formato: e.target.value as AgendeSeForm['formato'] })
              }
              className={inputClass}
            >
              <option value="nao_informado">Não especificado</option>
              <option value="presencial">Presencial</option>
              <option value="remoto">Remoto</option>
              <option value="hibrido">Híbrido</option>
            </select>
          </div>
          <div>
            <label htmlFor="ag-publico" className={labelClass}>
              Público-alvo
            </label>
            <input
              id="ag-publico"
              type="text"
              value={form.publicoAlvo}
              onChange={(e) => onChange({ ...form, publicoAlvo: e.target.value })}
              placeholder="Ex.: Comunidade externa e estudantes"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="ag-prazo" className={labelClass}>
              Prazo de inscrição (texto)
            </label>
            <input
              id="ag-prazo"
              type="text"
              value={form.prazoInscricao}
              onChange={(e) => onChange({ ...form, prazoInscricao: e.target.value })}
              placeholder="Ex.: Até 18 de novembro"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ag-prazo-iso" className={labelClass}>
              Prazo inscrição (controle)
            </label>
            <input
              id="ag-prazo-iso"
              type="date"
              value={form.prazoInscricaoIso}
              onChange={(e) => onChange({ ...form, prazoInscricaoIso: e.target.value })}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="ag-forma" className={labelClass}>
              Forma de inscrição
            </label>
            <input
              id="ag-forma"
              type="text"
              value={form.formaInscricao}
              onChange={(e) => onChange({ ...form, formaInscricao: e.target.value })}
              placeholder="Ex.: Formulário on-line / no local"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label htmlFor="ag-link" className={labelClass}>
              Link oficial / formulário
            </label>
            <input
              id="ag-link"
              type="text"
              value={form.linkOficial}
              onChange={(e) => onChange({ ...form, linkOficial: e.target.value })}
              placeholder="https://..."
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ag-grat" className={labelClass}>
              Gratuidade ou valor
            </label>
            <input
              id="ag-grat"
              type="text"
              value={form.gratuidadeOuValor}
              onChange={(e) => onChange({ ...form, gratuidadeOuValor: e.target.value })}
              placeholder="Somente se confirmado"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ag-doacao" className={labelClass}>
              Doação / contrapartida
            </label>
            <input
              id="ag-doacao"
              type="text"
              value={form.doacaoContrapartida}
              onChange={(e) => onChange({ ...form, doacaoContrapartida: e.target.value })}
              placeholder="Se houver"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ag-cert" className={labelClass}>
              Certificado
            </label>
            <input
              id="ag-cert"
              type="text"
              value={form.certificado}
              onChange={(e) => onChange({ ...form, certificado: e.target.value })}
              placeholder="Se houver"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="ag-contato" className={labelClass}>
              Contato e informações adicionais
            </label>
            <input
              id="ag-contato"
              type="text"
              value={form.contatoAdicional}
              onChange={(e) => onChange({ ...form, contatoAdicional: e.target.value })}
              placeholder="E-mail ou canal institucional confirmado"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ag-limite" className={labelClass}>
              Data limite de veiculação editorial (recomendado)
            </label>
            <input
              id="ag-limite"
              type="date"
              value={form.dataLimiteVeiculacao}
              onChange={(e) => onChange({ ...form, dataLimiteVeiculacao: e.target.value })}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 border-t border-[#E8E4D8] dark:border-[#255240] pt-4">
          <div>
            <label htmlFor="ag-open" className={labelClass}>
              Abertura personalizada (opcional — sem padrão fixo)
            </label>
            <input
              id="ag-open"
              type="text"
              value={form.aberturaPersonalizada}
              onChange={(e) => onChange({ ...form, aberturaPersonalizada: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ag-close" className={labelClass}>
              Encerramento personalizado (opcional — sem padrão fixo)
            </label>
            <input
              id="ag-close"
              type="text"
              value={form.encerramentoPersonalizado}
              onChange={(e) => onChange({ ...form, encerramentoPersonalizado: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/* 3. RESPONDE OU REPASSA */
export function RespondeRepassaFormPanel({
  form,
  onChange,
  onNotify,
}: {
  form: RespondeRepassaForm;
  onChange: (next: RespondeRepassaForm) => void;
  onNotify: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}) {
  const [suggesting, setSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{ tema: string; area: string }>>([]);

  async function handleSuggestThemes() {
    setSuggesting(true);
    try {
      const resp = await fetch('/api/suggest-themes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ area: form.areaCategoria }),
      });
      const data = await parseApiResponse(resp, 'Erro ao sugerir temas.');
      setSuggestions(data.themes || []);
      onNotify('Temas sugeridos! Clique em um para aplicar ou edite livremente.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao sugerir temas.', 'error');
    } finally {
      setSuggesting(false);
    }
  }

  function updateQuestion(idx: 0 | 1, nextQ: QuizQuestion) {
    const emptyQ: QuizQuestion = {
      enunciado: '',
      alternativas: { A: '', B: '', C: '', D: '' },
      correta: 'A',
      justificativa: '',
    };
    const current: [QuizQuestion, QuizQuestion] = form.perguntas
      ? [{ ...form.perguntas[0] }, { ...form.perguntas[1] }]
      : [emptyQ, { ...emptyQ }];
    current[idx] = nextQ;
    onChange({ ...form, perguntas: current });
  }

  return (
    <section className="gr-card">
      <div className="border-b border-[#E8E4D8] dark:border-[#255240] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#102C22] dark:text-[#F7F5EE]">
            Configuração do Responde ou Repassa
          </h2>
          <p className="mt-0.5 text-xs text-[#586F64] dark:text-[#9CB4A8]">
            Estrutura rígida: abertura fixa, 2 perguntas, 4 alternativas (A–D) em cada, pausas e encerramento obrigatórios. Meta: 01:30 a 02:00.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSuggestThemes()}
          disabled={suggesting}
          className="gr-btn-accent-outline px-3 py-1.5 text-xs disabled:opacity-50 whitespace-nowrap"
        >
          {suggesting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <GeRadioPictogram name="ai_assist" size={16} className="rounded-[2px]" />
          )}
          Sugerir temas
        </button>
      </div>

      <div className="p-5 space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="rr-tema" className={labelClass}>
              Tema do episódio
            </label>
            <input
              id="rr-tema"
              type="text"
              value={form.tema}
              onChange={(e) => onChange({ ...form, tema: e.target.value })}
              placeholder="Ex.: História do rádio no Brasil"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="rr-area" className={labelClass}>
              Área ou categoria do conhecimento (opcional)
            </label>
            <input
              id="rr-area"
              type="text"
              value={form.areaCategoria}
              onChange={(e) => onChange({ ...form, areaCategoria: e.target.value })}
              placeholder="Ex.: Ciências, História, Tecnologia, Cultura Potiguar"
              className={inputClass}
            />
          </div>
        </div>

        {suggestions.length > 0 && (
          <div className="rounded-md border border-[#DCD8CB] dark:border-[#255240] bg-[#FBF9F4] dark:bg-[#122F24] p-3">
            <p className="text-xs font-semibold text-[#374E44] dark:text-[#D4DFD8] mb-2">
              Sugestões assistidas (clique para preencher):
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onChange({ ...form, tema: s.tema, areaCategoria: s.area })}
                  className="rounded-md border border-[#DCD8CB] dark:border-[#255240] bg-white dark:bg-[#15362A] px-2.5 py-1.5 text-xs text-[#102C22] dark:text-[#F7F5EE] hover:border-[#FF8A24] dark:hover:border-[#FFC629] transition-colors"
                >
                  {s.tema} <span className="text-[#586F64] dark:text-[#9CB4A8]">({s.area})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <span className={labelClass}>Pausa da segunda pergunta (instrução de produção)</span>
            <div className="inline-flex gap-1 rounded-md border border-[#DCD8CB] dark:border-[#255240] bg-[#EFECE3] dark:bg-[#102C22] p-1">
              {([5, 6] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onChange({ ...form, pausaPerguntaDois: sec })}
                  className={`rounded px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    form.pausaPerguntaDois === sec
                      ? 'bg-white dark:bg-[#174C36] text-[#102C22] dark:text-[#FFC629] shadow-xs'
                      : 'text-[#586F64] dark:text-[#9CB4A8] hover:text-[#102C22] dark:hover:text-white'
                  }`}
                >
                  {sec} segundos
                </button>
              ))}
            </div>
            <p className="mt-1 text-[11px] text-[#586F64] dark:text-[#9CB4A8]">
              A primeira pergunta tem sempre <strong>PAUSA: TRÊS SEGUNDOS</strong>.
            </p>
          </div>

          <div>
            <label htmlFor="rr-deixa" className={labelClass}>
              Deixa final obrigatória (após frase fixa)
            </label>
            <select
              id="rr-deixa"
              value={form.deixaFinal}
              onChange={(e) =>
                onChange({
                  ...form,
                  deixaFinal: e.target.value as RespondeRepassaForm['deixaFinal'],
                })
              }
              className={inputClass}
            >
              <option value="VOLTAMOS À PROGRAMAÇÃO DA RÁDIO IFRN 95,3 FM.">
                VOLTAMOS À PROGRAMAÇÃO DA RÁDIO IFRN 95,3 FM.
              </option>
              <option value="DE VOLTA AO ESTÚDIO.">DE VOLTA AO ESTÚDIO.</option>
            </select>
          </div>
        </div>

        <div className="rounded-md bg-[#FBF9F4] dark:bg-[#122F24] border border-[#E8E4D8] dark:border-[#255240] px-4 py-3 text-xs text-[#374E44] dark:text-[#D4DFD8] space-y-1">
          <p>
            <strong className="text-[#102C22] dark:text-[#FFC629]">Abertura fixa:</strong> {RESPONDE_OPENING_BASE}
          </p>
          <p>
            <strong className="text-[#102C22] dark:text-[#FFC629]">Encerramento fixo:</strong> {RESPONDE_CLOSING_BASE}
          </p>
        </div>

        <div>
          <label htmlFor="rr-obs" className={labelClass}>
            Observações ou nível desejado (opcional)
          </label>
          <textarea
            id="rr-obs"
            rows={2}
            value={form.observacoes}
            onChange={(e) => onChange({ ...form, observacoes: e.target.value })}
            placeholder="Ex.: Focar em conteúdos do ensino médio integrado; priorizar as fontes anexadas."
            className={inputClass}
          />
        </div>

        {/* Editable Structured Conference Questions */}
        {form.perguntas && (
          <div className="border-t border-[#E8E4D8] dark:border-[#255240] pt-4 space-y-4">
            <h3 className="text-sm font-bold text-[#102C22] dark:text-[#F7F5EE]">
              Quadro de Perguntas e Gabarito (editável para conferência)
            </h3>
            {([0, 1] as const).map((idx) => {
              const q = form.perguntas![idx];
              return (
                <div
                  key={idx}
                  className="rounded-md border border-[#E8E4D8] dark:border-[#255240] p-4 space-y-3 bg-[#FBF9F4] dark:bg-[#122F24]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#102C22] dark:text-[#F7F5EE]">
                      Pergunta {idx + 1} — {idx === 0 ? 'Fácil' : 'Um pouco mais difícil'}
                    </span>
                    <label className="text-xs font-medium text-[#374E44] dark:text-[#D4DFD8] inline-flex items-center gap-1.5">
                      Correta:
                      <select
                        value={q.correta}
                        onChange={(e) =>
                          updateQuestion(idx, {
                            ...q,
                            correta: e.target.value as 'A' | 'B' | 'C' | 'D',
                          })
                        }
                        className="rounded border border-[#DCD8CB] dark:border-[#255240] bg-white dark:bg-[#15362A] px-2 py-1 text-xs font-bold text-[#174C36] dark:text-[#8BCF36]"
                      >
                        <option value="A">LETRA A</option>
                        <option value="B">LETRA B</option>
                        <option value="C">LETRA C</option>
                        <option value="D">LETRA D</option>
                      </select>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={q.enunciado}
                    onChange={(e) => updateQuestion(idx, { ...q, enunciado: e.target.value })}
                    aria-label={`Enunciado da pergunta ${idx + 1}`}
                    placeholder="Enunciado da pergunta"
                    className={inputClass}
                  />
                  <div className="grid gap-2 md:grid-cols-2">
                    {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                      <div key={letter} className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold w-14 shrink-0 ${
                            q.correta === letter
                              ? 'text-[#174C36] dark:text-[#8BCF36]'
                              : 'text-[#586F64] dark:text-[#9CB4A8]'
                          }`}
                        >
                          LETRA {letter}
                        </span>
                        <input
                          type="text"
                          value={q.alternativas[letter]}
                          onChange={(e) =>
                            updateQuestion(idx, {
                              ...q,
                              alternativas: { ...q.alternativas, [letter]: e.target.value },
                            })
                          }
                          aria-label={`Pergunta ${idx + 1} alternativa ${letter}`}
                          className={inputClass}
                        />
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={q.justificativa}
                    onChange={(e) => updateQuestion(idx, { ...q, justificativa: e.target.value })}
                    placeholder="Justificativa / confirmação factual da resposta"
                    className={inputClass}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
