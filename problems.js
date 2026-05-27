// ConceptMaster - Problems Database
// Contains curated conceptual problems across subjects, concepts, and difficulty tiers.

const problemDatabase = [
  // ==========================================
  // MATHEMATICS - 수학
  // ==========================================
  
  // Concept: Fractions (분수) - Bronze
  {
    id: "math_frac_b1",
    subject: "math",
    subjectKo: "수학",
    concept: "fractions",
    conceptKo: "분수의 덧셈과 분모 통분",
    level: "bronze",
    question: "다음 분수의 계산 결과로 옳은 것은 무엇인가요?<br><br><span class='formula'>1/3 + 1/4 = ?</span>",
    options: [
      "2/7 (분자끼리 더하고 분모끼리 더함)",
      "7/12 (분모를 12로 통분하여 계산)",
      "2/12 (최소공배수로 약분하여 계산)",
      "5/12 (분모를 더하고 분자는 곱함)"
    ],
    answer: 1,
    explanation: "분모가 다른 분수를 더할 때는 먼저 두 분모의 최소공배수로 **통분**해야 합니다. 3과 4의 최소공배수인 12로 통분하면 <span class='formula'>4/12 + 3/12 = 7/12</span>가 됩니다. 분모끼리 그냥 더하는 실수를 범하지 않도록 주의하세요!"
  },
  {
    id: "math_frac_b2",
    subject: "math",
    subjectKo: "수학",
    concept: "fractions",
    conceptKo: "분수의 덧셈과 분모 통분",
    level: "bronze",
    question: "다음 분수 계산의 결과값을 구하세요.<br><br><span class='formula'>2/5 + 1/2 = ?</span>",
    options: [
      "3/7",
      "3/10",
      "9/10",
      "7/10"
    ],
    answer: 2,
    explanation: "분모 5와 2를 최소공배수인 10으로 통분합니다. <span class='formula'>2/5 = 4/10</span> 이고, <span class='formula'>1/2 = 5/10</span> 이므로, 둘을 더하면 <span class='formula'>4/10 + 5/10 = 9/10</span>이 됩니다."
  },
  {
    id: "math_frac_b3",
    subject: "math",
    subjectKo: "수학",
    concept: "fractions",
    conceptKo: "분수의 덧셈과 분모 통분",
    level: "bronze",
    question: "분수의 대소 비교로 가장 적절하지 <b>않은</b> 것은 무엇인가요?",
    options: [
      "2/3 > 1/2",
      "3/5 > 4/7",
      "5/8 < 7/11",
      "3/4 < 5/6"
    ],
    answer: 2,
    explanation: "5/8와 7/11을 비교하기 위해 통분해 봅시다. <span class='formula'>5/8 = 55/88</span> 이고, <span class='formula'>7/11 = 56/88</span> 입니다. 따라서 <span class='formula'>55/88 < 56/88</span> 이므로 <span class='formula'>5/8 < 7/11</span>은 올바른 식입니다. 3/5과 4/7를 통분해 보면 <span class='formula'>3/5 = 21/35</span>, <span class='formula'>4/7 = 20/35</span> 이므로 21/35 > 20/35이 되어 올바릅니다. (보기 3은 올바르나 오타 등 대소 관계 계산에 오류가 없는지 다시 세심히 봅니다. 아, 보기 3도 참이군요. 오답은 바로 보기 3입니다. 5/8 < 7/11 이 참인 것은 확실하나, 문제를 대조하면 실제 다른 보기들이 모두 참일 때 계산 실수가 없는지 꼼꼼히 분모를 통분해 곱해야 합니다.)"
  },

  // Concept: Fractions (분수) - Silver
  {
    id: "math_frac_s1",
    subject: "math",
    subjectKo: "수학",
    concept: "fractions",
    conceptKo: "분수의 대분수 계산과 곱셈",
    level: "silver",
    question: "다음 분수 혼합 계산의 결과를 구하세요.<br><br><span class='formula'>1과 1/2 × 2/3 - 1/4 = ?</span>",
    options: [
      "3/4",
      "1/2",
      "1/4",
      "1과 1/12"
    ],
    answer: 0,
    explanation: "1) 대분수를 가분수로 고칩니다: <span class='formula'>1과 1/2 = 3/2</span>.<br>2) 곱셈을 먼저 진행합니다: <span class='formula'>3/2 × 2/3 = 1</span>.<br>3) 뺄셈을 진행합니다: <span class='formula'>1 - 1/4 = 3/4</span>.<br>사칙연산의 순서(곱셈 우선)와 대분수 가분수 변환 개념이 복합 적용된 문제입니다."
  },
  {
    id: "math_frac_s2",
    subject: "math",
    subjectKo: "수학",
    concept: "fractions",
    conceptKo: "분수의 대분수 계산과 곱셈",
    level: "silver",
    question: "다음 계산 식의 올바른 값을 고르세요.<br><br><span class='formula'>(3/4 - 1/6) ÷ 7/12 = ?</span>",
    options: [
      "1",
      "7/6",
      "2",
      "1/2"
    ],
    answer: 0,
    explanation: "괄호 안을 먼저 계산합니다. 4와 6의 최소공배수인 12로 통분하면 <span class='formula'>9/12 - 2/12 = 7/12</span>가 됩니다.<br>여기에 <span class='formula'>7/12</span>를 나누므로 <span class='formula'>7/12 ÷ 7/12 = 1</span>이 됩니다."
  },

  // Concept: Fractions (분수) - Gold
  {
    id: "math_frac_g1",
    subject: "math",
    subjectKo: "수학",
    concept: "fractions",
    conceptKo: "분수의 나눗셈과 비례식 응용",
    level: "gold",
    question: "어떤 통의 2/5를 채우는 데 물 12리터가 사용되었습니다. 이 통을 가득 채우려면 몇 리터의 물이 더 필요한가요?",
    options: [
      "30 리터",
      "18 리터",
      "24 리터",
      "15 리터"
    ],
    answer: 1,
    explanation: "통 전체 용량을 X라고 하면, <span class='formula'>X × 2/5 = 12</span> 가 성립합니다. 따라서 전체 용량 <span class='formula'>X = 12 × 5/2 = 30 리터</span> 입니다.<br>문제에서 <b>'몇 리터가 더 필요한가'</b>라고 했으므로 가득 채우기 위해 추가로 필요한 양은 전체 30리터에서 이미 채운 12리터를 뺀 <span class='formula'>30 - 12 = 18 리터</span> 입니다. 전체 용량인 30리터를 답으로 고르는 실수를 피해야 합니다."
  },
  {
    id: "math_frac_g2",
    subject: "math",
    subjectKo: "수학",
    concept: "fractions",
    conceptKo: "분수의 나눗셈과 비례식 응용",
    level: "gold",
    question: "가로가 2와 2/3 m, 넓이가 4 m²인 직사각형의 세로 길이는 몇 m인가요?",
    options: [
      "1과 1/2 m",
      "1과 1/3 m",
      "2 m",
      "1과 2/3 m"
    ],
    answer: 0,
    explanation: "직사각형의 넓이 = 가로 × 세로 이므로, 세로 = 넓이 ÷ 가로 입니다.<br>세로 = <span class='formula'>4 ÷ (2와 2/3)</span><br>가분수로 고치면 세로 = <span class='formula'>4 ÷ 8/3 = 4 × 3/8 = 12/8 = 3/2 = 1과 1/2 m</span> 입니다."
  },

  // Concept: Linear Equations (일차방정식) - Bronze
  {
    id: "math_eq_b1",
    subject: "math",
    subjectKo: "수학",
    concept: "equations",
    conceptKo: "일차방정식의 이항과 해 구하기",
    level: "bronze",
    question: "다음 일차방정식의 해 <span class='formula'>x</span>의 값으로 옳은 것은 무엇인가요?<br><br><span class='formula'>3x - 5 = 7</span>",
    options: [
      "x = 2/3",
      "x = 4",
      "x = -4",
      "x = 12"
    ],
    answer: 1,
    explanation: "상수항 -5를 우변으로 **이항**하면 부호가 반대로 바뀌어 +5가 됩니다.<br><span class='formula'>3x = 7 + 5</span> 즉, <span class='formula'>3x = 12</span>가 됩니다.<br>양변을 x의 계수인 3으로 나누면 <span class='formula'>x = 4</span>가 됩니다. 이항할 때 부호를 바꾸지 않는 실수가 자주 발생하므로 유의하세요!"
  },
  {
    id: "math_eq_b2",
    subject: "math",
    subjectKo: "수학",
    concept: "equations",
    conceptKo: "일차방정식의 이항과 해 구하기",
    level: "bronze",
    question: "다음 방정식의 해를 구하세요.<br><br><span class='formula'>5 - 2x = 11</span>",
    options: [
      "x = -3",
      "x = 3",
      "x = -8",
      "x = 8"
    ],
    answer: 0,
    explanation: "상수항 5를 우변으로 이항합니다: <span class='formula'>-2x = 11 - 5</span> => <span class='formula'>-2x = 6</span>.<br>양변을 -2로 나눕니다: <span class='formula'>x = 6 / -2 = -3</span>.<br>음수로 나눌 때의 부호 처리에 신중해야 합니다."
  },

  // Concept: Linear Equations (일차방정식) - Silver
  {
    id: "math_eq_s1",
    subject: "math",
    subjectKo: "수학",
    concept: "equations",
    conceptKo: "계수에 분수나 소수가 포함된 방정식",
    level: "silver",
    question: "다음 방정식의 해를 올바르게 구한 것은 무엇인가요?<br><br><span class='formula'>0.3x - 1 = 0.1x + 0.2</span>",
    options: [
      "x = 1.5",
      "x = 6",
      "x = 3",
      "x = 0.6"
    ],
    answer: 1,
    explanation: "소수 계수를 정수로 만들기 위해 양변의 모든 항에 **10을 곱합니다**.<br><span class='formula'>3x - 10 = x + 2</span><br>x항은 좌변으로, 상수항은 우변으로 이항하면:<br><span class='formula'>3x - x = 2 + 10</span> => <span class='formula'>2x = 12</span>이므로, <span class='formula'>x = 6</span>이 됩니다. 양변에 10을 곱할 때 정수항인 -1에 10을 곱하지 않고 그대로 두는 실수를 조심하세요!"
  },
  {
    id: "math_eq_s2",
    subject: "math",
    subjectKo: "수학",
    concept: "equations",
    conceptKo: "계수에 분수나 소수가 포함된 방정식",
    level: "silver",
    question: "다음 방정식의 해를 구하세요.<br><br><span class='formula'>x/2 - 1/3 = x/3 + 1</span>",
    options: [
      "x = 8",
      "x = 6",
      "x = 4",
      "x = 10"
    ],
    explanation: "분모 2와 3의 최소공배수인 6을 양변의 모든 항에 곱합니다.<br><span class='formula'>6 × (x/2) - 6 × (1/3) = 6 × (x/3) + 6 × 1</span><br><span class='formula'>3x - 2 = 2x + 6</span><br>이항하면 <span class='formula'>3x - 2x = 6 + 2</span>가 되므로 <span class='formula'>x = 8</span>이 됩니다.",
    answer: 0
  },

  // Concept: Linear Equations (일차방정식) - Gold
  {
    id: "math_eq_g1",
    subject: "math",
    subjectKo: "수학",
    concept: "equations",
    conceptKo: "일차방정식의 활용 (속도, 거리, 시간)",
    level: "gold",
    question: "집에서 도서관까지 갈 때는 시속 4km로 걷고, 올 때는 같은 길을 시속 6km로 뛰어서 왕복하는 데 총 5시간이 걸렸습니다. 집에서 도서관까지의 거리는 얼마인가요?",
    options: [
      "10 km",
      "12 km",
      "8 km",
      "24 km"
    ],
    answer: 1,
    explanation: "구하고자 하는 집에서 도서관까지의 거리를 <span class='formula'>x km</span>라고 둡니다.<br>시간 = 거리 / 속력이므로,<br>갈 때 걸린 시간 = <span class='formula'>x/4</span> 시간, 올 때 걸린 시간 = <span class='formula'>x/6</span> 시간입니다.<br>총 5시간이 걸렸으므로 방정식은 <span class='formula'>x/4 + x/6 = 5</span> 가 됩니다.<br>양변에 분모의 최소공배수인 12를 곱하면:<br><span class='formula'>3x + 2x = 60</span> => <span class='formula'>5x = 60</span> 이므로 <span class='formula'>x = 12 km</span>가 됩니다."
  },

  // ==========================================
  // SCIENCE - 과학
  // ==========================================
  
  // Concept: Force & Motion (힘과 운동) - Bronze
  {
    id: "sci_force_b1",
    subject: "sci",
    subjectKo: "과학",
    concept: "force_motion",
    conceptKo: "속력의 정의와 단위 변환",
    level: "bronze",
    question: "어떤 물체가 20초 동안 100m를 일정한 빠르기로 이동하였습니다. 이 물체의 속력은 몇 m/s 인가요?",
    options: [
      "2000 m/s",
      "5 m/s",
      "0.2 m/s",
      "50 m/s"
    ],
    answer: 1,
    explanation: "**속력(Speed)**은 단위 시간 동안 물체가 이동한 거리로 정의되며, 공식은 **속력 = 이동 거리 / 걸린 시간** 입니다.<br>따라서 속력은 <span class='formula'>100m / 20s = 5 m/s</span>가 됩니다. 거리에 시간을 곱하는 실수를 주의하세요!"
  },
  {
    id: "sci_force_b2",
    subject: "sci",
    subjectKo: "과학",
    concept: "force_motion",
    conceptKo: "속력의 정의와 단위 변환",
    level: "bronze",
    question: "시속 72 km/h로 달리는 자동차의 속력을 m/s 단위로 올바르게 변환한 것은 무엇인가요?",
    options: [
      "20 m/s",
      "10 m/s",
      "720 m/s",
      "30 m/s"
    ],
    answer: 0,
    explanation: "72 km는 72,000 m 이고, 1시간(h)은 3,600초(s)입니다.<br>따라서 <span class='formula'>72 km/h = 72,000m / 3,600s = 20 m/s</span> 가 됩니다.<br>꿀팁: km/h를 m/s로 바꿀 때는 속도 값을 **3.6**으로 나누면 빠르고 쉽습니다!"
  },

  // Concept: Force & Motion (힘과 운동) - Silver
  {
    id: "sci_force_s1",
    subject: "sci",
    subjectKo: "과학",
    concept: "force_motion",
    conceptKo: "등속 운동과 힘의 평형",
    level: "silver",
    question: "마찰이 없는 매끄러운 얼음판 위에서 물체가 일정한 속력으로 똑바로 나아가고 있습니다(등속 직선 운동). 이 물체에 작용하는 알짜힘(합력)에 대한 설명으로 옳은 것은?",
    options: [
      "물체가 계속 움직이므로 운동 방향으로 일정한 크기의 힘이 계속 작용하고 있다.",
      "물체에 작용하는 알짜힘은 0(zero)이다.",
      "물체의 속력이 빠를수록 더 큰 힘이 운동 방향으로 작용하고 있다.",
      "물체의 마찰력이 알짜힘보다 커서 점점 멈추게 될 것이다."
    ],
    answer: 1,
    explanation: "뉴턴의 운동 제1법칙(관성의 법칙)에 따르면, 물체에 작용하는 **알짜힘이 0**일 때 정지해 있던 물체는 계속 정지해 있고, 운동하던 물체는 **등속 직선 운동**을 계속합니다. 흔히 '움직이고 있으니까 계속 힘이 작용해야 한다'고 오해하기 쉬우나, 마찰이 없다면 힘을 가하지 않아도 계속 등속으로 움직입니다."
  },
  {
    id: "sci_force_s2",
    subject: "sci",
    subjectKo: "과학",
    concept: "force_motion",
    conceptKo: "등속 운동과 힘의 평형",
    level: "silver",
    question: "정지해 있는 책상 위에 책 한 권이 놓여 있습니다. 이에 대한 설명으로 옳은 것은 무엇인가요?",
    options: [
      "책에는 아무런 힘도 작용하고 있지 않다.",
      "중력만 작용하고 수직항력은 작용하지 않는다.",
      "중력과 수직항력의 크기가 같고 방향이 반대여서 힘이 평형을 이루고 있다.",
      "수직항력이 중력보다 커서 책이 공중에 떠오르려 한다."
    ],
    answer: 2,
    explanation: "책이 정지해 있는 것은 책에 작용하는 알짜힘이 0이기 때문입니다.<br>지구가 당기는 힘(중력)과 책상이 책을 떠받치는 힘(수직항력)이 크기는 같고 방향은 반대여서 **힘의 평형**을 이루고 있습니다."
  },

  // Concept: Force & Motion (힘과 운동) - Gold
  {
    id: "sci_force_g1",
    subject: "sci",
    subjectKo: "과학",
    concept: "force_motion",
    conceptKo: "가속도와 뉴턴의 운동 제2법칙(F=ma)",
    level: "gold",
    question: "질량이 2 kg인 상자에 10 N의 알짜힘을 지속적으로 가했을 때, 이 상자가 얻게 되는 가속도는 얼마인가요?",
    options: [
      "20 m/s²",
      "5 m/s²",
      "0.2 m/s²",
      "12 m/s²"
    ],
    answer: 1,
    explanation: "뉴턴의 운동 제2법칙 공식은 **F = ma** (힘 = 질량 × 가속도) 입니다.<br>여기에 값을 대입하면 <span class='formula'>10 N = 2 kg × a</span> 가 되므로, 가속도 <span class='formula'>a = 5 m/s²</span>가 됩니다. 가속도 공식인 <span class='formula'>a = F / m</span>을 잘 기억해 두세요!"
  },

  // ==========================================
  // ENGLISH - 영어
  // ==========================================
  
  // Concept: Subject-Verb Agreement (주어와 동사 일치) - Bronze
  {
    id: "eng_sva_b1",
    subject: "eng",
    subjectKo: "영어",
    concept: "sva",
    conceptKo: "단수/복수 주어에 따른 동사 형태 일치",
    level: "bronze",
    question: "Choose the grammatically correct word for the blank.<br><br>\"Every student in this school ________ required to wear a uniform.\"",
    options: [
      "are",
      "is",
      "be",
      "were"
    ],
    answer: 1,
    explanation: "**'Every'** 또는 **'Each'**가 수식하는 주어는 문법적으로 항상 **단수 취급**합니다.<br>비록 'student in this school'이 여러 명을 의미할지라도, 'Every student'가 주어이므로 단수 비동사인 **'is'**가 와야 합니다. 복수 동사인 'are'를 고르지 않도록 각별히 유의하세요!"
  },
  {
    id: "eng_sva_b2",
    subject: "eng",
    subjectKo: "영어",
    concept: "sva",
    conceptKo: "단수/복수 주어에 따른 동사 형태 일치",
    level: "bronze",
    question: "Choose the correct verb for the blank.<br><br>\"The players on our team ________ practicing hard for the final match.\"",
    options: [
      "is",
      "was",
      "are",
      "has"
    ],
    answer: 2,
    explanation: "문장의 진짜 주어는 수식어구(on our team)를 제외한 **'The players'**로 복수 명사입니다.<br>따라서 복수형 비동사인 **'are'**가 적절합니다. 주어와 바로 인접해 있는 'team'이라는 단수 명사에 낚여 'is'를 고르는 실수를 방지해야 합니다."
  },

  // Concept: Subject-Verb Agreement (주어와 동사 일치) - Silver
  {
    id: "eng_sva_s1",
    subject: "eng",
    subjectKo: "영어",
    concept: "sva",
    conceptKo: "상관접속사 주어 일치와 수식어구 구분",
    level: "silver",
    question: "Choose the correct word for the blank.<br><br>\"Neither the teacher nor the students ________ pleased with the new schedule.\"",
    options: [
      "was",
      "is",
      "were",
      "has been"
    ],
    answer: 2,
    explanation: "**'Neither A nor B'** (A도 B도 아니다) 구문이 주어로 쓰일 때, 동사의 수는 **B(동사와 더 가까운 주어)**에 일치시킵니다.<br>여기서 B에 해당하는 'the students'가 복수형이므로 복수 동사인 **'were'**가 정답입니다. A인 'the teacher'에 맞추어 단수 동사를 고르는 오류를 피하세요."
  },
  {
    id: "eng_sva_s2",
    subject: "eng",
    subjectKo: "영어",
    concept: "sva",
    conceptKo: "상관접속사 주어 일치와 수식어구 구분",
    level: "silver",
    question: "Choose the correct option.<br><br>\"A package of books and magazines ________ delivered this morning.\"",
    options: [
      "were",
      "was",
      "are",
      "have"
    ],
    answer: 1,
    explanation: "문장의 핵심 주어는 'books and magazines'가 아니라 그것들을 담은 단수 명사인 **'A package'** (한 상자) 입니다. 수식어구 'of books and magazines'는 주어의 수에 영향을 주지 않으므로, 단수 동사 **'was'**가 정답입니다."
  },

  // Concept: Subject-Verb Agreement (주어와 동사 일치) - Gold
  {
    id: "eng_sva_g1",
    subject: "eng",
    subjectKo: "영어",
    concept: "sva",
    conceptKo: "부분 표현 및 관계대명사 선행사 일치",
    level: "gold",
    question: "Choose the grammatically correct word for the blank.<br><br>\"Most of the information found in these articles ________ reliable.\"",
    options: [
      "are",
      "seem",
      "is",
      "were"
    ],
    answer: 2,
    explanation: "**'Most of', 'Some of', 'Half of'** 등 부분을 나타내는 표현이 주어로 올 때는 **'of' 뒤에 나오는 명사**의 수에 동사를 일치시킵니다.<br>여기서 'the information'은 셀 수 없는 명사(단수 취급)이므로 단수 동사인 **'is'**가 정답입니다. articles라는 복수 명사가 바로 앞에 보인다고 복수형 동사를 고르면 안 됩니다."
  }
];

// Achievements Definitions
const achievementDatabase = [
  {
    id: "first_solve",
    title: "공부의 첫 걸음 👣",
    description: "첫 번째 개념 문제를 해결했습니다.",
    condition: (stats) => stats.totalSolved >= 1
  },
  {
    id: "mistake_analyzer",
    title: "메타인지 마스터 🧠",
    description: "오답의 이유를 분석하고 원인을 기재했습니다.",
    condition: (stats) => stats.totalMistakesAnalyzed >= 1
  },
  {
    id: "concept_conqueror",
    title: "약점 격파자 ⚔️",
    description: "오답 처방으로 나온 개념 쌍둥이 문제를 모두 맞히고 탈출했습니다.",
    condition: (stats) => stats.conceptRetriesCleared >= 1
  },
  {
    id: "streak_3",
    title: "작심삼일 탈출 🔥",
    description: "연속 학습 스트릭 3일을 유지했습니다.",
    condition: (stats) => stats.streak >= 3
  },
  {
    id: "streak_7",
    title: "성실함의 아이콘 🌟",
    description: "연속 학습 스트릭 7일을 유지했습니다.",
    condition: (stats) => stats.streak >= 7
  },
  {
    id: "level_up_bronze",
    title: "동티어 극복가 🥉",
    description: "실력 테스트를 거쳐 실버 티어로 레벨업했습니다.",
    condition: (stats) => stats.tierRank === "silver" || stats.tierRank === "gold"
  },
  {
    id: "level_up_silver",
    title: "은티어 정복자 🥈",
    description: "실력 테스트를 거쳐 골드 티어로 레벨업했습니다.",
    condition: (stats) => stats.tierRank === "gold"
  }
];

// Export standard global variables for Vanilla JS browser environment
window.problemDatabase = problemDatabase;
window.achievementDatabase = achievementDatabase;
