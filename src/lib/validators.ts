import type {
  AgendeSeForm,
  EpisodeRecord,
  IfrnAssuntoForm,
  PlanoSequenciaForm,
  RespondeRepassaForm,
  ValidationItem,
} from '../types';

export const RESPONDE_OPENING_BASE =
  'ESSE É O RESPONDE OU REPASSA, O PROGRAMA DE PERGUNTAS E RESPOSTAS DO IFRN.';

export const RESPONDE_CLOSING_BASE =
  'ESSA FOI A EDIÇÃO DE HOJE DO RESPONDE OU REPASSA.';

/**
 * Counts only spoken words (ignores production cue lines like [PAUSA: ...] or PAUSA: ... SECONDS).
 */
export function countSpokenWords(scriptText: string): number {
  if (!scriptText) return 0;
  const cleaned = scriptText
    .split('\n')
    .filter((line) => {
      const t = line.trim().toUpperCase();
      if (!t) return false;
      if (/^\[?PAUSA\s*:\s*/.test(t)) return false;
      if (/^---/.test(t) || /^===/.test(t)) return false;
      if (/^\[(BLOCO|PARTE|INSTRUÇÃO|VINHETA|TRILHA|LOCUÇÃO|OBSERVAÇÃO)/.test(t)) return false;
      return true;
    })
    .join(' ')
    .replace(/\/\/+/g, ' ')
    .replace(/\//g, ' ')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ');

  const words = cleaned.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

/**
 * Estimates broadcast reading duration in seconds, including explicit pause cues.
 */
export function estimateDurationSeconds(scriptText: string, wordsPerMinute = 145): number {
  const safeWpm = Math.max(80, Math.min(240, wordsPerMinute || 145));
  const words = countSpokenWords(scriptText);
  let seconds = (words / safeWpm) * 60;

  // Add explicit pause instructions found in the script
  const upper = (scriptText || '').toUpperCase();
  const pauseMatches = upper.matchAll(/PAUSA\s*:\s*(TRÊS|TRES|3|QUATRO|4|CINCO|5|SEIS|6|SETE|7|OITO|8|DEZ|10)\s*SEGUNDO/g);
  for (const m of pauseMatches) {
    const token = m[1];
    if (token === 'TRÊS' || token === 'TRES' || token === '3') seconds += 3;
    else if (token === 'QUATRO' || token === '4') seconds += 4;
    else if (token === 'CINCO' || token === '5') seconds += 5;
    else if (token === 'SEIS' || token === '6') seconds += 6;
    else if (token === 'SETE' || token === '7') seconds += 7;
    else if (token === 'OITO' || token === '8') seconds += 8;
    else if (token === 'DEZ' || token === '10') seconds += 10;
  }

  return Math.round(seconds);
}

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export type DateFreshnessStatus = 'missing' | 'expired' | 'expiring_soon' | 'valid' | 'invalid';

export interface DateFreshnessResult {
  status: DateFreshnessStatus;
  daysDiff?: number;
  label: string;
}

/**
 * Compares a YYYY-MM-DD date string against today (local YYYY-MM-DD) safely without timezone drift.
 */
export function checkDateFreshness(dateIso?: string, nowDate?: Date): DateFreshnessResult {
  if (!dateIso || !dateIso.trim()) {
    return { status: 'missing', label: 'Data não definida' };
  }
  const match = dateIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return { status: 'invalid', label: 'Formato de data inválido' };
  }

  const now = nowDate ?? new Date();
  const targetUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const daysDiff = Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));

  if (daysDiff < 0) {
    return {
      status: 'expired',
      daysDiff,
      label: daysDiff === -1 ? 'Vencida ontem' : `Vencida há ${Math.abs(daysDiff)} dias`,
    };
  }
  if (daysDiff === 0) {
    return { status: 'expiring_soon', daysDiff: 0, label: 'Vence hoje' };
  }
  if (daysDiff <= 3) {
    return {
      status: 'expiring_soon',
      daysDiff,
      label: daysDiff === 1 ? 'Vence amanhã' : `Vence em ${daysDiff} dias`,
    };
  }
  return { status: 'valid', daysDiff, label: `Válida por mais ${daysDiff} dias` };
}

export function formatIsoDatePtBr(dateIso?: string): string {
  if (!dateIso) return '—';
  const m = dateIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return dateIso;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function getSuggestedEditorialWeek(refDate?: Date): { start: string; end: string } {
  const d = refDate ? new Date(refDate) : new Date();
  const day = d.getDay(); // 0 = Sun, 1 = Mon
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMon);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  const fmt = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  return { start: fmt(monday), end: fmt(sunday) };
}

function normalizeText(text: string): string {
  return (text || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasOldStationName(text: string): boolean {
  return /R[AÁ]DIO\s+ROCAL/i.test(text || '');
}

/**
 * Checks whether the spoken lines (excluding production cue lines) are predominantly uppercase.
 */
export function isSpokenTextUppercase(scriptText: string): boolean {
  const spokenLines = (scriptText || '')
    .split('\n')
    .filter((line) => {
      const t = line.trim();
      if (!t) return false;
      if (/^\[?PAUSA\s*:/i.test(t)) return false;
      if (/^\[(NOTA|PRODUÇÃO|OBSERVAÇÃO|TRILHA|VINHETA|FONTE)/i.test(t)) return false;
      return true;
    })
    .join(' ');

  const letters = spokenLines.match(/\p{L}/gu) || [];
  if (letters.length === 0) return false;
  const lowerCount = letters.filter((ch) => ch === ch.toLowerCase() && ch !== ch.toUpperCase()).length;
  return lowerCount / letters.length <= 0.05;
}

const PT_MONTHS = [
  'JANEIRO',
  'FEVEREIRO',
  'MARÇO',
  'ABRIL',
  'MAIO',
  'JUNHO',
  'JULHO',
  'AGOSTO',
  'SETEMBRO',
  'OUTUBRO',
  'NOVEMBRO',
  'DEZEMBRO',
];

const PT_UNITS = [
  'ZERO',
  'UM',
  'DOIS',
  'TRÊS',
  'QUATRO',
  'CINCO',
  'SEIS',
  'SETE',
  'OITO',
  'NOVE',
];

const PT_TEENS = [
  'DEZ',
  'ONZE',
  'DOZE',
  'TREZE',
  'QUATORZE',
  'QUINZE',
  'DEZESSEIS',
  'DEZESSETE',
  'DEZOITO',
  'DEZENOVE',
];

const PT_TENS = [
  '',
  '',
  'VINTE',
  'TRINTA',
  'QUARENTA',
  'CINQUENTA',
  'SESSENTA',
  'SETENTA',
  'OITENTA',
  'NOVENTA',
];

function ptBrIntToWords(n: number): string {
  const safe = Math.floor(n);
  if (safe < 0) return String(safe);
  if (safe === 7) return 'SETE';
  if (safe < 10) return PT_UNITS[safe] || String(safe);
  if (safe < 20) return PT_TEENS[safe - 10] || String(safe);
  if (safe < 100) {
    const ten = Math.floor(safe / 10);
    const unit = safe % 10;
    const unitWord = unit === 7 ? 'SETE' : PT_UNITS[unit];
    return unit === 0 ? PT_TENS[ten] : `${PT_TENS[ten]} E ${unitWord}`;
  }
  if (safe >= 2000 && safe < 2100) {
    const rest = safe - 2000;
    return rest === 0 ? 'DOIS MIL' : `DOIS MIL E ${ptBrIntToWords(rest)}`;
  }
  if (safe >= 1900 && safe < 2000) {
    const rest = safe - 1900;
    return rest === 0 ? 'MIL E NOVECENTOS' : `MIL NOVECENTOS E ${ptBrIntToWords(rest)}`;
  }
  return String(safe);
}

/**
 * Formats YYYY-MM-DD in uppercase Brazilian Portuguese words for radio scripts
 * (e.g. "2027-01-17" -> "DEZESSETE DE JANEIRO DE DOIS MIL E VINTE E SETE.").
 */
export function formatDatePtBrExtenso(dateIso?: string): string {
  if (!dateIso || !dateIso.trim()) {
    return 'A DEFINIR — NECESSÁRIA CONFIRMAÇÃO EDITORIAL.';
  }
  const m = dateIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    return 'A DEFINIR — NECESSÁRIA CONFIRMAÇÃO EDITORIAL.';
  }
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) {
    return 'A DEFINIR — NECESSÁRIA CONFIRMAÇÃO EDITORIAL.';
  }
  const dayWord = day === 1 ? 'PRIMEIRO' : ptBrIntToWords(day);
  return `${dayWord} DE ${PT_MONTHS[monthIdx]} DE ${ptBrIntToWords(year)}.`;
}

/**
 * Renders the exact Section 12 delivery format from the IFRN É o Assunto Master Prompt.
 */
export function formatIfrnAssuntoDelivery(episode: EpisodeRecord): string {
  const form = episode.form as IfrnAssuntoForm;
  const title = (episode.title || form.pauta || 'SEM TÍTULO').trim().toUpperCase();
  const script = (episode.scriptText || '').trim();
  const who = episode.fiveW?.who?.trim() || 'NÃO INFORMADO';
  const what = episode.fiveW?.what?.trim() || 'NÃO INFORMADO';
  const when = episode.fiveW?.when?.trim() || 'NÃO INFORMADO';
  const where = episode.fiveW?.where?.trim() || 'NÃO INFORMADO';
  const why = episode.fiveW?.why?.trim() || 'NÃO INFORMADO';
  const validity = form.dataValidade || episode.validityDate || '';

  return [
    'IFRN É O ASSUNTO',
    '',
    'TÍTULO:',
    title,
    '',
    'TEXTO PARA LOCUÇÃO:',
    script,
    '',
    '5W — ELEMENTOS DA NOTÍCIA',
    '',
    `WHO — QUEM: ${who}`,
    '',
    `WHAT — O QUÊ: ${what}`,
    '',
    `WHEN — QUANDO: ${when}`,
    '',
    `WHERE — ONDE: ${where}`,
    '',
    `WHY — POR QUÊ: ${why}`,
    '',
    'DATA DE VALIDADE:',
    formatDatePtBrExtenso(validity),
  ].join('\n');
}

function stripEmailAndRadioHint(text: string): string {
  // Remove valid e-mail addresses followed by an optional parenthetical radio pronunciation guide
  return (text || '').replace(
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:\s*\([^)]*\))?/g,
    ' '
  );
}

export function validateIfrnAssunto(episode: EpisodeRecord, nowDate?: Date): ValidationItem[] {
  const form = episode.form as IfrnAssuntoForm;
  const items: ValidationItem[] = [];
  const text = (episode.scriptText || '').trim();
  const titleText = (episode.title || '').trim();
  const textWithoutEmails = stripEmailAndRadioHint(text);

  items.push({
    id: 'has_title',
    label: 'Título curto em letras maiúsculas definido',
    passed: titleText.length >= 4 && isSpokenTextUppercase(titleText),
    severity: 'warning',
    message: !titleText
      ? 'Informe um título curto, objetivo e em letras maiúsculas.'
      : isSpokenTextUppercase(titleText)
        ? `Título registrado: ${titleText}`
        : 'O título deve estar integralmente em letras maiúsculas.',
    suggestion: 'Edite o campo TÍTULO acima do texto para locução.',
  });

  items.push({
    id: 'has_script',
    label: 'Roteiro de locução preenchido',
    passed: text.length >= 40,
    severity: 'error',
    message: text.length >= 40 ? 'Texto de locução presente.' : 'Gere ou escreva o roteiro antes de finalizar.',
    suggestion: 'Clique em "Gerar roteiro" ou redija o texto manualmente.',
  });

  const validity = form.dataValidade || episode.validityDate || '';
  const freshness = checkDateFreshness(validity, nowDate);
  items.push({
    id: 'validity_required',
    label: 'Data de validade definida',
    passed: freshness.status === 'valid' || freshness.status === 'expiring_soon' || freshness.status === 'expired',
    severity: 'error',
    message:
      freshness.status === 'missing'
        ? 'A definir — necessária confirmação editorial antes de finalizar.'
        : freshness.status === 'invalid'
          ? 'Formato de data de validade inválido.'
          : `${formatIsoDatePtBr(validity)} — ${formatDatePtBrExtenso(validity)} (${freshness.label}).`,
    suggestion: 'Informe o último dia em que a notícia poderá ir ao ar (não confunda com publicação).',
  });

  if (freshness.status === 'expired') {
    items.push({
      id: 'validity_expired',
      label: 'Notícia dentro do prazo de validade',
      passed: false,
      severity: 'warning',
      message: `Atenção: data de validade vencida (${freshness.label}). Evite veicular sem atualização.`,
      suggestion: 'Confirme se o fato ainda é atual ou ajuste a data de validade.',
    });
  }

  const fiveW = episode.fiveW;
  const fiveWComplete = Boolean(
    fiveW &&
      fiveW.who?.trim() &&
      fiveW.what?.trim() &&
      fiveW.when?.trim() &&
      fiveW.where?.trim() &&
      fiveW.why?.trim()
  );
  items.push({
    id: 'five_w',
    label: 'Bloco 5W completo (Quem, O quê, Quando, Onde, Por quê)',
    passed: fiveWComplete,
    severity: 'error',
    message: fiveWComplete
      ? 'Todos os cinco campos do bloco 5W estão preenchidos.'
      : 'Há campos vazios no bloco 5W. Quando não constar nas fontes, use "NÃO INFORMADO".',
    suggestion: 'Preencha ou revise o bloco 5W na aba lateral.',
  });

  items.push({
    id: 'uppercase',
    label: 'Texto de locução em letras maiúsculas',
    passed: text.length > 0 && isSpokenTextUppercase(text),
    severity: 'warning',
    message:
      text.length > 0 && isSpokenTextUppercase(text)
        ? 'Convenção de letras maiúsculas respeitada.'
        : 'Foram encontradas palavras em minúsculas no texto de locução.',
    suggestion: 'Use o botão "MAIÚSCULAS" para ajustar automaticamente.',
  });

  const hasForbiddenBoletim = /BOLETIM\s+INFORMA/i.test(text);
  items.push({
    id: 'no_boletim_informa',
    label: 'Nome atual do quadro (sem Boletim Informa)',
    passed: !hasForbiddenBoletim,
    severity: 'error',
    message: !hasForbiddenBoletim
      ? 'Nenhuma referência ao nome antigo Boletim Informa no texto falado.'
      : 'Substitua "BOLETIM INFORMA" por "IFRN É O ASSUNTO".',
  });

  items.push({
    id: 'no_rocal',
    label: 'Identificação institucional correta (sem Rádio Rocal)',
    passed: !hasOldStationName(text),
    severity: 'error',
    message: !hasOldStationName(text)
      ? 'Nenhuma menção à antiga denominação.'
      : 'Substitua "Rádio Rocal" por "RÁDIO IFRN" ou "RÁDIO IFRN 95,3 FM".',
  });

  const hasWrongPhonePronunciation = /QUATRO\s+MIL\s+E\s+CINCO/i.test(text);
  const hasRawPhoneDigits = /4005[\s-]?0888/.test(text);
  items.push({
    id: 'phone_pronunciation',
    label: 'Pronúncia correta do telefone institucional (4005-0888)',
    passed: !hasWrongPhonePronunciation && !hasRawPhoneDigits,
    severity: hasWrongPhonePronunciation ? 'error' : 'warning',
    message: hasWrongPhonePronunciation
      ? 'Nunca leia 4005 como "QUATRO MIL E CINCO". Use "QUATRO ZERO ZERO CINCO / ZERO OITO OITO OITO".'
      : hasRawPhoneDigits
        ? 'Prepare o telefone para locução: "QUATRO ZERO ZERO CINCO / ZERO OITO OITO OITO".'
        : 'Nenhuma irregularidade na leitura do telefone institucional.',
  });

  const hasForbiddenPunctuation = /[—–"“”()]/.test(textWithoutEmails);
  items.push({
    id: 'punctuation_notation',
    label: 'Notação de locução limpa (sem travessões, aspas ou parênteses)',
    passed: !hasForbiddenPunctuation,
    severity: 'warning',
    message: !hasForbiddenPunctuation
      ? 'Anotação de pausas limpa (parênteses permitidos apenas para leitura de e-mail).'
      : 'Detectados travessões, aspas ou parênteses fora de leitura de e-mail. Prefira "/" e "//".',
    suggestion: 'Substitua vírgulas por "/", pontos finais por "//" e remova aspas ou travessões.',
  });

  const sanitizedForDigits = textWithoutEmails.replace(/95,3/g, ' ');
  const digitTokens = sanitizedForDigits.match(/\b\d+[hH]?\d*\b/g) || [];
  items.push({
    id: 'digits_in_speech',
    label: 'Números, datas e horários por extenso',
    passed: digitTokens.length === 0,
    severity: 'warning',
    message:
      digitTokens.length === 0
        ? 'Nenhum algarismo solto detectado no texto para locução.'
        : `Algarismo(s) detectado(s) (${digitTokens.slice(0, 4).join(', ')}). Prefira escrever por extenso para locução.`,
    suggestion: 'Use "Checar números por extenso" na revisão com IA.',
  });

  items.push({
    id: 'no_pending_markers',
    label: 'Sem marcações de INFORMAÇÃO PENDENTE no ar',
    passed: !/INFORMAÇÃO PENDENTE|INFORMACAO PENDENTE/i.test(text),
    severity: 'error',
    message: !/INFORMAÇÃO PENDENTE|INFORMACAO PENDENTE/i.test(text)
      ? 'Nenhuma lacuna pendente no texto falado.'
      : 'O roteiro ainda contém "INFORMAÇÃO PENDENTE". Confirme e complete os dados antes de finalizar.',
  });

  return items;
}

export function validateAgendeSe(episode: EpisodeRecord, nowDate?: Date): ValidationItem[] {
  const form = episode.form as AgendeSeForm;
  const items: ValidationItem[] = [];
  const text = (episode.scriptText || '').trim();

  items.push({
    id: 'has_script',
    label: 'Chamada de locução preenchida',
    passed: text.length >= 30,
    severity: 'error',
    message: text.length >= 30 ? 'Roteiro da chamada presente.' : 'Gere ou escreva a chamada antes de finalizar.',
  });

  items.push({
    id: 'activity_name',
    label: 'Nome oficial da atividade informado',
    passed: Boolean(form.nomeOficial?.trim()),
    severity: 'error',
    message: form.nomeOficial?.trim()
      ? `Atividade: ${form.nomeOficial}`
      : 'Informe o nome oficial do evento ou atividade.',
  });

  if (form.dataEventoFimIso || form.dataEventoInicioIso) {
    const refIso = form.dataEventoFimIso || form.dataEventoInicioIso;
    const evFresh = checkDateFreshness(refIso, nowDate);
    if (evFresh.status === 'expired') {
      items.push({
        id: 'event_past',
        label: 'Data do evento atual',
        passed: false,
        severity: 'warning',
        message: `Evento encerrado (${formatIsoDatePtBr(refIso)} — ${evFresh.label}). Não recomende veiculação.`,
      });
    }
  }

  if (form.prazoInscricaoIso) {
    const regFresh = checkDateFreshness(form.prazoInscricaoIso, nowDate);
    if (regFresh.status === 'expired') {
      items.push({
        id: 'reg_closed',
        label: 'Prazo de inscrição em aberto',
        passed: false,
        severity: 'warning',
        message: `Prazo de inscrição encerrado (${formatIsoDatePtBr(form.prazoInscricaoIso)} — ${regFresh.label}).`,
      });
    }
  }

  if (!form.dataLimiteVeiculacao?.trim()) {
    items.push({
      id: 'airdate_notice',
      label: 'Data limite de veiculação editorial',
      passed: false,
      severity: 'warning',
      message: 'Nenhuma data limite de veiculação informada. Defina editorialmente até quando a chamada pode ir ao ar.',
    });
  }

  items.push({
    id: 'no_rocal',
    label: 'Sem denominação antiga (Rádio Rocal)',
    passed: !hasOldStationName(text),
    severity: 'error',
    message: !hasOldStationName(text)
      ? 'Identificação institucional correta.'
      : 'Substitua "Rádio Rocal" por "RÁDIO IFRN 95,3 FM".',
  });

  items.push({
    id: 'no_pending_markers',
    label: 'Sem INFORMAÇÃO PENDENTE no texto falado',
    passed: !/INFORMAÇÃO PENDENTE|INFORMACAO PENDENTE/i.test(text),
    severity: 'error',
    message: !/INFORMAÇÃO PENDENTE|INFORMACAO PENDENTE/i.test(text)
      ? 'Sem pendências em aberto na fala.'
      : 'Há trechos marcados como INFORMAÇÃO PENDENTE no roteiro.',
  });

  items.push({
    id: 'uppercase',
    label: 'Texto em letras maiúsculas',
    passed: text.length > 0 && isSpokenTextUppercase(text),
    severity: 'warning',
    message:
      text.length > 0 && isSpokenTextUppercase(text)
        ? 'Locução em letras maiúsculas.'
        : 'Foram detectadas letras minúsculas no texto de locução.',
  });

  return items;
}

export function validateRespondeOuRepassa(
  episode: EpisodeRecord,
  wordsPerMinute = 145
): ValidationItem[] {
  const form = episode.form as RespondeRepassaForm;
  const text = (episode.scriptText || '').trim();
  const norm = normalizeText(text);
  const items: ValidationItem[] = [];

  // 1. Opening base phrase before theme
  const baseOpenNorm = normalizeText(RESPONDE_OPENING_BASE);
  const openIdx = norm.indexOf(baseOpenNorm);
  const themeNorm = normalizeText(form.tema || '');
  const themeIdx = themeNorm.length >= 3 ? norm.indexOf(themeNorm, Math.max(0, openIdx)) : -1;

  items.push({
    id: 'opening_phrase',
    label: 'Abertura fixa do Responde ou Repassa presente',
    passed: openIdx !== -1,
    severity: 'error',
    message:
      openIdx !== -1
        ? 'Frase-base de abertura encontrada.'
        : `Falta a frase-base obrigatória: "${RESPONDE_OPENING_BASE}"`,
  });

  const hasExplanationBeforeTheme =
    openIdx !== -1 &&
    (themeIdx === -1
      ? true
      : themeIdx - (openIdx + baseOpenNorm.length) >= 25);

  items.push({
    id: 'opening_before_theme',
    label: 'Explicação do quadro antes do tema',
    passed: openIdx !== -1 && hasExplanationBeforeTheme,
    severity: 'error',
    message:
      openIdx !== -1 && hasExplanationBeforeTheme
        ? 'O quadro é apresentado e explicado antes de anunciar o tema.'
        : 'Explique brevemente a dinâmica do quadro (1 a 2 frases) antes de apresentar o tema do episódio.',
  });

  // 2. Exactly two questions & 4 alternatives (A–D) in conference data + script
  const perguntas = form.perguntas;
  const hasTwoStructured = Array.isArray(perguntas) && perguntas.length === 2;
  items.push({
    id: 'two_questions',
    label: 'Exatamente duas perguntas estruturadas',
    passed: hasTwoStructured,
    severity: 'error',
    message: hasTwoStructured
      ? 'Duas perguntas cadastradas (Pergunta 1 fácil e Pergunta 2 mais difícil).'
      : 'O episódio precisa ter exatamente duas perguntas no quadro de conferência.',
  });

  let fourOptionsOk = false;
  let singleAnswerValid = false;
  if (hasTwoStructured && perguntas) {
    fourOptionsOk = perguntas.every(
      (q) =>
        q.enunciado?.trim() &&
        q.alternativas?.A?.trim() &&
        q.alternativas?.B?.trim() &&
        q.alternativas?.C?.trim() &&
        q.alternativas?.D?.trim()
    );
    singleAnswerValid = perguntas.every((q) => {
      if (!['A', 'B', 'C', 'D'].includes(q.correta)) return false;
      const ansText = q.alternativas?.[q.correta]?.trim();
      return Boolean(ansText);
    });
  }

  // Check that Question 1 block (before pause 1) and Question 2 block (between pause 1 and pause 2)
  // each contain LETRA A, B, C, and D exactly once (excluding answer reveals after each pause).
  const pauseSplit = norm.split(/PAUSA\s*:\s*(?:TRES|TRÊS|3|CINCO|5|SEIS|6)\s*SEGUNDOS?/);
  const q1Block = pauseSplit[0] || '';
  const q2Block = pauseSplit[1] || '';
  const countLetraIn = (block: string, letter: string) =>
    (block.match(new RegExp(`\\bLETRA\\s+${letter}\\b`, 'g')) || []).length;
  const q1OptsOk = ['A', 'B', 'C', 'D'].every((l) => countLetraIn(q1Block, l) === 1);
  // In q2Block, the reveal of Q1 may mention "LETRA X" before Q2 starts, so require >= 1 and check scriptOptionsTotal >= 2
  const q2OptsOk = ['A', 'B', 'C', 'D'].every((l) => countLetraIn(q2Block, l) >= 1);
  const scriptOptionsOk = q1OptsOk && q2OptsOk && pauseSplit.length >= 3;

  items.push({
    id: 'four_alternatives',
    label: 'Quatro alternativas (LETRA A a LETRA D) em cada pergunta',
    passed: fourOptionsOk && scriptOptionsOk,
    severity: 'error',
    message:
      fourOptionsOk && scriptOptionsOk
        ? 'Ambas as perguntas apresentam exatamente quatro alternativas (A, B, C e D) no texto e no quadro.'
        : `Verifique as alternativas antes de cada pausa: P1 [${(['A', 'B', 'C', 'D'] as const)
            .map((l) => `${l}:${countLetraIn(q1Block, l)}`)
            .join(' ')}] · P2 [${(['A', 'B', 'C', 'D'] as const)
            .map((l) => `${l}:${countLetraIn(q2Block, l)}`)
            .join(' ')}].`,
  });

  items.push({
    id: 'valid_correct_answer',
    label: 'Uma única resposta correta válida por pergunta',
    passed: singleAnswerValid,
    severity: 'error',
    message: singleAnswerValid
      ? 'Cada pergunta aponta para uma única alternativa existente (A–D).'
      : 'Defina uma resposta correta válida (A, B, C ou D) para cada uma das duas perguntas.',
  });

  // 3. Pauses check
  const pause3Ok = /PAUSA\s*:\s*(TRES|TRÊS|3)\s*SEGUNDOS?/.test(norm);
  const targetP2 = form.pausaPerguntaDois === 6 ? '(SEIS|6)' : '(CINCO|5)';
  const pause2Ok = new RegExp(`PAUSA\\s*:\\s*${targetP2}\\s*SEGUNDOS?`).test(norm);

  items.push({
    id: 'pause_q1',
    label: 'Instrução PAUSA: TRÊS SEGUNDOS na pergunta 1',
    passed: pause3Ok,
    severity: 'error',
    message: pause3Ok
      ? 'Pausa de três segundos presente após as alternativas da pergunta um.'
      : 'Insira a instrução de produção "PAUSA: TRÊS SEGUNDOS" após as alternativas da pergunta um.',
  });

  const expectedP2Label = form.pausaPerguntaDois === 6 ? 'SEIS SEGUNDOS' : 'CINCO SEGUNDOS';
  items.push({
    id: 'pause_q2',
    label: `Instrução PAUSA: ${expectedP2Label} na pergunta 2`,
    passed: pause2Ok,
    severity: 'error',
    message: pause2Ok
      ? `Pausa configurada de ${expectedP2Label.toLowerCase()} presente na pergunta dois.`
      : `Insira a instrução de produção "PAUSA: ${expectedP2Label}" após as alternativas da pergunta dois.`,
  });

  // 4. Closing phrase & return cue
  const closeNorm = normalizeText(RESPONDE_CLOSING_BASE);
  const hasClose = norm.includes(closeNorm);
  items.push({
    id: 'closing_phrase',
    label: 'Frase fixa de encerramento presente',
    passed: hasClose,
    severity: 'error',
    message: hasClose
      ? 'Encerramento fixo encontrado.'
      : `Falta a frase obrigatória: "${RESPONDE_CLOSING_BASE}"`,
  });

  const hasReturnCue =
    norm.includes('VOLTAMOS A PROGRAMACAO DA RADIO IFRN') ||
    norm.includes('DE VOLTA AO ESTUDIO');
  items.push({
    id: 'return_cue',
    label: 'Deixa de retorno à programação ou ao estúdio',
    passed: hasReturnCue,
    severity: 'error',
    message: hasReturnCue
      ? 'Deixa final de retorno presente.'
      : 'Inclua "VOLTAMOS À PROGRAMAÇÃO DA RÁDIO IFRN 95,3 FM." ou "DE VOLTA AO ESTÚDIO." no encerramento.',
  });

  // 5. Duration target: 01:30–02:00 (allow small buffer 75s–135s warning vs strict 90–120)
  const duration = estimateDurationSeconds(text, wordsPerMinute);
  const inTarget = duration >= 85 && duration <= 125;
  items.push({
    id: 'duration_range',
    label: 'Duração estimada entre 01:30 e 02:00',
    passed: inTarget,
    severity: duration < 60 || duration > 145 ? 'error' : 'warning',
    message: `Estimativa atual: ${formatDuration(duration)} (${inTarget ? 'dentro da faixa ideal' : 'fora da faixa de 01:30 a 02:00'}).`,
    suggestion:
      duration < 85
        ? 'Ajuste a duração com IA para ampliar levemente a explicação ou as perguntas.'
        : duration > 125
          ? 'Use "Ajustar duração" para enxugar o texto sem remover alternativas ou pausas.'
          : undefined,
  });

  items.push({
    id: 'no_rocal',
    label: 'Sem menção à antiga Rádio Rocal',
    passed: !hasOldStationName(text),
    severity: 'error',
    message: !hasOldStationName(text)
      ? 'Identificação institucional correta.'
      : 'Remova qualquer menção a "Rádio Rocal".',
  });

  return items;
}

export function validatePlanoSequencia(
  episode: EpisodeRecord,
  wordsPerMinute = 145
): ValidationItem[] {
  const form = episode.form as PlanoSequenciaForm;
  const text = (episode.scriptText || '').trim();
  const items: ValidationItem[] = [];

  // 1. Format selected for Part 1
  const formatOk = form.formatoParte1 === 'filme' || form.formatoParte1 === 'tematico';
  items.push({
    id: 'part1_format',
    label: 'Formato da Parte 1 definido (Filme em destaque ou Episódio temático)',
    passed: formatOk,
    severity: 'error',
    message:
      form.formatoParte1 === 'filme'
        ? 'Formato selecionado: Filme em destaque (resenha / crítica).'
        : 'Formato selecionado: Episódio temático (lista / ranking / análise).',
  });

  // 2. Cinema subject check
  const part1Topic =
    form.formatoParte1 === 'filme' ? form.filmeTitulo?.trim() : form.temaCentral?.trim();
  items.push({
    id: 'part1_topic',
    label: 'Pauta principal de cinema informada',
    passed: Boolean(part1Topic),
    severity: 'error',
    message: part1Topic
      ? `Pauta principal: ${part1Topic}`
      : form.formatoParte1 === 'filme'
        ? 'Informe o título do filme em destaque.'
        : 'Informe o tema ou pergunta central do episódio temático.',
  });

  // 3. Part 2 news roundup mandatory
  const selectedNews = (form.noticias || []).filter((n) => n.selected);
  items.push({
    id: 'part2_news_present',
    label: 'Parte 2 — Giro semanal de notícias incluído',
    passed: selectedNews.length > 0,
    severity: 'error',
    message:
      selectedNews.length > 0
        ? `${selectedNews.length} notícia(s) selecionada(s) para o giro semanal.`
        : 'O giro de notícias da semana é obrigatório e não pode ficar vazio.',
    suggestion: 'Busque notícias da semana ou adicione manualmente notícias fornecidas pela equipe.',
  });

  // 4. Reference week defined
  const weekOk = Boolean(form.semanaInicio?.trim() && form.semanaFim?.trim() && form.semanaInicio <= form.semanaFim);
  items.push({
    id: 'reference_week',
    label: 'Semana de referência definida (data inicial e final)',
    passed: weekOk,
    severity: 'error',
    message: weekOk
      ? `Semana de ${formatIsoDatePtBr(form.semanaInicio)} a ${formatIsoDatePtBr(form.semanaFim)}.`
      : 'Defina corretamente a data inicial e final da semana de referência.',
  });

  // 5. News sources & dates check
  const allNewsHaveSource =
    selectedNews.length > 0 &&
    selectedNews.every((n) => Boolean(n.fonteNome?.trim() || n.fonteUrl?.trim()));
  items.push({
    id: 'news_sources',
    label: 'Todas as notícias selecionadas possuem fonte identificada',
    passed: allNewsHaveSource,
    severity: 'error',
    message:
      selectedNews.length === 0
        ? 'Nenhuma notícia selecionada ainda para conferir fontes.'
        : allNewsHaveSource
          ? 'Cada notícia selecionada está vinculada a uma fonte verificável ou material da equipe.'
          : 'Há notícias selecionadas sem fonte identificada.',
  });

  const newsMissingDates = selectedNews.filter((n) => !n.dataPublicacao?.trim());
  if (selectedNews.length > 0 && newsMissingDates.length > 0) {
    items.push({
      id: 'news_dates',
      label: 'Datas de publicação registradas no giro',
      passed: false,
      severity: 'warning',
      message: `${newsMissingDates.length} notícia(s) sem data de publicação preenchida. Confira para não confundir com notícia antiga.`,
    });
  }

  // 6. Duration 5–6 min (270–390s target window; warn outside 300–360)
  const duration = estimateDurationSeconds(text, wordsPerMinute);
  const inIdeal = duration >= 285 && duration <= 375;
  items.push({
    id: 'duration_total',
    label: 'Duração estimada próxima de 05:00 a 06:00',
    passed: inIdeal,
    severity: duration > 400 ? 'warning' : 'warning',
    message: `Duração estimada: ${formatDuration(duration)} (${
      duration > 375
        ? `excede o alvo em ${formatDuration(duration - 360)} — revise cortes sugeridos`
        : duration < 285
          ? `abaixo do alvo de cinco minutos`
          : 'dentro da faixa de 05:00 a 06:00'
    }).`,
  });

  items.push({
    id: 'has_script',
    label: 'Roteiro dividido em duas partes gerado',
    passed: text.length >= 100,
    severity: 'error',
    message:
      text.length >= 100
        ? 'Roteiro presente para revisão.'
        : 'Gere ou redija o roteiro completo do Plano Sequência.',
  });

  items.push({
    id: 'no_rocal',
    label: 'Identificação institucional correta (sem Rádio Rocal)',
    passed: !hasOldStationName(text),
    severity: 'error',
    message: !hasOldStationName(text)
      ? 'Nenhuma menção à antiga denominação.'
      : 'Substitua "Rádio Rocal" por "RÁDIO IFRN 95,3 FM".',
  });

  return items;
}

export function validateEpisode(
  episode: EpisodeRecord,
  wordsPerMinute = 145,
  nowDate?: Date
): ValidationItem[] {
  switch (episode.programId) {
    case 'ifrn_assunto':
      return validateIfrnAssunto(episode, nowDate);
    case 'agende_se':
      return validateAgendeSe(episode, nowDate);
    case 'responde_repassa':
      return validateRespondeOuRepassa(episode, wordsPerMinute);
    case 'plano_sequencia':
      return validatePlanoSequencia(episode, wordsPerMinute);
  }
}

export function canFinalizeEpisode(validations: ValidationItem[]): boolean {
  return validations.every((v) => v.severity !== 'error' || v.passed);
}
