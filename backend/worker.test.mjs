import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const ORIGIN = "https://praxides923-hub.github.io";
const ENV = {
  ALLOWED_ORIGIN: ORIGIN,
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_ANON_KEY: "test-anon-key",
  OPENAI_API_KEY: "test-openai-key",
};

test("health endpoint reports planning-only mode", async () => {
  const response = await worker.fetch(new Request("https://gateway.example/health", {
    headers: { origin: ORIGIN }
  }), ENV);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), ORIGIN);
  const body = await response.json();
  assert.equal(body.status, "online");
  assert.equal(body.mode, "planning_only");
});

test("command endpoint rejects requests from an unapproved website", async () => {
  const response = await worker.fetch(new Request("https://gateway.example/v1/command", {
    method: "POST",
    headers: { origin: "https://unapproved.example", authorization: "Bearer fake", "content-type": "application/json" },
    body: JSON.stringify({ prompt: "Make a report" })
  }), ENV);
  assert.equal(response.status, 403);
});

test("command endpoint requires sign-in", async () => {
  const response = await worker.fetch(new Request("https://gateway.example/v1/command", {
    method: "POST",
    headers: { origin: ORIGIN, "content-type": "application/json" },
    body: JSON.stringify({ prompt: "Make a report" })
  }), ENV);
  assert.equal(response.status, 401);
});

test("command endpoint validates empty and oversized instructions after authentication", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => new Response(JSON.stringify({ id: "user-1", email: "owner@example.test" }), { status: 200 });
  try {
    const empty = await worker.fetch(new Request("https://gateway.example/v1/command", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: "Bearer valid-token", "content-type": "application/json" },
      body: JSON.stringify({ prompt: "   " })
    }), ENV);
    assert.equal(empty.status, 400);

    const oversized = await worker.fetch(new Request("https://gateway.example/v1/command", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: "Bearer valid-token", "content-type": "application/json" },
      body: JSON.stringify({ prompt: "x".repeat(6001) })
    }), ENV);
    assert.equal(oversized.status, 413);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("authenticated command returns a plan but never claims execution", async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url) => {
    calls += 1;
    if (String(url).includes("/auth/v1/user")) {
      return new Response(JSON.stringify({ id: "user-1", email: "owner@example.test" }), { status: 200 });
    }
    return new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({
        summary: "Review a spreadsheet",
        status: "ready_for_review",
        steps: ["Inspect columns", "Check missing values"],
        required_connections: [],
        approval_required: false,
        approval_reason: ""
      }) } }]
    }), { status: 200 });
  };
  try {
    const response = await worker.fetch(new Request("https://gateway.example/v1/command", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: "Bearer valid-token", "content-type": "application/json" },
      body: JSON.stringify({ prompt: "Review my spreadsheet" })
    }), ENV);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.execution_mode, "planning_only");
    assert.ok(body.task_id);
    assert.match(body.notice, /does not yet perform external actions/i);
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
