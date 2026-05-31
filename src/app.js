import { diagnoseMistake, fallbackDiagnosis } from "./diagnosis.js";
import {
  buildDashboardModel,
  createLearningEvent,
} from "./learning.js";
import {
  getProblems,
  recommendNextProblem,
  validateProblemBank,
} from "./problems.js";

const STORAGE_KEY = "concept-master-codefair.learningEvents.v1";
const reasonLabels = {
  concept_misunderstanding: "개념 미이해",
  calculation_error: "계산 실수",
  problem_interpretation: "문제 해석",
  memory_gap: "기억 부족",
};

let problems = getProblems();
let currentProblemIndex = 0;
let latestWrongEvent = null;
let learningEvents = loadEvents();

const els = {
  judgeDemoButton: document.getElementById("judge-demo-button"),
  todayReviewTitle: document.getElementById("today-review-title"),
  todayReviewCopy: document.getElementById("today-review-copy"),
  improvementRate: document.getElementById("improvement-rate"),
  topConcepts: document.getElementById("top-concepts"),
  todayReviewConcepts: document.getElementById("today-review-concepts"),
  reasonBars: document.getElementById("reason-bars"),
  questionConcept: document.getElementById("question-concept"),
  questionText: document.getElementById("question-text"),
  answerOptions: document.getElementById("answer-options"),
  nextQuestionButton: document.getElementById("next-question-button"),
  quizFeedback: document.getElementById("quiz-feedback"),
  qaStatus: document.getElementById("qa-status"),
  qaCopy: document.getElementById("qa-copy"),
  eventLog: document.getElementById("event-log"),
  modal: document.getElementById("diagnosis-modal"),
  selectedAnswer: document.getElementById("selected-answer"),
  correctAnswer: document.getElementById("correct-answer"),
  diagnosisReason: document.getElementById("diagnosis-reason"),
  mistakeReasonSelect: document.getElementById("mistake-reason-select"),
  diagnosisEvidence: document.getElementById("diagnosis-evidence"),
  diagnosisRecommendation: document.getElementById("diagnosis-recommendation"),
  nextReviewDate: document.getElementById("next-review-date"),
  retryConceptButton: document.getElementById("retry-concept-button"),
};

initialize();

function initialize() {
  if (learningEvents.length === 0) {
    learningEvents = seedDemoEvents();
    saveEvents();
  }

  els.judgeDemoButton.addEventListener("click", runJudgeDemo);
  els.nextQuestionButton.addEventListener("click", () => {
    currentProblemIndex = (currentProblemIndex + 1) % problems.length;
    renderQuestion();
  });
  els.retryConceptButton.addEventListener("click", retryLatestConcept);
  els.mistakeReasonSelect.addEventListener("change", updateLatestMistakeReason);

  renderQa();
  renderDashboard();
  renderQuestion();
}

function loadEvents() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(learningEvents));
}

function seedDemoEvents() {
  return [
    createLearningEvent({ problem: problems[0], selectedAnswer: 0, mistakeReason: "concept_misunderstanding", now: new Date("2026-05-29") }),
    createLearningEvent({ problem: problems[1], selectedAnswer: 1, mistakeReason: "calculation_error", now: new Date("2026-05-30") }),
    createLearningEvent({ problem: problems[2], selectedAnswer: problems[2].answer, now: new Date("2026-05-30") }),
    createLearningEvent({ problem: problems[3], selectedAnswer: 0, mistakeReason: "problem_interpretation", now: new Date("2026-05-30") }),
  ];
}

function renderQa() {
  const result = validateProblemBank(problems);
  els.qaStatus.textContent = result.status === "PASS" ? "PASS: 문항 검증 완료" : "FAIL: 문항 수정 필요";
  els.qaCopy.textContent = result.status === "PASS"
    ? `${problems.length}개 문항의 정답 index, 해설, 과목, 개념 태그가 준비되었습니다.`
    : result.issues.join(" / ");
}

function renderDashboard() {
  const model = buildDashboardModel(learningEvents, problems);
  const review = model.todayReview;
  els.todayReviewTitle.textContent = review?.conceptKo || "오답 데이터 수집 필요";
  els.todayReviewCopy.textContent = review?.mistakes
    ? `${review.mistakes}회 오답이 반복된 개념입니다. 오늘은 같은 개념 재도전부터 시작하세요.`
    : "아직 반복 오답이 적습니다. 새 문제를 풀어 약점 데이터를 모으세요.";
  els.improvementRate.textContent = `${model.improvementRate}%`;

  els.topConcepts.innerHTML = "";
  const topConcepts = model.topConcepts.length ? model.topConcepts : [{ conceptKo: "오답 데이터 수집 중", mistakes: 0, mistakeRate: 0 }];
  topConcepts.forEach((concept) => {
    const li = document.createElement("li");
    li.innerHTML = `<b>${concept.conceptKo}</b><br>${concept.mistakes}회 오답 · 오답률 ${concept.mistakeRate}%`;
    els.topConcepts.append(li);
  });

  renderReasonBars(model.reasonDistribution);
  renderDueReviewConcepts(model.dueReviewConcepts);
  renderEventLog();
}

function renderDueReviewConcepts(dueReviewConcepts) {
  els.todayReviewConcepts.innerHTML = "";
  const concepts = dueReviewConcepts.length
    ? dueReviewConcepts
    : [{ conceptKo: "복습 데이터 수집 중", dueCount: 0, mistakeRate: 0 }];

  concepts.slice(0, 3).forEach((concept) => {
    const li = document.createElement("li");
    li.innerHTML = `<b>${concept.conceptKo}</b><br>${concept.dueCount}개 복습 대기 · 오답률 ${concept.mistakeRate}%`;
    els.todayReviewConcepts.append(li);
  });
}

function renderReasonBars(distribution) {
  els.reasonBars.innerHTML = "";
  const entries = Object.entries(distribution);
  const total = entries.reduce((sum, [, count]) => sum + count, 0) || 1;
  if (entries.length === 0) {
    els.reasonBars.textContent = "오답 원인이 아직 없습니다.";
    return;
  }

  entries.forEach(([reason, count]) => {
    const row = document.createElement("div");
    row.className = "reason-row";
    row.innerHTML = `
      <span>${reasonLabels[reason] || reason}</span>
      <div class="bar"><span style="width:${Math.round((count / total) * 100)}%"></span></div>
      <b>${count}</b>
    `;
    els.reasonBars.append(row);
  });
}

function renderEventLog() {
  els.eventLog.innerHTML = "";
  learningEvents.slice(-5).reverse().forEach((event) => {
    const li = document.createElement("li");
    li.textContent = `${event.reviewedAt} · ${event.conceptKo} · ${event.isCorrect ? "정답" : "오답"} · 다음 복습 ${event.nextReviewAt}`;
    els.eventLog.append(li);
  });
}

function renderQuestion() {
  const problem = problems[currentProblemIndex];
  els.questionConcept.textContent = problem.conceptKo;
  els.questionText.textContent = problem.question;
  els.quizFeedback.textContent = "";
  els.answerOptions.innerHTML = "";

  problem.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.className = "answer-option";
    button.type = "button";
    button.textContent = `${index + 1}. ${option}`;
    button.addEventListener("click", () => handleAnswer(index));
    els.answerOptions.append(button);
  });
}

async function handleAnswer(selectedAnswer) {
  const problem = problems[currentProblemIndex];
  if (selectedAnswer === problem.answer) {
    const event = createLearningEvent({ problem, selectedAnswer, now: new Date() });
    learningEvents.push(event);
    saveEvents();
    els.quizFeedback.textContent = "정답입니다. 이 개념은 다음 복습 일정으로 넘어갑니다.";
    renderDashboard();
    return event;
  }

  els.quizFeedback.textContent = "오답입니다. AI가 원인을 분석하고 있습니다.";
  const diagnosis = await requestDiagnosis(problem, selectedAnswer);
  const event = createLearningEvent({
    problem,
    selectedAnswer,
    mistakeReason: diagnosis.reason,
    aiDiagnosis: diagnosis,
    now: new Date(),
  });
  learningEvents.push(event);
  latestWrongEvent = event;
  saveEvents();
  renderDashboard();
  showDiagnosisModal(problem, selectedAnswer, diagnosis, event);
  return event;
}

async function requestDiagnosis(problem, selectedAnswer) {
  try {
    const response = await fetch("/api/diagnose", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ questionId: problem.id, selectedAnswer }),
    });
    if (!response.ok) throw new Error("diagnosis_api_failed");
    return await response.json();
  } catch {
    return fallbackDiagnosis({ problem, selectedAnswer });
  }
}

function showDiagnosisModal(problem, selectedAnswer, diagnosis, event) {
  els.selectedAnswer.textContent = problem.options[selectedAnswer];
  els.correctAnswer.textContent = problem.options[problem.answer];
  els.diagnosisReason.textContent = reasonLabels[diagnosis.reason] || diagnosis.reason;
  els.mistakeReasonSelect.value = diagnosis.reason;
  els.diagnosisEvidence.textContent = diagnosis.evidence;
  els.diagnosisRecommendation.textContent = diagnosis.recommendation;
  els.nextReviewDate.textContent = event.nextReviewAt;

  if (typeof els.modal.showModal === "function") {
    els.modal.showModal();
  }
}

function updateLatestMistakeReason() {
  if (!latestWrongEvent) return;
  const reason = els.mistakeReasonSelect.value;
  latestWrongEvent = {
    ...latestWrongEvent,
    mistakeReason: reason,
    aiDiagnosis: {
      ...latestWrongEvent.aiDiagnosis,
      reason,
    },
  };
  learningEvents = learningEvents.map((event) => event.id === latestWrongEvent.id ? latestWrongEvent : event);
  saveEvents();
  renderDashboard();
  els.diagnosisReason.textContent = reasonLabels[reason] || reason;
}

function retryLatestConcept() {
  if (!latestWrongEvent) return;
  const recommendation = recommendNextProblem({
    events: learningEvents,
    problems,
    currentQuestionId: latestWrongEvent.questionId,
  });
  const next = recommendation.problem;
  if (!problems.some((problem) => problem.id === next.id)) {
    problems = [...problems, next];
  }
  currentProblemIndex = problems.findIndex((problem) => problem.id === next.id);
  els.modal.close();
  renderQuestion();
  els.quizFeedback.textContent = next.reviewStatus === "needs_review"
    ? "문제 수가 부족해 검수 필요 유사문항을 만들었습니다. 발표 전 교사 검수가 필요합니다."
    : "같은 개념 재도전 문제입니다. 이번에는 풀이 전 핵심 조건을 표시해 보세요.";
}

async function runJudgeDemo() {
  els.judgeDemoButton.disabled = true;
  els.judgeDemoButton.textContent = "데모 실행 중";
  learningEvents = [];
  currentProblemIndex = 0;
  renderQuestion();

  const wrongEvent = await handleAnswer(0);
  await delay(650);
  if (els.modal.open) els.modal.close();

  const retryProblem = problems[1];
  const successEvent = createLearningEvent({
    problem: retryProblem,
    selectedAnswer: retryProblem.answer,
    priorSuccessStreak: 0,
    now: new Date(),
  });
  learningEvents = learningEvents.map((event) =>
    event.id === wrongEvent.id ? { ...event, retryResult: "retried_then_cleared" } : event
  );
  learningEvents.push(successEvent);
  saveEvents();

  currentProblemIndex = 1;
  renderQuestion();
  renderDashboard();
  els.quizFeedback.textContent = "데모 완료: 오답 진단 -> 같은 개념 재도전 -> 성공 -> 대시보드 개선 표시";
  els.judgeDemoButton.disabled = false;
  els.judgeDemoButton.textContent = "심사용 데모 다시 시작";
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
