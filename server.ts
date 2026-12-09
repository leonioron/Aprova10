import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY não configurada no servidor. Configure a chave no painel Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const QUESTION_ITEM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    subject: {
      type: Type.STRING,
      description: 'Nome oficial da disciplina (ex.: Direito Constitucional, Língua Portuguesa).',
    },
    topic: {
      type: Type.STRING,
      description: 'Subtema específico cobrado na questão.',
    },
    board: {
      type: Type.STRING,
      description: 'Estilo de banca examinadora (ex.: FGV, Cebraspe, FCC, Vunesp, Cesgranrio).',
    },
    year: {
      type: Type.INTEGER,
      description: 'Ano de referência da questão (ex.: 2026).',
    },
    format: {
      type: Type.STRING,
      description: 'Formato exato: "multipla_escolha" ou "certo_errado".',
    },
    statement: {
      type: Type.STRING,
      description: 'Enunciado completo, claro e fiel ao estilo de provas de concursos públicos brasileiros.',
    },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Para "multipla_escolha": exatamente 5 alternativas (sem prefixos A), B), etc.). Para "certo_errado": exatamente ["Certo", "Errado"].',
    },
    correctIndex: {
      type: Type.INTEGER,
      description: 'Índice baseado em zero da alternativa correta (0 a 4 para múltipla escolha; 0 para Certo ou 1 para Errado).',
    },
    explanation: {
      type: Type.STRING,
      description: 'Justificativa objetiva citando artigo de lei, súmula, regra gramatical ou raciocínio matemático.',
    },
  },
  required: [
    'subject',
    'topic',
    'board',
    'year',
    'format',
    'statement',
    'options',
    'correctIndex',
    'explanation',
  ],
};

interface RawAiQuestion {
  subject?: string;
  topic?: string;
  board?: string;
  year?: number;
  format?: string;
  statement?: string;
  options?: string[];
  correctIndex?: number;
  explanation?: string;
}

function normalizeAiQuestions(rawList: RawAiQuestion[], fallbackSubject = 'Conhecimentos Gerais') {
  const currentYear = new Date().getFullYear();
  return rawList
    .filter((q) => q && typeof q.statement === 'string' && q.statement.trim().length > 8)
    .map((q) => {
      const isCE =
        q.format === 'certo_errado' ||
        (Array.isArray(q.options) && q.options.length === 2);
      const format = isCE ? 'certo_errado' : 'multipla_escolha';

      let options: string[];
      if (isCE) {
        options = ['Certo', 'Errado'];
      } else {
        const cleaned = Array.isArray(q.options)
          ? q.options
              .map((o) => String(o).replace(/^[A-Ea-e][).:-]\s*/, '').trim())
              .filter(Boolean)
          : [];
        while (cleaned.length < 5) {
          cleaned.push(`Alternativa complementar ${cleaned.length + 1}`);
        }
        options = cleaned.slice(0, 5);
      }

      const maxIdx = options.length - 1;
      const rawIdx = typeof q.correctIndex === 'number' ? Math.round(q.correctIndex) : 0;
      const correctIndex = Math.max(0, Math.min(maxIdx, rawIdx));

      return {
        subject: (q.subject || fallbackSubject).trim(),
        topic: (q.topic || 'Conteúdo Programático').trim(),
        board: (q.board || 'FGV').trim(),
        year: typeof q.year === 'number' && q.year >= 2015 ? q.year : currentYear,
        format,
        statement: String(q.statement).trim(),
        options,
        correctIndex,
        explanation:
          (q.explanation || 'Gabarito fundamentado na legislação e doutrina aplicáveis.').trim(),
      };
    });
}

function formatFormatInstruction(format: string): string {
  if (format === 'certo_errado') {
    return 'TODAS as questões devem ser no formato "certo_errado" (estilo Cebraspe, com options exatamente ["Certo", "Errado"]).';
  }
  if (format === 'misto') {
    return 'Misture questões no formato "multipla_escolha" (5 alternativas) e "certo_errado" (["Certo", "Errado"]) de forma equilibrada.';
  }
  return 'TODAS as questões devem ser no formato "multipla_escolha" com exatamente 5 alternativas plausíveis (sem colocar letras A), B)... no texto da alternativa).';
}

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Limite temporário da API Gemini atingido. Aguarde alguns instantes e tente novamente.',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Chave da API Gemini inválida ou sem permissão. Verifique em Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: `Erro ao consultar a IA: ${raw.slice(0, 220)}`,
  };
}

async function startServer() {
  const app = express();

  // Limite adequado para anexos de edital em PDF/TXT (até 18 MB)
  app.use(express.json({ limit: '18mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Aprova10', version: '1.0.0' });
  });

  // 1. Geração da bateria diária de 10 questões seguindo os temas escolhidos
  app.post('/api/ai/daily-questions', async (req, res) => {
    try {
      const { topics, format = 'multipla_escolha', count = 10, board = '' } = req.body ?? {};
      const topicList = Array.isArray(topics)
        ? topics.map((t) => String(t).trim()).filter(Boolean)
        : [];

      if (topicList.length === 0) {
        return res.status(400).json({ error: 'Selecione pelo menos um tema para gerar a bateria diária.' });
      }

      const safeCount = Math.max(1, Math.min(15, Number(count) || 10));
      const ai = getAiClient();

      const prompt = [
        `Elabore exatamente ${safeCount} questões inéditas de concursos públicos brasileiros em Português do Brasil.`,
        `Distribua as questões proporcionalmente entre os seguintes temas escolhidos pelo estudante: ${topicList.join(', ')}.`,
        board ? `Priorize o estilo e o nível de exigência da banca ${board}.` : 'Use estilo realista das principais bancas brasileiras (FGV, Cebraspe, FCC, Vunesp, Cesgranrio).',
        formatFormatInstruction(String(format)),
        'As questões devem ser rigorosas, atualizadas (incluindo legislação vigente como CF/88 e Lei 14.133/2021 quando pertinente), sem pegadinhas ambíguas e com comentário explicativo objetivo.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'Você é uma banca examinadora especialista em concursos públicos brasileiros. Responda exclusivamente em JSON válido conforme o schema fornecido.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: QUESTION_ITEM_SCHEMA,
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as { questions?: RawAiQuestion[] };
      const questions = normalizeAiQuestions(parsed.questions ?? [], topicList[0]);

      if (questions.length === 0) {
        return res.status(502).json({ error: 'A IA não retornou questões válidas. Tente novamente.' });
      }

      return res.json({ questions });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 2. Geração de questões por conteúdo colado ou tema específico
  app.post('/api/ai/topic-questions', async (req, res) => {
    try {
      const {
        subject = '',
        topic = '',
        sourceContent = '',
        board = 'FGV',
        format = 'multipla_escolha',
        count = 5,
      } = req.body ?? {};

      if (!String(subject).trim() && !String(sourceContent).trim()) {
        return res.status(400).json({ error: 'Informe uma disciplina/tema ou cole um conteúdo base.' });
      }

      const safeCount = Math.max(1, Math.min(15, Number(count) || 5));
      const ai = getAiClient();

      const prompt = [
        `Elabore exatamente ${safeCount} questões de concurso público em Português do Brasil.`,
        subject ? `Disciplina principal: ${String(subject).trim()}.` : '',
        topic ? `Tema específico: ${String(topic).trim()}.` : '',
        `Banca de referência: ${String(board || 'FGV').trim()}.`,
        formatFormatInstruction(String(format)),
        sourceContent
          ? `Baseie as questões fielmente no conteúdo de estudo abaixo (leis, resumo ou aula colada pelo aluno):\n"""\n${String(sourceContent).slice(0, 20000)}\n"""`
          : 'Crie questões abrangentes cobrindo os pontos mais incidentes em provas recentes sobre esse tema.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'Você é um professor elaborador de questões para concursos públicos. Retorne apenas JSON válido no schema solicitado.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: QUESTION_ITEM_SCHEMA,
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as { questions?: RawAiQuestion[] };
      const questions = normalizeAiQuestions(parsed.questions ?? [], String(subject) || 'Estudo Direcionado');

      if (questions.length === 0) {
        return res.status(502).json({ error: 'Não foi possível estruturar as questões geradas.' });
      }

      return res.json({ questions });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 3. Simulado fiel ao Edital (texto colado ou arquivo PDF/TXT)
  app.post('/api/ai/edital-simulado', async (req, res) => {
    try {
      const {
        editalText = '',
        fileBase64 = '',
        fileMimeType = '',
        fileName = '',
        questionCount = 15,
        format = 'misto',
        boardOverride = '',
      } = req.body ?? {};

      const hasText = typeof editalText === 'string' && editalText.trim().length >= 30;
      const hasFile = typeof fileBase64 === 'string' && fileBase64.length > 20;

      if (!hasText && !hasFile) {
        return res.status(400).json({
          error: 'Cole o conteúdo do edital (mínimo 30 caracteres) ou anexe um arquivo PDF/TXT.',
        });
      }

      const safeCount = Math.max(5, Math.min(30, Number(questionCount) || 15));
      const ai = getAiClient();

      const instructionText = [
        `Analise cuidadosamente o edital de concurso público fornecido e elabore um SIMULADO COMPLETO E FIEL com exatamente ${safeCount} questões inéditas.`,
        boardOverride
          ? `Use obrigatoriamente o estilo da banca: ${String(boardOverride).trim()}.`
          : 'Identifique a banca organizadora no edital e reproduza fielmente o estilo de cobrança dessa banca (tamanho dos enunciados, pegadinhas clássicas, jurisprudência ou literalidade).',
        format === 'misto'
          ? 'Respeite o formato previsto no edital (múltipla escolha A-E ou Certo/Errado). Se o edital não especificar, use múltipla escolha com 5 alternativas.'
          : formatFormatInstruction(String(format)),
        'Respeite a distribuição proporcional de disciplinas, pesos (Conhecimentos Básicos vs. Específicos) e tópicos exatos listados no conteúdo programático do edital.',
        'Retorne também o título do concurso, banca identificada, cargo, resumo breve da estrutura do edital, duração recomendada em minutos e a tabela de distribuição por disciplina.',
        hasText ? `\nCONTEÚDO DO EDITAL:\n"""\n${String(editalText).slice(0, 45000)}\n"""` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (hasFile) {
        const mime =
          fileMimeType === 'application/pdf' || String(fileName).toLowerCase().endsWith('.pdf')
            ? 'application/pdf'
            : 'text/plain';
        parts.push({
          inlineData: {
            mimeType: mime,
            data: String(fileBase64),
          },
        });
      }
      parts.push({ text: instructionText });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction:
            'Você é uma comissão examinadora oficial de concursos públicos brasileiros. Extraia fielmente a estrutura do edital e produza um simulado de altíssima fidelidade em JSON válido.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Nome do concurso/simulado identificado no edital.' },
              board: { type: Type.STRING, description: 'Banca organizadora identificada.' },
              role: { type: Type.STRING, description: 'Cargo ou área principal do edital.' },
              durationMinutes: {
                type: Type.INTEGER,
                description: 'Tempo recomendado em minutos para o número de questões gerado.',
              },
              editalSummary: {
                type: Type.STRING,
                description: 'Resumo objetivo (2 a 3 frases) sobre pesos, banca e perfil da prova extraídos do edital.',
              },
              distribution: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                    questionCount: { type: Type.INTEGER },
                    weightNote: { type: Type.STRING },
                  },
                  required: ['subject', 'topics', 'questionCount'],
                },
              },
              questions: {
                type: Type.ARRAY,
                items: QUESTION_ITEM_SCHEMA,
              },
            },
            required: [
              'title',
              'board',
              'role',
              'durationMinutes',
              'editalSummary',
              'distribution',
              'questions',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        title?: string;
        board?: string;
        role?: string;
        durationMinutes?: number;
        editalSummary?: string;
        distribution?: Array<{
          subject?: string;
          topics?: string[];
          questionCount?: number;
          weightNote?: string;
        }>;
        questions?: RawAiQuestion[];
      };

      const questions = normalizeAiQuestions(parsed.questions ?? [], 'Conhecimentos do Edital');
      if (questions.length === 0) {
        return res.status(502).json({ error: 'Não foi possível gerar as questões do simulado. Tente novamente.' });
      }

      const distribution = Array.isArray(parsed.distribution)
        ? parsed.distribution.map((d) => ({
            subject: String(d.subject || 'Disciplina').trim(),
            topics: Array.isArray(d.topics) ? d.topics.map((t) => String(t).trim()).filter(Boolean) : [],
            questionCount: Number(d.questionCount) || 1,
            weightNote: d.weightNote ? String(d.weightNote).trim() : undefined,
          }))
        : [];

      return res.json({
        title: (parsed.title || 'Simulado Fiel ao Edital').trim(),
        board: (parsed.board || boardOverride || 'Banca do Edital').trim(),
        role: (parsed.role || 'Cargo do Edital').trim(),
        durationMinutes: Math.max(15, Math.min(300, Number(parsed.durationMinutes) || safeCount * 3)),
        editalSummary: (
          parsed.editalSummary ||
          'Simulado montado proporcionalmente conforme as disciplinas e tópicos do edital enviado.'
        ).trim(),
        distribution,
        questions,
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aprova10 rodando na porta ${PORT}`);
  });
}

startServer();
