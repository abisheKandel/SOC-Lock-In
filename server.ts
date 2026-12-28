import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Bounds mirrored from firebase-blueprint.json
const LIMITS = {
  scenarioFront: { min: 10, max: 900 },
  conceptName: { min: 2, max: 140 },
  plainExplanation: { min: 10, max: 1200 },
  interviewAngle: { min: 5, max: 700 },
  toolOrCommand: { min: 2, max: 300 },
} as const;

const KNOWN_TOPICS: Record<string, { name: string; tier: 1 | 2 | 3 }> = {
  'net-tcp-udp-ip': { name: 'TCP/UDP, IP & Ports', tier: 1 },
  'net-dns-http': { name: 'DNS & HTTP/HTTPS', tier: 1 },
  'net-firewalls-nat': { name: 'Firewalls, NAT & Segmentation', tier: 1 },
  'os-linux-cli': { name: 'Linux CLI & Permissions', tier: 1 },
  'os-windows-basics': { name: 'Windows & Event Logs Basics', tier: 1 },
  'sec-cia-iam': { name: 'CIA Triad, IAM & Least Privilege', tier: 1 },
  'sec-crypto-hashing': { name: 'Encryption vs Hashing', tier: 1 },
  'tools-wireshark-nmap': { name: 'Wireshark & Nmap Fundamentals', tier: 1 },
  'soc-siem-logs': { name: 'Alerts, Logs & SIEM Thinking', tier: 2 },
  'soc-phishing-social': { name: 'Phishing & Email Header Analysis', tier: 2 },
  'soc-malware-ransomware': { name: 'Malware & Ransomware Triage', tier: 2 },
  'soc-dos-ddos': { name: 'DoS & DDoS Indicators', tier: 2 },
  'soc-web-sqli-xss': { name: 'Web Attacks: SQLi & XSS', tier: 2 },
  'fw-nist-ir': { name: 'NIST Incident Response Lifecycle', tier: 2 },
  'fw-mitre-attack': { name: 'MITRE ATT&CK Basics', tier: 2 },
  'soc-packet-mindset': { name: 'Packet Analysis Mindset', tier: 2 },
  'later-python-automation': { name: 'Python Security Automation', tier: 3 },
  'later-cloud-security': { name: 'Cloud Security Deep Dives', tier: 3 },
  'later-offensive-tooling': { name: 'Offensive / Red Team Tooling', tier: 3 },
};

// Simple in-memory per-IP rate limiter (12 checks / 60 seconds)
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 12;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [key, list] of rateBuckets.entries()) {
      const fresh = list.filter((t) => now - t < RATE_WINDOW_MS);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    }
  }
  const timestamps = (rateBuckets.get(ipKey) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ipKey, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(ipKey, timestamps);
  return false;
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const CARD_CHECK_SYSTEM_INSTRUCTION = [
  'You are a pragmatic, senior SOC Level 1 mentor reviewing a student’s draft active-recall Scenario Concept Card.',
  'The student is preparing for an entry-level SOC Analyst role (aligned with the Google Cybersecurity Certificate and CompTIA Security+ SY0-701).',
  'Check every field honestly for:',
  '1. Technical accuracy (correct protocols, ports, Event IDs, Linux/Windows/Wireshark/SIEM commands, CIA/IAM concepts, and attack triage).',
  '2. Scenario realism (concise 2–4 sentence SOC alert that asks what might be happening and what to check first without giving the answer away).',
  '3. Plain-English clarity (accurate analogy, no misleading simplifications).',
  '4. Interview value (concrete judgment hiring managers actually look for).',
  '5. Priority Tier fit (Tier 1 = foundations: networking, Linux/Windows, CIA/IAM, hashing/encryption, basic Wireshark/Nmap; Tier 2 = core SOC skills: SIEM, attacks, NIST IR, MITRE ATT&CK, packet mindset; Tier 3 = Python automation, cloud deep dives, offensive/red team).',
  'Rules:',
  '- Never flatter or invent issues when the card is genuinely accurate.',
  '- Return accuracyIssues as an empty array when there are no technical mistakes.',
  '- Only include suggestedImprovements fields when your rewrite meaningfully improves accuracy, clarity, realism, or conciseness.',
  '- Keep every suggested rewrite within strict flashcard lengths (short, punchy, scannable).',
  '- Output valid JSON matching the schema.',
].join('\n');

const CARD_CHECK_SCHEMA = {
  type: 'object',
  properties: {
    overallVerdict: {
      type: 'string',
      enum: ['strong', 'needs_polish', 'accuracy_issue'],
    },
    summary: {
      type: 'string',
      description: '1 to 2 plain-language sentences summarizing the review.',
    },
    accuracyIssues: {
      type: 'array',
      items: { type: 'string' },
      description: 'Specific factual or command/port/log errors to fix. Empty if accurate.',
    },
    strengths: {
      type: 'array',
      items: { type: 'string' },
      description: 'Up to 3 short, specific strengths in the drafted card.',
    },
    suggestedImprovements: {
      type: 'object',
      properties: {
        scenarioFront: { type: 'string' },
        conceptName: { type: 'string' },
        plainExplanation: { type: 'string' },
        interviewAngle: { type: 'string' },
        toolOrCommand: { type: 'string' },
        suggestedTier: { type: 'integer', enum: [1, 2, 3] },
        tierNote: { type: 'string' },
      },
    },
  },
  required: [
    'overallVerdict',
    'summary',
    'accuracyIssues',
    'strengths',
    'suggestedImprovements',
  ],
};

const INVISIBLE_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

function cleanInputText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(INVISIBLE_CHARS_RE, '').trim();
}

function readStringField(
  body: Record<string, unknown>,
  field: keyof typeof LIMITS,
): { value: string } | { error: string } {
  const raw = body[field];
  if (typeof raw !== 'string') {
    return { error: `Field "${field}" must be text.` };
  }
  const trimmed = cleanInputText(raw);
  const { min, max } = LIMITS[field];
  if (trimmed.length < min || trimmed.length > max) {
    return { error: `Field "${field}" must be between ${min} and ${max} characters.` };
  }
  return { value: trimmed };
}

function classifyGeminiError(error: unknown): { status: number; message: string } {
  const rawMsg = error instanceof Error ? error.message : String(error);
  const lower = rawMsg.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 502,
      message:
        'Gemini could not authenticate this request. Please check your API key in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini rate limit or quota was reached. Wait a moment and try again, or verify your key quota in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: 'Gemini could not complete the card check right now. Please try again.',
  };
}

function sanitizeResult(raw: Record<string, unknown>) {
  const verdict =
    raw.overallVerdict === 'strong' ||
    raw.overallVerdict === 'needs_polish' ||
    raw.overallVerdict === 'accuracy_issue'
      ? raw.overallVerdict
      : 'needs_polish';

  const summary =
    typeof raw.summary === 'string' && raw.summary.trim()
      ? raw.summary.trim().slice(0, 600)
      : 'Review completed.';

  const toStringList = (val: unknown, maxItems = 5): string[] =>
    Array.isArray(val)
      ? val
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim().slice(0, 400))
          .slice(0, maxItems)
      : [];

  const rawSuggestions =
    raw.suggestedImprovements && typeof raw.suggestedImprovements === 'object'
      ? (raw.suggestedImprovements as Record<string, unknown>)
      : {};

  const suggestedImprovements: Record<string, string | number> = {};
  for (const field of [
    'scenarioFront',
    'conceptName',
    'plainExplanation',
    'interviewAngle',
    'toolOrCommand',
  ] as const) {
    const val = rawSuggestions[field];
    if (typeof val === 'string' && val.trim()) {
      suggestedImprovements[field] = val.trim().slice(0, LIMITS[field].max);
    }
  }
  if (
    rawSuggestions.suggestedTier === 1 ||
    rawSuggestions.suggestedTier === 2 ||
    rawSuggestions.suggestedTier === 3
  ) {
    suggestedImprovements.suggestedTier = rawSuggestions.suggestedTier;
  }
  if (typeof rawSuggestions.tierNote === 'string' && rawSuggestions.tierNote.trim()) {
    suggestedImprovements.tierNote = rawSuggestions.tierNote.trim().slice(0, 300);
  }

  return {
    overallVerdict: verdict,
    summary,
    accuracyIssues: toStringList(raw.accuracyIssues, 6),
    strengths: toStringList(raw.strengths, 4),
    suggestedImprovements,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));
  app.use(
    (
      err: { type?: string; status?: number },
      _req: Request,
      res: Response,
      next: express.NextFunction,
    ) => {
      if (err?.type === 'entity.too.large' || err?.status === 413) {
        res.status(413).json({ error: 'Request payload is too large (max 32 KB).' });
        return;
      }
      if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
        res.status(400).json({ error: 'Request body must be valid JSON.' });
        return;
      }
      next(err);
    },
  );

  app.post('/api/cards/check', async (req: Request, res: Response) => {
    const ipKey = req.ip || 'unknown';
    if (isRateLimited(ipKey)) {
      res.status(429).json({
        error: 'Too many card checks in a short window. Please wait a minute and try again.',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Gemini is not configured on the server yet. Please attach GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {}) as Record<string, unknown>;

    const topicId = cleanInputText(body.topicId);
    const topicMeta = Object.prototype.hasOwnProperty.call(KNOWN_TOPICS, topicId)
      ? KNOWN_TOPICS[topicId]
      : undefined;
    if (!topicMeta) {
      res.status(400).json({ error: 'Select a valid syllabus topic before checking.' });
      return;
    }

    const tier = body.tier;
    if (tier !== 1 && tier !== 2 && tier !== 3) {
      res.status(400).json({ error: 'Priority tier must be 1, 2, or 3.' });
      return;
    }

    const scenarioFront = readStringField(body, 'scenarioFront');
    const conceptName = readStringField(body, 'conceptName');
    const plainExplanation = readStringField(body, 'plainExplanation');
    const interviewAngle = readStringField(body, 'interviewAngle');
    const toolOrCommand = readStringField(body, 'toolOrCommand');

    for (const check of [scenarioFront, conceptName, plainExplanation, interviewAngle, toolOrCommand]) {
      if ('error' in check) {
        res.status(400).json({ error: check.error });
        return;
      }
    }

    const promptInput = [
      `Selected Syllabus Topic: ${topicMeta.name} (default roadmap Tier ${topicMeta.tier})`,
      `Selected Priority Tier: Tier ${tier}`,
      '',
      'Draft Scenario Card to check:',
      `- Front (Alert Mini-Scenario): ${(scenarioFront as { value: string }).value}`,
      `- Back (Concept Name): ${(conceptName as { value: string }).value}`,
      `- Back (Plain-English Explanation / Analogy): ${(plainExplanation as { value: string }).value}`,
      `- Back (Why Employers Care / Interview Angle): ${(interviewAngle as { value: string }).value}`,
      `- Back (Tool / Log / Command to Check): ${(toolOrCommand as { value: string }).value}`,
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: CARD_CHECK_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CARD_CHECK_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Gemini returned an empty response. Please try checking again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      res.json({ result: sanitizeResult(parsed) });
    } catch (error) {
      console.error('Gemini card check error:', error instanceof Error ? error.message : error);
      const { status, message } = classifyGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distDir, 'index.html');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(indexPath);
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SOC Lock-In server running on http://localhost:${PORT}`);
  });
}

void startServer();
