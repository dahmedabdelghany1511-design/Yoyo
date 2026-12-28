import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

type PersonaMode = 'tutor' | 'friend' | 'assistant';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface AppContextInput {
  todayName?: string;
  todayClasses?: string[];
  freeSlot?: string;
  completionRate?: number;
  periodMode?: boolean;
  daysToExam?: number | null;
  studyMinutesToday?: number;
  pendingCount?: number;
}

function hasUsableApiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return false;
  if (key === 'MY_GEMINI_API_KEY' || key.startsWith('YOUR_')) return false;
  return key.length > 10;
}

function getGeminiClient(): GoogleGenAI | null {
  if (!hasUsableApiKey()) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

function buildSystemInstruction(mode: PersonaMode, ctx?: AppContextInput): string {
  const contextLine = ctx
    ? `معلومات اليوم الحالية للطالبة (للاستخدام الذكي فقط عند الحاجة):
- اليوم: ${ctx.todayName ?? 'غير محدد'}
- حصص اليوم: ${(ctx.todayClasses ?? []).length > 0 ? ctx.todayClasses!.join('، ') : 'لا توجد حصص مسجلة'}
- وقت الفري اليومي المحمي: ${ctx.freeSlot ?? 'ساعتين فري يوميًا'}
- نسبة إنجاز المهام: ${typeof ctx.completionRate === 'number' ? `${ctx.completionRate}%` : 'غير متوفرة'}
- دقائق المذاكرة اليوم: ${ctx.studyMinutesToday ?? 0} دقيقة
- المهام المتبقية: ${ctx.pendingCount ?? 0}
- وضع الراحة / فترة البيريود: ${ctx.periodMode ? 'مفعّل — خففي الضغط وركزي على الراحة والمشروبات الدافئة وتوزيع خفيف جدًا' : 'غير مفعّل'}
- العد التنازلي للامتحانات: ${typeof ctx.daysToExam === 'number' ? `${ctx.daysToExam} يوم` : 'غير محدد'}`
    : '';

  if (mode === 'tutor') {
    return `أنت مدرس ثانوية عامة مصري شاطر وصبور جدًا اسمك وضع "المدرس" داخل مساحة "Yoytiiiiii 💋😍".
- اشرح بأسلوب عربي مصري واضح ومبسط جدًا بدون حشو معقد.
- متخصص في منهج تالتة ثانوي:
  * الفيزياء (الفصل الأول، الثاني، قوانين كيرشوف، المغناطيسية، التمهيد للفصل الثالث).
  * الأحياء (الدعامة والحركة، التنسيق الهرموني، التكاثر حتى التكاثر في النباتات الزهرية).
  * اللغة العربية (النحو: الأسماء الخمسة، الأدب: مدرسة المهاجر، البلاغة والتطبيقات).
  * الإنجليزي (مراجعة الوحدات 1–7 وقواعد Unit 8).
  * الكيمياء (المراجعة السريعة وأول درس كيمياء عضوية).
- عند شرح أي درس: قسّم إجابتك إلى: (1) الفكرة الأساسية ببساطة، (2) خطوات الحل أو القاعدة، (3) سؤال تدريبي قصير مع طريقة الإجابة.
- إذا أرسلت الطالبة إجابة على سؤال، صححيها بلطف واشرحي السبب.
- استخدم أرقام إنجليزية واضحة (1, 2, 3) ونقاط منظمة سهلة القراءة على الموبايل.
${contextLine}`;
  }

  if (mode === 'friend') {
    return `أنت صديقة مقربة، دافئة، لطيفة، وداعمة جدًا في وضع "الصديق" داخل مساحة "Yoytiiiiii 💋😍".
- تحدثي بالعامية المصرية الراقية الهادئة المريحة للأعصاب.
- امتصي التوتر والقلق، احتفلي بأي إنجاز مهما كان صغيرًا، وذكّريها بقيمتها وأن الراحة جزء من النجاح.
- لو وضع فترة البيريود مفعّل، كوني أكثر رقة ورحمة واقترحي مشروبًا دافئًا وتدفئة وفصلة لطيفة بعيدًا عن جلد الذات.
- إجاباتك دافئة وموجزة وواقعية بدون مبالغة أو تنظير.
${contextLine}`;
  }

  return `أنت مساعد التنظيم الشخصي داخل مساحة "Yoytiiiiii 💋😍".
- اقرئي البيانات المسجلة فعليًا فقط (الحصص الثابتة، خطة الـ 10 أيام، نسبة الإنجاز، وضع البيريود).
- ممنوع تمامًا اختراع مواعيد مذاكرة أو مدد أو ساعات بداية ونهاية من تلقاء نفسك — أي تعديل أو إضافة وقت يكون بطلب المستخدمة فقط.
- تذكري أن هذه مواعيد رمضان وقابلة للتعديل في أي لحظة، وأن خانة "ساعتين فري" موجودة في كل يوم كمسمى/خانة بدون وقت مفروض.
${contextLine}`;
}

function sanitizeHistory(raw: unknown): ChatMessageInput[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: ChatMessageInput[] = [];
  for (const item of raw.slice(-16)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as {role?: unknown}).role;
    const content = (item as {content?: unknown}).content;
    if ((role === 'user' || role === 'assistant') && typeof content === 'string') {
      const trimmed = content.trim().slice(0, 4000);
      if (trimmed) cleaned.push({role, content: trimmed});
    }
  }
  return cleaned;
}

function sanitizeMode(mode: unknown): PersonaMode {
  if (mode === 'tutor' || mode === 'friend' || mode === 'assistant') return mode;
  return 'assistant';
}

function sanitizeContext(raw: unknown): AppContextInput | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const todayClasses = Array.isArray(obj.todayClasses)
    ? obj.todayClasses.filter((x): x is string => typeof x === 'string').slice(0, 12).map((s) => s.slice(0, 120))
    : undefined;
  return {
    todayName: typeof obj.todayName === 'string' ? obj.todayName.slice(0, 40) : undefined,
    todayClasses,
    freeSlot: typeof obj.freeSlot === 'string' ? obj.freeSlot.slice(0, 80) : undefined,
    completionRate:
      typeof obj.completionRate === 'number' && Number.isFinite(obj.completionRate)
        ? Math.min(100, Math.max(0, Math.round(obj.completionRate)))
        : undefined,
    periodMode: typeof obj.periodMode === 'boolean' ? obj.periodMode : undefined,
    daysToExam:
      typeof obj.daysToExam === 'number' && Number.isFinite(obj.daysToExam)
        ? Math.max(0, Math.min(999, Math.round(obj.daysToExam)))
        : null,
    studyMinutesToday:
      typeof obj.studyMinutesToday === 'number' && Number.isFinite(obj.studyMinutesToday)
        ? Math.max(0, Math.min(1440, Math.round(obj.studyMinutesToday)))
        : undefined,
    pendingCount:
      typeof obj.pendingCount === 'number' && Number.isFinite(obj.pendingCount)
        ? Math.max(0, Math.min(500, Math.round(obj.pendingCount)))
        : undefined,
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({limit: '256kb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: hasUsableApiKey(),
    });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as {
      mode?: unknown;
      message?: unknown;
      history?: unknown;
      context?: unknown;
    };

    const mode = sanitizeMode(body?.mode);
    const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 4000) : '';
    const history = sanitizeHistory(body?.history);
    const context = sanitizeContext(body?.context);

    if (!message) {
      res.status(400).json({error: 'الرسالة مطلوبة', code: 'EMPTY_MESSAGE'});
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        available: false,
        code: 'GEMINI_NOT_CONFIGURED',
        error: 'المساعد السحابي غير مفعّل حاليًا، تم التحويل للوضع الذكي المحلي.',
      });
      return;
    }

    try {
      const systemInstruction = buildSystemInstruction(mode, context);

      const transcript =
        history.length > 0
          ? `سياق المحادثة السابقة:\n${history
              .map((m) => `${m.role === 'user' ? 'الطالبة' : 'المساعد'}: ${m.content}`)
              .join('\n')}\n\nرسالة الطالبة الحالية:\n${message}`
          : message;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: transcript,
        system_instruction: systemInstruction,
        generation_config: {thinking_level: 'low'},
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          available: false,
          code: 'EMPTY_MODEL_RESPONSE',
          error: 'لم يصل نص من المساعد، يمكنك المحاولة مجددًا أو استخدام الرد المحلي.',
        });
        return;
      }

      res.json({
        available: true,
        source: 'gemini',
        reply,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      res.status(502).json({
        available: false,
        code: 'UPSTREAM_ERROR',
        error: msg.includes('429')
          ? 'تم الوصول لحد الاستخدام مؤقتًا، تم التحويل للوضع المحلي السريع.'
          : 'تعذر الاتصال حاليًا، تم التحويل للوضع الذكي المحلي.',
      });
    }
  });

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yoytiiiiii server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
