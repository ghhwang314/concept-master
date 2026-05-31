const DAY_MS = 24 * 60 * 60 * 1000;

export function formatDate(date) {
  return new Date(date).toISOString().slice(0, 10);
}

export function scheduleNextReview({ isCorrect, priorSuccessStreak = 0, now = new Date() }) {
  if (!isCorrect) return formatDate(now);
  const days = priorSuccessStreak <= 0 ? 1 : priorSuccessStreak === 1 ? 3 : 7;
  return formatDate(new Date(new Date(now).getTime() + days * DAY_MS));
}

export function createLearningEvent({
  problem,
  selectedAnswer,
  mistakeReason = "",
  aiDiagnosis = null,
  retryResult,
  priorSuccessStreak = 0,
  now = new Date(),
}) {
  const isCorrect = selectedAnswer === problem.answer;
  const selectedReason = isCorrect ? "" : mistakeReason || aiDiagnosis?.reason || "concept_misunderstanding";

  return {
    id: `event_${problem.id}_${new Date(now).getTime()}_${Math.random().toString(16).slice(2, 8)}`,
    questionId: problem.id,
    subject: problem.subject,
    subjectKo: problem.subjectKo,
    concept: problem.concept,
    conceptKo: problem.conceptKo,
    selectedAnswer,
    correctAnswer: problem.answer,
    isCorrect,
    mistakeReason: selectedReason,
    aiDiagnosis,
    confidence: aiDiagnosis?.confidence ?? null,
    retryResult: retryResult || (isCorrect ? "cleared" : "needs_retry"),
    reviewedAt: formatDate(now),
    nextReviewAt: scheduleNextReview({ isCorrect, priorSuccessStreak, now }),
  };
}

export function calculateConceptStats(events) {
  return events.reduce((acc, event) => {
    if (!acc[event.concept]) {
      acc[event.concept] = {
        concept: event.concept,
        conceptKo: event.conceptKo,
        subject: event.subject,
        attempts: 0,
        mistakes: 0,
        clears: 0,
        mistakeRate: 0,
      };
    }

    const stat = acc[event.concept];
    stat.attempts += 1;
    if (event.isCorrect) stat.clears += 1;
    else stat.mistakes += 1;
    stat.mistakeRate = Math.round((stat.mistakes / stat.attempts) * 100);
    return acc;
  }, {});
}

export function getMistakeReasonDistribution(events) {
  return events.reduce((acc, event) => {
    if (!event.isCorrect && event.mistakeReason) {
      acc[event.mistakeReason] = (acc[event.mistakeReason] || 0) + 1;
    }
    return acc;
  }, {});
}

export function getTopRepeatedMistakeConcepts(events, limit = 3) {
  return Object.values(calculateConceptStats(events))
    .filter((stat) => stat.mistakes > 0)
    .sort((a, b) => b.mistakes - a.mistakes || b.attempts - a.attempts || a.conceptKo.localeCompare(b.conceptKo))
    .slice(0, limit);
}

export function getDueReviewConcepts(events, today = formatDate(new Date())) {
  const conceptStats = calculateConceptStats(events);
  const dueMap = events
    .filter((event) => event.nextReviewAt && event.nextReviewAt <= today)
    .reduce((acc, event) => {
      if (!acc[event.concept]) {
        acc[event.concept] = {
          concept: event.concept,
          conceptKo: event.conceptKo,
          subject: event.subject,
          dueCount: 0,
          mistakes: conceptStats[event.concept]?.mistakes || 0,
          mistakeRate: conceptStats[event.concept]?.mistakeRate || 0,
          source: "learning_events",
        };
      }
      acc[event.concept].dueCount += 1;
      return acc;
    }, {});

  return Object.values(dueMap)
    .sort((a, b) => b.dueCount - a.dueCount || b.mistakes - a.mistakes || a.conceptKo.localeCompare(b.conceptKo));
}

export function calculateImprovementRate(beforeMistakes, afterMistakes) {
  if (!beforeMistakes || beforeMistakes <= 0) return 0;
  return Math.max(0, Math.round(((beforeMistakes - afterMistakes) / beforeMistakes) * 100));
}

export function buildDashboardModel(events, problems, options = {}) {
  const conceptStats = calculateConceptStats(events);
  const topConcepts = getTopRepeatedMistakeConcepts(events, 3);
  const reasonDistribution = getMistakeReasonDistribution(events);
  const dueReviewConcepts = getDueReviewConcepts(events, options.today || formatDate(new Date()));
  const todayReview = topConcepts[0] || {
    concept: problems[0]?.concept,
    conceptKo: problems[0]?.conceptKo,
    mistakes: 0,
    mistakeRate: 0,
  };
  const beforeMistakes = events.filter((event) => !event.isCorrect).length || 3;
  const afterMistakes = Math.max(0, topConcepts[0]?.mistakes ?? 1);

  return {
    conceptStats,
    topConcepts,
    reasonDistribution,
    dueReviewConcepts,
    todayReview,
    improvementRate: calculateImprovementRate(beforeMistakes, afterMistakes),
  };
}
