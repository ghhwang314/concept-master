# ConceptMaster CodeFair

AI 오답 코치: 오답 데이터를 바탕으로 AI가 약점 개념과 복습 순서를 추천하는 맞춤 재학습 시스템.

## Run

```powershell
npm test
Copy-Item .env.example .env
# Edit .env and put the real MANUS_API_KEY there.
npm start
```

Open `http://localhost:4173`.

## Manus API Boundary

- `MANUS_API_KEY` is read only by `src/server.mjs` through `.env` or process environment.
- `ManusAiClient` calls the Manus v2 task API through `https://api.manus.ai/v2/task.create` and polls `task.listMessages`.
- The browser never receives the API key.
- If Manus API is missing, slow, or invalid, the app uses deterministic rule-based diagnosis so the judge demo remains available.

## CodeFair Demo Flow

1. Click `심사용 데모 시작`.
2. The app records an intentional wrong answer.
3. AI/fallback diagnosis explains the likely mistake reason.
4. The app retries the same concept.
5. The dashboard shows concept mistake data, today's review concepts, and improvement evidence.
