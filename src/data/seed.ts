import type { AppState, Question, StudyTopic } from '../types';
import { getLocalISOString } from '../utils/dates';

const SEED_TIMESTAMP = '2026-01-10T09:00:00-03:00';

export const DEFAULT_TOPICS: StudyTopic[] = [
  {
    id: 'topic_const',
    name: 'Direito Constitucional',
    category: 'Direito',
    active: true,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'topic_adm',
    name: 'Direito Administrativo',
    category: 'Direito',
    active: true,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'topic_port',
    name: 'Língua Portuguesa',
    category: 'Básicas',
    active: true,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'topic_rlm',
    name: 'Raciocínio Lógico',
    category: 'Exatas',
    active: true,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'topic_info',
    name: 'Informática e Segurança',
    category: 'Tecnologia',
    active: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'topic_afo',
    name: 'Administração Financeira e Orçamentária',
    category: 'Gestão Pública',
    active: false,
    createdAt: SEED_TIMESTAMP,
  },
];

export const SEED_QUESTIONS: Question[] = [
  {
    id: 'seed_q01',
    subject: 'Direito Constitucional',
    topic: 'Direitos e Garantias Fundamentais',
    board: 'FGV',
    year: 2025,
    format: 'multipla_escolha',
    statement:
      'Segundo a Constituição Federal de 1988, a casa é asilo inviolável do indivíduo, ninguém nela podendo penetrar sem consentimento do morador, SALVO em caso de:',
    options: [
      'Determinação judicial, em qualquer horário do dia ou da noite.',
      'Flagrante delito ou desastre, ou para prestar socorro, ou, durante o dia, por determinação judicial.',
      'Requisição de autoridade policial para fins de investigação preliminar, durante o dia.',
      'Ordem escrita de Comissão Parlamentar de Inquérito, durante o período diurno.',
      'Suspeita fundada de crime permanente, mediante autorização administrativa da delegacia.',
    ],
    correctIndex: 1,
    explanation:
      'Art. 5º, XI, da CF/88: a entrada sem consentimento só ocorre em flagrante delito, desastre, para prestar socorro (a qualquer hora) ou, durante o dia, por determinação judicial (reserva de jurisdição).',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q02',
    subject: 'Direito Constitucional',
    topic: 'Remédios Constitucionais',
    board: 'Cebraspe',
    year: 2025,
    format: 'certo_errado',
    statement:
      'Julgue o item: O habeas data é o remédio constitucional cabível para assegurar o conhecimento de informações relativas à pessoa do impetrante constantes de registros ou bancos de dados de entidades governamentais ou de caráter público, bem como para a retificação de dados.',
    options: ['Certo', 'Errado'],
    correctIndex: 0,
    explanation:
      'Correto. Conforme o art. 5º, LXXII, da CF/88, o habeas data destina-se ao acesso e à retificação de dados personalíssimos em bancos públicos ou de caráter público.',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q03',
    subject: 'Direito Administrativo',
    topic: 'Princípios da Administração Pública',
    board: 'FCC',
    year: 2024,
    format: 'multipla_escolha',
    statement:
      'O princípio constitucional que veda a promoção pessoal de autoridades ou servidores públicos em publicidade de atos, programas, obras e campanhas dos órgãos públicos é o princípio da:',
    options: [
      'Eficiência.',
      'Autotutela.',
      'Impessoalidade.',
      'Continuidade do serviço público.',
      'Especialidade.',
    ],
    correctIndex: 2,
    explanation:
      'Art. 37, § 1º, da CF/88: a publicidade oficial deve ter caráter educativo, informativo ou de orientação social, dela não podendo constar nomes, símbolos ou imagens que caracterizem promoção pessoal — expressão direta da impessoalidade.',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q04',
    subject: 'Direito Administrativo',
    topic: 'Atos Administrativos',
    board: 'Cebraspe',
    year: 2025,
    format: 'certo_errado',
    statement:
      'Julgue o item: A Administração Pública pode anular seus próprios atos quando eivados de vícios que os tornam ilegais, e revogá-los por motivo de conveniência ou oportunidade, respeitados os direitos adquiridos.',
    options: ['Certo', 'Errado'],
    correctIndex: 0,
    explanation:
      'Correto. Trata-se do enunciado da Súmula 473 do STF e do art. 53 da Lei nº 9.784/1999, que consagram o princípio da autotutela administrativa.',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q05',
    subject: 'Língua Portuguesa',
    topic: 'Crase e Regência',
    board: 'FGV',
    year: 2025,
    format: 'multipla_escolha',
    statement:
      'Assinale a alternativa em que o emprego do acento indicativo de crase está integralmente de acordo com a norma-padrão:',
    options: [
      'O parecer foi encaminhado à todos os departamentos interessados.',
      'A comissão passou à analisar os recursos protocolados no prazo.',
      'Os candidatos chegaram à sede do tribunal às oito horas.',
      'O edital faz referência à uma resolução publicada no ano anterior.',
      'O servidor ficou frente à frente com o relator do processo.',
    ],
    correctIndex: 2,
    explanation:
      'Na alternativa C, "chegar a" exige preposição + artigo "a" antes de "sede" (à sede) e ocorre crase obrigatória antes de horas exatas (às oito horas). Não há crase antes de pronomes indefinidos masculinos, verbos, artigo indefinido "uma" ou palavras repetidas.',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q06',
    subject: 'Língua Portuguesa',
    topic: 'Concordância Verbal',
    board: 'Vunesp',
    year: 2024,
    format: 'multipla_escolha',
    statement:
      'Assinale a frase correta quanto à concordância verbal segundo a norma culta:',
    options: [
      'Fazem dois anos que o último certame foi homologado.',
      'Houveram diversas alterações no cronograma oficial.',
      'Aluga-se salas comerciais próximas ao centro administrativo.',
      'Existiam pendências documentais na etapa de heteroidentificação.',
      'Tratam-se de diretrizes essenciais para o planejamento anual.',
    ],
    correctIndex: 3,
    explanation:
      'O verbo "existir" é pessoal e concorda com o sujeito "pendências documentais" (Existiam). Já "fazer" (tempo decorrido) e "haver" (sentido de existir) são impessoais; "alugam-se salas" tem sujeito plural; "trata-se de" tem índice de indeterminação e fica no singular.',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q07',
    subject: 'Raciocínio Lógico',
    topic: 'Equivalências Lógicas',
    board: 'FGV',
    year: 2025,
    format: 'multipla_escolha',
    statement:
      'A negação lógica da proposição "Todos os aprovados estudaram legislação e fizeram simulados" é equivalente a:',
    options: [
      'Nenhum aprovado estudou legislação nem fez simulados.',
      'Algum aprovado não estudou legislação ou não fez simulados.',
      'Todos os aprovados não estudaram legislação ou não fizeram simulados.',
      'Algum aprovado estudou legislação e não fez simulados.',
      'Se um candidato foi aprovado, então ele não fez simulados.',
    ],
    correctIndex: 1,
    explanation:
      'A negação de "Todo A é (P e Q)" é "Existe ao menos um A que não é (P e Q)". Aplicando De Morgan em ~(P ^ Q), obtém-se (~P v ~Q): "Algum aprovado não estudou legislação ou não fez simulados".',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q08',
    subject: 'Raciocínio Lógico',
    topic: 'Proposições Condicionais',
    board: 'Cebraspe',
    year: 2024,
    format: 'certo_errado',
    statement:
      'Julgue o item: A proposição condicional "Se o candidato revisa diariamente, então sua retenção aumenta" é logicamente equivalente a "Se a retenção do candidato não aumenta, então ele não revisa diariamente".',
    options: ['Certo', 'Errado'],
    correctIndex: 0,
    explanation:
      'Correto. A contrapositiva (~Q -> ~P) é sempre logicamente equivalente à condicional original (P -> Q).',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q09',
    subject: 'Direito Constitucional',
    topic: 'Organização do Estado',
    board: 'Cesgranrio',
    year: 2025,
    format: 'multipla_escolha',
    statement:
      'Nos termos da Constituição Federal, a organização político-administrativa da República Federativa do Brasil compreende:',
    options: [
      'A União, os Estados e o Distrito Federal, subordinados os Municípios aos respectivos Estados.',
      'A União, os Estados, o Distrito Federal e os Municípios, todos autônomos.',
      'A União, os Estados, os Territórios Federais soberanos e os Municípios.',
      'Apenas a União e os Estados-membros, sendo o Distrito Federal uma autarquia federal.',
      'A União soberana e os demais entes sem autonomia legislativa própria.',
    ],
    correctIndex: 1,
    explanation:
      'Art. 18 da CF/88: compreende a União, os Estados, o Distrito Federal e os Municípios, todos autônomos (não há hierarquia entre eles; apenas a República Federativa do Brasil possui soberania).',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q10',
    subject: 'Direito Administrativo',
    topic: 'Licitações (Lei 14.133/2021)',
    board: 'FGV',
    year: 2025,
    format: 'multipla_escolha',
    statement:
      'De acordo com a Lei nº 14.133/2021 (Nova Lei de Licitações e Contratos), assinale a alternativa que NÃO corresponde a uma modalidade de licitação prevista expressamente no art. 28:',
    options: [
      'Pregão.',
      'Concorrência.',
      'Diálogo competitivo.',
      'Tomada de preços.',
      'Leilão.',
    ],
    correctIndex: 3,
    explanation:
      'A Lei nº 14.133/2021 extinguiu as modalidades "tomada de preços" e "convite". As modalidades atuais do art. 28 são: pregão, concorrência, concurso, leilão e diálogo competitivo.',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q11',
    subject: 'Informática e Segurança',
    topic: 'Segurança da Informação',
    board: 'Cesgranrio',
    year: 2025,
    format: 'multipla_escolha',
    statement:
      'O ataque cibernético que sequestra dados do usuário por meio de criptografia e exige pagamento de resgate para fornecer a chave de descriptografia é conhecido como:',
    options: ['Phishing.', 'Ransomware.', 'Keylogger.', 'Rootkit.', 'Sniffer.'],
    correctIndex: 1,
    explanation:
      'Ransomware é o código malicioso que torna inacessíveis os dados armazenados em um equipamento (geralmente usando criptografia) e exige pagamento de resgate (ransom).',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed_q12',
    subject: 'Administração Financeira e Orçamentária',
    topic: 'Princípios Orçamentários',
    board: 'FCC',
    year: 2024,
    format: 'multipla_escolha',
    statement:
      'O princípio orçamentário segundo o qual a Lei Orçamentária Anual (LOA) não conterá dispositivo estranho à previsão da receita e à fixação da despesa denomina-se:',
    options: [
      'Universalidade.',
      'Orçamento bruto.',
      'Exclusividade.',
      'Não afetação das receitas.',
      'Anualidade.',
    ],
    correctIndex: 2,
    explanation:
      'Art. 165, § 8º, da CF/88: princípio da exclusividade (ou pureza orçamentária), ressalvadas a autorização para abertura de créditos suplementares e a contratação de operações de crédito.',
    source: 'base',
    createdAt: SEED_TIMESTAMP,
  },
];

export function createInitialAppState(): AppState {
  return {
    topics: DEFAULT_TOPICS.map((t) => ({ ...t })),
    questions: SEED_QUESTIONS.map((q) => ({ ...q, options: [...q.options] })),
    attempts: [],
    dailySessions: {},
    mockExams: [],
    settings: {
      theme: 'dark',
      defaultFormat: 'multipla_escolha',
      defaultSimuladoSize: 15,
      schemaVersion: 1,
    },
  };
}

export const SAMPLE_EDITAL_TEXT = `EDITAL Nº 01/2026 — ANALISTA ADMINISTRATIVO (BANCA FGV)
Formato da prova objetiva: Múltipla escolha (5 alternativas A a E).
Duração da prova: 4 horas.

CONHECIMENTOS BÁSICOS (Peso 1):
1. Língua Portuguesa: Compreensão e interpretação de textos; coesão e coerência; concordância verbal e nominal; regência e crase; pontuação.
2. Raciocínio Lógico-Matemático: Estruturas lógicas; equivalências e negações; diagramas lógicos; probabilidade básica e porcentagem.

CONHECIMENTOS ESPECÍFICOS (Peso 2):
3. Direito Constitucional: Princípios fundamentais; direitos e garantias individuais (art. 5º); organização do Estado; administração pública (arts. 37 a 41).
4. Direito Administrativo: Princípios expressos e implícitos; atos administrativos; poderes administrativos; Lei nº 14.133/2021 (licitações e contratos); improbidade administrativa.
5. Administração Financeira e Orçamentária: Princípios orçamentários; PPA, LDO e LOA; estágios da receita e da despesa pública.`;

export const APP_VERSION = '1.0.0';

export function createEmptyDailyDateStamp(): string {
  return getLocalISOString();
}
