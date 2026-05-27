// ConceptMaster - Core Logic, Game State, & Simulations

// Global App State
let state = {
  nickname: "",
  avatar: "wizard",
  tier: "bronze", // bronze, silver, gold (유저 레벨 등급)
  tierLevel: 3,   // 3, 2, 1 (Bronze III -> Bronze II -> Bronze I)
  questionDifficulty: "bronze", // 실제 출제되는 문제 난이도 (레벨과 독립적으로 하향 조절 가능!)
  friends: [],    // 직접 초대한 친구 목록
  xp: 0,
  streak: 0,
  iceShield: 0,
  lastActiveDate: "",
  quests: [],
  achievements: [],
  logs: [],
  subjectProgress: {
    math: 0,
    sci: 0,
    eng: 0
  },
  stats: {
    totalSolved: 0,
    totalMistakes: 0,
    totalMistakesAnalyzed: 0,
    conceptRetriesCleared: 0
  }
};

// Local storage key name
const STORAGE_KEY = "concept_master_user_state";

// Constants for Tiers
const TIER_NAMES = {
  bronze: { ko: "브론즈", icon: "tier-bronze" },
  silver: { ko: "실버", icon: "tier-silver" },
  gold: { ko: "골드", icon: "tier-gold" }
};

// Avatar FontAwesome mappings
const AVATAR_ICONS = {
  wizard: "fa-hat-wizard",
  astronaut: "fa-user-astronaut",
  fox: "fa-paw",
  owl: "fa-glasses"
};

// Web Audio API Synthesizer (No sound files required!)
let audioCtx = null;

function playSound(type) {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    // Resume context if suspended (browser security)
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === "correct") {
      // Sweet double chime
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === "wrong") {
      // Low buzz
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(130.81, now); // C3
      osc.frequency.linearRampToValueAtTime(85.00, now + 0.3);
      gainNode.gain.setValueAtTime(0.2, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === "levelup") {
      // Ascending triumphant major arpeggio
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C4, E4, G4, C5, E5, G5, C6
      osc.type = "triangle";
      gainNode.gain.setValueAtTime(0.1, now);
      
      notes.forEach((freq, idx) => {
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      });
      
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
      osc.start(now);
      osc.stop(now + 0.8);
    } else if (type === "demote") {
      // Gentle downward pitch slide representing calming down / demotion
      osc.type = "sine";
      osc.frequency.setValueAtTime(329.63, now); // E4
      osc.frequency.exponentialRampToValueAtTime(196.00, now + 0.5); // G3
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  } catch (err) {
    console.warn("Web Audio API not fully supported/initialized yet.", err);
  }
}

// Custom Toast Notification (Floating Simulation Feed)
function showToast(text, iconClass = "fa-solid fa-bell") {
  const feed = document.getElementById("simulation-feed");
  if (!feed) return;

  const toast = document.createElement("div");
  toast.className = "feed-notification";
  toast.innerHTML = `
    <i class="${iconClass}"></i>
    <div class="feed-text">${text}</div>
  `;

  feed.appendChild(toast);

  // Automatically remove toast after 4.5 seconds
  setTimeout(() => {
    toast.style.animation = "screen-fade-in 0.3s cubic-bezier(0.25, 0.8, 0.25, 1) reverse forwards";
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}

// Pending inviter state to process real invite links
let pendingInviter = "";

// 1. Initial Launch Handler
document.addEventListener("DOMContentLoaded", () => {
  loadState();
  setupEventListeners();
  
  // URL Parameter Check for Real Working Invitation Link!
  const urlParams = new URLSearchParams(window.location.search);
  const inviteCode = urlParams.get("inviteCode");
  const inviterName = urlParams.get("from");
  
  if (inviteCode === "1004" && inviterName) {
    pendingInviter = decodeURIComponent(inviterName);
  }
  
  if (state.nickname) {
    // If user profile is already saved, skip login and head straight to dashboard
    showScreen("screen-dashboard");
    document.getElementById("app-header").style.display = "flex";
    document.getElementById("app-nav").style.display = "flex";
    updateUI();
    
    // Process invite if already logged in
    if (pendingInviter) {
      processPendingInvitation();
    }
  } else {
    showScreen("screen-welcome");
    
    // Alert the new user that they have been invited!
    if (pendingInviter) {
      setTimeout(() => {
        showToast(`[${pendingInviter}]님이 당신을 학습방으로 초대했습니다! 닉네임을 입력해 입장하면 친구 등록이 자동 완료됩니다. 🤝`, "fa-solid fa-envelope-open-text");
      }, 1000);
    }
  }

  // Start Social Simulation Feed
  startSocialSimulation();
});

// Setup DOM Event Listeners
function setupEventListeners() {
  // Avatar selection
  const avatarOptions = document.querySelectorAll(".avatar-option");
  avatarOptions.forEach(opt => {
    opt.addEventListener("click", () => {
      avatarOptions.forEach(o => o.classList.remove("selected"));
      opt.classList.add("selected");
      state.avatar = opt.dataset.avatar;
    });
  });

  // Welcome input enter key support
  const nameInput = document.getElementById("username");
  if (nameInput) {
    nameInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        initializeUser();
      }
    });
  }
}

// Switch screens with transition helper
function showScreen(screenId) {
  const screens = document.querySelectorAll(".screen");
  screens.forEach(s => s.classList.remove("active"));
  
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add("active");
  }
}

// Toggle Dashboard and Mistakes log navigation tabs
function switchTab(tabName) {
  const tabs = document.querySelectorAll(".nav-tab");
  tabs.forEach(t => t.classList.remove("active"));
  
  const event = window.event;
  if (event) {
    event.currentTarget.classList.add("active");
  }
  
  if (tabName === "dashboard") {
    showScreen("screen-dashboard");
    updateUI();
  } else if (tabName === "logs") {
    showScreen("screen-logs");
    renderMistakeLogs();
  }
}

// Load State from LocalStorage
function loadState() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      state = JSON.parse(data);
      // Double check sub-objects
      if (!state.stats) {
        state.stats = { totalSolved: 0, totalMistakes: 0, totalMistakesAnalyzed: 0, conceptRetriesCleared: 0 };
      }
      if (!state.subjectProgress) {
        state.subjectProgress = { math: 0, sci: 0, eng: 0 };
      }
      if (!state.friends) {
        state.friends = [
          { id: "friend_default", name: "김코딩", avatar: "astronaut", online: true, activity: "방금 공부방에 들어와 대기 중입니다! 🚀", streak: 3 }
        ];
      }
      if (!state.questionDifficulty) {
        state.questionDifficulty = state.tier || "bronze";
      }
    } catch (e) {
      console.error("Failed to parse local storage state. resetting.", e);
    }
  }
}

// Save State to LocalStorage
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function processPendingInvitation() {
  if (!pendingInviter) return;
  
  // Prevent adding yourself as friend
  if (pendingInviter === state.nickname) {
    pendingInviter = "";
    // Clean URL query parameters in address bar
    window.history.replaceState({}, document.title, window.location.pathname);
    return;
  }
  
  // Check if already in friends
  const alreadyFriend = state.friends.some(f => f.name === pendingInviter);
  
  if (!alreadyFriend) {
    const newFriend = {
      id: "friend_inviter_" + Date.now(),
      name: pendingInviter,
      avatar: "astronaut", // Cute default avatar for the inviter
      online: true,
      activity: "당신을 초대하고 함께 스터디룸 공부 대기 중! 🚀📚",
      streak: 3
    };
    state.friends.push(newFriend);
    saveState();
    updateUI();
    
    playSound("levelup");
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 }
    });
    
    setTimeout(() => {
      alert(`🎉 초대 수락 성공!\n\n[${pendingInviter}]님이 보낸 초대를 수락하여 스터디 파트너로 등록되었습니다! 함께 열공해 보아요! 🤝🔥`);
    }, 500);
  } else {
    showToast(`이미 [${pendingInviter}]님과 학습 파트너 관계입니다!`, "fa-solid fa-circle-check");
  }
  
  pendingInviter = "";
  // Clean URL query parameters in address bar
  window.history.replaceState({}, document.title, window.location.pathname);
}

// 2. Initialize User Account
function initializeUser() {
  const nickname = document.getElementById("username").value.trim();
  if (!nickname) {
    alert("공부 마스터가 되실 이름을 입력해 주세요!");
    return;
  }
  
  const startingTier = document.getElementById("starting-tier").value;
  
  state.nickname = nickname;
  state.tier = startingTier;
  state.tierLevel = 3; // Starting at level 3 of the tier
  state.questionDifficulty = startingTier; // Initialize practice difficulty
  state.friends = [
    { id: "friend_default", name: "김코딩", avatar: "astronaut", online: true, activity: "방금 공부방에 들어와 대기 중입니다! 🚀", streak: 3 }
  ];
  state.xp = 0;
  state.streak = 1; // First day start!
  state.iceShield = 1; // Gift 1 shield to protect streak
  state.lastActiveDate = new Date().toDateString();
  state.quests = [];
  state.achievements = [];
  state.logs = [];
  state.subjectProgress = { math: 0, sci: 0, eng: 0 };
  state.stats = {
    totalSolved: 0,
    totalMistakes: 0,
    totalMistakesAnalyzed: 0,
    conceptRetriesCleared: 0
  };

  generateDailyQuests(true);
  saveState();

  // If there's a pending inviter, process it now!
  if (pendingInviter) {
    processPendingInvitation();
  }

  // Celebrate initial creation
  playSound("levelup");
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 }
  });

  // Switch to dashboard
  document.getElementById("app-header").style.display = "flex";
  document.getElementById("app-nav").style.display = "flex";
  showScreen("screen-dashboard");
  updateUI();
  
  showToast(`반갑습니다, ${state.nickname}님! 오늘부터 오답 없는 완벽한 개념 마스터에 도전하세요.`, "fa-solid fa-graduation-cap");
}

// 3. Daily Quests Generator
function generateDailyQuests(force = false) {
  const todayStr = new Date().toDateString();
  
  // Check if date changed or no quests
  if (state.lastActiveDate !== todayStr || state.quests.length === 0 || force) {
    
    // Check Streak progress
    if (state.lastActiveDate && state.lastActiveDate !== todayStr) {
      const lastDate = new Date(state.lastActiveDate);
      const today = new Date(todayStr);
      const diffTime = Math.abs(today - lastDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        // Continuous day increment
        state.streak += 1;
        showToast(`연속 학습 ${state.streak}일 달성! 🔥`, "fa-solid fa-fire");
      } else if (diffDays > 1) {
        // Broke streak - check shield
        if (state.iceShield > 0) {
          state.iceShield -= 1;
          showToast("오랫동안 학습을 쉬어 스트릭이 깨질 뻔했으나, 빙결 Shield가 파손되며 스트릭을 수호했습니다! ❄️", "fa-solid fa-snowflake");
        } else {
          state.streak = 1; // Reset to 1
          showToast("꾸준히 방문하는 습관을 잃었습니다. 스트릭이 초기화되었습니다. 힘내서 다시 올려요!", "fa-solid fa-circle-exclamation");
        }
      }
    }
    
    state.lastActiveDate = todayStr;
    
    // Select 3 random quests
    const questPool = [
      { id: "solve_math", title: "수학 분야 개념 다지기", desc: "수학 문제 2개 맞히기", target: 2, current: 0, category: "math" },
      { id: "solve_sci", title: "과학 분야 탐구하기", desc: "과학 문제 2개 맞히기", target: 2, current: 0, category: "sci" },
      { id: "solve_eng", title: "영어 문법 교정하기", desc: "영어 문제 2개 맞히기", target: 2, current: 0, category: "eng" },
      { id: "analyze_mistake", title: "실패는 성공의 어머니", desc: "오답 자가진단 분석 1회 수행", target: 1, current: 0, category: "mistake" },
      { id: "level_up_test", title: "나의 한계 극복 도전", desc: "레벨업 테스트 1회 응시", target: 1, current: 0, category: "leveltest" }
    ];
    
    // Shuffle and pick 3
    const shuffled = questPool.sort(() => 0.5 - Math.random());
    state.quests = shuffled.slice(0, 3);
    saveState();
  }
}

// 4. Update Quest Progress
function progressQuest(key, amount = 1) {
  let changed = false;
  state.quests.forEach(q => {
    if ((q.id === key || q.category === key) && q.current < q.target) {
      q.current = Math.min(q.target, q.current + amount);
      changed = true;
      
      // If completed just now
      if (q.current === q.target) {
        showToast(`퀘스트 완료: [${q.title}] 달성! +30 XP 🎁`, "fa-solid fa-gift");
        gainXP(30);
        
        // Complete all check
        checkAllQuestsCompleted();
      }
    }
  });
  
  if (changed) {
    saveState();
    updateUI();
  }
}

// Check if all 3 daily quests completed to award Ice Shield
function checkAllQuestsCompleted() {
  const allCompleted = state.quests.every(q => q.current >= q.target);
  if (allCompleted) {
    state.iceShield += 1;
    showToast("경축! 오늘의 퀘스트를 모두 완료했습니다. 스트릭 빙결 Shield 1개를 보상으로 획득했습니다! ❄️🛡️", "fa-solid fa-shield-halved");
    saveState();
  }
}

// Gain Experience Points (XP)
function gainXP(amount) {
  state.xp += amount;
  if (state.xp >= 100) {
    state.xp -= 100;
    // Level up tierLevel (like Bronze III -> Bronze II)
    if (state.tierLevel > 1) {
      state.tierLevel -= 1;
      showToast(`레벨 등급이 올랐습니다! ${TIER_NAMES[state.tier].ko} ${state.tierLevel + 1}등급 → ${state.tierLevel}등급 ✨`, "fa-solid fa-angles-up");
      playSound("levelup");
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0 }
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1 }
      });
    } else {
      // Need Level-up Test to promote tier
      state.xp = 99; // Cap at 99
      showToast("다음 티어인 상위 등급으로 도약할 준비가 되었습니다! '스스로 레벨업 테스트'를 수행하여 진정한 승급에 도전하세요!", "fa-solid fa-crown");
    }
  }
  saveState();
  updateUI();
}

// Check and Unlock Achievements
function checkAchievements() {
  let unlockedCount = 0;
  achievementDatabase.forEach(ach => {
    if (!state.achievements.includes(ach.id)) {
      if (ach.condition(state)) {
        state.achievements.push(ach.id);
        unlockedCount++;
        showToast(`🏆 새로운 업적 달성! [${ach.title}]`, "fa-solid fa-trophy");
        playSound("levelup");
        confetti({
          particleCount: 80,
          spread: 80,
          colors: ['#ffd700', '#c0c0c0', '#cd7f32']
        });
      }
    }
  });
  
  if (unlockedCount > 0) {
    saveState();
  }
}

// 5. Update UI with current state
function updateUI() {
  if (!state.nickname) return;
  
  // Header Info
  document.getElementById("user-nickname").innerText = state.nickname;
  
  const formattedTier = `${TIER_NAMES[state.tier].ko} ` + (state.tierLevel === 3 ? "III" : state.tierLevel === 2 ? "II" : "I");
  const tierIconHtml = `<span class="tier-badge-icon ${TIER_NAMES[state.tier].icon}"></span> ${formattedTier}`;
  document.getElementById("user-tier").innerHTML = tierIconHtml;
  
  document.getElementById("xp-text").innerText = `${state.xp} / 100 XP`;
  document.getElementById("streak-text").innerText = `${state.streak}일 연속 🔥`;
  document.getElementById("shield-text").innerText = `${state.iceShield}개`;
  
  // Render question difficulty chip
  const qDiffText = document.getElementById("q-diff-text");
  if (qDiffText) {
    const diffKo = state.questionDifficulty === "gold" ? "골드 🥇" : state.questionDifficulty === "silver" ? "실버 🥈" : "브론즈 🥉";
    qDiffText.innerText = `문제: ${diffKo}`;
  }
  
  // Load avatar in header
  const avatarHeader = document.getElementById("header-avatar");
  avatarHeader.innerHTML = `<i class="fa-solid ${AVATAR_ICONS[state.avatar]}"></i>`;
  
  // Daily Quests Render
  const questContainer = document.getElementById("quests-list-container");
  questContainer.innerHTML = "";
  
  // Check daily quests validity
  generateDailyQuests();
  
  state.quests.forEach(q => {
    const isCompleted = q.current >= q.target;
    const progressPercent = Math.round((q.current / q.target) * 100);
    
    const questItem = document.createElement("div");
    questItem.className = "quest-item";
    questItem.innerHTML = `
      <div class="quest-details">
        <span class="quest-title">${q.title}</span>
        <span class="quest-progress-text">${q.desc} (${q.current}/${q.target})</span>
      </div>
      <div style="display: flex; align-items: center; gap: 1rem;">
        <div class="progress-bar-bg" style="width: 80px; height: 5px; margin-bottom: 0;">
          <div class="progress-bar-fill" style="width: ${progressPercent}%; background: ${isCompleted ? 'var(--success-gradient)' : 'var(--primary-gradient)'};"></div>
        </div>
        <div class="quest-status-icon ${isCompleted ? 'completed' : 'locked'}">
          <i class="fa-solid ${isCompleted ? 'fa-check' : 'fa-lock'}"></i>
        </div>
      </div>
    `;
    questContainer.appendChild(questItem);
  });
  
  // Update Subjects Progress bars
  // Compute progress: Solved problems / Total database problems per subject
  const subjects = ["math", "sci", "eng"];
  subjects.forEach(sub => {
    const totalSubProblems = problemDatabase.filter(p => p.subject === sub).length;
    const solvedCount = state.subjectProgress[sub] || 0;
    const percent = totalSubProblems > 0 ? Math.min(100, Math.round((solvedCount / totalSubProblems) * 100)) : 0;
    
    const fillBar = document.getElementById(`${sub}-progress`);
    const valText = document.getElementById(`${sub}-progress-val`);
    if (fillBar) fillBar.style.width = `${percent}%`;
    if (valText) valText.innerText = `${percent}%`;
  });
  
  // Render Achievements Box
  const achContainer = document.getElementById("achievements-grid-container");
  achContainer.innerHTML = "";
  
  // First run achievement scan
  checkAchievements();
  
  achievementDatabase.forEach(ach => {
    const isUnlocked = state.achievements.includes(ach.id);
    const achIcon = document.createElement("div");
    achIcon.className = `achievement-icon ${isUnlocked ? 'unlocked' : 'locked'}`;
    
    // Icon mapping
    let icon = "🏆";
    if (ach.id === "first_solve") icon = "👣";
    else if (ach.id === "mistake_analyzer") icon = "🧠";
    else if (ach.id === "concept_conqueror") icon = "⚔️";
    else if (ach.id === "streak_3") icon = "🔥";
    else if (ach.id === "streak_7") icon = "🌟";
    else if (ach.id === "level_up_bronze") icon = "🥉";
    else if (ach.id === "level_up_silver") icon = "🥈";
    
    achIcon.innerHTML = `
      ${icon}
      <div class="achievement-tooltip">
        <div class="achievement-tooltip-title">${ach.title}</div>
        <div class="achievement-tooltip-desc">${ach.description}</div>
        <div style="font-size: 0.65rem; color: ${isUnlocked ? 'var(--success)' : 'var(--text-muted)'}; margin-top: 0.3rem;">
          ${isUnlocked ? '획득 완료' : '잠겨 있음'}
        </div>
      </div>
    `;
    achContainer.appendChild(achIcon);
  });
  
  // Render Social Study Room (Friends)
  renderFriendsList();
}

function renderFriendsList() {
  const container = document.getElementById("friends-list-container");
  if (!container) return;
  container.innerHTML = "";
  
  if (!state.friends || state.friends.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 2rem 1rem; color: var(--text-muted); font-size: 0.85rem;">
        <i class="fa-solid fa-user-group" style="font-size: 1.8rem; margin-bottom: 0.6rem; display: block; color: var(--text-muted); opacity: 0.5;"></i>
        아직 공부방에 초대한 친구가 없습니다.<br>
        우측 상단 <b>[친구 초대]</b>를 눌러 파트너를 추가하세요! ➕
      </div>
    `;
    return;
  }
  
  state.friends.forEach(f => {
    const friendItem = document.createElement("div");
    friendItem.className = "friend-item";
    
    const avatarHtml = `<i class="fa-solid ${AVATAR_ICONS[f.avatar]}"></i>`;
    
    friendItem.innerHTML = `
      <div class="friend-left">
        <div class="friend-avatar" style="${f.online ? 'border-color: var(--success);' : ''}">
          ${avatarHtml}
        </div>
        <div class="friend-info">
          <span class="friend-name">${f.name} <span style="font-size: 0.75rem; color: var(--streak-color);">🔥 ${f.streak}일</span></span>
          <span class="friend-status ${f.online ? 'online' : ''}">${f.activity}</span>
        </div>
      </div>
      <div style="display: flex; gap: 0.4rem;">
        <button class="cheer-btn" onclick="cheerFriend('${f.name}')" style="padding: 0.35rem 0.6rem;" title="응원 메시지 보내기">
          <i class="fa-solid fa-heart" style="color: #ff4757;"></i> 응원
        </button>
        <button class="cheer-btn" onclick="removeFriend('${f.id}')" style="padding: 0.35rem 0.6rem; border-color: rgba(255, 71, 87, 0.35); color: #ff4757;" title="친구방에서 제외">
          <i class="fa-solid fa-user-xmark"></i>
        </button>
      </div>
    `;
    container.appendChild(friendItem);
  });
}

// Cheer Friend action
function cheerFriend(name) {
  confetti({
    particleCount: 30,
    spread: 60,
    origin: { y: 0.8 }
  });
  
  showToast(`${name} 친구에게 응원과 따뜻한 학습 불꽃을 전송했습니다! ❤️🚀`, "fa-solid fa-paper-plane");
  
  // Friend responds with a delay
  setTimeout(() => {
    const responses = [
      `님이 손을 흔들며 고마움을 전합니다! 👋`,
      `님이 답례로 힘내라며 우정의 Confetti를 반사했습니다! 🎉`,
      `님이 '오늘 퀘스트 같이 완수해 봐요!'라며 힘을 보탭니다. 👍`
    ];
    const randResp = responses[Math.floor(Math.random() * responses.length)];
    showToast(`${name}${randResp}`, "fa-solid fa-face-smile");
  }, 2000);
}

// Start randomized activity notification feed using real friends
function startSocialSimulation() {
  setInterval(() => {
    // Only fire if user logged in and has friends
    if (!state.nickname || !state.friends || state.friends.length === 0) return;
    
    // 25% chance to trigger alert
    if (Math.random() < 0.25) {
      // Pick a random real friend
      const randFriend = state.friends[Math.floor(Math.random() * state.friends.length)];
      
      const friendActivities = [
        { action: "님이 방금 수학 유사 문항을 모두 완료하고 오답 탈출에 성공했습니다! ⚔️", icon: "fa-solid fa-briefcase-medical" },
        { action: "님이 오늘의 학습 퀘스트를 완료하여 빙결 Shield를 획득했습니다! ❄️", icon: "fa-solid fa-shield-halved" },
        { action: "님이 영어 문법 심사 테스트를 높은 성적으로 통과했습니다! 🥈", icon: "fa-solid fa-circle-up" },
        { action: "님이 스터디룸에 복귀해 오늘의 실력 평가를 진행하고 있습니다. 🔥", icon: "fa-solid fa-user-check" }
      ];
      
      const event = friendActivities[Math.floor(Math.random() * friendActivities.length)];
      showToast(`<b>${randFriend.name}</b>${event.action}`, event.icon);
      
      // Update real friend status in UI
      if (event.action.includes("복귀")) {
        randFriend.online = true;
        randFriend.activity = "실시간 학습을 진행하고 있습니다. ✍️";
      } else {
        randFriend.activity = event.action.replace("님이 방금 ", "").replace(" 완료했습니다!", "").replace("<b>", "").replace("</b>", "");
      }
      
      renderFriendsList();
    }
  }, 20000);
}

// 6. Play Console Engine (Quiz solving)
let activeSession = null;

function startQuiz(subject) {
  // Filter questions for matching subject and appropriate level
  let targetLevel = state.questionDifficulty || state.tier;
  
  let problems = problemDatabase.filter(p => p.subject === subject && p.level === targetLevel);
  
  if (problems.length === 0) {
    // Fallback if no tier questions
    problems = problemDatabase.filter(p => p.subject === subject);
  }
  
  // Shuffle questions and select 3
  const shuffled = problems.sort(() => 0.5 - Math.random());
  const selectedProblems = shuffled.slice(0, 3);
  
  if (selectedProblems.length === 0) {
    alert("아쉽게도 현재 난이도에 알맞은 준비된 문제가 부족합니다. 조속히 추가하겠습니다!");
    return;
  }
  
  activeSession = {
    subject: subject,
    problems: selectedProblems,
    currentIndex: 0,
    wrongCount: 0,
    isConceptRetryMode: false,
    conceptRetryCount: 0,
    conceptRetryStreak: 0,
    retryProblems: [],
    retryConcept: null,
    retryConceptName: "",
    wrongDiagnosisPending: null
  };
  
  showScreen("screen-quiz");
  renderQuizQuestion();
}

function renderQuizQuestion() {
  if (!activeSession) return;
  
  // Hide prescription overlay
  document.getElementById("explanation-panel").classList.remove("show");
  document.getElementById("quiz-footer-actions").style.display = "flex";
  
  const isRetry = activeSession.isConceptRetryMode;
  const prescriptionNotice = document.getElementById("retry-prescription-notice");
  const subjectBadge = document.getElementById("quiz-subject-badge");
  const stepIndicator = document.getElementById("quiz-step-text");
  
  let currentProb;
  if (isRetry) {
    prescriptionNotice.style.display = "flex";
    subjectBadge.className = "quiz-badge retry";
    subjectBadge.innerHTML = `⚠️ 재학습 : ${activeSession.retryConceptName}`;
    
    currentProb = activeSession.retryProblems[activeSession.currentIndex];
    stepIndicator.innerText = `개념 유사 문항 (${activeSession.conceptRetryStreak} / 2개 연속 성공 필요)`;
  } else {
    prescriptionNotice.style.display = "none";
    subjectBadge.className = "quiz-badge";
    subjectBadge.innerHTML = `${activeSession.problems[0].subjectKo} : ${TIER_NAMES[state.tier].ko} 등급`;
    
    currentProb = activeSession.problems[activeSession.currentIndex];
    stepIndicator.innerText = `기본 확인 문항 ${activeSession.currentIndex + 1} / ${activeSession.problems.length}`;
  }
  
  activeSession.activeProblem = currentProb;
  
  // Invalidate UI components
  document.getElementById("quiz-question-container").innerHTML = currentProb.question;
  
  const optionsContainer = document.getElementById("quiz-options-container");
  optionsContainer.innerHTML = "";
  
  currentProb.options.forEach((opt, idx) => {
    const optLetter = String.fromCharCode(65 + idx); // A, B, C, D
    const button = document.createElement("button");
    button.className = "option-btn";
    button.onclick = () => selectOption(idx);
    button.innerHTML = `
      <div class="option-badge">${optLetter}</div>
      <div style="flex: 1;">${opt}</div>
    `;
    optionsContainer.appendChild(button);
  });
}

function selectOption(selectedIndex) {
  if (!activeSession) return;
  
  const currentProb = activeSession.activeProblem;
  const optionsContainer = document.getElementById("quiz-options-container");
  const buttons = optionsContainer.querySelectorAll(".option-btn");
  
  // Freeze button clicks
  buttons.forEach(btn => btn.removeAttribute("onclick"));
  
  const isCorrect = selectedIndex === currentProb.answer;
  
  if (isCorrect) {
    buttons[selectedIndex].classList.add("correct");
    playSound("correct");
    
    // Render Explanation Panel with Success Theme
    const expPanel = document.getElementById("explanation-panel");
    const expTitle = document.getElementById("explanation-title-area");
    const expText = document.getElementById("explanation-text-content");
    const expTip = document.getElementById("explanation-concept-tip");
    const expActions = document.getElementById("explanation-actions");
    
    expPanel.classList.add("show");
    expTitle.className = "explanation-header correct";
    expTitle.innerHTML = `<i class="fa-solid fa-circle-check"></i> 정답입니다!`;
    expText.innerHTML = currentProb.explanation;
    expTip.innerText = `이 문제의 주요 개념은 [${currentProb.conceptKo}] 입니다. 이와 일치하는 올바른 공식을 상기하세요.`;
    
    // Quest progression
    progressQuest(`solve_${activeSession.subject}`, 1);
    state.stats.totalSolved += 1;
    gainXP(15);
    
    if (activeSession.isConceptRetryMode) {
      activeSession.conceptRetryStreak += 1;
      
      if (activeSession.conceptRetryStreak >= 2) {
        // Successfully broke out of mistake retry loop!
        state.stats.conceptRetriesCleared += 1;
        
        expActions.innerHTML = `
          <button class="action-btn" style="background: var(--success-gradient); box-shadow: 0 4px 15px var(--success-glow);" onclick="exitRetryModeSuccess()">
            개념 마스터 통과! 대시보드로 가기 <i class="fa-solid fa-circle-check"></i>
          </button>
        `;
      } else {
        // Proceed to next retry question
        expActions.innerHTML = `
          <button class="action-btn" style="background: var(--primary-gradient);" onclick="nextQuestion()">
            연속 검증 다음 문제 풀기 <i class="fa-solid fa-arrow-right"></i>
          </button>
        `;
      }
    } else {
      // Normal flow
      expActions.innerHTML = `
        <button class="action-btn" style="background: var(--primary-gradient);" onclick="nextQuestion()">
          다음 문제로 이동 <i class="fa-solid fa-arrow-right"></i>
        </button>
      `;
    }
    
    document.getElementById("quiz-footer-actions").style.display = "none";
    
  } else {
    // WRONG! Highlight selected wrong option & show correct option
    buttons[selectedIndex].classList.add("wrong");
    buttons[currentProb.answer].classList.add("correct");
    playSound("wrong");
    
    state.stats.totalMistakes += 1;
    saveState();
    
    // Put wrong details in state to hold until user submits reflection modal
    activeSession.wrongDiagnosisPending = {
      problem: currentProb,
      selectedIndex: selectedIndex
    };
    
    // Launch Metacognitive Mistake Diagnosis Modal!
    setTimeout(() => {
      openMistakeDiagnosisModal();
    }, 1200);
  }
}

// 7. Mistake Tracking & Prescription Engine (Modal Logic)
let selectedMistakeReasonCode = "";

function openMistakeDiagnosisModal() {
  const modal = document.getElementById("modal-mistake");
  modal.classList.add("show");
  
  // Reset fields
  selectedMistakeReasonCode = "";
  const cards = document.querySelectorAll(".reason-card");
  cards.forEach(c => c.classList.remove("selected"));
  document.getElementById("mistake-reflection").value = "";
}

function selectMistakeReason(reasonCode) {
  selectedMistakeReasonCode = reasonCode;
  
  const cards = document.querySelectorAll(".reason-card");
  cards.forEach(c => c.classList.remove("selected"));
  
  document.getElementById(`reason-${reasonCode === 'calculation' ? 'calc' : reasonCode === 'concept' ? 'concept' : 'misread'}`).classList.add("selected");
}

function submitMistakeDiagnosis() {
  if (!selectedMistakeReasonCode) {
    alert("오답이 발생한 가장 정확한 원인을 카드 중에서 꼭 골라주세요!");
    return;
  }
  
  const reflectionText = document.getElementById("mistake-reflection").value.trim();
  if (reflectionText.length < 5) {
    alert("성찰 기록은 최소 5자 이상 적어주세요. 성의껏 되돌아볼수록 실수가 재발하지 않습니다!");
    return;
  }
  
  const pending = activeSession.wrongDiagnosisPending;
  if (!pending) return;
  
  const prob = pending.problem;
  
  // 1. Log mistake into personal archive
  const newLog = {
    id: prob.id + "_" + Date.now(),
    date: new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
    subject: prob.subject,
    subjectKo: prob.subjectKo,
    concept: prob.concept,
    conceptKo: prob.conceptKo,
    question: prob.question,
    wrongAnswer: prob.options[pending.selectedIndex],
    correctAnswer: prob.options[prob.answer],
    explanation: prob.explanation,
    reason: selectedMistakeReasonCode,
    reflection: reflectionText
  };
  
  state.logs.unshift(newLog); // Prepend to show latest on top
  state.stats.totalMistakesAnalyzed += 1;
  saveState();
  
  // Progress Daily quest for mistake analysis
  progressQuest("analyze_mistake", 1);
  
  // 2. Hide Modal
  document.getElementById("modal-mistake").classList.remove("show");
  
  // 3. Activate dynamic conceptual prescriptions & transition quiz to retry mode!
  activeSession.isConceptRetryMode = true;
  activeSession.retryConcept = prob.concept;
  activeSession.retryConceptName = prob.conceptKo;
  activeSession.conceptRetryStreak = 0;
  
  // Fetch conceptually matching problems from database (exclude current one)
  const similarProbs = problemDatabase.filter(p => p.concept === prob.concept && p.id !== prob.id);
  
  // Shuffle similar problems
  activeSession.retryProblems = similarProbs.sort(() => 0.5 - Math.random());
  activeSession.currentIndex = 0;
  
  if (activeSession.retryProblems.length < 2) {
    // If database lacks similar questions, clone the database concept bank, or fallback
    // In our rich database we have at least 2 other fraction/equation questions
    // But just in case, inject from the same subject
    const fallbackProbs = problemDatabase.filter(p => p.subject === prob.subject && p.id !== prob.id);
    activeSession.retryProblems = activeSession.retryProblems.concat(fallbackProbs).slice(0, 3);
  }
  
  // Show the review prescription panel in UI with the retry action trigger button
  const expPanel = document.getElementById("explanation-panel");
  const expTitle = document.getElementById("explanation-title-area");
  const expText = document.getElementById("explanation-text-content");
  const expTip = document.getElementById("explanation-concept-tip");
  const expActions = document.getElementById("explanation-actions");
  
  expPanel.classList.add("show");
  expTitle.className = "explanation-header wrong";
  expTitle.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> 오답 원인 기록 완료`;
  expText.innerHTML = `
    <strong>나의 오답 복기:</strong> <span style="color: var(--text-secondary); font-style: italic;">"${reflectionText}"</span><br><br>
    <strong>정답 풀이 가이드:</strong> ${prob.explanation}
  `;
  expTip.innerHTML = `
    지피지기면 백전백승! <b>${prob.conceptKo}</b> 개념을 다시 마스터해야 탈출이 가능합니다.<br>
    동일 개념군 유사 쌍둥이 문제 2문항 처방전이 로드되었습니다.
  `;
  
  expActions.innerHTML = `
    <button class="action-btn" style="background: var(--danger-gradient); box-shadow: 0 4px 15px var(--danger-glow);" onclick="startRetrySession()">
      개념 약점 극복 유사 문항 풀기 <i class="fa-solid fa-file-prescription"></i>
    </button>
  `;
  
  document.getElementById("quiz-footer-actions").style.display = "none";
}

function startRetrySession() {
  renderQuizQuestion();
}

function nextQuestion() {
  if (!activeSession) return;
  
  if (activeSession.isConceptRetryMode) {
    activeSession.currentIndex = (activeSession.currentIndex + 1) % activeSession.retryProblems.length;
    renderQuizQuestion();
  } else {
    activeSession.currentIndex += 1;
    
    if (activeSession.currentIndex < activeSession.problems.length) {
      renderQuizQuestion();
    } else {
      // Normal quiz session fully cleared!
      // Add solved progression
      state.subjectProgress[activeSession.subject] = (state.subjectProgress[activeSession.subject] || 0) + 1;
      saveState();
      
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 }
      });
      
      showToast(`축하합니다! ${activeSession.problems[0].subjectKo} 기본 개념 점검 세트를 완전히 격파했습니다! 🎉`, "fa-solid fa-trophy");
      
      exitToDashboard();
    }
  }
}

function exitRetryModeSuccess() {
  // Successful checkout of retry
  showToast(`쾌거! ${activeSession.retryConceptName} 오답 처방전을 모두 해결하고 개념 탈출에 성공했습니다! 🛡️`, "fa-solid fa-shield");
  
  confetti({
    particleCount: 100,
    spread: 80,
    origin: { y: 0.6 }
  });
  
  exitToDashboard();
}

function exitToDashboard() {
  if (activeSession && activeSession.isLevelTest) {
    clearInterval(activeSession.levelTestTimerInterval);
  }
  
  activeSession = null;
  showScreen("screen-dashboard");
  updateUI();
}

// 8. Adaptive Difficulty: Level-up Test Engine
function startLevelUpTest() {
  let nextDifficulty;
  if (state.tier === "bronze") nextDifficulty = "silver";
  else if (state.tier === "silver") nextDifficulty = "gold";
  else {
    alert("축하합니다! 이미 최고 등급인 '골드 마스터' 단계에 도달하셨습니다. 지속적인 개념 복습을 이어가세요!");
    return;
  }
  
  const confirmTest = confirm(
    `정말로 등급 승급 심사를 보시겠습니까?\n\n` +
    `현재 티어: ${TIER_NAMES[state.tier].ko} (LV.${state.tierLevel})\n` +
    `도전 티어: ${TIER_NAMES[nextDifficulty].ko} III 단계\n\n` +
    `5문항이 출제되며 5분 타이머가 가동됩니다. 80%(4문제 이상) 득점 시 바로 승급합니다!`
  );
  
  if (!confirmTest) return;
  
  // Filter questions of the CHALLENGING next level
  let challengeProblems = problemDatabase.filter(p => p.level === nextDifficulty);
  if (challengeProblems.length === 0) {
    // If no questions in next level, use gold
    challengeProblems = problemDatabase.filter(p => p.level === "gold");
  }
  
  // Shuffle and pick 5
  const shuffled = challengeProblems.sort(() => 0.5 - Math.random());
  const selectedProblems = shuffled.slice(0, 5);
  
  activeSession = {
    isLevelTest: true,
    targetTier: nextDifficulty,
    problems: selectedProblems,
    currentIndex: 0,
    correctCount: 0,
    wrongCount: 0,
    timerSeconds: 300 // 5 minutes
  };
  
  showScreen("screen-level-test");
  renderLevelTestQuestion();
  
  // Progress Daily quest for level test
  progressQuest("leveltest", 1);
  
  // Start countdown timer
  const timerBox = document.getElementById("test-timer");
  const timerText = document.getElementById("timer-text");
  timerBox.classList.remove("ticking");
  
  activeSession.levelTestTimerInterval = setInterval(() => {
    if (!activeSession) {
      clearInterval(activeSession.levelTestTimerInterval);
      return;
    }
    
    activeSession.timerSeconds -= 1;
    
    const mins = Math.floor(activeSession.timerSeconds / 60).toString().padStart(2, "0");
    const secs = (activeSession.timerSeconds % 60).toString().padStart(2, "0");
    timerText.innerText = `${mins}:${secs}`;
    
    if (activeSession.timerSeconds <= 30) {
      timerBox.classList.add("ticking");
    }
    
    if (activeSession.timerSeconds <= 0) {
      clearInterval(activeSession.levelTestTimerInterval);
      alert("시간이 초과되어 레벨업 테스트가 자동으로 종료됩니다.");
      evaluateLevelTestResults();
    }
  }, 1000);
}

function renderLevelTestQuestion() {
  if (!activeSession || !activeSession.isLevelTest) return;
  
  const currentProb = activeSession.problems[activeSession.currentIndex];
  document.getElementById("test-progress-text").innerText = `문항 ${activeSession.currentIndex + 1} / ${activeSession.problems.length}`;
  document.getElementById("test-question-container").innerHTML = currentProb.question;
  
  const optionsContainer = document.getElementById("test-options-container");
  optionsContainer.innerHTML = "";
  
  currentProb.options.forEach((opt, idx) => {
    const optLetter = String.fromCharCode(65 + idx);
    const button = document.createElement("button");
    button.className = "option-btn";
    button.onclick = () => selectLevelTestOption(idx);
    button.innerHTML = `
      <div class="option-badge">${optLetter}</div>
      <div style="flex: 1;">${opt}</div>
    `;
    optionsContainer.appendChild(button);
  });
}

function selectLevelTestOption(selectedIndex) {
  if (!activeSession || !activeSession.isLevelTest) return;
  
  const currentProb = activeSession.problems[activeSession.currentIndex];
  const isCorrect = selectedIndex === currentProb.answer;
  
  if (isCorrect) {
    activeSession.correctCount += 1;
  } else {
    activeSession.wrongCount += 1;
  }
  
  // Go to next directly in exam mode (No instant feedback to mimic real exam)
  activeSession.currentIndex += 1;
  
  if (activeSession.currentIndex < activeSession.problems.length) {
    renderLevelTestQuestion();
  } else {
    clearInterval(activeSession.levelTestTimerInterval);
    evaluateLevelTestResults();
  }
}

function evaluateLevelTestResults() {
  const correct = activeSession.correctCount;
  const total = activeSession.problems.length;
  const targetTier = activeSession.targetTier;
  
  const isPass = correct >= 4; // 80% passing
  
  if (isPass) {
    // Promote Tier!
    state.tier = targetTier;
    state.tierLevel = 3; // Reset tierLevel to 3 of new rank
    state.questionDifficulty = targetTier; // Elevate active practicing difficulty too!
    saveState();
    
    playSound("levelup");
    
    // Massive confetti explosion
    const duration = 5 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000 };

    function randomInRange(min, max) {
      return Math.random() * (max - min) + min;
    }

    const interval = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
      confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
    }, 250);
    
    alert(
      `🎉 축하합니다! 레벨업 테스트를 훌륭하게 통과했습니다!\n\n` +
      `정답 수: ${correct} / ${total} 개\n` +
      `새로운 학습 등급: ${TIER_NAMES[targetTier].ko} III 🥇\n\n` +
      `더욱 흥미롭고 깊이 있는 최고 난이도 문제가 학습장에 등장합니다!`
    );
  } else {
    // Fail
    playSound("wrong");
    alert(
      `🔔 레벨업 테스트 불합격 안내\n\n` +
      `정답 수: ${correct} / ${total} 개 (합격 컷: 4개 이상)\n\n` +
      `아직 개념 숙지가 조금 더 필요합니다. 현재 수준의 기본 개념 문항과 오답 처방전을 완벽히 마친 뒤 다시 도전해 주세요!`
    );
  }
  
  exitToDashboard();
}

// 9. Mistakes Log Notes Tab Logic
function renderMistakeLogs() {
  const container = document.getElementById("logs-container-list");
  if (!container) return;
  container.innerHTML = "";
  
  if (state.logs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-shield-heart"></i>
        <h3>등록된 약점이 없습니다!</h3>
        <p>훌륭합니다! 틀린 오답이 한 건도 없거나 모두 격파된 상태입니다.</p>
      </div>
    `;
    return;
  }
  
  state.logs.forEach((log) => {
    const logItem = document.createElement("div");
    logItem.className = "glass-panel log-item";
    logItem.style.padding = "1.5rem";
    logItem.style.marginBottom = "1.2rem";
    
    const reasonIcon = log.reason === 'calculation' ? '🧮 계산 실수' : log.reason === 'concept' ? '💡 개념 혼동' : '🔍 지문 오독';
    
    logItem.innerHTML = `
      <div class="log-meta">
        <span><i class="fa-solid fa-folder-open"></i> ${log.subjectKo} > <b>${log.conceptKo}</b></span>
        <span><i class="fa-regular fa-clock"></i> ${log.date}</span>
      </div>
      
      <div style="font-size: 1.05rem; font-weight: 600; margin: 0.8rem 0; line-height: 1.5;">
        ${log.question}
      </div>
      
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; font-size: 0.85rem; margin-bottom: 0.8rem;">
        <div style="background: rgba(350, 80, 55, 0.08); padding: 0.6rem; border-radius: 6px; border: 1px solid rgba(350, 80, 55, 0.15);">
          <span style="color: var(--danger); font-weight: 700;">내가 골랐던 오답:</span> ${log.wrongAnswer}
        </div>
        <div style="background: rgba(142, 70, 45, 0.08); padding: 0.6rem; border-radius: 6px; border: 1px solid rgba(142, 70, 45, 0.15);">
          <span style="color: var(--success); font-weight: 700;">올바른 해답:</span> ${log.correctAnswer}
        </div>
      </div>
      
      <div class="log-user-reason">
        <strong>⚠️ 오답 원인 분석 (자가진단):</strong> <span style="background: rgba(255,255,255,0.08); padding: 0.2rem 0.5rem; border-radius: 4px; font-weight: 600; font-size: 0.75rem; margin-right: 0.5rem;">${reasonIcon}</span><br>
        <span style="color: var(--text-secondary); display: block; margin-top: 0.3rem;">"${log.reflection}"</span>
      </div>

      <div style="margin-top: 1rem; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 0.8rem; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size: 0.8rem; color: var(--text-muted);"><i class="fa-solid fa-lightbulb"></i> 개념 요약: ${log.explanation.split("<br>")[0]}</span>
        <button class="cheer-btn" onclick="retrySingleConcept('${log.concept}', '${log.subject}')" style="background: var(--primary-gradient); border-color: transparent;">
          <i class="fa-solid fa-arrows-spin"></i> 이 개념 다시 훈련하기
        </button>
      </div>
    `;
    
    container.appendChild(logItem);
  });
}

function retrySingleConcept(conceptCode, subjectCode) {
  // Directly trigger retry training for selected concept
  const list = problemDatabase.filter(p => p.concept === conceptCode);
  const shuffled = list.sort(() => 0.5 - Math.random());
  
  activeSession = {
    subject: subjectCode,
    problems: shuffled.slice(0, 1), // 1 base
    currentIndex: 0,
    wrongCount: 0,
    isConceptRetryMode: true,
    conceptRetryCount: 0,
    conceptRetryStreak: 0,
    retryProblems: shuffled.slice(0, 3), // Load 3 questions of same concept for retry
    retryConcept: conceptCode,
    retryConceptName: list[0] ? list[0].conceptKo : "개념 트레이닝",
    wrongDiagnosisPending: null
  };
  
  showScreen("screen-quiz");
  renderQuizQuestion();
  showToast(`[${activeSession.retryConceptName}] 개념 긴급 보강 훈련을 시작합니다. 2개 연속 정답에 도달하세요!`, "fa-solid fa-arrows-spin");
}

function clearLogs() {
  if (confirm("정말로 모든 오답 백과사전 데이터를 삭제하시겠습니까? (삭제된 오답은 복구되지 않습니다.)")) {
    state.logs = [];
    saveState();
    renderMistakeLogs();
    showToast("오답 노트가 성공적으로 초기화되었습니다.", "fa-solid fa-trash-can");
  }
}

function lowerDifficulty() {
  // If already at lowest (bronze)
  if (state.questionDifficulty === "bronze") {
    alert("이미 가장 기초 난이도인 '브론즈' 문항들이 출제되고 있습니다. 천천히 다시 풀며 개념을 익혀보세요! 📚");
    return;
  }
  
  const currentDiffKo = state.questionDifficulty === "gold" ? "골드" : "실버";
  const nextDiffKo = state.questionDifficulty === "gold" ? "실버" : "브론즈";
  const userTierKo = `${TIER_NAMES[state.tier].ko} ` + (state.tierLevel === 3 ? "III" : state.tierLevel === 2 ? "II" : "I");

  const confirmDemote = confirm(
    `정말로 출제되는 문제의 난이도를 한 단계 낮추시겠습니까?\n\n` +
    `현재 프로필 등급: ${userTierKo} (유지 완료) 🛡️\n` +
    `현재 문제 난이도: ${currentDiffKo} → 변경 후: ${nextDiffKo} 📉\n\n` +
    `난이도를 낮춰 기본 개념 학습을 한층 더 튼튼하게 다집니다. 회원님의 업적과 프로필 레벨은 안전하게 유지됩니다!`
  );
  
  if (!confirmDemote) return;
  
  // Demote question difficulty only
  if (state.questionDifficulty === "gold") {
    state.questionDifficulty = "silver";
  } else if (state.questionDifficulty === "silver") {
    state.questionDifficulty = "bronze";
  }
  
  saveState();
  playSound("demote");
  
  // Calming snow-like Confetti shower
  const end = Date.now() + (1.2 * 1000);
  const colors = ['#bbd2ec', '#ffffff', '#e2eafc']; // Ice blue, white, soft greyish blue
  
  (function frame() {
    confetti({
      particleCount: 2,
      angle: 60,
      spread: 45,
      origin: { x: 0, y: 0.8 },
      colors: colors
    });
    confetti({
      particleCount: 2,
      angle: 120,
      spread: 45,
      origin: { x: 1, y: 0.8 },
      colors: colors
    });
  
    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  }());
  
  showToast(`기초 보강! 출제 문제 난이도를 [${nextDiffKo}] 등급으로 조절했습니다. 프로필 등급은 보호됩니다! 📉🌱`, "fa-solid fa-sliders");
  
  updateUI();
}

// ==========================================
// 10. Friend Invite & Management Actions
// ==========================================

let selectedFriendAvatarCode = "wizard";

function openInviteModal() {
  const modal = document.getElementById("modal-invite");
  if (!modal) return;
  modal.classList.add("show");
  
  // Set invitation link dynamically relative to the current site address!
  const inviteLinkInput = document.getElementById("invite-link-input");
  if (inviteLinkInput) {
    const cleanUrl = window.location.href.split('?')[0].split('#')[0];
    const encodedUser = encodeURIComponent(state.nickname || "학습자");
    inviteLinkInput.value = `${cleanUrl}?inviteCode=1004&from=${encodedUser}`;
  }
  
  // Reset input fields
  document.getElementById("friend-name-input").value = "";
  selectedFriendAvatarCode = "wizard";
  
  // Reset avatar selected UI
  const avOptions = document.querySelectorAll("#friend-avatar-selector .avatar-option");
  avOptions.forEach(opt => opt.classList.remove("selected"));
  if (avOptions[0]) avOptions[0].classList.add("selected");
}

function closeInviteModal() {
  const modal = document.getElementById("modal-invite");
  if (modal) modal.classList.remove("show");
}

function selectFriendAvatar(element, avatarCode) {
  selectedFriendAvatarCode = avatarCode;
  const avOptions = document.querySelectorAll("#friend-avatar-selector .avatar-option");
  avOptions.forEach(opt => opt.classList.remove("selected"));
  element.classList.add("selected");
}

function copyInviteLink() {
  const inviteLinkInput = document.getElementById("invite-link-input");
  if (!inviteLinkInput) return;
  
  inviteLinkInput.select();
  inviteLinkInput.setSelectionRange(0, 99999); // For mobile devices
  
  try {
    navigator.clipboard.writeText(inviteLinkInput.value);
    showToast("초대 고유 링크가 클립보드에 복사되었습니다! 친구들에게 전송해 보세요. 🔗✨", "fa-solid fa-copy");
  } catch (err) {
    // Fallback if Clipboard API fails
    alert("초대 링크 복사에 실패했습니다. 수동으로 복사해 주세요:\n" + inviteLinkInput.value);
  }
}

function addFriendDirectly() {
  const nameInput = document.getElementById("friend-name-input");
  if (!nameInput) return;
  
  const friendName = nameInput.value.trim();
  if (!friendName) {
    alert("추가할 친구의 닉네임을 입력해 주세요!");
    return;
  }
  
  // Create new real friend item
  const newFriendObj = {
    id: "friend_" + Date.now(),
    name: friendName,
    avatar: selectedFriendAvatarCode,
    online: true,
    activity: "방금 공부방에 들어와 동시 학습 대기 중! ⚡📚",
    streak: 1
  };
  
  state.friends.push(newFriendObj);
  saveState();
  
  playSound("levelup");
  
  // Small confetti splash on add
  confetti({
    particleCount: 40,
    spread: 60,
    origin: { y: 0.6 }
  });
  
  closeInviteModal();
  updateUI();
  
  showToast(`[${friendName}] 학습 파트너가 성공적으로 추가되었습니다! 👋`, "fa-solid fa-user-plus");
}

function removeFriend(friendId) {
  const friendObj = state.friends.find(f => f.id === friendId);
  if (!friendObj) return;
  
  const confirmRemove = confirm(`[${friendObj.name}] 친구를 정말로 스터디룸에서 내보내시겠습니까?`);
  if (!confirmRemove) return;
  
  state.friends = state.friends.filter(f => f.id !== friendId);
  saveState();
  updateUI();
  
  showToast("학습 파트너를 공부방에서 안전하게 해제했습니다.", "fa-solid fa-user-minus");
}
