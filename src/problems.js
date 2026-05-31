export const problemBank = [
  {
    id: "math_frac_001",
    subject: "math",
    subjectKo: "수학",
    concept: "fraction_common_denominator",
    conceptKo: "분수의 통분과 덧셈",
    level: "bronze",
    question: "1/3 + 1/4의 값은 무엇인가요?",
    options: ["2/7", "7/12", "2/12", "5/12"],
    answer: 1,
    explanation: "분모가 다른 분수는 최소공배수 12로 통분합니다. 1/3은 4/12, 1/4은 3/12이므로 답은 7/12입니다.",
  },
  {
    id: "math_frac_002",
    subject: "math",
    subjectKo: "수학",
    concept: "fraction_common_denominator",
    conceptKo: "분수의 통분과 덧셈",
    level: "bronze",
    question: "2/5 + 1/2의 값은 무엇인가요?",
    options: ["3/7", "3/10", "9/10", "7/10"],
    answer: 2,
    explanation: "분모 5와 2의 최소공배수는 10입니다. 2/5는 4/10, 1/2는 5/10이므로 답은 9/10입니다.",
  },
  {
    id: "sci_motion_001",
    subject: "science",
    subjectKo: "과학",
    concept: "speed_formula",
    conceptKo: "속력의 의미와 계산",
    level: "bronze",
    question: "100m를 20초 동안 이동한 물체의 속력은 얼마인가요?",
    options: ["2m/s", "5m/s", "20m/s", "100m/s"],
    answer: 1,
    explanation: "속력은 거리 ÷ 시간입니다. 100m ÷ 20초 = 5m/s입니다.",
  },
  {
    id: "math_eq_001",
    subject: "math",
    subjectKo: "수학",
    concept: "linear_equation_transfer",
    conceptKo: "일차방정식의 이항",
    level: "silver",
    question: "x + 7 = 15일 때 x의 값은 무엇인가요?",
    options: ["7", "8", "15", "22"],
    answer: 1,
    explanation: "양변에서 7을 빼면 x = 8입니다. 등식의 양변에 같은 수를 더하거나 빼도 등식은 유지됩니다.",
  },
  {
    id: "eng_sva_001",
    subject: "english",
    subjectKo: "영어",
    concept: "subject_verb_agreement",
    conceptKo: "주어와 동사의 수 일치",
    level: "silver",
    question: "The list of books ___ on the desk. 빈칸에 알맞은 말은?",
    options: ["are", "is", "were", "have"],
    answer: 1,
    explanation: "핵심 주어는 list로 단수입니다. of books는 수식어구이므로 단수 동사 is가 맞습니다.",
  },
  {
    id: "sci_force_001",
    subject: "science",
    subjectKo: "과학",
    concept: "newton_second_law",
    conceptKo: "힘, 질량, 가속도의 관계",
    level: "gold",
    question: "질량 2kg인 물체에 6N의 힘이 작용하면 가속도는 얼마인가요?",
    options: ["2m/s²", "3m/s²", "6m/s²", "12m/s²"],
    answer: 1,
    explanation: "뉴턴의 운동 제2법칙 F=ma를 사용합니다. a=F/m=6/2=3m/s²입니다.",
  },
];

export function getProblems() {
  return problemBank.map((problem) => ({
    reviewStatus: "vetted",
    reviewLabel: "검수 완료",
    ...problem,
  }));
}

export function validateProblemBank(problems = problemBank) {
  const ids = new Set();
  const issues = [];

  problems.forEach((problem, index) => {
    const label = problem?.id || `index:${index}`;
    if (!problem?.id) issues.push(`${label}: missing id`);
    if (ids.has(problem.id)) issues.push(`${label}: duplicate id`);
    ids.add(problem.id);

    for (const field of ["subject", "subjectKo", "concept", "conceptKo", "level", "question", "explanation"]) {
      if (!problem?.[field] || typeof problem[field] !== "string") {
        issues.push(`${label}: missing ${field}`);
      }
    }

    if (!Array.isArray(problem?.options) || problem.options.length < 2) {
      issues.push(`${label}: options must contain at least two choices`);
    } else if (!Number.isInteger(problem.answer) || problem.answer < 0 || problem.answer >= problem.options.length) {
      issues.push(`${label}: answer index out of options range`);
    }
  });

  return {
    status: issues.length === 0 ? "PASS" : "FAIL",
    issueCount: issues.length,
    issues,
  };
}

export function getProblemsByConcept(concept, problems = problemBank) {
  return problems
    .map((problem) => ({
      reviewStatus: problem.reviewStatus || "vetted",
      reviewLabel: problem.reviewLabel || "검수 완료",
      ...problem,
    }))
    .filter((problem) => problem.concept === concept);
}

export function createTemplateProblem({ sourceProblem, sequence = 1 }) {
  return {
    ...sourceProblem,
    id: `generated_${sourceProblem.id}_${sequence}`,
    question: `[검수 필요] ${sourceProblem.conceptKo} 유사문항 템플릿 ${sequence}: ${sourceProblem.question}`,
    explanation: `${sourceProblem.explanation} 이 문항은 문제 수 부족 시 생성된 템플릿이므로 교사 검수 후 데모에 사용합니다.`,
    reviewStatus: "needs_review",
    reviewLabel: "검수 필요",
    generatedFrom: sourceProblem.id,
  };
}

export function recommendNextProblem({ events = [], problems = problemBank, currentQuestionId = "" }) {
  const normalizedProblems = problems.map((problem) => ({
    reviewStatus: problem.reviewStatus || "vetted",
    reviewLabel: problem.reviewLabel || "검수 완료",
    ...problem,
  }));
  const lastWrongEvent = [...events].reverse().find((event) => !event.isCorrect);
  const sourceProblem = normalizedProblems.find((problem) => problem.id === currentQuestionId) || normalizedProblems[0];

  if (!lastWrongEvent) {
    return {
      problem: sourceProblem,
      reason: "next_available_problem",
    };
  }

  const sameConceptProblems = normalizedProblems.filter((problem) => problem.concept === lastWrongEvent.concept);
  const nextSameConcept = sameConceptProblems.find((problem) => problem.id !== currentQuestionId);

  if (nextSameConcept) {
    return {
      problem: nextSameConcept,
      reason: "same_concept_retry",
    };
  }

  return {
    problem: createTemplateProblem({
      sourceProblem: sourceProblem || sameConceptProblems[0],
      sequence: sameConceptProblems.length + 1,
    }),
    reason: "generated_same_concept_template",
  };
}
