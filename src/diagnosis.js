const VALID_REASONS = new Set([
  "concept_misunderstanding",
  "calculation_error",
  "problem_interpretation",
  "memory_gap",
]);

export async function diagnoseMistake({ problem, selectedAnswer, client, timeoutMs = 2500 }) {
  if (client?.diagnose) {
    try {
      const diagnosis = await withTimeout(client.diagnose({
        problem,
        selectedAnswer,
        selectedOption: problem.options[selectedAnswer],
        correctAnswer: problem.answer,
        correctOption: problem.options[problem.answer],
      }), timeoutMs);
      if (isValidDiagnosis(diagnosis)) return diagnosis;
    } catch {
      // Rule-based fallback keeps the judged demo available without Manus API.
    }
  }

  return fallbackDiagnosis({ problem, selectedAnswer });
}

function withTimeout(promise, timeoutMs) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error("diagnosis_timeout")), timeoutMs);
    }),
  ]);
}

export function fallbackDiagnosis({ problem, selectedAnswer }) {
  const selectedText = String(problem.options[selectedAnswer] || "");
  const questionText = `${problem.question} ${problem.explanation} ${selectedText}`;
  let reason = "concept_misunderstanding";
  let conceptGap = problem.conceptKo;
  let evidence = `선택한 답 "${selectedText}"이 정답 "${problem.options[problem.answer]}"과 다릅니다.`;

  if (/더|남은|필요|조건|핵심 주어|빈칸/.test(questionText)) {
    reason = "problem_interpretation";
    conceptGap = `${problem.conceptKo} 문제 조건 읽기`;
    evidence = "문제의 조건이나 핵심 표현을 먼저 확인해야 하는 유형입니다.";
  }

  if (/m\/s|N|kg|계산|÷|×|\+|-/.test(questionText) && /\d/.test(selectedText)) {
    reason = problem.concept.includes("fraction") ? "concept_misunderstanding" : "calculation_error";
  }

  if (/분모끼리|2\/7|3\/7/.test(selectedText)) {
    reason = "concept_misunderstanding";
    conceptGap = "분모가 다른 분수의 통분";
    evidence = "분모끼리 바로 더하는 대표 오답을 선택했습니다.";
  }

  return {
    reason,
    conceptGap,
    evidence,
    recommendation: `${problem.conceptKo}의 같은 개념 문제를 다시 풀고, 풀이 전 핵심 조건을 표시하세요.`,
    nextAction: "same_concept_retry",
    confidence: 0.74,
    source: "rule_based_fallback",
  };
}

function isValidDiagnosis(diagnosis) {
  return Boolean(
    diagnosis &&
      VALID_REASONS.has(diagnosis.reason) &&
      diagnosis.conceptGap &&
      diagnosis.evidence &&
      diagnosis.recommendation &&
      diagnosis.nextAction
  );
}
