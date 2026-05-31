export class ManusAiClient {
  constructor({
    baseUrl = process.env.MANUS_API_BASE_URL || process.env.MANUS_API_URL || "https://api.manus.ai",
    apiKey = process.env.MANUS_API_KEY,
    agentProfile = process.env.MANUS_AGENT_PROFILE || "manus-1.6-lite",
    fetchImpl = globalThis.fetch,
    requestTimeoutMs = Number(process.env.MANUS_REQUEST_TIMEOUT_MS || 15_000),
    pollIntervalMs = Number(process.env.MANUS_POLL_INTERVAL_MS || 2_000),
    maxPolls = Number(process.env.MANUS_MAX_POLLS || 30),
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiKey = apiKey;
    this.agentProfile = agentProfile;
    this.fetchImpl = fetchImpl;
    this.requestTimeoutMs = requestTimeoutMs;
    this.pollIntervalMs = pollIntervalMs;
    this.maxPolls = maxPolls;
  }

  async diagnose(payload) {
    if (!this.apiKey) {
      throw new Error("MANUS_API_KEY is not configured");
    }

    const created = await this.postJson("/v2/task.create", {
      title: "ConceptMaster 오답 진단",
      hide_in_task_list: true,
      share_visibility: "private",
      agent_profile: this.agentProfile,
      message: {
        content: [
          {
            type: "text",
            text: buildPrompt(payload),
          },
        ],
      },
      structured_output_schema: diagnosisSchema,
    });

    if (!created?.ok || !created?.task_id) {
      throw new Error("Manus task.create did not return task_id");
    }

    return this.pollDiagnosis(created.task_id);
  }

  async postJson(path, body) {
    const response = await this.request(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify(body),
    });
    return response.json();
  }

  async getJson(path, query = {}) {
    const url = new URL(`${this.baseUrl}${path}`);
    Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, String(value)));
    const response = await this.request(url, {
      method: "GET",
      headers: { "x-manus-api-key": this.apiKey },
    });
    return response.json();
  }

  async request(url, options) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.requestTimeoutMs);
    try {
      const response = await this.fetchImpl(url, { ...options, signal: controller.signal });
      if (!response.ok) throw new Error(`Manus API failed: ${response.status}`);
      return response;
    } finally {
      clearTimeout(timeout);
    }
  }

  headers() {
    return {
      "content-type": "application/json",
      "x-manus-api-key": this.apiKey,
    };
  }

  async pollDiagnosis(taskId) {
    for (let attempt = 0; attempt < this.maxPolls; attempt += 1) {
      const data = await this.getJson("/v2/task.listMessages", {
        task_id: taskId,
        order: "desc",
        limit: 20,
      });
      const diagnosis = parseDiagnosis(data);
      if (diagnosis) return { ...diagnosis, source: "manus_api", taskId };

      const status = latestAgentStatus(data?.messages);
      if (status === "error") throw new Error("Manus task ended with error");
      if (status === "waiting") throw new Error("Manus task is waiting for user input");
      if (status === "stopped") throw new Error("Manus task stopped without structured diagnosis");

      await sleep(this.pollIntervalMs);
    }

    throw new Error("Manus task timed out before structured diagnosis");
  }
}

const diagnosisSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    reason: {
      type: "string",
      enum: ["concept_misunderstanding", "calculation_error", "problem_interpretation", "memory_gap"],
    },
    conceptGap: { type: "string" },
    evidence: { type: "string" },
    recommendation: { type: "string" },
    nextAction: { type: "string", enum: ["same_concept_retry", "review_later", "teacher_check"] },
    confidence: { type: "number" },
  },
  required: ["reason", "conceptGap", "evidence", "recommendation", "nextAction", "confidence"],
};

function buildPrompt(payload) {
  return [
    "너는 ConceptMaster의 AI 오답 코치다.",
    "학생 답안 데이터를 보고 같은 개념 실수를 줄이기 위한 짧은 진단을 만든다.",
    "정답을 바로 설명하는 것보다 왜 같은 개념을 반복해서 틀렸는지, 다음에 어떤 복습을 해야 하는지를 판단한다.",
    "반드시 structured_output_schema 형식으로만 응답한다.",
    "",
    `문제 ID: ${payload.problem.id}`,
    `과목: ${payload.problem.subjectKo}`,
    `개념: ${payload.problem.conceptKo}`,
    `문항: ${payload.problem.question}`,
    `보기: ${payload.problem.options.map((option, index) => `${index}. ${option}`).join(" / ")}`,
    `학생 선택 index: ${payload.selectedAnswer}`,
    `학생 선택 보기: ${payload.selectedOption}`,
    `정답 index: ${payload.correctAnswer}`,
    `정답 보기: ${payload.correctOption}`,
    `해설: ${payload.problem.explanation}`,
  ].join("\n");
}

function parseDiagnosis(data) {
  const structured = data?.messages?.find((message) =>
    message.type === "structured_output_result" && message.structured_output_result?.success
  )?.structured_output_result?.value;
  if (structured) return structured;

  const raw = data?.diagnosis || data?.output || data?.choices?.[0]?.message?.content || data?.assistant_message?.content;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (raw?.reason) return raw;
  return null;
}

function latestAgentStatus(messages = []) {
  return messages.find((message) => message.type === "status_update")?.status_update?.agent_status;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
