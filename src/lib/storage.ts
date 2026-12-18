import type { AppSettings, EpisodeRecord, ProgramId } from '../types';
import { getSuggestedEditorialWeek } from './validators';

const EPISODES_STORAGE_KEY = 'radio_ifrn_episodes_v1';
const SETTINGS_STORAGE_KEY = 'radio_ifrn_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  wordsPerMinute: 145,
  defaultAgendeSeOpening: '',
  defaultAgendeSeClosing: '',
  defaultPlanoSequenciaOpening:
    'VOCÊ ESTÁ OUVINDO O PLANO SEQUÊNCIA / O PROGRAMA DE CINEMA DA RÁDIO IFRN NOVENTA E CINCO VÍRGULA TRÊS FM //',
  defaultPlanoSequenciaClosing:
    'ESSE FOI O PLANO SEQUÊNCIA DE HOJE // A GENTE SE ENCONTRA NA PRÓXIMA EDIÇÃO / AQUI NA RÁDIO IFRN NOVENTA E CINCO VÍRGULA TRÊS FM //',
};

function createSeedEpisodes(): EpisodeRecord[] {
  const now = new Date();
  const plusDaysIso = (days: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const isoNow = now.toISOString();
  const week = getSuggestedEditorialWeek(now);

  return [
    {
      id: 'seed-ifrn-assunto-1',
      programId: 'ifrn_assunto',
      title: '[EXEMPLO DE TESTE] EDITAL FICTÍCIO DE MONITORIA',
      themeOrSubject: '[EXEMPLO DE TESTE] Seleção fictícia de monitoria de matemática',
      status: 'em_revisao',
      createdAt: isoNow,
      updatedAt: isoNow,
      isTestSample: true,
      validityDate: plusDaysIso(10),
      sources: [
        {
          id: 'src-seed-1',
          type: 'text',
          title: 'Texto de teste — Edital fictício 000/2026',
          addedAt: isoNow,
          sourceNature: 'equipe',
          status: 'PROCESSADA',
          extractedText:
            'CONTEÚDO FICTÍCIO APENAS PARA TESTE DO SISTEMA. O Campus Exemplo do IFRN publica edital fictício para duas vagas de monitoria voluntária de matemática, com inscrições de primeiro a dez de fevereiro de dois mil e vinte e sete pelo SUAP. Público: estudantes regularmente matriculados no ensino médio integrado. Setor responsável: Coordenação Acadêmica Fictícia.',
          summary: 'Edital fictício de teste com duas vagas de monitoria voluntária de matemática.',
          selectedForGeneration: true,
        },
      ],
      factSheet: {
        extractedAt: isoNow,
        fields: [
          {
            id: 'f-1',
            key: 'what',
            label: 'O quê',
            value: 'Duas vagas de monitoria voluntária de matemática (dado fictício de teste)',
            sourceId: 'src-seed-1',
            sourceTitle: 'Texto de teste — Edital fictício 000/2026',
            confirmed: true,
            category: 'bolsa',
          },
          {
            id: 'f-2',
            key: 'where',
            label: 'Onde / Campus',
            value: 'Campus Exemplo — inscrições pelo SUAP',
            sourceId: 'src-seed-1',
            sourceTitle: 'Texto de teste — Edital fictício 000/2026',
            confirmed: true,
            category: 'fato',
          },
        ],
        divergences: [],
        datesSummary: {
          registrationEnd: plusDaysIso(10),
        },
        missingCritical: ['Confirmar se há ajuda de custo ou bolsa remunerada (não consta no texto de teste).'],
      },
      form: {
        pauta: '[EXEMPLO DE TESTE] Seleção fictícia de monitoria de matemática',
        oQue: 'Abertura de duas vagas de monitoria voluntária de matemática para apoio aos estudantes.',
        quem: 'Coordenação Acadêmica Fictícia do Campus Exemplo.',
        quando: 'Inscrições fictícias abertas por dez dias.',
        onde: 'Campus Exemplo, com inscrição pelo SUAP.',
        porQue: 'Fortalecer a aprendizagem e o acompanhamento entre estudantes.',
        informacoesComplementares: 'Registro fictício criado exclusivamente para teste do aplicativo.',
        dataValidade: plusDaysIso(10),
        isBolsa: true,
        bolsaCampus: 'Campus Exemplo (Teste)',
        bolsaSetor: 'Coordenação Acadêmica Fictícia',
        bolsaPublico: 'Estudantes matriculados no ensino médio integrado',
        bolsaRequisitos: 'Não informado no texto de teste',
        bolsaVagas: '2 vagas',
        bolsaValor: 'Voluntária (sem bolsa)',
        bolsaDuracao: '',
        bolsaDocumentos: '',
        bolsaPeriodoInscricao: 'Até a data de validade de teste',
        bolsaFormaInscricao: 'Pelo SUAP',
        bolsaEtapas: '',
        bolsaCanais: 'suap.ifrn.edu.br',
      },
      scriptText: `ESTÁ ABERTA / NO CAMPUS EXEMPLO DO IFRN / A SELEÇÃO FICTÍCIA PARA DUAS VAGAS DE MONITORIA VOLUNTÁRIA DE MATEMÁTICA //

A INICIATIVA É DA COORDENAÇÃO ACADÊMICA FICTÍCIA / E TEM COMO OBJETIVO APOIAR ESTUDANTES NA APRENDIZAGEM DA DISCIPLINA //

PODEM SE INSCREVER ESTUDANTES REGULARMENTE MATRICULADOS NO ENSINO MÉDIO INTEGRADO // AS INSCRIÇÕES DEVEM SER FEITAS PELO SUAP //

PARA MAIS INFORMAÇÕES / ACESSE SUAP PONTO IFRN PONTO EDU PONTO BR //`,
      fiveW: {
        who: 'Coordenação Acadêmica Fictícia e estudantes do ensino médio integrado do Campus Exemplo.',
        what: 'Seleção fictícia de duas vagas de monitoria voluntária de matemática.',
        when: 'Período fictício de dez dias (exemplo de teste).',
        where: 'Campus Exemplo do IFRN e plataforma SUAP.',
        why: 'Fortalecer o acompanhamento acadêmico e a aprendizagem de matemática.',
      },
      pendingItems: ['Dados fictícios apenas para demonstração do módulo.'],
      consultedSources: [
        {
          sourceId: 'src-seed-1',
          title: 'Texto de teste — Edital fictício 000/2026',
          supportedInfo: 'Vagas, público elegível, campus e forma de inscrição pelo SUAP.',
          nature: 'Material da equipe (teste)',
        },
      ],
      aiOriginNotice: 'Exemplo inicial pré-carregado apenas para teste da interface.',
    },
    {
      id: 'seed-responde-1',
      programId: 'responde_repassa',
      title: '[EXEMPLO DE TESTE] HISTÓRIA DO RÁDIO NO BRASIL',
      themeOrSubject: 'História do rádio no Brasil',
      status: 'rascunho',
      createdAt: isoNow,
      updatedAt: isoNow,
      isTestSample: true,
      sources: [],
      factSheet: { fields: [], divergences: [] },
      form: {
        tema: 'História do rádio no Brasil',
        areaCategoria: 'Comunicação e História',
        pausaPerguntaDois: 5,
        deixaFinal: 'VOLTAMOS À PROGRAMAÇÃO DA RÁDIO IFRN 95,3 FM.',
        observacoes: 'Exemplo fictício de demonstração para testar as validações rígidas.',
        perguntas: [
          {
            enunciado: 'EM QUE DÉCADA ACONTECEU A PRIMEIRA TRANSMISSÃO OFICIAL DE RÁDIO NO BRASIL?',
            alternativas: {
              A: 'DÉCADA DE MIL NOVECENTOS E VINTE',
              B: 'DÉCADA DE MIL NOVECENTOS E CINQUENTA',
              C: 'DÉCADA DE MIL NOVECENTOS E SESSENTA',
              D: 'DÉCADA DE MIL NOVECENTOS E OITENTA',
            },
            correta: 'A',
            justificativa: 'A primeira transmissão oficial no Brasil ocorreu em setembro de 1922, durante as comemorações do Centenário da Independência.',
            fonte: 'Conhecimento histórico consolidado (confirmar em fonte oficial antes de ir ao ar).',
          },
          {
            enunciado: 'QUAL FOI O NOME DA PRIMEIRA EMISSORA DE RÁDIO FUNDADA NO BRASIL, EM MIL NOVECENTOS E VINTE E TRÊS?',
            alternativas: {
              A: 'RÁDIO NACIONAL',
              B: 'RÁDIO SOCIEDADE DO RIO DE JANEIRO',
              C: 'RÁDIO TUPI',
              D: 'RÁDIO BANDEIRANTES',
            },
            correta: 'B',
            justificativa: 'Fundada por Edgard Roquette-Pinto e Henry Morize em 1923, no Rio de Janeiro.',
            fonte: 'Conhecimento histórico consolidado (confirmar em fonte oficial antes de ir ao ar).',
          },
        ],
      },
      scriptText: `ESSE É O RESPONDE OU REPASSA, O PROGRAMA DE PERGUNTAS E RESPOSTAS DO IFRN.

AQUI / VOCÊ TESTA SEUS CONHECIMENTOS COM DUAS PERGUNTAS DE MÚLTIPLA ESCOLHA // PENSE RÁPIDO / ESCOLHA SUA ALTERNATIVA / E DESCUBRA A RESPOSTA COM A GENTE //

HOJE O NOSSO TEMA É / HISTÓRIA DO RÁDIO NO BRASIL // VAMOS PARA A PRIMEIRA PERGUNTA / MAIS FÁCIL //

EM QUE DÉCADA ACONTECEU A PRIMEIRA TRANSMISSÃO OFICIAL DE RÁDIO NO BRASIL /

LETRA A / DÉCADA DE MIL NOVECENTOS E VINTE //
LETRA B / DÉCADA DE MIL NOVECENTOS E CINQUENTA //
LETRA C / DÉCADA DE MIL NOVECENTOS E SESSENTA //
LETRA D / DÉCADA DE MIL NOVECENTOS E OITENTA //

PAUSA: TRÊS SEGUNDOS

A RESPOSTA CORRETA É A LETRA A / DÉCADA DE MIL NOVECENTOS E VINTE // A PRIMEIRA TRANSMISSÃO OFICIAL ACONTECEU EM SETEMBRO DE MIL NOVECENTOS E VINTE E DOIS //

AGORA / UM DESAFIO UM POUCO MAIOR // VAMOS PARA A SEGUNDA PERGUNTA //

QUAL FOI O NOME DA PRIMEIRA EMISSORA DE RÁDIO FUNDADA NO BRASIL / EM MIL NOVECENTOS E VINTE E TRÊS /

LETRA A / RÁDIO NACIONAL //
LETRA B / RÁDIO SOCIEDADE DO RIO DE JANEIRO //
LETRA C / RÁDIO TUPI //
LETRA D / RÁDIO BANDEIRANTES //

PAUSA: CINCO SEGUNDOS

QUEM RESPONDEU LETRA B ACERTOU // RÁDIO SOCIEDADE DO RIO DE JANEIRO / FUNDADA POR EDGARD ROQUETTE PINTO E HENRY MORIZE //

ESSA FOI A EDIÇÃO DE HOJE DO RESPONDE OU REPASSA.
VOLTAMOS À PROGRAMAÇÃO DA RÁDIO IFRN 95,3 FM.`,
      pendingItems: ['Conferir fonte bibliográfica antes da veiculação definitiva.'],
      consultedSources: [],
      quizConference: {
        perguntas: [
          {
            enunciado: 'EM QUE DÉCADA ACONTECEU A PRIMEIRA TRANSMISSÃO OFICIAL DE RÁDIO NO BRASIL?',
            alternativas: {
              A: 'DÉCADA DE MIL NOVECENTOS E VINTE',
              B: 'DÉCADA DE MIL NOVECENTOS E CINQUENTA',
              C: 'DÉCADA DE MIL NOVECENTOS E SESSENTA',
              D: 'DÉCADA DE MIL NOVECENTOS E OITENTA',
            },
            correta: 'A',
            justificativa: 'Primeira transmissão oficial no Brasil em setembro de 1922.',
          },
          {
            enunciado: 'QUAL FOI O NOME DA PRIMEIRA EMISSORA DE RÁDIO FUNDADA NO BRASIL, EM MIL NOVECENTOS E VINTE E TRÊS?',
            alternativas: {
              A: 'RÁDIO NACIONAL',
              B: 'RÁDIO SOCIEDADE DO RIO DE JANEIRO',
              C: 'RÁDIO TUPI',
              D: 'RÁDIO BANDEIRANTES',
            },
            correta: 'B',
            justificativa: 'Fundada em 1923 por Roquette-Pinto e Henry Morize.',
          },
        ],
      },
      aiOriginNotice: 'Exemplo inicial pré-carregado apenas para teste da validação.',
    },
    {
      id: 'seed-plano-1',
      programId: 'plano_sequencia',
      title: '[EXEMPLO DE TESTE] RASCUNHO DE PLANO SEQUÊNCIA — TEMÁTICO',
      themeOrSubject: 'Cinco filmes para entender a montagem cinematográfica',
      status: 'rascunho',
      createdAt: isoNow,
      updatedAt: isoNow,
      isTestSample: true,
      sources: [],
      factSheet: { fields: [], divergences: [] },
      form: {
        formatoParte1: 'tematico',
        filmeTitulo: '',
        filmeAno: '',
        filmeDirecao: '',
        filmePais: '',
        filmeGenero: '',
        filmeDuracao: '',
        filmeElenco: '',
        filmeSinopse: '',
        filmeAspectos: '',
        filmeOpiniaoCritica: '',
        filmeRecomendacao: '',
        filmeSpoilers: 'sem_spoilers',
        temaCentral: '[EXEMPLO DE TESTE] Linguagem da montagem no cinema',
        temaRecorte: 'Análise temática (seleção editorial de demonstração)',
        temaFormato: 'analise',
        temaQuantidadeItens: '3',
        temaCriterios: 'Critério editorial de teste: relevância didática para estudantes de audiovisual.',
        temaObras: 'Defina aqui os filmes escolhidos pela equipe antes de gerar.',
        temaArgumentos: 'Explicar o que é montagem paralela, corte rápido e plano-sequência em linguagem de rádio.',
        semanaInicio: week.start,
        semanaFim: week.end,
        noticias: [],
        giroOrigemResumo: 'vazio',
        aberturaEditavel: DEFAULT_SETTINGS.defaultPlanoSequenciaOpening,
        transicaoEditavel:
          'AGORA / DEPOIS DO NOSSO PAPO PRINCIPAL / É HORA DO GIRO DE NOTÍCIAS DA SEMANA NO MUNDO DO CINEMA //',
        encerramentoEditavel: DEFAULT_SETTINGS.defaultPlanoSequenciaClosing,
        tempoParte1Segundos: 210,
        tempoParte2Segundos: 120,
      },
      scriptText: '',
      pendingItems: ['Use "Buscar notícias da semana" ou adicione notícias fornecidas pela equipe para completar a Parte 2 obrigatória.'],
      consultedSources: [],
      aiOriginNotice: 'Rascunho de teste demonstrando a estrutura em duas partes do Plano Sequência.',
    },
  ];
}

export function loadEpisodes(): EpisodeRecord[] {
  try {
    const raw = window.localStorage.getItem(EPISODES_STORAGE_KEY);
    if (!raw) {
      const seeds = createSeedEpisodes();
      saveEpisodes(seeds);
      return seeds;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createSeedEpisodes();
    return parsed as EpisodeRecord[];
  } catch {
    return createSeedEpisodes();
  }
}

export function saveEpisodes(episodes: EpisodeRecord[]): void {
  try {
    window.localStorage.setItem(EPISODES_STORAGE_KEY, JSON.stringify(episodes));
  } catch (err) {
    console.error('Erro ao salvar roteiros no armazenamento local:', err);
  }
}

export function upsertEpisode(episode: EpisodeRecord): EpisodeRecord[] {
  const list = loadEpisodes();
  const nowIso = new Date().toISOString();
  const updatedRecord: EpisodeRecord = {
    ...episode,
    updatedAt: nowIso,
  };
  const idx = list.findIndex((item) => item.id === episode.id);
  const next =
    idx >= 0
      ? [...list.slice(0, idx), updatedRecord, ...list.slice(idx + 1)]
      : [updatedRecord, ...list];
  saveEpisodes(next);
  return next;
}

export function deleteEpisode(id: string): EpisodeRecord[] {
  const next = loadEpisodes().filter((item) => item.id !== id);
  saveEpisodes(next);
  return next;
}

export function duplicateEpisode(
  source: EpisodeRecord,
  includeSources: boolean
): { created: EpisodeRecord; list: EpisodeRecord[] } {
  const nowIso = new Date().toISOString();
  const newId = `ep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const copy: EpisodeRecord = {
    ...JSON.parse(JSON.stringify(source)),
    id: newId,
    title: `${source.title} (Cópia)`,
    status: 'rascunho',
    createdAt: nowIso,
    updatedAt: nowIso,
    sources: includeSources ? JSON.parse(JSON.stringify(source.sources)) : [],
    consultedSources: includeSources ? JSON.parse(JSON.stringify(source.consultedSources)) : [],
    factSheet: includeSources
      ? JSON.parse(JSON.stringify(source.factSheet))
      : { fields: [], divergences: [] },
  };
  const list = [copy, ...loadEpisodes()];
  saveEpisodes(list);
  return { created: copy, list };
}

export function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Erro ao salvar configurações:', err);
  }
}

export function createEmptyEpisode(programId: ProgramId, settings: AppSettings): EpisodeRecord {
  const nowIso = new Date().toISOString();
  const id = `ep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const week = getSuggestedEditorialWeek();

  const base = {
    id,
    programId,
    title: '',
    themeOrSubject: '',
    status: 'rascunho' as const,
    createdAt: nowIso,
    updatedAt: nowIso,
    sources: [],
    factSheet: { fields: [], divergences: [] },
    scriptText: '',
    pendingItems: [],
    consultedSources: [],
  };

  switch (programId) {
    case 'ifrn_assunto':
      return {
        ...base,
        form: {
          pauta: '',
          oQue: '',
          quem: '',
          quando: '',
          onde: '',
          porQue: '',
          informacoesComplementares: '',
          dataValidade: '',
          isBolsa: false,
        },
        fiveW: { who: '', what: '', when: '', where: '', why: '' },
      };
    case 'agende_se':
      return {
        ...base,
        form: {
          nomeOficial: '',
          descricao: '',
          dataOuPeriodo: '',
          dataEventoInicioIso: '',
          dataEventoFimIso: '',
          horario: '',
          local: '',
          formato: 'nao_informado',
          publicoAlvo: '',
          organizacao: '',
          prazoInscricao: '',
          prazoInscricaoIso: '',
          formaInscricao: '',
          linkOficial: '',
          gratuidadeOuValor: '',
          doacaoContrapartida: '',
          certificado: '',
          contatoAdicional: '',
          dataLimiteVeiculacao: '',
          aberturaPersonalizada: settings.defaultAgendeSeOpening || '',
          encerramentoPersonalizado: settings.defaultAgendeSeClosing || '',
        },
        serviceBoard: [],
      };
    case 'responde_repassa':
      return {
        ...base,
        form: {
          tema: '',
          areaCategoria: '',
          pausaPerguntaDois: 5,
          deixaFinal: 'VOLTAMOS À PROGRAMAÇÃO DA RÁDIO IFRN 95,3 FM.',
          observacoes: '',
        },
      };
    case 'plano_sequencia':
      return {
        ...base,
        form: {
          formatoParte1: 'filme',
          filmeTitulo: '',
          filmeAno: '',
          filmeDirecao: '',
          filmePais: '',
          filmeGenero: '',
          filmeDuracao: '',
          filmeElenco: '',
          filmeSinopse: '',
          filmeAspectos: '',
          filmeOpiniaoCritica: '',
          filmeRecomendacao: '',
          filmeSpoilers: 'sem_spoilers',
          temaCentral: '',
          temaRecorte: '',
          temaFormato: 'lista',
          temaQuantidadeItens: '5',
          temaCriterios: '',
          temaObras: '',
          temaArgumentos: '',
          semanaInicio: week.start,
          semanaFim: week.end,
          noticias: [],
          giroOrigemResumo: 'vazio',
          aberturaEditavel: settings.defaultPlanoSequenciaOpening,
          transicaoEditavel:
            'AGORA / DEPOIS DO NOSSO CONTEÚDO PRINCIPAL / VAMOS PARA O GIRO DE NOTÍCIAS DA SEMANA NO MUNDO DO CINEMA //',
          encerramentoEditavel: settings.defaultPlanoSequenciaClosing,
          tempoParte1Segundos: 210,
          tempoParte2Segundos: 120,
        },
      };
  }
}

export function exportWorkspaceJson(): string {
  const payload = {
    app: 'Gerador de Roteiros — Rádio IFRN 95,3 FM',
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    episodes: loadEpisodes(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importWorkspaceJson(rawJson: string): { count: number } {
  const parsed = JSON.parse(rawJson);
  if (!parsed || !Array.isArray(parsed.episodes)) {
    throw new Error('Arquivo de backup inválido.');
  }
  saveEpisodes(parsed.episodes as EpisodeRecord[]);
  if (parsed.settings && typeof parsed.settings === 'object') {
    saveSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
  }
  return { count: parsed.episodes.length };
}
