import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MUSCLES = ["Chest", "Back", "Legs", "Arms", "Core", "Shoulders"] as const;
const PROMPT_VERSION = Deno.env.get("AI_PROMPT_VERSION") ?? "weekly-v3";
const PLAN_PROMPT_VERSION = Deno.env.get("AI_PLAN_PROMPT_VERSION") ?? "plan-v1";
const GROQ_MODEL = Deno.env.get("GROQ_MODEL") ?? "openai/gpt-oss-20b";
// `grok` to tymczasowy fallback dla literówki w nazwie sekretu.
const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY") ?? Deno.env.get("grok");
const CLOUDFLARE_MODEL = Deno.env.get("CLOUDFLARE_MODEL") ?? "@cf/meta/llama-3.1-8b-instruct";
const USER_DAILY_LIMIT = clampInt(Deno.env.get("AI_USER_DAILY_LIMIT"), 3, 1, 20);
const GLOBAL_DAILY_LIMIT = clampInt(Deno.env.get("AI_GLOBAL_DAILY_LIMIT"), 60, 1, 1000);
const PROVIDER_TIMEOUT_MS = 8_000;
const FORBIDDEN = /(diagnoz|chorob|chorobę|lek\b|gwarantuj|100\s*%|głodówk|starvation|diagnos|disease|guarantee)/i;

type Locale = "pl" | "en";
type Muscle = typeof MUSCLES[number];
type AiKind = "weekly_review" | "workout_plan";
type Equipment = "none" | "dumbbells" | "full_gym";

interface CoachContext {
  version: 1;
  locale: Locale;
  weekKey: string;
  goal: "mass" | "cut" | "maintain";
  level: "beginner" | "intermediate" | "advanced";
  equipment: Equipment;
  daysPerWeek: number;
  targetCalories: number;
  targetProtein: number;
  weightKg: number;
  heightCm: number;
  bmi: number;
  streak: number;
  workoutsThisWeek: number;
  totalVolume: number;
  totalSets: number;
  muscleSets: Record<Muscle, number>;
  daysSinceMuscle: Record<Muscle, number | null>;
  lastWorkoutDaysAgo: number | null;
  weightChange7d: number | null;
  todayCalories: number;
  todayProtein: number;
  prCount7d: number;
}

interface PlanContext {
  version: 1;
  locale: Locale;
  muscles: Muscle[];
  goal: "mass" | "cut" | "maintain";
  level: "beginner" | "intermediate" | "advanced";
  equipment: Equipment;
  daysPerWeek: number;
  muscleSets: Record<Muscle, number>;
  daysSinceMuscle: Record<Muscle, number | null>;
}

interface CoachInsight {
  headline: string;
  summary: string;
  actions: string[];
  warning?: string;
  model?: string;
}

interface PlanExercise {
  name: string;
  muscle: Muscle;
  sets: number;
  reps: number;
}

interface PlanPayload {
  title: string;
  summary: string;
  exercises: PlanExercise[];
  warning?: string;
}

const EQUIPMENT_RANK: Record<Equipment, number> = {
  none: 0,
  dumbbells: 1,
  full_gym: 2,
};

const EXERCISE_CATALOG: { name: string; muscle: Muscle; equipment: Equipment }[] = [
  { name: "Wyciskanie sztangi leżąc", muscle: "Chest", equipment: "full_gym" },
  { name: "Pompki klasyczne", muscle: "Chest", equipment: "none" },
  { name: "Rozpiętki z hantlami", muscle: "Chest", equipment: "dumbbells" },
  { name: "Wyciskanie hantli na skosie dodatnim", muscle: "Chest", equipment: "dumbbells" },
  { name: "Pompki na podwyższeniu", muscle: "Chest", equipment: "none" },
  { name: "Podciąganie na drążku", muscle: "Back", equipment: "full_gym" },
  { name: "Wiosłowanie sztangą w opadzie", muscle: "Back", equipment: "full_gym" },
  { name: "Ściąganie drążka wyciągu górnego", muscle: "Back", equipment: "full_gym" },
  { name: "Martwy ciąg klasyczny", muscle: "Back", equipment: "full_gym" },
  { name: "Wiosłowanie australijskie", muscle: "Back", equipment: "none" },
  { name: "Superman", muscle: "Back", equipment: "none" },
  { name: "Przysiad ze sztangą", muscle: "Legs", equipment: "full_gym" },
  { name: "Martwy ciąg rumuński", muscle: "Legs", equipment: "full_gym" },
  { name: "Wypychanie ciężaru na suwnicy", muscle: "Legs", equipment: "full_gym" },
  { name: "Wspięcia na palce stojąc", muscle: "Legs", equipment: "dumbbells" },
  { name: "Przysiad z masą ciała", muscle: "Legs", equipment: "none" },
  { name: "Przysiad bułgarski", muscle: "Legs", equipment: "none" },
  { name: "Uginanie przedramion z hantlami", muscle: "Arms", equipment: "dumbbells" },
  { name: "Prostowanie ramion na wyciągu (triceps)", muscle: "Arms", equipment: "full_gym" },
  { name: "Uginanie młotkowe z hantlami", muscle: "Arms", equipment: "dumbbells" },
  { name: "Wyciskanie francuskie", muscle: "Arms", equipment: "dumbbells" },
  { name: "Pompki diamentowe", muscle: "Arms", equipment: "none" },
  { name: "Pompki na krzesłach (dipy)", muscle: "Arms", equipment: "none" },
  { name: "Wyciskanie żołnierskie", muscle: "Shoulders", equipment: "dumbbells" },
  { name: "Wznosy hantli bokiem", muscle: "Shoulders", equipment: "dumbbells" },
  { name: "Wznosy hantli w opadzie tułowia", muscle: "Shoulders", equipment: "dumbbells" },
  { name: "Face Pulls", muscle: "Shoulders", equipment: "full_gym" },
  { name: "Pompki w podporze (pike)", muscle: "Shoulders", equipment: "none" },
  { name: "Unoszenie ramion w leżeniu przodem", muscle: "Shoulders", equipment: "none" },
  { name: "Skłony tułowia (brzuszki)", muscle: "Core", equipment: "none" },
  { name: "Plank (Deska)", muscle: "Core", equipment: "none" },
  { name: "Wznosy nóg w zwisie", muscle: "Core", equipment: "full_gym" },
];

function clampInt(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function numberIn(value: unknown, min: number, max: number, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function integerIn(value: unknown, min: number, max: number, fallback = 0): number {
  return Math.round(numberIn(value, min, max, fallback));
}

function strictInt(value: unknown, min: number, max: number): number | null {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? value as T
    : fallback;
}

function muscleMaps(value: Record<string, unknown>): {
  muscleSets: Record<Muscle, number>;
  daysSinceMuscle: Record<Muscle, number | null>;
} {
  const muscleSetsRaw = value.muscleSets && typeof value.muscleSets === "object"
    ? value.muscleSets as Record<string, unknown>
    : {};
  const daysRaw = value.daysSinceMuscle && typeof value.daysSinceMuscle === "object"
    ? value.daysSinceMuscle as Record<string, unknown>
    : {};

  const muscleSets = Object.fromEntries(MUSCLES.map((muscle) => [
    muscle,
    integerIn(muscleSetsRaw[muscle], 0, 500),
  ])) as Record<Muscle, number>;

  const daysSinceMuscle = Object.fromEntries(MUSCLES.map((muscle) => {
    const entry = daysRaw[muscle];
    return [muscle, entry === null || entry === undefined ? null : integerIn(entry, 0, 3650)];
  })) as Record<Muscle, number | null>;

  return { muscleSets, daysSinceMuscle };
}

function sanitizeContext(raw: unknown): CoachContext {
  if (!raw || typeof raw !== "object") throw new Error("invalid_context");
  const value = raw as Record<string, unknown>;
  if (value.version !== 1) throw new Error("invalid_context");

  return {
    version: 1,
    locale: oneOf(value.locale, ["pl", "en"] as const, "pl"),
    weekKey: typeof value.weekKey === "string" && /^\d{4}-W\d{2}$/.test(value.weekKey)
      ? value.weekKey
      : "1970-W01",
    goal: oneOf(value.goal, ["mass", "cut", "maintain"] as const, "maintain"),
    level: oneOf(value.level, ["beginner", "intermediate", "advanced"] as const, "beginner"),
    equipment: oneOf(value.equipment, ["none", "dumbbells", "full_gym"] as const, "full_gym"),
    daysPerWeek: integerIn(value.daysPerWeek, 1, 7, 3),
    targetCalories: integerIn(value.targetCalories, 0, 10_000, 2200),
    targetProtein: integerIn(value.targetProtein, 0, 500, 140),
    weightKg: numberIn(value.weightKg, 0, 500, 70),
    heightCm: numberIn(value.heightCm, 0, 300, 175),
    bmi: numberIn(value.bmi, 0, 100, 22),
    streak: integerIn(value.streak, 0, 10_000),
    workoutsThisWeek: integerIn(value.workoutsThisWeek, 0, 50),
    totalVolume: integerIn(value.totalVolume, 0, 10_000_000),
    totalSets: integerIn(value.totalSets, 0, 1_000),
    ...muscleMaps(value),
    lastWorkoutDaysAgo: value.lastWorkoutDaysAgo === null || value.lastWorkoutDaysAgo === undefined
      ? null
      : integerIn(value.lastWorkoutDaysAgo, 0, 3650),
    weightChange7d: value.weightChange7d === null || value.weightChange7d === undefined
      ? null
      : numberIn(value.weightChange7d, -50, 50),
    todayCalories: integerIn(value.todayCalories, 0, 20_000),
    todayProtein: integerIn(value.todayProtein, 0, 1_000),
    prCount7d: integerIn(value.prCount7d, 0, 100),
  };
}

function sanitizePlanContext(raw: unknown): PlanContext {
  if (!raw || typeof raw !== "object") throw new Error("invalid_context");
  const value = raw as Record<string, unknown>;
  if (value.version !== 1) throw new Error("invalid_context");

  const musclesRaw = Array.isArray(value.muscles) ? value.muscles : [];
  const muscles = Array.from(new Set(
    musclesRaw.filter((muscle): muscle is Muscle => (
      typeof muscle === "string" && (MUSCLES as readonly string[]).includes(muscle)
    )),
  ));
  if (muscles.length < 1 || muscles.length > MUSCLES.length) {
    throw new Error("invalid_context");
  }

  return {
    version: 1,
    locale: oneOf(value.locale, ["pl", "en"] as const, "pl"),
    muscles,
    goal: oneOf(value.goal, ["mass", "cut", "maintain"] as const, "maintain"),
    level: oneOf(value.level, ["beginner", "intermediate", "advanced"] as const, "beginner"),
    equipment: oneOf(value.equipment, ["none", "dumbbells", "full_gym"] as const, "full_gym"),
    daysPerWeek: integerIn(value.daysPerWeek, 1, 7, 3),
    ...muscleMaps(value),
  };
}

function catalogFor(equipment: Equipment) {
  const maxRank = EQUIPMENT_RANK[equipment];
  return EXERCISE_CATALOG.filter(exercise => EQUIPMENT_RANK[exercise.equipment] <= maxRank);
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function todayKey(): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isoWeekKey(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((date.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function parseModelJson(text: string): CoachInsight | null {
  const cleaned = text.trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;

  let raw: unknown;
  try {
    raw = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;

  const value = raw as Record<string, unknown>;
  const headline = typeof value.headline === "string" ? value.headline.trim() : "";
  const summary = typeof value.summary === "string" ? value.summary.trim() : "";
  const warning = typeof value.warning === "string" ? value.warning.trim() : undefined;
  const actions = Array.isArray(value.actions)
    ? value.actions
        .filter((action): action is string => typeof action === "string")
        .map(action => action.trim())
        .filter(action => action.length > 0)
    : [];

  if (headline.length < 1 || headline.length > 100) return null;
  if (summary.length < 1 || summary.length > 700) return null;
  if (actions.length < 1 || actions.length > 3) return null;
  if (actions.some(action => action.length > 160)) return null;
  if (warning !== undefined && (warning.length < 1 || warning.length > 240)) return null;
  if (FORBIDDEN.test([headline, summary, ...actions].join(" "))) return null;

  return {
    headline,
    summary,
    actions,
    warning,
  };
}

function parsePlanJson(text: string, context: PlanContext): PlanPayload | null {
  const cleaned = text.trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;

  let raw: unknown;
  try {
    raw = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;

  const value = raw as Record<string, unknown>;
  const title = typeof value.title === "string" ? value.title.trim() : "";
  const summary = typeof value.summary === "string" ? value.summary.trim() : "";
  const warning = typeof value.warning === "string" ? value.warning.trim() : undefined;
  if (title.length < 1 || title.length > 90) return null;
  if (summary.length < 1 || summary.length > 400) return null;
  if (warning !== undefined && (warning.length < 1 || warning.length > 240)) return null;
  if (!Array.isArray(value.exercises)) return null;

  const catalog = new Map(catalogFor(context.equipment).map(exercise => [exercise.name, exercise]));
  const selected = new Set(context.muscles);
  const seen = new Set<string>();
  const exercises: PlanExercise[] = [];

  for (const entry of value.exercises) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const definition = catalog.get(name);
    if (!definition || !selected.has(definition.muscle) || seen.has(name)) continue;

    const sets = strictInt(item.sets, 2, 5);
    const reps = strictInt(item.reps, 5, 30);
    if (sets === null || reps === null) continue;

    seen.add(name);
    exercises.push({ name, muscle: definition.muscle, sets, reps });
  }

  if (exercises.length < 2 || exercises.length > 6) return null;
  const covered = new Set(exercises.map(exercise => exercise.muscle));
  if (!context.muscles.every(muscle => covered.has(muscle))) return null;
  if (FORBIDDEN.test([title, summary, ...exercises.map(exercise => exercise.name)].join(" "))) return null;

  return { title, summary, exercises, warning };
}

function systemPromptWeekly(locale: Locale): string {
  const language = locale === "en" ? "English" : "Polish";
  const warning = locale === "en" ? "not medical advice" : "to nie jest porada medyczna";
  return [
    "You are the training assistant in FitQuest. You are not a doctor or dietitian.",
    "Use only the numbers in the supplied JSON context. Never invent missing data.",
    "Context keys: daysPerWeek is the planned number of workouts per week, not days remaining.",
    "workoutsThisWeek is completed workouts this week; streak is consecutive active days.",
    "muscleSets are completed sets per muscle this week; daysSinceMuscle is days since that muscle was trained.",
    "todayCalories and todayProtein are consumed today; targetCalories and targetProtein are daily targets.",
    "Do not diagnose, do not promise results, do not recommend extreme diets.",
    `Answer in ${language}.`,
    "Write a specific summary and at most 3 concrete, non-repeating actions, each under 140 characters.",
    "Return only JSON with exactly these keys:",
    `{"headline":"short title","summary":"2-4 sentences","actions":["...","...","..."],"warning":"${warning}"}`,
  ].join(" ");
}

function systemPromptPlan(locale: Locale): string {
  const language = locale === "en" ? "English" : "Polish";
  const warning = locale === "en" ? "not medical advice" : "to nie jest porada medyczna";
  return [
    "You are the workout planner in FitQuest. You are not a doctor or physiotherapist.",
    "Build today's strength workout only for the muscles listed in context.muscles.",
    "Use ONLY exercise names from the supplied catalog. Never invent exercises.",
    "Respect context.equipment and context.level; use daysSinceMuscle to avoid overloading a muscle trained today.",
    "Prefer 1-2 exercises per selected muscle, compounds first, for 2-6 exercises total.",
    "Sets must be between 2 and 5; reps between 5 and 30. For core exercises 15-30 reps is fine.",
    "Do not diagnose, do not promise results, do not recommend extreme training.",
    `Answer in ${language}.`,
    "Return only JSON with exactly these keys:",
    `{"title":"short plan title","summary":"1-3 sentences","exercises":[{"name":"exact catalog name","sets":3,"reps":10}],"warning":"${warning}"}`,
  ].join(" ");
}

function userPayload(kind: AiKind, context: CoachContext | PlanContext): string {
  if (kind === "weekly_review") {
    return JSON.stringify({ kind, context });
  }
  return JSON.stringify({
    kind,
    context,
    catalog: catalogFor((context as PlanContext).equipment),
  });
}

async function callGroq(
  kind: AiKind,
  context: CoachContext | PlanContext,
): Promise<string | null> {
  const apiKey = GROQ_API_KEY;
  if (!apiKey) {
    console.warn("ai_coach groq_key_missing");
    return null;
  }

  // Modele rozumujące (np. gpt-oss) zużywają tokeny na reasoning, dlatego
  // limit jest wyższy niż długość samej odpowiedzi. Gdy JSON mode odrzuci
  // pustą generację, druga próba idzie bez response_format, a parser i tak
  // wyciąga JSON z odpowiedzi.
  let jsonMode = true;
  const maxTokens = kind === "weekly_review" ? 1200 : 1100;
  const system = kind === "weekly_review"
    ? systemPromptWeekly(context.locale)
    : systemPromptPlan(context.locale);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const body: Record<string, unknown> = {
      model: GROQ_MODEL,
      temperature: 0.2,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: userPayload(kind, context) },
      ],
    };
    if (jsonMode) body.response_format = { type: "json_object" };

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });

    if (response.ok) {
      const payload = await response.json();
      const content = payload?.choices?.[0]?.message?.content;
      if (typeof content === "string") return content;
      console.warn("ai_coach groq_empty_content");
      return null;
    }

    const detail = await response.text().catch(() => "");
    console.warn("ai_coach groq_http", response.status, detail.slice(0, 300));

    if (response.status === 400 && jsonMode && detail.includes("json_validate_failed") && attempt === 0) {
      jsonMode = false;
      continue;
    }

    if ((response.status === 429 || response.status >= 500) && attempt === 0) {
      await new Promise(resolve => setTimeout(resolve, 500));
      continue;
    }
    return null;
  }
  return null;
}

async function callCloudflare(
  kind: AiKind,
  context: CoachContext | PlanContext,
): Promise<string | null> {
  const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const apiToken = Deno.env.get("CLOUDFLARE_API_TOKEN");
  if (!accountId || !apiToken) return null;

  const system = kind === "weekly_review"
    ? systemPromptWeekly(context.locale)
    : systemPromptPlan(context.locale);

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${CLOUDFLARE_MODEL}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          { role: "system", content: system },
          { role: "user", content: userPayload(kind, context) },
        ],
        temperature: 0.2,
        max_tokens: kind === "weekly_review" ? 420 : 900,
      }),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    }
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.warn("ai_coach cloudflare_http", response.status, detail.slice(0, 300));
    return null;
  }
  const payload = await response.json();
  const content = payload?.result?.response;
  if (typeof content !== "string") {
    console.warn("ai_coach cloudflare_empty_content");
    return null;
  }
  return content;
}

function rowToInsight(row: Record<string, unknown>): CoachInsight | null {
  const headline = typeof row.headline === "string" ? row.headline : "";
  const summary = typeof row.summary === "string" ? row.summary : "";
  const actions = Array.isArray(row.actions)
    ? row.actions.filter((action): action is string => typeof action === "string")
    : [];
  if (!headline || !summary || actions.length < 1) return null;
  return {
    headline,
    summary,
    actions,
    warning: typeof row.warning === "string" ? row.warning : undefined,
    model: typeof row.model === "string" ? row.model : undefined,
  };
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }

  const started = Date.now();
  const authHeader = request.headers.get("Authorization");
  if (!authHeader) return json({ error: "unauthorized" }, 401);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    { global: { headers: { Authorization: authHeader } } }
  );

  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const admin = serviceRoleKey
    ? createClient(Deno.env.get("SUPABASE_URL") ?? "", serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return json({ error: "unauthorized" }, 401);

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("ai_enabled, ai_consent_at")
    .eq("id", user.id)
    .single();

  if (profileError || !profile?.ai_enabled || !profile.ai_consent_at) {
    return json({ error: "consent_required" }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }

  const kind = body.kind;
  if (kind !== "weekly_review" && kind !== "workout_plan") {
    return json({ error: "unsupported_kind" }, 400);
  }

  let weeklyContext: CoachContext | null = null;
  let planContext: PlanContext | null = null;
  let periodKey = "";
  let contextHash = "";

  try {
    if (kind === "weekly_review") {
      weeklyContext = sanitizeContext(body.context);
      periodKey = isoWeekKey(todayKey());
      contextHash = await sha256(JSON.stringify({ promptVersion: PROMPT_VERSION, context: weeklyContext }));
    } else {
      planContext = sanitizePlanContext(body.context);
    }
  } catch {
    return json({ error: "invalid_context" }, 400);
  }

  const force = body.force === true;

  const { data: usage } = await supabase
    .from("ai_usage")
    .select("count")
    .eq("user_id", user.id)
    .eq("usage_date", todayKey())
    .maybeSingle();
  const remainingBefore = Math.max(0, USER_DAILY_LIMIT - (Number(usage?.count) || 0));

  if (kind === "weekly_review" && !force && weeklyContext) {
    const { data: cachedRows } = await supabase
      .from("ai_insights")
      .select("headline, summary, actions, warning, model")
      .eq("user_id", user.id)
      .eq("kind", "weekly_review")
      .eq("period_key", periodKey)
      .eq("context_hash", contextHash)
      .eq("prompt_version", PROMPT_VERSION)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1);

    const cached = cachedRows?.[0] ? rowToInsight(cachedRows[0] as Record<string, unknown>) : null;
    if (cached) {
      return json({ insight: cached, cached: true, remaining: remainingBefore });
    }
  }

  if (!admin) {
    console.error("ai_coach service_role_key_missing");
    return json({ error: "server_misconfigured" }, 503);
  }

  const { data: allowed, error: quotaError } = await admin.rpc("consume_ai_quota", {
    p_user_id: user.id,
    p_user_limit: USER_DAILY_LIMIT,
    p_global_limit: GLOBAL_DAILY_LIMIT,
  });

  if (quotaError) {
    console.error("ai_coach quota_failed", quotaError.message, quotaError.code);
    return json({ error: "quota_check_failed" }, 503);
  }
  if (allowed !== true) {
    return json({ error: "quota_exceeded", remaining: 0 }, 429);
  }

  if (kind === "weekly_review" && weeklyContext) {
    let insight: CoachInsight | null = null;
    let modelUsed = "";

    try {
      const content = await callGroq("weekly_review", weeklyContext);
      if (content) {
        insight = parseModelJson(content);
        if (insight) modelUsed = GROQ_MODEL;
      }
    } catch (error) {
      console.warn("ai_coach groq_failed", error instanceof Error ? error.message : "unknown");
    }

    if (!insight) {
      try {
        const content = await callCloudflare("weekly_review", weeklyContext);
        if (content) {
          insight = parseModelJson(content);
          if (insight) modelUsed = CLOUDFLARE_MODEL;
        }
      } catch (error) {
        console.warn("ai_coach cloudflare_failed", error instanceof Error ? error.message : "unknown");
      }
    }

    if (!insight) {
      console.log(JSON.stringify({
        event: "ai_coach",
        status: "provider_unavailable",
        latency_ms: Date.now() - started,
      }));
      return json({ error: "provider_unavailable", remaining: Math.max(0, remainingBefore - 1) }, 502);
    }

    const expiry = new Date(Date.now() + 7 * 86_400_000).toISOString();
    const { error: cacheError } = await admin.from("ai_insights").upsert({
      user_id: user.id,
      kind: "weekly_review",
      period_key: periodKey,
      context_hash: contextHash,
      prompt_version: PROMPT_VERSION,
      model: modelUsed,
      source: "llm",
      headline: insight.headline,
      summary: insight.summary,
      actions: insight.actions,
      warning: insight.warning ?? null,
      expires_at: expiry,
    }, {
      onConflict: "user_id,kind,period_key,context_hash,prompt_version",
    });

    if (cacheError) {
      console.warn("ai_coach cache_write_failed", cacheError.message);
    }

    console.log(JSON.stringify({
      event: "ai_coach",
      status: "ok",
      model: modelUsed,
      latency_ms: Date.now() - started,
      actions: insight.actions.length,
    }));

    return json({
      insight: { ...insight, source: "llm", model: modelUsed },
      cached: false,
      remaining: Math.max(0, remainingBefore - 1),
    });
  }

  if (kind === "workout_plan" && planContext) {
    let plan: PlanPayload | null = null;
    let modelUsed = "";

    try {
      const content = await callGroq("workout_plan", planContext);
      if (content) {
        plan = parsePlanJson(content, planContext);
        if (plan) modelUsed = GROQ_MODEL;
      }
    } catch (error) {
      console.warn("ai_coach_plan groq_failed", error instanceof Error ? error.message : "unknown");
    }

    if (!plan) {
      try {
        const content = await callCloudflare("workout_plan", planContext);
        if (content) {
          plan = parsePlanJson(content, planContext);
          if (plan) modelUsed = CLOUDFLARE_MODEL;
        }
      } catch (error) {
        console.warn("ai_coach_plan cloudflare_failed", error instanceof Error ? error.message : "unknown");
      }
    }

    if (!plan) {
      console.log(JSON.stringify({
        event: "ai_coach_plan",
        status: "provider_unavailable",
        prompt_version: PLAN_PROMPT_VERSION,
        latency_ms: Date.now() - started,
      }));
      return json({ error: "provider_unavailable", remaining: Math.max(0, remainingBefore - 1) }, 502);
    }

    console.log(JSON.stringify({
      event: "ai_coach_plan",
      status: "ok",
      model: modelUsed,
      prompt_version: PLAN_PROMPT_VERSION,
      latency_ms: Date.now() - started,
      exercises: plan.exercises.length,
      muscles: planContext.muscles.length,
    }));

    return json({
      plan: { ...plan, source: "llm" },
      cached: false,
      remaining: Math.max(0, remainingBefore - 1),
      model: modelUsed,
    });
  }

  return json({ error: "unsupported_kind" }, 400);
});
