# ConceptMaster Geonho Handoff

## What This Is

ConceptMaster is a CodeFair demo app for:

> AI 오답 코치: 오답 데이터를 바탕으로 AI가 약점 개념과 복습 순서를 추천하는 맞춤 재학습 시스템

The core idea should stay the same: students often repeat the same concept mistake, not the same exact question.

## Current Status

- Web app runs locally at `http://localhost:4173`.
- `npm test` passes.
- The app has a server-only Manus API adapter.
- If Manus is missing, slow, or fails, the app falls back to deterministic rule-based diagnosis.
- The browser must never receive the Manus API key.

## How To Run

```powershell
npm install
npm test
Copy-Item .env.example .env
notepad .env
npm start
```

Open:

```text
http://localhost:4173
```

## Manus API Setup

Do not put the API key in HTML or browser JavaScript.

Put it only in `.env`:

```text
MANUS_API_KEY=your_real_key_here
MANUS_API_BASE_URL=https://api.manus.ai
MANUS_AGENT_PROFILE=manus-1.6-lite
MANUS_REQUEST_TIMEOUT_MS=15000
MANUS_POLL_INTERVAL_MS=2000
MANUS_MAX_POLLS=30
MANUS_DIAGNOSIS_TIMEOUT_MS=90000
```

`.env` is intentionally excluded from the handoff zip. The real key should be shared separately and rotated after public demos.

## Files To Study First

- `src/server.mjs`: static server and `/api/diagnose` route.
- `src/manusClient.js`: Manus v2 task API adapter.
- `src/diagnosis.js`: Manus success path plus fallback.
- `src/learning.js`: learning events, concept stats, review scheduling.
- `src/problems.js`: vetted problem bank and same-concept retry logic.
- `src/app.js`: browser UI and judge demo flow.
- `tests/concept-master.test.mjs`: acceptance tests.

## Current Demo Flow

1. Press `심사용 데모 시작`.
2. The app records an intentional wrong answer.
3. Manus or fallback diagnoses the mistake.
4. The app recommends another problem with the same concept.
5. The dashboard shows weakness, repeated mistake TOP3, review concept, cause distribution, and improvement evidence.

## Next Work Priority

1. Expand the problem bank from 6 problems to 20-30 vetted problems.
2. Make the judge demo faster by showing a loading state while Manus is thinking.
3. Add a visible `Manus 연결됨 / fallback 사용 중` status label for judges.
4. Add a short presentation script and before/after evidence section.
5. Prepare a deployable version without exposing `.env`.

## Gemini Antigravity Prompt

```text
You are continuing ConceptMaster, a Korean CodeFair web app. Keep the existing idea unchanged: AI 오답 코치, a system that stores wrong-answer data and recommends weak concepts, review order, and same-concept retry problems.

Open the project, run npm test first, and preserve all existing tests. Do not put MANUS_API_KEY in HTML or browser JS. The key belongs only in .env and server code.

Improve the app in this order:
1. Expand src/problems.js to 20-30 vetted Korean demo problems across math, science, and English.
2. Add tests for every new problem: subject, concept, level, options, answer index, explanation.
3. Add a visible AI status label: Manus API connected, fallback mode, or loading.
4. Make the judge demo understandable in 90 seconds: wrong answer, AI diagnosis, same-concept retry, success, dashboard improvement.
5. Do not add friend, XP, tier, or decoration before the evidence screens are strong.

Acceptance criteria:
- npm test passes.
- Manus key is never exposed to frontend files.
- The app works without Manus through fallback.
- With Manus key configured, /api/diagnose can return source=manus_api.
- The first screen clearly shows 오늘의 AI 약점 진단, 반복 오답 개념 TOP3, 재학습 후 오답률 변화, 오늘 복습할 개념, and 오답 원인 분포.
```
