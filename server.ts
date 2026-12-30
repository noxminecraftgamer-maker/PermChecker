import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const MAX_TEXT_CHARS = 24000;
const MAX_CONTEXT_CHARS = 300;
const MAX_ZIP_ENTRIES = 120;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Short, plain-English report title (3 to 7 words).',
    },
    overallVerdict: {
      type: 'string',
      enum: ['safe', 'caution', 'high_risk'],
      description: 'Overall risk classification based strictly on provided evidence.',
    },
    verdictLabel: {
      type: 'string',
      description: 'Human label such as "Looks Routine", "Worth Checking Before Installing", or "High Risk — Pause Before Installing".',
    },
    plainSummary: {
      type: 'string',
      description: '2 to 3 calm, clear, jargon-free sentences explaining what this means for a regular person.',
    },
    appContextMismatch: {
      type: 'string',
      description: 'Empty string if no mismatch or no app purpose was given. Otherwise 1 to 2 plain sentences flagging why requested permissions/behavior do not fit what the app claims to do.',
    },
    permissions: {
      type: 'array',
      description: 'Every distinct permission, entitlement, or capability found or implied in the input.',
      items: {
        type: 'object',
        properties: {
          rawName: { type: 'string', description: 'Original technical identifier or prompt name.' },
          plainName: { type: 'string', description: 'Everyday name a non-technical person understands.' },
          category: { type: 'string', description: 'Short category like Location, Messages, Background, Device Access, Files, Network, Browser, or Contacts.' },
          riskLevel: { type: 'string', enum: ['high', 'medium', 'low'] },
          whatItActuallyDoes: { type: 'string', description: 'One plain sentence explaining real capability.' },
          whyAppsWantIt: { type: 'string', description: 'Common legitimate reason an app asks for this.' },
          realWorldRisk: { type: 'string', description: 'Concrete downside if abused or unnecessary.' },
          recommendedAction: { type: 'string', description: 'Specific action like Allow only while using, Deny, Disable in Settings, or Remove app.' },
        },
        required: [
          'rawName',
          'plainName',
          'category',
          'riskLevel',
          'whatItActuallyDoes',
          'whyAppsWantIt',
          'realWorldRisk',
          'recommendedAction',
        ],
      },
    },
    fileRedFlags: {
      type: 'array',
      description: 'Objective red flags or safety notes about the downloaded file, extension, header format, archive entries, or script lines. Empty array if no file metadata or file-related warnings were provided.',
      items: {
        type: 'object',
        properties: {
          indicator: { type: 'string', description: 'Short name of the flag or observation.' },
          severity: { type: 'string', enum: ['high', 'medium', 'low'] },
          plainExplanation: { type: 'string', description: 'Clear explanation of why this matters or why it is benign.' },
          whatToCheck: { type: 'string', description: 'Concrete verification step.' },
        },
        required: ['indicator', 'severity', 'plainExplanation', 'whatToCheck'],
      },
    },
    batteryWarnings: {
      type: 'array',
      description: 'Translated battery-drain, wake-lock, thermal, or background-usage warnings. Empty array if none apply.',
      items: {
        type: 'object',
        properties: {
          warning: { type: 'string', description: 'Plain label for the battery/background warning.' },
          drainImpact: { type: 'string', enum: ['heavy', 'moderate', 'light'] },
          plainExplanation: { type: 'string', description: 'Why this drains battery or slows down the device, in everyday language.' },
          fixSteps: {
            type: 'array',
            items: { type: 'string' },
            description: '2 to 4 short, actionable steps using real phone/desktop settings.',
          },
        },
        required: ['warning', 'drainImpact', 'plainExplanation', 'fixSteps'],
      },
    },
    actionChecklist: {
      type: 'array',
      description: '3 to 6 concrete next steps ordered by urgency.',
      items: {
        type: 'object',
        properties: {
          step: { type: 'string', description: 'Short imperative step (under 10 words).' },
          detail: { type: 'string', description: 'One clear sentence telling the user how or where to do it.' },
          priority: { type: 'string', enum: ['now', 'soon', 'optional'] },
        },
        required: ['step', 'detail', 'priority'],
      },
    },
  },
  required: [
    'title',
    'overallVerdict',
    'verdictLabel',
    'plainSummary',
    'appContextMismatch',
    'permissions',
    'fileRedFlags',
    'batteryWarnings',
    'actionChecklist',
  ],
};

const SYSTEM_INSTRUCTION = `You are permchecker, a calm, accurate digital safety translator for everyday users.
Your job is to translate technical app permissions (AndroidManifest.xml, Android/iOS permission names, browser extension manifest.json permissions), downloaded file inspection metadata (extensions, magic-byte mismatches, double extensions, archive entries, script snippets), and battery-drain warnings into plain, actionable English.

Rules:
- Never exaggerate or use fear-mongering language, and never claim a file is "definitely malware" or "100% safe" based on metadata alone. Be honest about what the evidence shows and what still needs checking (like verifying the publisher signature or running a virus scan).
- Never invent permissions, filenames, or warnings that are not supported by the input. If an array does not apply (for example, no battery warning in a pure file check), return an empty array [].
- Explain technical identifiers in everyday words someone's parent could understand.
- Compare requested permissions against the user's stated app purpose (if provided). Flag mismatches clearly in appContextMismatch.
- Give specific, realistic settings steps (e.g., "Settings > Apps > Permissions", "Restrict background battery usage", "Verify publisher domain").
- Keep responses concise and well-structured so every item is easy to scan.`;

interface RawLocalFlag {
  indicator?: unknown;
  severity?: unknown;
  plainExplanation?: unknown;
  whatToCheck?: unknown;
}

interface RawFileMeta {
  name?: unknown;
  sizeBytes?: unknown;
  mimeType?: unknown;
  extension?: unknown;
  sha256?: unknown;
  magicHex?: unknown;
  detectedFormat?: unknown;
  isDoubleExtension?: unknown;
  isExtensionMismatch?: unknown;
  zipEntries?: unknown;
  totalZipEntries?: unknown;
  localFlags?: unknown;
}

function asTrimmedString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeFileMeta(input: unknown) {
  if (!input || typeof input !== 'object') return null;
  const raw = input as RawFileMeta;
  const name = asTrimmedString(raw.name, 260);
  if (!name) return null;

  const zipEntries = Array.isArray(raw.zipEntries)
    ? raw.zipEntries
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.slice(0, 180))
        .slice(0, MAX_ZIP_ENTRIES)
    : [];

  const localFlags = Array.isArray(raw.localFlags)
    ? raw.localFlags
        .filter((f): f is RawLocalFlag => Boolean(f) && typeof f === 'object')
        .slice(0, 20)
        .map((f) => ({
          indicator: asTrimmedString(f.indicator, 120),
          severity:
            f.severity === 'high' || f.severity === 'medium' || f.severity === 'low'
              ? f.severity
              : 'medium',
          plainExplanation: asTrimmedString(f.plainExplanation, 400),
          whatToCheck: asTrimmedString(f.whatToCheck, 300),
        }))
        .filter((f) => f.indicator.length > 0)
    : [];

  return {
    name,
    sizeBytes: typeof raw.sizeBytes === 'number' && Number.isFinite(raw.sizeBytes) ? Math.max(0, Math.round(raw.sizeBytes)) : 0,
    mimeType: asTrimmedString(raw.mimeType, 120) || 'unknown',
    extension: asTrimmedString(raw.extension, 32),
    sha256: asTrimmedString(raw.sha256, 128),
    magicHex: asTrimmedString(raw.magicHex, 64),
    detectedFormat: asTrimmedString(raw.detectedFormat, 120) || 'Unknown binary or text',
    isDoubleExtension: Boolean(raw.isDoubleExtension),
    isExtensionMismatch: Boolean(raw.isExtensionMismatch),
    zipEntries,
    totalZipEntries:
      typeof raw.totalZipEntries === 'number' && Number.isFinite(raw.totalZipEntries)
        ? Math.max(0, Math.round(raw.totalZipEntries))
        : zipEntries.length,
    localFlags,
  };
}

function buildUserPrompt(params: {
  mode: string;
  text: string;
  appContext: string;
  platform: string;
  batterySymptoms: string[];
  fileMeta: ReturnType<typeof sanitizeFileMeta>;
}): string {
  const sections: string[] = [];

  sections.push(`Inspection Mode: ${params.mode}`);
  if (params.appContext) {
    sections.push(`User-stated app/file purpose: ${params.appContext}`);
  }
  if (params.platform) {
    sections.push(`Platform/device: ${params.platform}`);
  }
  if (params.batterySymptoms.length > 0) {
    sections.push(`Observed battery/background symptoms:\n- ${params.batterySymptoms.join('\n- ')}`);
  }
  if (params.fileMeta) {
    const fm = params.fileMeta;
    const lines = [
      `File metadata (inspected locally on user device; raw binary was NOT uploaded):`,
      `- Filename: ${fm.name}`,
      `- Size: ${fm.sizeBytes} bytes`,
      `- Declared MIME type: ${fm.mimeType}`,
      `- File extension: ${fm.extension || '(none)'}`,
      `- Detected header format (magic bytes): ${fm.detectedFormat} (hex: ${fm.magicHex || 'empty'})`,
      `- SHA-256: ${fm.sha256 || 'unavailable'}`,
      `- Double extension detected: ${fm.isDoubleExtension ? 'YES' : 'NO'}`,
      `- Extension vs magic-bytes mismatch: ${fm.isExtensionMismatch ? 'YES' : 'NO'}`,
    ];
    if (fm.localFlags.length > 0) {
      lines.push(`- Automated local structural checks:`);
      for (const flag of fm.localFlags) {
        lines.push(`  * [${flag.severity.toUpperCase()}] ${flag.indicator}: ${flag.plainExplanation}`);
      }
    }
    if (fm.zipEntries.length > 0) {
      lines.push(
        `- Archive contents sample (${fm.zipEntries.length} of ${fm.totalZipEntries} entries):\n${fm.zipEntries.map((e) => `  - ${e}`).join('\n')}`
      );
    }
    sections.push(lines.join('\n'));
  }

  if (params.text) {
    sections.push(`Pasted / extracted technical content:\n---\n${params.text}\n---`);
  }

  sections.push('Analyze the information above and return the structured JSON report.');
  return sections.join('\n\n');
}

function getUpstreamErrorPayload(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; code?: number; message?: string } | null;
  const rawMessage = typeof errObj?.message === 'string' ? errObj.message : 'Unexpected server error.';
  const status = typeof errObj?.status === 'number' ? errObj.status : typeof errObj?.code === 'number' ? errObj.code : 500;

  if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message: 'The Gemini API key could not be verified. Check Settings > Secrets and try again.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'The analysis quota is temporarily exhausted. Please wait a moment and retry.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage.slice(0, 300),
  };
}

async function runAnalysisWithRetry(prompt: string) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_SCHEMA,
        },
      });
    } catch (error) {
      lastError = error;
      const errObj = error as { status?: number } | null;
      const status = errObj?.status ?? 0;
      const retryable = status === 500 || status === 503 || status === 504;
      if (!retryable || attempt === 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: '512kb' }));

app.post('/api/analyze', async (req: Request, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please verify your key in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid request body.' });
    return;
  }

  const modeRaw = body.mode;
  const mode = modeRaw === 'paste' || modeRaw === 'file' || modeRaw === 'battery' ? modeRaw : 'paste';
  const text = asTrimmedString(body.text, MAX_TEXT_CHARS);
  const appContext = asTrimmedString(body.appContext, MAX_CONTEXT_CHARS);
  const platform = asTrimmedString(body.platform, 80);
  const batterySymptoms = Array.isArray(body.batterySymptoms)
    ? body.batterySymptoms
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 12)
    : [];
  const fileMeta = sanitizeFileMeta(body.fileMeta);

  if (!text && !fileMeta && batterySymptoms.length === 0) {
    res.status(400).json({
      error: 'Please paste permissions or warning text, drop a file, or select at least one battery symptom.',
    });
    return;
  }

  try {
    const prompt = buildUserPrompt({
      mode,
      text,
      appContext,
      platform,
      batterySymptoms,
      fileMeta,
    });

    const interaction = await runAnalysisWithRetry(prompt);
    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      res.status(502).json({ error: 'The analysis returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(jsonText);
    res.json({ report: parsed });
  } catch (error) {
    const { status, message } = getUpstreamErrorPayload(error);
    res.status(status).json({ error: message });
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`permchecker server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
