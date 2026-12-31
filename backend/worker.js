/**
 * Ledgera AI Gateway — Cloudflare Worker
 *
 * Phase 1: authenticated command intake + task planning.
 * This gateway deliberately does NOT execute external actions yet.
 * Keep provider secrets in Worker environment variables, never in GitHub Pages.
 *
 * Required Worker secrets/vars:
 *   SUPABASE_URL, SUPABASE_ANON_KEY, OPENAI_API_KEY
 *   ALLOWED_ORIGIN (e.g. https://praxides923-hub.github.io)
 * Optional vars:
 *   OPENAI_MODEL (defaults to gpt-4o-mini)
 */

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };
const MAX_PROMPT_CHARS = 6000;

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...extra },
  });
}

function corsHeaders(origin, env) {
  const allowed = env.ALLOWED_ORIGIN || "";
  const permitted = origin && origin === allowed ? origin : "null";
  return {
    "access-control-allow-origin": permitted,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-max-age": "86400",
    "vary": "Origin",
  };
}

async function authenticate(request, env) {
  const auth = request.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error("Authentication service is not configured.");
  }

  const response = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/user", {
    headers: {
      authorization: auth,
      apikey: env.SUPABASE_ANON_KEY,
    },
  });
  if (!response.ok) return null;
  const user = await response.json();
  return user && user.id ? { id: user.id, email: user.email || null } : null;
}

function systemPrompt() {
  return [
    "You are Ledgera's task-planning brain.",
    "Convert the user's request into a safe, practical execution plan.",
    "Do not claim that any work has been executed.",
    "Only propose capabilities from this allowlist: canva_design, spreadsheet_analysis, document_creation, data_validation, project_scheduling, website_research.",
    "If the request needs an unavailable integration, mark it blocked and explain the missing connection.",
    "Require human approval for publishing, sending messages, purchases, payments, deleting data, changing permissions, or actions affecting other people.",
    "Never request passwords, API keys, payment card details, or one-time codes.",
    "Return valid JSON only with keys: summary, status, steps, required_connections, approval_required, approval_reason.",
    "status must be one of: ready_for_review, needs_connection, needs_clarification.",
    "steps must be an array of short strings; required_connections an array of strings; approval_required a boolean."
  ].join(" ");
}

async function planCommand(prompt, env) {
  if (!env.OPENAI_API_KEY) throw new Error("AI model connection is not configured.");
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: "Bearer " + env.OPENAI_API_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt() },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error("AI provider returned an error (" + response.status + "): " + detail.slice(0, 300));
  }

  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("The AI provider returned an empty plan.");
  return JSON.parse(content);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin") || "";
    const cors = corsHeaders(origin, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ service: "Ledgera AI Gateway", status: "online", mode: "planning_only" }, 200, cors);
    }

    if (request.method !== "POST" || url.pathname !== "/v1/command") {
      return json({ error: "Route not found." }, 404, cors);
    }

    if (origin && env.ALLOWED_ORIGIN && origin !== env.ALLOWED_ORIGIN) {
      return json({ error: "Origin not allowed." }, 403, cors);
    }

    try {
      const user = await authenticate(request, env);
      if (!user) return json({ error: "Sign in is required." }, 401, cors);

      const body = await request.json().catch(() => ({}));
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      if (!prompt) return json({ error: "Enter an instruction first." }, 400, cors);
      if (prompt.length > MAX_PROMPT_CHARS) {
        return json({ error: "Instruction is too long. Maximum is " + MAX_PROMPT_CHARS + " characters." }, 413, cors);
      }

      const plan = await planCommand(prompt, env);
      return json({
        task_id: crypto.randomUUID(),
        user_id: user.id,
        created_at: new Date().toISOString(),
        execution_mode: "planning_only",
        plan,
        notice: "This first version creates and checks plans. It does not yet perform external actions.",
      }, 200, cors);
    } catch (error) {
      return json({ error: error.message || "Unexpected gateway error." }, 500, cors);
    }
  },
};
