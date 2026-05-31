import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import {
  calculateConceptStats,
  calculateImprovementRate,
  buildDashboardModel,
  createLearningEvent,
  getMistakeReasonDistribution,
  getTopRepeatedMistakeConcepts,
  scheduleNextReview,
} from "../src/learning.js";
import {
  diagnoseMistake,
  fallbackDiagnosis,
} from "../src/diagnosis.js";
import { ManusAiClient } from "../src/manusClient.js";
import {
  createTemplateProblem,
  getProblems,
  recommendNextProblem,
  validateProblemBank,
} from "../src/problems.js";
import { isSafeStaticPath } from "../src/staticSecurity.js";

test("problem bank is complete enough for a judged demo and passes QA", () => {
  const problems = getProblems();
  assert.ok(problems.length >= 6, "demo needs at least six vetted problems");

  const result = validateProblemBank(problems);
  assert.deepEqual(result.issues, []);
});

test("learning events preserve required CodeFair evidence fields", () => {
  const problem = getProblems()[0];
  const event = createLearningEvent({
    problem,
    selectedAnswer: 0,
    mistakeReason: "concept_misunderstanding",
    aiDiagnosis: {
      reason: "concept_misunderstanding",
      conceptGap: "분모가 다른 분수의 통분",
      evidence: "분모끼리 더하는 오답을 선택함",
      recommendation: "통분 후 분자를 더하는 문제를 재학습",
      nextAction: "same_concept_retry",
      confidence: 0.82,
    },
    now: new Date("2026-05-31T09:00:00+09:00"),
  });

  assert.equal(event.questionId, problem.id);
  assert.equal(event.subject, problem.subject);
  assert.equal(event.concept, problem.concept);
  assert.equal(event.selectedAnswer, 0);
  assert.equal(event.correctAnswer, problem.answer);
  assert.equal(event.isCorrect, false);
  assert.equal(event.mistakeReason, "concept_misunderstanding");
  assert.equal(event.aiDiagnosis.reason, "concept_misunderstanding");
  assert.equal(event.retryResult, "needs_retry");
  assert.equal(event.nextReviewAt, "2026-05-31");
});

test("dashboard metrics expose concept error rate, reason distribution, repeated mistakes, and improvement", () => {
  const problems = getProblems();
  const [fractionsA, fractionsB, motion] = problems;
  const events = [
    createLearningEvent({ problem: fractionsA, selectedAnswer: 0, mistakeReason: "concept_misunderstanding", now: new Date("2026-05-31") }),
    createLearningEvent({ problem: fractionsB, selectedAnswer: 1, mistakeReason: "calculation_error", now: new Date("2026-05-31") }),
    createLearningEvent({ problem: fractionsB, selectedAnswer: fractionsB.answer, mistakeReason: "", now: new Date("2026-05-31") }),
    createLearningEvent({ problem: motion, selectedAnswer: motion.answer, mistakeReason: "", now: new Date("2026-05-31") }),
  ];

  const stats = calculateConceptStats(events);
  assert.equal(stats[fractionsA.concept].attempts, 3);
  assert.equal(stats[fractionsA.concept].mistakes, 2);
  assert.equal(stats[fractionsA.concept].mistakeRate, 67);

  assert.deepEqual(getMistakeReasonDistribution(events), {
    concept_misunderstanding: 1,
    calculation_error: 1,
  });

  assert.equal(getTopRepeatedMistakeConcepts(events, 1)[0].concept, fractionsA.concept);
  assert.equal(calculateImprovementRate(3, 1), 67);
});

test("review schedule moves from same-day retry to 1, 3, and 7 day reviews", () => {
  const base = new Date("2026-05-31T09:00:00+09:00");
  assert.equal(scheduleNextReview({ isCorrect: false, priorSuccessStreak: 0, now: base }), "2026-05-31");
  assert.equal(scheduleNextReview({ isCorrect: true, priorSuccessStreak: 0, now: base }), "2026-06-01");
  assert.equal(scheduleNextReview({ isCorrect: true, priorSuccessStreak: 1, now: base }), "2026-06-03");
  assert.equal(scheduleNextReview({ isCorrect: true, priorSuccessStreak: 2, now: base }), "2026-06-07");
});

test("dashboard model exposes today's review concepts from due learning events", () => {
  const problems = getProblems();
  const [fractionsA, fractionsB, motion] = problems;
  const events = [
    createLearningEvent({ problem: fractionsA, selectedAnswer: 0, mistakeReason: "concept_misunderstanding", now: new Date("2026-05-31") }),
    createLearningEvent({ problem: fractionsB, selectedAnswer: fractionsB.answer, now: new Date("2026-05-31") }),
    createLearningEvent({ problem: motion, selectedAnswer: motion.answer, now: new Date("2026-05-31") }),
  ];

  const model = buildDashboardModel(events, problems, { today: "2026-05-31" });

  assert.ok(Array.isArray(model.dueReviewConcepts));
  assert.equal(model.dueReviewConcepts[0].concept, fractionsA.concept);
  assert.equal(model.dueReviewConcepts[0].dueCount, 1);
  assert.equal(model.dueReviewConcepts[0].source, "learning_events");
});

test("wrong answers recommend another same-concept problem before generating unverified templates", () => {
  const problems = getProblems();
  const [fractionsA, fractionsB] = problems;
  const events = [
    createLearningEvent({ problem: fractionsA, selectedAnswer: 0, mistakeReason: "concept_misunderstanding", now: new Date("2026-05-31") }),
  ];

  const recommendation = recommendNextProblem({
    events,
    problems,
    currentQuestionId: fractionsA.id,
  });

  assert.equal(recommendation.problem.id, fractionsB.id);
  assert.equal(recommendation.reason, "same_concept_retry");
  assert.equal(recommendation.problem.reviewStatus, "vetted");

  const generated = recommendNextProblem({
    events,
    problems: [fractionsA],
    currentQuestionId: fractionsA.id,
  });

  assert.equal(generated.problem.reviewStatus, "needs_review");
  assert.equal(generated.problem.generatedFrom, fractionsA.id);
  assert.match(generated.problem.reviewLabel, /검수 필요/);
});

test("template-generated similar problems are clearly excluded from vetted QA status", () => {
  const sourceProblem = getProblems()[0];
  const generated = createTemplateProblem({ sourceProblem, sequence: 2 });

  assert.equal(generated.reviewStatus, "needs_review");
  assert.equal(generated.generatedFrom, sourceProblem.id);
  assert.equal(validateProblemBank([sourceProblem, generated]).status, "PASS");
});

test("AI diagnosis uses Manus adapter success and falls back safely on failure", async () => {
  const problem = getProblems()[0];
  const manuscript = {
    reason: "problem_interpretation",
    conceptGap: "문제 조건을 먼저 읽는 전략",
    evidence: "더 필요한 양을 묻는 조건을 놓침",
    recommendation: "조건 표시 후 식 세우기",
    nextAction: "same_concept_retry",
    confidence: 0.91,
  };
  const okClient = { diagnose: async () => manuscript };

  assert.deepEqual(await diagnoseMistake({ problem, selectedAnswer: 0, client: okClient }), manuscript);

  const brokenClient = { diagnose: async () => { throw new Error("network"); } };
  const fallback = await diagnoseMistake({ problem, selectedAnswer: 0, client: brokenClient });
  assert.equal(fallback.nextAction, "same_concept_retry");
  assert.ok(["concept_misunderstanding", "calculation_error", "problem_interpretation", "memory_gap"].includes(fallback.reason));
  assert.equal(fallback.source, "rule_based_fallback");
});

test("AI diagnosis falls back on empty or slow Manus responses", async () => {
  const problem = getProblems()[0];
  const emptyClient = { diagnose: async () => ({}) };
  const emptyFallback = await diagnoseMistake({ problem, selectedAnswer: 0, client: emptyClient });
  assert.equal(emptyFallback.source, "rule_based_fallback");

  const slowClient = { diagnose: async () => new Promise((resolve) => setTimeout(resolve, 50, {
    reason: "calculation_error",
    conceptGap: "late response",
    evidence: "late response",
    recommendation: "late response",
    nextAction: "same_concept_retry",
  })) };
  const slowFallback = await diagnoseMistake({ problem, selectedAnswer: 0, client: slowClient, timeoutMs: 5 });
  assert.equal(slowFallback.source, "rule_based_fallback");
});

test("Manus client uses official v2 task API with server-only key header", async () => {
  const problem = getProblems()[0];
  const calls = [];
  const diagnosis = {
    reason: "concept_misunderstanding",
    conceptGap: "분모 통분",
    evidence: "학생이 2/7을 선택했습니다.",
    recommendation: "같은 개념 문제를 다시 풀어 보세요.",
    nextAction: "same_concept_retry",
    confidence: 0.88,
  };
  const client = new ManusAiClient({
    apiKey: "test-manus-key",
    baseUrl: "https://api.manus.ai",
    pollIntervalMs: 1,
    maxPolls: 1,
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      if (String(url).endsWith("/v2/task.create")) {
        return jsonResponse({ ok: true, task_id: "task_123" });
      }
      if (String(url).includes("/v2/task.listMessages")) {
        return jsonResponse({
          messages: [
            {
              type: "structured_output_result",
              structured_output_result: {
                success: true,
                value: diagnosis,
              },
            },
          ],
        });
      }
      throw new Error(`unexpected url ${url}`);
    },
  });

  const result = await client.diagnose({
    problem,
    selectedAnswer: 0,
    selectedOption: problem.options[0],
    correctAnswer: problem.answer,
    correctOption: problem.options[problem.answer],
  });

  assert.equal(result.source, "manus_api");
  assert.equal(result.taskId, "task_123");
  assert.equal(calls[0].url, "https://api.manus.ai/v2/task.create");
  assert.equal(calls[0].options.headers["x-manus-api-key"], "test-manus-key");
  assert.equal(calls[0].options.headers.authorization, undefined);
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.structured_output_schema.additionalProperties, false);
  assert.match(body.message.content[0].text, /ConceptMaster/);
  assert.match(calls[1].url, /\/v2\/task\.listMessages\?task_id=task_123/);
});

test("Manus client reads polling timeout configuration from server environment", () => {
  const previous = {
    MANUS_REQUEST_TIMEOUT_MS: process.env.MANUS_REQUEST_TIMEOUT_MS,
    MANUS_POLL_INTERVAL_MS: process.env.MANUS_POLL_INTERVAL_MS,
    MANUS_MAX_POLLS: process.env.MANUS_MAX_POLLS,
  };

  process.env.MANUS_REQUEST_TIMEOUT_MS = "17000";
  process.env.MANUS_POLL_INTERVAL_MS = "2500";
  process.env.MANUS_MAX_POLLS = "40";

  try {
    const client = new ManusAiClient({ apiKey: "test-key", fetchImpl: async () => jsonResponse({}) });
    assert.equal(client.requestTimeoutMs, 17000);
    assert.equal(client.pollIntervalMs, 2500);
    assert.equal(client.maxPolls, 40);
  } finally {
    restoreEnv(previous);
  }
});

test("fallback diagnosis is deterministic enough for offline demo mode", () => {
  const problem = getProblems()[0];
  const diagnosis = fallbackDiagnosis({ problem, selectedAnswer: 0 });
  assert.equal(diagnosis.reason, "concept_misunderstanding");
  assert.match(diagnosis.recommendation, /같은 개념/);
});

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function restoreEnv(snapshot) {
  for (const [key, value] of Object.entries(snapshot)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

test("Manus credentials are kept out of browser-delivered files", async () => {
  const browserFiles = [
    "index.html",
    "styles.css",
    "src/app.js",
    "src/diagnosis.js",
    "src/learning.js",
    "src/problems.js",
  ];

  for (const file of browserFiles) {
    const text = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.equal(text.includes("MANUS_API_KEY"), false, `${file} must not reference MANUS_API_KEY`);
    assert.equal(text.includes("Bearer "), false, `${file} must not contain bearer auth wiring`);
  }
});

test("static server path guard blocks env and other dotfiles", () => {
  assert.equal(isSafeStaticPath("index.html"), true);
  assert.equal(isSafeStaticPath("src/app.js"), true);
  assert.equal(isSafeStaticPath(".env"), false);
  assert.equal(isSafeStaticPath(".env.example"), false);
  assert.equal(isSafeStaticPath("src/.secret"), false);
  assert.equal(isSafeStaticPath("../server.mjs"), false);
});

test("HTML evidence screen includes review concepts, mistake reason selection, and bounded AI wording", async () => {
  const [html, appText, readme] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../src/app.js", import.meta.url), "utf8"),
    readFile(new URL("../README.md", import.meta.url), "utf8"),
  ]);
  const publicCopy = `${html}\n${appText}\n${readme}`;

  assert.match(html, /id="today-review-concepts"/);
  assert.match(html, /오답 원인 선택/);
  assert.match(html, /id="mistake-reason-select"/);
  assert.match(publicCopy, /오답 데이터를 바탕으로 AI가 약점 개념과 복습 순서를 추천/);
  assert.equal(publicCopy.includes("AI가 모든 것을 해결한다"), false);
});
