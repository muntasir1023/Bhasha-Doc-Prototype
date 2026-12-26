/* ==========================================================================
   Vasha Dock — Vanilla JS Application Engine
   100% static, zero build step, GitHub Pages ready.
   Features: Track themes, 5 interactive practice engines, Web Speech API audio,
   bulletproof localStorage + scroll restore, Saved Notebook, JSON backup/restore,
   and custom PWA install prompt.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'vasha_dock_state_v1';
  const LEGACY_STORAGE_KEY = 'bhasha_dock_state_v1';
  const DATA_URL = './data/lessons.json';
  const VALID_TRACKS = ['beginner', 'intermediate', 'professional', 'ielts'];

  // Resolve assets relative to app.js itself so GitHub Pages subpath / missing trailing slash never breaks fetches
  const APP_BASE_URL = (() => {
    try {
      if (document.currentScript && document.currentScript.src) {
        return new URL('.', document.currentScript.src).href;
      }
    } catch (e) {}
    return new URL('.', window.location.href).href;
  })();

  async function fetchJsonAsset(relativePath) {
    const clean = String(relativePath || '').replace(/^\.\//, '');
    const candidates = [new URL(clean, APP_BASE_URL).href];
    if (clean.startsWith('data/')) {
      // Fallback if JSON files were uploaded flat alongside index.html via GitHub web UI
      candidates.push(new URL(clean.slice('data/'.length), APP_BASE_URL).href);
    }
    let lastRes = null;
    for (let i = 0; i < candidates.length; i++) {
      try {
        const res = await fetch(candidates[i], { cache: 'default' });
        if (res.ok) return res;
        lastRes = res;
      } catch (err) {
        if (i === candidates.length - 1 && !lastRes) throw err;
      }
    }
    return lastRes;
  }

  const FOCUS_GOALS = [
    { id: 'daily', label: 'Daily Life', labelBn: 'দৈনন্দিন জীবন', defaultTrack: 'beginner', typingPack: 'everyday', speakingCat: 'Daily', unitIds: ['beg-01', 'beg-02', 'beg-03', 'beg-04'] },
    { id: 'campus', label: 'Campus & Viva', labelBn: 'ক্যাম্পাস ও ভাইভা', defaultTrack: 'intermediate', typingPack: 'everyday', speakingCat: 'Campus & Viva', unitIds: ['beg-05', 'int-01', 'int-03'] },
    { id: 'ielts', label: 'IELTS & Study Abroad', labelBn: 'IELTS ও উচ্চশিক্ষা', defaultTrack: 'ielts', typingPack: 'academic', speakingCat: 'IELTS & Debate', unitIds: ['ielts-01', 'ielts-02'] },
    { id: 'interviews', label: 'Jobs & Interviews', labelBn: 'চাকরি ও ইন্টারভিউ', defaultTrack: 'intermediate', typingPack: 'interviews', speakingCat: 'Interviews & STAR', unitIds: ['int-05', 'pro-03', 'pro-04'] },
    { id: 'workplace', label: 'Office & Clients', labelBn: 'অফিস ও ক্লায়েন্ট', defaultTrack: 'professional', typingPack: 'executive', speakingCat: 'Client & Negotiation', unitIds: ['int-02', 'int-04', 'pro-01', 'pro-02', 'pro-05'] },
    { id: 'pronunciation', label: 'Pronunciation & Silent Letters', labelBn: 'উচ্চারণ ও নীরব বর্ণ', defaultTrack: 'beginner', typingPack: 'everyday', speakingCat: 'Daily', unitIds: ['beg-01', 'beg-02'] }
  ];

  function getGoalLabel(g) {
    if (!g) return '';
    return getUiLang() === 'bn' && g.labelBn ? g.labelBn : g.label;
  }

  // ---------------------------------------------------------------------------
  // Minimalist Inline SVG Icons (no emoji clutter)
  // ---------------------------------------------------------------------------
  const ICONS = {
    arrowLeft:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    arrowRight:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    check:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    checkCircle:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>',
    clock:
      '<svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    speaker:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    bookmark:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    bookmarkFilled:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    spark:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.9L12 16.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.9L12 3Z"/></svg>',
    search:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/></svg>',
    trash:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
    lightbulb:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z"/></svg>',
    chevronDown:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    sliders:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    chat:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    edit:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    refresh:
      '<svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>',
    book:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    mic:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    pen:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
    eye:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    keyboard:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/></svg>',
    zap:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    award:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
    stop:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    play:
      '<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
  };

  // ---------------------------------------------------------------------------
  // Runtime App Variables
  // ---------------------------------------------------------------------------
  let curriculum = null;
  let blueprintsBank = null;
  let expandedUnitId = null;
  let practiceBank = null;
  let practiceLoadPromise = null;
  let gamesBank = {};
  let gamesLoadPromise = null;
  const gamesModePromises = {};
  let dictionaryBank = null;
  let dictionaryLoadPromise = null;
  let dictSearchQuery = '';
  let dictDirection = 'all'; // 'all' | 'en-bn' | 'bn-en'
  let dictCategory = 'All';
  let dictLiveLoading = false;
  let dictLiveResult = null;
  let dictLiveError = '';
  let dictSuggestions = [];
  let dictSearchTimer = null;
  const DICT_CACHE_KEY = 'vasha_dock_dict_cache_v1';
  const loadedTrackFiles = new Set();
  let state = createDefaultState();
  let deferredInstallPrompt = window.__vashaDeferredInstallPrompt || null;
  let activeSpeechBtn = null;
  let scrollSaveTimer = null;
  let toastTimer = null;
  let savedFilterTrack = 'all';
  let savedSearchQuery = '';
  let availableVoices = [];
  let previousViewBeforeSaved = 'roadmap';
  let isHandlingPopState = false;
  let audioCtx = null;

  // Practice Lab runtime state (kept clean outside persisted state)
  let typingRuntime = null;
  let speakingRuntime = null;
  let listeningRuntime = null;
  let drillRuntime = null;

  // Cached DOM references
  const mainEl = document.getElementById('app-main');
  const headerBackBtn = document.getElementById('header-back-btn');
  const headerStreakEl = document.getElementById('header-streak');
  const headerXpEl = document.getElementById('header-xp');
  const headerSavedCountEl = document.getElementById('header-saved-count');
  const mobileSavedCountEl = document.getElementById('mobile-saved-count');
  const installAppBtn = document.getElementById('install-app-btn');
  const settingsDialog = document.getElementById('settings-dialog');
  const toastEl = document.getElementById('dock-toast');
  const fxLayerEl = document.getElementById('dock-fx-layer');

  // ---------------------------------------------------------------------------
  // State Creation, Validation & LocalStorage Persistence
  // ---------------------------------------------------------------------------
  function createDefaultState() {
    return {
      version: 1,
      activeTrack: 'beginner',
      activeFocusGoal: 'daily',
      activeView: 'home', // 'home' | 'roadmap' | 'lesson' | 'practice' | 'dictionary' | 'saved'
      activePracticeTab: 'typing', // 'typing' | 'speaking' | 'listening' | 'drills'
      activeUnitId: null,
      activeLessonId: null,
      activeStep: 0, // 0: fixer, 1: tone, 2: dialogue, 3: shadowing, 4: challenge, 5: summary
      scrollY: 0,
      xp: 0,
      dailyXpToday: 0,
      dailyXpDate: null,
      streak: 0,
      lastStudyDate: null,
      completedLessons: [],
      lessonProgress: {},
      savedPhrases: [],
      streakFreezes: 1,
      mistakes: [],
      dailyQuests: {
        date: null,
        lessons: 0,
        practice: 0,
        saved: 0,
        claimed: false
      },
      skillXp: {
        fixer: 0,
        tone: 0,
        speaking: 0,
        listening: 0,
        typing: 0
      },
      userProfile: {
        name: '',
        goals: []
      },
      practiceStats: {
        typingBestWpm: 0,
        typingTestsCount: 0,
        typingHistory: [],
        speakingBestAccuracy: 0,
        speakingTestsCount: 0,
        speakingHistory: [],
        listeningBestAccuracy: 0,
        listeningTestsCount: 0,
        drillBestScore: 0,
        drillsCompleted: 0
      },
      gameStats: {
        builder: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 },
        swipe: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 },
        prep: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 },
        pairs: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 },
        scramble: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 },
        synonym: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 },
        antonym: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 },
        idiom: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 },
        grammar: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 },
        tone: { bestScore: 0, bestCombo: 0, played: 0, correct: 0 }
      },
      settings: {
        speechRate: 0.95,
        voiceURI: '',
        banglaHintMode: 'auto', // 'auto' | 'always' | 'off'
        dailyGoalXp: 60,
        soundEffects: true,
        theme: 'light', // 'light' | 'dark' | 'system'
        uiLang: 'en', // 'en' | 'bn'
        langChosen: false
      },
      updatedAt: new Date().toISOString()
    };
  }

  function normalizeState(input) {
    const base = createDefaultState();
    if (!input || typeof input !== 'object') return base;

    const activeTrack = VALID_TRACKS.includes(input.activeTrack) ? input.activeTrack : 'beginner';
    const activeFocusGoal = FOCUS_GOALS.some((g) => g.id === input.activeFocusGoal) ? input.activeFocusGoal : 'daily';
    const activeView = ['home', 'roadmap', 'lesson', 'practice', 'games', 'dictionary', 'saved'].includes(input.activeView) ? input.activeView : 'home';
    const activePracticeTab = ['typing', 'speaking', 'listening', 'drills', 'grammar', 'translator', 'toolkit'].includes(input.activePracticeTab) ? input.activePracticeTab : 'typing';
    const activeStep = Number.isInteger(input.activeStep) && input.activeStep >= 0 && input.activeStep <= 5
      ? input.activeStep
      : 0;

    const completedLessons = Array.isArray(input.completedLessons)
      ? Array.from(new Set(input.completedLessons.filter((id) => typeof id === 'string' && id.length < 80)))
      : [];

    const lessonProgress = {};
    if (input.lessonProgress && typeof input.lessonProgress === 'object' && !Array.isArray(input.lessonProgress)) {
      for (const [lessonId, lp] of Object.entries(input.lessonProgress)) {
        if (typeof lessonId !== 'string' || !lp || typeof lp !== 'object') continue;
        const fixerChoices = {};
        if (lp.fixerChoices && typeof lp.fixerChoices === 'object' && !Array.isArray(lp.fixerChoices)) {
          for (const [k, v] of Object.entries(lp.fixerChoices)) {
            if (typeof v === 'string') fixerChoices[String(k)] = v;
          }
        } else if (typeof lp.fixerChoice === 'string') {
          fixerChoices['0'] = lp.fixerChoice;
        }
        const toneVisitedMap = {};
        if (lp.toneVisitedMap && typeof lp.toneVisitedMap === 'object' && !Array.isArray(lp.toneVisitedMap)) {
          for (const [k, arr] of Object.entries(lp.toneVisitedMap)) {
            if (Array.isArray(arr)) {
              toneVisitedMap[String(k)] = Array.from(new Set(arr.filter((n) => Number.isInteger(n) && n >= 0 && n <= 2)));
            }
          }
        } else if (Array.isArray(lp.toneVisited)) {
          toneVisitedMap['0'] = Array.from(new Set(lp.toneVisited.filter((n) => Number.isInteger(n) && n >= 0 && n <= 2)));
        }
        const toneIndices = {};
        if (lp.toneIndices && typeof lp.toneIndices === 'object' && !Array.isArray(lp.toneIndices)) {
          for (const [k, v] of Object.entries(lp.toneIndices)) {
            if (Number.isInteger(v) && v >= 0 && v <= 2) toneIndices[String(k)] = v;
          }
        } else if (Number.isInteger(lp.toneIndex) && lp.toneIndex >= 0 && lp.toneIndex <= 2) {
          toneIndices['0'] = lp.toneIndex;
        }
        lessonProgress[lessonId] = {
          fixerIndex: Number.isInteger(lp.fixerIndex) && lp.fixerIndex >= 0 ? lp.fixerIndex : 0,
          fixerChoices,
          fixerChoice: typeof lp.fixerChoice === 'string' ? lp.fixerChoice : (fixerChoices['0'] || null),
          fixerSolved: Boolean(lp.fixerSolved),
          toneSetIndex: Number.isInteger(lp.toneSetIndex) && lp.toneSetIndex >= 0 ? lp.toneSetIndex : 0,
          toneIndices,
          toneVisitedMap,
          toneIndex: Number.isInteger(lp.toneIndex) && lp.toneIndex >= 0 && lp.toneIndex <= 2 ? lp.toneIndex : 0,
          toneVisited: Array.isArray(lp.toneVisited)
            ? Array.from(new Set(lp.toneVisited.filter((n) => Number.isInteger(n) && n >= 0 && n <= 2)))
            : [0],
          scenarioHistory: Array.isArray(lp.scenarioHistory)
            ? lp.scenarioHistory
                .filter((item) => item && typeof item.choiceText === 'string' && Number.isInteger(item.turnIndex))
                .map((item) => ({
                  turnIndex: item.turnIndex,
                  choiceIndex: Number.isInteger(item.choiceIndex) ? item.choiceIndex : 0,
                  choiceText: item.choiceText
                }))
            : [],
          scenarioDone: Boolean(lp.scenarioDone),
          shadowedPhrases: Array.isArray(lp.shadowedPhrases)
            ? Array.from(new Set(lp.shadowedPhrases.filter((n) => Number.isInteger(n) && n >= 0)))
            : [],
          challengeDraft: typeof lp.challengeDraft === 'string' ? lp.challengeDraft.slice(0, 4000) : '',
          challengeChecks: Array.isArray(lp.challengeChecks)
            ? Array.from(new Set(lp.challengeChecks.filter((n) => Number.isInteger(n) && n >= 0)))
            : [],
          challengeModelSeen: Boolean(lp.challengeModelSeen)
        };
      }
    }

    const savedPhrases = Array.isArray(input.savedPhrases)
      ? input.savedPhrases
          .filter((p) => p && typeof p.id === 'string' && typeof p.english === 'string')
          .map((p) => ({
            id: p.id,
            english: p.english,
            bangla: typeof p.bangla === 'string' ? p.bangla : '',
            trackId: VALID_TRACKS.includes(p.trackId) ? p.trackId : 'beginner',
            trackName: typeof p.trackName === 'string' ? p.trackName : '',
            unitLabel: typeof p.unitLabel === 'string' ? p.unitLabel : '',
            sourceType: typeof p.sourceType === 'string' ? p.sourceType : 'Phrase',
            tag: typeof p.tag === 'string' ? p.tag : '',
            savedAt: typeof p.savedAt === 'string' ? p.savedAt : new Date().toISOString()
          }))
      : [];

    const rawSettings = input.settings && typeof input.settings === 'object' ? input.settings : {};
    const speechRateNum = Number(rawSettings.speechRate);
    const speechRate = Number.isFinite(speechRateNum) && speechRateNum >= 0.6 && speechRateNum <= 1.5
      ? speechRateNum
      : 0.95;
    const banglaHintMode = ['auto', 'always', 'off'].includes(rawSettings.banglaHintMode)
      ? rawSettings.banglaHintMode
      : 'auto';
    const dailyGoalXp = [40, 60, 100].includes(Number(rawSettings.dailyGoalXp))
      ? Number(rawSettings.dailyGoalXp)
      : 60;
    const soundEffects = rawSettings.soundEffects !== false;
    const theme = ['light', 'dark', 'system'].includes(rawSettings.theme) ? rawSettings.theme : 'light';

    const rawProfile = input.userProfile && typeof input.userProfile === 'object' ? input.userProfile : {};
    const validGoalIds = FOCUS_GOALS.filter((g) => g.id !== 'all').map((g) => g.id);
    const goals = Array.isArray(rawProfile.goals)
      ? Array.from(new Set(rawProfile.goals.filter((id) => validGoalIds.includes(id))))
      : [];
    const userProfile = {
      name: typeof rawProfile.name === 'string' ? rawProfile.name.trim().slice(0, 32) : '',
      goals
    };

    const rawPractice = input.practiceStats && typeof input.practiceStats === 'object' ? input.practiceStats : {};
    const practiceStats = {
      typingBestWpm: Math.max(0, Math.round(Number(rawPractice.typingBestWpm) || 0)),
      typingTestsCount: Math.max(0, Math.round(Number(rawPractice.typingTestsCount) || 0)),
      typingHistory: Array.isArray(rawPractice.typingHistory) ? rawPractice.typingHistory.slice(0, 12) : [],
      speakingBestAccuracy: Math.max(0, Math.min(100, Math.round(Number(rawPractice.speakingBestAccuracy) || 0))),
      speakingTestsCount: Math.max(0, Math.round(Number(rawPractice.speakingTestsCount) || 0)),
      speakingHistory: Array.isArray(rawPractice.speakingHistory) ? rawPractice.speakingHistory.slice(0, 12) : [],
      listeningBestAccuracy: Math.max(0, Math.min(100, Math.round(Number(rawPractice.listeningBestAccuracy) || 0))),
      listeningTestsCount: Math.max(0, Math.round(Number(rawPractice.listeningTestsCount) || 0)),
      drillBestScore: Math.max(0, Math.round(Number(rawPractice.drillBestScore) || 0)),
      drillsCompleted: Math.max(0, Math.round(Number(rawPractice.drillsCompleted) || 0))
    };

    return {
      version: 1,
      activeTrack,
      activeFocusGoal,
      activeView,
      activePracticeTab,
      activeUnitId: typeof input.activeUnitId === 'string' ? input.activeUnitId : null,
      activeLessonId: typeof input.activeLessonId === 'string' ? input.activeLessonId : null,
      activeStep,
      scrollY: Number.isFinite(Number(input.scrollY)) && Number(input.scrollY) >= 0 ? Math.round(Number(input.scrollY)) : 0,
      xp: Number.isFinite(Number(input.xp)) && Number(input.xp) >= 0 ? Math.round(Number(input.xp)) : 0,
      dailyXpToday: Number.isFinite(Number(input.dailyXpToday)) && Number(input.dailyXpToday) >= 0 ? Math.round(Number(input.dailyXpToday)) : 0,
      dailyXpDate: typeof input.dailyXpDate === 'string' ? input.dailyXpDate : null,
      streak: Number.isFinite(Number(input.streak)) && Number(input.streak) >= 0 ? Math.round(Number(input.streak)) : 0,
      lastStudyDate: typeof input.lastStudyDate === 'string' ? input.lastStudyDate : null,
      completedLessons,
      lessonProgress,
      savedPhrases,
      streakFreezes: Number.isFinite(Number(input.streakFreezes)) ? Math.max(0, Math.round(Number(input.streakFreezes))) : 1,
      mistakes: Array.isArray(input.mistakes) ? input.mistakes.slice(0, 40) : [],
      dailyQuests: input.dailyQuests && typeof input.dailyQuests === 'object'
        ? {
            date: typeof input.dailyQuests.date === 'string' ? input.dailyQuests.date : null,
            lessons: Math.max(0, Math.round(Number(input.dailyQuests.lessons) || 0)),
            practice: Math.max(0, Math.round(Number(input.dailyQuests.practice) || 0)),
            saved: Math.max(0, Math.round(Number(input.dailyQuests.saved) || 0)),
            claimed: Boolean(input.dailyQuests.claimed)
          }
        : base.dailyQuests,
      skillXp: input.skillXp && typeof input.skillXp === 'object'
        ? {
            fixer: Math.max(0, Math.round(Number(input.skillXp.fixer) || 0)),
            tone: Math.max(0, Math.round(Number(input.skillXp.tone) || 0)),
            speaking: Math.max(0, Math.round(Number(input.skillXp.speaking) || 0)),
            listening: Math.max(0, Math.round(Number(input.skillXp.listening) || 0)),
            typing: Math.max(0, Math.round(Number(input.skillXp.typing) || 0))
          }
        : base.skillXp,
      userProfile,
      practiceStats,
      gameStats: (() => {
        const out = {};
        const modes = ['builder', 'swipe', 'prep', 'pairs', 'scramble', 'synonym', 'antonym', 'idiom', 'grammar', 'tone'];
        const rawG = input.gameStats && typeof input.gameStats === 'object' ? input.gameStats : {};
        modes.forEach((m) => {
          const g = rawG[m] && typeof rawG[m] === 'object' ? rawG[m] : {};
          out[m] = {
            bestScore: Math.max(0, Math.round(Number(g.bestScore) || 0)),
            bestCombo: Math.max(0, Math.round(Number(g.bestCombo) || 0)),
            played: Math.max(0, Math.round(Number(g.played) || 0)),
            correct: Math.max(0, Math.round(Number(g.correct) || 0))
          };
        });
        return out;
      })(),
      settings: {
        speechRate,
        voiceURI: typeof rawSettings.voiceURI === 'string' ? rawSettings.voiceURI : '',
        banglaHintMode,
        dailyGoalXp,
        soundEffects,
        theme,
        uiLang: rawSettings.uiLang === 'bn' ? 'bn' : 'en',
        langChosen: Boolean(rawSettings.langChosen)
      },
      updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : new Date().toISOString()
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return createDefaultState();
      return normalizeState(JSON.parse(raw));
    } catch (err) {
      console.warn('Could not read saved progress; starting fresh.', err);
      return createDefaultState();
    }
  }

  function saveState(options) {
    const keepScroll = options && options.keepScroll;
    if (!keepScroll) {
      state.scrollY = Math.round(window.scrollY || 0);
    }
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Could not save state to localStorage.', err);
    }
    updateHeaderStats();
  }

  function ensureLessonProgress(lessonId) {
    if (!state.lessonProgress[lessonId]) {
      state.lessonProgress[lessonId] = {
        fixerIndex: 0,
        fixerChoices: {},
        fixerChoice: null,
        fixerSolved: false,
        toneSetIndex: 0,
        toneIndices: {},
        toneVisitedMap: {},
        toneIndex: 0,
        toneVisited: [0],
        scenarioHistory: [],
        scenarioDone: false,
        shadowedPhrases: [],
        challengeDraft: '',
        challengeChecks: [],
        challengeModelSeen: false
      };
    }
    const lp = state.lessonProgress[lessonId];
    if (!lp.fixerChoices) lp.fixerChoices = {};
    if (!lp.toneIndices) lp.toneIndices = {};
    if (!lp.toneVisitedMap) lp.toneVisitedMap = {};
    if (!Array.isArray(lp.shadowedPhrases)) lp.shadowedPhrases = [];
    if (!Array.isArray(lp.challengeChecks)) lp.challengeChecks = [];
    if (typeof lp.challengeDraft !== 'string') lp.challengeDraft = '';
    return lp;
  }

  // Backward-compatible schema helpers for multi-drill lessons
  function getLessonFixers(lesson) {
    if (Array.isArray(lesson.fixers) && lesson.fixers.length > 0) return lesson.fixers;
    if (lesson.fixer) return [lesson.fixer];
    return [];
  }

  function getLessonTones(lesson) {
    if (Array.isArray(lesson.tones) && lesson.tones.length > 0) return lesson.tones;
    if (lesson.tone) return [lesson.tone];
    return [];
  }

  function getLessonMinutes(lesson) {
    if (lesson && lesson.isBlueprint) {
      return Number(lesson.durationMinutes) || 5;
    }
    if (lesson && Number.isFinite(Number(lesson.durationMinutes)) && Number(lesson.durationMinutes) > 0) {
      const raw = Math.round(Number(lesson.durationMinutes));
      // Core lessons realistically take ~3 min rather than 30 min
      return raw === 30 ? 3 : raw;
    }
    const match = String((lesson && lesson.duration) || '').match(/(\d+)/);
    const val = match ? Number(match[1]) : 3;
    return val === 30 ? 3 : val;
  }

  function getLessonDurationLabel(lesson) {
    return getLessonMinutes(lesson) + ' min';
  }

  function formatHoursLabel(minutes) {
    const hrs = minutes / 60;
    if (hrs < 1) return Math.round(minutes) + ' min';
    const rounded = Math.round(hrs * 10) / 10;
    return (Number.isInteger(rounded) ? rounded.toFixed(1) : String(rounded)) + ' hrs';
  }

  function countWords(text) {
    const cleaned = String(text || '').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).length;
  }

  const pathTrackCache = new Map();
  const PATH_FILES_VALID = ['daily', 'campus', 'ielts', 'interviews', 'workplace', 'pronunciation'];

  function getPathLevelSlug(levelId) {
    return levelId === 'professional' ? 'expert' : (levelId === 'intermediate' ? 'intermediate' : 'beginner');
  }

  async function ensurePathTrackLoaded(catId, levelId) {
    const cleanCat = PATH_FILES_VALID.includes(catId) ? catId : 'daily';
    const cleanLvl = ['beginner', 'intermediate', 'professional'].includes(levelId) ? levelId : 'beginner';
    const slug = getPathLevelSlug(cleanLvl);
    const cacheKey = `${cleanCat}:${cleanLvl}`;
    if (pathTrackCache.has(cacheKey)) {
      return pathTrackCache.get(cacheKey);
    }
    const fileRel = `./data/paths/${cleanCat}-${slug}.json`;
    const res = await fetchJsonAsset(fileRel);
    if (res && res.ok) {
      const payload = await res.json();
      if (payload && Array.isArray(payload.units)) {
        payload.isBlueprintTrack = true;
        pathTrackCache.set(cacheKey, payload);
        return payload;
      }
    }
    return null;
  }

  async function ensureTrackLoaded(trackId) {
    const goalId = state.activeFocusGoal || 'daily';
    if (PATH_FILES_VALID.includes(goalId)) {
      const pathLvl = ['beginner', 'intermediate', 'professional'].includes(trackId) ? trackId : 'beginner';
      const loadedPath = await ensurePathTrackLoaded(goalId, pathLvl).catch(() => null);
      if (loadedPath) return loadedPath;
    }

    const track = getTrackById(trackId);
    if (!track) return null;
    if (Array.isArray(track.units) && track.units.length > 0) return track;
    if (!track.dataFile) {
      track.units = [];
      return track;
    }
    if (loadedTrackFiles.has(track.dataFile)) return track;

    const response = await fetchJsonAsset(track.dataFile);
    if (!response || !response.ok) {
      throw new Error('HTTP ' + (response ? response.status : 'network') + ' loading ' + track.dataFile);
    }
    const payload = await response.json();
    if (!payload || !Array.isArray(payload.units)) {
      throw new Error('Invalid unit data in ' + track.dataFile);
    }
    track.units = payload.units;
    loadedTrackFiles.add(track.dataFile);
    return track;
  }

  // Local YYYY-MM-DD key so Bangladesh (UTC+6) streak dates are exact
  function getLocalDateKey(dateObj) {
    const d = dateObj || new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  function getYesterdayDateKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return getLocalDateKey(d);
  }

  function getTwoDaysAgoDateKey() {
    const d = new Date();
    d.setDate(d.getDate() - 2);
    return getLocalDateKey(d);
  }

  function ensureTodayQuests() {
    const today = getLocalDateKey();
    if (!state.dailyQuests || state.dailyQuests.date !== today) {
      state.dailyQuests = { date: today, lessons: 0, practice: 0, saved: 0, claimed: false };
    }
    return state.dailyQuests;
  }

  function bumpDailyQuest(kind) {
    const q = ensureTodayQuests();
    if (kind === 'lesson') q.lessons += 1;
    else if (kind === 'practice') q.practice += 1;
    else if (kind === 'saved') q.saved += 1;
  }

  function bumpSkillXp(skill, pts) {
    if (!state.skillXp) state.skillXp = { fixer: 0, tone: 0, speaking: 0, listening: 0, typing: 0 };
    if (Object.prototype.hasOwnProperty.call(state.skillXp, skill)) {
      state.skillXp[skill] += Math.max(0, Math.round(Number(pts) || 0));
    }
  }

  function recordMistake(item) {
    if (!item || !item.id || !item.correct) return;
    if (!Array.isArray(state.mistakes)) state.mistakes = [];
    const existing = state.mistakes.find((m) => m.id === item.id);
    if (existing) {
      existing.streak = 0;
      return;
    }
    state.mistakes.unshift({
      id: item.id,
      prompt: item.prompt || 'Choose the natural phrasing:',
      banglish: item.banglish || '',
      correct: item.correct,
      why: item.why || '',
      whyBn: item.whyBn || '',
      streak: 0
    });
    if (state.mistakes.length > 40) state.mistakes.length = 40;
  }

  function touchStudyActivity() {
    const today = getLocalDateKey();
    if (state.dailyXpDate !== today) {
      state.dailyXpDate = today;
      state.dailyXpToday = 0;
    }
    if (state.lastStudyDate === today) {
      if (state.streak < 1) state.streak = 1;
      return;
    }
    if (state.lastStudyDate === getYesterdayDateKey()) {
      state.streak = Math.max(1, state.streak + 1);
      if (state.streak % 5 === 0) {
        state.streakFreezes = Math.min(3, (state.streakFreezes || 0) + 1);
      }
    } else if (state.lastStudyDate === getTwoDaysAgoDateKey() && (state.streakFreezes || 0) > 0) {
      state.streakFreezes -= 1;
      state.streak = Math.max(1, state.streak + 1);
      showToast('Streak Freeze used! Your ' + state.streak + '-day streak is safe.');
    } else {
      state.streak = 1;
    }
    state.lastStudyDate = today;
  }

  function getTodayXp() {
    const today = getLocalDateKey();
    if (state.dailyXpDate !== today) return 0;
    return state.dailyXpToday || 0;
  }

  function awardXp(amount, anchorEl, celebrate, customSound) {
    const pts = Math.max(0, Math.round(Number(amount) || 0));
    if (!pts) return;
    touchStudyActivity();
    const prevToday = getTodayXp();
    state.xp += pts;
    state.dailyXpToday = prevToday + pts;
    showXpFloat(pts, anchorEl);
    const goal = (state.settings && state.settings.dailyGoalXp) || 60;
    if (celebrate || (prevToday < goal && state.dailyXpToday >= goal)) {
      triggerCelebration(anchorEl);
      playSound('milestone');
      if (prevToday < goal && state.dailyXpToday >= goal) {
        showToast('Daily goal reached (' + goal + ' XP)! Great momentum.');
      }
    } else {
      triggerCorrectVisual(anchorEl);
      playSound(customSound || 'correct');
    }
  }

  // ---------------------------------------------------------------------------
  // Bespoke Vasha Dock Acoustic Palette (100% Original Web Audio Synthesis)
  // ---------------------------------------------------------------------------
  let lastSoundTimestamp = 0;

  function playSound(type) {
    if (!state.settings || state.settings.soundEffects === false) return;
    const nowMs = Date.now();
    // Prevent generic 'tap' from overlapping a specific sound triggered on the same click
    if (type === 'tap' && nowMs - lastSoundTimestamp < 45) return;
    lastSoundTimestamp = nowMs;

    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return;
    try {
      if (!audioCtx) audioCtx = new AudioContextCtor();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;

      const playTone = (freq, startOffset, duration, gainPeak, wave, endFreq) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        if (endFreq && endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(endFreq, now + startOffset + duration);
        }
        gain.gain.setValueAtTime(0.0001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.02);
      };

      if (type === 'tap') {
        // Cheerful, joyful soft kalimba bubble pop (warm upward harmonic)
        playTone(523.25, 0, 0.065, 0.026, 'sine', 659.25);
      } else if (type === 'nav') {
        // Light airy two-note transition
        playTone(440, 0, 0.08, 0.032, 'sine');
        playTone(554.37, 0.045, 0.1, 0.034, 'sine');
      } else if (type === 'lang') {
        // Distinct cheerful bilingual interval (B4 -> F#5)
        playTone(493.88, 0, 0.11, 0.042, 'sine');
        playTone(739.99, 0.065, 0.16, 0.048, 'triangle');
      } else if (type === 'theme-dark') {
        // Calm twilight descending shimmer
        playTone(587.33, 0, 0.14, 0.038, 'sine', 392.0);
        playTone(293.66, 0.06, 0.16, 0.028, 'sine');
      } else if (type === 'theme-light') {
        // Bright morning ascending shimmer
        playTone(392.0, 0, 0.14, 0.038, 'sine', 587.33);
        playTone(783.99, 0.06, 0.15, 0.028, 'sine');
      } else if (type === 'save') {
        // Crisp bookmark sparkle
        playTone(587.33, 0, 0.09, 0.038, 'sine');
        playTone(880.0, 0.055, 0.14, 0.042, 'sine');
      } else if (type === 'correct') {
        // Warm A-major kalimba arpeggio
        playTone(440.0, 0, 0.12, 0.046, 'sine');
        playTone(554.37, 0.055, 0.13, 0.048, 'sine');
        playTone(659.25, 0.11, 0.18, 0.052, 'sine');
      } else if (type === 'wrong') {
        // Gentle, non-harsh muted wooden thud
        playTone(246.94, 0, 0.11, 0.042, 'triangle', 196.0);
        playTone(185.0, 0.08, 0.15, 0.036, 'sine', 155.56);
      } else if (type === 'complete' || type === 'milestone') {
        // Harbor-bell 4-note resolution
        playTone(440.0, 0, 0.14, 0.05, 'sine');
        playTone(554.37, 0.07, 0.15, 0.052, 'sine');
        playTone(659.25, 0.14, 0.17, 0.055, 'sine');
        playTone(880.0, 0.21, 0.32, 0.06, 'sine');
      } else if (type === 'game-builder') {
        // Rising marimba triad
        playTone(523.25, 0, 0.09, 0.045, 'triangle');
        playTone(659.25, 0.05, 0.09, 0.045, 'triangle');
        playTone(783.99, 0.1, 0.16, 0.05, 'triangle');
      } else if (type === 'game-swipe') {
        // Snappy arcade pop
        playTone(480, 0, 0.07, 0.045, 'sine', 760);
        playTone(880, 0.05, 0.1, 0.04, 'sine');
      } else if (type === 'game-prep') {
        // Crystal wheel sparkle
        playTone(783.99, 0, 0.08, 0.04, 'sine');
        playTone(987.77, 0.05, 0.12, 0.042, 'sine');
      } else if (type === 'game-pairs') {
        // Clear tuning-fork harmonic
        playTone(587.33, 0, 0.14, 0.044, 'sine');
        playTone(880.0, 0.04, 0.18, 0.036, 'sine');
      } else if (type === 'game-scramble') {
        // Playful 4-step xylophone cascade
        playTone(523.25, 0, 0.06, 0.04, 'triangle');
        playTone(587.33, 0.04, 0.06, 0.04, 'triangle');
        playTone(659.25, 0.08, 0.06, 0.04, 'triangle');
        playTone(783.99, 0.12, 0.14, 0.046, 'triangle');
      } else if (type === 'game-synonym') {
        // Warm dual-chord pluck
        playTone(440.0, 0, 0.13, 0.042, 'sine');
        playTone(659.25, 0.02, 0.15, 0.042, 'sine');
      } else if (type === 'game-antonym') {
        // Mirror octave bounce
        playTone(659.25, 0, 0.07, 0.04, 'triangle');
        playTone(329.63, 0.05, 0.08, 0.038, 'triangle');
        playTone(659.25, 0.1, 0.14, 0.044, 'sine');
      } else if (type === 'game-idiom') {
        // Reveal shimmer
        playTone(392.0, 0, 0.09, 0.04, 'sine');
        playTone(493.88, 0.05, 0.1, 0.042, 'sine');
        playTone(739.99, 0.1, 0.17, 0.046, 'sine');
      } else if (type === 'game-grammar') {
        // Crisp precision ding
        playTone(698.46, 0, 0.08, 0.042, 'sine');
        playTone(1046.5, 0.06, 0.15, 0.045, 'sine');
      } else if (type === 'game-tone') {
        // Smooth 3-note jazz glide
        playTone(440.0, 0, 0.09, 0.04, 'sine');
        playTone(554.37, 0.05, 0.09, 0.04, 'sine');
        playTone(698.46, 0.1, 0.16, 0.044, 'sine');
      }
    } catch (err) {
      // Ignore Web Audio blocks when autoplay policy restricts before gesture
    }
  }

  function showXpFloat(amount, anchorEl) {
    if (!fxLayerEl) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = anchorEl && typeof anchorEl.getBoundingClientRect === 'function'
      ? anchorEl.getBoundingClientRect()
      : { left: window.innerWidth / 2, top: 96, width: 0 };
    const pill = document.createElement('div');
    pill.className = 'xp-float-pill';
    pill.textContent = '+' + amount + ' XP';
    const x = Math.max(48, Math.min(window.innerWidth - 48, rect.left + rect.width / 2));
    const y = Math.max(56, Math.min(window.innerHeight - 80, rect.top));
    pill.style.left = x + 'px';
    pill.style.top = y + 'px';
    fxLayerEl.appendChild(pill);
    setTimeout(() => {
      if (pill.parentNode) pill.parentNode.removeChild(pill);
    }, 1100);
  }

  function triggerCelebration(anchorEl) {
    if (!fxLayerEl) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = anchorEl && typeof anchorEl.getBoundingClientRect === 'function'
      ? anchorEl.getBoundingClientRect()
      : { left: window.innerWidth / 2, top: window.innerHeight * 0.4, width: 0, height: 0 };
    const cx = Math.max(40, Math.min(window.innerWidth - 40, rect.left + rect.width / 2));
    const cy = Math.max(60, Math.min(window.innerHeight - 80, rect.top + rect.height / 2));
    const palette = ['var(--accent)', '#1C1917', '#D97706', '#059669', '#4F46E5'];

    for (let i = 0; i < 18; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'confetti-dot';
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.35;
      const dist = 48 + Math.random() * 88;
      dot.style.left = cx + 'px';
      dot.style.top = cy + 'px';
      dot.style.backgroundColor = palette[i % palette.length];
      dot.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
      dot.style.setProperty('--dy', Math.round(Math.sin(angle) * dist - 28) + 'px');
      dot.style.setProperty('--rot', Math.round((Math.random() - 0.5) * 320) + 'deg');
      fxLayerEl.appendChild(dot);
      setTimeout(() => {
        if (dot.parentNode) dot.parentNode.removeChild(dot);
      }, 900);
    }
  }

  function triggerTapVisual(anchorEl, evt) {
    if (!fxLayerEl) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cx = window.innerWidth / 2;
    let cy = window.innerHeight / 2;
    if (evt && typeof evt.clientX === 'number' && evt.clientX > 0) {
      cx = evt.clientX;
      cy = evt.clientY;
    } else if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
      const r = anchorEl.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
    }
    const ring = document.createElement('span');
    ring.className = 'vasha-tap-ripple';
    ring.style.left = Math.max(16, Math.min(window.innerWidth - 16, cx)) + 'px';
    ring.style.top = Math.max(16, Math.min(window.innerHeight - 16, cy)) + 'px';
    fxLayerEl.appendChild(ring);
    setTimeout(() => {
      if (ring.parentNode) ring.parentNode.removeChild(ring);
    }, 450);
  }

  function triggerCorrectVisual(anchorEl) {
    if (anchorEl && anchorEl.classList) {
      const card = anchorEl.closest('.dock-card') || anchorEl;
      card.classList.remove('vasha-correct-pop');
      void card.offsetWidth;
      card.classList.add('vasha-correct-pop');
      setTimeout(() => card.classList.remove('vasha-correct-pop'), 520);
    }
    if (!fxLayerEl) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = anchorEl && typeof anchorEl.getBoundingClientRect === 'function'
      ? anchorEl.getBoundingClientRect()
      : { left: window.innerWidth / 2, top: window.innerHeight * 0.42, width: 0, height: 0 };
    const cx = Math.max(36, Math.min(window.innerWidth - 36, rect.left + rect.width / 2));
    const cy = Math.max(48, Math.min(window.innerHeight - 60, rect.top + rect.height / 2));
    const glyphs = ['✦', '★', '●', '✧'];
    const colors = ['#10B981', '#F59E0B', '#4F46E5', '#34D399'];
    for (let i = 0; i < 8; i += 1) {
      const sp = document.createElement('span');
      sp.className = 'vasha-sparkle-particle';
      sp.textContent = glyphs[i % glyphs.length];
      sp.style.color = colors[i % colors.length];
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.35;
      const dist = 28 + Math.random() * 44;
      sp.style.left = cx + 'px';
      sp.style.top = cy + 'px';
      sp.style.setProperty('--sx', Math.round(Math.cos(angle) * dist) + 'px');
      sp.style.setProperty('--sy', Math.round(Math.sin(angle) * dist - 16) + 'px');
      sp.style.setProperty('--srot', Math.round((Math.random() - 0.5) * 200) + 'deg');
      fxLayerEl.appendChild(sp);
      setTimeout(() => {
        if (sp.parentNode) sp.parentNode.removeChild(sp);
      }, 780);
    }
  }

  function triggerWrongVisual(anchorEl) {
    if (anchorEl && anchorEl.classList) {
      const card = anchorEl.closest('.dock-card') || anchorEl;
      card.classList.remove('vasha-wrong-shake');
      void card.offsetWidth;
      card.classList.add('vasha-wrong-shake');
      setTimeout(() => card.classList.remove('vasha-wrong-shake'), 460);
    }
    if (!fxLayerEl) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = anchorEl && typeof anchorEl.getBoundingClientRect === 'function'
      ? anchorEl.getBoundingClientRect()
      : { left: window.innerWidth / 2, top: window.innerHeight * 0.45, width: 0, height: 0 };
    const cx = Math.max(36, Math.min(window.innerWidth - 36, rect.left + rect.width / 2));
    const cy = Math.max(48, Math.min(window.innerHeight - 60, rect.top + rect.height / 2));
    const ring = document.createElement('span');
    ring.className = 'vasha-wrong-ring';
    ring.style.left = cx + 'px';
    ring.style.top = cy + 'px';
    fxLayerEl.appendChild(ring);
    setTimeout(() => {
      if (ring.parentNode) ring.parentNode.removeChild(ring);
    }, 500);
  }

  if (mainEl) {
    mainEl.addEventListener('click', (evt) => {
      const btn = evt.target && evt.target.closest ? evt.target.closest('button, [role="button"]') : null;
      if (!btn || btn.disabled) return;
      triggerTapVisual(btn, evt);
      setTimeout(() => {
        if (Date.now() - lastSoundTimestamp > 45) {
          playSound('tap');
        }
      }, 15);
    });
  }

  // ---------------------------------------------------------------------------
  // Utility Helpers
  // ---------------------------------------------------------------------------
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  function applyThemeMode(themePref) {
    const pref = ['light', 'dark', 'system'].includes(themePref) ? themePref : 'light';
    const resolved = pref === 'system'
      ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : pref;
    document.documentElement.setAttribute('data-theme', resolved);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', resolved === 'dark' ? '#141210' : '#FAF9F7');

    const moonIcon = document.getElementById('theme-icon-moon');
    const sunIcon = document.getElementById('theme-icon-sun');
    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (moonIcon && sunIcon) {
      moonIcon.classList.toggle('hidden', resolved === 'dark');
      sunIcon.classList.toggle('hidden', resolved !== 'dark');
    }
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-label', resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      toggleBtn.setAttribute('title', resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
  }

  function applyTrackTheme(trackId) {
    const valid = VALID_TRACKS.includes(trackId) ? trackId : 'beginner';
    document.documentElement.setAttribute('data-track', valid);
    applyThemeMode(state.settings && state.settings.theme);
  }

  function getUserName() {
    return (state.userProfile && state.userProfile.name ? state.userProfile.name.trim() : '');
  }

  function getUserPossessive() {
    const name = getUserName();
    if (!name) return '';
    return name.endsWith('s') || name.endsWith('S') ? name + '’' : name + '’s';
  }

  function getTrackById(trackId) {
    if (!curriculum || !Array.isArray(curriculum.tracks)) return null;
    return curriculum.tracks.find((t) => t.id === trackId) || curriculum.tracks[0] || null;
  }

  function getTrackLessons(track) {
    const list = [];
    if (!track || !Array.isArray(track.units)) return list;
    for (const unit of track.units) {
      for (const lesson of (unit.lessons || [])) {
        list.push({ unit, lesson });
      }
    }
    return list;
  }

  function getLevelTopicTitle(topicTitle, levelId, lessonIdx, hasDistinctUnits) {
    if (levelId === 'intermediate' && !hasDistinctUnits) {
      const intAngles = [
        'Handling Nuance in',
        'Structuring Arguments for',
        'Clarifying & Following Up on',
        'Resolving Friction in',
        'Connecting Ideas Around',
        'Responding Under Pressure in'
      ];
      return `${intAngles[lessonIdx % intAngles.length]} ${topicTitle}`;
    }
    if (levelId === 'professional') {
      const expAngles = [
        'Executive Framing:',
        'Strategic Alignment on',
        'High-Stakes Negotiation:',
        'Stakeholder Buy-In for',
        'Risk & Trade-Offs in',
        'Decision-Ready Brief:'
      ];
      return `${expAngles[lessonIdx % expAngles.length]} ${topicTitle}`;
    }
    return topicTitle;
  }

  function buildBlueprintLesson(catObj, levelId, unitObj, topicTitle, lessonIdx, hasDistinctUnits) {
    const lessonNum = String(lessonIdx + 1).padStart(2, '0');
    const lessonId = `bp-${catObj.id}-${levelId}-${unitObj.num}-${lessonNum}`;
    const isBeginner = levelId === 'beginner';
    const isExpert = levelId === 'professional';
    const levelLabel = isBeginner ? 'Beginner' : isExpert ? 'Expert' : 'Intermediate';
    const xp = isBeginner ? 40 : isExpert ? 60 : 50;
    const leveledTitle = getLevelTopicTitle(topicTitle, levelId, lessonIdx, hasDistinctUnits);

    const seed = (unitObj.num.charCodeAt(0) * 31) + (unitObj.num.charCodeAt(1) * 17) + lessonIdx * 13 + catObj.id.length * 7;
    const topicLower = topicTitle.toLowerCase();

    const toneTarget = isBeginner
      ? `Excuse me, regarding ${topicLower}—could you explain the clearest next step?`
      : isExpert
      ? `To protect our timeline on ${topicLower}, I recommend committing to Option A and reviewing metrics Thursday.`
      : `Even though ${topicLower} had a minor delay, we can still stay on track if we confirm Option A today.`;

    const fixer1Options = isBeginner
      ? [
          {
            id: 'a',
            text: `Hi, could you help me with ${topicLower}? Here is what I need.`,
            correct: true,
            note: 'Simple, polite, and easy to understand.'
          },
          {
            id: 'b',
            text: `Respected sir/madam, I humbly request you to look into ${topicLower} urgently!!`,
            correct: false,
            note: 'Overly stiff and uses outdated textbook phrasing.'
          },
          {
            id: 'c',
            text: `About ${topicLower}, tell me fast what to do.`,
            correct: false,
            note: 'Too blunt—add a polite opener.'
          }
        ]
      : isExpert
      ? [
          {
            id: 'a',
            text: `To keep ${topicLower} on budget, I propose phasing Phase 2 while locking core deliverables Thursday.`,
            correct: true,
            note: 'Strategic, decisive, and frames trade-offs cleanly.'
          },
          {
            id: 'b',
            text: `Kindly do the needful regarding ${topicLower} at your earliest convenience.`,
            correct: false,
            note: 'Vague and outdated—executives need concrete options.'
          },
          {
            id: 'c',
            text: `Quick check on ${topicLower}—can you tell me what to do next?`,
            correct: false,
            note: 'Too passive for senior ownership; bring a recommendation.'
          }
        ]
      : [
          {
            id: 'a',
            text: `While ${topicLower} looks tight this week, we can hit Friday’s target if we split it into two steps.`,
            correct: true,
            note: 'Strong intermediate contrast + conditional structure ("While..., ...if we...").'
          },
          {
            id: 'b',
            text: `I am very tensed about ${topicLower}, please help me somehow.`,
            correct: false,
            note: 'Avoid "tensed" and vague "somehow"—propose a concrete plan.'
          },
          {
            id: 'c',
            text: `Hi, I need help with ${topicLower} right now.`,
            correct: false,
            note: 'Grammatically fine, though too basic for intermediate problem-solving.'
          }
        ];

    const fixer2Options = isBeginner
      ? [
          { id: 'a', text: `Say again clearly, network bad.`, correct: false, note: 'Too abrupt; soften with "Sorry".' },
          { id: 'b', text: `Sorry, could you repeat the last part about ${topicLower}?`, correct: true, note: 'Clear, polite beginner request.' },
          { id: 'c', text: `Maybe okay, let's see later.`, correct: false, note: 'Too vague.' }
        ]
      : isExpert
      ? [
          { id: 'a', text: `Let’s figure it out later.`, correct: false, note: 'Leaves ambiguity for stakeholders.' },
          { id: 'b', text: `Just to lock alignment on ${topicLower}: are we prioritizing speed to market or custom reporting?`, correct: true, note: 'Forces a crisp strategic trade-off decision.' },
          { id: 'c', text: `Did you mean yes or no?`, correct: false, note: 'Too blunt for executive dialogue.' }
        ]
      : [
          { id: 'a', text: `I didn’t catch that, repeat please.`, correct: false, note: 'Too abrupt for professional or academic settings.' },
          { id: 'b', text: `If I understood correctly regarding ${topicLower}, we’re prioritizing accuracy before Friday’s review—is that right?`, correct: true, note: 'Paraphrasing what you heard shows active intermediate fluency.' },
          { id: 'c', text: `Okay, I will try to understand later.`, correct: false, note: 'Never leave a detail unconfirmed when you can paraphrase in 5 seconds.' }
        ];

    return {
      id: lessonId,
      isBlueprint: true,
      title: leveledTitle,
      duration: '5 min',
      durationMinutes: 5,
      xp,
      focus: `${catObj.name} · ${levelLabel}`,
      goal: isBeginner
        ? `Build everyday confidence for "${topicTitle}" using clear, polite sentences.`
        : isExpert
        ? `Lead high-stakes decisions on "${topicTitle}" with concise executive framing.`
        : `Go beyond basics on "${topicTitle}" using contrast clauses, paraphrasing, and structured pushback.`,
      goalBn: isExpert ? null : isBeginner
        ? `${unitObj.titleBn || unitObj.title} — "${topicTitle}"-এর সহজ ও ভদ্র প্রাথমিক ব্যবহার।`
        : `${unitObj.titleBn || unitObj.title} — "${topicTitle}"-এ যুক্তি, শর্ত ও স্পষ্ট ফলো-আপ অনুশীলন।`,
      fixers: [
        {
          prompt: `Choose the best ${levelLabel.toLowerCase()} response for "${topicTitle}":`,
          context: `${catObj.name} · ${unitObj.title}`,
          banglish: isBeginner
            ? `Sir/Bhaiya, please help me fast about ${topicLower}, I am tensed.`
            : isExpert
            ? `Kindly do the needful regarding ${topicLower} at your earliest convenience.`
            : `I am very tensed about ${topicLower}, let's see what happens somehow.`,
          banglaThought: isExpert ? null : isBeginner
            ? `"${topicTitle}" নিয়ে সহজ ও স্পষ্টভাবে কথা বলা।`
            : `"${topicTitle}" নিয়ে পরিস্থিতি গুছিয়ে, যুক্তিসহ উপস্থাপন করা।`,
          options: fixer1Options,
          beforeLabel: isBeginner ? 'Banglish / Stiff' : 'Vague / Under-leveled',
          afterLabel: `${levelLabel} Fluency`,
          explanation: isBeginner
            ? `Start with a polite opener and state ${topicLower} simply.`
            : isExpert
            ? `Lead with a concrete recommendation and trade-off on ${topicLower}.`
            : `Combine a contrast word ("While" / "Even though") with a clear condition ("if we...") to sound naturally intermediate.`,
          explanationBn: isExpert ? null : isBeginner
            ? 'সহজ ও ভদ্রভাবে মূল অনুরোধটি বলুন।'
            : '"While" বা "Even though" দিয়ে বাস্তব অবস্থা বলে স্পষ্ট সমাধান প্রস্তাব করুন।'
        },
        {
          prompt: `How do you confirm or paraphrase details smoothly during "${topicTitle}"?`,
          context: `${levelLabel} clarity check.`,
          banglish: isBeginner ? `I didn't understand properly, say again.` : `Tell me clearly yes or no, I am confused.`,
          banglaThought: isExpert ? null : isBeginner ? 'ঠিকমতো বুঝতে পারিনি, আবার বলুন।' : 'আমি ঠিক বুঝেছি কিনা তা নিজের ভাষায় যাচাই করা।',
          options: fixer2Options,
          beforeLabel: 'Vague / Abrupt',
          afterLabel: isBeginner ? 'Polite Ask' : 'Sharp Paraphrase',
          explanation: isBeginner
            ? 'Ask politely to repeat the specific part you missed.'
            : 'Paraphrase what you heard ("If I understood correctly...") so the other person only has to confirm.',
          explanationBn: isExpert ? null : 'আপনি যা বুঝেছেন তা সংক্ষেপে বলে নিশ্চিত করে নিন।'
        }
      ],
      tones: [
        {
          situation: `Adapting "${topicTitle}" across Casual, Professional, and Executive registers.`,
          prompt: 'Slide to compare how intermediate/advanced phrasing shifts by audience.',
          levels: [
            {
              label: 'Casual',
              audience: 'Friend or close teammate',
              sentence: isBeginner
                ? `Hey! Can you help me quickly with ${topicLower}?`
                : `Hey—looks like ${topicLower} hit a small snag, mind hopping on a 5-minute call to sort it out?`,
              why: 'Warm, relaxed, and zero friction.',
              whyBn: isExpert ? null : 'বন্ধু বা সহপাঠীর সাথে সহজ কথা।'
            },
            {
              label: 'Professional',
              audience: 'Manager, examiner, or colleague',
              sentence: isBeginner
                ? `Hi, I wanted to ask about ${topicLower} before tomorrow.`
                : `To stay on schedule for ${topicLower}, I’ve drafted two options—could we review them before 4 PM?`,
              why: 'Polite, structured, and easy to act on.',
              whyBn: isExpert ? null : 'অফিস বা ক্যাম্পাসের জন্য ভদ্র ও গোছানো।'
            },
            {
              label: 'Executive',
              audience: 'Client, director, or panel',
              sentence: toneTarget,
              why: 'Concise, decisive, and respectful of senior time.',
              whyBn: isExpert ? null : 'সিনিয়র বা ক্লায়েন্টের জন্য সংক্ষিপ্ত ও আত্মবিশ্বাসী।'
            }
          ]
        }
      ],
      scenario: {
        setting: `${catObj.name} · ${unitObj.title}`,
        partnerName: isExpert ? 'Director Tariq' : isBeginner ? 'Rafi' : 'Nadia',
        partnerInitials: isExpert ? 'DT' : isBeginner ? 'RF' : 'ND',
        partnerRole: isExpert ? 'Senior Stakeholder' : isBeginner ? 'Peer' : 'Team Lead',
        takeaway: toneTarget,
        takeawayBn: isExpert ? null : `"${topicTitle}" নিয়ে আত্মবিশ্বাসের সাথে স্পষ্টভাবে কথা বলা।`,
        turns: [
          {
            speakerMessage: isBeginner
              ? `Hey—about "${topicTitle}", what do you need help with today?`
              : isExpert
              ? `We only have five minutes before the board sync—where is our risk on "${topicTitle}"?`
              : `Quick check on "${topicTitle}": we heard there might be a bottleneck. How are we handling it?`,
            speakerHintBn: isExpert ? null : isBeginner
              ? `"${topicTitle}" নিয়ে আপনার কী সাহায্য দরকার তা সহজভাবে বলুন।`
              : `"${topicTitle}"-এর সমস্যা ও সমাধানের পরিকল্পনা সংক্ষেপে বলুন।`,
            choices: [
              {
                text: isBeginner
                  ? `Hi! I finished the first part of ${topicLower}, and I just need to check one step with you.`
                  : isExpert
                  ? `Core metrics on ${topicLower} are green; the only risk is vendor sign-off, which we mitigated with a Thursday fallback.`
                  : `Even though ${topicLower} slowed down yesterday, I isolated the bottleneck and prepared two clean options to keep Friday intact.`,
                quality: 'best',
                qualityLabel: 'Best fit',
                feedback: isBeginner
                  ? 'Clear and polite beginner update.'
                  : 'Positive, structured, and pairs any issue with a clear solution.',
                feedbackBn: isExpert ? null : 'ইতিবাচক ও গোছানো উত্তর—সমস্যার সাথে সমাধানও রয়েছে।',
                nextReply: isBeginner ? 'Sure! What is the step?' : 'Solid—walk me through the two options.'
              },
              {
                text: `Actually very busy, didn't get time yet.`,
                quality: 'awkward',
                qualityLabel: 'Too defensive',
                feedback: 'Always share what *is* ready or a clear ETA before mentioning workload.',
                feedbackBn: isExpert ? null : 'শুধু ব্যস্ততা না বলে কখন শেষ হবে তা জানান।',
                nextReply: 'Got it—when do you think we can wrap it up?'
              }
            ]
          },
          {
            speakerMessage: isBeginner
              ? `Okay, when can we finish this?`
              : `What would be the cleanest next step so nobody is blocked?`,
            speakerHintBn: isExpert ? null : 'পরবর্তী স্পষ্ট পদক্ষেপ কী হবে?',
            choices: [
              {
                text: isBeginner
                  ? `I will finish it by 5 PM today and text you.`
                  : isExpert
                  ? `If you approve Option A now, I’ll lock the vendor milestone by 3 PM and circulate a 3-line summary.`
                  : `I’ll share a short summary of both options by 4 PM so we can lock the decision before tomorrow morning.`,
                quality: 'best',
                qualityLabel: 'Best fit',
                feedback: 'Specific deliverable + exact clock time builds instant trust.',
                feedbackBn: isExpert ? null : 'নির্দিষ্ট কাজ ও সময়সীমা দেওয়া হয়েছে।',
                nextReply: 'Sounds like a plan—thanks for owning that!'
              },
              {
                text: `Let's see tomorrow somehow.`,
                quality: 'awkward',
                qualityLabel: 'Vague',
                feedback: 'Avoid "somehow"—always name one concrete next step.',
                feedbackBn: isExpert ? null : '"Somehow" না বলে নির্দিষ্ট সময় বলুন।',
                nextReply: 'Okay, just ping me with a clear time tomorrow.'
              }
            ]
          }
        ]
      },
      shadowing: [
        {
          phrase: toneTarget,
          meaningBn: isExpert ? 'Executive gloss: Core takeaway phrase for this topic.' : `"${topicTitle}"-এর জন্য মূল কার্যকর বাক্য।`,
          avoid: 'Kindly do the needful urgently.',
          example: toneTarget,
          tip: 'Speak slowly at ~125 WPM.'
        },
        {
          phrase: isBeginner
            ? `Sorry, could you repeat the part about ${topicLower}?`
            : `If I understood correctly regarding ${topicLower}, we’re prioritizing accuracy first—is that right?`,
          meaningBn: isExpert ? 'Executive gloss: Crisp paraphrased confirmation.' : 'নিজের ভাষায় নিশ্চিত করার ভদ্র ও স্পষ্ট উপায়।',
          avoid: 'Tell me clearly yes or no.',
          example: `If I understood correctly regarding ${topicLower}, should we go with Option A?`,
          tip: 'Paraphrasing prevents misunderstandings.'
        },
        {
          phrase: isBeginner
            ? `I will send you an update before 5 PM.`
            : `I’ll circulate a concise 3-bullet recap by 4 PM so everyone stays aligned.`,
          meaningBn: isExpert ? 'Executive gloss: Proactive written follow-up.' : 'বিকেল ৪টার আগে সংক্ষিপ্ত সারসংক্ষেপ পাঠাব।',
          avoid: 'I will inform later somehow.',
          example: `After our chat on ${topicLower}, I’ll circulate a 3-bullet recap by 4 PM.`,
          tip: 'Always attach a clock time.'
        }
      ],
      challenge: {
        type: `${levelLabel} Practice Prompt`,
        prompt: isBeginner
          ? `Write or say 25–40 words about "${topicTitle}" (${catObj.name}) using one polite request and a clear time.`
          : isExpert
          ? `Write or speak a 60–85 word executive brief on "${topicTitle}" (${catObj.name}): state the recommendation, one trade-off, and the decision deadline.`
          : `Write or speak a 45–65 word intermediate response for "${topicTitle}" (${catObj.name}) using a contrast ("While / Even though"), a condition ("if we..."), and a concrete next step.`,
        promptBn: isExpert ? null : isBeginner
          ? `"${topicTitle}" নিয়ে ২৫–৪০ শব্দে একটি সহজ ও ভদ্র উত্তর লিখুন বা বলুন।`
          : `"${topicTitle}" নিয়ে ৪৫–৬৫ শব্দে একটি ইন্টারমিডিয়েট উত্তর লিখুন বা বলুন: বাস্তব অবস্থা ("While/Even though"), সমাধান এবং সময়সীমা।`,
        targetWords: isBeginner ? '25–40 words' : isExpert ? '60–85 words' : '45–65 words',
        checklist: isBeginner
          ? ['Use a polite opener', 'Keep sentences short and clear', 'Mention one specific time']
          : [
              'Lead with a contrast or main point in sentence 1',
              'Include a clear condition or trade-off ("if we...", "while...")',
              'Close with a specific deliverable and clock time'
            ],
        modelAnswer: `${toneTarget} Specifically, handling this cleanly today prevents delays later this week. Could you confirm by 4 PM whether Option A or Option B works better for you?`,
        modelNote: `Clean ${levelLabel.toLowerCase()} response tailored to ${catObj.name}.`
      },
      _seed: seed
    };
  }

  const blueprintTrackCache = new Map();

  function getBlueprintTrackFor(catId, levelId) {
    const cacheKey = `${catId}:${levelId}`;
    if (pathTrackCache.has(cacheKey)) {
      return pathTrackCache.get(cacheKey);
    }
    if (!blueprintsBank || !blueprintsBank.categories || !blueprintsBank.categories[catId]) return null;
    if (blueprintTrackCache.has(cacheKey)) {
      return blueprintTrackCache.get(cacheKey);
    }
    const catObj = blueprintsBank.categories[catId];
    const lvlObj = (blueprintsBank.levels || []).find((l) => l.id === levelId) || blueprintsBank.levels[0];
    if (!catObj || !lvlObj) return null;

    const hasDistinctIntermediate = levelId === 'intermediate' && Array.isArray(catObj.intermediateUnits) && catObj.intermediateUnits.length > 0;
    const sourceUnits = hasDistinctIntermediate
      ? catObj.intermediateUnits
      : (catObj.units || []);

    const units = sourceUnits.map((u) => {
      const lessons = (u.topics || []).map((topicTitle, idx) =>
        buildBlueprintLesson(catObj, lvlObj.id, u, topicTitle, idx, hasDistinctIntermediate)
      );
      return {
        id: `bp-${catObj.id}-${lvlObj.id}-${u.num}`,
        number: u.num,
        title: u.title,
        titleBn: u.titleBn,
        description: `${u.topics.length} focused 5-min lessons (${formatHoursLabel(u.topics.length * 5)}) tailored for ${lvlObj.name} ${catObj.name}.`,
        lessons
      };
    });

    const built = {
      id: lvlObj.id,
      isBlueprintTrack: true,
      categoryId: catObj.id,
      categoryName: catObj.name,
      number: lvlObj.number,
      name: lvlObj.name,
      bookTitle: `${catObj.name} · ${lvlObj.name} Level`,
      modeLabel: `${lvlObj.modeLabel} · 60-Hr Category Path`,
      subtitle: `${catObj.subtitle} (${units.length} units · ${units.reduce((s, u) => s + u.lessons.length, 0)} lessons · 20 hrs in ${lvlObj.name}, 60 hrs across all 3 levels).`,
      showHintsByDefault: lvlObj.showHintsByDefault,
      estimatedHours: 20,
      units
    };
    blueprintTrackCache.set(cacheKey, built);
    return built;
  }

  function getActiveRoadmapTrack() {
    const goalId = state.activeFocusGoal || 'daily';
    const lvl = ['beginner', 'intermediate', 'professional'].includes(state.activeTrack)
      ? state.activeTrack
      : 'beginner';
    const cacheKey = `${goalId}:${lvl}`;
    if (pathTrackCache.has(cacheKey)) {
      return pathTrackCache.get(cacheKey);
    }
    if (blueprintsBank && blueprintsBank.categories && blueprintsBank.categories[goalId]) {
      const bpTrack = getBlueprintTrackFor(goalId, lvl);
      if (bpTrack) return bpTrack;
    }
    return getTrackById(state.activeTrack);
  }

  function findLessonContext(lessonId) {
    if (!lessonId) return null;
    const strId = String(lessonId);
    if (strId.startsWith('p-')) {
      // Format: p-<catId>-<lvlSlug>-<unitNum>-<lessonNum>
      const parts = strId.split('-');
      if (parts.length >= 5) {
        const catId = parts[1];
        const lvlSlug = parts[2];
        const lvlId = lvlSlug === 'expert' ? 'professional' : lvlSlug;
        const trackObj = pathTrackCache.get(`${catId}:${lvlId}`);
        if (trackObj && Array.isArray(trackObj.units)) {
          for (const unit of trackObj.units) {
            const lessonIdx = (unit.lessons || []).findIndex((l) => l.id === strId);
            if (lessonIdx !== -1) {
              return { track: trackObj, unit, lesson: unit.lessons[lessonIdx], lessonIdx };
            }
          }
        }
      }
    }
    if (strId.startsWith('bp-') && blueprintsBank) {
      // Format: bp-<catId>-<levelId>-<unitNum>-<lessonNum>
      const parts = String(lessonId).split('-');
      if (parts.length >= 5) {
        const catId = parts[1];
        const lvlId = parts[2];
        const bpTrack = getBlueprintTrackFor(catId, lvlId);
        if (bpTrack) {
          for (const unit of bpTrack.units) {
            const lessonIdx = unit.lessons.findIndex((l) => l.id === lessonId);
            if (lessonIdx !== -1) {
              return { track: bpTrack, unit, lesson: unit.lessons[lessonIdx], lessonIdx };
            }
          }
        }
      }
    }
    if (!curriculum) return null;
    for (const track of curriculum.tracks) {
      if (!Array.isArray(track.units)) continue;
      for (const unit of track.units) {
        const lessonIdx = (unit.lessons || []).findIndex((l) => l.id === lessonId);
        if (lessonIdx !== -1) {
          return { track, unit, lesson: unit.lessons[lessonIdx], lessonIdx };
        }
      }
    }
    return null;
  }

  function getNextLessonInTrack(track, currentLessonId) {
    const all = getTrackLessons(track);
    const idx = all.findIndex((entry) => entry.lesson.id === currentLessonId);
    if (idx === -1 || idx + 1 >= all.length) return null;
    return all[idx + 1];
  }

  function getSuggestedLessonForTrack(track) {
    const all = getTrackLessons(track);
    if (!all.length) return null;
    // Prefer the user's last active lesson in this track if incomplete
    if (state.activeLessonId) {
      const activeMatch = all.find((e) => e.lesson.id === state.activeLessonId);
      if (activeMatch && !state.completedLessons.includes(activeMatch.lesson.id)) {
        return activeMatch;
      }
    }
    // Otherwise pick the first incomplete lesson
    const nextIncomplete = all.find((e) => !state.completedLessons.includes(e.lesson.id));
    return nextIncomplete || all[0];
  }

  function getLessonCompletionRatio(lessonId) {
    if (state.completedLessons.includes(lessonId)) return 1;
    const lp = state.lessonProgress[lessonId];
    if (!lp) return 0;
    const ctx = findLessonContext(lessonId);
    const fixersCount = ctx ? getLessonFixers(ctx.lesson).length : 1;
    const tonesCount = ctx ? getLessonTones(ctx.lesson).length : 1;
    const hasShadow = ctx && Array.isArray(ctx.lesson.shadowing) && ctx.lesson.shadowing.length > 0;
    const hasChallenge = ctx && Boolean(ctx.lesson.challenge);
    const totalParts = 3 + (hasShadow ? 1 : 0) + (hasChallenge ? 1 : 0);

    let done = 0;
    const answeredFixers = Object.keys(lp.fixerChoices || {}).length || (lp.fixerChoice ? 1 : 0);
    if (answeredFixers >= Math.max(1, fixersCount)) done += 1;

    let toneSetsDone = 0;
    for (let i = 0; i < Math.max(1, tonesCount); i += 1) {
      const visited = (lp.toneVisitedMap && lp.toneVisitedMap[String(i)]) || (i === 0 ? lp.toneVisited : []);
      if (Array.isArray(visited) && visited.length >= 2) toneSetsDone += 1;
    }
    if (toneSetsDone >= Math.max(1, tonesCount)) done += 1;

    if (lp.scenarioDone) done += 1;
    if (hasShadow && lp.shadowedPhrases && lp.shadowedPhrases.length >= 3) done += 1;
    if (hasChallenge && (lp.challengeModelSeen || countWords(lp.challengeDraft) >= 15)) done += 1;

    return done / totalParts;
  }

  function isPhraseSaved(id) {
    return state.savedPhrases.some((p) => p.id === id);
  }

  // ---------------------------------------------------------------------------
  // Bilingual UI System (English / বাংলা) with Smooth Animated Switching
  // ---------------------------------------------------------------------------
  const UI_STRINGS = {
    en: {
      navHome: 'Home',
      navCourses: 'Courses',
      navPractice: 'Practice',
      navPracticeLab: 'Practice Lab',
      navGames: 'Games',
      gamesTitle: 'English Games',
      gamesSub: '10 interactive English mini-games',
      navDictionary: 'Dictionary',
      navSaved: 'Saved',
      navSavedPhrases: 'Saved Phrases',
      installApp: 'Install App',
      settingsLabel: 'Settings',
      prefsHeading: 'Audio & Reading Preferences',
      appLangLabel: 'App language',
      appLangHint: 'Switch anytime from the top menu.',
      voiceLabel: 'Pronunciation voice',
      previewVoice: 'Preview',
      voicePoweredBy: 'Powered directly by your browser’s free built-in speech engine.',
      stepFixer: 'Fixer',
      stepTone: 'Tone',
      stepDialogue: 'Dialogue',
      stepShadow: 'Shadow',
      stepPractice: 'Practice',
      doneBadge: 'Done',
      fixerHeading: '01 · Banglish-to-Fluent Fixer',
      toneHeading: '02 · Tone Shifter Slider',
      dialogueHeading: '03 · Real-Life Dialogue',
      shadowHeading: '04 · Audio Shadowing',
      practiceHeading: '05 · Practice Prompt',
      whyWorks: 'Why it works',
      spotOnUpgrade: 'Spot on — most natural upgrade',
      closerUpgrade: 'Close — here is the stronger upgrade',
      nextTone: 'Next: Tone Shifter',
      nextDialogue: 'Next: Real-Life Dialogue',
      nextShadow: 'Next: Shadowing',
      nextPractice: 'Next: Practice Prompt',
      finishLesson: 'Complete Lesson',
      heroGoalHit: 'Goal crushed today—keep glowing!',
      heroReady: 'Ready for a calm 5-minute win?',
      continueLesson: 'Continue Lesson',
      startLearning: 'Start Learning',
      allCourses: 'All Courses',
      todaysGoal: 'Today’s goal',
      dayStreak: 'day streak',
      quickSpark: 'Quick Spark',
      nextArrow: 'Next →',
      dailyPhrase: 'Daily Phrase',
      listen: 'Listen',
      speak: 'Speak',
      save: 'Save',
      saved: 'Saved',
      coursesTitle: 'Courses & Roadmap',
      practiceTitle: 'Practice Lab',
      practiceSub: 'Typing, Speaking, Listening & Sprint',
      dictTitle: 'Dictionary',
      dictSub: 'Meanings, synonyms & spelling help',
      unitsHeading: 'Units',
      continueBook: 'Continue Learning',
      reviewBook: 'Review Book',
      openUnit: 'Open',
      hideUnit: 'Hide',
      startCta: 'Start',
      continueCta: 'Continue',
      reviewCta: 'Review',
      backToHome: 'Back to Home',
      backToCourses: 'Back to Courses',
      backToPractice: 'Back to Practice Lab',
      backToDict: 'Back to Dictionary',
      backToLesson: 'Back to Lesson',
      langSwitchToast: 'English interface active. Switch anytime from the menu!'
    },
    bn: {
      navHome: 'হোম',
      navCourses: 'কোর্স',
      navPractice: 'প্র্যাকটিস',
      navPracticeLab: 'প্র্যাকটিস ল্যাব',
      navGames: 'গেমস',
      gamesTitle: 'ইংরেজি গেমস',
      gamesSub: '১০টি মজার ইংরেজি মিনি-গেম',
      navDictionary: 'অভিধান',
      navSaved: 'সংরক্ষিত',
      navSavedPhrases: 'সংরক্ষিত বাক্য',
      installApp: 'অ্যাপ ইনস্টল',
      settingsLabel: 'সেটিংস',
      prefsHeading: 'অডিও ও পড়ার পছন্দসমূহ',
      appLangLabel: 'অ্যাপের ভাষা',
      appLangHint: 'মেনু থেকে যেকোনো সময় ভাষা পরিবর্তন করতে পারবেন।',
      voiceLabel: 'উচ্চারণের ভয়েস',
      previewVoice: 'শুনুন',
      voicePoweredBy: 'আপনার ব্রাউজারের নিজস্ব ফ্রি স্পিচ ইঞ্জিন দ্বারা চালিত।',
      stepFixer: 'সংশোধন',
      stepTone: 'সুর বদল',
      stepDialogue: 'সংলাপ',
      stepShadow: 'উচ্চারণ',
      stepPractice: 'অনুশীলন',
      doneBadge: 'সম্পন্ন',
      fixerHeading: '০১ · বাংলিশ থেকে স্বাভাবিক ইংরেজি',
      toneHeading: '০২ · টোন শিফটার (সুর বদল)',
      dialogueHeading: '০৩ · বাস্তব জীবনের সংলাপ',
      shadowHeading: '০৪ · শুনে অনুশীলন (Shadowing)',
      practiceHeading: '০৫ · নিজে লেখার ও বলার অনুশীলন',
      whyWorks: 'কেন এটি সঠিক',
      spotOnUpgrade: 'দারুণ! এটিই সবচেয়ে স্বাভাবিক ইংরেজি',
      closerUpgrade: 'কাছাকাছি — আরও ভালো রূপটি নিচে দেখুন',
      nextTone: 'পরের ধাপ: সুর বদল',
      nextDialogue: 'পরের ধাপ: সংলাপ',
      nextShadow: 'পরের ধাপ: উচ্চারণ',
      nextPractice: 'পরের ধাপ: অনুশীলন',
      finishLesson: 'পাঠ সম্পন্ন করুন',
      heroGoalHit: 'আজকের লক্ষ্য পূরণ হয়েছে—দারুণ!',
      heroReady: '৫ মিনিটের সহজ অনুশীলন শুরু করবেন?',
      continueLesson: 'পাঠ চালিয়ে যান',
      startLearning: 'শেখা শুরু করুন',
      allCourses: 'সব কোর্স',
      todaysGoal: 'আজকের লক্ষ্য',
      dayStreak: 'দিনের ধারা',
      quickSpark: 'চটজলদি কুইজ',
      nextArrow: 'পরেরটি →',
      dailyPhrase: 'আজকের বাক্য',
      listen: 'শুনুন',
      speak: 'বলুন',
      save: 'সেভ',
      saved: 'সেভ করা',
      coursesTitle: 'কোর্স ও রোডম্যাপ',
      practiceTitle: 'প্র্যাকটিস ল্যাব',
      practiceSub: 'টাইপিং, স্পিকিং, লিসেনিং ও স্প্রিন্ট',
      dictTitle: 'অভিধান (EN ↔ BN)',
      dictSub: 'অর্থ, সমার্থক শব্দ ও বানান সাহায্য',
      unitsHeading: 'ইউনিটসমূহ',
      continueBook: 'শেখা চালিয়ে যান',
      reviewBook: 'আবার দেখুন',
      openUnit: 'খুলুন',
      hideUnit: 'লুকান',
      startCta: 'শুরু',
      continueCta: 'চালিয়ে যান',
      reviewCta: 'রিভিউ',
      backToHome: 'হোমে ফিরুন',
      backToCourses: 'কোর্সে ফিরুন',
      backToPractice: 'প্র্যাকটিসে ফিরুন',
      backToDict: 'অভিধানে ফিরুন',
      backToLesson: 'পাঠে ফিরুন',
      langSwitchToast: 'বাংলা নির্দেশনা চালু হয়েছে! যেকোনো সময় মেনু থেকে পরিবর্তন করতে পারবেন।'
    }
  };

  function getUiLang() {
    return state && state.settings && state.settings.uiLang === 'bn' ? 'bn' : 'en';
  }

  function t(key) {
    const lang = getUiLang();
    return (UI_STRINGS[lang] && UI_STRINGS[lang][key]) || UI_STRINGS.en[key] || key;
  }

  function applyUiLanguage() {
    const lang = getUiLang();
    document.documentElement.setAttribute('data-lang', lang);

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    const headerLangLabel = document.getElementById('header-lang-label');
    if (headerLangLabel) {
      headerLangLabel.textContent = lang === 'bn' ? 'EN' : 'বাং';
    }

    const mobileLangText = document.getElementById('mobile-menu-lang-text');
    const mobileLangBadge = document.getElementById('mobile-menu-lang-badge');
    if (mobileLangText) {
      mobileLangText.textContent = lang === 'bn' ? 'ভাষা: বাংলা' : 'Language: English';
    }
    if (mobileLangBadge) {
      mobileLangBadge.textContent = lang === 'bn' ? 'EN-এ যান' : 'বাংলায় যান';
    }

    const settingsLangSelect = document.getElementById('settings-lang-select');
    if (settingsLangSelect && settingsLangSelect.value !== lang) {
      settingsLangSelect.value = lang;
    }

    if (typeof syncSoundToggleUI === 'function') {
      syncSoundToggleUI();
    }
  }

  function switchUiLanguage(nextLang, options) {
    const target = nextLang === 'bn' ? 'bn' : 'en';
    const opts = options || {};
    if (!state.settings) state.settings = createDefaultState().settings;
    state.settings.uiLang = target;
    state.settings.langChosen = true;
    saveState({ keepScroll: true });
    applyUiLanguage();

    if (opts.animate !== false && mainEl) {
      mainEl.classList.remove('lang-switch-fade');
      void mainEl.offsetWidth;
      mainEl.classList.add('lang-switch-fade');
    }

    playSound('lang');
    render({ scrollToTop: false });
    showToast(t('langSwitchToast'));
  }

  function openWelcomeLanguageModal() {
    const dlg = document.getElementById('lang-welcome-dialog');
    if (!dlg) return;
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
  }

  function shouldShowBanglaDirectly(track) {
    const mode = state.settings.banglaHintMode;
    if (mode === 'always') return true;
    if (mode === 'off') return false;
    // Expert level keeps Bangla hints hidden behind the toggle button until clicked
    if (track && track.id === 'professional') return false;
    if (getUiLang() === 'bn') return true;
    return Boolean(track && track.showHintsByDefault);
  }

  function shouldRenderBanglaToggle(track, text) {
    if (!text) return false;
    if (state.settings.banglaHintMode === 'off') return false;
    return !shouldShowBanglaDirectly(track);
  }

  function formatRelativeTime(iso) {
    if (!iso) return 'Just now';
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return 'Recently';
    return dt.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  // ---------------------------------------------------------------------------
  // Web Speech API (Free Pronunciation Audio)
  // ---------------------------------------------------------------------------
  function scoreSpeechVoice(v) {
    if (!v) return -999;
    const label = ((v.name || '') + ' ' + (v.lang || '')).toLowerCase();
    let score = 0;
    if (/online\s*\(natural\)|natural|neural|wavenet|studio/i.test(label)) score += 120;
    else if (/enhanced|premium|siri/i.test(label)) score += 95;
    if (/google us english|google uk english female|google uk english male/i.test(label)) score += 85;
    else if (/google/i.test(label)) score += 60;
    if (/samantha|ava|allison|serena|daniel|karen|moira|tessa|rishi|aria|jenny|guy|sonia|ryan|libby|emma|olivia/i.test(label)) score += 55;
    if (v.localService === false) score += 28;
    if (/en-us|en-gb|en-au/i.test(v.lang || '')) score += 12;
    if (/espeak|festival|pico|compact|robot|david|zira|mark|hazel|george/i.test(label)) score -= 90;
    return score;
  }

  function initSpeechVoices() {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      availableVoices = voices
        .filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'))
        .sort((a, b) => scoreSpeechVoice(b) - scoreSpeechVoice(a));
      populateVoiceSelect();
    };
    loadVoices();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  function populateVoiceSelect() {
    const select = document.getElementById('voice-select');
    if (!select) return;
    const current = state.settings.voiceURI || '';
    const options = ['<option value="">Best natural English voice (Auto)</option>'];
    for (const v of availableVoices) {
      const selected = v.voiceURI === current ? ' selected' : '';
      options.push(
        `<option value="${escapeHtml(v.voiceURI)}"${selected}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`
      );
    }
    select.innerHTML = options.join('');
  }

  let speechQueueId = 0;

  function stopSpeaking() {
    speechQueueId += 1;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (activeSpeechBtn) {
      activeSpeechBtn.classList.remove('is-speaking');
      activeSpeechBtn = null;
    }
  }

  function pickPreferredVoice() {
    if (state.settings.voiceURI) {
      const chosen = availableVoices.find((v) => v.voiceURI === state.settings.voiceURI);
      if (chosen) return chosen;
    }
    if (availableVoices.length > 0) {
      return availableVoices[0];
    }
    return null;
  }

  function speakText(text, btnEl, rateOverride) {
    if (!('speechSynthesis' in window)) {
      showToast('Audio playback is not supported in this browser.');
      return;
    }

    const cleaned = String(text || '')
      .replace(/\[audio cuts out\]/gi, ' ')
      .replace(/\s*—\s*/g, ', ')
      .trim();
    if (!cleaned) return;

    // Toggle off if tapping the button currently speaking
    if (activeSpeechBtn && activeSpeechBtn === btnEl && window.speechSynthesis.speaking) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    const myQueueId = speechQueueId;
    const preferred = pickPreferredVoice();
    const baseRate = Number.isFinite(rateOverride)
      ? rateOverride
      : Math.min(1.02, (state.settings.speechRate || 0.95) * 0.98);

    // Split multi-sentence passages so natural breath pauses happen between sentences
    const chunks = cleaned.match(/[^.!?]+[.!?]*/g) || [cleaned];
    const parts = chunks.map((c) => c.trim()).filter(Boolean);

    if (btnEl) {
      activeSpeechBtn = btnEl;
      btnEl.classList.add('is-speaking');
    }

    const speakChunk = (idx) => {
      if (myQueueId !== speechQueueId) return;
      if (idx >= parts.length) {
        if (btnEl) btnEl.classList.remove('is-speaking');
        if (activeSpeechBtn === btnEl) activeSpeechBtn = null;
        return;
      }
      const utterance = new SpeechSynthesisUtterance(parts[idx]);
      utterance.lang = (preferred && preferred.lang) || 'en-US';
      utterance.rate = baseRate;
      utterance.pitch = 1.03;
      utterance.volume = 1.0;
      if (preferred) utterance.voice = preferred;

      utterance.onend = () => {
        if (myQueueId !== speechQueueId) return;
        if (idx + 1 < parts.length) {
          setTimeout(() => speakChunk(idx + 1), 130);
        } else {
          if (btnEl) btnEl.classList.remove('is-speaking');
          if (activeSpeechBtn === btnEl) activeSpeechBtn = null;
        }
      };

      utterance.onerror = () => {
        if (btnEl) btnEl.classList.remove('is-speaking');
        if (activeSpeechBtn === btnEl) activeSpeechBtn = null;
      };

      window.speechSynthesis.speak(utterance);
    };

    speakChunk(0);
  }

  // ---------------------------------------------------------------------------
  // Header & Navigation Sync
  // ---------------------------------------------------------------------------
  function updateHeaderStats() {
    if (headerStreakEl) {
      headerStreakEl.textContent = String(state.streak);
      const streakWrap = headerStreakEl.parentElement;
      if (streakWrap) {
        const svg = streakWrap.querySelector('svg');
        if (svg) svg.classList.toggle('streak-active-icon', state.streak > 0);
      }
    }
    if (headerXpEl) headerXpEl.textContent = state.xp + ' XP';

    const mobileMenuStreak = document.getElementById('mobile-menu-streak');
    const mobileMenuXp = document.getElementById('mobile-menu-xp');
    if (mobileMenuStreak) mobileMenuStreak.textContent = String(state.streak || 0);
    if (mobileMenuXp) mobileMenuXp.textContent = state.xp + ' XP';

    const userPill = document.getElementById('header-user-pill');
    const userInitial = document.getElementById('header-user-initial');
    const userNameEl = document.getElementById('header-user-name');
    const mobileMenuUserBtn = document.getElementById('mobile-menu-user-btn');
    const mobileMenuUserInitial = document.getElementById('mobile-menu-user-initial');
    const mobileMenuUserName = document.getElementById('mobile-menu-user-name');
    const displayName = getUserName();
    if (userPill && userInitial && userNameEl) {
      if (displayName) {
        userPill.hidden = false;
        userPill.classList.remove('hidden');
        userPill.classList.add('lg:inline-flex');
        userNameEl.textContent = displayName;
        userInitial.textContent = displayName.charAt(0).toUpperCase();
      } else {
        userPill.hidden = true;
        userPill.classList.add('hidden');
        userPill.classList.remove('lg:inline-flex');
      }
    }
    if (mobileMenuUserBtn && mobileMenuUserInitial && mobileMenuUserName) {
      if (displayName) {
        mobileMenuUserBtn.hidden = false;
        mobileMenuUserName.textContent = displayName;
        mobileMenuUserInitial.textContent = displayName.charAt(0).toUpperCase();
      } else {
        mobileMenuUserBtn.hidden = true;
      }
    }

    const savedCount = state.savedPhrases.length;
    if (headerSavedCountEl) headerSavedCountEl.textContent = String(savedCount);
    if (mobileSavedCountEl) {
      mobileSavedCountEl.textContent = String(savedCount);
      mobileSavedCountEl.classList.toggle('hidden', savedCount === 0);
      mobileSavedCountEl.classList.toggle('inline-flex', savedCount > 0);
    }

    // Highlight active nav tab on desktop & mobile
    const activeTabNav = state.activeView === 'saved'
      ? 'saved'
      : state.activeView === 'practice'
      ? 'practice'
      : state.activeView === 'games'
      ? 'games'
      : state.activeView === 'dictionary'
      ? 'dictionary'
      : state.activeView === 'roadmap' || state.activeView === 'lesson'
      ? 'roadmap'
      : 'home';

    document.querySelectorAll('.nav-link-btn').forEach((btn) => {
      const target = btn.dataset.nav;
      const isActive = target === activeTabNav;
      btn.classList.toggle('bg-stone-100', isActive);
      btn.classList.toggle('text-ink', isActive);
      btn.classList.toggle('text-muted', !isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });

    document.querySelectorAll('.mobile-nav-btn[data-nav]').forEach((btn) => {
      const target = btn.dataset.nav;
      const isActive = target === activeTabNav;
      btn.classList.toggle('accent-text', isActive);
      btn.classList.toggle('md:bg-[var(--accent-soft)]', isActive);
      btn.classList.toggle('text-muted', !isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });

    // Hide bottom dock during active lessons so nothing gets in the way while practicing
    const bottomDock = document.getElementById('bottom-dock-nav');
    const bottomSpacer = document.getElementById('bottom-nav-spacer');
    const hideBottomDock = state.activeView === 'lesson';
    if (bottomDock) bottomDock.classList.toggle('hidden', hideBottomDock);
    if (bottomSpacer) bottomSpacer.classList.toggle('hidden', hideBottomDock);

    // Show persistent Header Back button on every non-root view (Courses / Lesson / Practice / Dictionary / Saved)
    if (headerBackBtn) {
      const showBack = state.activeView !== 'home';
      headerBackBtn.hidden = !showBack;
      if (showBack) {
        const label = getBackDestinationLabel();
        headerBackBtn.setAttribute('aria-label', label);
        headerBackBtn.setAttribute('title', label);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Universal Back Navigation & History Sync (Android / iOS / Desktop)
  // ---------------------------------------------------------------------------
  function getBackDestinationLabel() {
    if (state.activeView === 'saved') {
      if (previousViewBeforeSaved === 'practice') return t('backToPractice');
      if (previousViewBeforeSaved === 'games') return getUiLang() === 'bn' ? 'গেমসে ফিরুন' : 'Back to Games';
      if (previousViewBeforeSaved === 'dictionary') return t('backToDict');
      if (previousViewBeforeSaved === 'roadmap') return t('backToCourses');
      return previousViewBeforeSaved === 'lesson' && state.activeLessonId
        ? t('backToLesson')
        : t('backToHome');
    }
    if (state.activeView === 'roadmap' || state.activeView === 'practice' || state.activeView === 'games' || state.activeView === 'dictionary') {
      return t('backToHome');
    }
    if (state.activeView === 'lesson') {
      if (state.activeStep === 5) return t('backToPractice');
      if (state.activeStep === 4) return 'Back to Shadowing';
      if (state.activeStep === 3) return 'Back to Dialogue';
      if (state.activeStep === 2) return 'Back to Tone';
      if (state.activeStep === 1) return 'Back to Fixer';
      return t('backToCourses');
    }
    return 'Back';
  }

  function pushHistorySnapshot() {
    if (isHandlingPopState) return;
    if (!window.history || typeof window.history.pushState !== 'function') return;
    try {
      const snap = {
        view: state.activeView,
        practiceTab: state.activePracticeTab,
        lessonId: state.activeLessonId,
        step: state.activeStep,
        track: state.activeTrack
      };
      const cur = window.history.state;
      if (
        cur &&
        cur.view === snap.view &&
        cur.practiceTab === snap.practiceTab &&
        cur.lessonId === snap.lessonId &&
        cur.step === snap.step &&
        cur.track === snap.track
      ) {
        return;
      }
      window.history.pushState(snap, '');
    } catch (err) {
      // Ignore history restrictions on sandboxed protocols
    }
  }

  function replaceHistorySnapshot() {
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    try {
      window.history.replaceState(
        {
          view: state.activeView,
          practiceTab: state.activePracticeTab,
          lessonId: state.activeLessonId,
          step: state.activeStep,
          track: state.activeTrack
        },
        ''
      );
    } catch (err) {
      // Ignore
    }
  }

  function goBack() {
    stopSpeaking();
    cleanupPracticeTimers();

    // 1. Close Settings modal first if open
    if (settingsDialog && settingsDialog.open) {
      closeSettingsModal();
      return;
    }

    // 2. From Saved Phrases -> return to previous view
    if (state.activeView === 'saved') {
      if (previousViewBeforeSaved === 'lesson' && findLessonContext(state.activeLessonId)) {
        state.activeView = 'lesson';
      } else if (previousViewBeforeSaved === 'practice') {
        state.activeView = 'practice';
      } else if (previousViewBeforeSaved === 'games') {
        state.activeView = 'games';
      } else if (previousViewBeforeSaved === 'dictionary') {
        state.activeView = 'dictionary';
      } else if (previousViewBeforeSaved === 'roadmap') {
        state.activeView = 'roadmap';
      } else {
        state.activeView = 'home';
      }
      state.scrollY = 0;
      saveState();
      pushHistorySnapshot();
      render({ scrollToTop: true });
      return;
    }

    // 3. From Courses, Practice Lab, Games, or Dictionary -> return to Home
    if (state.activeView === 'roadmap' || state.activeView === 'practice' || state.activeView === 'games' || state.activeView === 'dictionary') {
      state.activeView = 'home';
      state.scrollY = 0;
      saveState();
      pushHistorySnapshot();
      render({ scrollToTop: true });
      return;
    }

    // 4. Inside a Lesson -> step back one stage, or exit to Roadmap from step 0
    if (state.activeView === 'lesson') {
      if (state.activeStep > 0) {
        state.activeStep -= 1;
      } else {
        state.activeView = 'roadmap';
      }
      state.scrollY = 0;
      saveState();
      pushHistorySnapshot();
      render({ scrollToTop: true });
    }
  }

  function isIOSDevice() {
    const ua = navigator.userAgent || '';
    const isIPadOS13Plus = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return /iPhone|iPad|iPod/i.test(ua) || isIPadOS13Plus;
  }

  function isStandaloneDisplay() {
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true
    );
  }

  // ---------------------------------------------------------------------------
  // Bangla Hint Helper Block
  // ---------------------------------------------------------------------------
  function renderBanglaNote(track, text, label) {
    if (!text) return '';
    if (state.settings.banglaHintMode === 'off') return '';

    const noteLabel = label || 'Bangla bridge';
    if (shouldShowBanglaDirectly(track)) {
      return `
        <div class="mt-3 rounded-xl border border-line bg-paper px-3.5 py-2.5">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${escapeHtml(noteLabel)}</p>
          <p class="font-bangla mt-1 text-[15px] text-ink">${escapeHtml(text)}</p>
        </div>
      `;
    }

    if (shouldRenderBanglaToggle(track, text)) {
      return `
        <details class="hint-box mt-3 rounded-xl border border-line bg-paper">
          <summary class="flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium text-muted transition hover:text-ink">
            <span class="inline-flex items-center gap-1.5">${ICONS.lightbulb}<span>Show Bangla hint</span></span>
            ${ICONS.chevronDown}
          </summary>
          <div class="border-t border-line px-3.5 py-2.5">
            <p class="font-bangla text-[15px] text-ink">${escapeHtml(text)}</p>
          </div>
        </details>
      `;
    }
    return '';
  }

  // ---------------------------------------------------------------------------
  // View Router
  // ---------------------------------------------------------------------------
  function cleanupPracticeTimers() {
    if (typingRuntime && typingRuntime.timerId) {
      clearInterval(typingRuntime.timerId);
      typingRuntime.timerId = null;
    }
    if (speakingRuntime && speakingRuntime.timerId) {
      clearInterval(speakingRuntime.timerId);
      speakingRuntime.timerId = null;
    }
    if (speakingRuntime && speakingRuntime.recognition) {
      try { speakingRuntime.recognition.abort(); } catch (e) {}
      speakingRuntime.recognition = null;
      speakingRuntime.isListening = false;
    }
    if (speakingRuntime && speakingRuntime.mediaRecorder && speakingRuntime.mediaRecorder.state === 'recording') {
      try { speakingRuntime.mediaRecorder.stop(); } catch (e) {}
    }
    if (drillRuntime && drillRuntime.timerId) {
      clearInterval(drillRuntime.timerId);
      drillRuntime.timerId = null;
    }
    if (toolkitRuntime && toolkitRuntime.cueTimerId) {
      clearInterval(toolkitRuntime.cueTimerId);
      toolkitRuntime.cueTimerId = null;
    }
  }

  function render(options) {
    const restoreScrollY = options && Number.isFinite(options.restoreScrollY) ? options.restoreScrollY : null;
    const scrollToTop = options && options.scrollToTop;

    applyTrackTheme(state.activeTrack);
    updateHeaderStats();

    if (state.activeView !== 'practice') {
      cleanupPracticeTimers();
    }

    if (state.activeView === 'saved') {
      renderSavedView();
    } else if (state.activeView === 'practice') {
      renderPracticeView();
    } else if (state.activeView === 'games') {
      renderGamesView();
    } else if (state.activeView === 'dictionary') {
      renderDictionaryView();
    } else if (state.activeView === 'roadmap') {
      renderRoadmapView();
    } else if (state.activeView === 'lesson') {
      const ctx = findLessonContext(state.activeLessonId);
      if (ctx) {
        if (state.activeTrack !== ctx.track.id) {
          state.activeTrack = ctx.track.id;
          applyTrackTheme(state.activeTrack);
        }
        renderLessonView(ctx);
      } else {
        state.activeView = 'home';
        state.activeLessonId = null;
        renderHomeView();
      }
    } else {
      renderHomeView();
    }

    if (restoreScrollY !== null) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: restoreScrollY, behavior: 'instant' });
        setTimeout(() => {
          window.scrollTo({ top: restoreScrollY, behavior: 'instant' });
        }, 120);
      });
    } else if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  // ---------------------------------------------------------------------------
  // VIEW 0: Clean, Lively Home Dashboard
  // ---------------------------------------------------------------------------
  const HOME_SPARKS = [
    {
      tag: 'Banglish → Natural',
      prompt: 'Instead of "I am giving exam tomorrow", what sounds natural?',
      options: ['I am taking an exam tomorrow.', 'I am doing an exam tomorrow.', 'I am putting an exam tomorrow.'],
      answerIdx: 0,
      note: 'In English, students "take" or "sit for" an exam—teachers "give" it.'
    },
    {
      tag: 'Polite Email',
      prompt: 'Which closing sounds warm and professional?',
      options: ['Do the needful ASAP.', 'Looking forward to your thoughts.', 'Reply me fast please.'],
      answerIdx: 1,
      note: '"Looking forward to your thoughts" is polite, clear, and modern.'
    },
    {
      tag: 'Daily Conversation',
      prompt: 'How do you politely ask someone to repeat?',
      options: ['Tell again.', 'Sorry, could you catch that again?', 'Sorry, could you say that again?'],
      answerIdx: 2,
      note: '"Sorry, could you say that again?" is natural everywhere.'
    },
    {
      tag: 'Office & Clients',
      prompt: 'Best way to say "I will send it after some time"?',
      options: ['I will send it shortly.', 'I will send it back time.', 'I will give it after sometime.'],
      answerIdx: 0,
      note: '"Shortly" or "in a little while" sounds crisp and fluent.'
    },
    {
      tag: 'Pronunciation & Idiom',
      prompt: 'What does "call it a day" mean?',
      options: ['Schedule a morning meeting', 'Stop working for today', 'Make a phone call'],
      answerIdx: 1,
      note: '"Let’s call it a day" = let’s wrap up work for today.'
    },
    {
      tag: 'Campus & Viva',
      prompt: 'How do you respectfully disagree in a viva?',
      options: ['You are totally wrong.', 'I see your point, though our data suggests…', 'No sir, impossible.'],
      answerIdx: 1,
      note: 'Acknowledging first ("I see your point, though…") sounds confident and academic.'
    }
  ];

  function getDailyPhraseForTrack(track) {
    const entries = getTrackLessons(track);
    const phrasePool = [];
    for (const entry of entries) {
      if (Array.isArray(entry.lesson.shadowing)) {
        for (const s of entry.lesson.shadowing) {
          if (s && s.phrase) {
            phrasePool.push({
              phrase: s.phrase,
              meaningBn: s.meaningBn || '',
              tip: s.tip || '',
              unitLabel: 'Unit ' + entry.unit.number + ' · ' + entry.lesson.title
            });
          }
        }
      }
    }
    const daySeed = new Date().getDate() + new Date().getMonth() * 31;
    return phrasePool.length
      ? phrasePool[(daySeed + (window.__vashaPhraseOffset || 0)) % phrasePool.length]
      : {
          phrase: 'Could we align on the next step before Friday?',
          meaningBn: 'শুক্রবারের আগে পরবর্তী ধাপটা কি ঠিক করে নিতে পারি?',
          tip: 'Calm, confident workplace phrasing.',
          unitLabel: (track && track.bookTitle) || 'Vasha Dock'
        };
  }

  function renderHomeView() {
    const track = getActiveRoadmapTrack();
    const allEntries = track ? getTrackLessons(track) : [];
    const totalLessons = allEntries.length || (track ? Number(track.totalLessons) || 0 : 0);
    const completedInTrack = allEntries.filter((e) => state.completedLessons.includes(e.lesson.id)).length;
    const trackProgressPct = totalLessons ? Math.round((completedInTrack / totalLessons) * 100) : 0;
    const suggested = track ? getSuggestedLessonForTrack(track) : null;
    const hasStartedTrack = completedInTrack > 0 || allEntries.some((e) => Boolean(state.lessonProgress[e.lesson.id]));

    const todayXp = getTodayXp();
    const dailyGoal = (state.settings && state.settings.dailyGoalXp) || 60;
    const dailyPct = Math.min(100, Math.round((todayXp / dailyGoal) * 100));
    const ringRadius = 21;
    const ringCirc = 2 * Math.PI * ringRadius;
    const ringOffset = ringCirc - (dailyPct / 100) * ringCirc;

    const hr = new Date().getHours();
    const greeting = hr < 5
      ? 'Late-night focus'
      : hr < 12
      ? 'Good morning'
      : hr < 17
      ? 'Good afternoon'
      : 'Good evening';

    const userName = getUserName();
    const dailyPhrase = getDailyPhraseForTrack(track);
    const dailyPhraseSaved = isPhraseSaved('daily_' + dailyPhrase.phrase.slice(0, 24));

    const sparkIdx = (window.__vashaHomeSparkIdx || 0) % HOME_SPARKS.length;
    const spark = HOME_SPARKS[sparkIdx];
    const sparkChoice = typeof window.__vashaHomeSparkChoice === 'number' ? window.__vashaHomeSparkChoice : null;
    const sparkAnswered = sparkChoice !== null;
    const sparkRight = sparkAnswered && sparkChoice === spark.answerIdx;

    const typingBest = (state.practiceStats && state.practiceStats.typingBestWpm) || 0;
    const speakingBest = (state.practiceStats && state.practiceStats.speakingBestAccuracy) || 0;
    const quests = ensureTodayQuests();
    const q1Done = quests.lessons >= 1;
    const q2Done = quests.practice >= 1;
    const q3Done = quests.saved >= 2;
    const allQuestsDone = q1Done && q2Done && q3Done;
    const mistakesList = Array.isArray(state.mistakes) ? state.mistakes : [];
    const activeMistake = mistakesList.length ? mistakesList[0] : null;
    const sk = state.skillXp || { fixer: 0, tone: 0, speaking: 0, listening: 0, typing: 0 };
    const maxSkill = Math.max(40, sk.fixer, sk.tone, sk.speaking, sk.listening, sk.typing);

    mainEl.innerHTML = `
      <div class="view-enter space-y-5 pb-8">
        <!-- Cheerful Welcome & Daily Momentum Hero -->
        <section class="dock-card stagger-in overflow-hidden p-5 sm:p-7">
          <div class="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div class="min-w-0 space-y-2">
              <div class="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold accent-text">
                ${ICONS.spark}
                <span>${escapeHtml(greeting)}${userName ? ', ' + escapeHtml(userName) : ''}</span>
              </div>
              <h1 class="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl ${getUiLang() === 'bn' ? 'font-bangla' : ''}">
                ${todayXp >= dailyGoal ? escapeHtml(t('heroGoalHit')) : escapeHtml(t('heroReady'))}
              </h1>
              <p class="text-sm text-muted ${getUiLang() === 'bn' ? 'font-bangla' : ''}">
                ${getUiLang() === 'bn'
                  ? (todayXp >= dailyGoal
                    ? `আজ আপনি ${todayXp} XP অর্জন করেছেন। একটি চটজলদি কুইজ বা পাঠ দিয়ে এগিয়ে যান।`
                    : `আজকের ${dailyGoal} XP লক্ষ্যে পৌঁছাতে আরও ${Math.max(0, dailyGoal - todayXp)} XP বাকি।`)
                  : (todayXp >= dailyGoal
                    ? `You earned ${todayXp} XP today. Try a quick spark or explore another lesson.`
                    : `${Math.max(0, dailyGoal - todayXp)} XP left to reach your ${dailyGoal} XP daily goal.`)}
              </p>

              ${
                !userName
                  ? `
                    <form id="quick-name-form" class="mt-2 flex max-w-xs items-center gap-2 rounded-xl border border-line bg-paper p-1.5">
                      <input type="text" id="quick-name-input" maxlength="32" placeholder="${getUiLang() === 'bn' ? 'আপনার নাম লিখুন...' : 'Your name (e.g., Rafi)...'}" class="min-w-0 flex-1 bg-transparent px-2 py-1 text-xs text-ink focus:outline-none">
                      <button type="submit" class="rounded-lg bg-ink px-2.5 py-1 text-[11px] font-semibold text-white transition hover:opacity-90">${escapeHtml(t('save'))}</button>
                    </form>
                  `
                  : ''
              }

              <div class="flex flex-wrap items-center gap-2.5 pt-1">
                ${
                  suggested
                    ? `
                      <button type="button" data-open-lesson="${escapeHtml(suggested.lesson.id)}" class="btn-primary px-5 py-2.5 text-sm">
                        <span>${escapeHtml(hasStartedTrack ? t('continueLesson') : t('startLearning'))}</span>
                        ${ICONS.arrowRight}
                      </button>
                    `
                    : ''
                }
                <button type="button" data-nav="roadmap" class="btn-secondary px-4 py-2.5 text-sm">
                  <span>${escapeHtml(t('allCourses'))}</span>
                </button>
              </div>
            </div>

            <!-- Lively Daily Progress Ring -->
            <div class="flex items-center gap-4 self-start rounded-2xl border border-line bg-paper px-4 py-3 md:self-center">
              <div class="relative flex h-16 w-16 shrink-0 items-center justify-center" title="${todayXp} / ${dailyGoal} XP today">
                <svg class="h-16 w-16 -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
                  <circle class="daily-ring-track" cx="26" cy="26" r="${ringRadius}" fill="none" stroke-width="4.5"/>
                  <circle class="daily-ring-fill" cx="26" cy="26" r="${ringRadius}" fill="none" stroke-width="4.5" stroke-linecap="round"
                    stroke-dasharray="${ringCirc.toFixed(2)}" stroke-dashoffset="${ringOffset.toFixed(2)}"/>
                </svg>
                <span class="font-display absolute text-xs font-bold text-ink tabular-nums">${dailyPct}%</span>
              </div>
              <div class="text-xs">
                <p class="font-display font-bold text-ink tabular-nums">${todayXp} / ${dailyGoal} XP</p>
                <p class="text-muted">${escapeHtml(t('todaysGoal'))}</p>
                <p class="mt-0.5 font-semibold accent-text tabular-nums">${state.streak || 0} ${escapeHtml(t('dayStreak'))}</p>
              </div>
            </div>
          </div>
        </section>

        <!-- Lively Quick Spark + Daily Phrase -->
        <section class="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <!-- Fun 1-Tap Quick Spark Quiz -->
          <div class="dock-card stagger-in flex flex-col justify-between p-5 lg:col-span-6" style="animation-delay: 40ms">
            <div>
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold accent-text">
                  ${ICONS.zap}
                  <span>${escapeHtml(t('quickSpark'))} · ${escapeHtml(spark.tag)}</span>
                </span>
                <button type="button" id="home-next-spark-btn" class="text-xs font-semibold text-muted transition hover:text-ink">${escapeHtml(t('nextArrow'))}</button>
              </div>
              <p class="font-display mt-3 text-base font-semibold text-ink">${escapeHtml(spark.prompt)}</p>
              <div class="mt-3 space-y-2">
                ${spark.options.map((opt, idx) => {
                  let cls = 'border-line bg-paper text-ink hover:border-[var(--accent-border)]';
                  if (sparkAnswered) {
                    if (idx === spark.answerIdx) cls = 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold';
                    else if (idx === sparkChoice) cls = 'border-red-300 bg-red-50 text-red-900';
                  }
                  return `
                    <button type="button" data-home-spark="${idx}" ${sparkAnswered ? 'disabled' : ''} class="w-full rounded-xl border px-3.5 py-2.5 text-left text-xs transition sm:text-sm ${cls}">
                      ${escapeHtml(opt)}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
            ${
              sparkAnswered
                ? `
                  <div class="mt-3 rounded-xl border p-3 text-xs ${sparkRight ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'}">
                    <p class="font-semibold">${sparkRight ? 'Spot on! (+5 XP)' : 'Good try!'}</p>
                    <p class="mt-0.5">${escapeHtml(spark.note)}</p>
                  </div>
                `
                : ''
            }
          </div>

          <!-- Interactive Daily Phrase Pulse -->
          <div class="dock-card stagger-in flex flex-col justify-between p-5 lg:col-span-6" style="animation-delay: 80ms">
            <div>
              <div class="flex items-start justify-between gap-2">
                <span class="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold accent-text">
                  ${ICONS.spark}
                  <span>${escapeHtml(t('dailyPhrase'))}</span>
                </span>
                <button type="button" id="shuffle-daily-phrase-btn" class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-stone-300 hover:text-ink" title="Next phrase" aria-label="Next phrase">
                  ${ICONS.refresh}
                </button>
              </div>
              <p class="font-display mt-3 text-lg font-semibold leading-snug text-ink">
                “${escapeHtml(dailyPhrase.phrase)}”
              </p>
              ${dailyPhrase.meaningBn ? `<p class="font-bangla mt-1.5 text-sm text-muted">${escapeHtml(dailyPhrase.meaningBn)}</p>` : ''}
              ${dailyPhrase.tip ? `<p class="mt-2 text-xs text-muted">${escapeHtml(dailyPhrase.tip)}</p>` : ''}
            </div>

            <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <button type="button" data-speak-text="${escapeHtml(dailyPhrase.phrase)}" class="btn-secondary px-3 py-1.5 text-xs">
                ${ICONS.speaker}
                <span>${escapeHtml(t('listen'))}</span>
              </button>
              <button type="button" id="daily-say-it-btn" data-say-phrase="${escapeHtml(dailyPhrase.phrase)}" class="btn-secondary px-3 py-1.5 text-xs">
                ${ICONS.mic}
                <span>${escapeHtml(t('speak'))}</span>
              </button>
              <button type="button" id="daily-save-btn" class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-medium text-muted transition hover:text-ink">
                ${dailyPhraseSaved ? ICONS.bookmarkFilled : ICONS.bookmark}
                <span>${escapeHtml(dailyPhraseSaved ? t('saved') : t('save'))}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- Clean 6-Tile Studio Shortcuts -->
        <section class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <button type="button" data-nav="roadmap" class="dock-card group p-4 text-left transition hover:border-[var(--accent-border)]">
            <div class="flex items-center justify-between">
              <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] accent-text">${ICONS.book}</span>
              <span class="text-xs font-semibold accent-text tabular-nums">${trackProgressPct}%</span>
            </div>
            <h2 class="font-display mt-3 text-sm font-bold text-ink group-hover:text-[var(--accent)] sm:text-base">${escapeHtml(t('coursesTitle'))}</h2>
            <p class="mt-0.5 text-xs text-muted">${track ? escapeHtml(track.name) + ' · ' + completedInTrack + '/' + totalLessons : 'Browse all tracks'}</p>
          </button>

          <button type="button" data-nav="practice" class="dock-card group p-4 text-left transition hover:border-[var(--accent-border)]">
            <div class="flex items-center justify-between">
              <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] accent-text">${ICONS.mic}</span>
              <span class="text-xs font-semibold text-muted tabular-nums">${typingBest ? typingBest + ' WPM' : speakingBest ? speakingBest + '%' : '6 modes'}</span>
            </div>
            <h2 class="font-display mt-3 text-sm font-bold text-ink group-hover:text-[var(--accent)] sm:text-base">${escapeHtml(t('practiceTitle'))}</h2>
            <p class="mt-0.5 text-xs text-muted">${escapeHtml(t('practiceSub'))}</p>
          </button>

          <button type="button" id="home-open-grammar-btn" class="dock-card group p-4 text-left transition hover:border-[var(--accent-border)]">
            <div class="flex items-center justify-between">
              <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] accent-text">${ICONS.pen}</span>
              <span class="text-xs font-semibold accent-text">${getUiLang() === 'bn' ? 'চেকার' : 'AI + Fix'}</span>
            </div>
            <h2 class="font-display mt-3 text-sm font-bold text-ink group-hover:text-[var(--accent)] sm:text-base">${getUiLang() === 'bn' ? 'গ্রামার ও বট চেকার' : 'Grammar & Bot Check'}</h2>
            <p class="mt-0.5 text-xs text-muted">${getUiLang() === 'bn' ? 'ভুল সংশোধন ও AI টোন স্কোর' : 'Fix errors & check AI/bot tone'}</p>
          </button>

          <button type="button" id="home-open-translator-btn" class="dock-card group p-4 text-left transition hover:border-[var(--accent-border)]">
            <div class="flex items-center justify-between">
              <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] accent-text">${ICONS.globe || ICONS.spark}</span>
              <span class="text-xs font-semibold accent-text">EN ↔ BN</span>
            </div>
            <h2 class="font-display mt-3 text-sm font-bold text-ink group-hover:text-[var(--accent)] sm:text-base">${getUiLang() === 'bn' ? 'অটো অনুবাদক' : 'Auto Translator'}</h2>
            <p class="mt-0.5 text-xs text-muted">${getUiLang() === 'bn' ? 'ইংরেজি ↔ বাংলা তাৎক্ষণিক অনুবাদ' : 'Instant English ↔ Bangla'}</p>
          </button>

          <button type="button" data-nav="games" class="dock-card group p-4 text-left transition hover:border-[var(--accent-border)]">
            <div class="flex items-center justify-between">
              <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] accent-text">${ICONS.spark}</span>
              <span class="text-xs font-semibold accent-text">10</span>
            </div>
            <h2 class="font-display mt-3 text-sm font-bold text-ink group-hover:text-[var(--accent)] sm:text-base">${escapeHtml(t('gamesTitle'))}</h2>
            <p class="mt-0.5 text-xs text-muted">${escapeHtml(t('gamesSub'))}</p>
          </button>

          <button type="button" data-nav="dictionary" class="dock-card group p-4 text-left transition hover:border-[var(--accent-border)]">
            <div class="flex items-center justify-between">
              <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] accent-text">${ICONS.search}</span>
              <span class="text-xs font-semibold text-muted">EN ↔ BN</span>
            </div>
            <h2 class="font-display mt-3 text-sm font-bold text-ink group-hover:text-[var(--accent)] sm:text-base">${escapeHtml(t('dictTitle'))}</h2>
            <p class="mt-0.5 text-xs text-muted">${escapeHtml(t('dictSub'))}</p>
          </button>
        </section>

        <!-- Daily Mini-Quests, Streak Freeze & Skill Balance -->
        <section class="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <!-- Daily Mini-Quests + Streak Freeze -->
          <div class="dock-card p-5 lg:col-span-6 space-y-3.5">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h2 class="font-display text-base font-bold text-ink">${getUiLang() === 'bn' ? 'আজকের ৩টি লক্ষ্য' : 'Daily Mini-Quests'}</h2>
                <p class="text-xs text-muted">${getUiLang() === 'bn' ? 'সবগুলো পূরণ করলে +২৫ XP বোনাস' : 'Complete all 3 for a +25 XP bonus'}</p>
              </div>
              <span class="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold accent-text" title="Protects your streak if you miss 1 day (earned every 5-day streak)">
                ${ICONS.checkCircle}
                <span>${state.streakFreezes || 0} ${getUiLang() === 'bn' ? 'স্ট্রীক শিল্ড' : 'Streak Freeze'}</span>
              </span>
            </div>
            <div class="space-y-2 text-xs">
              <div class="flex items-center justify-between rounded-xl border border-line bg-paper px-3 py-2 ${q1Done ? 'border-emerald-200 bg-emerald-50/70' : ''}">
                <span class="font-medium text-ink">${getUiLang() === 'bn' ? '১টি পাঠ সম্পন্ন করুন' : 'Complete 1 lesson'}</span>
                <span class="font-semibold tabular-nums ${q1Done ? 'text-emerald-700' : 'text-muted'}">${Math.min(1, quests.lessons)}/1</span>
              </div>
              <div class="flex items-center justify-between rounded-xl border border-line bg-paper px-3 py-2 ${q2Done ? 'border-emerald-200 bg-emerald-50/70' : ''}">
                <span class="font-medium text-ink">${getUiLang() === 'bn' ? '১টি প্র্যাকটিস বা গেম খেলুন' : 'Finish 1 practice or game'}</span>
                <span class="font-semibold tabular-nums ${q2Done ? 'text-emerald-700' : 'text-muted'}">${Math.min(1, quests.practice)}/1</span>
              </div>
              <div class="flex items-center justify-between rounded-xl border border-line bg-paper px-3 py-2 ${q3Done ? 'border-emerald-200 bg-emerald-50/70' : ''}">
                <span class="font-medium text-ink">${getUiLang() === 'bn' ? '২টি নতুন বাক্য সেভ করুন' : 'Save 2 useful phrases'}</span>
                <span class="font-semibold tabular-nums ${q3Done ? 'text-emerald-700' : 'text-muted'}">${Math.min(2, quests.saved)}/2</span>
              </div>
            </div>
            ${
              allQuestsDone && !quests.claimed
                ? `<button type="button" id="claim-quests-btn" class="btn-primary w-full py-2 text-xs">${getUiLang() === 'bn' ? 'বোনাস +২৫ XP সংগ্রহ করুন' : 'Claim +25 Bonus XP'}</button>`
                : quests.claimed
                ? `<p class="text-center text-xs font-semibold accent-text">${getUiLang() === 'bn' ? 'আজকের বোনাস সংগৃহীত!' : 'Today’s +25 XP bonus claimed!'}</p>`
                : ''
            }
          </div>

          <!-- Skill Balance & Shareable Progress Card -->
          <div class="dock-card flex flex-col justify-between p-5 lg:col-span-6 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h2 class="font-display text-base font-bold text-ink">${getUiLang() === 'bn' ? 'দক্ষতার ভারসাম্য' : 'Skill Mastery'}</h2>
                <p class="text-xs text-muted">${getUiLang() === 'bn' ? 'পাঁচটি দক্ষতায় আপনার অগ্রগতি' : 'Balanced growth across 5 core skills'}</p>
              </div>
              <button type="button" id="share-progress-card-btn" class="btn-secondary px-3 py-1.5 text-xs">
                ${ICONS.download}
                <span>${getUiLang() === 'bn' ? 'কার্ড ডাউনলোড' : 'Share Card'}</span>
              </button>
            </div>
            <div class="space-y-2 text-xs">
              ${[
                ['Fixer / Grammar', sk.fixer],
                ['Tone & Nuance', sk.tone],
                ['Speaking', sk.speaking],
                ['Listening', sk.listening],
                ['Typing', sk.typing]
              ].map(([lbl, val]) => {
                const pct = Math.min(100, Math.round((val / maxSkill) * 100));
                return `
                  <div class="space-y-1">
                    <div class="flex justify-between text-[11px] font-medium">
                      <span class="text-ink">${lbl}</span>
                      <span class="text-muted tabular-nums">${val} XP</span>
                    </div>
                    <div class="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                      <div class="accent-progress-fill h-full rounded-full" style="width: ${pct}%"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </section>

        ${
          activeMistake
            ? `
              <!-- Weak Spots Mistake Review Card -->
              <section class="dock-card border-amber-200 p-5 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                    ${ICONS.lightbulb}
                    <span>${getUiLang() === 'bn' ? `ভুল সংশোধন (${mistakesList.length}টি বাকি)` : `Weak Spots Review (${mistakesList.length} queued)`}</span>
                  </span>
                  <span class="text-[11px] text-muted">${getUiLang() === 'bn' ? 'সঠিক উত্তর দিলে তালিকা থেকে সরে যাবে' : 'Get it right twice to clear'}</span>
                </div>
                <p class="font-display text-sm font-semibold text-ink">${escapeHtml(activeMistake.prompt)}</p>
                ${activeMistake.banglish ? `<p class="text-xs text-muted line-through">“${escapeHtml(activeMistake.banglish)}”</p>` : ''}
                <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button type="button" data-mistake-pick="correct" class="rounded-xl border border-line bg-paper px-3.5 py-2.5 text-left text-xs font-medium text-ink transition hover:border-[var(--accent-border)]">${escapeHtml(activeMistake.correct)}</button>
                  <button type="button" data-mistake-pick="wrong" class="rounded-xl border border-line bg-paper px-3.5 py-2.5 text-left text-xs font-medium text-muted transition hover:border-amber-300">${escapeHtml(activeMistake.banglish || 'Keep it as it was')}</button>
                </div>
              </section>
            `
            : ''
        }
      </div>
    `;

    bindHomeEvents(dailyPhrase, track);
  }

  function bindHomeEvents(dailyPhrase, track) {
    const openGrammarBtn = document.getElementById('home-open-grammar-btn');
    if (openGrammarBtn) {
      openGrammarBtn.addEventListener('click', () => {
        playSound('nav');
        state.activePracticeTab = 'grammar';
        state.activeView = 'practice';
        state.scrollY = 0;
        saveState({ keepScroll: true });
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const openTranslatorBtn = document.getElementById('home-open-translator-btn');
    if (openTranslatorBtn) {
      openTranslatorBtn.addEventListener('click', () => {
        playSound('nav');
        state.activePracticeTab = 'translator';
        state.activeView = 'practice';
        state.scrollY = 0;
        saveState({ keepScroll: true });
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const quickNameForm = document.getElementById('quick-name-form');
    const quickNameInput = document.getElementById('quick-name-input');
    if (quickNameForm && quickNameInput) {
      quickNameForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = quickNameInput.value.trim().slice(0, 32);
        if (!val) return;
        if (!state.userProfile) state.userProfile = { name: '', goals: [] };
        state.userProfile.name = val;
        playSound('correct');
        saveState({ keepScroll: true });
        render({ scrollToTop: false });
        showToast('Welcome, ' + val + '!');
      });
    }

    mainEl.querySelectorAll('[data-home-spark]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof window.__vashaHomeSparkChoice === 'number') return;
        const chosen = Number(btn.dataset.homeSpark);
        const sparkIdx = (window.__vashaHomeSparkIdx || 0) % HOME_SPARKS.length;
        const spark = HOME_SPARKS[sparkIdx];
        window.__vashaHomeSparkChoice = chosen;
        if (chosen === spark.answerIdx) {
          bumpDailyQuest('practice');
          awardXp(5, btn, false);
          saveState({ keepScroll: true });
        } else {
          recordMistake({
            id: `spark-${sparkIdx}`,
            prompt: spark.prompt,
            banglish: spark.options[chosen] || '',
            correct: spark.options[spark.answerIdx] || '',
            why: spark.note,
            whyBn: ''
          });
          saveState({ keepScroll: true });
          triggerWrongVisual(btn);
          playSound('wrong');
        }
        render({ scrollToTop: false });
      });
    });

    const nextSparkBtn = document.getElementById('home-next-spark-btn');
    if (nextSparkBtn) {
      nextSparkBtn.addEventListener('click', () => {
        playSound('tap');
        window.__vashaHomeSparkIdx = ((window.__vashaHomeSparkIdx || 0) + 1) % HOME_SPARKS.length;
        window.__vashaHomeSparkChoice = null;
        render({ scrollToTop: false });
      });
    }

    mainEl.querySelectorAll('[data-speak-text]').forEach((btn) => {
      btn.addEventListener('click', () => speakText(btn.dataset.speakText, btn));
    });

    const shuffleBtn = document.getElementById('shuffle-daily-phrase-btn');
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', () => {
        playSound('tap');
        window.__vashaPhraseOffset = (window.__vashaPhraseOffset || 0) + 1;
        render({ scrollToTop: false });
      });
    }

    const sayItBtn = document.getElementById('daily-say-it-btn');
    if (sayItBtn) {
      sayItBtn.addEventListener('click', () => {
        playSound('tap');
        stopSpeaking();
        window.__vashaSpeakingPrompt = sayItBtn.dataset.sayPhrase || '';
        state.activePracticeTab = 'speaking';
        state.activeView = 'practice';
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const saveDailyBtn = document.getElementById('daily-save-btn');
    if (saveDailyBtn && dailyPhrase) {
      saveDailyBtn.addEventListener('click', () => {
        const phraseId = 'daily_' + dailyPhrase.phrase.slice(0, 24);
        const wasSaved = isPhraseSaved(phraseId);
        toggleSavedPhrase({
          id: phraseId,
          english: dailyPhrase.phrase,
          bangla: dailyPhrase.meaningBn || '',
          trackId: track ? track.id : 'beginner',
          trackName: track ? track.name : 'Beginner',
          unitLabel: dailyPhrase.unitLabel,
          sourceType: 'Daily Phrase',
          tag: 'Daily Warm-Up'
        });
        if (!wasSaved) bumpDailyQuest('saved');
        saveState({ keepScroll: true });
        render({ scrollToTop: false });
      });
    }

    mainEl.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.nav;
        stopSpeaking();
        cleanupPracticeTimers();
        state.activeView = target;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    });

    mainEl.querySelectorAll('[data-open-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => openLesson(btn.dataset.openLesson));
    });

    const claimQuestsBtn = document.getElementById('claim-quests-btn');
    if (claimQuestsBtn) {
      claimQuestsBtn.addEventListener('click', () => {
        const q = ensureTodayQuests();
        if (q.claimed) return;
        q.claimed = true;
        awardXp(25, claimQuestsBtn, true);
        saveState({ keepScroll: true });
        render({ scrollToTop: false });
      });
    }

    const shareCardBtn = document.getElementById('share-progress-card-btn');
    if (shareCardBtn) {
      shareCardBtn.addEventListener('click', () => {
        downloadProgressCardPng();
      });
    }

    mainEl.querySelectorAll('[data-mistake-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!Array.isArray(state.mistakes) || !state.mistakes.length) return;
        const top = state.mistakes[0];
        if (btn.dataset.mistakePick === 'correct') {
          top.streak = (top.streak || 0) + 1;
          if (top.streak >= 2) {
            state.mistakes.shift();
            showToast(getUiLang() === 'bn' ? 'দারুণ! ভুলটি স্থায়ীভাবে ঠিক হয়েছে (+১০ XP)।' : 'Mastered & cleared from Weak Spots! (+10 XP)');
          } else {
            // Move to back for 1 more check later
            state.mistakes.push(state.mistakes.shift());
            showToast(getUiLang() === 'bn' ? 'সঠিক! আর একবার ঠিক করলেই তালিকা থেকে সরবে।' : 'Nice! One more right answer to clear it.');
          }
          awardXp(10, btn, false);
        } else {
          top.streak = 0;
          triggerWrongVisual(btn);
          playSound('wrong');
          showToast(top.why || 'Check the natural upgrade and try again.');
        }
        saveState({ keepScroll: true });
        render({ scrollToTop: false });
      });
    });
  }

  function downloadProgressCardPng() {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 880;
      canvas.height = 460;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FAF9F7';
      ctx.fillRect(0, 0, 880, 460);

      ctx.strokeStyle = '#E7E5E4';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, 832, 412);

      ctx.fillStyle = '#047857';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.fillText('VASHA DOCK · PROGRESS CARD', 56, 76);

      const uName = getUserName() || 'English Learner';
      ctx.fillStyle = '#1C1917';
      ctx.font = 'bold 38px "Space Grotesk", sans-serif';
      ctx.fillText(uName, 56, 128);

      ctx.fillStyle = '#57534E';
      ctx.font = '20px Inter, sans-serif';
      ctx.fillText(`${state.completedLessons.length} Lessons Completed  ·  ${state.xp} Total XP  ·  ${state.streak || 0} Day Streak`, 56, 168);

      const sk = state.skillXp || { fixer: 0, tone: 0, speaking: 0, listening: 0, typing: 0 };
      const rows = [
        ['Fixer & Grammar', sk.fixer],
        ['Tone & Nuance', sk.tone],
        ['Speaking Mic', sk.speaking],
        ['Listening Lab', sk.listening],
        ['Typing Speed', sk.typing]
      ];
      const maxVal = Math.max(50, ...rows.map((r) => r[1]));
      rows.forEach(([lbl, val], idx) => {
        const y = 225 + idx * 40;
        ctx.fillStyle = '#1C1917';
        ctx.font = '600 16px Inter, sans-serif';
        ctx.fillText(lbl, 56, y);
        ctx.fillStyle = '#E7E5E4';
        ctx.fillRect(250, y - 14, 500, 14);
        ctx.fillStyle = '#047857';
        ctx.fillRect(250, y - 14, Math.max(12, Math.round((val / maxVal) * 500)), 14);
        ctx.fillStyle = '#57534E';
        ctx.fillText(val + ' XP', 766, y);
      });

      const link = document.createElement('a');
      link.download = 'vasha-dock-progress.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      playSound('save');
      showToast(getUiLang() === 'bn' ? 'প্রগ্রেস কার্ড ডাউনলোড হয়েছে!' : 'Progress card downloaded!');
    } catch (err) {
      showToast('Could not generate card on this browser.');
    }
  }

  // ---------------------------------------------------------------------------
  // VIEW 1: Track Switcher & Chapter / Unit Roadmap (Courses Page)
  // ---------------------------------------------------------------------------
  function renderRoadmapView() {
    const track = getActiveRoadmapTrack();
    if (!track) return;

    const allEntries = getTrackLessons(track);
    const totalLessons = allEntries.length || Number(track.totalLessons) || 0;
    const completedInTrack = allEntries.filter((e) => state.completedLessons.includes(e.lesson.id)).length;
    const trackProgressPct = totalLessons ? Math.round((completedInTrack / totalLessons) * 100) : 0;
    const totalMinutes = allEntries.length
      ? allEntries.reduce((sum, e) => sum + getLessonMinutes(e.lesson), 0)
      : (Number(track.estimatedHours) || 20) * 60;
    const completedMinutes = allEntries
      .filter((e) => state.completedLessons.includes(e.lesson.id))
      .reduce((sum, e) => sum + getLessonMinutes(e.lesson), 0);
    const suggested = getSuggestedLessonForTrack(track);
    const hasStartedTrack = completedInTrack > 0 || allEntries.some((e) => Boolean(state.lessonProgress[e.lesson.id]));

    const isBlueprintMode = Boolean(track.isBlueprintTrack);
    const tabSource = isBlueprintMode && blueprintsBank && Array.isArray(blueprintsBank.levels)
      ? blueprintsBank.levels
      : curriculum.tracks;

    const LEVEL_UI_META = {
      beginner: {
        badgeEn: 'Level 1',
        badgeBn: 'ধাপ ১',
        nameBn: 'বিগিনার',
        tagEn: 'Foundations & Bangla Bridge',
        tagBn: 'মৌলিক ভিত্তি ও বাংলা সহায়তা'
      },
      intermediate: {
        badgeEn: 'Level 2',
        badgeBn: 'ধাপ ২',
        nameBn: 'ইন্টারমিডিয়েট',
        tagEn: 'Fluency & Nuance',
        tagBn: 'সাবলীলতা ও যুক্তি'
      },
      professional: {
        badgeEn: 'Level 3',
        badgeBn: 'ধাপ ৩',
        nameBn: 'এক্সপার্ট',
        tagEn: 'Executive Mastery',
        tagBn: 'উচ্চতর ও পেশাদার দক্ষতা'
      },
      ielts: {
        badgeEn: 'IELTS',
        badgeBn: 'IELTS',
        nameBn: 'IELTS প্রো',
        tagEn: 'Band 7.5–8.5 Prep',
        tagBn: 'ব্যান্ড ৭.৫-৮.৫ প্রস্তুতি'
      }
    };

    const isBnUi = getUiLang() === 'bn';

    const trackTabsHtml = tabSource
      .map((t) => {
        const isSelected = t.id === track.id;
        const hrs = isBlueprintMode ? 20 : Math.round((getTrackLessons(t).reduce((s, e) => s + getLessonMinutes(e.lesson), 0) || (Number(t.estimatedHours) || 1) * 60) / 60 * 10) / 10;
        const meta = LEVEL_UI_META[t.id] || LEVEL_UI_META.beginner;
        const badgeText = isBnUi ? meta.badgeBn : meta.badgeEn;
        const titleText = isBnUi ? meta.nameBn : t.name;
        const subText = isBnUi ? meta.tagBn : meta.tagEn;
        const hrsText = isBnUi ? `${hrs || 1} ঘণ্টা` : `${hrs || 1} hrs`;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${isSelected}"
            data-track-tab="${escapeHtml(t.id)}"
            class="track-tab flex flex-col items-start justify-between gap-1 rounded-xl border-2 px-3 py-2.5 text-left transition sm:px-4 sm:py-3 ${
              isSelected
                ? 'border-[var(--accent)] bg-white text-ink shadow-sm'
                : 'border-transparent bg-transparent text-muted hover:bg-white/50 hover:text-ink'
            }"
          >
            <div class="flex w-full items-center justify-between gap-1.5">
              <span class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                isSelected ? 'bg-[var(--accent-soft)] accent-text' : 'bg-stone-200/70 text-stone-600'
              }">
                <span class="h-1.5 w-1.5 rounded-full dot-${escapeHtml(t.id)}" aria-hidden="true"></span>
                <span>${escapeHtml(badgeText)}</span>
              </span>
              <span class="hidden text-[10px] font-semibold text-muted sm:inline tabular-nums">${escapeHtml(hrsText)}</span>
            </div>
            <span class="font-display mt-0.5 text-xs font-bold tracking-tight sm:text-base ${isSelected ? 'text-ink' : 'text-stone-600'}">${escapeHtml(titleText)}</span>
            <span class="hidden line-clamp-1 text-[11px] text-muted sm:block">${escapeHtml(subText)}</span>
          </button>
        `;
      })
      .join('');

    const defaultExpandedId = (suggested && suggested.unit && suggested.unit.id) || (track.units[0] && track.units[0].id);
    if (!expandedUnitId || !track.units.some((u) => u.id === expandedUnitId)) {
      expandedUnitId = defaultExpandedId;
    }

    const unitsHtml = (track.units || [])
      .map((unit) => {
        const unitTotal = unit.lessons.length;
        const unitDone = unit.lessons.filter((l) => state.completedLessons.includes(l.id)).length;
        const unitPct = unitTotal ? Math.round((unitDone / unitTotal) * 100) : 0;
        const unitMinutes = unit.lessons.reduce((sum, l) => sum + getLessonMinutes(l), 0);
        const unitInProgress = unitDone === 0 && unit.lessons.some((l) => Boolean(state.lessonProgress[l.id]));
        const isExpanded = expandedUnitId === unit.id;

        let statusBadge = '<span class="rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-medium text-muted">Not started</span>';
        if (unitDone === unitTotal && unitTotal > 0) {
          statusBadge = `<span class="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold accent-text">${ICONS.check}<span>Completed</span></span>`;
        } else if (unitDone > 0 || unitInProgress) {
          statusBadge = '<span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold accent-text">In progress</span>';
        }

        const lessonsHtml = isExpanded
          ? unit.lessons
              .map((lesson) => {
                const isDone = state.completedLessons.includes(lesson.id);
                const ratio = getLessonCompletionRatio(lesson.id);
                const isStarted = !isDone && ratio > 0;
                const ctaLabel = isDone ? t('reviewCta') : isStarted ? t('continueCta') : t('startCta');

                return `
                  <div class="flex flex-col justify-between gap-2.5 border-t border-line px-4 py-3.5 transition hover:bg-[#FCFBF9] sm:flex-row sm:items-center sm:px-6">
                    <div class="flex items-start gap-3">
                      <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        isDone
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : isStarted
                          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text'
                          : 'border-line bg-paper text-muted'
                      }" aria-hidden="true">
                        ${
                          isDone
                            ? '<svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
                            : `<span class="h-1.5 w-1.5 rounded-full ${isStarted ? 'accent-bg' : 'bg-stone-300'}"></span>`
                        }
                      </span>
                      <div class="min-w-0">
                        <h4 class="font-display text-sm font-semibold text-ink sm:text-[15px]">${escapeHtml(lesson.title)}</h4>
                        <p class="mt-0.5 line-clamp-1 text-xs text-muted sm:line-clamp-none sm:text-sm">${escapeHtml(lesson.goal)}</p>
                        <div class="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted">
                          <span class="inline-flex items-center gap-1">${ICONS.clock}${escapeHtml(getLessonDurationLabel(lesson))}</span>
                          <span class="tabular-nums font-medium accent-text">+${escapeHtml(lesson.xp)} XP</span>
                          ${isStarted ? `<span class="tabular-nums font-medium text-ink">${Math.round(ratio * 100)}%</span>` : ''}
                        </div>
                      </div>
                    </div>
                    <div class="pl-8 sm:pl-0 shrink-0">
                      <button type="button" data-open-lesson="${escapeHtml(lesson.id)}" class="${isDone || !suggested || suggested.lesson.id !== lesson.id ? 'btn-secondary' : 'btn-primary'} w-full px-3.5 py-2 text-xs sm:w-auto sm:text-sm">
                        <span>${ctaLabel}</span>
                        ${ICONS.arrowRight}
                      </button>
                    </div>
                  </div>
                `;
              })
              .join('')
          : '';

        const activeGoalObj = FOCUS_GOALS.find((g) => g.id === (state.activeFocusGoal || 'daily')) || FOCUS_GOALS[0];
        const matchedGoalLabels = [];
        if (activeGoalObj.unitIds && activeGoalObj.unitIds.includes(unit.id)) {
          matchedGoalLabels.push(getGoalLabel(activeGoalObj));
        }
        const isGoalMatch = matchedGoalLabels.length > 0;

        return `
          <article class="dock-card overflow-hidden ${isGoalMatch ? 'border-[var(--accent-border)]' : ''}">
            <div class="p-4 sm:p-6">
              <div role="button" tabindex="0" data-toggle-unit="${escapeHtml(unit.id)}" aria-expanded="${isExpanded}" class="flex cursor-pointer items-start justify-between gap-3 rounded-xl text-left transition hover:opacity-90">
                <div class="flex min-w-0 items-start gap-3 sm:gap-4">
                  <span class="font-display tabular-nums text-2xl font-bold leading-none ${unitDone > 0 || unitInProgress ? 'accent-text' : 'text-stone-300'} sm:text-3xl">${escapeHtml(unit.number)}</span>
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <h3 class="font-display text-base font-bold tracking-tight text-ink sm:text-lg">${escapeHtml(unit.title)}</h3>
                      ${matchedGoalLabels.slice(0, 1).map((lbl) => `<span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold accent-text">${escapeHtml(lbl)}</span>`).join('')}
                    </div>
                    ${
                      unit.titleBn && shouldShowBanglaDirectly(track)
                        ? `<p class="font-bangla text-xs font-medium accent-text sm:text-sm">${escapeHtml(unit.titleBn)}</p>`
                        : ''
                    }
                    <p class="mt-1 line-clamp-2 max-w-xl text-xs text-muted leading-relaxed sm:line-clamp-none sm:text-sm">${escapeHtml(unit.description)}</p>
                  </div>
                </div>
                <div class="hidden shrink-0 sm:block">${statusBadge}</div>
              </div>

              <!-- Unit Progress Bar & Expand Toggle -->
              <div class="mt-3.5 flex items-center gap-3">
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100">
                  <div class="accent-progress-fill h-full rounded-full" style="width: ${unitPct}%"></div>
                </div>
                <span class="tabular-nums text-[11px] font-medium text-muted shrink-0">${unitDone}/${unitTotal} · ${escapeHtml(formatHoursLabel(unitMinutes))}</span>
                <button type="button" data-toggle-unit="${escapeHtml(unit.id)}" class="rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-semibold text-ink transition hover:border-[var(--accent-border)]">${escapeHtml(isExpanded ? t('hideUnit') : t('openUnit'))}</button>
              </div>
            </div>
            <div>${lessonsHtml}</div>
          </article>
        `;
      })
      .join('');

    const userPossessive = getUserPossessive();

    mainEl.innerHTML = `
      <div class="view-enter space-y-4 pb-8 sm:space-y-5">
        <!-- Clean Category & Level Switcher -->
        <section class="space-y-2.5">
          <div id="roadmap-goals-strip" class="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
            ${FOCUS_GOALS.map((g) => {
              const isGoalActive = (state.activeFocusGoal || 'daily') === g.id;
              return `
                <button type="button" data-focus-goal="${g.id}" class="shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  isGoalActive
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text'
                    : 'border-line bg-white text-muted hover:text-ink'
                }">${escapeHtml(getGoalLabel(g))}</button>
              `;
            }).join('')}
          </div>

          <div role="tablist" aria-label="Choose learning track" class="grid gap-1 rounded-2xl border border-line bg-[#F3F1EC] p-1 ${isBlueprintMode ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}">
            ${trackTabsHtml}
          </div>
        </section>

        <!-- Active Book Progress Summary Card -->
        <section class="dock-card border-[var(--accent-border)] p-5 sm:p-6">
          <div class="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div class="max-w-2xl">
              <div class="flex flex-wrap items-center gap-2">
                <span class="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider accent-text">
                  <span class="h-2 w-2 rounded-full dot-${escapeHtml(track.id)}" aria-hidden="true"></span>
                  <span>${escapeHtml((LEVEL_UI_META[track.id] && (isBnUi ? LEVEL_UI_META[track.id].badgeBn + ' · ' + LEVEL_UI_META[track.id].nameBn : LEVEL_UI_META[track.id].badgeEn + ' · ' + track.name)) || track.name)}</span>
                </span>
                <span class="text-xs font-medium text-muted">${escapeHtml(track.pathName || track.bookTitle)}</span>
              </div>
              <h1 class="font-display mt-2 text-xl font-bold tracking-tight text-ink sm:text-2xl ${isBnUi ? 'font-bangla' : ''}">
                ${isBnUi
                  ? `${escapeHtml((LEVEL_UI_META[track.id] && LEVEL_UI_META[track.id].nameBn) || track.name)} ট্র্যাক — ${escapeHtml((LEVEL_UI_META[track.id] && LEVEL_UI_META[track.id].tagBn) || '')}`
                  : `${userPossessive ? escapeHtml(userPossessive) + ' ' : ''}${escapeHtml(track.name)} Track — ${escapeHtml((LEVEL_UI_META[track.id] && LEVEL_UI_META[track.id].tagEn) || '')}`}
              </h1>
              <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:line-clamp-none sm:text-sm ${isBnUi ? 'font-bangla' : ''}">
                ${isBnUi
                  ? `২০টি ইউনিট · ৪০০টি ৩-মিনিটের বাস্তব পাঠ (২০ ঘণ্টা)। প্রতিটি ধাপ শেষে আত্মবিশ্বাস বাড়বে।`
                  : escapeHtml(track.subtitle)}
              </p>
            </div>

            ${
              suggested
                ? `
                  <div class="shrink-0">
                    <button type="button" data-open-lesson="${escapeHtml(suggested.lesson.id)}" class="btn-primary w-full px-5 py-2.5 text-sm md:w-auto">
                      <span>${escapeHtml(completedInTrack === totalLessons && totalLessons > 0 ? t('reviewBook') : hasStartedTrack ? t('continueBook') : (getUiLang() === 'bn' ? 'বই ' + track.number + ' শুরু করুন' : 'Start Book ' + track.number))}</span>
                      ${ICONS.arrowRight}
                    </button>
                  </div>
                `
                : ''
            }
          </div>

          <div class="mt-4 border-t border-line pt-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
              <span class="text-ink tabular-nums">${completedInTrack} / ${totalLessons} ${getUiLang() === 'bn' ? 'টি পাঠ' : 'lessons'}</span>
              <span class="accent-text tabular-nums">${trackProgressPct}%</span>
            </div>
            <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
              <div class="accent-progress-fill h-full rounded-full" style="width: ${trackProgressPct}%"></div>
            </div>
          </div>
        </section>

        <!-- Chapter / Unit Roadmap -->
        <section class="space-y-3">
          <div class="flex items-center justify-between px-1">
            <h2 class="font-display text-base font-bold tracking-tight text-ink sm:text-lg">${escapeHtml(t('unitsHeading'))}</h2>
            <span class="text-xs text-muted tabular-nums">${(track.units || []).length} ${getUiLang() === 'bn' ? 'টি ইউনিট' : 'units'}</span>
          </div>
          <div class="space-y-3">${unitsHtml}</div>
        </section>
      </div>
    `;

    bindRoadmapEvents();
  }

  function bindRoadmapEvents() {
    const goalsStrip = document.getElementById('roadmap-goals-strip');
    if (goalsStrip) {
      if (typeof window.__vashaGoalStripScrollLeft === 'number') {
        goalsStrip.scrollLeft = window.__vashaGoalStripScrollLeft;
      } else {
        const activeBtn = goalsStrip.querySelector('[data-focus-goal="' + (state.activeFocusGoal || 'daily') + '"]');
        if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
          activeBtn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
        }
      }
      goalsStrip.addEventListener('scroll', () => {
        window.__vashaGoalStripScrollLeft = goalsStrip.scrollLeft;
      }, { passive: true });
    }

    mainEl.querySelectorAll('[data-focus-goal]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (goalsStrip) {
          window.__vashaGoalStripScrollLeft = goalsStrip.scrollLeft;
        }
        const goalId = btn.dataset.focusGoal || 'daily';
        const goalObj = FOCUS_GOALS.find((g) => g.id === goalId) || FOCUS_GOALS[0];
        playSound('nav');
        state.activeFocusGoal = goalObj.id;
        expandedUnitId = null;

        if (typingRuntime) {
          typingRuntime.packKey = goalObj.typingPack;
          typingRuntime.status = 'idle';
          typingRuntime.typed = '';
          typingRuntime.result = null;
        }
        if (speakingRuntime) {
          speakingRuntime.category = goalObj.speakingCat;
          speakingRuntime.promptIdx = 0;
          speakingRuntime.customTarget = '';
          speakingRuntime.result = null;
        }

        const nextTrack = ['beginner', 'intermediate', 'professional'].includes(goalObj.defaultTrack)
          ? goalObj.defaultTrack
          : 'beginner';

        if (VALID_TRACKS.includes(nextTrack) && nextTrack !== state.activeTrack) {
          stopSpeaking();
          state.activeTrack = nextTrack;
        }
        saveState({ keepScroll: true });
        try {
          await ensureTrackLoaded(state.activeTrack);

      if (state.activeLessonId && String(state.activeLessonId).startsWith('p-')) {
        const parts = String(state.activeLessonId).split('-');
        if (parts.length >= 3) {
          const lessonCat = parts[1];
          const lessonLvl = parts[2] === 'expert' ? 'professional' : parts[2];
          await ensurePathTrackLoaded(lessonCat, lessonLvl).catch(() => null);
        }
      }
        } catch (err) {
          console.warn('Could not load track for goal:', err);
        }
        render({ scrollToTop: false });
        showToast((getUiLang() === 'bn' ? 'নির্বাচিত পথ: ' : 'Path: ') + getGoalLabel(goalObj));
      });
    });

    mainEl.querySelectorAll('[data-toggle-unit]').forEach((el) => {
      const handleToggle = () => {
        const uid = el.dataset.toggleUnit;
        expandedUnitId = expandedUnitId === uid ? null : uid;
        playSound('tap');
        render({ scrollToTop: false });
      };
      el.addEventListener('click', handleToggle);
      if (el.tagName !== 'BUTTON') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle();
          }
        });
      }
    });

    mainEl.querySelectorAll('[data-track-tab]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextTrack = btn.dataset.trackTab;
        if (!VALID_TRACKS.includes(nextTrack) || nextTrack === state.activeTrack) return;
        stopSpeaking();
        state.activeTrack = nextTrack;
        state.activeView = 'roadmap';
        state.activeLessonId = null;
        saveState({ keepScroll: true });
        try {
          mainEl.innerHTML = `
            <div class="dock-card p-8 text-center">
              <p class="font-display text-base font-semibold text-ink">Opening Book…</p>
              <p class="mt-1 text-xs text-muted">Loading units and exercises.</p>
            </div>
          `;
          await ensureTrackLoaded(nextTrack);
          render({ scrollToTop: false });
        } catch (err) {
          console.error('Failed to load track:', err);
          showToast('Could not load this book offline yet.');
          render({ scrollToTop: false });
        }
      });
    });

    mainEl.querySelectorAll('[data-open-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openLesson(btn.dataset.openLesson);
      });
    });
  }

  function openLesson(lessonId) {
    const ctx = findLessonContext(lessonId);
    if (!ctx) return;
    stopSpeaking();
    state.activeTrack = ctx.track.id;
    state.activeUnitId = ctx.unit.id;
    state.activeLessonId = ctx.lesson.id;
    state.activeView = 'lesson';
    const lp = ensureLessonProgress(lessonId);
    const fixersCount = getLessonFixers(ctx.lesson).length;
    const answeredFixers = Object.keys(lp.fixerChoices || {}).length || (lp.fixerChoice ? 1 : 0);
    const hasShadow = Array.isArray(ctx.lesson.shadowing) && ctx.lesson.shadowing.length > 0;
    const hasChallenge = Boolean(ctx.lesson.challenge);
    // Pick the first unfinished step automatically when resuming
    if (state.completedLessons.includes(lessonId)) {
      state.activeStep = 0;
    } else if (answeredFixers < Math.max(1, fixersCount)) {
      state.activeStep = 0;
    } else if ((lp.toneVisitedMap['0'] || lp.toneVisited || []).length < 2) {
      state.activeStep = 1;
    } else if (!lp.scenarioDone) {
      state.activeStep = 2;
    } else if (hasShadow && lp.shadowedPhrases.length < 3) {
      state.activeStep = 3;
    } else if (hasChallenge && !lp.challengeModelSeen && countWords(lp.challengeDraft) < 15) {
      state.activeStep = 4;
    } else {
      state.activeStep = 0;
    }
    state.scrollY = 0;
    saveState();
    pushHistorySnapshot();
    render({ scrollToTop: true });
  }

  // ---------------------------------------------------------------------------
  // VIEW 2: Interactive Lesson Workspace (5 Engines + Summary)
  // ---------------------------------------------------------------------------
  function renderLessonView(ctx) {
    const { track, unit, lesson } = ctx;
    const lp = ensureLessonProgress(lesson.id);
    const isCompleted = state.completedLessons.includes(lesson.id);
    const fixersList = getLessonFixers(lesson);
    const tonesList = getLessonTones(lesson);
    const hasShadow = Array.isArray(lesson.shadowing) && lesson.shadowing.length > 0;
    const hasChallenge = Boolean(lesson.challenge);

    const answeredFixers = Object.keys(lp.fixerChoices || {}).length;
    let toneSetsDone = 0;
    for (let i = 0; i < tonesList.length; i += 1) {
      const v = (lp.toneVisitedMap && lp.toneVisitedMap[String(i)]) || (i === 0 ? lp.toneVisited : []);
      if (Array.isArray(v) && v.length >= 2) toneSetsDone += 1;
    }

    const steps = [
      { idx: 0, label: t('stepFixer'), icon: ICONS.edit, done: answeredFixers >= Math.max(1, fixersList.length) },
      { idx: 1, label: t('stepTone'), icon: ICONS.sliders, done: toneSetsDone >= Math.max(1, tonesList.length) },
      { idx: 2, label: t('stepDialogue'), icon: ICONS.chat, done: Boolean(lp.scenarioDone) }
    ];
    if (hasShadow) {
      steps.push({ idx: 3, label: t('stepShadow'), icon: ICONS.mic, done: lp.shadowedPhrases.length >= Math.min(3, lesson.shadowing.length) });
    }
    if (hasChallenge) {
      steps.push({ idx: 4, label: t('stepPractice'), icon: ICONS.pen, done: Boolean(lp.challengeModelSeen || countWords(lp.challengeDraft) >= 15) });
    }

    const stepTabsHtml = steps
      .map((step) => {
        const isCurrent = state.activeStep === step.idx;
        return `
          <button
            type="button"
            data-step-tab="${step.idx}"
            aria-current="${isCurrent ? 'step' : 'false'}"
            class="flex shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
              isCurrent
                ? 'border-[var(--accent-border)] bg-white text-ink shadow-sm'
                : 'border-transparent text-muted hover:text-ink'
            }"
          >
            <span class="${step.done ? 'accent-text' : ''}">${step.done ? ICONS.checkCircle : step.icon}</span>
            <span>${escapeHtml(step.label)}</span>
          </button>
        `;
      })
      .join('');

    let engineBodyHtml = '';
    if (state.activeStep === 0) {
      engineBodyHtml = renderFixerEngine(track, unit, lesson, lp);
    } else if (state.activeStep === 1) {
      engineBodyHtml = renderToneEngine(track, unit, lesson, lp);
    } else if (state.activeStep === 2) {
      engineBodyHtml = renderScenarioEngine(track, unit, lesson, lp);
    } else if (state.activeStep === 3 && hasShadow) {
      engineBodyHtml = renderShadowingEngine(track, unit, lesson, lp);
    } else if (state.activeStep === 4 && hasChallenge) {
      engineBodyHtml = renderChallengeEngine(track, unit, lesson, lp);
    } else {
      engineBodyHtml = renderLessonSummary(ctx);
    }

    mainEl.innerHTML = `
      <div class="view-enter mx-auto max-w-3xl xl:max-w-4xl space-y-5 pb-10">
        <!-- Lesson Top Bar -->
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <button type="button" id="back-to-roadmap-btn" class="back-btn-pill">
            ${ICONS.arrowLeft}
            <span>${escapeHtml(t('backToCourses'))}</span>
          </button>
          <div class="flex items-center gap-2 text-xs font-medium text-muted">
            <span class="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-0.5 tabular-nums">${ICONS.clock}${escapeHtml(lesson.duration)}</span>
            <span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-semibold accent-text">
              ${escapeHtml(track.name)} · ${getUiLang() === 'bn' ? 'ইউনিট' : 'Unit'} ${escapeHtml(unit.number)}
            </span>
            ${isCompleted ? `<span class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">${ICONS.check}${escapeHtml(t('doneBadge'))}</span>` : ''}
          </div>
        </div>

        <!-- Lesson Title & Step Bar -->
        <section class="space-y-4">
          <div>
            <h1 class="font-display text-2xl font-bold tracking-tight text-ink sm:text-[28px]">${escapeHtml(lesson.title)}</h1>
            <p class="mt-1 text-sm text-muted">${escapeHtml(lesson.goal)}</p>
            ${
              lesson.goalBn && shouldShowBanglaDirectly(track)
                ? `<p class="font-bangla mt-1 text-sm text-stone-600">${escapeHtml(lesson.goalBn)}</p>`
                : ''
            }
          </div>

          <div class="step-tab-scroll flex gap-1 rounded-2xl border border-line bg-[#F3F1EC] p-1" aria-label="Lesson exercises">
            ${stepTabsHtml}
          </div>
        </section>

        <!-- Active Exercise Engine -->
        <section id="lesson-engine-container">${engineBodyHtml}</section>
      </div>
    `;

    bindLessonChromeEvents(ctx);
    if (state.activeStep === 0) bindFixerEvents(ctx);
    if (state.activeStep === 1) bindToneEvents(ctx);
    if (state.activeStep === 2) bindScenarioEvents(ctx);
    if (state.activeStep === 3 && hasShadow) bindShadowingEvents(ctx);
    if (state.activeStep === 4 && hasChallenge) bindChallengeEvents(ctx);
    if (state.activeStep === 5) bindSummaryEvents(ctx);
  }

  function bindLessonChromeEvents(ctx) {
    const backBtn = document.getElementById('back-to-roadmap-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeView = 'roadmap';
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    mainEl.querySelectorAll('[data-step-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextStep = Number(btn.dataset.stepTab);
        if (!Number.isInteger(nextStep) || nextStep === state.activeStep) return;
        stopSpeaking();
        state.activeStep = nextStep;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    });

    // Save phrase button delegator inside lesson view
    bindBookmarkButtons(ctx);
  }

  function bindBookmarkButtons(ctx) {
    mainEl.querySelectorAll('[data-bookmark-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const payload = {
          id: btn.dataset.bookmarkId,
          english: btn.dataset.bookmarkEn || '',
          bangla: btn.dataset.bookmarkBn || '',
          trackId: btn.dataset.bookmarkTrack || (ctx ? ctx.track.id : state.activeTrack),
          trackName: btn.dataset.bookmarkTrackName || (ctx ? ctx.track.name : ''),
          unitLabel: btn.dataset.bookmarkUnit || (ctx ? 'Unit ' + ctx.unit.number : ''),
          sourceType: btn.dataset.bookmarkSource || 'Phrase',
          tag: btn.dataset.bookmarkTag || ''
        };
        toggleSavedPhrase(payload, btn);
      });
    });

    mainEl.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.dataset.speak || '';
        const rate = btn.dataset.speakRate ? Number(btn.dataset.speakRate) : undefined;
        speakText(text, btn, rate);
      });
    });
  }

  function toggleSavedPhrase(payload, btnEl) {
    const existingIdx = state.savedPhrases.findIndex((p) => p.id === payload.id);
    let saved = false;
    if (existingIdx !== -1) {
      state.savedPhrases.splice(existingIdx, 1);
      playSound('tap');
      showToast('Removed from Saved Phrases.');
    } else {
      state.savedPhrases.unshift({
        ...payload,
        savedAt: new Date().toISOString()
      });
      saved = true;
      bumpDailyQuest('saved');
      playSound('save');
      showToast('Saved to your notebook.');
    }
    saveState({ keepScroll: true });

    if (btnEl) {
      btnEl.classList.toggle('accent-soft', saved);
      btnEl.setAttribute('aria-pressed', saved ? 'true' : 'false');
      const iconSpan = btnEl.querySelector('.bookmark-icon');
      const labelSpan = btnEl.querySelector('.bookmark-label');
      if (iconSpan) iconSpan.innerHTML = saved ? ICONS.bookmarkFilled : ICONS.bookmark;
      if (labelSpan) labelSpan.textContent = saved ? 'Saved' : 'Save phrase';
    }
  }

  function renderBookmarkButton({ id, english, bangla, track, unit, sourceType, tag }) {
    const saved = isPhraseSaved(id);
    return `
      <button
        type="button"
        data-bookmark-id="${escapeHtml(id)}"
        data-bookmark-en="${escapeHtml(english)}"
        data-bookmark-bn="${escapeHtml(bangla || '')}"
        data-bookmark-track="${escapeHtml(track.id)}"
        data-bookmark-track-name="${escapeHtml(track.name)}"
        data-bookmark-unit="Unit ${escapeHtml(unit.number)}"
        data-bookmark-source="${escapeHtml(sourceType)}"
        data-bookmark-tag="${escapeHtml(tag || '')}"
        aria-pressed="${saved ? 'true' : 'false'}"
        class="btn-secondary text-xs sm:text-sm ${saved ? 'accent-soft' : ''}"
      >
        <span class="bookmark-icon">${saved ? ICONS.bookmarkFilled : ICONS.bookmark}</span>
        <span class="bookmark-label">${saved ? 'Saved' : 'Save phrase'}</span>
      </button>
    `;
  }

  // ---------------------------------------------------------------------------
  // ENGINE 1: Banglish-to-Fluent Fixer (Multi-Drill Support)
  // ---------------------------------------------------------------------------
  function renderFixerEngine(track, unit, lesson, lp) {
    const fixers = getLessonFixers(lesson);
    const activeIdx = Math.max(0, Math.min(fixers.length - 1, lp.fixerIndex || 0));
    const fixer = fixers[activeIdx] || fixers[0];
    if (!fixer) return '<div class="dock-card p-6 text-sm text-muted">No fixer drills available.</div>';

    const currentChoice = (lp.fixerChoices && lp.fixerChoices[String(activeIdx)]) || (activeIdx === 0 ? lp.fixerChoice : null);
    const correctOption = fixer.options.find((o) => o.correct) || fixer.options[0];
    const selectedOption = fixer.options.find((o) => o.id === currentChoice) || null;
    const letters = ['A', 'B', 'C', 'D'];
    const hasMoreDrills = activeIdx + 1 < fixers.length;

    const drillTabsHtml = fixers.length > 1
      ? `
        <div class="mt-4 flex flex-wrap gap-1.5">
          ${fixers
            .map((_, idx) => {
              const answered = Boolean(lp.fixerChoices && lp.fixerChoices[String(idx)]);
              const isCurrent = idx === activeIdx;
              return `
                <button
                  type="button"
                  data-fixer-drill="${idx}"
                  class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    isCurrent
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text'
                      : answered
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-line bg-paper text-muted hover:text-ink'
                  }"
                >
                  ${answered ? ICONS.check : ''}
                  <span>Drill ${idx + 1} / ${fixers.length}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `
      : '';

    const optionsHtml = fixer.options
      .map((opt, i) => {
        const isSelected = currentChoice === opt.id;
        let stateClasses = 'border-line bg-white hover:border-stone-300 hover:bg-[#FCFBF9]';
        let badgeHtml = `<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-paper text-xs font-semibold text-muted">${letters[i] || i + 1}</span>`;

        if (selectedOption) {
          if (opt.correct) {
            stateClasses = 'border-emerald-300 bg-emerald-50/70';
            badgeHtml = `<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-white">${ICONS.check}</span>`;
          } else if (isSelected && !opt.correct) {
            stateClasses = 'border-amber-300 bg-amber-50/70';
            badgeHtml = `<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-600 text-xs font-bold text-white">${letters[i]}</span>`;
          } else {
            stateClasses = 'border-line bg-white/70 opacity-75';
          }
        }

        return `
          <button
            type="button"
            data-fixer-option="${escapeHtml(opt.id)}"
            class="w-full rounded-xl border p-4 text-left transition ${stateClasses}"
          >
            <div class="flex items-start gap-3">
              ${badgeHtml}
              <div class="min-w-0 flex-1">
                <p class="text-[15px] font-medium leading-snug text-ink">${escapeHtml(opt.text)}</p>
                ${
                  selectedOption && (isSelected || opt.correct)
                    ? `<p class="mt-1.5 text-xs leading-relaxed ${opt.correct ? 'text-emerald-900' : 'text-amber-900'}">${escapeHtml(opt.note)}</p>`
                    : ''
                }
              </div>
            </div>
          </button>
        `;
      })
      .join('');

    const comparisonHtml = selectedOption
      ? `
        <div class="mt-6 space-y-4 border-t border-line pt-6">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              selectedOption.correct
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-amber-200 bg-amber-50 text-amber-900'
            }">
              ${selectedOption.correct ? ICONS.checkCircle : ICONS.lightbulb}
              <span>${escapeHtml(selectedOption.correct ? t('spotOnUpgrade') : t('closerUpgrade'))}</span>
            </span>
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div class="rounded-xl border border-line bg-paper p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${escapeHtml(fixer.beforeLabel || 'Before')}</p>
              <p class="mt-1.5 text-[15px] leading-relaxed text-stone-600 line-through decoration-stone-300">“${escapeHtml(fixer.banglish)}”</p>
            </div>
            <div class="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wider accent-text">${escapeHtml(fixer.afterLabel || 'After')}</p>
              <p class="mt-1.5 text-[15px] font-semibold leading-relaxed text-ink">“${escapeHtml(correctOption.text)}”</p>
            </div>
          </div>

          <div class="rounded-xl border border-line bg-white p-4">
            <p class="text-xs font-semibold uppercase tracking-wider text-muted">${escapeHtml(t('whyWorks'))}</p>
            <p class="mt-1 text-sm leading-relaxed text-ink">${escapeHtml(fixer.explanation)}</p>
            ${renderBanglaNote(track, fixer.explanationBn, 'সহজ বাংলায় ব্যাখ্যা')}
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" data-speak="${escapeHtml(correctOption.text)}" class="btn-secondary text-xs sm:text-sm">
                ${ICONS.speaker}
                <span>Listen</span>
              </button>
              <button type="button" data-speak="${escapeHtml(correctOption.text)}" data-speak-rate="0.78" class="btn-secondary text-xs sm:text-sm">
                <span>Slow 0.8x</span>
              </button>
              ${renderBookmarkButton({
                id: lesson.id + '-fixer-' + activeIdx,
                english: correctOption.text,
                bangla: fixer.banglaThought || '',
                track,
                unit,
                sourceType: 'Fixer',
                tag: 'Drill ' + (activeIdx + 1)
              })}
            </div>
            <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <button type="button" id="fixer-back-btn" class="btn-ghost -ml-1 text-xs sm:text-sm">
                ${ICONS.arrowLeft}
                <span>${activeIdx > 0 ? 'Previous Drill' : 'Back to Roadmap'}</span>
              </button>
              ${
                hasMoreDrills
                  ? `<button type="button" id="next-fixer-drill-btn" class="btn-primary text-sm"><span>Next Drill (${activeIdx + 2}/${fixers.length})</span>${ICONS.arrowRight}</button>`
                  : `<button type="button" id="next-to-tone-btn" class="btn-primary text-sm"><span>Next: Tone Shifter</span>${ICONS.arrowRight}</button>`
              }
            </div>
          </div>
        </div>
      `
      : `
        <div class="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <button type="button" id="fixer-back-btn" class="btn-ghost -ml-2 text-sm">
            ${ICONS.arrowLeft}
            <span>${activeIdx > 0 ? 'Previous Drill' : 'Back to Roadmap'}</span>
          </button>
          <span class="text-xs text-muted tabular-nums">Drill ${activeIdx + 1} of ${fixers.length}</span>
        </div>
      `;

    return `
      <div class="dock-card p-5 sm:p-7">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider accent-text">
            ${ICONS.edit}
            <span>01 · Banglish-to-Fluent Fixer</span>
          </span>
          <span class="text-xs text-muted">Step 1 of 5</span>
        </div>

        ${drillTabsHtml}

        <p class="mt-4 text-sm text-muted">${escapeHtml(fixer.context)}</p>

        <div class="mt-3 rounded-xl border border-stone-200 bg-paper p-4 sm:p-5">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${track.id === 'professional' ? 'Sub-optimal Corporate Habit' : 'Common Banglish / Literal Habit'}</p>
          <p class="font-display mt-1.5 text-lg font-semibold leading-snug text-ink sm:text-xl">“${escapeHtml(fixer.banglish)}”</p>
          ${renderBanglaNote(track, fixer.banglaThought, 'Original thought (Bangla)')}
        </div>

        <p class="mt-6 text-sm font-semibold text-ink">${escapeHtml(fixer.prompt)}</p>
        <div class="mt-3 space-y-2.5">${optionsHtml}</div>

        ${comparisonHtml}
      </div>
    `;
  }

  function bindFixerEvents(ctx) {
    const { lesson } = ctx;
    const fixers = getLessonFixers(lesson);

    mainEl.querySelectorAll('[data-fixer-drill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopSpeaking();
        const lp = ensureLessonProgress(lesson.id);
        lp.fixerIndex = Number(btn.dataset.fixerDrill) || 0;
        saveState({ keepScroll: true });
        renderLessonView(ctx);
      });
    });

    mainEl.querySelectorAll('[data-fixer-option]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lp = ensureLessonProgress(lesson.id);
        const activeIdx = Math.max(0, Math.min(fixers.length - 1, lp.fixerIndex || 0));
        const fixer = fixers[activeIdx];
        if (!fixer) return;
        const chosenId = btn.dataset.fixerOption;
        const opt = fixer.options.find((o) => o.id === chosenId);
        if (!opt) return;
        lp.fixerChoices[String(activeIdx)] = chosenId;
        if (activeIdx === 0) {
          lp.fixerChoice = chosenId;
          lp.fixerSolved = Boolean(opt.correct);
        }
        if (opt.correct) {
          bumpSkillXp('fixer', 10);
          triggerCorrectVisual(btn);
          playSound('correct');
        } else {
          const correctOpt = fixer.options.find((o) => o.correct) || fixer.options[0];
          recordMistake({
            id: `fix-${lesson.id}-${activeIdx}`,
            prompt: fixer.prompt || 'Choose the most natural phrasing:',
            banglish: fixer.banglish || opt.text,
            correct: correctOpt ? correctOpt.text : '',
            why: fixer.explanation || opt.note || '',
            whyBn: fixer.explanationBn || ''
          });
          triggerWrongVisual(btn);
          playSound('wrong');
        }
        touchStudyActivity();
        saveState({ keepScroll: true });
        renderLessonView(ctx);
      });
    });

    const fixerBackBtn = document.getElementById('fixer-back-btn');
    if (fixerBackBtn) {
      fixerBackBtn.addEventListener('click', () => {
        stopSpeaking();
        const lp = ensureLessonProgress(lesson.id);
        if ((lp.fixerIndex || 0) > 0) {
          lp.fixerIndex -= 1;
          saveState();
          render({ scrollToTop: true });
        } else {
          state.activeView = 'roadmap';
          state.scrollY = 0;
          saveState();
          pushHistorySnapshot();
          render({ scrollToTop: true });
        }
      });
    }

    const nextDrillBtn = document.getElementById('next-fixer-drill-btn');
    if (nextDrillBtn) {
      nextDrillBtn.addEventListener('click', () => {
        stopSpeaking();
        const lp = ensureLessonProgress(lesson.id);
        lp.fixerIndex = Math.min(fixers.length - 1, (lp.fixerIndex || 0) + 1);
        state.scrollY = 0;
        saveState();
        render({ scrollToTop: true });
      });
    }

    const nextBtn = document.getElementById('next-to-tone-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeStep = 1;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // ENGINE 2: Tone Shifter Slider (Multi-Set Support, Smooth 60fps updates)
  // ---------------------------------------------------------------------------
  function renderToneLevelCardHtml(track, unit, lesson, setIndex, levelIndex) {
    const tones = getLessonTones(lesson);
    const toneObj = tones[setIndex] || tones[0];
    const level = toneObj.levels[levelIndex] || toneObj.levels[0];
    return `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="inline-flex items-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold accent-text">
          ${escapeHtml(level.label)} Tone
        </span>
        <span class="text-xs text-muted">Best for: <strong class="font-medium text-ink">${escapeHtml(level.audience)}</strong></span>
      </div>

      <blockquote class="font-display mt-4 text-xl font-semibold leading-snug text-ink sm:text-[23px]">
        “${escapeHtml(level.sentence)}”
      </blockquote>

      <div class="mt-4 rounded-xl border border-line bg-paper p-3.5">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">What changed</p>
        <p class="mt-1 text-sm leading-relaxed text-ink">${escapeHtml(level.why)}</p>
        ${renderBanglaNote(track, level.whyBn, 'কেন এই টোনটা কাজ করে')}
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" data-speak="${escapeHtml(level.sentence)}" class="btn-secondary text-xs sm:text-sm">
          ${ICONS.speaker}
          <span>Listen</span>
        </button>
        <button type="button" data-speak="${escapeHtml(level.sentence)}" data-speak-rate="0.78" class="btn-secondary text-xs sm:text-sm">
          <span>Slow 0.8x</span>
        </button>
        ${renderBookmarkButton({
          id: lesson.id + '-tone-' + setIndex + '-' + levelIndex,
          english: level.sentence,
          bangla: level.whyBn || toneObj.situation,
          track,
          unit,
          sourceType: 'Tone Shifter',
          tag: level.label
        })}
      </div>
    `;
  }

  function getSliderGradient(index) {
    const pct = index * 50;
    return `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, var(--border) ${pct}%, var(--border) 100%)`;
  }

  function renderToneEngine(track, unit, lesson, lp) {
    const tones = getLessonTones(lesson);
    const setIdx = Math.max(0, Math.min(tones.length - 1, lp.toneSetIndex || 0));
    const toneObj = tones[setIdx] || tones[0];
    if (!toneObj) return '<div class="dock-card p-6 text-sm text-muted">No tone scenarios available.</div>';

    const storedIdx = lp.toneIndices && Number.isInteger(lp.toneIndices[String(setIdx)])
      ? lp.toneIndices[String(setIdx)]
      : (setIdx === 0 ? (lp.toneIndex || 0) : 0);
    const currentIdx = Math.max(0, Math.min(2, storedIdx));
    const visited = (lp.toneVisitedMap && lp.toneVisitedMap[String(setIdx)]) || (setIdx === 0 ? lp.toneVisited : [0]) || [0];
    const levels = toneObj.levels;
    const hasMoreSets = setIdx + 1 < tones.length;

    const setTabsHtml = tones.length > 1
      ? `
        <div class="mt-4 flex flex-wrap gap-1.5">
          ${tones
            .map((_, idx) => {
              const v = (lp.toneVisitedMap && lp.toneVisitedMap[String(idx)]) || (idx === 0 ? lp.toneVisited : []);
              const done = Array.isArray(v) && v.length >= 2;
              const isCurrent = idx === setIdx;
              return `
                <button
                  type="button"
                  data-tone-set="${idx}"
                  class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    isCurrent
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text'
                      : done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-line bg-paper text-muted hover:text-ink'
                  }"
                >
                  ${done ? ICONS.check : ''}
                  <span>Scenario ${idx + 1} / ${tones.length}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `
      : '';

    const labelsHtml = levels
      .map(
        (lvl, idx) => `
          <button
            type="button"
            data-tone-jump="${idx}"
            class="rounded-lg px-2.5 py-1 text-xs font-semibold transition sm:text-sm ${
              idx === currentIdx ? 'accent-text bg-[var(--accent-soft)]' : 'text-muted hover:text-ink'
            }"
          >
            ${escapeHtml(lvl.label)}
          </button>
        `
      )
      .join('');

    return `
      <div class="dock-card p-5 sm:p-7">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider accent-text">
            ${ICONS.sliders}
            <span>${escapeHtml(t('toneHeading'))}</span>
          </span>
          <span class="text-xs text-muted">${getUiLang() === 'bn' ? 'ধাপ ২ / ৫' : 'Step 2 of 5'}</span>
        </div>

        ${setTabsHtml}

        <div class="mt-4 rounded-xl border border-line bg-paper px-4 py-3">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">Situation ${tones.length > 1 ? setIdx + 1 : ''}</p>
          <p class="mt-0.5 text-sm font-medium text-ink">${escapeHtml(toneObj.situation)}</p>
        </div>

        <div class="mt-6">
          <div class="flex items-center justify-between gap-2 mb-3">
            ${labelsHtml}
          </div>
          <input
            type="range"
            id="tone-range-slider"
            class="tone-slider"
            min="0"
            max="2"
            step="1"
            value="${currentIdx}"
            aria-label="Adjust sentence tone from Casual to Executive"
            style="background: ${getSliderGradient(currentIdx)};"
          >
          <div class="mt-2.5 flex items-center justify-between text-xs text-muted">
            <span>${escapeHtml(toneObj.prompt)}</span>
            <span id="tone-explored-badge" class="tabular-nums font-medium shrink-0 ml-2">${visited.length}/3 explored</span>
          </div>
        </div>

        <div id="tone-output-card" class="mt-6 rounded-2xl border border-line bg-white p-5 transition-opacity">
          ${renderToneLevelCardHtml(track, unit, lesson, setIdx, currentIdx)}
        </div>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <button type="button" id="back-to-fixer-btn" class="btn-ghost -ml-2">
            ${ICONS.arrowLeft}
            <span>${setIdx > 0 ? 'Previous Scenario' : 'Back to Fixer'}</span>
          </button>
          ${
            hasMoreSets
              ? `<button type="button" id="next-tone-set-btn" class="btn-primary w-full text-sm sm:w-auto"><span>Next Tone Scenario (${setIdx + 2}/${tones.length})</span>${ICONS.arrowRight}</button>`
              : `<button type="button" id="next-to-scenario-btn" class="btn-primary w-full text-sm sm:w-auto"><span>${escapeHtml(t('nextDialogue'))}</span>${ICONS.arrowRight}</button>`
          }
        </div>
      </div>
    `;
  }

  function bindToneEvents(ctx) {
    const { track, unit, lesson } = ctx;
    const tones = getLessonTones(lesson);
    const slider = document.getElementById('tone-range-slider');
    const outputCard = document.getElementById('tone-output-card');
    const exploredBadge = document.getElementById('tone-explored-badge');

    const applyToneLevel = (nextIdx) => {
      const clamped = Math.max(0, Math.min(2, Number(nextIdx)));
      stopSpeaking();
      const lp = ensureLessonProgress(lesson.id);
      const setIdx = Math.max(0, Math.min(tones.length - 1, lp.toneSetIndex || 0));
      const key = String(setIdx);
      lp.toneIndices[key] = clamped;
      if (!Array.isArray(lp.toneVisitedMap[key])) lp.toneVisitedMap[key] = [0];
      if (!lp.toneVisitedMap[key].includes(clamped)) {
        lp.toneVisitedMap[key].push(clamped);
        touchStudyActivity();
      }
      if (setIdx === 0) {
        lp.toneIndex = clamped;
        lp.toneVisited = lp.toneVisitedMap[key].slice();
      }
      saveState({ keepScroll: true });

      if (slider) {
        slider.value = String(clamped);
        slider.style.background = getSliderGradient(clamped);
      }

      mainEl.querySelectorAll('[data-tone-jump]').forEach((btn) => {
        const isCurrent = Number(btn.dataset.toneJump) === clamped;
        btn.classList.toggle('accent-text', isCurrent);
        btn.classList.toggle('bg-[var(--accent-soft)]', isCurrent);
        btn.classList.toggle('text-muted', !isCurrent);
      });

      if (exploredBadge) {
        exploredBadge.textContent = lp.toneVisitedMap[key].length + '/3 explored';
      }

      if (outputCard) {
        outputCard.innerHTML = renderToneLevelCardHtml(track, unit, lesson, setIdx, clamped);
        bindBookmarkButtons(ctx);
      }
    };

    mainEl.querySelectorAll('[data-tone-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopSpeaking();
        const lp = ensureLessonProgress(lesson.id);
        lp.toneSetIndex = Number(btn.dataset.toneSet) || 0;
        saveState({ keepScroll: true });
        renderLessonView(ctx);
      });
    });

    if (slider) {
      slider.addEventListener('input', (e) => applyToneLevel(e.target.value));
    }

    mainEl.querySelectorAll('[data-tone-jump]').forEach((btn) => {
      btn.addEventListener('click', () => applyToneLevel(btn.dataset.toneJump));
    });

    const backBtn = document.getElementById('back-to-fixer-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        stopSpeaking();
        const lp = ensureLessonProgress(lesson.id);
        if ((lp.toneSetIndex || 0) > 0) {
          lp.toneSetIndex -= 1;
          saveState();
          render({ scrollToTop: true });
        } else {
          state.activeStep = 0;
          saveState();
          pushHistorySnapshot();
          render({ scrollToTop: true });
        }
      });
    }

    const nextSetBtn = document.getElementById('next-tone-set-btn');
    if (nextSetBtn) {
      nextSetBtn.addEventListener('click', () => {
        stopSpeaking();
        const lp = ensureLessonProgress(lesson.id);
        lp.toneSetIndex = Math.min(tones.length - 1, (lp.toneSetIndex || 0) + 1);
        state.scrollY = 0;
        saveState();
        render({ scrollToTop: true });
      });
    }

    const nextBtn = document.getElementById('next-to-scenario-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeStep = 2;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // ENGINE 3: Real-Life Scenario Chat (Branching Conversation Simulator)
  // ---------------------------------------------------------------------------
  function renderScenarioEngine(track, unit, lesson, lp) {
    const scenario = lesson.scenario;
    const history = Array.isArray(lp.scenarioHistory) ? lp.scenarioHistory : [];
    const currentTurnIdx = history.length;
    const allDone = currentTurnIdx >= scenario.turns.length;

    const transcriptHtml = scenario.turns
      .map((turn, tIdx) => {
        if (tIdx > currentTurnIdx) return '';

        const chosenEntry = history[tIdx];
        const chosenObj = chosenEntry ? turn.choices[chosenEntry.choiceIndex] : null;

        let qualityBadge = '';
        if (chosenObj) {
          if (chosenObj.quality === 'best') {
            qualityBadge = `<span class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">${ICONS.check}${escapeHtml(chosenObj.qualityLabel || 'Best fit')}</span>`;
          } else if (chosenObj.quality === 'acceptable') {
            qualityBadge = `<span class="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700">${escapeHtml(chosenObj.qualityLabel || 'Understandable')}</span>`;
          } else {
            qualityBadge = `<span class="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">${escapeHtml(chosenObj.qualityLabel || 'Could be smoother')}</span>`;
          }
        }

        return `
          <div class="space-y-3">
            <!-- Incoming Partner Message -->
            <div class="flex items-start gap-2.5">
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-paper font-display text-[11px] font-bold text-ink" aria-hidden="true">
                ${escapeHtml(scenario.partnerInitials)}
              </span>
              <div class="max-w-[90%] rounded-2xl rounded-tl-md border border-line bg-white px-4 py-3 shadow-[0_1px_2px_rgba(28,25,23,0.03)]">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-[11px] font-semibold text-muted">${escapeHtml(scenario.partnerName)} · ${escapeHtml(scenario.partnerRole)}</span>
                  <button type="button" data-speak="${escapeHtml(turn.speakerMessage)}" class="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-muted transition hover:border-line hover:bg-paper hover:text-ink" aria-label="Listen to ${escapeHtml(scenario.partnerName)}">
                    ${ICONS.speaker}
                  </button>
                </div>
                <p class="mt-1 text-[15px] leading-relaxed text-ink">${escapeHtml(turn.speakerMessage)}</p>
                ${renderBanglaNote(track, turn.speakerHintBn, 'বাংলায় অর্থ')}
              </div>
            </div>

            ${
              chosenObj
                ? `
                  <!-- Outgoing User Choice -->
                  <div class="flex flex-col items-end gap-2">
                    <div class="max-w-[90%] rounded-2xl rounded-tr-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3">
                      <div class="flex items-center justify-between gap-3">
                        <span class="text-[11px] font-semibold accent-text">You replied</span>
                        <button type="button" data-speak="${escapeHtml(chosenObj.text)}" class="inline-flex h-6 w-6 items-center justify-center rounded-md accent-text opacity-80 transition hover:opacity-100" aria-label="Listen to your reply">
                          ${ICONS.speaker}
                        </button>
                      </div>
                      <p class="mt-1 text-[15px] font-medium leading-relaxed text-ink">${escapeHtml(chosenObj.text)}</p>
                    </div>

                    <!-- Coach Feedback -->
                    <div class="max-w-[92%] rounded-xl border border-line bg-paper px-3.5 py-2.5">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Coach feedback</span>
                        ${qualityBadge}
                      </div>
                      <p class="mt-1 text-xs leading-relaxed text-ink sm:text-[13px]">${escapeHtml(chosenObj.feedback)}</p>
                      ${chosenObj.feedbackBn && state.settings.banglaHintMode !== 'off' && (shouldShowBanglaDirectly(track) || track.id === 'intermediate') ? `<p class="font-bangla mt-1 text-xs text-stone-600">${escapeHtml(chosenObj.feedbackBn)}</p>` : ''}
                    </div>
                  </div>

                  <!-- Branching Partner Reply -->
                  ${
                    chosenObj.nextReply
                      ? `
                        <div class="flex items-start gap-2.5">
                          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-paper font-display text-[11px] font-bold text-ink" aria-hidden="true">
                            ${escapeHtml(scenario.partnerInitials)}
                          </span>
                          <div class="max-w-[90%] rounded-2xl rounded-tl-md border border-line bg-white px-4 py-2.5">
                            <p class="text-[14px] leading-relaxed text-stone-700">${escapeHtml(chosenObj.nextReply)}</p>
                          </div>
                        </div>
                      `
                      : ''
                  }
                `
                : ''
            }
          </div>
        `;
      })
      .join('');

    const activeChoicesHtml = !allDone
      ? `
        <div class="mt-5 border-t border-line pt-5">
          <p class="text-xs font-semibold uppercase tracking-wider text-muted">Choose your response (${currentTurnIdx + 1}/${scenario.turns.length})</p>
          <div class="mt-3 space-y-2.5">
            ${scenario.turns[currentTurnIdx].choices
              .map(
                (choice, cIdx) => `
                  <button
                    type="button"
                    data-scenario-choice="${cIdx}"
                    class="w-full rounded-xl border border-line bg-white px-4 py-3 text-left text-[14px] font-medium leading-snug text-ink transition hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] sm:text-[15px]"
                  >
                    ${escapeHtml(choice.text)}
                  </button>
                `
              )
              .join('')}
          </div>
        </div>
      `
      : `
        <div class="mt-6 space-y-4 border-t border-line pt-6">
          <div class="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5">
            <p class="text-[11px] font-semibold uppercase tracking-wider accent-text">Key Takeaway Phrase</p>
            <p class="font-display mt-1.5 text-lg font-semibold leading-snug text-ink">“${escapeHtml(scenario.takeaway)}”</p>
            ${scenario.takeawayBn && state.settings.banglaHintMode !== 'off' ? `<p class="font-bangla mt-1 text-sm text-stone-700">${escapeHtml(scenario.takeawayBn)}</p>` : ''}
            <div class="mt-4 flex flex-wrap items-center gap-2">
              <button type="button" data-speak="${escapeHtml(scenario.takeaway)}" class="btn-secondary text-xs sm:text-sm">
                ${ICONS.speaker}
                <span>Listen</span>
              </button>
              <button type="button" data-speak="${escapeHtml(scenario.takeaway)}" data-speak-rate="0.78" class="btn-secondary text-xs sm:text-sm">
                <span>Slow 0.8x</span>
              </button>
              ${renderBookmarkButton({
                id: lesson.id + '-scenario',
                english: scenario.takeaway,
                bangla: scenario.takeawayBn || scenario.setting,
                track,
                unit,
                sourceType: 'Scenario',
                tag: scenario.setting
              })}
            </div>
          </div>
        </div>
      `;

    return `
      <div class="dock-card p-5 sm:p-7">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider accent-text">
            ${ICONS.chat}
            <span>03 · Real-Life Scenario Chat</span>
          </span>
          <span class="text-xs text-muted">Step 3 of 5</span>
        </div>

        <!-- Scenario Setting Banner -->
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper px-4 py-2.5">
          <span class="text-sm font-semibold text-ink">${escapeHtml(scenario.setting)}</span>
          <span class="text-xs text-muted">With ${escapeHtml(scenario.partnerName)} (${escapeHtml(scenario.partnerRole)})</span>
        </div>

        <!-- Conversation Thread -->
        <div class="mt-5 space-y-5">${transcriptHtml}</div>

        ${activeChoicesHtml}

        <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" id="back-to-tone-btn" class="btn-ghost -ml-2">
              ${ICONS.arrowLeft}
              <span>Back to Tone</span>
            </button>
            ${
              history.length > 0
                ? `<button type="button" id="restart-scenario-btn" class="btn-ghost text-xs">${ICONS.refresh}<span>Restart</span></button>`
                : ''
            }
          </div>
          ${
            allDone
              ? (Array.isArray(lesson.shadowing) && lesson.shadowing.length > 0
                  ? `
                    <button type="button" id="next-to-shadow-btn" class="btn-primary w-full px-5 py-2.5 text-sm sm:w-auto">
                      <span>Next: Shadowing Bank</span>
                      ${ICONS.arrowRight}
                    </button>
                  `
                  : lesson.challenge
                  ? `
                    <button type="button" id="next-to-challenge-btn" class="btn-primary w-full px-5 py-2.5 text-sm sm:w-auto">
                      <span>Next: Practice Prompt</span>
                      ${ICONS.arrowRight}
                    </button>
                  `
                  : `
                    <button type="button" id="complete-lesson-btn" class="btn-primary w-full px-5 py-2.5 text-sm sm:w-auto">
                      ${ICONS.checkCircle}
                      <span>${state.completedLessons.includes(lesson.id) ? 'View Summary' : 'Complete Lesson (+' + lesson.xp + ' XP)'}</span>
                    </button>
                  `)
              : ''
          }
        </div>
      </div>
    `;
  }

  function bindScenarioEvents(ctx) {
    const { lesson } = ctx;

    mainEl.querySelectorAll('[data-scenario-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cIdx = Number(btn.dataset.scenarioChoice);
        const lp = ensureLessonProgress(lesson.id);
        const tIdx = lp.scenarioHistory.length;
        const turn = lesson.scenario.turns[tIdx];
        if (!turn || !turn.choices[cIdx]) return;

        lp.scenarioHistory.push({
          turnIndex: tIdx,
          choiceIndex: cIdx,
          choiceText: turn.choices[cIdx].text
        });
        if (lp.scenarioHistory.length >= lesson.scenario.turns.length) {
          lp.scenarioDone = true;
        }
        touchStudyActivity();
        saveState({ keepScroll: true });
        renderLessonView(ctx);
      });
    });

    const restartBtn = document.getElementById('restart-scenario-btn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        stopSpeaking();
        const lp = ensureLessonProgress(lesson.id);
        lp.scenarioHistory = [];
        lp.scenarioDone = false;
        saveState({ keepScroll: true });
        renderLessonView(ctx);
      });
    }

    const backBtn = document.getElementById('back-to-tone-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeStep = 1;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const nextShadowBtn = document.getElementById('next-to-shadow-btn');
    if (nextShadowBtn) {
      nextShadowBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeStep = 3;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const nextChallengeBtn = document.getElementById('next-to-challenge-btn');
    if (nextChallengeBtn) {
      nextChallengeBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeStep = 4;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const completeBtn = document.getElementById('complete-lesson-btn');
    if (completeBtn) {
      completeBtn.addEventListener('click', () => {
        stopSpeaking();
        const alreadyDone = state.completedLessons.includes(lesson.id);
        if (!alreadyDone) {
          state.completedLessons.push(lesson.id);
          bumpDailyQuest('lesson');
          bumpSkillXp('tone', 15);
          awardXp(Number(lesson.xp) || 100, completeBtn, true);
          showToast('Lesson completed! +' + lesson.xp + ' XP');
        }
        state.activeStep = 5;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // ENGINE 4: Audio Shadowing & High-Utility Phrase Bank
  // ---------------------------------------------------------------------------
  function renderShadowingEngine(track, unit, lesson, lp) {
    const phrases = Array.isArray(lesson.shadowing) ? lesson.shadowing : [];
    const practicedCount = lp.shadowedPhrases.length;

    const cardsHtml = phrases
      .map((item, idx) => {
        const isPracticed = lp.shadowedPhrases.includes(idx);
        return `
          <div class="rounded-2xl border p-4 transition sm:p-5 ${
            isPracticed ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]/50' : 'border-line bg-white'
          }">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0 flex-1">
                <p class="font-display text-lg font-semibold leading-snug text-ink">“${escapeHtml(item.phrase)}”</p>
                ${
                  item.meaningBn
                    ? `<p class="${track.id === 'professional' ? 'text-xs font-medium text-muted' : 'font-bangla text-[15px] text-stone-700'} mt-1">${escapeHtml(item.meaningBn)}</p>`
                    : ''
                }
              </div>
              <label class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink shrink-0">
                <input type="checkbox" class="dock-checkbox" data-shadow-check="${idx}" ${isPracticed ? 'checked' : ''}>
                <span>${isPracticed ? 'Practiced' : 'Mark spoken'}</span>
              </label>
            </div>

            ${
              item.avoid
                ? `<p class="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-1.5 text-xs text-amber-900"><strong>Avoid:</strong> ${escapeHtml(item.avoid)}</p>`
                : ''
            }

            <div class="mt-3 rounded-xl border border-line bg-paper px-3.5 py-2.5">
              <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">In real life</p>
              <p class="mt-0.5 text-sm leading-relaxed text-ink">${escapeHtml(item.example)}</p>
              ${item.tip ? `<p class="mt-1 text-xs text-muted">${escapeHtml(item.tip)}</p>` : ''}
            </div>

            <div class="mt-3.5 flex flex-wrap items-center gap-2">
              <button type="button" data-speak="${escapeHtml(item.phrase)}" class="btn-secondary text-xs">
                ${ICONS.speaker}
                <span>Listen</span>
              </button>
              <button type="button" data-speak="${escapeHtml(item.example)}" data-speak-rate="0.82" class="btn-secondary text-xs">
                <span>Example Slow</span>
              </button>
              ${renderBookmarkButton({
                id: lesson.id + '-shadow-' + idx,
                english: item.phrase,
                bangla: item.meaningBn || item.example,
                track,
                unit,
                sourceType: 'Shadowing',
                tag: 'Phrase Bank'
              })}
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="dock-card p-5 sm:p-7">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider accent-text">
            ${ICONS.mic}
            <span>04 · Audio Shadowing Phrase Bank</span>
          </span>
          <span id="shadow-progress-badge" class="tabular-nums text-xs font-semibold text-muted">${practicedCount}/${phrases.length} spoken · Step 4 of 5</span>
        </div>

        <p class="mt-2.5 text-sm text-muted leading-relaxed">
          Listen at normal speed, tap <strong>Example Slow</strong>, then repeat each line out loud twice until the rhythm feels automatic. Check off each phrase as you practice.
        </p>

        <div class="mt-5 space-y-3.5">${cardsHtml}</div>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <button type="button" id="shadow-back-btn" class="btn-ghost -ml-2">
            ${ICONS.arrowLeft}
            <span>Back to Dialogue</span>
          </button>
          ${
            lesson.challenge
              ? `<button type="button" id="next-to-challenge-btn" class="btn-primary w-full text-sm sm:w-auto"><span>Next: Practice Prompt</span>${ICONS.arrowRight}</button>`
              : `<button type="button" id="complete-lesson-btn" class="btn-primary w-full text-sm sm:w-auto">${ICONS.checkCircle}<span>Complete Lesson (+${escapeHtml(lesson.xp)} XP)</span></button>`
          }
        </div>
      </div>
    `;
  }

  function bindShadowingEvents(ctx) {
    const { lesson } = ctx;
    const total = Array.isArray(lesson.shadowing) ? lesson.shadowing.length : 0;

    mainEl.querySelectorAll('[data-shadow-check]').forEach((box) => {
      box.addEventListener('change', (e) => {
        const idx = Number(box.dataset.shadowCheck);
        const lp = ensureLessonProgress(lesson.id);
        if (e.target.checked) {
          if (!lp.shadowedPhrases.includes(idx)) lp.shadowedPhrases.push(idx);
          touchStudyActivity();
        } else {
          lp.shadowedPhrases = lp.shadowedPhrases.filter((n) => n !== idx);
        }
        saveState({ keepScroll: true });
        renderLessonView(ctx);
      });
    });

    const backBtn = document.getElementById('shadow-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeStep = 2;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const nextBtn = document.getElementById('next-to-challenge-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeStep = 4;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const completeBtn = document.getElementById('complete-lesson-btn');
    if (completeBtn) {
      completeBtn.addEventListener('click', () => {
        stopSpeaking();
        if (!state.completedLessons.includes(lesson.id)) {
          state.completedLessons.push(lesson.id);
          bumpDailyQuest('lesson');
          bumpSkillXp('tone', 15);
          awardXp(Number(lesson.xp) || 100, completeBtn, true);
          showToast('Lesson completed! +' + lesson.xp + ' XP');
        }
        state.activeStep = 5;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // ENGINE 5: Writing / Speaking Challenge with Auto-Saved Draft & Model Answer
  // ---------------------------------------------------------------------------
  function renderChallengeEngine(track, unit, lesson, lp) {
    const ch = lesson.challenge;
    if (!ch) return '<div class="dock-card p-6 text-sm text-muted">No practice prompt available.</div>';
    const wordCount = countWords(lp.challengeDraft);
    const checklist = Array.isArray(ch.checklist) ? ch.checklist : [];

    const checklistHtml = checklist
      .map((item, idx) => {
        const checked = lp.challengeChecks.includes(idx);
        return `
          <label class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink transition hover:border-stone-300">
            <input type="checkbox" class="dock-checkbox mt-0.5" data-challenge-check="${idx}" ${checked ? 'checked' : ''}>
            <span class="${checked ? 'line-through text-muted' : ''}">${escapeHtml(item)}</span>
          </label>
        `;
      })
      .join('');

    return `
      <div class="dock-card p-5 sm:p-7">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider accent-text">
            ${ICONS.pen}
            <span>05 · Real-World ${escapeHtml(ch.type || 'Practice')}</span>
          </span>
          <span class="text-xs text-muted">Step 5 of 5</span>
        </div>

        <div class="mt-3 rounded-xl border border-line bg-paper p-4 sm:p-5">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">Your Prompt · Target: ${escapeHtml(ch.targetWords || '40–70 words')}</p>
          <p class="mt-1.5 text-[15px] font-medium leading-relaxed text-ink">${escapeHtml(ch.prompt)}</p>
          ${renderBanglaNote(track, ch.promptBn, 'বাংলা নির্দেশনা')}
        </div>

        <div class="mt-5">
          <div class="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-muted">
            <label for="challenge-draft-input">Write your draft (auto-saved on this device) or say it aloud first</label>
            <span id="challenge-word-count" class="tabular-nums font-semibold text-ink">${wordCount} word${wordCount === 1 ? '' : 's'}</span>
          </div>
          <textarea
            id="challenge-draft-input"
            class="challenge-textarea text-[15px]"
            placeholder="Write your natural English response here…"
          >${escapeHtml(lp.challengeDraft)}</textarea>
        </div>

        ${
          checklist.length
            ? `
              <div class="mt-5 space-y-2">
                <p class="text-xs font-semibold uppercase tracking-wider text-muted">Self-Check Rubric</p>
                ${checklistHtml}
              </div>
            `
            : ''
        }

        <div class="mt-6 border-t border-line pt-5">
          <button type="button" id="toggle-model-answer-btn" class="btn-secondary text-sm">
            ${ICONS.eye}
            <span>${lp.challengeModelSeen ? 'Hide Model Answer' : 'Compare With Model Answer'}</span>
          </button>

          ${
            lp.challengeModelSeen
              ? `
                <div class="mt-4 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5">
                  <p class="text-[11px] font-semibold uppercase tracking-wider accent-text">Strong Model Answer</p>
                  <p class="mt-2 whitespace-pre-line text-[15px] font-medium leading-relaxed text-ink">${escapeHtml(ch.modelAnswer)}</p>
                  ${ch.modelNote ? `<p class="mt-3 text-xs leading-relaxed text-stone-700">${escapeHtml(ch.modelNote)}</p>` : ''}
                  <div class="mt-4 flex flex-wrap items-center gap-2">
                    <button type="button" data-speak="${escapeHtml(ch.modelAnswer)}" class="btn-secondary text-xs sm:text-sm">
                      ${ICONS.speaker}
                      <span>Listen</span>
                    </button>
                    <button type="button" data-speak="${escapeHtml(ch.modelAnswer)}" data-speak-rate="0.82" class="btn-secondary text-xs sm:text-sm">
                      <span>Slow 0.8x</span>
                    </button>
                    ${renderBookmarkButton({
                      id: lesson.id + '-model',
                      english: ch.modelAnswer,
                      bangla: ch.promptBn || ch.type || 'Model Answer',
                      track,
                      unit,
                      sourceType: 'Model Answer',
                      tag: ch.type || 'Practice'
                    })}
                  </div>
                </div>
              `
              : ''
          }
        </div>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <button type="button" id="challenge-back-btn" class="btn-ghost -ml-2">
            ${ICONS.arrowLeft}
            <span>Back to Shadowing</span>
          </button>
          <button type="button" id="complete-lesson-btn" class="btn-primary w-full px-5 py-2.5 text-sm sm:w-auto">
            ${ICONS.checkCircle}
            <span>${state.completedLessons.includes(lesson.id) ? 'View Summary' : 'Complete Lesson (+' + lesson.xp + ' XP)'}</span>
          </button>
        </div>
      </div>
    `;
  }

  function bindChallengeEvents(ctx) {
    const { lesson } = ctx;
    const draftEl = document.getElementById('challenge-draft-input');
    const wordCountEl = document.getElementById('challenge-word-count');

    if (draftEl) {
      draftEl.addEventListener('input', (e) => {
        const lp = ensureLessonProgress(lesson.id);
        lp.challengeDraft = e.target.value;
        const wc = countWords(lp.challengeDraft);
        if (wordCountEl) wordCountEl.textContent = wc + ' word' + (wc === 1 ? '' : 's');
        saveState({ keepScroll: true });
      });
    }

    mainEl.querySelectorAll('[data-challenge-check]').forEach((box) => {
      box.addEventListener('change', (e) => {
        const idx = Number(box.dataset.challengeCheck);
        const lp = ensureLessonProgress(lesson.id);
        if (e.target.checked) {
          if (!lp.challengeChecks.includes(idx)) lp.challengeChecks.push(idx);
          touchStudyActivity();
        } else {
          lp.challengeChecks = lp.challengeChecks.filter((n) => n !== idx);
        }
        saveState({ keepScroll: true });
        renderLessonView(ctx);
      });
    });

    const toggleModelBtn = document.getElementById('toggle-model-answer-btn');
    if (toggleModelBtn) {
      toggleModelBtn.addEventListener('click', () => {
        const lp = ensureLessonProgress(lesson.id);
        lp.challengeModelSeen = !lp.challengeModelSeen;
        if (lp.challengeModelSeen) touchStudyActivity();
        saveState({ keepScroll: true });
        renderLessonView(ctx);
      });
    }

    const backBtn = document.getElementById('challenge-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeStep = Array.isArray(lesson.shadowing) && lesson.shadowing.length > 0 ? 3 : 2;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const completeBtn = document.getElementById('complete-lesson-btn');
    if (completeBtn) {
      completeBtn.addEventListener('click', () => {
        stopSpeaking();
        if (!state.completedLessons.includes(lesson.id)) {
          state.completedLessons.push(lesson.id);
          bumpDailyQuest('lesson');
          bumpSkillXp('tone', 15);
          awardXp(Number(lesson.xp) || 100, completeBtn, true);
          showToast('Lesson completed! +' + lesson.xp + ' XP');
        }
        state.activeStep = 5;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Lesson Complete Summary View
  // ---------------------------------------------------------------------------
  function renderLessonSummary(ctx) {
    const { track, lesson } = ctx;
    const nextEntry = getNextLessonInTrack(track, lesson.id);

    return `
      <div class="dock-card p-6 text-center sm:p-10">
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text">
          ${ICONS.checkCircle}
        </div>
        <p class="mt-4 text-xs font-semibold uppercase tracking-widest accent-text">${getUserName() ? 'Well Done, ' + escapeHtml(getUserName()) + '!' : 'Lesson Completed'}</p>
        <h2 class="font-display mt-1.5 text-2xl font-bold tracking-tight text-ink sm:text-3xl">${escapeHtml(lesson.title)}</h2>
        <p class="mx-auto mt-2 max-w-md text-sm text-muted leading-relaxed">
          You completed the Fixer, explored the Tone Shifter, and practiced a real-world dialogue. Your progress is saved locally.
        </p>

        <div class="mx-auto mt-6 grid max-w-md grid-cols-3 gap-3">
          <div class="rounded-xl border border-line bg-paper p-3.5">
            <p class="font-display text-xl font-bold accent-text tabular-nums">+${escapeHtml(lesson.xp)}</p>
            <p class="text-[11px] font-medium text-muted">Lesson XP</p>
          </div>
          <div class="rounded-xl border border-line bg-paper p-3.5">
            <p class="font-display text-xl font-bold text-ink tabular-nums">${state.streak}</p>
            <p class="text-[11px] font-medium text-muted">Day Streak</p>
          </div>
          <div class="rounded-xl border border-line bg-paper p-3.5">
            <p class="font-display text-xl font-bold text-ink tabular-nums">${state.savedPhrases.length}</p>
            <p class="text-[11px] font-medium text-muted">Saved</p>
          </div>
        </div>

        <div class="mt-8 flex flex-col justify-center gap-2.5 sm:flex-row sm:flex-wrap">
          <button type="button" id="summary-back-dialogue-btn" class="btn-secondary px-4 py-2.5">
            ${ICONS.arrowLeft}
            <span>Back to Dialogue</span>
          </button>
          ${
            nextEntry
              ? `
                <button type="button" id="summary-next-lesson-btn" data-next-id="${escapeHtml(nextEntry.lesson.id)}" class="btn-primary px-5 py-2.5">
                  <span>Next: ${escapeHtml(nextEntry.lesson.title)}</span>
                  ${ICONS.arrowRight}
                </button>
              `
              : `
                <button type="button" id="summary-saved-btn" class="btn-primary px-5 py-2.5">
                  <span>Review Saved Phrases</span>
                  ${ICONS.arrowRight}
                </button>
              `
          }
          <button type="button" id="summary-roadmap-btn" class="btn-secondary px-5 py-2.5">
            Return to Roadmap
          </button>
        </div>
      </div>
    `;
  }

  function bindSummaryEvents() {
    const backDialogueBtn = document.getElementById('summary-back-dialogue-btn');
    if (backDialogueBtn) {
      backDialogueBtn.addEventListener('click', () => {
        stopSpeaking();
        state.activeStep = 2;
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    const nextBtn = document.getElementById('summary-next-lesson-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => openLesson(nextBtn.dataset.nextId));
    }

    const savedBtn = document.getElementById('summary-saved-btn');
    if (savedBtn) {
      savedBtn.addEventListener('click', () => {
        state.activeView = 'saved';
        state.scrollY = 0;
        saveState();
        render({ scrollToTop: true });
      });
    }

    const roadmapBtn = document.getElementById('summary-roadmap-btn');
    if (roadmapBtn) {
      roadmapBtn.addEventListener('click', () => {
        state.activeView = 'roadmap';
        state.scrollY = 0;
        saveState();
        render({ scrollToTop: true });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // VIEW 2B: Multi-Purpose Practice Lab (Typing Speed · Speaking · 60s Sprint)
  // ---------------------------------------------------------------------------
  const TYPING_PACKS = {
    everyday: {
      label: 'Everyday Basics',
      passages: [
        'Could you share the meeting link five minutes before we start? I want to test my microphone and slides first.',
        'Thanks for the quick update. I am on my way now and should reach the campus gate in about fifteen minutes.',
        'Sorry I missed your call earlier. I was in a lab session, and I am free to talk after four today.',
        'Please let me know if tomorrow morning works for a quick review of our presentation outline.'
      ]
    },
    office: {
      label: 'Campus & Office',
      passages: [
        'Quick recap from today: Sadia will finalize the deck by Wednesday at four, and I will complete mobile testing by Thursday noon.',
        'I finished the first draft of our report, and I am especially unsure about the pricing table on slide six.',
        'Early heads-up: the core data is ready, though I need twenty-four hours to verify the regional numbers.',
        'Let us handle final sign-off in this thread so everyone keeps their afternoon free for deep work.'
      ]
    },
    executive: {
      label: 'Executive Emails',
      passages: [
        'Thank you for your time today. To confirm alignment, we will deliver the updated scope by Thursday, and your team will share brand assets Friday.',
        'While I appreciate the urgent request, adding two new modules this week would push our Friday release to Tuesday.',
        'To be transparent as I manage timelines, I have another offer deadline on Friday, though your team remains my first choice.',
        'Could we align on the two highest-priority fixes today and schedule the remaining items for next sprint?'
      ]
    },
    tech: {
      label: 'Tech & Interviews',
      passages: [
        'For my final project, I built a receipt scanner that reads Bangla and English invoices and exports clean totals to Excel.',
        'The trickiest part was inconsistent spelling in raw data, so I added a fuzzy matching cleanup step before running forecasts.',
        'My checkout update broke the submit button on Safari. I am rolling back now and will ship a tested patch within the hour.',
        'I have not used Tableau in production yet, so I built two practice dashboards this week to ramp up quickly.'
      ]
    }
  };

  const SPEAKING_PROMPTS = [
    {
      id: 'spk-1',
      level: 'Beginner',
      target: 'Excuse me, could you speak a little more slowly? I want to make sure I got every detail.',
      bangla: 'মাফ করবেন, একটু ধীরে বলবেন? আমি সব তথ্য ঠিকমতো বুঝতে চাই।',
      interviewPrompt: 'Introduce yourself in 30 seconds: your name, what you study or do, and one skill you are building.'
    },
    {
      id: 'spk-2',
      level: 'Intermediate',
      target: 'Early heads-up: the core draft is ready, and I need until Thursday afternoon to verify the final numbers.',
      bangla: 'আগেই জানিয়ে রাখছি: মূল ড্রাফট তৈরি, আর চূড়ান্ত সংখ্যাগুলো যাচাই করতে বৃহস্পতিবার বিকেল পর্যন্ত সময় লাগবে।',
      interviewPrompt: 'Explain a university or work project you are proud of using Problem, Your Action, and Result.'
    },
    {
      id: 'spk-3',
      level: 'Intermediate',
      target: 'Thanks for having me! I focus on turning messy operational data into clear weekly decisions.',
      bangla: 'সময় দেওয়ার জন্য ধন্যবাদ! আমি অগোছালো ডেটাকে স্পষ্ট সাপ্তাহিক সিদ্ধান্তে রূপান্তর করতে কাজ করি।',
      interviewPrompt: 'Answer: "Why are you interested in this role, and what makes you a strong fit?"'
    },
    {
      id: 'spk-4',
      level: 'Professional',
      target: 'Happy to take that on. Should we pause the audit to hit tomorrow morning, or deliver it Thursday?',
      bangla: 'কাজটা নিতে পারি। কাল সকালের জন্য কি অডিট থামাব, নাকি বৃহস্পতিবার জমা দেব?',
      interviewPrompt: 'Diplomatically push back on an unrealistic deadline from a client or manager while offering two clear options.'
    }
  ];

  const FALLBACK_DRILL_ITEMS = [
    {
      banglish: 'Sir, I am giving my intro: myself Tanvir from Bogura.',
      correct: 'Thanks for having me! I am Tanvir, focused on operations analytics.',
      wrong: [
        'Respected sir, thank you for golden opportunity, myself Tanvir.',
        'I am Tanvir, completed SSC in 2017 and HSC in 2019.'
      ],
      tip: 'Skip "myself" and school years; lead with your current focus.'
    },
    {
      banglish: 'Please do the needful and revert back urgently!!',
      correct: 'Could you please review and confirm by 4 PM today?',
      wrong: [
        'Kindly do the needful as early as possible.',
        'Waiting eagerly for your kind revert back.'
      ],
      tip: 'Replace outdated "do the needful" with a clear action and time.'
    },
    {
      banglish: 'Your comment is confusing, what is meaning of punchier?',
      correct: 'By "punchier", should I trim the intro or lead with the chart?',
      wrong: [
        'Sir I did not understand, please rewrite one line for sample.',
        'Explain in simple words what you want.'
      ],
      tip: 'Propose two concrete options so busy reviewers can reply fast.'
    },
    {
      banglish: 'Today I cannot attend class because of loose motion.',
      correct: 'I am unwell with a stomach bug today and will catch up on notes.',
      wrong: [
        'I have heavy loose motion so I am absent today.',
        'Sorry sir, stomach problem happened suddenly.'
      ],
      tip: 'Use "unwell" or "stomach bug" in academic and office emails.'
    },
    {
      banglish: 'Bhaiya vacancy came out! Refer me fast.',
      correct: 'I saw your team opened a role—if it fits, I would be grateful for a referral.',
      wrong: [
        'Respected sir, please forward my CV to HR today.',
        'Can you guarantee interview if I apply through you?'
      ],
      tip: 'Make referrals zero-pressure and include your role + proof link.'
    }
  ];

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  async function ensurePracticeLoaded() {
    if (practiceBank) return practiceBank;
    if (practiceLoadPromise) return practiceLoadPromise;
    practiceLoadPromise = (async () => {
      try {
        const res = await fetchJsonAsset('./data/practice.json');
        if (res.ok) {
          practiceBank = await res.json();
        }
      } catch (err) {
        console.warn('Could not load practice.json, using built-in fallback.', err);
      }
      // Also quietly load remaining curriculum tracks so Sprint has 225+ items
      if (curriculum && Array.isArray(curriculum.tracks)) {
        await Promise.allSettled(curriculum.tracks.map((t) => ensureTrackLoaded(t.id)));
      }
      return practiceBank;
    })();
    return practiceLoadPromise;
  }

  function getActiveTypingPacks() {
    if (practiceBank && practiceBank.typingPacks && Object.keys(practiceBank.typingPacks).length > 0) {
      return practiceBank.typingPacks;
    }
    return TYPING_PACKS;
  }

  function getActiveSpeakingPrompts(category) {
    const list = (practiceBank && Array.isArray(practiceBank.speakingPrompts) && practiceBank.speakingPrompts.length > 0)
      ? practiceBank.speakingPrompts
      : SPEAKING_PROMPTS;
    if (!category || category === 'All') return list;
    const filtered = list.filter((p) => p.category === category);
    return filtered.length ? filtered : list;
  }

  function getTypingPassage(packKey, index) {
    const packs = getActiveTypingPacks();
    if (packKey === 'mix') {
      const all = [];
      Object.values(packs).forEach((p) => {
        if (Array.isArray(p.passages)) all.push(...p.passages);
      });
      if (!all.length) return TYPING_PACKS.office.passages[0];
      return all[index % all.length];
    }
    const pack = packs[packKey] || packs.office || TYPING_PACKS.office;
    return pack.passages[index % pack.passages.length];
  }

  function ensureTypingRuntime() {
    if (!typingRuntime) {
      typingRuntime = {
        packKey: 'office',
        passageIdx: Math.floor(Math.random() * 20),
        durationSec: 60, // 15 | 30 | 60 | 120 | 0 (untimed)
        status: 'idle', // 'idle' | 'running' | 'done'
        typed: '',
        startedAt: 0,
        remainingSec: 60,
        totalKeystrokes: 0,
        wrongKeystrokes: 0,
        timerId: null,
        result: null
      };
    }
    return typingRuntime;
  }

  function ensureSpeakingRuntime() {
    if (!speakingRuntime) {
      speakingRuntime = {
        mode: 'accuracy', // 'accuracy' | 'fluency'
        category: 'All',
        promptIdx: Math.floor(Math.random() * 12),
        customTarget: '',
        isListening: false,
        transcript: '',
        interim: '',
        startedAt: 0,
        elapsedSec: 0,
        timerId: null,
        recognition: null,
        mediaRecorder: null,
        audioChunks: [],
        recordedUrl: '',
        result: null
      };
    }
    if (window.__vashaSpeakingPrompt) {
      speakingRuntime.mode = 'accuracy';
      speakingRuntime.customTarget = window.__vashaSpeakingPrompt;
      speakingRuntime.transcript = '';
      speakingRuntime.interim = '';
      speakingRuntime.result = null;
      window.__vashaSpeakingPrompt = '';
    }
    return speakingRuntime;
  }

  function ensureDrillRuntime() {
    if (!drillRuntime) {
      drillRuntime = {
        status: 'idle', // 'idle' | 'running' | 'done'
        timeLeft: 60,
        score: 0,
        streak: 0,
        answered: 0,
        correctCount: 0,
        currentItem: null,
        lastFeedback: null,
        timerId: null,
        pool: [],
        poolCursor: 0
      };
    }
    return drillRuntime;
  }

  function renderPracticeView() {
    const activeTab = state.activePracticeTab || 'typing';
    const stats = state.practiceStats || {};

    mainEl.innerHTML = `
      <div class="view-enter space-y-6 pb-8">
        <!-- Top Back & Studio Header -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <button type="button" id="practice-back-btn" class="btn-ghost -ml-2">
            ${ICONS.arrowLeft}
            <span>Back to Roadmap</span>
          </button>
          <div class="flex flex-wrap items-center gap-2 text-xs text-muted tabular-nums">
            <span class="rounded-full border border-line bg-white px-2.5 py-1">Best Typing: <strong class="text-ink">${stats.typingBestWpm || 0} WPM</strong></span>
            <span class="rounded-full border border-line bg-white px-2.5 py-1">Best Speaking: <strong class="text-ink">${stats.speakingBestAccuracy || 0}%</strong></span>
            <span class="rounded-full border border-line bg-white px-2.5 py-1">Best Listening: <strong class="text-ink">${stats.listeningBestAccuracy || 0}%</strong></span>
          </div>
        </div>

        <section class="dock-card overflow-hidden p-5 sm:p-6">
          <div class="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div class="min-w-0">
              <p class="font-display text-xs font-semibold uppercase tracking-widest accent-text">Multi-Purpose Skill Studio</p>
              <h1 class="font-display mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl break-words">${getUserPossessive() ? escapeHtml(getUserPossessive()) + ' ' : ''}Practice Lab</h1>
              <p class="mt-1 text-sm text-muted leading-relaxed">Train real-world typing speed, spoken pronunciation, active listening &amp; dictation, and 60-second fluency reflexes.</p>
            </div>
          </div>

          <!-- 7 Practice Mode Tabs -->
          <div role="tablist" aria-label="Practice Lab modules" class="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-[#F3F1EC] p-1.5 sm:grid-cols-4 lg:grid-cols-7">
            <button type="button" role="tab" aria-selected="${activeTab === 'typing'}" data-practice-tab="typing"
              class="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold transition sm:text-sm ${
                activeTab === 'typing' ? 'border-[var(--accent-border)] bg-white text-ink shadow-sm' : 'border-transparent text-muted hover:text-ink'
              }">
              ${ICONS.keyboard}
              <span class="truncate">Typing</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'speaking'}" data-practice-tab="speaking"
              class="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold transition sm:text-sm ${
                activeTab === 'speaking' ? 'border-[var(--accent-border)] bg-white text-ink shadow-sm' : 'border-transparent text-muted hover:text-ink'
              }">
              ${ICONS.mic}
              <span class="truncate">Speaking</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'listening'}" data-practice-tab="listening"
              class="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold transition sm:text-sm ${
                activeTab === 'listening' ? 'border-[var(--accent-border)] bg-white text-ink shadow-sm' : 'border-transparent text-muted hover:text-ink'
              }">
              ${ICONS.speaker}
              <span class="truncate">Listening</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'drills'}" data-practice-tab="drills"
              class="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold transition sm:text-sm ${
                activeTab === 'drills' ? 'border-[var(--accent-border)] bg-white text-ink shadow-sm' : 'border-transparent text-muted hover:text-ink'
              }">
              ${ICONS.zap}
              <span class="truncate">Sprint</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'grammar'}" data-practice-tab="grammar"
              class="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold transition sm:text-sm ${
                activeTab === 'grammar' ? 'border-[var(--accent-border)] bg-white text-ink shadow-sm' : 'border-transparent text-muted hover:text-ink'
              }">
              ${ICONS.spark}
              <span class="truncate">${getUiLang() === 'bn' ? 'গ্রামার চেকার' : 'Grammar'}</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'translator'}" data-practice-tab="translator"
              class="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold transition sm:text-sm ${
                activeTab === 'translator' ? 'border-[var(--accent-border)] bg-white text-ink shadow-sm' : 'border-transparent text-muted hover:text-ink'
              }">
              ${ICONS.globe || ICONS.search}
              <span class="truncate">${getUiLang() === 'bn' ? 'অনুবাদক' : 'Translate'}</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'toolkit'}" data-practice-tab="toolkit"
              class="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold transition sm:text-sm ${
                activeTab === 'toolkit' ? 'border-[var(--accent-border)] bg-white text-ink shadow-sm' : 'border-transparent text-muted hover:text-ink'
              }">
              ${ICONS.pen}
              <span class="truncate">Toolkit</span>
            </button>
          </div>
        </section>

        <div id="practice-tab-body"></div>
      </div>
    `;

    const backBtn = document.getElementById('practice-back-btn');
    if (backBtn) backBtn.addEventListener('click', goBack);

    mainEl.querySelectorAll('[data-practice-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.practiceTab;
        if (nextTab === state.activePracticeTab) return;
        playSound('tap');
        stopSpeaking();
        cleanupPracticeTimers();
        state.activePracticeTab = nextTab;
        state.scrollY = 0;
        saveState({ keepScroll: true });
        pushHistorySnapshot();
        renderPracticeView();
      });
    });

    const bodyEl = document.getElementById('practice-tab-body');
    const renderActiveTab = () => {
      if (activeTab === 'speaking') {
        renderSpeakingLab(bodyEl);
      } else if (activeTab === 'listening') {
        renderListeningLab(bodyEl);
      } else if (activeTab === 'drills') {
        renderDrillsLab(bodyEl);
      } else if (activeTab === 'grammar') {
        renderGrammarCheckerLab(bodyEl);
      } else if (activeTab === 'translator') {
        renderTranslatorLab(bodyEl);
      } else if (activeTab === 'toolkit') {
        renderToolkitLab(bodyEl);
      } else {
        renderTypingLab(bodyEl);
      }
    };

    if (!practiceBank) {
      bodyEl.innerHTML = `
        <div class="dock-card p-8 text-center">
          <p class="font-display text-base font-semibold text-ink">Loading Practice Bank…</p>
          <p class="mt-1 text-xs text-muted">Preparing 120 typing passages, 72 speaking prompts, and 225+ sprint drills.</p>
        </div>
      `;
      ensurePracticeLoaded().then(() => {
        if (state.activeView === 'practice' && (state.activePracticeTab || 'typing') === activeTab) {
          renderActiveTab();
        }
      });
    } else {
      renderActiveTab();
    }
  }

  // ---------------------------------------------------------------------------
  // Practice Module 1: Typing Speed & Accuracy Lab
  // ---------------------------------------------------------------------------
  function computeTypingMetrics(rt, targetText) {
    const typed = rt.typed || '';
    let correctChars = 0;
    let errorChars = 0;
    for (let i = 0; i < typed.length; i += 1) {
      if (typed[i] === targetText[i]) correctChars += 1;
      else errorChars += 1;
    }
    const elapsedMs = rt.startedAt ? Math.max(1000, Date.now() - rt.startedAt) : 1000;
    const elapsedMin = elapsedMs / 60000;
    const grossWpm = typed.length > 0 ? Math.round((correctChars / 5) / elapsedMin) : 0;
    const totalAttempts = Math.max(1, rt.totalKeystrokes || typed.length);
    const accuracy = typed.length === 0
      ? 100
      : Math.max(0, Math.min(100, Math.round(((totalAttempts - rt.wrongKeystrokes) / totalAttempts) * 100)));
    return { correctChars, errorChars, wpm: grossWpm, accuracy, elapsedSec: Math.round(elapsedMs / 1000) };
  }

  function renderTypingCharsHtml(targetText, typed) {
    let html = '';
    for (let i = 0; i < targetText.length; i += 1) {
      const ch = escapeHtml(targetText[i]);
      if (i < typed.length) {
        if (typed[i] === targetText[i]) {
          html += `<span class="typing-char-correct">${ch}</span>`;
        } else {
          html += `<span class="typing-char-wrong">${ch === ' ' ? '&nbsp;' : ch}</span>`;
        }
      } else if (i === typed.length) {
        html += `<span class="typing-char-current">${ch}</span>`;
      } else {
        html += `<span class="typing-char-pending">${ch}</span>`;
      }
    }
    return html;
  }

  function renderTypingLab(container) {
    if (!container) return;
    const rt = ensureTypingRuntime();
    const packs = getActiveTypingPacks();
    const targetText = getTypingPassage(rt.packKey, rt.passageIdx);
    const live = computeTypingMetrics(rt, targetText);
    const stats = state.practiceStats || {};

    const packButtonsHtml = [
      ...Object.entries(packs).map(([key, pack]) => ({ key, label: pack.label })),
      { key: 'mix', label: 'All Packs Mix' }
    ]
      .map((p) => `
        <button type="button" data-typing-pack="${escapeHtml(p.key)}" class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
          rt.packKey === p.key ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted hover:text-ink'
        }">${escapeHtml(p.label)}</button>
      `)
      .join('');

    const durationButtonsHtml = [
      { sec: 15, label: '15s Sprint' },
      { sec: 30, label: '30s Focus' },
      { sec: 60, label: '60s Test' },
      { sec: 120, label: '120s Marathon' },
      { sec: 0, label: 'Untimed' }
    ]
      .map((d) => `
        <button type="button" data-typing-dur="${d.sec}" class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
          rt.durationSec === d.sec ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted hover:text-ink'
        }">${d.label}</button>
      `)
      .join('');

    const historyHtml = (stats.typingHistory || []).length
      ? `
        <div class="mt-5 border-t border-line pt-4">
          <p class="text-xs font-semibold uppercase tracking-wider text-muted">Recent Runs</p>
          <div class="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            ${stats.typingHistory.slice(0, 4).map((h) => `
              <div class="rounded-xl border border-line bg-paper px-3 py-2">
                <p class="font-display text-base font-bold text-ink tabular-nums">${h.wpm} WPM</p>
                <p class="text-[11px] text-muted tabular-nums">${h.accuracy}% acc · ${escapeHtml(h.modeLabel)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `
      : '';

    container.innerHTML = `
      <div class="dock-card overflow-hidden p-5 sm:p-7 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-1.5">${packButtonsHtml}</div>
          <div class="flex flex-wrap items-center gap-1.5">${durationButtonsHtml}</div>
        </div>

        <!-- Live Telemetry Strip -->
        <div class="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          <div class="min-w-0 rounded-xl border border-line bg-paper px-3 py-2.5 sm:px-3.5">
            <p class="truncate text-[11px] font-medium text-muted">Speed</p>
            <p id="typing-live-wpm" class="font-display text-lg font-bold text-ink tabular-nums sm:text-xl">${rt.result ? rt.result.wpm : live.wpm} <span class="text-xs font-normal text-muted">WPM</span></p>
          </div>
          <div class="min-w-0 rounded-xl border border-line bg-paper px-3 py-2.5 sm:px-3.5">
            <p class="truncate text-[11px] font-medium text-muted">Accuracy</p>
            <p id="typing-live-acc" class="font-display text-lg font-bold accent-text tabular-nums sm:text-xl">${rt.result ? rt.result.accuracy : live.accuracy}%</p>
          </div>
          <div class="min-w-0 rounded-xl border border-line bg-paper px-3 py-2.5 sm:px-3.5">
            <p class="truncate text-[11px] font-medium text-muted">${rt.durationSec > 0 ? 'Time Left' : 'Progress'}</p>
            <p id="typing-live-time" class="font-display text-lg font-bold text-ink tabular-nums sm:text-xl">${
              rt.durationSec > 0
                ? (rt.status === 'running' ? rt.remainingSec : rt.status === 'done' ? 0 : rt.durationSec) + 's'
                : Math.round((rt.typed.length / Math.max(1, targetText.length)) * 100) + '%'
            }</p>
          </div>
          <div class="hidden min-w-0 rounded-xl border border-line bg-paper px-3.5 py-2.5 sm:block">
            <p class="truncate text-[11px] font-medium text-muted">Personal Best</p>
            <p class="font-display text-xl font-bold text-ink tabular-nums">${stats.typingBestWpm || 0} <span class="text-xs font-normal text-muted">WPM</span></p>
          </div>
        </div>

        ${
          rt.status === 'done' && rt.result
            ? `
              <div class="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div class="min-w-0">
                    <p class="text-xs font-semibold uppercase tracking-wider accent-text">${rt.result.isNewBest ? 'New Personal Best!' : 'Typing Run Complete'}</p>
                    <h2 class="font-display mt-1 text-xl font-bold text-ink tabular-nums sm:text-2xl">${rt.result.wpm} WPM · ${rt.result.accuracy}% Accuracy</h2>
                    <p class="mt-1 text-sm text-stone-700">Typed ${rt.result.correctChars} correct characters in ${rt.result.elapsedSec}s (+${rt.result.xpEarned} XP).</p>
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <button type="button" id="typing-retry-btn" class="btn-secondary text-sm">Retry Same</button>
                    <button type="button" id="typing-next-btn" class="btn-primary text-sm">Next Passage ${ICONS.arrowRight}</button>
                  </div>
                </div>
              </div>
            `
            : `
              <!-- Interactive Typing Stage (Desktop + Mobile Keyboard Friendly) -->
              <div id="typing-stage" class="typing-stage">
                <textarea id="typing-input" class="typing-hidden-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Type the displayed English sentence"></textarea>
                <div id="typing-chars-display" class="typing-chars-display" aria-hidden="true">${renderTypingCharsHtml(targetText, rt.typed)}</div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3">
                <p class="text-xs text-muted">Tap the text box and start typing—the timer starts on your first keystroke.</p>
                <div class="flex flex-wrap items-center gap-2">
                  <button type="button" data-speak-typing class="btn-secondary px-3 py-1.5 text-xs">
                    ${ICONS.speaker}
                    <span>Listen</span>
                  </button>
                  <button type="button" id="typing-reset-btn" class="btn-secondary px-3 py-1.5 text-xs">
                    ${ICONS.refresh}
                    <span>New Passage</span>
                  </button>
                </div>
              </div>
            `
        }

        ${historyHtml}
      </div>
    `;

    bindTypingEvents(container, targetText);
  }

  function finishTypingRun(container, targetText) {
    const rt = ensureTypingRuntime();
    if (rt.timerId) {
      clearInterval(rt.timerId);
      rt.timerId = null;
    }
    rt.status = 'done';
    const metrics = computeTypingMetrics(rt, targetText);
    const isNewBest = metrics.wpm > (state.practiceStats.typingBestWpm || 0) && metrics.accuracy >= 70;
    const xpEarned = Math.max(10, Math.min(45, Math.round(metrics.wpm * 0.45 + metrics.accuracy * 0.1)));

    if (isNewBest) {
      state.practiceStats.typingBestWpm = metrics.wpm;
    }
    state.practiceStats.typingTestsCount = (state.practiceStats.typingTestsCount || 0) + 1;
    state.practiceStats.typingHistory = [
      {
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        modeLabel: rt.durationSec > 0 ? rt.durationSec + 's' : 'Practice',
        date: new Date().toISOString()
      },
      ...(state.practiceStats.typingHistory || [])
    ].slice(0, 12);

    rt.result = { ...metrics, isNewBest, xpEarned };
    bumpDailyQuest('practice');
    bumpSkillXp('typing', xpEarned);
    const stageEl = document.getElementById('typing-stage');
    awardXp(xpEarned, stageEl, isNewBest);
    saveState({ keepScroll: true });
    renderTypingLab(container);
  }

  function bindTypingEvents(container, targetText) {
    const rt = ensureTypingRuntime();

    container.querySelectorAll('[data-typing-pack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        if (rt.timerId) { clearInterval(rt.timerId); rt.timerId = null; }
        rt.packKey = btn.dataset.typingPack;
        rt.passageIdx = 0;
        rt.status = 'idle';
        rt.typed = '';
        rt.startedAt = 0;
        rt.remainingSec = rt.durationSec;
        rt.totalKeystrokes = 0;
        rt.wrongKeystrokes = 0;
        rt.result = null;
        renderTypingLab(container);
      });
    });

    container.querySelectorAll('[data-typing-dur]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        if (rt.timerId) { clearInterval(rt.timerId); rt.timerId = null; }
        rt.durationSec = Number(btn.dataset.typingDur) || 0;
        rt.status = 'idle';
        rt.typed = '';
        rt.startedAt = 0;
        rt.remainingSec = rt.durationSec;
        rt.totalKeystrokes = 0;
        rt.wrongKeystrokes = 0;
        rt.result = null;
        renderTypingLab(container);
      });
    });

    const speakBtn = container.querySelector('[data-speak-typing]');
    if (speakBtn) {
      speakBtn.addEventListener('click', () => speakText(targetText, speakBtn));
    }

    const resetBtn = document.getElementById('typing-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        playSound('tap');
        if (rt.timerId) { clearInterval(rt.timerId); rt.timerId = null; }
        rt.passageIdx += 1;
        rt.status = 'idle';
        rt.typed = '';
        rt.startedAt = 0;
        rt.remainingSec = rt.durationSec;
        rt.totalKeystrokes = 0;
        rt.wrongKeystrokes = 0;
        rt.result = null;
        renderTypingLab(container);
      });
    }

    const retryBtn = document.getElementById('typing-retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        playSound('tap');
        rt.status = 'idle';
        rt.typed = '';
        rt.startedAt = 0;
        rt.remainingSec = rt.durationSec;
        rt.totalKeystrokes = 0;
        rt.wrongKeystrokes = 0;
        rt.result = null;
        renderTypingLab(container);
      });
    }

    const nextBtn = document.getElementById('typing-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        playSound('tap');
        rt.passageIdx += 1;
        rt.status = 'idle';
        rt.typed = '';
        rt.startedAt = 0;
        rt.remainingSec = rt.durationSec;
        rt.totalKeystrokes = 0;
        rt.wrongKeystrokes = 0;
        rt.result = null;
        renderTypingLab(container);
      });
    }

    const stage = document.getElementById('typing-stage');
    const input = document.getElementById('typing-input');
    const charsEl = document.getElementById('typing-chars-display');
    const wpmEl = document.getElementById('typing-live-wpm');
    const accEl = document.getElementById('typing-live-acc');
    const timeEl = document.getElementById('typing-live-time');

    if (stage && input) {
      stage.addEventListener('click', () => input.focus());
      input.addEventListener('focus', () => stage.classList.add('is-focused'));
      input.addEventListener('blur', () => stage.classList.remove('is-focused'));
      input.value = rt.typed;

      input.addEventListener('input', () => {
        if (rt.status === 'done') return;
        const val = input.value.slice(0, targetText.length);
        input.value = val;

        if (rt.status === 'idle' && val.length > 0) {
          rt.status = 'running';
          rt.startedAt = Date.now();
          if (rt.durationSec > 0) {
            rt.remainingSec = rt.durationSec;
            rt.timerId = setInterval(() => {
              const elapsed = Math.floor((Date.now() - rt.startedAt) / 1000);
              rt.remainingSec = Math.max(0, rt.durationSec - elapsed);
              if (timeEl) timeEl.textContent = rt.remainingSec + 's';
              const liveNow = computeTypingMetrics(rt, targetText);
              if (wpmEl) wpmEl.innerHTML = `${liveNow.wpm} <span class="text-xs font-normal text-muted">WPM</span>`;
              if (rt.remainingSec <= 0) {
                finishTypingRun(container, targetText);
              }
            }, 250);
          }
        }

        if (val.length > rt.typed.length) {
          const addedCount = val.length - rt.typed.length;
          rt.totalKeystrokes += addedCount;
          for (let i = rt.typed.length; i < val.length; i += 1) {
            if (val[i] !== targetText[i]) rt.wrongKeystrokes += 1;
          }
        }
        rt.typed = val;

        if (charsEl) charsEl.innerHTML = renderTypingCharsHtml(targetText, rt.typed);
        const liveNow = computeTypingMetrics(rt, targetText);
        if (wpmEl) wpmEl.innerHTML = `${liveNow.wpm} <span class="text-xs font-normal text-muted">WPM</span>`;
        if (accEl) accEl.textContent = liveNow.accuracy + '%';
        if (rt.durationSec === 0 && timeEl) {
          timeEl.textContent = Math.round((rt.typed.length / Math.max(1, targetText.length)) * 100) + '%';
        }

        if (rt.typed.length >= targetText.length) {
          finishTypingRun(container, targetText);
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Practice Module 2: Speaking Test & Fluency Mic
  // ---------------------------------------------------------------------------
  function scoreSpokenWords(target, spoken) {
    const cleanWords = (s) =>
      String(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9'\s]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    const targetWords = cleanWords(target);
    const spokenWords = cleanWords(spoken);
    const spokenSet = new Set(spokenWords);

    const wordResults = targetWords.map((w) => ({
      word: w,
      matched: spokenSet.has(w)
    }));
    const matchedCount = wordResults.filter((x) => x.matched).length;
    const accuracy = targetWords.length ? Math.round((matchedCount / targetWords.length) * 100) : 0;

    const fillers = spokenWords.filter((w) => ['um', 'uh', 'basically', 'actually', 'like'].includes(w)).length;
    return { wordResults, accuracy, spokenCount: spokenWords.length, fillers };
  }

  function renderSpeakingLab(container) {
    if (!container) return;
    const rt = ensureSpeakingRuntime();
    const categoryList = ['All', 'Daily', 'Campus & Viva', 'Office & Meetings', 'Interviews & STAR', 'Client & Negotiation', 'IELTS & Debate'];
    const promptList = getActiveSpeakingPrompts(rt.category);
    const promptObj = promptList[rt.promptIdx % promptList.length];
    const targetSentence = rt.customTarget || promptObj.target;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const hasSpeechRec = Boolean(SpeechRec);
    const hasMediaRec = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

    const categoryChipsHtml = categoryList
      .map((cat) => `
        <button type="button" data-spk-cat="${escapeHtml(cat)}" class="rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
          (rt.category || 'All') === cat ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted hover:text-ink'
        }">${escapeHtml(cat)}</button>
      `)
      .join('');

    const resultHtml = rt.result
      ? `
        <div class="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider accent-text">Speaking Evaluation</p>
              <h3 class="font-display text-2xl font-bold text-ink tabular-nums">
                ${rt.mode === 'accuracy' ? rt.result.accuracy + '% Match' : rt.result.spokenCount + ' Words Spoken'}
                · ${rt.result.paceWpm} WPM
              </h3>
            </div>
            <span class="rounded-full border border-[var(--accent-border)] bg-white px-3 py-1 text-xs font-semibold accent-text">+${rt.result.xpEarned} XP</span>
          </div>
          ${
            rt.mode === 'accuracy' && rt.result.wordResults.length
              ? `
                <div class="flex flex-wrap gap-1.5 pt-1">
                  ${rt.result.wordResults.map((w) => `
                    <span class="rounded-md px-2 py-0.5 text-xs font-medium ${
                      w.matched ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900 underline'
                    }">${escapeHtml(w.word)}</span>
                  `).join('')}
                </div>
              `
              : `<p class="text-xs text-stone-700">Filler words detected (um/uh/actually/basically): <strong>${rt.result.fillers}</strong>. Ideal calm speaking pace is 115–145 WPM.</p>`
          }
        </div>
      `
      : '';

    container.innerHTML = `
      <div class="dock-card overflow-hidden p-5 sm:p-7 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" data-spk-mode="accuracy" class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              rt.mode === 'accuracy' ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted hover:text-ink'
            }">Pronunciation Match</button>
            <button type="button" data-spk-mode="fluency" class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              rt.mode === 'fluency' ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted hover:text-ink'
            }">45s Interview Fluency</button>
          </div>
          <button type="button" id="spk-next-prompt-btn" class="btn-secondary px-3 py-1.5 text-xs">
            ${ICONS.refresh}
            <span>Next Prompt</span>
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">${categoryChipsHtml}</div>

        <!-- Prompt Card -->
        <div class="rounded-2xl border border-line bg-paper p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold accent-text">
                ${rt.customTarget ? 'Phrase Pulse' : escapeHtml(promptObj.level)}
              </span>
              ${!rt.customTarget && promptObj.category ? `<span class="rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-medium text-muted">${escapeHtml(promptObj.category)}</span>` : ''}
            </div>
            ${
              rt.mode === 'accuracy'
                ? `<button type="button" id="spk-listen-target-btn" class="btn-secondary px-3 py-1 text-xs">${ICONS.speaker}<span>Hear Model</span></button>`
                : `<span class="text-xs font-medium text-muted tabular-nums">Target: 30–45 seconds</span>`
            }
          </div>
          <p class="font-display mt-3 break-words text-lg font-semibold leading-snug text-ink sm:text-xl">
            ${escapeHtml(rt.mode === 'accuracy' ? targetSentence : promptObj.interviewPrompt)}
          </p>
          ${rt.mode === 'accuracy' && !rt.customTarget && promptObj.bangla ? `<p class="font-bangla mt-1.5 break-words text-sm text-muted">${escapeHtml(promptObj.bangla)}</p>` : ''}
          ${
            rt.mode === 'fluency' && Array.isArray(promptObj.keywords) && promptObj.keywords.length
              ? `<p class="mt-2.5 text-xs text-muted">Suggested power words: <span class="font-medium text-ink">${promptObj.keywords.map((k) => escapeHtml(k)).join(' · ')}</span></p>`
              : ''
          }
        </div>

        <!-- Live Mic Controls & Waveform -->
        <div class="flex flex-col items-center justify-center gap-4 rounded-2xl border border-line bg-white p-6 text-center">
          <div class="voice-wave ${rt.isListening ? 'is-active accent-text' : 'text-stone-400'}" aria-hidden="true">
            <span class="voice-wave-bar"></span>
            <span class="voice-wave-bar"></span>
            <span class="voice-wave-bar"></span>
            <span class="voice-wave-bar"></span>
            <span class="voice-wave-bar"></span>
          </div>

          <button type="button" id="spk-mic-btn" class="mic-pulse-ring ${rt.isListening ? 'is-recording btn-secondary border-red-300 bg-red-50 text-red-800' : 'btn-primary'} px-6 py-3 text-sm">
            ${rt.isListening ? ICONS.stop : ICONS.mic}
            <span>${rt.isListening ? 'Stop & Score (' + rt.elapsedSec + 's)' : hasSpeechRec ? 'Tap to Speak' : hasMediaRec ? 'Record & Play Back' : 'Start Timed Read-Aloud'}</span>
          </button>

          ${
            !hasSpeechRec
              ? `<p class="max-w-md text-[11px] text-muted">Live speech-to-text requires Chrome, Edge, or Safari. ${hasMediaRec ? 'You can still record your voice and play it back below!' : 'Use the timer to practice pacing out loud.'}</p>`
              : '<p class="text-xs text-muted">Speak clearly in English; tap Stop when finished to see your word match &amp; pace.</p>'
          }

          ${
            (rt.isListening || rt.transcript || rt.interim)
              ? `
                <div class="w-full rounded-xl border border-line bg-paper p-3.5 text-left">
                  <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${rt.isListening ? 'Listening Live…' : 'Transcript'}</p>
                  <p class="live-transcript-text mt-1 text-sm text-ink">${escapeHtml(rt.transcript)} <span class="text-muted">${escapeHtml(rt.interim)}</span>${!rt.transcript && !rt.interim && rt.isListening ? '<span class="text-muted italic">Speak into your microphone…</span>' : ''}</p>
                </div>
              `
              : ''
          }

          ${
            rt.recordedUrl
              ? `
                <div class="w-full rounded-xl border border-line bg-paper p-3 text-left">
                  <p class="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Your Voice Playback</p>
                  <audio controls src="${rt.recordedUrl}" class="w-full"></audio>
                </div>
              `
              : ''
          }
        </div>

        ${resultHtml}
      </div>
    `;

    bindSpeakingEvents(container, targetSentence);
  }

  function finalizeSpeakingAttempt(container, targetSentence) {
    const rt = ensureSpeakingRuntime();
    if (rt.timerId) { clearInterval(rt.timerId); rt.timerId = null; }
    if (!rt.isListening && rt.result) return;
    rt.isListening = false;
    rt.userStopped = true;
    const elapsedSec = Math.max(2, rt.elapsedSec || Math.round((Date.now() - (rt.startedAt || Date.now())) / 1000));
    const spokenText = [rt.transcript, rt.segmentFinal, rt.interim].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    rt.transcript = spokenText;
    rt.segmentFinal = '';
    rt.interim = '';
    const evalRes = scoreSpokenWords(targetSentence, spokenText);
    const paceWpm = spokenText ? Math.round((evalRes.spokenCount / elapsedSec) * 60) : 0;
    const xpEarned = spokenText ? Math.max(12, Math.min(35, Math.round(evalRes.accuracy * 0.25 + 10))) : 10;

    if (rt.mode === 'accuracy' && evalRes.accuracy > (state.practiceStats.speakingBestAccuracy || 0)) {
      state.practiceStats.speakingBestAccuracy = evalRes.accuracy;
    }
    state.practiceStats.speakingTestsCount = (state.practiceStats.speakingTestsCount || 0) + 1;
    rt.result = { ...evalRes, paceWpm, xpEarned };
    bumpDailyQuest('practice');
    bumpSkillXp('speaking', xpEarned);
    const micBtn = document.getElementById('spk-mic-btn');
    awardXp(xpEarned, micBtn, evalRes.accuracy >= 85);
    saveState({ keepScroll: true });
    renderSpeakingLab(container);
  }

  function bindSpeakingEvents(container, targetSentence) {
    const rt = ensureSpeakingRuntime();

    container.querySelectorAll('[data-spk-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        cleanupPracticeTimers();
        rt.category = btn.dataset.spkCat || 'All';
        rt.promptIdx = 0;
        rt.customTarget = '';
        rt.transcript = '';
        rt.interim = '';
        rt.result = null;
        rt.isListening = false;
        renderSpeakingLab(container);
      });
    });

    container.querySelectorAll('[data-spk-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        cleanupPracticeTimers();
        rt.mode = btn.dataset.spkMode;
        rt.customTarget = '';
        rt.transcript = '';
        rt.interim = '';
        rt.result = null;
        rt.isListening = false;
        renderSpeakingLab(container);
      });
    });

    const nextPromptBtn = document.getElementById('spk-next-prompt-btn');
    if (nextPromptBtn) {
      nextPromptBtn.addEventListener('click', () => {
        playSound('tap');
        cleanupPracticeTimers();
        rt.promptIdx += 1;
        rt.customTarget = '';
        rt.transcript = '';
        rt.interim = '';
        rt.recordedUrl = '';
        rt.result = null;
        rt.isListening = false;
        renderSpeakingLab(container);
      });
    }

    const listenBtn = document.getElementById('spk-listen-target-btn');
    if (listenBtn) {
      listenBtn.addEventListener('click', () => speakText(targetSentence, listenBtn));
    }

    const micBtn = document.getElementById('spk-mic-btn');
    if (micBtn) {
      micBtn.addEventListener('click', async () => {
        if (rt.isListening) {
          rt.userStopped = true;
          if (rt.recognition) {
            const activeRec = rt.recognition;
            rt.recognition = null;
            try { activeRec.stop(); } catch (e) {}
          }
          if (rt.mediaRecorder && rt.mediaRecorder.state === 'recording') {
            try { rt.mediaRecorder.stop(); } catch (e) {}
          }
          finalizeSpeakingAttempt(container, targetSentence);
          return;
        }

        const wasSpeaking = 'speechSynthesis' in window && window.speechSynthesis.speaking;
        stopSpeaking();
        if (wasSpeaking) {
          await new Promise((r) => setTimeout(r, 160));
        }

        rt.transcript = '';
        rt.segmentFinal = '';
        rt.interim = '';
        rt.result = null;
        rt.elapsedSec = 0;
        rt.startedAt = Date.now();
        rt.userStopped = false;
        rt.isListening = true;

        const isAndroid = /Android/i.test(navigator.userAgent || '');
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

        const startFallbackMediaRecorder = async () => {
          if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)) {
            return false;
          }
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            rt.audioChunks = [];
            const mr = new MediaRecorder(stream);
            mr.ondataavailable = (ev) => { if (ev.data.size > 0) rt.audioChunks.push(ev.data); };
            mr.onstop = () => {
              stream.getTracks().forEach((t) => t.stop());
              const blob = new Blob(rt.audioChunks, { type: 'audio/webm' });
              rt.recordedUrl = URL.createObjectURL(blob);
              renderSpeakingLab(container);
            };
            rt.mediaRecorder = mr;
            mr.start();
            return true;
          } catch (err) {
            return false;
          }
        };

        if (SpeechRec) {
          const launchRecognition = () => {
            if (!rt.isListening || rt.userStopped) return;
            try {
              const rec = new SpeechRec();
              rec.lang = 'en-US';
              // Android Chrome duplicates words in continuous mode; single-utterance + auto-restart is clean
              rec.continuous = !isAndroid;
              rec.interimResults = true;
              rec.maxAlternatives = 1;

              rec.onresult = (event) => {
                let segFinal = '';
                let segInterim = '';
                for (let i = 0; i < event.results.length; i += 1) {
                  const res = event.results[i];
                  if (res.isFinal) segFinal += res[0].transcript + ' ';
                  else segInterim += res[0].transcript;
                }
                rt.segmentFinal = segFinal.trim();
                rt.interim = segInterim.trim();
                const liveBox = container.querySelector('.live-transcript-text');
                if (liveBox) {
                  liveBox.textContent = [rt.transcript, rt.segmentFinal, rt.interim].filter(Boolean).join(' ').trim();
                }
              };

              rec.onerror = async (ev) => {
                if (!rt.isListening || rt.userStopped) return;
                if (ev.error === 'no-speech' && isAndroid) {
                  // Silence on Android: let onend auto-restart smoothly
                  return;
                }
                if (ev.error === 'not-allowed') {
                  showToast('Microphone permission denied. Allow mic access in browser settings.');
                  rt.isListening = false;
                  rt.userStopped = true;
                  if (rt.timerId) { clearInterval(rt.timerId); rt.timerId = null; }
                  renderSpeakingLab(container);
                  return;
                }
                if (ev.error === 'audio-capture' || ev.error === 'service-not-allowed' || ev.error === 'network') {
                  rt.recognition = null;
                  const ok = await startFallbackMediaRecorder();
                  if (!ok) {
                    showToast('Speech mic unavailable—running timed speaking practice.');
                  }
                }
              };

              rec.onend = () => {
                if (rt.segmentFinal) {
                  rt.transcript = [rt.transcript, rt.segmentFinal].filter(Boolean).join(' ').trim();
                  rt.segmentFinal = '';
                }
                if (!rt.isListening || rt.userStopped) {
                  if (rt.isListening) finalizeSpeakingAttempt(container, targetSentence);
                  return;
                }
                if (isAndroid) {
                  setTimeout(() => {
                    if (rt.isListening && !rt.userStopped) launchRecognition();
                  }, 120);
                } else {
                  finalizeSpeakingAttempt(container, targetSentence);
                }
              };

              rt.recognition = rec;
              rec.start();
            } catch (err) {
              startFallbackMediaRecorder();
            }
          };
          launchRecognition();
        } else {
          const ok = await startFallbackMediaRecorder();
          if (!ok) {
            showToast('Microphone unavailable—running timed speaking practice.');
          }
        }

        rt.timerId = setInterval(() => {
          rt.elapsedSec = Math.floor((Date.now() - rt.startedAt) / 1000);
          const btnSpan = document.querySelector('#spk-mic-btn span');
          if (btnSpan) btnSpan.textContent = 'Stop & Score (' + rt.elapsedSec + 's)';
        }, 500);

        renderSpeakingLab(container);
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Practice Module 3: Listening Practice (Dictation + Catch the Trap)
  // ---------------------------------------------------------------------------
  const LISTENING_TRAPS = [
    {
      audio: 'We originally booked Room 204, though because of the projector repair we moved to 308—unless too many register, in which case we use the Main Hall, and right now eighteen people signed up so 308 is fine.',
      question: 'Which room is actually being used?',
      options: ['Room 204', 'Room 308', 'Main Hall'],
      answerIdx: 1,
      tip: '"Originally" and "unless" were distractors—18 sign-ups kept it in Room 308.'
    },
    {
      audio: 'Our shuttle usually departs at eight-thirty, though on Thursdays it leaves five minutes earlier—so try to be at the gate by eight-fifteen just to be safe.',
      question: 'What time does the Thursday shuttle actually depart?',
      options: ['8:15 AM', '8:25 AM', '8:30 AM'],
      answerIdx: 1,
      tip: 'Five minutes earlier than 8:30 is 8:25; 8:15 is only when you should arrive.'
    },
    {
      audio: 'During our first call, probation was mentioned as three months, though the draft contract accidentally printed six months—we are correcting it back to three.',
      question: 'What is the confirmed probation length?',
      options: ['3 months', '6 months', '9 months'],
      answerIdx: 0,
      tip: 'Six months was the draft typo being corrected back to three.'
    },
    {
      audio: 'We planned to launch on Monday, however QA requested forty-eight extra hours, so we are shifting launch to Wednesday morning instead of Friday.',
      question: 'When is the confirmed launch day?',
      options: ['Monday', 'Wednesday', 'Friday'],
      answerIdx: 1,
      tip: 'Monday was the old plan and Friday was avoided—Wednesday morning is confirmed.'
    },
    {
      audio: 'For the fall semester, the lab fee is four thousand taka, though returning club members pay two thousand five hundred instead of three thousand.',
      question: 'How much does a returning club member pay?',
      options: ['2,500 taka', '3,000 taka', '4,000 taka'],
      answerIdx: 0,
      tip: '"Instead of three thousand" rules out 3,000—returning members pay 2,500.'
    },
    {
      audio: 'Thursday at ten AM Eastern works well for Dr. Chen, which is nine PM Dhaka time—not eight PM like last month before daylight saving.',
      question: 'What time is the call in Dhaka?',
      options: ['8:00 PM', '9:00 PM', '10:00 AM'],
      answerIdx: 1,
      tip: '8 PM was before daylight saving; 9 PM Dhaka time is confirmed.'
    }
  ];

  function getActiveListeningTraps(category) {
    const base = practiceBank && Array.isArray(practiceBank.listeningTraps) && practiceBank.listeningTraps.length > 0
      ? practiceBank.listeningTraps
      : LISTENING_TRAPS;
    if (!category || category === 'All') return base;
    const filtered = base.filter((item) => item.category === category);
    return filtered.length > 0 ? filtered : base;
  }

  function getActiveListeningDictations(category) {
    const dedicated = practiceBank && Array.isArray(practiceBank.listeningDictations)
      ? practiceBank.listeningDictations
      : [];
    const speaking = getActiveSpeakingPrompts('All');
    const combined = dedicated.length > 0 ? [...dedicated, ...speaking] : speaking;
    if (!category || category === 'All') return combined;
    const filtered = combined.filter((item) => item.category === category);
    return filtered.length > 0 ? filtered : combined;
  }

  function ensureListeningRuntime() {
    if (!listeningRuntime) {
      listeningRuntime = {
        mode: 'dictation', // 'dictation' | 'traps'
        category: 'All',
        promptIdx: Math.floor(Math.random() * 12),
        trapIdx: 0,
        rate: 0.95,
        typedText: '',
        checked: false,
        dictationResult: null,
        trapChoiceIdx: null,
        showTranscript: false
      };
    }
    return listeningRuntime;
  }

  function renderListeningLab(container) {
    if (!container) return;
    const rt = ensureListeningRuntime();
    const promptList = getActiveListeningDictations(rt.category);
    const trapList = getActiveListeningTraps(rt.category);
    const activePromptIdx = rt.promptIdx % promptList.length;
    const activeTrapIdx = rt.trapIdx % trapList.length;
    const promptObj = promptList[activePromptIdx];
    const trapObj = trapList[activeTrapIdx];
    const activeAudioText = rt.mode === 'traps' ? trapObj.audio : promptObj.target;

    const listenCategories = ['All', 'Daily Life', 'Campus & Viva', 'IELTS & Study', 'Interviews & HR', 'Office & Clients'];
    const categoryPillsHtml = listenCategories
      .map((cat) => `
        <button type="button" data-listen-category="${escapeHtml(cat)}" class="rounded-full border px-3 py-1 text-xs font-medium transition ${
          rt.category === cat ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text font-semibold' : 'border-line bg-white text-muted hover:text-ink'
        }">${escapeHtml(cat)}</button>
      `)
      .join('');

    const rateButtonsHtml = [
      { rate: 0.78, label: '0.8x Slow' },
      { rate: 0.95, label: '1.0x Calm' },
      { rate: 1.12, label: '1.1x Fast' }
    ]
      .map((r) => `
        <button type="button" data-listen-rate="${r.rate}" class="rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
          Math.abs(rt.rate - r.rate) < 0.03 ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted hover:text-ink'
        }">${r.label}</button>
      `)
      .join('');

    let bodyHtml = '';
    if (rt.mode === 'traps') {
      const answered = rt.trapChoiceIdx !== null;
      const isRight = answered && rt.trapChoiceIdx === trapObj.answerIdx;
      bodyHtml = `
        <div class="rounded-2xl border border-line bg-paper p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold accent-text">Catch the Distractor</span>
            <button type="button" id="listen-toggle-transcript-btn" class="text-xs font-medium text-muted underline hover:text-ink">
              ${rt.showTranscript ? 'Hide Transcript' : 'Show Transcript'}
            </button>
          </div>
          <p class="font-display text-base font-semibold text-ink sm:text-lg">${escapeHtml(trapObj.question)}</p>
          ${rt.showTranscript ? `<p class="rounded-xl border border-line bg-white p-3 text-xs leading-relaxed text-muted">“${escapeHtml(trapObj.audio)}”</p>` : ''}
          <div class="space-y-2">
            ${trapObj.options.map((opt, idx) => {
              let cls = 'border-line bg-white text-ink hover:border-[var(--accent-border)]';
              if (answered) {
                if (idx === trapObj.answerIdx) cls = 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold';
                else if (idx === rt.trapChoiceIdx) cls = 'border-red-300 bg-red-50 text-red-900';
              }
              return `
                <button type="button" data-trap-choice="${idx}" ${answered ? 'disabled' : ''} class="w-full rounded-xl border px-4 py-3 text-left text-sm transition ${cls}">
                  ${escapeHtml(opt)}
                </button>
              `;
            }).join('')}
          </div>
          ${
            answered
              ? `
                <div class="rounded-xl border p-3.5 text-xs ${isRight ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'}">
                  <p class="font-semibold">${isRight ? 'Sharp ear! (+15 XP)' : 'Watch that distractor!'}</p>
                  <p class="mt-1">${escapeHtml(trapObj.tip)}</p>
                </div>
              `
              : ''
          }
        </div>
      `;
    } else {
      const res = rt.dictationResult;
      bodyHtml = `
        <div class="space-y-4">
          <div class="rounded-2xl border border-line bg-paper p-4 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label for="listen-dictation-input" class="text-xs font-semibold uppercase tracking-wider text-muted">Type Exactly What You Hear</label>
              <button type="button" id="listen-toggle-transcript-btn" class="text-xs font-medium text-muted underline hover:text-ink">
                ${rt.showTranscript ? 'Hide Answer' : 'Reveal Text'}
              </button>
            </div>
            <textarea id="listen-dictation-input" rows="3" class="challenge-textarea text-sm" placeholder="Tap Listen above, then type the sentence here…">${escapeHtml(rt.typedText)}</textarea>
            ${rt.showTranscript ? `<p class="rounded-lg border border-line bg-white p-2.5 text-xs text-ink">${escapeHtml(promptObj.target)}</p>` : ''}
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span class="text-[11px] text-muted">${promptObj.category ? escapeHtml(promptObj.category) + ' · ' : ''}${escapeHtml(promptObj.level || '')}</span>
              <button type="button" id="listen-check-btn" class="btn-primary px-4 py-2 text-xs">Check Accuracy</button>
            </div>
          </div>

          ${
            res
              ? `
                <div class="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5 space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p class="text-xs font-semibold uppercase tracking-wider accent-text">Listening Accuracy</p>
                      <h3 class="font-display text-2xl font-bold text-ink tabular-nums">${res.accuracy}% Match</h3>
                    </div>
                    <span class="rounded-full border border-[var(--accent-border)] bg-white px-3 py-1 text-xs font-semibold accent-text">+${res.xpEarned} XP</span>
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    ${res.wordResults.map((w) => `
                      <span class="rounded-md px-2 py-0.5 text-xs font-medium ${
                        w.matched ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900 underline'
                      }">${escapeHtml(w.word)}</span>
                    `).join('')}
                  </div>
                  ${promptObj.bangla ? `<p class="font-bangla text-sm text-stone-700">${escapeHtml(promptObj.bangla)}</p>` : ''}
                </div>
              `
              : ''
          }
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dock-card overflow-hidden p-5 sm:p-7 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" data-listen-mode="dictation" class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              rt.mode === 'dictation' ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted hover:text-ink'
            }">Listen &amp; Type</button>
            <button type="button" data-listen-mode="traps" class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              rt.mode === 'traps' ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted hover:text-ink'
            }">Catch IELTS / Call Traps</button>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-medium text-muted tabular-nums">
              Clip ${rt.mode === 'traps' ? activeTrapIdx + 1 : activePromptIdx + 1} / ${rt.mode === 'traps' ? trapList.length : promptList.length}
            </span>
            <button type="button" id="listen-next-btn" class="btn-secondary px-3 py-1.5 text-xs">
              ${ICONS.refresh}
              <span>Next Clip</span>
            </button>
          </div>
        </div>

        <!-- Category Filter Pills -->
        <div class="flex flex-wrap items-center gap-1.5">${categoryPillsHtml}</div>

        <!-- Audio Player Bar -->
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
          <button type="button" id="listen-play-btn" class="btn-primary px-5 py-2.5 text-sm">
            ${ICONS.speaker}
            <span>Play Audio Clip</span>
          </button>
          <div class="flex flex-wrap items-center gap-1.5">${rateButtonsHtml}</div>
        </div>

        ${bodyHtml}
      </div>
    `;

    bindListeningEvents(container, activeAudioText);
  }

  function bindListeningEvents(container, activeAudioText) {
    const rt = ensureListeningRuntime();

    container.querySelectorAll('[data-listen-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        stopSpeaking();
        rt.mode = btn.dataset.listenMode;
        rt.typedText = '';
        rt.dictationResult = null;
        rt.trapChoiceIdx = null;
        rt.showTranscript = false;
        renderListeningLab(container);
      });
    });

    container.querySelectorAll('[data-listen-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        stopSpeaking();
        rt.category = btn.dataset.listenCategory || 'All';
        rt.promptIdx = 0;
        rt.trapIdx = 0;
        rt.typedText = '';
        rt.dictationResult = null;
        rt.trapChoiceIdx = null;
        rt.showTranscript = false;
        renderListeningLab(container);
      });
    });

    container.querySelectorAll('[data-listen-rate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        rt.rate = Number(btn.dataset.listenRate) || 0.95;
        renderListeningLab(container);
      });
    });

    const playBtn = document.getElementById('listen-play-btn');
    if (playBtn) {
      playBtn.addEventListener('click', () => speakText(activeAudioText, playBtn, rt.rate));
    }

    const nextBtn = document.getElementById('listen-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        playSound('tap');
        stopSpeaking();
        if (rt.mode === 'traps') rt.trapIdx += 1;
        else rt.promptIdx += 1;
        rt.typedText = '';
        rt.dictationResult = null;
        rt.trapChoiceIdx = null;
        rt.showTranscript = false;
        renderListeningLab(container);
      });
    }

    const toggleTransBtn = document.getElementById('listen-toggle-transcript-btn');
    if (toggleTransBtn) {
      toggleTransBtn.addEventListener('click', () => {
        rt.showTranscript = !rt.showTranscript;
        renderListeningLab(container);
      });
    }

    const inputEl = document.getElementById('listen-dictation-input');
    if (inputEl) {
      inputEl.addEventListener('input', (e) => {
        rt.typedText = e.target.value;
      });
    }

    const checkBtn = document.getElementById('listen-check-btn');
    if (checkBtn) {
      checkBtn.addEventListener('click', () => {
        const evalRes = scoreSpokenWords(activeAudioText, rt.typedText);
        const xpEarned = Math.max(10, Math.min(30, Math.round(evalRes.accuracy * 0.25 + 5)));
        if (evalRes.accuracy > (state.practiceStats.listeningBestAccuracy || 0)) {
          state.practiceStats.listeningBestAccuracy = evalRes.accuracy;
        }
        state.practiceStats.listeningTestsCount = (state.practiceStats.listeningTestsCount || 0) + 1;
        rt.dictationResult = { ...evalRes, xpEarned };
        bumpDailyQuest('practice');
        bumpSkillXp('listening', xpEarned);
        awardXp(xpEarned, checkBtn, evalRes.accuracy >= 85);
        saveState({ keepScroll: true });
        renderListeningLab(container);
      });
    }

    container.querySelectorAll('[data-trap-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (rt.trapChoiceIdx !== null) return;
        const chosenIdx = Number(btn.dataset.trapChoice);
        const trapList = getActiveListeningTraps(rt.category);
        const trapObj = trapList[rt.trapIdx % trapList.length];
        rt.trapChoiceIdx = chosenIdx;
        rt.showTranscript = true;
        bumpDailyQuest('practice');
        if (chosenIdx === trapObj.answerIdx) {
          state.practiceStats.listeningTestsCount = (state.practiceStats.listeningTestsCount || 0) + 1;
          bumpSkillXp('listening', 15);
          awardXp(15, btn, false);
          saveState({ keepScroll: true });
        } else {
          recordMistake({
            id: `trap-${trapObj.question.slice(0, 24)}`,
            prompt: trapObj.question,
            banglish: trapObj.options[chosenIdx] || '',
            correct: trapObj.options[trapObj.answerIdx] || '',
            why: trapObj.tip || '',
            whyBn: ''
          });
          saveState({ keepScroll: true });
          triggerWrongVisual(btn);
          playSound('wrong');
        }
        renderListeningLab(container);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Practice Module 4: 60s Rapid Fluency Sprint
  // ---------------------------------------------------------------------------
  function buildDrillPool() {
    const seenBanglish = new Set();
    const pool = [];
    const addItem = (item) => {
      if (!item || !item.banglish || !item.correct || !Array.isArray(item.wrong) || item.wrong.length < 1) return;
      const key = item.banglish.trim().toLowerCase();
      if (seenBanglish.has(key)) return;
      seenBanglish.add(key);
      pool.push(item);
    };

    if (practiceBank && Array.isArray(practiceBank.sprintItems)) {
      practiceBank.sprintItems.forEach(addItem);
    }
    FALLBACK_DRILL_ITEMS.forEach(addItem);

    const tracks = (curriculum && Array.isArray(curriculum.tracks)) ? curriculum.tracks : [];
    for (const track of tracks) {
      for (const entry of getTrackLessons(track)) {
        for (const fx of getLessonFixers(entry.lesson)) {
          const correctOpt = (fx.options || []).find((o) => o.correct);
          const wrongOpts = (fx.options || []).filter((o) => !o.correct).map((o) => o.text);
          if (fx.banglish && correctOpt && wrongOpts.length >= 1) {
            addItem({
              banglish: fx.banglish,
              correct: correctOpt.text,
              wrong: wrongOpts.slice(0, 2),
              tip: fx.explanation || ''
            });
          }
        }
      }
    }
    return shuffleArray(pool);
  }

  function pickNextDrillQuestion(rt) {
    if (!rt.pool.length || rt.poolCursor >= rt.pool.length) {
      rt.pool = buildDrillPool();
      rt.poolCursor = 0;
    }
    const item = rt.pool[rt.poolCursor];
    rt.poolCursor += 1;
    const choices = shuffleArray([
      { text: item.correct, correct: true },
      ...item.wrong.map((w) => ({ text: w, correct: false }))
    ]);
    rt.currentItem = { ...item, choices };
  }

  function renderDrillsLab(container) {
    if (!container) return;
    const rt = ensureDrillRuntime();
    const best = (state.practiceStats && state.practiceStats.drillBestScore) || 0;

    if (rt.status === 'idle') {
      const poolCount = buildDrillPool().length;
      container.innerHTML = `
        <div class="dock-card p-6 sm:p-8 text-center space-y-4">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text">
            ${ICONS.zap}
          </div>
          <h2 class="font-display text-2xl font-bold text-ink">60-Second Fluency Sprint</h2>
          <p class="mx-auto max-w-md text-sm text-muted">
            Spot the natural English upgrade under time pressure across <strong class="text-ink">${poolCount}</strong> non-repeating drills from all 3 books &amp; sprint packs. Consecutive hits build 2x and 3x multipliers!
          </p>
          <p class="text-xs font-semibold text-ink tabular-nums">Personal Best: ${best} pts</p>
          <button type="button" id="drill-start-btn" class="btn-primary px-6 py-3 text-sm">
            ${ICONS.play}
            <span>Start 60s Sprint</span>
          </button>
        </div>
      `;
      const startBtn = document.getElementById('drill-start-btn');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          playSound('tap');
          rt.status = 'running';
          rt.timeLeft = 60;
          rt.score = 0;
          rt.streak = 0;
          rt.answered = 0;
          rt.correctCount = 0;
          rt.lastFeedback = null;
          if (!rt.pool.length || rt.poolCursor >= rt.pool.length) {
            rt.pool = buildDrillPool();
            rt.poolCursor = 0;
          }
          pickNextDrillQuestion(rt);
          rt.timerId = setInterval(() => {
            rt.timeLeft -= 1;
            const tEl = document.getElementById('drill-timer-val');
            if (tEl) tEl.textContent = rt.timeLeft + 's';
            if (rt.timeLeft <= 0) {
              clearInterval(rt.timerId);
              rt.timerId = null;
              rt.status = 'done';
              const isNewBest = rt.score > (state.practiceStats.drillBestScore || 0);
              if (isNewBest) state.practiceStats.drillBestScore = rt.score;
              state.practiceStats.drillsCompleted = (state.practiceStats.drillsCompleted || 0) + 1;
              const xpEarned = Math.max(10, Math.min(40, Math.round(rt.score * 0.25)));
              awardXp(xpEarned, container, isNewBest);
              saveState({ keepScroll: true });
              renderDrillsLab(container);
            }
          }, 1000);
          renderDrillsLab(container);
        });
      }
      return;
    }

    if (rt.status === 'done') {
      const acc = rt.answered ? Math.round((rt.correctCount / rt.answered) * 100) : 0;
      container.innerHTML = `
        <div class="dock-card p-6 sm:p-8 text-center space-y-4">
          <p class="text-xs font-semibold uppercase tracking-widest accent-text">Sprint Complete</p>
          <h2 class="font-display text-3xl font-bold text-ink tabular-nums">${rt.score} Points</h2>
          <p class="text-sm text-muted">${rt.correctCount} of ${rt.answered} fluent upgrades (${acc}% accuracy) · Best: ${state.practiceStats.drillBestScore || 0} pts</p>
          <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button type="button" id="drill-again-btn" class="btn-primary px-5 py-2.5 text-sm">
              ${ICONS.refresh}
              <span>Play Again</span>
            </button>
          </div>
        </div>
      `;
      const againBtn = document.getElementById('drill-again-btn');
      if (againBtn) {
        againBtn.addEventListener('click', () => {
          rt.status = 'idle';
          renderDrillsLab(container);
        });
      }
      return;
    }

    const q = rt.currentItem;
    const mult = rt.streak >= 5 ? 3 : rt.streak >= 3 ? 2 : 1;
    container.innerHTML = `
      <div class="dock-card overflow-hidden p-5 sm:p-7 space-y-5">
        <div class="grid grid-cols-3 gap-2.5 text-center">
          <div class="min-w-0 rounded-xl border border-line bg-paper py-2 px-1">
            <p class="text-[11px] text-muted">Time</p>
            <p id="drill-timer-val" class="font-display text-lg font-bold text-ink tabular-nums">${rt.timeLeft}s</p>
          </div>
          <div class="min-w-0 rounded-xl border border-line bg-paper py-2 px-1">
            <p class="text-[11px] text-muted">Score</p>
            <p class="font-display text-lg font-bold accent-text tabular-nums">${rt.score}</p>
          </div>
          <div class="min-w-0 rounded-xl border border-line bg-paper py-2 px-1">
            <p class="text-[11px] text-muted">Streak</p>
            <p class="font-display text-lg font-bold text-ink tabular-nums">${rt.streak} (${mult}x)</p>
          </div>
        </div>

        <div class="rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-red-800">Upgrade This Banglish / Awkward Line</p>
          <p class="mt-1.5 break-words text-base font-medium text-ink">“${escapeHtml(q.banglish)}”</p>
        </div>

        <div class="space-y-2.5">
          ${q.choices.map((c, idx) => `
            <button type="button" data-drill-choice="${idx}" class="w-full break-words rounded-xl border border-line bg-white px-4 py-3.5 text-left text-sm font-medium leading-relaxed text-ink transition hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)]">
              ${escapeHtml(c.text)}
            </button>
          `).join('')}
        </div>

        ${
          rt.lastFeedback
            ? `<p class="text-xs font-medium ${rt.lastFeedback.ok ? 'text-emerald-800' : 'text-amber-800'}">${escapeHtml(rt.lastFeedback.msg)}</p>`
            : ''
        }
      </div>
    `;

    container.querySelectorAll('[data-drill-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = q.choices[Number(btn.dataset.drillChoice)];
        if (!chosen) return;
        rt.answered += 1;
        if (chosen.correct) {
          rt.streak += 1;
          rt.correctCount += 1;
          const pts = 10 * (rt.streak >= 5 ? 3 : rt.streak >= 3 ? 2 : 1);
          rt.score += pts;
          rt.lastFeedback = { ok: true, msg: '+' + pts + ' pts! ' + (q.tip || 'Clean upgrade.') };
          triggerCorrectVisual(btn);
          playSound('correct');
        } else {
          rt.streak = 0;
          rt.lastFeedback = { ok: false, msg: 'Better fit: "' + q.correct + '"' };
          triggerWrongVisual(btn);
          playSound('wrong');
        }
        pickNextDrillQuestion(rt);
        renderDrillsLab(container);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // VIEW 2B: Dedicated Games Arcade (10 Distinct English Mini-Games, Bilingual EN/BN)
  // ---------------------------------------------------------------------------
  const GAME_SENTENCES = [
    { bn: 'শুক্রবারের আগে কি আমরা পরবর্তী ধাপ নিয়ে একমত হতে পারি?', words: ['Could', 'we', 'align', 'on', 'next', 'steps', 'before', 'Friday?'] },
    { bn: 'আমি আগামীকাল পদার্থবিজ্ঞান পরীক্ষা দিচ্ছি।', words: ['I', 'am', 'taking', 'my', 'physics', 'exam', 'tomorrow.'] },
    { bn: 'অনুগ্রহ করে বিকেল ৪টার মধ্যে ফাইলটি দেখুন।', words: ['Please', 'review', 'the', 'updated', 'file', 'by', 'four', 'PM.'] },
    { bn: 'ব্যক্তিগতভাবে আমি চা বেশি পছন্দ করি।', words: ['I', 'would', 'actually', 'prefer', 'tea', 'over', 'coffee.'] },
    { bn: 'দয়া করে আমাকে বিষয়টি আবার বুঝিয়ে বলুন।', words: ['Could', 'you', 'explain', 'this', 'rule', 'to', 'me', 'again?'] }
  ];

  const BANGLISH_SWIPE_CARDS = [
    { text: 'I am taking an exam tomorrow morning.', isNatural: true, note: 'Students "take" exams; teachers "give" them.', noteBn: 'শিক্ষার্থীরা পরীক্ষা "take" করে, শিক্ষক "give" করেন।' },
    { text: 'Please kindly do the needful and revert back.', isNatural: false, note: 'Outdated! Say "Could you review this and reply?"', noteBn: 'পুরনো ধাঁচের বাক্য! বলুন "Could you review this and reply?"' },
    { text: 'Let us discuss the budget before lunch.', isNatural: true, note: 'Clean! "Discuss" never takes "about".', noteBn: 'সঠিক! "Discuss"-এর পর "about" বসে না।' },
    { text: 'Myself Rafi, I passed out from BUET.', isNatural: false, note: 'Say "I am Rafi, and I graduated from BUET."', noteBn: '"Myself" বা "passed out" নয়, "I am..." ও "graduated" বলুন।' },
    { text: 'Could you turn on the fan, please?', isNatural: true, note: 'Devices "turn on", they do not "open".', noteBn: 'সঠিক! ফ্যান বা লাইট "turn on" হয়, "open" নয়।' },
    { text: 'My cousin brother is coming today morning.', isNatural: false, note: 'Say "My cousin is visiting this morning."', noteBn: '"Cousin brother" বা "today morning" নয়, "cousin" ও "this morning" বলুন।' }
  ];

  const PREP_WHEEL_ITEMS = [
    { q: 'Let us discuss ___ the new budget tomorrow.', opts: ['(no preposition)', 'about', 'on'], ans: 0, tip: '"Discuss" takes the topic directly—no "about".', tipBn: '"Discuss"-এর পর কোনো preposition বসে না।' },
    { q: 'Could you explain this rule ___ me?', opts: ['to', 'for', '(no preposition)'], ans: 0, tip: 'Always say "explain something TO someone".', tipBn: 'সবসময় "explain ... to someone" বলতে হয়।' },
    { q: 'She is really good ___ solving data bugs.', opts: ['at', 'in', 'on'], ans: 0, tip: 'Skills use "good AT", never "good in".', tipBn: 'দক্ষতা বোঝাতে "good at" বসে, "good in" নয়।' },
    { q: 'I look forward ___ meeting you next week.', opts: ['to', 'for', 'at'], ans: 0, tip: '"Look forward TO" + verb-ing.', tipBn: '"Look forward to"-এর পর verb+ing বসে।' },
    { q: 'We will figure ___ why the link failed.', opts: ['out', 'up', 'off'], ans: 0, tip: '"Figure out" = solve or understand.', tipBn: '"Figure out" অর্থ বুঝে বের করা বা সমাধান করা।' }
  ];

  const MINIMAL_PAIR_ITEMS = [
    { pair: ['Very', 'Wary'], targetIdx: 0, tip: 'V touches top teeth to bottom lip; W rounds both lips.', tipBn: 'V উচ্চারণে উপরের দাঁত নিচের ঠোঁটে লাগে; W-তে ঠোঁট গোল হয়।' },
    { pair: ['Ship', 'Sheep'], targetIdx: 1, tip: 'Ship has a short /ɪ/; Sheep has a long /iː/.', tipBn: 'Ship ছোট ই-কার, আর Sheep লম্বা ঈ-কার।' },
    { pair: ['See', 'She'], targetIdx: 1, tip: 'Sh rounds the lips slightly with soft airflow.', tipBn: 'Sh উচ্চারণে ঠোঁট সামান্য গোল করে বাতাস ছাড়ুন।' },
    { pair: ['Fan', 'Pan'], targetIdx: 0, tip: 'F lets air flow continuously; P is a crisp lip pop.', tipBn: 'F-এ বাতাস বের হয়; P-তে দুই ঠোঁট চেপে ছাড়তে হয়।' },
    { pair: ['Zoo', 'Jew'], targetIdx: 0, tip: 'Z vibrates continuously like a bee.', tipBn: 'Z উচ্চারণে মৌমাছির মতো কম্পন থাকে।' }
  ];

  const WORD_SCRAMBLE_ITEMS = [
    { word: 'ALIGN', hintEn: 'To agree or coordinate together', hintBn: 'একমত হওয়া বা সমন্বয় করা' },
    { word: 'CLARIFY', hintEn: 'To make something easy to understand', hintBn: 'কোনো বিষয় স্পষ্ট করা' },
    { word: 'DEADLINE', hintEn: 'The final time or date to submit work', hintBn: 'কাজ জমা দেওয়ার শেষ সময়' },
    { word: 'PATIENCE', hintEn: 'Staying calm while waiting', hintBn: 'ধৈর্য বা সহনশীলতা' },
    { word: 'RELIABLE', hintEn: 'Someone you can always depend on', hintBn: 'নির্ভরযোগ্য বা বিশ্বাসযোগ্য' }
  ];

  const SYNONYM_SPRINT_ITEMS = [
    { word: 'Concise', bn: 'সংক্ষিপ্ত অথচ স্পষ্ট', opts: ['Brief & clear', 'Very noisy', 'Delayed'], ans: 0, tip: 'Concise = expressing much in few clear words.', tipBn: 'Concise মানে অল্প কথায় স্পষ্টভাবে বলা।' },
    { word: 'Mitigate', bn: 'ক্ষতি বা তীব্রতা কমানো', opts: ['Make worse', 'Reduce impact', 'Ignore completely'], ans: 1, tip: 'Mitigate = make less severe or painful.', tipBn: 'Mitigate মানে সমস্যা বা ঝুঁকি কমানো।' },
    { word: 'Resilient', bn: 'চাপ সামলে ঘুরে দাঁড়ানো', opts: ['Adaptable & tough', 'Easily broken', 'Forgetful'], ans: 0, tip: 'Resilient people bounce back from setbacks.', tipBn: 'Resilient মানে কঠিন চাপ সামলে ঘুরে দাঁড়াতে পারা।' },
    { word: 'Urgent', bn: 'জরুরি', opts: ['Optional', 'Pressing / immediate', 'Outdated'], ans: 1, tip: 'Urgent = needing immediate attention.', tipBn: 'Urgent মানে দ্রুত মনোযোগ প্রয়োজন এমন।' }
  ];

  const ANTONYM_FLIP_ITEMS = [
    { word: 'Expand', bn: 'প্রসারিত করা / বাড়ানো', opts: ['Shrink', 'Grow', 'Multiply'], ans: 0, tip: 'Opposite of expand (grow) is shrink (get smaller).', tipBn: 'Expand-এর বিপরীত শব্দ হলো Shrink (ছোট হওয়া)।' },
    { word: 'Transparent', bn: 'স্বচ্ছ / খোলামেলা', opts: ['Honest', 'Secretive', 'Bright'], ans: 1, tip: 'Opposite of transparent (open) is secretive.', tipBn: 'Transparent-এর বিপরীত হলো Secretive (গোপন)।' },
    { word: 'Punctual', bn: 'সময়ানুবর্তী', opts: ['Tardy / Late', 'Prompt', 'Ready'], ans: 0, tip: 'Punctual = on time; Tardy = late.', tipBn: 'Punctual-এর বিপরীত হলো Tardy বা Late (দেরি করা)।' },
    { word: 'Affordable', bn: 'সাশ্রয়ী', opts: ['Overpriced', 'Reasonable', 'Handy'], ans: 0, tip: 'Opposite of affordable is overpriced.', tipBn: 'Affordable-এর বিপরীত হলো Overpriced (অতিরিক্ত দামি)।' }
  ];

  const IDIOM_DECODER_ITEMS = [
    { idiom: 'Call it a day', opts: ['Stop working for today', 'Make an urgent phone call', 'Start a morning shift'], ans: 0, tip: '"Let’s call it a day" = let’s finish work for today.', tipBn: '"Call it a day" মানে আজকের মতো কাজ শেষ করা।' },
    { idiom: 'On the same page', opts: ['Reading the same book', 'Having a shared understanding', 'Sitting side by side'], ans: 1, tip: '"We’re on the same page" = we agree on the plan.', tipBn: '"On the same page" মানে সবাই একই বিষয়ে একমত থাকা।' },
    { idiom: 'Cut corners', opts: ['Do something poorly to save time/money', 'Walk faster to campus', 'Draw neat borders'], ans: 0, tip: 'Cutting corners hurts quality for quick savings.', tipBn: 'Cut corners মানে সময় বা টাকা বাঁচাতে গিয়ে কাজের মান কমানো।' },
    { idiom: 'In the loop', opts: ['Stuck in traffic', 'Kept informed with updates', 'Working alone'], ans: 1, tip: '"Keep me in the loop" = keep me updated.', tipBn: '"In the loop" মানে কাজের আপডেটের মধ্যে রাখা।' }
  ];

  const GRAMMAR_DOCTOR_ITEMS = [
    { bad: 'She don’t know the meeting time.', opts: ['She doesn’t know the meeting time.', 'She didn’t knew the meeting time.', 'She not knowing the meeting time.'], ans: 0, tip: 'Third-person singular (she/he) uses "doesn’t".', tipBn: 'He/She-এর সাথে "don’t" নয়, "doesn’t" বসে।' },
    { bad: 'I am working here since three years.', opts: ['I have been working here for three years.', 'I work here since three years.', 'I am worked here three years.'], ans: 0, tip: 'Use "for" with durations (three years) and "have been + -ing".', tipBn: 'সময়ের ব্যাপ্তিতে "for" এবং "have been + ing" বসে।' },
    { bad: 'One of my friend live in Sylhet.', opts: ['One of my friends lives in Sylhet.', 'One of my friend lives in Sylhet.', 'One of my friends live in Sylhet.'], ans: 0, tip: '"One of my friends" takes plural noun + singular verb ("lives").', tipBn: '"One of my friends" (বহুবচন) + একবচন ক্রিয়া ("lives")।' },
    { bad: 'Did you went to the library yesterday?', opts: ['Did you go to the library yesterday?', 'Did you gone to the library yesterday?', 'Was you go to the library?'], ans: 0, tip: 'After "Did", always use the base verb ("go", not "went").', tipBn: '"Did"-এর পর সবসময় মূল ক্রিয়া ("go") বসে।' }
  ];

  const TONE_MATCHER_ITEMS = [
    { situation: 'Texting your close friend to grab tea', situationBn: 'কাছের বন্ধুকে চা খাওয়ার জন্য মেসেজ দেওয়া', opts: ['Hey! Free for tea in ten?', 'Respected friend, kindly attend tea.', 'Pursuant to tea, please revert.'], ans: 0, tip: 'Friends love short, warm, relaxed phrasing.', tipBn: 'বন্ধুদের সাথে সহজ ও স্বাভাবিক ভাষা ব্যবহার করুন।' },
    { situation: 'Asking your professor for a 1-day extension', situationBn: 'শিক্ষকের কাছে ১ দিন সময় বাড়ানোর অনুরোধ', opts: ['Give me one more day sir.', 'Would it be possible to submit by tomorrow 5 PM?', 'Bro, deadline too tight!'], ans: 1, tip: '"Would it be possible..." is respectful and clear.', tipBn: 'শিক্ষকের সাথে ভদ্র ও স্পষ্ট অনুরোধ ("Would it be possible...") সেরা।' },
    { situation: 'Updating a client when a file is delayed', situationBn: 'ক্লায়েন্টকে ফাইল দেরি হওয়ার খবর দেওয়া', opts: ['Sorry boss, laptop hang.', 'Heads-up: QA needs 2 extra hours; you will have it by 4 PM.', 'Wait please, coming sometime.'], ans: 1, tip: 'Give a calm heads-up plus an exact delivery time.', tipBn: 'সমস্যার সাথে নির্দিষ্ট কখন দেবেন তা উল্লেখ করুন।' }
  ];

  let gamesRuntime = null;
  function ensureGamesRuntime() {
    if (!gamesRuntime) {
      gamesRuntime = {
        mode: 'builder',
        idx: 0,
        pickedIndices: [],
        shuffledOrder: null,
        scrambleInput: '',
        feedback: null,
        combo: 0
      };
    }
    return gamesRuntime;
  }

  async function ensureGameModeLoaded(mode) {
    const m = mode || 'builder';
    if (gamesBank && Array.isArray(gamesBank[m]) && gamesBank[m].length > 0) {
      return gamesBank[m];
    }
    if (gamesModePromises[m]) return gamesModePromises[m];
    gamesModePromises[m] = (async () => {
      try {
        const res = await fetchJsonAsset('./data/games/' + encodeURIComponent(m) + '.json');
        if (res && res.ok) {
          const arr = await res.json();
          if (Array.isArray(arr) && arr.length > 0) {
            if (!gamesBank) gamesBank = {};
            gamesBank[m] = arr;
            return arr;
          }
        }
      } catch (err) {
        console.warn('Could not load data/games/' + m + '.json, falling back:', err);
      }
      await ensureGamesLoaded();
      return (gamesBank && gamesBank[m]) || [];
    })();
    return gamesModePromises[m];
  }

  async function ensureGamesLoaded() {
    if (gamesBank && Object.keys(gamesBank).length >= 10) return gamesBank;
    if (gamesLoadPromise) return gamesLoadPromise;
    gamesLoadPromise = (async () => {
      try {
        const res = await fetchJsonAsset('./data/games.json');
        if (res && res.ok) {
          const parsed = await res.json();
          gamesBank = Object.assign({}, parsed || {}, gamesBank || {});
        }
      } catch (err) {
        console.warn('Could not load data/games.json, using per-mode/starter game bank:', err);
      }
      return gamesBank;
    })();
    return gamesLoadPromise;
  }

  function getGamePool(mode) {
    if (gamesBank && Array.isArray(gamesBank[mode]) && gamesBank[mode].length > 0) {
      return gamesBank[mode];
    }
    const fallbacks = {
      builder: GAME_SENTENCES,
      swipe: BANGLISH_SWIPE_CARDS,
      prep: PREP_WHEEL_ITEMS,
      pairs: MINIMAL_PAIR_ITEMS,
      scramble: WORD_SCRAMBLE_ITEMS,
      synonym: SYNONYM_SPRINT_ITEMS,
      antonym: ANTONYM_FLIP_ITEMS,
      idiom: IDIOM_DECODER_ITEMS,
      grammar: GRAMMAR_DOCTOR_ITEMS,
      tone: TONE_MATCHER_ITEMS
    };
    return fallbacks[mode] || GAME_SENTENCES;
  }

  function getGameStats(mode) {
    if (!state.gameStats) state.gameStats = {};
    if (!state.gameStats[mode]) {
      state.gameStats[mode] = { bestScore: 0, bestCombo: 0, played: 0, correct: 0 };
    }
    return state.gameStats[mode];
  }

  function recordGameOutcome(mode, isWin, basePts, anchorEl) {
    const rt = ensureGamesRuntime();
    const gs = getGameStats(mode);
    gs.played += 1;
    bumpDailyQuest('practice');
    if (isWin) {
      gs.correct += 1;
      rt.combo += 1;
      const mult = rt.combo >= 5 ? 3 : rt.combo >= 3 ? 2 : 1;
      const pts = basePts * mult;
      rt.sessionScore = (rt.sessionScore || 0) + pts;
      if (rt.sessionScore > gs.bestScore) gs.bestScore = rt.sessionScore;
      if (rt.combo > gs.bestCombo) gs.bestCombo = rt.combo;
      awardXp(pts, anchorEl, rt.sessionScore >= 50 && rt.sessionScore === gs.bestScore, 'game-' + mode);
    } else {
      rt.combo = 0;
      triggerWrongVisual(anchorEl);
      playSound('wrong');
    }
    saveState({ keepScroll: true });
  }

  function renderGamesView() {
    const isBn = getUiLang() === 'bn';
    mainEl.innerHTML = `
      <div class="view-enter space-y-5 pb-10">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <button type="button" id="games-back-btn" class="back-btn-pill">
            ${ICONS.arrowLeft}
            <span>${escapeHtml(t('backToHome'))}</span>
          </button>
          <span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold accent-text">
            ${isBn ? '১০টি মিনি-গেম' : '10 Mini-Games'}
          </span>
        </div>

        <section class="dock-card p-4 sm:p-5">
          <h1 class="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl ${isBn ? 'font-bangla' : ''}">${escapeHtml(t('gamesTitle'))}</h1>
        </section>

        <div id="games-stage-container"></div>
      </div>
    `;

    const backBtn = document.getElementById('games-back-btn');
    if (backBtn) backBtn.addEventListener('click', goBack);

    const stage = document.getElementById('games-stage-container');
    const rt = ensureGamesRuntime();
    renderGamesLab(stage);
    ensureGameModeLoaded(rt.mode).then(() => {
      if (state.activeView === 'games') {
        renderGamesLab(document.getElementById('games-stage-container'));
      }
    });
  }

  function renderGamesLab(container) {
    if (!container) return;
    const rt = ensureGamesRuntime();
    const isBn = getUiLang() === 'bn';
    const pool = getGamePool(rt.mode);
    const gs = getGameStats(rt.mode);
    const acc = gs.played ? Math.round((gs.correct / gs.played) * 100) : 0;
    const modes = [
      { id: 'builder', en: '1. Sentence Builder', bn: '১. বাক্য গঠন' },
      { id: 'swipe', en: '2. Spot Banglish', bn: '২. বাংলিশ ধরো' },
      { id: 'prep', en: '3. Prep Wheel', bn: '৩. Preposition' },
      { id: 'pairs', en: '4. Sound Pairs', bn: '৪. উচ্চারণ পরীক্ষা' },
      { id: 'scramble', en: '5. Word Scramble', bn: '৫. শব্দ সাজানো' },
      { id: 'synonym', en: '6. Synonym Sprint', bn: '৬. সমার্থক শব্দ' },
      { id: 'antonym', en: '7. Antonym Flip', bn: '৭. বিপরীত শব্দ' },
      { id: 'idiom', en: '8. Idiom Decoder', bn: '৮. ইডিয়ম অর্থ' },
      { id: 'grammar', en: '9. Grammar Doctor', bn: '৯. ব্যাকরণ ঠিক করা' },
      { id: 'tone', en: '10. Tone Matcher', bn: '১০. সঠিক ভঙ্গি' }
    ];

    let body = '';
    if (rt.mode === 'builder') {
      const item = pool[rt.idx % pool.length];
      if (!rt.shuffledOrder || rt.shuffledOrder.length !== item.words.length) {
        rt.shuffledOrder = item.words.map((_, i) => i).sort((a, b) => ((a * 7 + rt.idx * 3) % 11) - ((b * 7 + rt.idx * 3) % 11));
      }
      const builtWords = rt.pickedIndices.map((i) => item.words[i]);
      body = `
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-paper p-4">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${isBn ? 'সঠিক ক্রমে শব্দগুলো ট্যাপ করে ইংরেজি বাক্য বানান' : 'Tap tiles in order to translate'}</p>
            <p class="font-bangla mt-1.5 text-base font-semibold text-ink">${escapeHtml(item.bn)}</p>
          </div>
          <div class="min-h-[58px] rounded-xl border border-dashed border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 flex flex-wrap gap-2 items-center">
            ${builtWords.length
              ? builtWords.map((w, pos) => `<button type="button" data-unpick-pos="${pos}" class="rounded-lg border border-[var(--accent-border)] bg-white px-3 py-1.5 text-sm font-semibold text-ink shadow-sm">${escapeHtml(w)}</button>`).join('')
              : `<span class="text-xs text-muted">${isBn ? 'নিচের শব্দগুলোতে ট্যাপ করুন…' : 'Tap word tiles below…'}</span>`}
          </div>
          <div class="flex flex-wrap gap-2">
            ${rt.shuffledOrder.map((origIdx) => {
              const used = rt.pickedIndices.includes(origIdx);
              return `<button type="button" data-pick-word="${origIdx}" ${used ? 'disabled' : ''} class="rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                used ? 'border-line bg-stone-100 text-stone-400 opacity-50' : 'border-line bg-white text-ink hover:border-[var(--accent-border)]'
              }">${escapeHtml(item.words[origIdx])}</button>`;
            }).join('')}
          </div>
          <div class="flex flex-wrap items-center gap-2 pt-1">
            <button type="button" id="game-builder-check" class="btn-primary px-4 py-2 text-xs">${isBn ? 'বাক্য যাচাই করুন' : 'Check Sentence'}</button>
            <button type="button" id="game-builder-reset" class="btn-secondary px-3 py-2 text-xs">${isBn ? 'মুছুন' : 'Clear'}</button>
            <button type="button" data-speak="${escapeHtml(item.words.join(' '))}" class="btn-secondary px-3 py-2 text-xs">${ICONS.speaker}<span>${escapeHtml(t('listen'))}</span></button>
          </div>
        </div>
      `;
    } else if (rt.mode === 'swipe') {
      const card = pool[rt.idx % pool.length];
      body = `
        <div class="space-y-4 text-center">
          <div class="rounded-2xl border border-line bg-paper p-6">
            <span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold accent-text">${isBn ? 'কম্বো: ' : 'Combo: '}${rt.combo}x</span>
            <p class="font-display mt-3 text-lg font-semibold text-ink sm:text-xl">“${escapeHtml(card.text)}”</p>
            <p class="mt-2 text-xs text-muted">${isBn ? 'বাক্যটি কি স্বাভাবিক ইংরেজি নাকি বাংলিশ ভুল?' : 'Is this natural English or a Banglish trap?'}</p>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <button type="button" data-swipe-ans="true" class="rounded-xl border border-emerald-200 bg-emerald-50 py-3 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100">${isBn ? 'স্বাভাবিক ইংরেজি' : 'Natural English'}</button>
            <button type="button" data-swipe-ans="false" class="rounded-xl border border-amber-200 bg-amber-50 py-3 text-sm font-semibold text-amber-900 transition hover:bg-amber-100">${isBn ? 'বাংলিশ ভুল' : 'Banglish Trap'}</button>
          </div>
        </div>
      `;
    } else if (rt.mode === 'prep') {
      const item = pool[rt.idx % pool.length];
      body = `
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-paper p-5">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${isBn ? 'শূন্যস্থানে সঠিক Preposition বাছাই করুন' : 'Pick the right preposition / particle'}</p>
            <p class="font-display mt-2 text-lg font-semibold text-ink">${escapeHtml(item.q)}</p>
          </div>
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
            ${item.opts.map((o, i) => `<button type="button" data-prep-ans="${i}" class="rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink transition hover:border-[var(--accent-border)]">${escapeHtml(o)}</button>`).join('')}
          </div>
        </div>
      `;
    } else if (rt.mode === 'pairs') {
      const item = pool[rt.idx % pool.length];
      const targetWord = item.pair[item.targetIdx];
      body = `
        <div class="space-y-4 text-center">
          <div class="rounded-xl border border-line bg-paper p-5 space-y-3">
            <p class="text-xs font-medium text-muted">${isBn ? 'মনোযোগ দিয়ে শুনুন, তারপর কোন শব্দটি শুনেছেন তাতে ট্যাপ করুন:' : 'Listen closely, then tap the word you heard:'}</p>
            <button type="button" id="pair-play-btn" data-speak="${escapeHtml(targetWord)}" class="btn-primary px-5 py-2.5 text-sm">${ICONS.speaker}<span>${isBn ? 'শব্দটি শুনুন' : 'Play Word'}</span></button>
          </div>
          <div class="grid grid-cols-2 gap-3">
            ${item.pair.map((w, i) => `<button type="button" data-pair-ans="${i}" class="rounded-xl border border-line bg-white py-3.5 font-display text-base font-bold text-ink transition hover:border-[var(--accent-border)]">${escapeHtml(w)}</button>`).join('')}
          </div>
        </div>
      `;
    } else if (rt.mode === 'scramble') {
      const item = pool[rt.idx % pool.length];
      const scrambled = item.word.split('').sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0)).join(' · ');
      body = `
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-paper p-5 space-y-2">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${isBn ? 'অক্ষরগুলো সাজিয়ে সঠিক ইংরেজি শব্দটি লিখুন' : 'Unscramble the letters to form the English word'}</p>
            <p class="font-display text-2xl font-bold tracking-widest accent-text">${escapeHtml(scrambled)}</p>
            <p class="text-sm text-ink ${isBn ? 'font-bangla' : ''}">${isBn ? item.hintBn : item.hintEn}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <input type="text" id="game-scramble-input" value="${escapeHtml(rt.scrambleInput)}" placeholder="${isBn ? 'শব্দটি লিখুন…' : 'Type the word…'}" class="min-w-0 flex-1 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold uppercase text-ink">
            <button type="button" id="game-scramble-check" class="btn-primary px-5 py-2.5 text-xs">${isBn ? 'যাচাই করুন' : 'Check'}</button>
          </div>
        </div>
      `;
    } else if (rt.mode === 'synonym' || rt.mode === 'antonym') {
      const item = pool[rt.idx % pool.length];
      body = `
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-paper p-5">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${
              rt.mode === 'synonym'
                ? (isBn ? 'সবচেয়ে কাছাকাছি সমার্থক শব্দ বাছাই করুন' : 'Pick the closest synonym')
                : (isBn ? 'সঠিক বিপরীত শব্দ বাছাই করুন' : 'Pick the exact opposite (antonym)')
            }</p>
            <p class="font-display mt-2 text-2xl font-bold text-ink">${escapeHtml(item.word)}</p>
            <p class="font-bangla mt-1 text-sm text-muted">${escapeHtml(item.bn)}</p>
          </div>
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
            ${item.opts.map((o, i) => `<button type="button" data-lex-ans="${i}" class="rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink transition hover:border-[var(--accent-border)]">${escapeHtml(o)}</button>`).join('')}
          </div>
        </div>
      `;
    } else if (rt.mode === 'idiom') {
      const item = pool[rt.idx % pool.length];
      body = `
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-paper p-5">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${isBn ? 'এই ইডিয়ম বা বাগধারাটির প্রকৃত অর্থ কী?' : 'What does this everyday idiom mean?'}</p>
            <p class="font-display mt-2 text-xl font-bold text-ink">“${escapeHtml(item.idiom)}”</p>
          </div>
          <div class="space-y-2">
            ${item.opts.map((o, i) => `<button type="button" data-idiom-ans="${i}" class="w-full rounded-xl border border-line bg-white px-4 py-3 text-left text-sm font-medium text-ink transition hover:border-[var(--accent-border)]">${escapeHtml(o)}</button>`).join('')}
          </div>
        </div>
      `;
    } else if (rt.mode === 'grammar') {
      const item = pool[rt.idx % pool.length];
      body = `
        <div class="space-y-4">
          <div class="rounded-xl border border-red-200 bg-red-50/70 p-4">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-red-800">${isBn ? 'নিচের ভুল বাক্যটির সঠিক রূপ বাছাই করুন' : 'Fix the grammar error in this sentence'}</p>
            <p class="mt-1.5 text-base font-semibold text-ink line-through">“${escapeHtml(item.bad)}”</p>
          </div>
          <div class="space-y-2">
            ${item.opts.map((o, i) => `<button type="button" data-gram-ans="${i}" class="w-full rounded-xl border border-line bg-white px-4 py-3 text-left text-sm font-medium text-ink transition hover:border-[var(--accent-border)]">${escapeHtml(o)}</button>`).join('')}
          </div>
        </div>
      `;
    } else {
      const item = pool[rt.idx % pool.length];
      body = `
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-paper p-5">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${isBn ? 'পরিস্থিতি অনুযায়ী সবচেয়ে উপযুক্ত বাক্যটি বেছে নিন' : 'Choose the right tone for this situation'}</p>
            <p class="font-display mt-2 text-base font-semibold text-ink ${isBn ? 'font-bangla' : ''}">${escapeHtml(isBn ? item.situationBn : item.situation)}</p>
          </div>
          <div class="space-y-2">
            ${item.opts.map((o, i) => `<button type="button" data-tone-ans="${i}" class="w-full rounded-xl border border-line bg-white px-4 py-3 text-left text-sm font-medium text-ink transition hover:border-[var(--accent-border)]">${escapeHtml(o)}</button>`).join('')}
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dock-card p-4 sm:p-6 space-y-4">
        <div id="games-modes-strip" class="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          ${modes.map((m) => {
            const mStats = getGameStats(m.id);
            return `<button type="button" data-game-mode="${m.id}" class="shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${rt.mode === m.id ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted hover:text-ink'}">${escapeHtml(isBn ? m.bn : m.en)}${mStats.bestScore ? ` · ${mStats.bestScore}` : ''}</button>`;
          }).join('')}
        </div>

        <!-- Per-Game Live Scoreboard -->
        <div class="grid grid-cols-4 gap-2 rounded-xl border border-line bg-paper p-2.5 text-center text-xs tabular-nums">
          <div>
            <p class="text-[10px] uppercase text-muted">${isBn ? 'স্কোর' : 'Score'}</p>
            <p class="font-display font-bold text-ink">${rt.sessionScore || 0}</p>
          </div>
          <div>
            <p class="text-[10px] uppercase text-muted">${isBn ? 'বেস্ট' : 'Best'}</p>
            <p class="font-display font-bold accent-text">${gs.bestScore}</p>
          </div>
          <div>
            <p class="text-[10px] uppercase text-muted">${isBn ? 'কম্বো' : 'Combo'}</p>
            <p class="font-display font-bold text-ink">${rt.combo}x</p>
          </div>
          <div>
            <p class="text-[10px] uppercase text-muted">${isBn ? 'সঠিক' : 'Accuracy'}</p>
            <p class="font-display font-bold text-ink">${acc}%</p>
          </div>
        </div>

        ${body}
        ${rt.feedback ? `<div class="rounded-xl border p-3 text-xs font-medium ${rt.feedback.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'}">${escapeHtml(rt.feedback.msg)}</div>` : ''}
      </div>
    `;

    const modesStrip = document.getElementById('games-modes-strip');
    if (modesStrip) {
      if (typeof window.__vashaGameStripScrollLeft === 'number') {
        modesStrip.scrollLeft = window.__vashaGameStripScrollLeft;
      }
      modesStrip.addEventListener('scroll', () => {
        window.__vashaGameStripScrollLeft = modesStrip.scrollLeft;
      }, { passive: true });
    }

    container.querySelectorAll('[data-game-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (modesStrip) window.__vashaGameStripScrollLeft = modesStrip.scrollLeft;
        rt.mode = btn.dataset.gameMode;
        rt.sessionScore = 0;
        rt.combo = 0;
        rt.pickedIndices = [];
        rt.shuffledOrder = null;
        rt.scrambleInput = '';
        rt.feedback = null;
        const nextPool = getGamePool(rt.mode);
        rt.idx = Math.floor(Math.random() * nextPool.length);
        renderGamesLab(container);
        ensureGameModeLoaded(rt.mode).then((loadedPool) => {
          if (state.activeView === 'games' && rt.mode === btn.dataset.gameMode && Array.isArray(loadedPool) && loadedPool.length > 0) {
            rt.idx = Math.floor(Math.random() * loadedPool.length);
            renderGamesLab(document.getElementById('games-stage-container'));
          }
        });
      });
    });

    container.querySelectorAll('[data-pick-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rt.pickedIndices.push(Number(btn.dataset.pickWord));
        renderGamesLab(container);
      });
    });

    container.querySelectorAll('[data-unpick-pos]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rt.pickedIndices.splice(Number(btn.dataset.unpickPos), 1);
        renderGamesLab(container);
      });
    });

    const resetBtn = document.getElementById('game-builder-reset');
    if (resetBtn) resetBtn.addEventListener('click', () => { rt.pickedIndices = []; rt.feedback = null; renderGamesLab(container); });

    const checkBtn = document.getElementById('game-builder-check');
    if (checkBtn) {
      checkBtn.addEventListener('click', () => {
        const item = pool[rt.idx % pool.length];
        const userStr = rt.pickedIndices.map((i) => item.words[i]).join(' ');
        const targetStr = item.words.join(' ');
        if (userStr === targetStr) {
          rt.feedback = { ok: true, msg: (isBn ? 'দারুণ! — ' : 'Spot on! — ') + '"' + targetStr + '"' };
          recordGameOutcome('builder', true, 10, checkBtn);
        } else {
          rt.feedback = { ok: false, msg: (isBn ? 'সঠিক ক্রম: ' : 'Correct order: ') + '"' + targetStr + '"' };
          recordGameOutcome('builder', false, 0, checkBtn);
        }
        rt.idx += 1;
        rt.pickedIndices = [];
        rt.shuffledOrder = null;
        renderGamesLab(container);
      });
    }

    container.querySelectorAll('[data-swipe-ans]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = pool[rt.idx % pool.length];
        const picked = btn.dataset.swipeAns === 'true';
        const note = isBn && card.noteBn ? card.noteBn : card.note;
        if (picked === card.isNatural) {
          rt.feedback = { ok: true, msg: (isBn ? 'সঠিক! ' : 'Correct! ') + note };
          recordGameOutcome('swipe', true, 8, btn);
        } else {
          rt.feedback = { ok: false, msg: note };
          recordGameOutcome('swipe', false, 0, btn);
        }
        rt.idx += 1;
        renderGamesLab(container);
      });
    });

    const handleQuizChoice = (btn, attrKey) => {
      const item = pool[rt.idx % pool.length];
      const chosen = Number(btn.getAttribute(attrKey));
      const tip = isBn && item.tipBn ? item.tipBn : item.tip;
      if (chosen === item.ans) {
        rt.feedback = { ok: true, msg: (isBn ? 'চমৎকার! ' : 'Clean! ') + tip };
        recordGameOutcome(rt.mode, true, 8, btn);
      } else {
        rt.feedback = { ok: false, msg: tip };
        recordGameOutcome(rt.mode, false, 0, btn);
      }
      rt.idx += 1;
      renderGamesLab(container);
    };

    container.querySelectorAll('[data-prep-ans]').forEach((btn) => btn.addEventListener('click', () => handleQuizChoice(btn, 'data-prep-ans')));
    container.querySelectorAll('[data-lex-ans]').forEach((btn) => btn.addEventListener('click', () => handleQuizChoice(btn, 'data-lex-ans')));
    container.querySelectorAll('[data-idiom-ans]').forEach((btn) => btn.addEventListener('click', () => handleQuizChoice(btn, 'data-idiom-ans')));
    container.querySelectorAll('[data-gram-ans]').forEach((btn) => btn.addEventListener('click', () => handleQuizChoice(btn, 'data-gram-ans')));
    container.querySelectorAll('[data-tone-ans]').forEach((btn) => btn.addEventListener('click', () => handleQuizChoice(btn, 'data-tone-ans')));

    const scrambleInput = document.getElementById('game-scramble-input');
    const scrambleCheck = document.getElementById('game-scramble-check');
    if (scrambleInput) {
      scrambleInput.addEventListener('input', (e) => { rt.scrambleInput = e.target.value; });
      scrambleInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && scrambleCheck) {
          e.preventDefault();
          scrambleCheck.click();
        }
      });
    }
    if (scrambleCheck) {
      scrambleCheck.addEventListener('click', () => {
        const item = pool[rt.idx % pool.length];
        if (String(rt.scrambleInput || '').trim().toUpperCase() === item.word) {
          rt.feedback = { ok: true, msg: (isBn ? 'সঠিক বানান! ' : 'Correct spelling! ') + item.word };
          recordGameOutcome('scramble', true, 10, scrambleCheck);
        } else {
          rt.feedback = { ok: false, msg: (isBn ? 'সঠিক শব্দটি হলো: ' : 'Correct word: ') + item.word };
          recordGameOutcome('scramble', false, 0, scrambleCheck);
        }
        rt.idx += 1;
        rt.scrambleInput = '';
        renderGamesLab(container);
      });
    }

    container.querySelectorAll('[data-pair-ans]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = pool[rt.idx % pool.length];
        const chosen = Number(btn.dataset.pairAns);
        const tip = isBn && item.tipBn ? item.tipBn : item.tip;
        if (chosen === item.targetIdx) {
          rt.feedback = { ok: true, msg: (isBn ? 'নিখুঁত শ্রবণ! ' : 'Sharp ear! ') + tip };
          recordGameOutcome('pairs', true, 8, btn);
        } else {
          rt.feedback = { ok: false, msg: (isBn ? 'শব্দটি ছিল "' : 'That was "') + item.pair[item.targetIdx] + '". ' + tip };
          recordGameOutcome('pairs', false, 0, btn);
        }
        rt.idx += 1;
        renderGamesLab(container);
      });
    });

    container.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => speakText(btn.dataset.speak, btn));
    });
  }

  // ---------------------------------------------------------------------------
  // Practice Module 6: Productivity Toolkit (Templates, Banglish Checker, 2-Min Cue-Card Timer)
  // ---------------------------------------------------------------------------
  const EMAIL_TEMPLATES = [
    {
      id: 'leave',
      label: 'Sick Leave Email',
      subject: 'Leave Request — [Your Name] (Today)',
      body: 'Hi [Manager/Sir],\n\nI am down with a mild fever today and need to take the day off to rest. I have left notes on my current tasks with [Teammate], and I expect to be back online tomorrow morning.\n\nBest regards,\n[Your Name]'
    },
    {
      id: 'extension',
      label: 'Assignment Extension',
      subject: 'Request for 24-Hour Extension — [Course Code]',
      body: 'Dear Professor [Last Name],\n\nI have completed the main analysis for [Assignment Name], though I need an extra day to double-check the final section. Would it be possible to submit by [Tomorrow 5 PM]?\n\nThank you for considering my request.\nSincerely,\n[Your Name]'
    },
    {
      id: 'followup',
      label: 'Polite Payment / Reply Nudge',
      subject: 'Quick Follow-Up — [Invoice / Topic]',
      body: 'Hi [Name],\n\nJust checking in on my message from [Tuesday] regarding [Topic]. Please let me know if you need any extra details from my side.\n\nBest regards,\n[Your Name]'
    },
    {
      id: 'linkedin',
      label: 'LinkedIn Connection Note',
      subject: 'LinkedIn DM / Note',
      body: 'Hi [Name], I really enjoyed your recent post on [Topic]. As a final-year student exploring [Field], I would love to connect and follow your work!'
    }
  ];

  const CLICHE_RULES = [
    [/\bdo the needful\b/gi, 'review and approve this request'],
    [/\brevert back\b/gi, 'reply'],
    [/\breturn back\b/gi, 'return'],
    [/\bpassed out\b/gi, 'graduated'],
    [/\btoday morning\b/gi, 'this morning'],
    [/\bmore better\b/gi, 'much better'],
    [/\bmyself\s+([A-Z][a-z]+)/g, 'I am $1'],
    [/\bdiscuss about\b/gi, 'discuss'],
    [/\bexplain me\b/gi, 'explain to me']
  ];

  const CUE_CARDS = [
    'Describe a useful skill you learned outside school—how you learned it and how it helps you today.',
    'Describe a time you solved an unexpected problem under a tight deadline.',
    'Describe a quiet place in your city where you like to think or study.'
  ];

  let toolkitRuntime = null;
  function ensureToolkitRuntime() {
    if (!toolkitRuntime) {
      toolkitRuntime = {
        mode: 'templates', // 'templates' | 'polisher' | 'cue'
        tplIdx: 0,
        draftText: 'Myself Rafi. I passed out last year. Kindly do the needful and revert back today morning.',
        polishResult: null,
        cueIdx: 0,
        cuePhase: 'idle', // 'idle' | 'prep' | 'speak' | 'done'
        cueSec: 60,
        cueNotes: '',
        cueTimerId: null
      };
    }
    return toolkitRuntime;
  }

  function renderToolkitLab(container) {
    if (!container) return;
    const rt = ensureToolkitRuntime();
    let body = '';

    if (rt.mode === 'templates') {
      const tpl = EMAIL_TEMPLATES[rt.tplIdx % EMAIL_TEMPLATES.length];
      body = `
        <div class="space-y-3">
          <div class="flex flex-wrap gap-1.5">
            ${EMAIL_TEMPLATES.map((t, i) => `<button type="button" data-tpl-idx="${i}" class="rounded-full border px-3 py-1 text-xs font-semibold ${i === rt.tplIdx ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted'}">${escapeHtml(t.label)}</button>`).join('')}
          </div>
          <div class="rounded-xl border border-line bg-paper p-4 space-y-2">
            <p class="text-xs font-semibold text-muted">Subject: <span class="text-ink">${escapeHtml(tpl.subject)}</span></p>
            <textarea id="tpl-editor" rows="6" class="challenge-textarea text-sm">${escapeHtml(tpl.body)}</textarea>
            <button type="button" id="tpl-copy-btn" class="btn-primary px-4 py-2 text-xs">Copy Template</button>
          </div>
        </div>
      `;
    } else if (rt.mode === 'polisher') {
      body = `
        <div class="space-y-3">
          <p class="text-xs text-muted">Paste any email or essay to catch common Banglish clichés and upgrade them instantly.</p>
          <textarea id="polish-input" rows="4" class="challenge-textarea text-sm">${escapeHtml(rt.draftText)}</textarea>
          <button type="button" id="polish-run-btn" class="btn-primary px-4 py-2 text-xs">Check &amp; Polish Draft</button>
          ${
            rt.polishResult
              ? `
                <div class="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 space-y-2">
                  <p class="text-xs font-semibold accent-text">${rt.polishResult.fixes} cliché(s) upgraded · ${countWords(rt.polishResult.cleaned)} words</p>
                  <p class="text-sm text-ink whitespace-pre-wrap">${escapeHtml(rt.polishResult.cleaned)}</p>
                  <button type="button" id="polish-copy-btn" class="btn-secondary px-3 py-1.5 text-xs">Copy Polished Text</button>
                </div>
              `
              : ''
          }
        </div>
      `;
    } else {
      const card = CUE_CARDS[rt.cueIdx % CUE_CARDS.length];
      body = `
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-paper p-4 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold uppercase tracking-wider accent-text">IELTS / Viva 2-Min Cue Card</span>
              <span class="font-display text-lg font-bold tabular-nums text-ink">${rt.cueSec}s</span>
            </div>
            <p class="font-display text-base font-semibold text-ink">${escapeHtml(card)}</p>
          </div>
          <textarea id="cue-notes-input" rows="3" class="challenge-textarea text-sm" placeholder="Jot 3–4 bullet keywords during your 60s prep…">${escapeHtml(rt.cueNotes)}</textarea>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="cue-prep-btn" class="btn-secondary px-4 py-2 text-xs">Start 60s Prep</button>
            <button type="button" id="cue-speak-btn" class="btn-primary px-4 py-2 text-xs">Start 2-Min Speaking</button>
            <button type="button" id="cue-next-btn" class="btn-secondary px-3 py-2 text-xs">Next Card</button>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dock-card p-5 sm:p-7 space-y-4">
        <div class="flex flex-wrap gap-1.5">
          <button type="button" data-tk-mode="templates" class="rounded-full border px-3 py-1 text-xs font-semibold ${rt.mode === 'templates' ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted'}">Email Templates</button>
          <button type="button" data-tk-mode="polisher" class="rounded-full border px-3 py-1 text-xs font-semibold ${rt.mode === 'polisher' ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted'}">Draft Polisher</button>
          <button type="button" data-tk-mode="cue" class="rounded-full border px-3 py-1 text-xs font-semibold ${rt.mode === 'cue' ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted'}">2-Min Cue Timer</button>
        </div>
        ${body}
      </div>
    `;

    container.querySelectorAll('[data-tk-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (rt.cueTimerId) { clearInterval(rt.cueTimerId); rt.cueTimerId = null; }
        rt.mode = btn.dataset.tkMode;
        renderToolkitLab(container);
      });
    });

    container.querySelectorAll('[data-tpl-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rt.tplIdx = Number(btn.dataset.tplIdx);
        renderToolkitLab(container);
      });
    });

    const copyBtn = document.getElementById('tpl-copy-btn');
    const tplEditor = document.getElementById('tpl-editor');
    if (copyBtn && tplEditor) {
      copyBtn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(tplEditor.value); } catch (e) {}
        playSound('save');
        showToast('Template copied!');
      });
    }

    const polishInput = document.getElementById('polish-input');
    const polishBtn = document.getElementById('polish-run-btn');
    if (polishInput) polishInput.addEventListener('input', (e) => { rt.draftText = e.target.value; });
    if (polishBtn) {
      polishBtn.addEventListener('click', () => {
        let cleaned = rt.draftText || '';
        let fixes = 0;
        CLICHE_RULES.forEach(([regex, rep]) => {
          const matches = cleaned.match(regex);
          if (matches) fixes += matches.length;
          cleaned = cleaned.replace(regex, rep);
        });
        rt.polishResult = { cleaned, fixes };
        bumpDailyQuest('practice');
        playSound('correct');
        saveState({ keepScroll: true });
        renderToolkitLab(container);
      });
    }
    const polishCopyBtn = document.getElementById('polish-copy-btn');
    if (polishCopyBtn && rt.polishResult) {
      polishCopyBtn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(rt.polishResult.cleaned); } catch (e) {}
        playSound('save');
        showToast('Polished text copied!');
      });
    }

    const cueNotes = document.getElementById('cue-notes-input');
    if (cueNotes) cueNotes.addEventListener('input', (e) => { rt.cueNotes = e.target.value; });
    const startCueTimer = (secs) => {
      if (rt.cueTimerId) clearInterval(rt.cueTimerId);
      rt.cueSec = secs;
      rt.cueTimerId = setInterval(() => {
        rt.cueSec -= 1;
        if (rt.cueSec <= 0) {
          clearInterval(rt.cueTimerId);
          rt.cueTimerId = null;
          rt.cueSec = 0;
          playSound('complete');
          showToast('Time is up!');
        }
        renderToolkitLab(container);
      }, 1000);
      renderToolkitLab(container);
    };
    const prepBtn = document.getElementById('cue-prep-btn');
    const speakBtn = document.getElementById('cue-speak-btn');
    const nextCueBtn = document.getElementById('cue-next-btn');
    if (prepBtn) prepBtn.addEventListener('click', () => startCueTimer(60));
    if (speakBtn) speakBtn.addEventListener('click', () => startCueTimer(120));
    if (nextCueBtn) nextCueBtn.addEventListener('click', () => {
      if (rt.cueTimerId) { clearInterval(rt.cueTimerId); rt.cueTimerId = null; }
      rt.cueIdx += 1;
      rt.cueSec = 60;
      rt.cueNotes = '';
      renderToolkitLab(container);
    });
  }

  // ---------------------------------------------------------------------------
  // Practice Module 7: Vasha Dock Writing Studio (Advanced Bilingual Grammar & Fluency Checker)
  // ---------------------------------------------------------------------------
  const WRITING_STUDIO_PRESETS = [
    {
      id: 'email',
      en: 'Banglish Email',
      bn: 'অফিস ইমেইল',
      goal: 'professional',
      text: 'Respected Sir, Myself Rafi and I passed out from BUET. i am working here since 2 years. Yesterday night I send you the informations, so please kindly do the needful and revert back today morning. Let us discuss about the budget before lunch.'
    },
    {
      id: 'ielts',
      en: 'IELTS Essay',
      bn: 'আইইএলটিএস রচনা',
      goal: 'academic',
      text: 'In order to solve traffic jam, a large number of people thinks that the government should invest more better in public transport. Due to the fact that Dhaka is growing fast, everyone are facing delays. Its very good to build metro lines, but we must to plan carefully.'
    },
    {
      id: 'prof',
      en: 'Professor Request',
      bn: 'শিক্ষককে অনুরোধ',
      goal: 'academic',
      text: 'Dear Sir, Did you checked my assignment yet? One of my friend told me that you gave an advice about the viva. I am good in coding, however i have a lot of homeworks today. Please explain me the deadline again.'
    },
    {
      id: 'interview',
      en: 'Interview Intro',
      bn: 'ইন্টারভিউ পরিচয়',
      goal: 'concise',
      text: 'Myself Nadia. I am very much excited for this role. At this point in time I have an university degree and I can able to work under pressure. I look forward to meet your team soon.'
    }
  ];

  const WRITING_STUDIO_RULES = [
    // Grammar & Agreement
    { id: 'sv-dont', cat: 'grammar', regex: /\b(he|she|it)\s+don['’]?t\b/gi, fix: (m, p1) => p1 + " doesn't", en: 'Use "doesn’t" with singular subjects (he/she/it).', bn: 'He/She/It-এর সাথে "don’t" নয়, "doesn’t" বসে।' },
    { id: 'sv-everyone', cat: 'grammar', regex: /\b(everyone|everybody|someone|somebody|anyone|nobody|each)\s+(are|were)\b/gi, fix: (m, p1, v) => p1 + ' ' + (v.toLowerCase() === 'are' ? 'is' : 'was'), en: 'Indefinite pronouns like "everyone" take a singular verb ("is/was").', bn: '"Everyone/Someone" একবচন, তাই "is/was" বসে।' },
    { id: 'sv-one-of', cat: 'grammar', regex: /\bone of my friend\b/gi, fix: () => 'one of my friends', en: '"One of my..." always takes a plural noun ("friends").', bn: '"One of my"-এর পর বহুবচন বিশেষ্য ("friends") বসে।' },
    { id: 'did-past', cat: 'grammar', regex: /\b(did(?:\s+you|\s+he|\s+she|\s+they|\s+we)?)\s+(went|checked|saw|ate|took|gave|came|wrote|made|did)\b/gi, fix: (m, p1, v) => {
      const base = { went: 'go', checked: 'check', saw: 'see', ate: 'eat', took: 'take', gave: 'give', came: 'come', wrote: 'write', made: 'make', did: 'do' }[v.toLowerCase()] || v;
      return p1 + ' ' + base;
    }, en: 'After "did", always use the base form of the verb.', bn: '"Did"-এর পর সবসময় মূল ক্রিয়া (base verb) বসে।' },
    { id: 'since-duration', cat: 'grammar', regex: /\b(am|is|are)\s+working\s+here\s+since\s+(\d+|two|three|four|five|six|many)\s+(years?|months?|weeks?|days?)\b/gi, fix: (m, v, n, u) => (v.toLowerCase() === 'is' ? 'has been' : 'have been') + ' working here for ' + n + ' ' + u, en: 'Use "have/has been + -ing" with "for" for durations.', bn: 'সময়ের ব্যাপ্তি বোঝাতে "for" এবং "have/has been + ing" বসে।' },
    { id: 'uncountable-plurals', cat: 'grammar', regex: /\b(informations|advices|equipments|furnitures|luggages|homeworks|softwares|datas)\b/gi, fix: (m) => m.slice(0, -1), en: 'This noun is uncountable in English—do not add "-s".', bn: 'এটি uncountable noun, তাই শেষে "-s" যোগ হয় না।' },
    { id: 'double-comp', cat: 'grammar', regex: /\bmore\s+(better|taller|faster|smarter|easier|harder|cheaper|bigger|older|younger)\b/gi, fix: (m, adj) => 'much ' + adj.toLowerCase(), en: 'Avoid double comparatives like "more better"; use "much better" or just "-er".', bn: '"More better"-এর মতো দ্বৈত comparative ভুল; "much better" বলুন।' },
    { id: 'modal-to', cat: 'grammar', regex: /\b(can|must|should|would|could|might)\s+to\s+([a-z]+)\b/gi, fix: (m, mod, v) => mod + ' ' + v, en: 'Modal verbs (can, must, should) are followed directly by the base verb without "to".', bn: 'Modal verb-এর পর সরাসরি মূল ক্রিয়া বসে, "to" লাগে না।' },
    { id: 'can-able', cat: 'grammar', regex: /\bcan\s+able\s+to\b/gi, fix: () => 'can', en: '"Can" and "able to" mean the same thing—use one, not both.', bn: '"Can" এবং "able to" একসাথে বসে না; শুধু "can" বলুন।' },
    { id: 'look-forward', cat: 'grammar', regex: /\blook\s+forward\s+to\s+(meet|see|hear|work|join|talk)\b/gi, fix: (m, v) => 'look forward to ' + v.toLowerCase() + 'ing', en: '"Look forward to" is followed by verb-ing (e.g., "meeting").', bn: '"Look forward to"-এর পর verb+ing বসে।' },
    { id: 'article-an-u', cat: 'grammar', regex: /\ban\s+(university|user|useful|unique|european|unit)\b/gi, fix: (m, w) => 'a ' + w, en: 'Words starting with a "yoo" consonant sound take "a", not "an".', bn: '"University/User"-এর উচ্চারণ "ইউ" হওয়ায় "an" নয়, "a" বসে।' },
    { id: 'article-a-vowel', cat: 'grammar', regex: /\ba\s+(apple|orange|umbrella|hour|honest|idea|email|office|exam|interview)\b/gi, fix: (m, w) => 'an ' + w, en: 'Use "an" before a vowel sound.', bn: 'স্বরধ্বনির (vowel sound) আগে "a" নয়, "an" বসে।' },
    { id: 'prep-discuss', cat: 'grammar', regex: /\bdiscuss\s+about\b/gi, fix: () => 'discuss', en: '"Discuss" takes the topic directly—never "discuss about".', bn: '"Discuss"-এর পর "about" বসে না।' },
    { id: 'prep-explain', cat: 'grammar', regex: /\bexplain\s+me\b/gi, fix: () => 'explain to me', en: 'Always say "explain [something] to me".', bn: 'সবসময় "explain ... to me" বলতে হয়।' },
    { id: 'prep-good-in', cat: 'grammar', regex: /\bgood\s+in\b/gi, fix: () => 'good at', en: 'Use "good at" for skills and subjects, never "good in".', bn: 'দক্ষতা বা বিষয় বোঝাতে "good at" বসে, "good in" নয়।' },
    { id: 'prep-comprise', cat: 'grammar', regex: /\bcomprises\s+of\b/gi, fix: () => 'comprises', en: '"Comprise" never takes "of" in active voice.', bn: '"Comprise"-এর পর "of" বসে না।' },
    { id: 'prep-enter', cat: 'grammar', regex: /\bentered\s+into\s+the\s+(room|hall|office|class)\b/gi, fix: (m, r) => 'entered the ' + r, en: 'Physical entry uses "enter [room]", without "into".', bn: 'কক্ষে প্রবেশ বোঝাতে "enter"-এর পর "into" লাগে না।' },
    { id: 'prep-prefer', cat: 'grammar', regex: /\bprefer\s+([a-z]+)\s+than\b/gi, fix: (m, x) => 'prefer ' + x + ' to', en: 'Use "prefer A to B", never "than".', bn: '"Prefer A to B" বসে, "than" নয়।' },
    { id: 'prep-despite', cat: 'grammar', regex: /\bdespite\s+of\b/gi, fix: () => 'despite', en: 'Use "despite" alone or "in spite of"—never "despite of".', bn: '"Despite of" ভুল; শুধু "despite" অথবা "in spite of" বলুন।' },
    { id: 'people-thinks', cat: 'grammar', regex: /\b(people|students|employees|users)\s+(thinks|wants|needs|has|is)\b/gi, fix: (m, s, v) => {
      const map = { thinks: 'think', wants: 'want', needs: 'need', has: 'have', is: 'are' };
      return s + ' ' + (map[v.toLowerCase()] || v);
    }, en: 'Plural subjects take plural verbs without "-s".', bn: 'বহুবচন কর্তার সাথে ক্রিয়ায় "-s" বসে না।' },

    // Banglish & L1 Bridge
    { id: 'bn-needful', cat: 'banglish', regex: /\b(?:please\s+)?(?:kindly\s+)?do the needful\b/gi, fix: () => 'review and approve this request', en: 'Outdated South Asian phrasing—use clear, modern action verbs.', bn: '"Do the needful" পুরনো ধাঁচের; স্পষ্টভাবে কী করতে হবে তা লিখুন।' },
    { id: 'bn-revert', cat: 'banglish', regex: /\brevert\s+back\b/gi, fix: () => 'reply', en: '"Revert" means return to a previous state; say "reply" or "get back to me".', bn: '"Revert back"-এর বদলে সহজভাবে "reply" বা "get back to me" বলুন।' },
    { id: 'bn-return-back', cat: 'banglish', regex: /\breturn\s+back\b/gi, fix: () => 'return', en: '"Return" already means "back"—drop "back".', bn: '"Return"-এর সাথে "back" যোগ করা বাহুল্য।' },
    { id: 'bn-repeat-again', cat: 'banglish', regex: /\brepeat\s+again\b/gi, fix: () => 'repeat', en: '"Repeat" already means "say again".', bn: '"Repeat again" বাহুল্য; শুধু "repeat" বলুন।' },
    { id: 'bn-passed-out', cat: 'banglish', regex: /\bpassed\s+out\s+from\b/gi, fix: () => 'graduated from', en: '"Passed out" means fainted! Use "graduated from" for education.', bn: '"Passed out" মানে অজ্ঞান হওয়া! পড়াশোনা শেষ করতে "graduated from" বলুন।' },
    { id: 'bn-myself', cat: 'banglish', regex: /\bMyself\s+([A-Z][a-z]+)\b/g, fix: (m, n) => 'I am ' + n, en: 'Never introduce yourself with "Myself [Name]"; say "I am [Name]".', bn: '"Myself" দিয়ে পরিচয় নয়, "I am [নাম]" বলুন।' },
    { id: 'bn-today-morning', cat: 'banglish', regex: /\btoday\s+(morning|evening|afternoon)\b/gi, fix: (m, p) => 'this ' + p.toLowerCase(), en: 'Say "this morning/afternoon/evening" instead of "today morning".', bn: '"Today morning" নয়, "this morning" বলুন।' },
    { id: 'bn-yesterday-night', cat: 'banglish', regex: /\byesterday\s+night\b/gi, fix: () => 'last night', en: 'Natural English uses "last night", not "yesterday night".', bn: '"Yesterday night" নয়, "last night" বলুন।' },
    { id: 'bn-cousin', cat: 'banglish', regex: /\bcousin\s+(brother|sister)\b/gi, fix: () => 'cousin', en: 'Use "cousin" alone—gender is not added after cousin.', bn: '"Cousin brother/sister" নয়, শুধু "cousin" বলুন।' },
    { id: 'bn-open-fan', cat: 'banglish', regex: /\bopen\s+the\s+(fan|light|ac|tv)\b/gi, fix: (m, d) => 'turn on the ' + d, en: 'Electrical devices "turn on", they do not "open".', bn: 'ফ্যান, লাইট বা এসি "turn on" হয়, "open" নয়।' },
    { id: 'bn-give-exam', cat: 'banglish', regex: /\b(give|giving|gave)\s+(an|the|my)\s+exam\b/gi, fix: (m, v, art) => {
      const t = { give: 'take', giving: 'taking', gave: 'took' }[v.toLowerCase()] || 'take';
      return t + ' ' + art + ' exam';
    }, en: 'Students "take" exams; teachers "give" them.', bn: 'শিক্ষার্থীরা পরীক্ষা "take" করে, শিক্ষক "give" করেন।' },
    { id: 'bn-cope-up', cat: 'banglish', regex: /\bcope\s+up\s+with\b/gi, fix: () => 'cope with', en: 'Say "cope with", never "cope up with".', bn: '"Cope up with" নয়, সঠিক হলো "cope with"।' },
    { id: 'bn-respected-sir', cat: 'banglish', regex: /\bRespected\s+(Sir|Madam)\b/g, fix: (m, t) => 'Dear ' + t, en: 'Modern global emails use "Dear [Name/Title]" instead of "Respected Sir".', bn: 'আধুনিক ইমেইলে "Respected Sir"-এর বদলে "Dear [নাম]" বেশি স্বাভাবিক।' },

    // Clarity & Conciseness
    { id: 'cl-in-order-to', cat: 'clarity', regex: /\bin\s+order\s+to\b/gi, fix: () => 'to', en: 'Tighten "in order to" to simply "to".', bn: '"In order to"-এর বদলে সংক্ষেপে "to" লিখুন।' },
    { id: 'cl-due-to-fact', cat: 'clarity', regex: /\bdue\s+to\s+the\s+fact\s+that\b/gi, fix: () => 'because', en: 'Replace wordy "due to the fact that" with "because".', bn: 'কথা সংক্ষিপ্ত করতে "because" ব্যবহার করুন।' },
    { id: 'cl-at-this-point', cat: 'clarity', regex: /\bat\s+this\s+point\s+in\s+time\b/gi, fix: () => 'currently', en: 'Replace "at this point in time" with "now" or "currently".', bn: 'সহজভাবে "now" বা "currently" বলুন।' },
    { id: 'cl-large-number', cat: 'clarity', regex: /\ba\s+large\s+number\s+of\b/gi, fix: () => 'many', en: '"Many" or "numerous" is sharper than "a large number of".', bn: 'আরও স্পষ্ট লিখতে "many" বা "numerous" ব্যবহার করুন।' },
    { id: 'cl-very-much-excited', cat: 'clarity', regex: /\bvery\s+much\s+excited\b/gi, fix: () => 'thrilled', en: 'Swap weak "very much excited" for "excited" or "thrilled".', bn: '"Very much excited"-এর বদলে "excited" বা "thrilled" বেশি সুন্দর।' },
    { id: 'cl-repeated-word', cat: 'clarity', regex: /\b([a-z]+)\s+\1\b/gi, fix: (m, w) => w, en: 'Repeated word detected—remove the duplicate.', bn: 'একই শব্দ পরপর দুবার এসেছে—একটি বাদ দিন।' },

    // Mechanics & Punctuation
    { id: 'mc-lower-i', cat: 'mechanics', regex: /(?:^|\s)(i)(?=\s|['’]|$)/g, fix: (m) => m.replace('i', 'I'), en: 'The pronoun "I" is always capitalized in English.', bn: 'সর্বনাম "I" সবসময় বড় হাতের অক্ষরে হয়।' },
    { id: 'mc-its', cat: 'mechanics', regex: /\bIts\s+(very|really|important|clear|good|bad|hard|easy|time)\b/g, fix: (m, w) => "It's " + w, en: 'Use "It’s" (with an apostrophe) for "It is".', bn: '"It is" বোঝাতে "It’s" (অ্যাপোস্ট্রফি সহ) বসে।' },
    { id: 'mc-missing-apo', cat: 'mechanics', regex: /\b(dont|cant|wont|didnt|doesnt|isnt|arent|ive)\b/gi, fix: (m) => {
      const map = { dont: "don't", cant: "can't", wont: "won't", didnt: "didn't", doesnt: "doesn't", isnt: "isn't", arent: "aren't", ive: "I've" };
      return map[m.toLowerCase()] || m;
    }, en: 'Add the missing apostrophe in contractions.', bn: 'সংক্ষিপ্ত শব্দে (contraction) অ্যাপোস্ট্রফি যোগ করুন।' },
    { id: 'mc-space-punct', cat: 'mechanics', regex: /\s+([,.!?])/g, fix: (m, p) => p, en: 'Remove the extra space before punctuation.', bn: 'বিরাম চিহ্নের আগে অতিরিক্ত স্পেস বাদ দিন।' },

    // Tone & Vocabulary
    { id: 'tn-very-good', cat: 'tone', goals: ['academic', 'professional', 'concise'], regex: /\bvery\s+good\b/gi, fix: () => 'excellent', en: 'Upgrade "very good" to "excellent" or "strong" for formal writing.', bn: 'আনুষ্ঠানিক লেখায় "very good"-এর বদলে "excellent" ব্যবহার করুন।' },
    { id: 'tn-a-lot-of', cat: 'tone', goals: ['academic', 'professional'], regex: /\ba\s+lot\s+of\b/gi, fix: () => 'numerous', en: 'In academic/formal writing, prefer "numerous" or "significant" over "a lot of".', bn: 'একাডেমিক লেখায় "a lot of"-এর বদলে "numerous" বা "many" ভালো শোনায়।' },
    { id: 'tn-gonna', cat: 'tone', goals: ['academic', 'professional', 'concise'], regex: /\b(gonna|wanna|gotta)\b/gi, fix: (m) => ({ gonna: 'going to', wanna: 'want to', gotta: 'have to' }[m.toLowerCase()] || m), en: 'Avoid text-speak ("gonna/wanna") in formal or academic writing.', bn: 'অফিসিয়াল বা একাডেমিক লেখায় "gonna/wanna" এড়িয়ে চলুন।' },

    // Bot / AI-Tone Detection & Humanizer
    { id: 'bot-delve', cat: 'bot', regex: /\bdelve\s+into\b/gi, fix: () => 'explore', en: 'Common AI cliché ("delve into")—use natural verbs like "explore" or "examine".', bn: 'এটি AI-সদৃশ শব্দ ("delve into")—স্বাভাবিকভাবে "explore" বা "examine" লিখুন।' },
    { id: 'bot-tapestry', cat: 'bot', regex: /\b(rich\s+)?tapestry\b/gi, fix: () => 'mix', en: 'Classic AI metaphor ("tapestry")—replace with "mix", "blend", or "range".', bn: 'কৃত্রিম বা বট-সদৃশ শব্দ ("tapestry")—"mix" বা "blend" ব্যবহার করুন।' },
    { id: 'bot-testament', cat: 'bot', regex: /\btestament\s+to\b/gi, fix: () => 'proof of', en: 'Overused AI phrasing ("testament to")—try "proof of" or "shows".', bn: 'বট-সদৃশ বাক্যাংশ ("testament to")—"proof of" বা "shows" বেশি স্বাভাবিক।' },
    { id: 'bot-worth-noting', cat: 'bot', regex: /\bit\s+is\s+worth\s+noting\s+that\b/gi, fix: () => 'notably,', en: 'Robotic filler ("it is worth noting that")—state the point directly.', bn: 'অতিরিক্ত বট-সদৃশ ভূমিকা বাদ দিয়ে সরাসরি মূল কথা লিখুন।' },
    { id: 'bot-crucial-role', cat: 'bot', regex: /\bplays?\s+a\s+(crucial|pivotal|vital)\s+role\b/gi, fix: () => 'matters greatly', en: 'AI-heavy phrasing ("plays a crucial/pivotal role")—be specific about how it helps.', bn: 'AI-সদৃশ বাক্যাংশ—নির্দিষ্টভাবে কী ভূমিকা রাখে তা লিখুন।' },
    { id: 'bot-leverage', cat: 'bot', regex: /\bleveraging?\b|\bleverage\b/gi, fix: (m) => (/ing$/i.test(m) ? 'using' : 'use'), en: 'Corporate/AI buzzword ("leverage")—plain "use" sounds more human.', bn: 'কৃত্রিম শব্দ ("leverage")-এর বদলে সহজভাবে "use" বলুন।' },
    { id: 'bot-utilize', cat: 'bot', regex: /\butilize[ds]?\b/gi, fix: (m) => (/d$/i.test(m) ? 'used' : /s$/i.test(m) ? 'uses' : 'use'), en: 'Replace stiff "utilize" with natural "use".', bn: '"Utilize"-এর চেয়ে স্বাভাবিক "use" বেশি মানবিক শোনায়।' },
    { id: 'bot-landscape', cat: 'bot', regex: /\bever-evolving\s+landscape\b/gi, fix: () => 'changing field', en: 'Classic bot cliché ("ever-evolving landscape")—say "changing field" or "market".', bn: 'এটি প্রচলিত AI ক্লিশে—"changing field" লিখুন।' },
    { id: 'bot-moreover', cat: 'bot', regex: /\b(moreover|furthermore),\s*/gi, fix: () => 'Also, ', en: 'Heavy transition ("Moreover/Furthermore") can feel robotic—try "Also" or "Plus".', bn: 'অতিরিক্ত "Moreover/Furthermore" রোবটিক শোনায়—সহজ সংযোজক ব্যবহার করুন।' }
  ];

  let writingStudioRuntime = null;
  function ensureWritingStudioRuntime() {
    if (!writingStudioRuntime) {
      writingStudioRuntime = {
        text: WRITING_STUDIO_PRESETS[0].text,
        goal: 'professional', // 'professional' | 'academic' | 'concise' | 'casual'
        filterCat: 'all',
        dismissedIds: {},
        selectedIssueIdx: 0
      };
    }
    return writingStudioRuntime;
  }

  function analyzeWritingStudio(text, goal, dismissedMap) {
    const src = String(text || '');
    const rawMatches = [];
    for (let r = 0; r < WRITING_STUDIO_RULES.length; r += 1) {
      const rule = WRITING_STUDIO_RULES[r];
      if (rule.goals && !rule.goals.includes(goal)) continue;
      rule.regex.lastIndex = 0;
      let match;
      while ((match = rule.regex.exec(src)) !== null) {
        let start = match.index;
        let full = match[0];
        if (rule.id === 'mc-lower-i' && /^\s/.test(full)) {
          start += 1;
          full = full.slice(1);
        }
        const end = start + full.length;
        const replacement = rule.fix(...match);
        const key = rule.id + '@' + start + ':' + full;
        if (!dismissedMap || !dismissedMap[key]) {
          rawMatches.push({
            key,
            ruleId: rule.id,
            cat: rule.cat,
            start,
            end,
            original: full,
            replacement: String(replacement).trim(),
            en: rule.en,
            bn: rule.bn
          });
        }
        if (match.index === rule.regex.lastIndex) rule.regex.lastIndex += 1;
      }
    }
    rawMatches.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
    // Remove overlapping matches (keep earlier/longer)
    const issues = [];
    let lastEnd = -1;
    for (let i = 0; i < rawMatches.length; i += 1) {
      if (rawMatches[i].start >= lastEnd) {
        issues.push(rawMatches[i]);
        lastEnd = rawMatches[i].end;
      }
    }

    const words = src.trim() ? src.trim().split(/\s+/).length : 0;
    const rawSentences = src.trim() ? src.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean) : [];
    const sentences = rawSentences.length;
    const avgLen = sentences ? Math.round((words / sentences) * 10) / 10 : 0;
    const penalty = issues.reduce((acc, it) => acc + (it.cat === 'grammar' || it.cat === 'banglish' ? 7 : it.cat === 'bot' ? 3 : 4), 0);
    const score = words === 0 ? 100 : Math.max(18, Math.min(100, 100 - penalty));

    // Bot / AI-Tone Likelihood Score (0-100%)
    const botHits = issues.filter((it) => it.cat === 'bot').length;
    const sentLengths = rawSentences.map((s) => s.split(/\s+/).length);
    let lowVarianceBonus = 0;
    if (sentLengths.length >= 3) {
      const mean = sentLengths.reduce((a, b) => a + b, 0) / sentLengths.length;
      const variance = sentLengths.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / sentLengths.length;
      if (variance < 6 && mean >= 10) lowVarianceBonus = 14;
    }
    const passiveCount = (src.match(/\b(is|are|was|were|been|be)\s+[a-z]+ed\b/gi) || []).length;
    const passiveBonus = passiveCount >= 2 ? Math.min(16, passiveCount * 5) : 0;
    const banglishDiscount = issues.filter((it) => it.cat === 'banglish').length * 4;
    const botScore = words < 5
      ? 0
      : Math.max(4, Math.min(96, Math.round(8 + botHits * 18 + lowVarianceBonus + passiveBonus - banglishDiscount)));
    return { issues, words, sentences, avgLen, score, botScore };
  }

  function renderGrammarCheckerLab(container) {
    if (!container) return;
    const rt = ensureWritingStudioRuntime();
    const isBn = getUiLang() === 'bn';
    const analysis = analyzeWritingStudio(rt.text, rt.goal, rt.dismissedIds);
    const filteredIssues = rt.filterCat === 'all'
      ? analysis.issues
      : analysis.issues.filter((it) => it.cat === rt.filterCat);

    const catMeta = {
      grammar: { en: 'Grammar', bn: 'গ্রামার', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
      banglish: { en: 'Banglish', bn: 'বাংলিশ', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
      clarity: { en: 'Clarity', bn: 'স্পষ্টতা', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
      mechanics: { en: 'Mechanics', bn: 'যতিচিহ্ন', badge: 'bg-teal-50 text-teal-700 border-teal-200' },
      tone: { en: 'Tone', bn: 'টোন', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
      bot: { en: 'Bot / AI Tone', bn: 'বট / AI টোন', badge: 'bg-sky-50 text-sky-700 border-sky-200' }
    };

    // Build annotated HTML preview
    let annotatedHtml = '';
    if (!rt.text.trim()) {
      annotatedHtml = '<span class="text-muted">' + escapeHtml(isBn ? 'এখানে আপনার ইংরেজি লেখা পেস্ট করুন বা লিখুন…' : 'Type or paste your English text below to see live highlights…') + '</span>';
    } else {
      let cursor = 0;
      analysis.issues.forEach((it, idx) => {
        if (it.start > cursor) {
          annotatedHtml += escapeHtml(rt.text.slice(cursor, it.start));
        }
        const activeCls = idx === rt.selectedIssueIdx ? ' is-selected' : '';
        annotatedHtml += `<mark data-gc-mark="${idx}" class="gc-mark gc-mark-${it.cat}${activeCls}" title="${escapeHtml(it.replacement)}">${escapeHtml(rt.text.slice(it.start, it.end))}</mark>`;
        cursor = it.end;
      });
      if (cursor < rt.text.length) {
        annotatedHtml += escapeHtml(rt.text.slice(cursor));
      }
    }

    const scoreColor = analysis.score >= 85 ? 'text-emerald-600' : analysis.score >= 65 ? 'text-amber-600' : 'text-rose-600';
    const botColor = analysis.botScore <= 25 ? 'text-emerald-600' : analysis.botScore <= 55 ? 'text-amber-600' : 'text-sky-600';
    const botStatusLabel = analysis.botScore <= 25
      ? (isBn ? 'স্বাভাবিক মানবিক' : 'Human-Like')
      : analysis.botScore <= 55
        ? (isBn ? 'হালকা রোবটিক' : 'Mixed Tone')
        : (isBn ? 'উচ্চ AI/বট টোন' : 'High AI-Tone');

    container.innerHTML = `
      <div class="dock-card p-5 sm:p-7 space-y-5">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider accent-text">
              ${isBn ? 'ভাষা ডক রাইটিং স্টুডিও' : 'Vasha Dock Writing Studio'}
            </span>
            <h2 class="font-display mt-1 text-lg font-bold text-ink sm:text-xl">
              ${isBn ? 'স্মার্ট গ্রামার, বাংলিশ ও ফ্লুয়েন্সি চেকার' : 'Smart Grammar, Banglish & Fluency Checker'}
            </h2>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <label class="text-xs font-semibold text-muted" for="gc-goal-select">${isBn ? 'উদ্দেশ্য:' : 'Goal:'}</label>
            <select id="gc-goal-select" class="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink">
              <option value="professional" ${rt.goal === 'professional' ? 'selected' : ''}>${isBn ? 'প্রফেশনাল ইমেইল' : 'Professional Email'}</option>
              <option value="academic" ${rt.goal === 'academic' ? 'selected' : ''}>${isBn ? 'একাডেমিক / IELTS' : 'Academic / IELTS'}</option>
              <option value="concise" ${rt.goal === 'concise' ? 'selected' : ''}>${isBn ? 'সংক্ষিপ্ত ও স্পষ্ট' : 'Concise Executive'}</option>
              <option value="casual" ${rt.goal === 'casual' ? 'selected' : ''}>${isBn ? 'সাধারণ / দৈনন্দিন' : 'Casual / Daily'}</option>
            </select>
          </div>
        </div>

        <!-- Sample Presets -->
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs font-medium text-muted mr-1">${isBn ? 'নমুনা:' : 'Samples:'}</span>
          ${WRITING_STUDIO_PRESETS.map((p) => `<button type="button" data-gc-preset="${p.id}" class="rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold text-ink hover:border-[var(--accent)] transition">${escapeHtml(isBn ? p.bn : p.en)}</button>`).join('')}
          <button type="button" id="gc-clear-btn" class="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-muted hover:text-ink">${isBn ? 'মুছুন' : 'Clear'}</button>
        </div>

        <!-- Scoreboard -->
        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div class="rounded-xl border border-line bg-paper p-3">
            <p class="text-[11px] font-medium text-muted">${isBn ? 'রাইটিং স্কোর' : 'Writing Score'}</p>
            <p class="font-display text-xl font-bold tabular-nums ${scoreColor}">${analysis.score}<span class="text-xs font-normal text-muted">/100</span></p>
          </div>
          <div class="rounded-xl border border-line bg-paper p-3">
            <p class="text-[11px] font-medium text-muted">${isBn ? 'বট / AI স্কোর' : 'Bot / AI Score'}</p>
            <p class="font-display text-xl font-bold tabular-nums ${botColor}">${analysis.botScore}% <span class="text-[11px] font-semibold">${escapeHtml(botStatusLabel)}</span></p>
          </div>
          <div class="rounded-xl border border-line bg-paper p-3">
            <p class="text-[11px] font-medium text-muted">${isBn ? 'মোট সমস্যা' : 'Issues Found'}</p>
            <p class="font-display text-xl font-bold tabular-nums text-ink">${analysis.issues.length}</p>
          </div>
          <div class="rounded-xl border border-line bg-paper p-3">
            <p class="text-[11px] font-medium text-muted">${isBn ? 'শব্দ সংখ্যা' : 'Words'}</p>
            <p class="font-display text-xl font-bold tabular-nums text-ink">${analysis.words}</p>
          </div>
          <div class="rounded-xl border border-line bg-paper p-3 col-span-2 sm:col-span-1">
            <p class="text-[11px] font-medium text-muted">${isBn ? 'গড় বাক্য দৈর্ঘ্য' : 'Avg Sentence'}</p>
            <p class="font-display text-xl font-bold tabular-nums text-ink">${analysis.avgLen} <span class="text-xs font-normal text-muted">w</span></p>
          </div>
        </div>

        <!-- Editor & Live Highlighted Preview -->
        <div class="grid gap-4 lg:grid-cols-2">
          <div class="space-y-2">
            <label for="gc-editor" class="block text-xs font-semibold uppercase tracking-wider text-muted">${isBn ? 'আপনার লেখা লিখুন বা পেস্ট করুন' : 'Write or Paste Your Text'}</label>
            <textarea id="gc-editor" rows="7" class="challenge-textarea text-sm leading-relaxed" placeholder="${escapeHtml(isBn ? 'ইংরেজি বাক্য, ইমেইল বা রচনা লিখুন…' : 'Write your English email, essay, or message here…')}">${escapeHtml(rt.text)}</textarea>
            <div class="flex flex-wrap gap-2 pt-1">
              ${analysis.issues.length > 0 ? `<button type="button" id="gc-fix-all-btn" class="btn-primary px-4 py-2 text-xs">${isBn ? `সব (${analysis.issues.length}) ঠিক করুন` : `Fix All (${analysis.issues.length})`}</button>` : ''}
              <button type="button" id="gc-speak-btn" class="btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">${ICONS.speaker}<span>${isBn ? 'শুনুন' : 'Listen'}</span></button>
              <button type="button" id="gc-copy-btn" class="btn-secondary px-3 py-2 text-xs">${isBn ? 'কপি করুন' : 'Copy Text'}</button>
              <button type="button" id="gc-save-btn" class="btn-secondary px-3 py-2 text-xs">${isBn ? 'নোটবুকে সেভ' : 'Save to Notebook'}</button>
            </div>
          </div>

          <div class="space-y-2">
            <p class="text-xs font-semibold uppercase tracking-wider text-muted">${isBn ? 'লাইভ হাইলাইট প্রিভিউ (ভুলে ক্লিক করুন)' : 'Live Annotated Preview (Click any highlight)'}</p>
            <div id="gc-preview" class="min-h-[170px] rounded-xl border border-line bg-paper p-4 text-sm leading-relaxed text-ink whitespace-pre-wrap">${annotatedHtml}</div>
          </div>
        </div>

        <!-- Category Filters -->
        <div class="flex flex-wrap gap-1.5 pt-1">
          <button type="button" data-gc-cat="all" class="rounded-full border px-3 py-1 text-xs font-semibold ${rt.filterCat === 'all' ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted'}">${isBn ? 'সব' : 'All'} (${analysis.issues.length})</button>
          ${Object.keys(catMeta).map((cat) => {
            const count = analysis.issues.filter((i) => i.cat === cat).length;
            return `<button type="button" data-gc-cat="${cat}" class="rounded-full border px-3 py-1 text-xs font-semibold ${rt.filterCat === cat ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted'}">${escapeHtml(isBn ? catMeta[cat].bn : catMeta[cat].en)} (${count})</button>`;
          }).join('')}
        </div>

        <!-- Suggestions List -->
        <div class="space-y-2.5">
          ${
            filteredIssues.length === 0
              ? `<div class="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm font-medium text-emerald-800">${isBn ? 'দারুণ! নির্বাচিত ক্যাটাগরিতে কোনো ভুল পাওয়া যায়নি।' : 'Clean! No issues found in this category.'}</div>`
              : filteredIssues.map((it) => {
                  const globalIdx = analysis.issues.indexOf(it);
                  const cm = catMeta[it.cat] || catMeta.grammar;
                  const isSel = globalIdx === rt.selectedIssueIdx;
                  return `
                    <div id="gc-card-${globalIdx}" class="rounded-xl border p-3.5 transition ${isSel ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-line bg-white'}">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cm.badge}">${escapeHtml(isBn ? cm.bn : cm.en)}</span>
                          <span class="text-xs line-through text-rose-600">${escapeHtml(it.original)}</span>
                          <span class="text-xs text-muted">→</span>
                          <span class="text-xs font-bold text-emerald-700">${escapeHtml(it.replacement)}</span>
                        </div>
                        <div class="flex items-center gap-1.5">
                          <button type="button" data-gc-apply="${globalIdx}" class="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700">${isBn ? 'সঠিক করুন' : 'Apply Fix'}</button>
                          <button type="button" data-gc-dismiss="${globalIdx}" class="rounded-lg border border-line bg-white px-2 py-1 text-xs font-medium text-muted hover:text-ink">${isBn ? 'বাদ দিন' : 'Dismiss'}</button>
                        </div>
                      </div>
                      <p class="mt-2 text-xs text-ink">${escapeHtml(it.en)}</p>
                      <p class="mt-0.5 font-bangla text-xs text-muted">${escapeHtml(it.bn)}</p>
                    </div>
                  `;
                }).join('')
          }
        </div>
      </div>
    `;

    const editorEl = document.getElementById('gc-editor');
    if (editorEl) {
      editorEl.addEventListener('input', (e) => {
        rt.text = e.target.value;
        const pos = editorEl.selectionStart;
        renderGrammarCheckerLab(container);
        const nextEd = document.getElementById('gc-editor');
        if (nextEd) {
          nextEd.focus();
          try { nextEd.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    const goalSel = document.getElementById('gc-goal-select');
    if (goalSel) {
      goalSel.addEventListener('change', () => {
        rt.goal = goalSel.value;
        playSound('tap');
        renderGrammarCheckerLab(container);
      });
    }

    container.querySelectorAll('[data-gc-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = WRITING_STUDIO_PRESETS.find((p) => p.id === btn.dataset.gcPreset);
        if (!preset) return;
        rt.text = preset.text;
        rt.goal = preset.goal;
        rt.dismissedIds = {};
        rt.selectedIssueIdx = 0;
        renderGrammarCheckerLab(container);
      });
    });

    const clearBtn = document.getElementById('gc-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        rt.text = '';
        rt.dismissedIds = {};
        rt.selectedIssueIdx = 0;
        renderGrammarCheckerLab(container);
      });
    }

    container.querySelectorAll('[data-gc-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rt.filterCat = btn.dataset.gcCat;
        renderGrammarCheckerLab(container);
      });
    });

    container.querySelectorAll('[data-gc-mark]').forEach((mark) => {
      mark.addEventListener('click', () => {
        rt.selectedIssueIdx = Number(mark.dataset.gcMark);
        renderGrammarCheckerLab(container);
        const card = document.getElementById('gc-card-' + rt.selectedIssueIdx);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });

    container.querySelectorAll('[data-gc-apply]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.gcApply);
        const it = analysis.issues[idx];
        if (!it) return;
        rt.text = rt.text.slice(0, it.start) + it.replacement + rt.text.slice(it.end);
        rt.selectedIssueIdx = 0;
        bumpDailyQuest('practice');
        awardXp(5, btn, false);
        saveState({ keepScroll: true });
        renderGrammarCheckerLab(container);
      });
    });

    container.querySelectorAll('[data-gc-dismiss]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.gcDismiss);
        const it = analysis.issues[idx];
        if (!it) return;
        rt.dismissedIds[it.key] = true;
        renderGrammarCheckerLab(container);
      });
    });

    const fixAllBtn = document.getElementById('gc-fix-all-btn');
    if (fixAllBtn) {
      fixAllBtn.addEventListener('click', () => {
        if (!analysis.issues.length) return;
        let updated = rt.text;
        for (let i = analysis.issues.length - 1; i >= 0; i -= 1) {
          const it = analysis.issues[i];
          updated = updated.slice(0, it.start) + it.replacement + updated.slice(it.end);
        }
        rt.text = updated;
        rt.selectedIssueIdx = 0;
        bumpDailyQuest('practice');
        awardXp(Math.min(25, analysis.issues.length * 4), fixAllBtn, true);
        saveState({ keepScroll: true });
        renderGrammarCheckerLab(container);
      });
    }

    const speakBtn = document.getElementById('gc-speak-btn');
    if (speakBtn) {
      speakBtn.addEventListener('click', () => {
        if (rt.text.trim()) speakText(rt.text, speakBtn);
      });
    }

    const copyBtn = document.getElementById('gc-copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(rt.text);
          playSound('save');
          showToast(isBn ? 'লেখা কপি হয়েছে!' : 'Text copied!');
        } catch (err) {
          showToast(isBn ? 'টেক্সটবক্স থেকে কপি করুন।' : 'Copy from the editor box.');
        }
      });
    }

    const saveBtn = document.getElementById('gc-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const snippet = rt.text.trim().slice(0, 220);
        if (!snippet) return;
        if (!Array.isArray(state.saved)) state.saved = [];
        state.saved.unshift({
          id: 'ws-' + Date.now(),
          en: snippet,
          bn: isBn ? 'রাইটিং স্টুডিও থেকে সেভ করা' : 'Saved from Writing Studio',
          source: 'Writing Studio',
          savedAt: new Date().toISOString()
        });
        playSound('save');
        triggerCorrectVisual(saveBtn);
        saveState({ keepScroll: true });
        showToast(isBn ? 'নোটবুকে সেভ হয়েছে!' : 'Saved to Notebook!');
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Practice Module 8: Bidirectional Auto Translator (English ↔ Bangla)
  // ---------------------------------------------------------------------------
  const TRANSLATOR_CACHE_KEY = 'vasha_dock_translator_cache_v1';
  const TRANSLATOR_SAMPLES = [
    { labelEn: 'Bangla → Office', labelBn: 'বাংলা → অফিস', text: 'আমি আগামীকাল অফিসে একটু দেরিতে আসব।' },
    { labelEn: 'Bangla → Request', labelBn: 'বাংলা → অনুরোধ', text: 'দয়া করে এই বিষয়টি আমাকে আরেকটু বুঝিয়ে বলবেন?' },
    { labelEn: 'English → Meeting', labelBn: 'ইংরেজি → মিটিং', text: 'Could we align on the next steps before Friday?' },
    { labelEn: 'English → Follow-up', labelBn: 'ইংরেজি → ফলো-আপ', text: 'I would appreciate a quick update when you have a moment.' }
  ];

  const TRANSLATOR_OFFLINE_PHRASES = {
    'আমি আগামীকাল অফিসে একটু দেরিতে আসব।': 'I will be coming to the office a little late tomorrow.',
    'দয়া করে এই বিষয়টি আমাকে আরেকটু বুঝিয়ে বলবেন?': 'Could you please explain this topic to me a bit more?',
    'could we align on the next steps before friday?': 'শুক্রবারের আগে কি আমরা পরবর্তী ধাপগুলো নিয়ে একমত হতে পারি?',
    'i would appreciate a quick update when you have a moment.': 'আপনার সময় হলে একটি সংক্ষিপ্ত আপডেট পেলে উপকৃত হব।'
  };

  let translatorRuntime = null;
  function ensureTranslatorRuntime() {
    if (!translatorRuntime) {
      translatorRuntime = {
        input: TRANSLATOR_SAMPLES[0].text,
        mode: 'auto', // 'auto' | 'en-bn' | 'bn-en'
        detectedDir: 'bn-en',
        output: TRANSLATOR_OFFLINE_PHRASES[TRANSLATOR_SAMPLES[0].text],
        sourceBadge: 'Instant Phrasebook',
        loading: false,
        error: '',
        history: [],
        debounceId: null
      };
    }
    return translatorRuntime;
  }

  function detectTranslatorDirection(text, mode) {
    if (mode === 'en-bn' || mode === 'bn-en') return mode;
    return /[\u0980-\u09FF]/.test(String(text || '')) ? 'bn-en' : 'en-bn';
  }

  function readTranslatorCache() {
    try {
      const raw = localStorage.getItem(TRANSLATOR_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeTranslatorCache(key, val) {
    try {
      const cache = readTranslatorCache();
      cache[key] = val;
      const keys = Object.keys(cache);
      if (keys.length > 150) delete cache[keys[0]];
      localStorage.setItem(TRANSLATOR_CACHE_KEY, JSON.stringify(cache));
    } catch (_) {}
  }

  function offlineLookupTranslation(text, dir) {
    const clean = String(text || '').trim();
    if (!clean) return '';
    const lower = clean.toLowerCase();
    if (TRANSLATOR_OFFLINE_PHRASES[clean]) return TRANSLATOR_OFFLINE_PHRASES[clean];
    if (TRANSLATOR_OFFLINE_PHRASES[lower]) return TRANSLATOR_OFFLINE_PHRASES[lower];

    if (dictionaryBank && Array.isArray(dictionaryBank)) {
      if (dir === 'en-bn') {
        const match = dictionaryBank.find((e) => e.en && e.en.toLowerCase() === lower);
        if (match && match.bn) return match.bn;
      } else {
        const match = dictionaryBank.find((e) => e.bn && e.bn.includes(clean));
        if (match && match.en) return match.en;
      }
    }
    return '';
  }

  async function runAutoTranslation(container) {
    const rt = ensureTranslatorRuntime();
    const raw = String(rt.input || '').trim();
    rt.detectedDir = detectTranslatorDirection(raw, rt.mode);
    if (!raw) {
      rt.output = '';
      rt.sourceBadge = '';
      rt.loading = false;
      rt.error = '';
      renderTranslatorLab(container);
      return;
    }

    const cacheKey = rt.detectedDir + '::' + raw;
    const cached = readTranslatorCache()[cacheKey];
    if (cached) {
      rt.output = cached;
      rt.sourceBadge = 'Cached';
      rt.loading = false;
      rt.error = '';
      renderTranslatorLab(container);
      return;
    }

    const offlineHit = offlineLookupTranslation(raw, rt.detectedDir);
    if (offlineHit) {
      rt.output = offlineHit;
      rt.sourceBadge = 'Offline Phrasebook';
    }

    rt.loading = true;
    rt.error = '';
    renderTranslatorLab(container);

    const langpair = rt.detectedDir === 'bn-en' ? 'bn|en' : 'en|bn';
    try {
      const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(raw.slice(0, 480)) + '&langpair=' + encodeURIComponent(langpair);
      const res = await fetch(url);
      if (res && res.ok) {
        const data = await res.json();
        const translated = data && data.responseData && data.responseData.translatedText
          ? String(data.responseData.translatedText).trim()
          : '';
        if (translated && translated.toLowerCase() !== raw.toLowerCase()) {
          rt.output = translated;
          rt.sourceBadge = 'Live Auto-Translate';
          writeTranslatorCache(cacheKey, translated);
          rt.history = [{ dir: rt.detectedDir, src: raw, out: translated }, ...rt.history.filter((h) => h.src !== raw)].slice(0, 8);
          rt.loading = false;
          playSound('correct');
          renderTranslatorLab(container);
          return;
        }
      }
      throw new Error('Empty translation');
    } catch (_) {
      rt.loading = false;
      if (offlineHit) {
        rt.output = offlineHit;
        rt.sourceBadge = 'Offline Dictionary';
      } else {
        rt.error = getUiLang() === 'bn'
          ? 'অনলাইন অনুবাদ পাওয়া যায়নি (অফলাইন বা নেটওয়ার্ক সীমিত)।'
          : 'Live translation unavailable offline—connect to translate full sentences.';
      }
      renderTranslatorLab(container);
    }
  }

  function renderTranslatorLab(container) {
    if (!container) return;
    const rt = ensureTranslatorRuntime();
    const isBn = getUiLang() === 'bn';
    rt.detectedDir = detectTranslatorDirection(rt.input, rt.mode);
    const isBnToEn = rt.detectedDir === 'bn-en';
    const dirBadge = isBnToEn
      ? (isBn ? 'বাংলা → English (অটো)' : 'Bangla → English (Auto)')
      : (isBn ? 'English → বাংলা (অটো)' : 'English → Bangla (Auto)');
    const enTextForSpeech = isBnToEn ? rt.output : rt.input;

    container.innerHTML = `
      <div class="dock-card p-5 sm:p-7 space-y-5">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider accent-text">
              ${isBn ? 'অটো অনুবাদক (EN ↔ বাংলা)' : 'Bidirectional Auto Translator'}
            </span>
            <h2 class="font-display mt-1 text-lg font-bold text-ink sm:text-xl">
              ${isBn ? 'ইংরেজি ↔ বাংলা তাৎক্ষণিক অনুবাদক' : 'English ↔ Bangla Smart Translator'}
            </h2>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            ${['auto', 'en-bn', 'bn-en'].map((m) => {
              const label = m === 'auto' ? (isBn ? 'অটো শনাক্ত' : 'Auto Detect') : (m === 'en-bn' ? 'EN → বাংলা' : 'বাংলা → EN');
              return `<button type="button" data-tr-mode="${m}" class="rounded-full border px-3 py-1 text-xs font-semibold ${rt.mode === m ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted'}">${escapeHtml(label)}</button>`;
            }).join('')}
          </div>
        </div>

        <!-- Sample Chips -->
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs font-medium text-muted mr-1">${isBn ? 'নমুনা:' : 'Try:'}</span>
          ${TRANSLATOR_SAMPLES.map((s, idx) => `<button type="button" data-tr-sample="${idx}" class="rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold text-ink hover:border-[var(--accent)] transition">${escapeHtml(isBn ? s.labelBn : s.labelEn)}</button>`).join('')}
        </div>

        <!-- Input & Output Panes -->
        <div class="grid gap-4 lg:grid-cols-2">
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label for="tr-input" class="text-xs font-semibold uppercase tracking-wider text-muted">${escapeHtml(dirBadge)}</label>
              <button type="button" id="tr-clear-btn" class="text-xs font-medium text-muted hover:text-ink">${isBn ? 'মুছুন' : 'Clear'}</button>
            </div>
            <textarea id="tr-input" rows="5" class="challenge-textarea text-sm leading-relaxed ${isBnToEn ? 'font-bangla' : ''}" placeholder="${escapeHtml(isBn ? 'ইংরেজি বা বাংলায় যেকোনো বাক্য লিখুন বা পেস্ট করুন…' : 'Type or paste English or Bangla text here…')}">${escapeHtml(rt.input)}</textarea>
            <div class="flex flex-wrap gap-2">
              <button type="button" id="tr-run-btn" class="btn-primary px-4 py-2 text-xs">${rt.loading ? (isBn ? 'অনুবাদ হচ্ছে…' : 'Translating…') : (isBn ? 'অনুবাদ করুন' : 'Translate Now')}</button>
              <button type="button" id="tr-swap-btn" class="btn-secondary px-3 py-2 text-xs">${isBn ? 'অদলবদল ↔' : 'Swap ↔'}</button>
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-muted">${isBnToEn ? (isBn ? 'ইংরেজি অনুবাদ' : 'English Translation') : (isBn ? 'বাংলা অনুবাদ' : 'Bangla Translation')}</span>
              ${rt.sourceBadge ? `<span class="rounded-full border border-line bg-paper px-2 py-0.5 text-[10px] font-semibold text-muted">${escapeHtml(rt.sourceBadge)}</span>` : ''}
            </div>
            <div class="min-h-[132px] rounded-xl border border-line bg-paper p-4 text-sm leading-relaxed text-ink whitespace-pre-wrap ${!isBnToEn ? 'font-bangla' : ''}">
              ${rt.loading ? `<span class="text-muted">${isBn ? 'অনুবাদ করা হচ্ছে…' : 'Translating…'}</span>` : escapeHtml(rt.output || (isBn ? 'অনুবাদ এখানে দেখা যাবে।' : 'Translation will appear here.'))}
            </div>
            ${rt.error ? `<p class="text-xs text-amber-700">${escapeHtml(rt.error)}</p>` : ''}
            <div class="flex flex-wrap gap-2">
              ${enTextForSpeech ? `<button type="button" id="tr-speak-btn" class="btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5">${ICONS.speaker}<span>${isBn ? 'ইংরেজি শুনুন' : 'Listen (EN)'}</span></button>` : ''}
              ${rt.output ? `<button type="button" id="tr-copy-btn" class="btn-secondary px-3 py-1.5 text-xs">${isBn ? 'কপি করুন' : 'Copy'}</button>` : ''}
              ${rt.output ? `<button type="button" id="tr-save-btn" class="btn-secondary px-3 py-1.5 text-xs">${isBn ? 'নোটবুকে সেভ' : 'Save to Notebook'}</button>` : ''}
              ${isBnToEn && rt.output ? `<button type="button" id="tr-to-grammar-btn" class="btn-secondary px-3 py-1.5 text-xs">${isBn ? 'গ্রামার চেকারে পাঠান' : 'Check Grammar & Bot'}</button>` : ''}
            </div>
          </div>
        </div>

        ${
          rt.history.length > 0
            ? `
              <div class="border-t border-line pt-4 space-y-2">
                <p class="text-xs font-semibold uppercase tracking-wider text-muted">${isBn ? 'সাম্প্রতিক অনুবাদ' : 'Recent Translations'}</p>
                <div class="grid gap-2 sm:grid-cols-2">
                  ${rt.history.slice(0, 4).map((h, i) => `
                    <button type="button" data-tr-hist="${i}" class="rounded-xl border border-line bg-paper p-2.5 text-left text-xs hover:border-[var(--accent)] transition">
                      <p class="truncate font-semibold text-ink">${escapeHtml(h.src)}</p>
                      <p class="truncate text-muted mt-0.5">${escapeHtml(h.out)}</p>
                    </button>
                  `).join('')}
                </div>
              </div>
            `
            : ''
        }
      </div>
    `;

    const inputEl = document.getElementById('tr-input');
    if (inputEl) {
      inputEl.addEventListener('input', (e) => {
        rt.input = e.target.value;
        clearTimeout(rt.debounceId);
        rt.debounceId = setTimeout(() => {
          if (state.activeView === 'practice' && state.activePracticeTab === 'translator') {
            runAutoTranslation(container);
          }
        }, 650);
      });
    }

    container.querySelectorAll('[data-tr-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rt.mode = btn.dataset.trMode;
        runAutoTranslation(container);
      });
    });

    container.querySelectorAll('[data-tr-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = TRANSLATOR_SAMPLES[Number(btn.dataset.trSample)];
        if (!s) return;
        rt.input = s.text;
        rt.mode = 'auto';
        runAutoTranslation(container);
      });
    });

    const runBtn = document.getElementById('tr-run-btn');
    if (runBtn) runBtn.addEventListener('click', () => runAutoTranslation(container));

    const clearBtn = document.getElementById('tr-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        rt.input = '';
        rt.output = '';
        rt.sourceBadge = '';
        rt.error = '';
        renderTranslatorLab(container);
      });
    }

    const swapBtn = document.getElementById('tr-swap-btn');
    if (swapBtn) {
      swapBtn.addEventListener('click', () => {
        if (rt.output) {
          rt.input = rt.output;
          rt.output = '';
          rt.mode = 'auto';
          runAutoTranslation(container);
        }
      });
    }

    const speakBtn = document.getElementById('tr-speak-btn');
    if (speakBtn && enTextForSpeech) {
      speakBtn.addEventListener('click', () => speakText(enTextForSpeech, speakBtn));
    }

    const copyBtn = document.getElementById('tr-copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(rt.output);
          playSound('save');
          showToast(isBn ? 'অনুবাদ কপি হয়েছে!' : 'Translation copied!');
        } catch (_) {
          showToast(isBn ? 'টেক্সট সিলেক্ট করে কপি করুন।' : 'Select and copy the output.');
        }
      });
    }

    const saveBtn = document.getElementById('tr-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        if (!rt.output || !rt.input) return;
        if (!Array.isArray(state.saved)) state.saved = [];
        state.saved.unshift({
          id: 'tr-' + Date.now(),
          en: isBnToEn ? rt.output.slice(0, 220) : rt.input.slice(0, 220),
          bn: isBnToEn ? rt.input.slice(0, 220) : rt.output.slice(0, 220),
          source: 'Auto Translator',
          savedAt: new Date().toISOString()
        });
        playSound('save');
        triggerCorrectVisual(saveBtn);
        saveState({ keepScroll: true });
        showToast(isBn ? 'নোটবুকে সেভ হয়েছে!' : 'Saved to Notebook!');
      });
    }

    const toGrammarBtn = document.getElementById('tr-to-grammar-btn');
    if (toGrammarBtn && rt.output) {
      toGrammarBtn.addEventListener('click', () => {
        const ws = ensureWritingStudioRuntime();
        ws.text = rt.output;
        ws.dismissedIds = {};
        state.activePracticeTab = 'grammar';
        playSound('nav');
        saveState({ keepScroll: true });
        renderPracticeView();
      });
    }

    container.querySelectorAll('[data-tr-hist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const h = rt.history[Number(btn.dataset.trHist)];
        if (!h) return;
        rt.input = h.src;
        rt.output = h.out;
        rt.detectedDir = h.dir;
        rt.sourceBadge = 'Recent';
        renderTranslatorLab(container);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // VIEW 2C: Advanced Bidirectional Dictionary (Open-Vocabulary EN ↔ BN)
  // ---------------------------------------------------------------------------
  function readDictCache() {
    try {
      const raw = localStorage.getItem(DICT_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function writeDictCache(key, entry) {
    try {
      const cache = readDictCache();
      cache[key] = entry;
      const keys = Object.keys(cache);
      if (keys.length > 80) {
        delete cache[keys[0]];
      }
      localStorage.setItem(DICT_CACHE_KEY, JSON.stringify(cache));
    } catch (e) {
      // Ignore storage quota issues
    }
  }

  async function translateViaPublicApis(text, sl, tl) {
    const encoded = encodeURIComponent(text);
    // 1. Google Translate GTX public endpoint (supports CORS, returns primary + dictionary meanings)
    try {
      const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&dt=bd&q=${encoded}`;
      const res = await fetch(gtxUrl);
      if (res.ok) {
        const data = await res.json();
        const translated = Array.isArray(data && data[0])
          ? data[0].map((seg) => (seg && seg[0] ? seg[0] : '')).join('').trim()
          : '';
        const alternates = [];
        const dictGroups = [];
        if (Array.isArray(data && data[1])) {
          data[1].forEach((grp) => {
            if (grp && Array.isArray(grp[1])) {
              const words = grp[1].slice(0, 6);
              alternates.push(...words);
              dictGroups.push({ pos: grp[0] || '', terms: words });
            }
          });
        }
        if (translated) {
          return {
            translated,
            alternates: Array.from(new Set(alternates)).slice(0, 10),
            dictGroups
          };
        }
      }
    } catch (err) {
      // Fall through to MyMemory
    }

    // 2. MyMemory public translation API fallback
    const myMemoryUrl = `https://api.mymemory.translated.net/get?q=${encoded}&langpair=${sl}|${tl}`;
    const mmRes = await fetch(myMemoryUrl);
    if (mmRes.ok) {
      const mmData = await mmRes.json();
      const translated = mmData && mmData.responseData && mmData.responseData.translatedText
        ? String(mmData.responseData.translatedText).trim()
        : '';
      const matches = Array.isArray(mmData && mmData.matches)
        ? mmData.matches.map((m) => m.translation).filter(Boolean)
        : [];
      if (translated) {
        return {
          translated,
          alternates: Array.from(new Set(matches)).slice(0, 8),
          dictGroups: []
        };
      }
    }
    return null;
  }

  async function fetchEnglishDictionaryEntry(word) {
    const clean = String(word || '').trim().toLowerCase();
    if (!clean || /\s/.test(clean)) return null;
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`);
      if (!res.ok) return null;
      const arr = await res.json();
      const first = Array.isArray(arr) ? arr[0] : null;
      if (!first) return null;

      let phonetic = first.phonetic || '';
      if (!phonetic && Array.isArray(first.phonetics)) {
        const pObj = first.phonetics.find((p) => p && p.text);
        if (pObj) phonetic = pObj.text;
      }

      const meanings = [];
      const synonyms = [];
      const antonyms = [];
      const examples = [];
      const posList = [];

      if (Array.isArray(first.meanings)) {
        first.meanings.forEach((m) => {
          if (m.partOfSpeech) posList.push(m.partOfSpeech);
          if (Array.isArray(m.synonyms)) synonyms.push(...m.synonyms);
          if (Array.isArray(m.antonyms)) antonyms.push(...m.antonyms);
          if (Array.isArray(m.definitions)) {
            m.definitions.slice(0, 3).forEach((d) => {
              if (d.definition) {
                meanings.push({ pos: m.partOfSpeech || '', def: d.definition, ex: d.example || '' });
              }
              if (d.example) examples.push({ en: d.example, bn: '' });
              if (Array.isArray(d.synonyms)) synonyms.push(...d.synonyms);
              if (Array.isArray(d.antonyms)) antonyms.push(...d.antonyms);
            });
          }
        });
      }

      return {
        word: first.word || clean,
        phonetic,
        pos: Array.from(new Set(posList)).slice(0, 3).join(' / '),
        meanings: meanings.slice(0, 5),
        synonyms: Array.from(new Set(synonyms)).slice(0, 12),
        antonyms: Array.from(new Set(antonyms)).slice(0, 8),
        examples: examples.slice(0, 4)
      };
    } catch (err) {
      return null;
    }
  }

  function editDistance(a, b) {
    const s = String(a || '').toLowerCase();
    const t = String(b || '').toLowerCase();
    if (!s.length) return t.length;
    if (!t.length) return s.length;
    const dp = Array.from({ length: s.length + 1 }, () => new Array(t.length + 1).fill(0));
    for (let i = 0; i <= s.length; i += 1) dp[i][0] = i;
    for (let j = 0; j <= t.length; j += 1) dp[0][j] = j;
    for (let i = 1; i <= s.length; i += 1) {
      for (let j = 1; j <= t.length; j += 1) {
        const cost = s[i - 1] === t[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
        if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
          dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
        }
      }
    }
    return dp[s.length][t.length];
  }

  function getLocalFuzzySuggestions(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q || q.length < 2) return [];
    const maxDist = q.length <= 4 ? 1 : q.length <= 7 ? 2 : 3;
    const candidates = new Set();

    if (dictionaryBank && Array.isArray(dictionaryBank.entries)) {
      dictionaryBank.entries.forEach((item) => {
        const head = String(item.en || '').replace(/\s*\(.*?\)/g, '').trim();
        if (head) candidates.add(head);
        if (Array.isArray(item.synonyms)) item.synonyms.forEach((s) => candidates.add(s));
      });
    }
    Object.values(readDictCache()).forEach((c) => {
      if (c && c.en) candidates.add(c.en);
    });

    const scored = [];
    candidates.forEach((word) => {
      const wLower = word.toLowerCase();
      if (wLower === q) return;
      const dist = editDistance(q, wLower);
      if (dist <= maxDist) {
        scored.push({ word, dist });
      }
    });
    scored.sort((a, b) => a.dist - b.dist || a.word.length - b.word.length);
    return scored.slice(0, 6).map((x) => x.word);
  }

  async function fetchWordSuggestions(query) {
    const q = String(query || '').trim();
    const local = getLocalFuzzySuggestions(q);
    if (!q || /[\u0980-\u09FF]/.test(q) || /\s/.test(q) || !navigator.onLine) {
      return local;
    }

    try {
      const [spRes, slRes] = await Promise.allSettled([
        fetch(`https://api.datamuse.com/words?sp=${encodeURIComponent(q)}&max=6`),
        fetch(`https://api.datamuse.com/words?sl=${encodeURIComponent(q)}&max=4`)
      ]);

      const remote = [];
      if (spRes.status === 'fulfilled' && spRes.value.ok) {
        const spData = await spRes.value.json();
        if (Array.isArray(spData)) spData.forEach((x) => x && x.word && remote.push(x.word));
      }
      if (slRes.status === 'fulfilled' && slRes.value.ok) {
        const slData = await slRes.value.json();
        if (Array.isArray(slData)) slData.forEach((x) => x && x.word && remote.push(x.word));
      }

      const combined = Array.from(new Set([...local, ...remote]))
        .filter((w) => w.toLowerCase() !== q.toLowerCase())
        .slice(0, 6);
      return combined;
    } catch (err) {
      return local;
    }
  }

  async function fetchDatamuseThesaurus(word) {
    const clean = String(word || '').trim().toLowerCase();
    if (!clean || /\s/.test(clean) || !navigator.onLine) return { synonyms: [], antonyms: [] };
    try {
      const [synRes, antRes] = await Promise.allSettled([
        fetch(`https://api.datamuse.com/words?rel_syn=${encodeURIComponent(clean)}&max=10`),
        fetch(`https://api.datamuse.com/words?rel_ant=${encodeURIComponent(clean)}&max=6`)
      ]);
      const synonyms = [];
      const antonyms = [];
      if (synRes.status === 'fulfilled' && synRes.value.ok) {
        const arr = await synRes.value.json();
        if (Array.isArray(arr)) arr.forEach((x) => x && x.word && synonyms.push(x.word));
      }
      if (antRes.status === 'fulfilled' && antRes.value.ok) {
        const arr = await antRes.value.json();
        if (Array.isArray(arr)) arr.forEach((x) => x && x.word && antonyms.push(x.word));
      }
      return { synonyms, antonyms };
    } catch (err) {
      return { synonyms: [], antonyms: [] };
    }
  }

  async function transliterateBanglishToBn(text) {
    const clean = String(text || '').trim();
    if (!clean || /[\u0980-\u09FF]/.test(clean) || !navigator.onLine) return clean;
    try {
      const url = `https://inputtools.google.com/request?text=${encodeURIComponent(clean)}&itc=bn-t-i0-und&num=3&cp=0&cs=1&ie=utf-8&oe=utf-8`;
      const res = await fetch(url);
      if (!res.ok) return clean;
      const data = await res.json();
      if (Array.isArray(data) && data[0] === 'SUCCESS' && Array.isArray(data[1]) && data[1][0] && Array.isArray(data[1][0][1])) {
        return data[1][0][1][0] || clean;
      }
    } catch (err) {}
    return clean;
  }

  async function performLiveDictionaryLookup(rawQuery) {
    const query = String(rawQuery || '').trim();
    if (!query) {
      dictLiveLoading = false;
      dictLiveResult = null;
      dictLiveError = '';
      dictSuggestions = [];
      return;
    }

    const isBanglaQuery = /[\u0980-\u09FF]/.test(query);
    const dir = dictDirection === 'bn-en' || (dictDirection === 'all' && isBanglaQuery) ? 'bn-en' : 'en-bn';
    const cacheKey = dir + '::' + query.toLowerCase();
    const cached = readDictCache()[cacheKey];
    if (cached) {
      dictLiveLoading = false;
      dictLiveResult = cached;
      dictLiveError = '';
      dictSuggestions = Array.isArray(cached.suggestions) ? cached.suggestions : [];
      updateDictionaryResultsDom();
      return;
    }

    dictLiveLoading = true;
    dictLiveError = '';
    dictSuggestions = getLocalFuzzySuggestions(query);
    updateDictionaryResultsDom();

    try {
      let entry = null;
      let suggestions = [];
      if (dir === 'bn-en') {
        const effectiveBnQuery = /[\u0980-\u09FF]/.test(query)
          ? query
          : await transliterateBanglishToBn(query);
        const trans = await translateViaPublicApis(effectiveBnQuery, 'bn', 'en');
        if (trans && trans.translated) {
          const primaryWord = trans.translated.replace(/[^a-zA-Z\s-]/g, '').trim().split(/\s+/)[0] || '';
          const [enDetails, thesaurus] = primaryWord
            ? await Promise.all([fetchEnglishDictionaryEntry(primaryWord), fetchDatamuseThesaurus(primaryWord)])
            : [null, { synonyms: [], antonyms: [] }];
          const allSyns = Array.from(new Set([...(enDetails ? enDetails.synonyms : []), ...thesaurus.synonyms, ...trans.alternates])).slice(0, 14);
          const allAnts = Array.from(new Set([...(enDetails ? enDetails.antonyms : []), ...thesaurus.antonyms])).slice(0, 8);
          entry = {
            id: 'live-' + Date.now(),
            isLive: true,
            en: trans.translated,
            bn: (effectiveBnQuery !== query ? `${effectiveBnQuery} (${query})` : query) +
              (trans.alternates.length ? ' · ' + trans.alternates.slice(0, 5).join(', ') : ''),
            phonetic: enDetails ? enDetails.phonetic : '',
            pos: enDetails ? enDetails.pos : 'Translated',
            category: 'Live Dictionary (BN → EN)',
            synonyms: allSyns,
            antonyms: allAnts,
            meanings: enDetails ? enDetails.meanings : [],
            examples: enDetails && enDetails.examples.length ? enDetails.examples : [],
            dictGroups: trans.dictGroups || []
          };
        } else {
          suggestions = await fetchWordSuggestions(query);
        }
      } else {
        const [enDetails, trans, thesaurus] = await Promise.all([
          fetchEnglishDictionaryEntry(query),
          translateViaPublicApis(query, 'en', 'bn'),
          fetchDatamuseThesaurus(query)
        ]);

        if (!enDetails) {
          suggestions = await fetchWordSuggestions(query);
        }

        if (enDetails || (trans && trans.translated)) {
          const bnList = [];
          if (trans && trans.translated) bnList.push(trans.translated);
          if (trans && Array.isArray(trans.alternates)) {
            trans.alternates.forEach((a) => {
              if (a && !bnList.includes(a)) bnList.push(a);
            });
          }
          const examples = enDetails && Array.isArray(enDetails.examples) ? [...enDetails.examples] : [];
          if (examples.length > 0 && !examples[0].bn && navigator.onLine) {
            const exTrans = await translateViaPublicApis(examples[0].en, 'en', 'bn').catch(() => null);
            if (exTrans && exTrans.translated) {
              examples[0] = { ...examples[0], bn: exTrans.translated };
            }
          }
          const allSyns = Array.from(new Set([...(enDetails ? enDetails.synonyms : []), ...thesaurus.synonyms])).slice(0, 14);
          const allAnts = Array.from(new Set([...(enDetails ? enDetails.antonyms : []), ...thesaurus.antonyms])).slice(0, 8);
          entry = {
            id: 'live-' + Date.now(),
            isLive: true,
            en: enDetails ? enDetails.word : query,
            bn: bnList.join(', ') || 'Bangla translation unavailable offline',
            phonetic: enDetails ? enDetails.phonetic : '',
            pos: enDetails ? enDetails.pos : '',
            category: 'Live Dictionary (EN → BN)',
            synonyms: allSyns,
            antonyms: allAnts,
            meanings: enDetails ? enDetails.meanings : [],
            examples,
            dictGroups: trans && trans.dictGroups ? trans.dictGroups : [],
            suggestions
          };
        }
      }

      dictSuggestions = suggestions;
      if (entry) {
        dictLiveResult = entry;
        writeDictCache(cacheKey, entry);
      } else {
        dictLiveResult = null;
        dictLiveError = navigator.onLine
          ? 'No exact match found for "' + query + '". Check spelling or pick a suggestion above.'
          : 'You are offline—showing close local matches if available.';
      }
    } catch (err) {
      dictLiveResult = null;
      dictSuggestions = getLocalFuzzySuggestions(query);
      dictLiveError = navigator.onLine
        ? 'Could not reach the live dictionary right now. Please try again.'
        : 'Offline mode: showing local dictionary entries only.';
    } finally {
      dictLiveLoading = false;
      if (state.activeView === 'dictionary') {
        updateDictionaryResultsDom();
      }
    }
  }

  function updateDictionaryResultsDom() {
    const resultsEl = document.getElementById('dict-results-container');
    const countEl = document.getElementById('dict-count-badge');
    if (resultsEl) resultsEl.innerHTML = renderDictionaryResultsHtml();
    if (countEl) {
      const localCount = dictionaryBank ? getFilteredDictionaryEntries().length : 0;
      const total = localCount + (dictLiveResult ? 1 : 0);
      countEl.textContent = dictLiveLoading ? 'Searching…' : total + ' result' + (total === 1 ? '' : 's');
    }
    bindDictionaryResultEvents();
  }
  async function ensureDictionaryLoaded() {
    if (dictionaryBank) return dictionaryBank;
    if (dictionaryLoadPromise) return dictionaryLoadPromise;
    dictionaryLoadPromise = (async () => {
      try {
        const res = await fetchJsonAsset('./data/dictionary.json');
        if (res.ok) {
          dictionaryBank = await res.json();
        }
      } catch (err) {
        console.warn('Could not load dictionary.json:', err);
      }
      if (!dictionaryBank || !Array.isArray(dictionaryBank.entries)) {
        dictionaryBank = { entries: [] };
      }
      return dictionaryBank;
    })();
    return dictionaryLoadPromise;
  }

  function getFilteredDictionaryEntries() {
    const entries = (dictionaryBank && Array.isArray(dictionaryBank.entries)) ? dictionaryBank.entries : [];
    const q = dictSearchQuery.trim().toLowerCase();

    return entries.filter((item) => {
      if (dictCategory !== 'All' && item.category !== dictCategory) return false;
      const isBanglaEntry = /[\u0980-\u09FF]/.test(item.en || '');
      if (dictDirection === 'en-bn' && isBanglaEntry) return false;
      if (dictDirection === 'bn-en' && !isBanglaEntry && !/[\u0980-\u09FF]/.test(q) && !(item.bnKeywords && item.bnKeywords.toLowerCase().includes(q))) {
        if (!q) return isBanglaEntry;
      }
      if (!q) return true;

      const inEn = (item.en || '').toLowerCase().includes(q);
      const inBn = (item.bn || '').toLowerCase().includes(q);
      const inRoman = (item.bnKeywords || '').toLowerCase().includes(q);
      const inSyn = Array.isArray(item.synonyms) && item.synonyms.some((s) => s.toLowerCase().includes(q));
      const inCol = Array.isArray(item.collocations) && item.collocations.some((c) => c.toLowerCase().includes(q));
      const inEx = Array.isArray(item.examples) && item.examples.some((ex) =>
        (ex.en && ex.en.toLowerCase().includes(q)) || (ex.bn && ex.bn.toLowerCase().includes(q))
      );

      if (dictDirection === 'en-bn') return inEn || inSyn || inCol;
      if (dictDirection === 'bn-en') return inBn || inRoman || (isBanglaEntry && inEn);
      return inEn || inBn || inRoman || inSyn || inCol || inEx;
    });
  }

  function renderDictionaryCardHtml(item) {
    const saveId = item.isLive
      ? 'dict-live-' + item.en.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, '-').slice(0, 32)
      : 'dict-' + item.id;
    const isSaved = isPhraseSaved(saveId);
    const firstEx = Array.isArray(item.examples) && item.examples[0] ? item.examples[0].en : item.en;
    const synonymsHtml = Array.isArray(item.synonyms) && item.synonyms.length
      ? item.synonyms
          .map((syn) => `
            <button type="button" data-dict-jump="${escapeHtml(syn)}" class="rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs font-medium text-ink transition hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]">
              ${escapeHtml(syn)}
            </button>
          `)
          .join('')
      : '';

    const antonymsHtml = Array.isArray(item.antonyms) && item.antonyms.length
      ? item.antonyms
          .map((ant) => `<button type="button" data-dict-jump="${escapeHtml(ant)}" class="rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] text-muted transition hover:border-[var(--accent-border)] hover:text-ink">${escapeHtml(ant)}</button>`)
          .join('')
      : '';

    const meaningsHtml = Array.isArray(item.meanings) && item.meanings.length
      ? `
        <div class="mt-3.5 space-y-1.5 border-t border-line pt-3">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">Definitions</p>
          <ul class="space-y-1.5 text-sm text-ink">
            ${item.meanings.map((m) => `
              <li class="leading-snug">
                ${m.pos ? `<span class="mr-1.5 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600">${escapeHtml(m.pos)}</span>` : ''}
                <span>${escapeHtml(m.def)}</span>
              </li>
            `).join('')}
          </ul>
        </div>
      `
      : '';

    const dictGroupsHtml = Array.isArray(item.dictGroups) && item.dictGroups.length
      ? `
        <div class="mt-3 flex flex-wrap items-center gap-1.5">
          ${item.dictGroups.slice(0, 3).map((g) => `
            <span class="rounded-lg border border-line bg-paper px-2.5 py-1 text-xs text-ink">
              ${g.pos ? `<strong class="text-muted">${escapeHtml(g.pos)}:</strong> ` : ''}${escapeHtml((g.terms || []).join(', '))}
            </span>
          `).join('')}
        </div>
      `
      : '';

    const collocationsHtml = Array.isArray(item.collocations) && item.collocations.length
      ? `
        <div class="mt-3 flex flex-wrap items-center gap-1.5">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Collocations:</span>
          ${item.collocations.map((c) => `<span class="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-ink">${escapeHtml(c)}</span>`).join('')}
        </div>
      `
      : '';

    const examplesHtml = Array.isArray(item.examples) && item.examples.length
      ? `
        <div class="mt-4 space-y-2.5 border-t border-line pt-3.5">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">Real-World Examples</p>
          ${item.examples.map((ex) => `
            <div class="flex items-start justify-between gap-2 rounded-xl border border-line bg-paper p-3">
              <div class="min-w-0">
                <p class="text-sm font-medium text-ink leading-snug">“${escapeHtml(ex.en)}”</p>
                ${ex.bn ? `<p class="font-bangla mt-1 text-[13px] text-muted">${escapeHtml(ex.bn)}</p>` : ''}
              </div>
              <button type="button" data-speak="${escapeHtml(ex.en)}" class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:text-ink" aria-label="Listen to example">
                ${ICONS.speaker}
              </button>
            </div>
          `).join('')}
        </div>
      `
      : '';

    return `
      <article class="dock-card overflow-hidden p-5 sm:p-6 ${item.isLive ? 'border-[var(--accent-border)]' : ''}">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl break-words">${escapeHtml(item.en)}</h2>
              ${item.phonetic ? `<span class="text-xs font-medium text-muted">${escapeHtml(item.phonetic)}</span>` : ''}
              ${item.pos ? `<span class="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">${escapeHtml(item.pos)}</span>` : ''}
              ${item.category ? `<span class="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold accent-text">${escapeHtml(item.category)}</span>` : ''}
            </div>
            <p class="font-bangla mt-2 text-base font-semibold text-ink sm:text-lg">${escapeHtml(item.bn)}</p>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-1.5">
            <button type="button" data-speak="${escapeHtml(item.en.replace(/\s*\(.*?\)/g, ''))}" class="btn-secondary px-3 py-1.5 text-xs">
              ${ICONS.speaker}
              <span>Listen</span>
            </button>
            <button type="button" data-speak="${escapeHtml(item.en.replace(/\s*\(.*?\)/g, ''))}" data-speak-rate="0.75" class="btn-secondary px-2.5 py-1.5 text-xs">
              <span>0.8x</span>
            </button>
            <button type="button" data-dict-save="${escapeHtml(saveId)}" class="inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
              isSaved ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted hover:text-ink'
            }">
              ${isSaved ? ICONS.bookmarkFilled : ICONS.bookmark}
              <span class="hidden sm:inline">${isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>

        ${dictGroupsHtml}
        ${meaningsHtml}

        ${
          synonymsHtml
            ? `
              <div class="mt-3.5 flex flex-wrap items-center gap-1.5">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Synonyms:</span>
                ${synonymsHtml}
              </div>
            `
            : ''
        }

        ${
          antonymsHtml
            ? `
              <div class="mt-2 flex flex-wrap items-center gap-1.5">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Antonyms:</span>
                ${antonymsHtml}
              </div>
            `
            : ''
        }

        ${collocationsHtml}
        ${examplesHtml}

        <div class="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-1">
          ${item.banglishTip ? `<p class="text-xs text-muted"><strong class="accent-text">Tip:</strong> ${escapeHtml(item.banglishTip)}</p>` : '<span></span>'}
          <button type="button" data-dict-speak-practice="${escapeHtml(firstEx)}" class="btn-secondary px-3 py-1.5 text-xs">
            ${ICONS.mic}
            <span>Practice Speaking</span>
          </button>
        </div>
      </article>
    `;
  }

  function renderDictionaryResultsHtml() {
    const items = getFilteredDictionaryEntries();
    const q = dictSearchQuery.trim();

    let suggestionsHtml = '';
    const activeSuggestions = q
      ? (dictSuggestions.length ? dictSuggestions : getLocalFuzzySuggestions(q))
      : [];
    if (q && activeSuggestions.length > 0) {
      suggestionsHtml = `
        <div class="dock-card border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 sm:px-5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-semibold accent-text">Did you mean:</span>
            ${activeSuggestions.map((word) => `
              <button type="button" data-dict-jump="${escapeHtml(word)}" class="rounded-full border border-[var(--accent-border)] bg-white px-3 py-1 text-xs font-semibold text-ink transition hover:opacity-85">
                ${escapeHtml(word)}
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    let liveSectionHtml = '';
    if (q) {
      if (dictLiveLoading) {
        liveSectionHtml = `
          <div class="dock-card border-[var(--accent-border)] p-5 text-center">
            <p class="font-display text-sm font-semibold text-ink">Searching live English ↔ Bangla dictionary for “${escapeHtml(q)}”…</p>
            <p class="mt-1 text-xs text-muted">Fetching definitions, synonyms, and real-world examples.</p>
          </div>
        `;
      } else if (dictLiveResult) {
        liveSectionHtml = renderDictionaryCardHtml(dictLiveResult);
      } else if (dictLiveError) {
        liveSectionHtml = `
          <div class="dock-card p-5 text-center">
            <p class="text-xs text-muted">${escapeHtml(dictLiveError)}</p>
          </div>
        `;
      }
    }

    if (!dictionaryBank && !liveSectionHtml && !suggestionsHtml) {
      return `
        <div class="dock-card p-8 text-center">
          <p class="font-display text-base font-semibold text-ink">Loading Advanced Dictionary…</p>
          <p class="mt-1 text-xs text-muted">Preparing English ↔ Bangla meanings, synonyms, and examples.</p>
        </div>
      `;
    }

    if (items.length === 0 && !liveSectionHtml && !suggestionsHtml) {
      return `
        <div class="dock-card p-8 text-center space-y-2">
          <p class="font-display text-base font-semibold text-ink">Search any English or বাংলা word</p>
          <p class="text-xs text-muted">Press <strong>Enter</strong> or tap <strong>Search</strong> to look up any real-world word with definitions, Bangla meaning, synonyms, and examples.</p>
          ${q ? `<button type="button" id="dict-live-trigger-btn" class="btn-primary mt-2 text-xs">Search “${escapeHtml(q)}” Now</button>` : ''}
        </div>
      `;
    }

    return suggestionsHtml + liveSectionHtml + items.map((item) => renderDictionaryCardHtml(item)).join('');
  }

  function renderDictionaryView() {
    const categories = ['All', 'Daily Life', 'Campus & Academic', 'IELTS & Writing', 'Jobs & Interviews', 'Office & Executive'];
    const directions = [
      { id: 'all', label: 'All (EN ↔ BN)' },
      { id: 'en-bn', label: 'English → Bangla' },
      { id: 'bn-en', label: 'Bangla → English' }
    ];
    const quickWords = ['align', 'articulate', 'mitigate', 'discrepancy', 'সাবলীল', 'অভিধান', 'সমন্বয়', 'অগ্রাধিকার'];

    mainEl.innerHTML = `
      <div class="view-enter mx-auto max-w-4xl space-y-5 pb-10">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <button type="button" id="dict-back-btn" class="back-btn-pill">
            ${ICONS.arrowLeft}
            <span>Back to Roadmap</span>
          </button>
          <span id="dict-count-badge" class="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink tabular-nums">
            ${dictionaryBank ? getFilteredDictionaryEntries().length + ' entries' : 'Loading…'}
          </span>
        </div>

        <section class="dock-card overflow-hidden p-5 sm:p-6 space-y-4">
          <div class="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div class="min-w-0">
              <p class="font-display text-xs font-semibold uppercase tracking-widest accent-text">Bidirectional Reference</p>
              <h1 class="font-display mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">${getUserPossessive() ? escapeHtml(getUserPossessive()) + ' ' : ''}Advanced Dictionary</h1>
              <p class="mt-1 text-sm text-muted">Look up <strong>any English or বাংলা word in the world</strong>—definitions, Bangla meaning, synonyms, antonyms, and examples (cached offline once searched).</p>
            </div>
            <div class="flex flex-wrap gap-1 rounded-xl border border-line bg-[#F3F1EC] p-1">
              ${directions.map((d) => `
                <button type="button" data-dict-dir="${d.id}" class="rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  dictDirection === d.id ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
                }">${escapeHtml(d.label)}</button>
              `).join('')}
            </div>
          </div>

          <form id="dict-search-form" class="flex items-center gap-2">
            <div class="relative flex-1">
              <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">${ICONS.search}</span>
              <input
                type="search"
                id="dict-search-input"
                value="${escapeHtml(dictSearchQuery)}"
                placeholder="Type any English or বাংলা word (e.g., serendipity, সমুদ্র, resilience)…"
                class="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-stone-400 focus:border-[var(--accent)]"
              >
            </div>
            <button type="submit" class="btn-primary shrink-0 px-4 py-2.5 text-sm">Search</button>
          </form>

          <div class="flex flex-wrap items-center gap-1.5">
            ${categories.map((cat) => `
              <button type="button" data-dict-cat="${escapeHtml(cat)}" class="rounded-full border px-3 py-1 text-xs font-semibold transition ${
                dictCategory === cat ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text' : 'border-line bg-white text-muted hover:text-ink'
              }">${escapeHtml(cat)}</button>
            `).join('')}
          </div>

          <div class="flex flex-wrap items-center gap-1.5 border-t border-line pt-3 text-xs">
            <span class="text-[11px] font-semibold text-muted">Quick lookup:</span>
            ${quickWords.map((w) => `
              <button type="button" data-dict-jump="${escapeHtml(w)}" class="rounded-md bg-paper px-2 py-0.5 text-xs font-medium text-ink transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]">${escapeHtml(w)}</button>
            `).join('')}
          </div>
        </section>

        <section id="dict-results-container" class="space-y-4">${renderDictionaryResultsHtml()}</section>
      </div>
    `;

    bindDictionaryEvents();

    if (!dictionaryBank) {
      ensureDictionaryLoaded().then(() => {
        if (state.activeView === 'dictionary') {
          const resultsEl = document.getElementById('dict-results-container');
          const countEl = document.getElementById('dict-count-badge');
          if (resultsEl) resultsEl.innerHTML = renderDictionaryResultsHtml();
          if (countEl) countEl.textContent = getFilteredDictionaryEntries().length + ' entries';
          bindDictionaryResultEvents();
        }
      });
    }
  }

  function bindDictionaryResultEvents() {
    const resultsEl = document.getElementById('dict-results-container');
    if (!resultsEl) return;

    resultsEl.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rate = btn.dataset.speakRate ? Number(btn.dataset.speakRate) : undefined;
        speakText(btn.dataset.speak, btn, rate);
      });
    });

    resultsEl.querySelectorAll('[data-dict-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const term = btn.dataset.dictJump || '';
        const input = document.getElementById('dict-search-input');
        dictSearchQuery = term;
        if (input) input.value = term;
        performLiveDictionaryLookup(term);
        speakText(term.replace(/[\u0980-\u09FF]/g, '').trim() || term, btn);
      });
    });

    resultsEl.querySelectorAll('[data-dict-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const saveId = btn.dataset.dictSave;
        let entry = (dictionaryBank && dictionaryBank.entries || []).find((x) => 'dict-' + x.id === saveId);
        if (!entry && dictLiveResult) {
          const liveSaveId = 'dict-live-' + dictLiveResult.en.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, '-').slice(0, 32);
          if (liveSaveId === saveId) entry = dictLiveResult;
        }
        if (!entry) return;
        toggleSavedPhrase({
          id: saveId,
          english: entry.en + (entry.synonyms && entry.synonyms.length ? ' (' + entry.synonyms.slice(0, 3).join(', ') + ')' : ''),
          bangla: entry.bn,
          trackId: state.activeTrack || 'beginner',
          trackName: 'Dictionary',
          unitLabel: entry.category || 'Vocabulary',
          sourceType: entry.pos || 'Word',
          tag: 'Dictionary'
        });
        playSound('tap');
        updateDictionaryResultsDom();
      });
    });

    const liveTriggerBtn = document.getElementById('dict-live-trigger-btn');
    if (liveTriggerBtn) {
      liveTriggerBtn.addEventListener('click', () => {
        performLiveDictionaryLookup(dictSearchQuery);
      });
    }

    resultsEl.querySelectorAll('[data-dict-speak-practice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        stopSpeaking();
        window.__vashaSpeakingPrompt = btn.dataset.dictSpeakPractice || '';
        state.activePracticeTab = 'speaking';
        state.activeView = 'practice';
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    });

    const resetBtn = document.getElementById('dict-reset-filters-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        dictSearchQuery = '';
        dictDirection = 'all';
        dictCategory = 'All';
        renderDictionaryView();
      });
    }
  }

  function bindDictionaryEvents() {
    const backBtn = document.getElementById('dict-back-btn');
    if (backBtn) backBtn.addEventListener('click', goBack);

    const searchInput = document.getElementById('dict-search-input');
    const resultsEl = document.getElementById('dict-results-container');
    const countEl = document.getElementById('dict-count-badge');

    const searchForm = document.getElementById('dict-search-form');
    if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        clearTimeout(dictSearchTimer);
        if (searchInput) dictSearchQuery = searchInput.value;
        performLiveDictionaryLookup(dictSearchQuery);
      });
    }

    if (searchInput && resultsEl) {
      searchInput.addEventListener('input', (e) => {
        dictSearchQuery = e.target.value;
        clearTimeout(dictSearchTimer);
        if (!dictSearchQuery.trim()) {
          dictLiveResult = null;
          dictLiveError = '';
          dictLiveLoading = false;
          updateDictionaryResultsDom();
          return;
        }
        updateDictionaryResultsDom();
        dictSearchTimer = setTimeout(() => {
          performLiveDictionaryLookup(dictSearchQuery);
        }, 450);
      });
    }

    mainEl.querySelectorAll('[data-dict-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        dictDirection = btn.dataset.dictDir || 'all';
        renderDictionaryView();
        if (dictSearchQuery.trim()) performLiveDictionaryLookup(dictSearchQuery);
      });
    });

    mainEl.querySelectorAll('[data-dict-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        dictCategory = btn.dataset.dictCat || 'All';
        renderDictionaryView();
      });
    });

    mainEl.querySelectorAll('[data-dict-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const term = btn.dataset.dictJump || '';
        dictSearchQuery = term;
        if (searchInput) searchInput.value = term;
        performLiveDictionaryLookup(term);
      });
    });

    bindDictionaryResultEvents();
  }

  // ---------------------------------------------------------------------------
  // VIEW 3: Saved Phrases / Notebook
  // ---------------------------------------------------------------------------
  function getFilteredSavedPhrases() {
    const q = savedSearchQuery.trim().toLowerCase();
    return state.savedPhrases.filter((item) => {
      if (savedFilterTrack !== 'all' && item.trackId !== savedFilterTrack) return false;
      if (!q) return true;
      return (
        item.english.toLowerCase().includes(q) ||
        (item.bangla && item.bangla.toLowerCase().includes(q)) ||
        (item.unitLabel && item.unitLabel.toLowerCase().includes(q)) ||
        (item.tag && item.tag.toLowerCase().includes(q)) ||
        (item.sourceType && item.sourceType.toLowerCase().includes(q))
      );
    });
  }

  function renderSavedListHtml() {
    const items = getFilteredSavedPhrases();
    if (state.savedPhrases.length === 0) {
      return `
        <div class="dock-card p-10 text-center">
          <div class="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-muted">
            ${ICONS.bookmark}
          </div>
          <h3 class="font-display mt-4 text-lg font-semibold text-ink">No saved phrases yet</h3>
          <p class="mx-auto mt-1 max-w-sm text-sm text-muted">
            Tap “Save phrase” inside any Fixer, Tone Shifter, or Dialogue takeaway to build your personal Bangla-to-English notebook.
          </p>
          <button type="button" id="saved-go-roadmap-btn" class="btn-primary mt-5 text-sm">
            Explore Roadmap
            ${ICONS.arrowRight}
          </button>
        </div>
      `;
    }

    if (items.length === 0) {
      return `
        <div class="dock-card p-8 text-center">
          <p class="text-sm font-medium text-ink">No saved phrases match your search.</p>
          <p class="mt-1 text-xs text-muted">Try a different word or reset the track filter.</p>
        </div>
      `;
    }

    return items
      .map((item) => {
        const dotClass = 'dot-' + (VALID_TRACKS.includes(item.trackId) ? item.trackId : 'beginner');
        return `
          <article class="dock-card p-5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
                <span class="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-0.5 text-ink">
                  <span class="h-1.5 w-1.5 rounded-full ${dotClass}"></span>
                  ${escapeHtml(item.trackName || item.trackId)}
                </span>
                ${item.unitLabel ? `<span>${escapeHtml(item.unitLabel)}</span>` : ''}
                <span>·</span>
                <span>${escapeHtml(item.sourceType)}</span>
                ${item.tag ? `<span class="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">${escapeHtml(item.tag)}</span>` : ''}
              </div>
              <button
                type="button"
                data-remove-saved="${escapeHtml(item.id)}"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-700"
                aria-label="Remove saved phrase"
              >
                ${ICONS.trash}
              </button>
            </div>

            <p class="font-display mt-3 text-lg font-semibold leading-snug text-ink">“${escapeHtml(item.english)}”</p>
            ${
              item.bangla
                ? `<p class="font-bangla mt-1.5 text-[15px] text-stone-600">${escapeHtml(item.bangla)}</p>`
                : ''
            }

            <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <button type="button" data-speak="${escapeHtml(item.english)}" class="btn-secondary text-xs">
                ${ICONS.speaker}
                <span>Listen</span>
              </button>
              <button type="button" data-speak="${escapeHtml(item.english)}" data-speak-rate="0.78" class="btn-secondary text-xs">
                <span>Slow 0.8x</span>
              </button>
              <span class="ml-auto text-[11px] text-muted">${escapeHtml(formatRelativeTime(item.savedAt))}</span>
            </div>
          </article>
        `;
      })
      .join('');
  }

  let savedViewMode = 'list'; // 'list' | 'flashcards'
  let savedFlashIdx = 0;
  let savedFlashFlipped = false;

  function renderSavedView() {
    const filters = [
      { id: 'all', label: 'All' },
      { id: 'beginner', label: 'Beginner' },
      { id: 'intermediate', label: 'Intermediate' },
      { id: 'professional', label: 'Expert' },
      { id: 'ielts', label: 'IELTS & Study Abroad' }
    ];

    const filtersHtml = filters
      .map(
        (f) => `
          <button
            type="button"
            data-saved-filter="${f.id}"
            class="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              savedFilterTrack === f.id
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text'
                : 'border-line bg-white text-muted hover:text-ink'
            }"
          >
            ${f.label}
          </button>
        `
      )
      .join('');

    let flashcardHtml = '';
    if (savedViewMode === 'flashcards') {
      const list = state.savedPhrases || [];
      if (!list.length) {
        flashcardHtml = `<div class="dock-card p-8 text-center text-sm text-muted">Save at least one phrase from a lesson or Daily Phrase to practice flashcards.</div>`;
      } else {
        const card = list[savedFlashIdx % list.length];
        flashcardHtml = `
          <div class="dock-card p-6 sm:p-8 text-center space-y-5">
            <div class="flex items-center justify-between text-xs text-muted">
              <span>Card ${(savedFlashIdx % list.length) + 1} / ${list.length}</span>
              <span class="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-semibold accent-text">${escapeHtml(card.trackName || 'Saved')}</span>
            </div>
            <div class="rounded-2xl border border-line bg-paper p-6 space-y-3">
              <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">${savedFlashFlipped ? 'Natural English' : 'Recall the English phrase'}</p>
              <p class="font-bangla text-lg font-semibold text-ink">${escapeHtml(card.bangla || card.unitLabel || 'Practice this phrase')}</p>
              ${
                savedFlashFlipped
                  ? `<p class="font-display text-xl font-bold accent-text pt-2 border-t border-line">“${escapeHtml(card.english)}”</p>`
                  : ''
              }
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2.5">
              <button type="button" id="flash-flip-btn" class="btn-primary px-5 py-2.5 text-sm">${savedFlashFlipped ? 'Hide English' : 'Flip Card'}</button>
              ${savedFlashFlipped ? `<button type="button" data-speak="${escapeHtml(card.english)}" class="btn-secondary px-4 py-2.5 text-sm">${ICONS.speaker}<span>Listen</span></button>` : ''}
              <button type="button" id="flash-next-btn" class="btn-secondary px-4 py-2.5 text-sm">Next Card →</button>
            </div>
          </div>
        `;
      }
    }

    mainEl.innerHTML = `
      <div class="view-enter mx-auto max-w-3xl xl:max-w-4xl space-y-5 pb-10">
        <div class="flex items-center justify-between gap-3">
          <button type="button" id="saved-back-btn" class="back-btn-pill">
            ${ICONS.arrowLeft}
            <span>${escapeHtml(getBackDestinationLabel())}</span>
          </button>
          <div class="flex items-center gap-2">
            <div class="inline-flex rounded-xl border border-line bg-[#F3F1EC] p-0.5 text-xs font-semibold">
              <button type="button" data-saved-mode="list" class="rounded-lg px-2.5 py-1 ${savedViewMode === 'list' ? 'bg-white text-ink shadow-sm' : 'text-muted'}">List</button>
              <button type="button" data-saved-mode="flashcards" class="rounded-lg px-2.5 py-1 ${savedViewMode === 'flashcards' ? 'bg-white text-ink shadow-sm' : 'text-muted'}">Flashcards</button>
            </div>
            <span class="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink tabular-nums">
              ${state.savedPhrases.length} saved
            </span>
          </div>
        </div>

        <section>
          <p class="font-display text-xs font-semibold uppercase tracking-widest accent-text">Personal Notebook</p>
          <h1 class="font-display mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Saved Phrases</h1>
          <p class="mt-1 text-sm text-muted">Review your bookmarked Bangla-to-English lines or flip through flashcards.</p>
        </section>

        ${
          savedViewMode === 'flashcards'
            ? flashcardHtml
            : `
              <section class="space-y-3">
                <div class="relative">
                  <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">${ICONS.search}</span>
                  <input
                    type="search"
                    id="saved-search-input"
                    value="${escapeHtml(savedSearchQuery)}"
                    placeholder="Search English or Bangla phrases…"
                    class="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-stone-400 focus:border-[var(--accent)]"
                  >
                </div>
                <div class="flex flex-wrap gap-2">${filtersHtml}</div>
              </section>
              <section id="saved-list-container" class="space-y-3">${renderSavedListHtml()}</section>
            `
        }
      </div>
    `;

    mainEl.querySelectorAll('[data-saved-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        savedViewMode = btn.dataset.savedMode;
        savedFlashFlipped = false;
        renderSavedView();
      });
    });

    const flipBtn = document.getElementById('flash-flip-btn');
    if (flipBtn) flipBtn.addEventListener('click', () => { savedFlashFlipped = !savedFlashFlipped; renderSavedView(); });
    const flashNextBtn = document.getElementById('flash-next-btn');
    if (flashNextBtn) flashNextBtn.addEventListener('click', () => { savedFlashIdx += 1; savedFlashFlipped = false; renderSavedView(); });

    bindSavedViewEvents();
  }

  function bindSavedListEvents() {
    const goRoadmapBtn = document.getElementById('saved-go-roadmap-btn');
    if (goRoadmapBtn) {
      goRoadmapBtn.addEventListener('click', () => {
        state.activeView = 'roadmap';
        state.scrollY = 0;
        saveState();
        render({ scrollToTop: true });
      });
    }

    mainEl.querySelectorAll('[data-remove-saved]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.removeSaved;
        state.savedPhrases = state.savedPhrases.filter((p) => p.id !== id);
        saveState({ keepScroll: true });
        showToast('Phrase removed.');
        renderSavedView();
      });
    });

    mainEl.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.dataset.speak || '';
        const rate = btn.dataset.speakRate ? Number(btn.dataset.speakRate) : undefined;
        speakText(text, btn, rate);
      });
    });
  }

  function bindSavedViewEvents() {
    const backBtn = document.getElementById('saved-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', goBack);
    }

    const searchInput = document.getElementById('saved-search-input');
    const listContainer = document.getElementById('saved-list-container');

    if (searchInput && listContainer) {
      searchInput.addEventListener('input', (e) => {
        savedSearchQuery = e.target.value;
        listContainer.innerHTML = renderSavedListHtml();
        bindSavedListEvents();
      });
    }

    mainEl.querySelectorAll('[data-saved-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        savedFilterTrack = btn.dataset.savedFilter;
        mainEl.querySelectorAll('[data-saved-filter]').forEach((chip) => {
          const isActive = chip.dataset.savedFilter === savedFilterTrack;
          chip.classList.toggle('border-[var(--accent-border)]', isActive);
          chip.classList.toggle('bg-[var(--accent-soft)]', isActive);
          chip.classList.toggle('accent-text', isActive);
          chip.classList.toggle('border-line', !isActive);
          chip.classList.toggle('bg-white', !isActive);
          chip.classList.toggle('text-muted', !isActive);
        });
        if (listContainer) {
          listContainer.innerHTML = renderSavedListHtml();
          bindSavedListEvents();
        }
      });
    });

    bindSavedListEvents();
  }

  // ---------------------------------------------------------------------------
  // Settings Modal, Backup Export/Import & Reset
  // ---------------------------------------------------------------------------
  function refreshSettingsModal() {
    const summaryEl = document.getElementById('settings-progress-summary');
    const lastSavedEl = document.getElementById('settings-last-saved');
    const rateSelect = document.getElementById('speech-rate-select');
    const hintSelect = document.getElementById('bangla-hint-select');
    const offlineBadge = document.getElementById('offline-status-badge');
    const resetDefault = document.getElementById('reset-default-row');
    const resetConfirm = document.getElementById('reset-confirm-row');
    const importFeedback = document.getElementById('import-feedback');
    const iosTip = document.getElementById('ios-install-tip');

    if (iosTip) {
      iosTip.hidden = !(isIOSDevice() && !isStandaloneDisplay());
    }

    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="rounded-lg border border-line bg-white py-2.5 px-2">
          <p class="font-display text-lg font-bold text-ink tabular-nums">${state.completedLessons.length}</p>
          <p class="text-[11px] text-muted">Lessons</p>
        </div>
        <div class="rounded-lg border border-line bg-white py-2.5 px-2">
          <p class="font-display text-lg font-bold accent-text tabular-nums">${state.xp}</p>
          <p class="text-[11px] text-muted">Total XP</p>
        </div>
        <div class="rounded-lg border border-line bg-white py-2.5 px-2">
          <p class="font-display text-lg font-bold text-ink tabular-nums">${state.savedPhrases.length}</p>
          <p class="text-[11px] text-muted">Saved</p>
        </div>
      `;
    }

    if (lastSavedEl) {
      lastSavedEl.textContent = 'Last saved: ' + formatRelativeTime(state.updatedAt);
    }

    if (rateSelect) rateSelect.value = String(state.settings.speechRate);
    if (hintSelect) hintSelect.value = state.settings.banglaHintMode;
    const goalSelect = document.getElementById('daily-goal-select');
    const soundToggle = document.getElementById('sound-effects-toggle');
    const themeSelect = document.getElementById('theme-mode-select');
    const nameInput = document.getElementById('profile-name-input');
    const goalsGrid = document.getElementById('profile-goals-grid');
    if (goalSelect) goalSelect.value = String(state.settings.dailyGoalXp || 60);
    if (soundToggle) soundToggle.checked = state.settings.soundEffects !== false;
    if (themeSelect) themeSelect.value = state.settings.theme || 'light';
    if (nameInput) nameInput.value = getUserName();
    if (goalsGrid) {
      const selectedGoals = (state.userProfile && Array.isArray(state.userProfile.goals)) ? state.userProfile.goals : [];
      goalsGrid.innerHTML = FOCUS_GOALS.filter((g) => g.id !== 'all')
        .map((g) => {
          const isChecked = selectedGoals.includes(g.id);
          return `
            <button type="button" data-profile-goal="${g.id}" aria-pressed="${isChecked}" class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              isChecked
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] accent-text'
                : 'border-line bg-white text-muted hover:text-ink'
            }">
              ${isChecked ? ICONS.check : '<span class="h-2 w-2 rounded-full border border-current opacity-50"></span>'}
              <span>${escapeHtml(g.label)}</span>
            </button>
          `;
        })
        .join('');
    }
    populateVoiceSelect();

    if (offlineBadge) {
      const online = navigator.onLine;
      const hasSW = Boolean(navigator.serviceWorker && navigator.serviceWorker.controller);
      if (!online) {
        offlineBadge.innerHTML = '<span class="h-1.5 w-1.5 rounded-full bg-amber-500"></span>Offline mode';
      } else if (hasSW) {
        offlineBadge.innerHTML = '<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>Ready offline';
      } else {
        offlineBadge.innerHTML = '<span class="h-1.5 w-1.5 rounded-full bg-stone-400"></span>Online';
      }
    }

    if (resetDefault) resetDefault.hidden = false;
    if (resetConfirm) resetConfirm.hidden = true;
    if (importFeedback) importFeedback.hidden = true;
  }

  function openSettingsModal() {
    if (!settingsDialog) return;
    refreshSettingsModal();
    if (typeof settingsDialog.showModal === 'function') {
      settingsDialog.showModal();
    } else {
      settingsDialog.setAttribute('open', 'true');
    }
  }

  function closeSettingsModal() {
    if (!settingsDialog) return;
    if (typeof settingsDialog.close === 'function') {
      settingsDialog.close();
    } else {
      settingsDialog.removeAttribute('open');
    }
  }

  function exportBackupJson() {
    const payload = {
      app: 'Vasha Dock',
      backupVersion: 1,
      exportedAt: new Date().toISOString(),
      state
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slugName = getUserName().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const fileName = slugName ? 'vasha-dock-' + slugName + '-backup.json' : 'vasha-dock-backup.json';
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup exported as ' + fileName);
  }

  function handleImportFile(file) {
    const feedback = document.getElementById('import-feedback');
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const candidate = parsed && parsed.state && typeof parsed.state === 'object' ? parsed.state : parsed;

        if (!candidate || typeof candidate !== 'object' || (!('activeTrack' in candidate) && !('completedLessons' in candidate) && !('savedPhrases' in candidate))) {
          throw new Error('This file does not look like a valid Vasha Dock backup.');
        }

        state = normalizeState(candidate);
        saveState({ keepScroll: true });
        refreshSettingsModal();
        render({ scrollToTop: false });

        if (feedback) {
          feedback.hidden = false;
          feedback.className = 'rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900';
          feedback.textContent =
            'Restored successfully: ' +
            state.completedLessons.length +
            ' completed lessons, ' +
            state.xp +
            ' XP, and ' +
            state.savedPhrases.length +
            ' saved phrases.';
        }
        showToast('Progress restored from backup.');
      } catch (err) {
        if (feedback) {
          feedback.hidden = false;
          feedback.className = 'rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800';
          feedback.textContent = 'Could not import backup: ' + (err && err.message ? err.message : 'Invalid JSON file.');
        }
      }
    };
    reader.onerror = () => {
      if (feedback) {
        feedback.hidden = false;
        feedback.className = 'rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800';
        feedback.textContent = 'Could not read the selected file.';
      }
    };
    reader.readAsText(file);
  }

  function bindGlobalEvents() {
    // Persistent Header Back button
    if (headerBackBtn) {
      headerBackBtn.addEventListener('click', goBack);
    }

    // Brand home button
    const brandBtn = document.getElementById('brand-home-btn');
    if (brandBtn) {
      brandBtn.addEventListener('click', () => {
        playSound('nav');
        stopSpeaking();
        state.activeView = 'home';
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    }

    // Desktop & mobile primary nav buttons
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.nav;
        playSound('nav');
        stopSpeaking();
        cleanupPracticeTimers();
        if (target === 'saved') {
          if (state.activeView !== 'saved') {
            previousViewBeforeSaved = state.activeView;
          }
          state.activeView = 'saved';
        } else if (target === 'practice') {
          state.activeView = 'practice';
        } else if (target === 'games') {
          state.activeView = 'games';
        } else if (target === 'dictionary') {
          state.activeView = 'dictionary';
        } else if (target === 'roadmap') {
          state.activeView = 'roadmap';
        } else {
          state.activeView = 'home';
        }
        state.scrollY = 0;
        saveState();
        pushHistorySnapshot();
        render({ scrollToTop: true });
      });
    });

    // Settings open/close + mobile-friendly Back button
    const openBtn = document.getElementById('open-settings-btn');
    const mobileSettingsBtn = document.getElementById('mobile-settings-btn');
    const closeBtn = document.getElementById('close-settings-btn');
    const settingsBackBtn = document.getElementById('settings-back-btn');
    const userPillBtn = document.getElementById('header-user-pill');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');

    if (openBtn) openBtn.addEventListener('click', openSettingsModal);
    if (mobileSettingsBtn) mobileSettingsBtn.addEventListener('click', openSettingsModal);
    if (closeBtn) closeBtn.addEventListener('click', closeSettingsModal);
    if (settingsBackBtn) settingsBackBtn.addEventListener('click', closeSettingsModal);
    if (userPillBtn) {
      userPillBtn.addEventListener('click', () => {
        openSettingsModal();
        const nameInput = document.getElementById('profile-name-input');
        if (nameInput) setTimeout(() => nameInput.focus(), 60);
      });
    }
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        const curResolved = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = curResolved === 'dark' ? 'light' : 'dark';
        state.settings.theme = next;
        applyThemeMode(next);
        playSound(next === 'dark' ? 'theme-dark' : 'theme-light');
        saveState({ keepScroll: true });
        showToast(next === 'dark' ? 'Editorial dark theme on.' : 'Warm light theme on.');
      });
    }

    // Subtle tactile click for general interactive buttons (non-TTS)
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn || btn.disabled) return;
      if (btn.hasAttribute('data-speak-text') || btn.hasAttribute('data-speak') || btn.id === 'listen-play-btn' || btn.id === 'spk-listen-btn') {
        return;
      }
      playSound('tap');
    });

    // Hardware / Browser Back button support (Android, iOS edge swipe, desktop mouse/keyboard)
    window.addEventListener('popstate', (e) => {
      if (settingsDialog && settingsDialog.open) {
        closeSettingsModal();
        return;
      }
      const snap = e.state;
      if (snap && typeof snap === 'object' && ['home', 'roadmap', 'lesson', 'practice', 'games', 'dictionary', 'saved'].includes(snap.view)) {
        isHandlingPopState = true;
        stopSpeaking();
        cleanupPracticeTimers();
        if (VALID_TRACKS.includes(snap.track)) state.activeTrack = snap.track;
        if (['typing', 'speaking', 'listening', 'drills', 'grammar', 'translator', 'toolkit'].includes(snap.practiceTab)) state.activePracticeTab = snap.practiceTab;
        if (snap.lessonId && findLessonContext(snap.lessonId)) {
          state.activeLessonId = snap.lessonId;
        }
        state.activeView = snap.view;
        state.activeStep = Number.isInteger(snap.step) && snap.step >= 0 && snap.step <= 5 ? snap.step : 0;
        state.scrollY = 0;
        saveState();
        render({ scrollToTop: true });
        isHandlingPopState = false;
      } else {
        goBack();
      }
    });

    // Desktop keyboard shortcut: Alt + Left Arrow goes back cleanly
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.key === 'ArrowLeft') {
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        e.preventDefault();
        goBack();
      }
    });

    // Dismiss dialog on backdrop click
    if (settingsDialog) {
      settingsDialog.addEventListener('click', (e) => {
        if (e.target === settingsDialog) closeSettingsModal();
      });
    }

    // Backup Export / Import
    const exportBtn = document.getElementById('export-backup-btn');
    const importTrigger = document.getElementById('import-backup-trigger');
    const importInput = document.getElementById('import-backup-input');

    if (exportBtn) exportBtn.addEventListener('click', exportBackupJson);
    if (importTrigger && importInput) {
      importTrigger.addEventListener('click', () => importInput.click());
      importInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) handleImportFile(file);
        importInput.value = '';
      });
    }

    // Audio & Reading preferences
    const rateSelect = document.getElementById('speech-rate-select');
    const voiceSelect = document.getElementById('voice-select');
    const hintSelect = document.getElementById('bangla-hint-select');

    if (rateSelect) {
      rateSelect.addEventListener('change', (e) => {
        state.settings.speechRate = Number(e.target.value) || 0.95;
        saveState({ keepScroll: true });
        showToast('Speech speed updated.');
      });
    }

    const voicePreviewBtn = document.getElementById('voice-preview-btn');
    const playVoiceDemo = (btnEl) => {
      const sample = 'Hello! Welcome to Vasha Dock. Let us practice clear, natural English together.';
      speakText(sample, btnEl);
    };

    if (voiceSelect) {
      voiceSelect.addEventListener('change', (e) => {
        state.settings.voiceURI = e.target.value;
        saveState({ keepScroll: true });
        playVoiceDemo(voicePreviewBtn);
        showToast(getUiLang() === 'bn' ? 'ভয়েস আপডেট হয়েছে — নমুনা শুনুন।' : 'Voice updated — playing demo.');
      });
    }

    if (voicePreviewBtn) {
      voicePreviewBtn.addEventListener('click', () => {
        playVoiceDemo(voicePreviewBtn);
      });
    }

    if (hintSelect) {
      hintSelect.addEventListener('change', (e) => {
        state.settings.banglaHintMode = e.target.value;
        saveState({ keepScroll: true });
        render({ scrollToTop: false });
        showToast('Bangla hint preference saved.');
      });
    }

    const goalSelect = document.getElementById('daily-goal-select');
    if (goalSelect) {
      goalSelect.addEventListener('change', (e) => {
        state.settings.dailyGoalXp = Number(e.target.value) || 60;
        saveState({ keepScroll: true });
        if (state.activeView === 'home' || state.activeView === 'roadmap') render({ scrollToTop: false });
        showToast('Daily XP goal updated.');
      });
    }

    const soundToggle = document.getElementById('sound-effects-toggle');
    if (soundToggle) {
      soundToggle.addEventListener('change', (e) => {
        state.settings.soundEffects = Boolean(e.target.checked);
        saveState({ keepScroll: true });
        if (state.settings.soundEffects) playSound('save');
        const headerOn = document.getElementById('header-sound-on-icon');
        const headerOff = document.getElementById('header-sound-off-icon');
        if (headerOn) headerOn.classList.toggle('hidden', !state.settings.soundEffects);
        if (headerOff) headerOff.classList.toggle('hidden', state.settings.soundEffects);
        const mobileSoundLabel = document.getElementById('mobile-menu-sound-label');
        if (mobileSoundLabel) {
          mobileSoundLabel.textContent = getUiLang() === 'bn'
            ? (state.settings.soundEffects ? 'শব্দ: চালু' : 'শব্দ: বন্ধ')
            : (state.settings.soundEffects ? 'Sound: On' : 'Sound: Off');
        }
        showToast(state.settings.soundEffects ? 'Tactile chimes enabled.' : 'Tactile chimes muted.');
      });
    }

    const themeSelect = document.getElementById('theme-mode-select');
    if (themeSelect) {
      themeSelect.addEventListener('change', (e) => {
        const val = ['light', 'dark', 'system'].includes(e.target.value) ? e.target.value : 'light';
        state.settings.theme = val;
        applyThemeMode(val);
        const resolved = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        playSound(resolved === 'dark' ? 'theme-dark' : 'theme-light');
        saveState({ keepScroll: true });
        showToast('Theme updated.');
      });
    }

    const nameInput = document.getElementById('profile-name-input');
    if (nameInput) {
      nameInput.addEventListener('input', (e) => {
        if (!state.userProfile) state.userProfile = { name: '', goals: [] };
        state.userProfile.name = e.target.value.trim().slice(0, 32);
        saveState({ keepScroll: true });
        render({ scrollToTop: false });
      });
    }

    const goalsGrid = document.getElementById('profile-goals-grid');
    if (goalsGrid) {
      goalsGrid.addEventListener('click', async (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('[data-profile-goal]') : null;
        if (!btn) return;
        const goalId = btn.dataset.profileGoal;
        if (!goalId) return;
        if (!state.userProfile) state.userProfile = { name: '', goals: [] };
        if (!Array.isArray(state.userProfile.goals)) state.userProfile.goals = [];

        const idx = state.userProfile.goals.indexOf(goalId);
        if (idx === -1) {
          state.userProfile.goals.push(goalId);
        } else {
          state.userProfile.goals.splice(idx, 1);
        }

        // Keep activeFocusGoal & activeTrack synced when user picks targets
        const primarySelected = state.userProfile.goals[0] || 'daily';
        const singleGoal = FOCUS_GOALS.find((g) => g.id === primarySelected);
        if (singleGoal) {
          state.activeFocusGoal = singleGoal.id;
          if (singleGoal.defaultTrack && VALID_TRACKS.includes(singleGoal.defaultTrack)) {
            state.activeTrack = singleGoal.defaultTrack;
            await ensureTrackLoaded(singleGoal.defaultTrack).catch(() => {});
          }
        }

        // Sync Practice Lab starting pack/category to primary selected goal
        const primaryGoal = FOCUS_GOALS.find((g) => g.id === state.userProfile.goals[0]);
        if (primaryGoal) {
          if (typingRuntime) {
            typingRuntime.packKey = primaryGoal.typingPack;
            typingRuntime.status = 'idle';
            typingRuntime.typed = '';
            typingRuntime.result = null;
          }
          if (speakingRuntime) {
            speakingRuntime.category = primaryGoal.speakingCat;
            speakingRuntime.promptIdx = 0;
            speakingRuntime.customTarget = '';
            speakingRuntime.result = null;
          }
        }

        playSound('tap');
        saveState({ keepScroll: true });
        refreshSettingsModal();
        render({ scrollToTop: false });
      });
    }

    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq && typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', () => {
          if (state.settings && state.settings.theme === 'system') {
            applyThemeMode('system');
          }
        });
      }
    }

    // Two-step Reset Progress
    const resetAskBtn = document.getElementById('reset-ask-btn');
    const resetCancelBtn = document.getElementById('reset-cancel-btn');
    const resetConfirmBtn = document.getElementById('reset-confirm-btn');
    const resetDefaultRow = document.getElementById('reset-default-row');
    const resetConfirmRow = document.getElementById('reset-confirm-row');

    if (resetAskBtn && resetDefaultRow && resetConfirmRow) {
      resetAskBtn.addEventListener('click', () => {
        resetDefaultRow.hidden = true;
        resetConfirmRow.hidden = false;
      });
    }

    if (resetCancelBtn && resetDefaultRow && resetConfirmRow) {
      resetCancelBtn.addEventListener('click', () => {
        resetDefaultRow.hidden = false;
        resetConfirmRow.hidden = true;
      });
    }

    if (resetConfirmBtn) {
      resetConfirmBtn.addEventListener('click', () => {
        stopSpeaking();
        state = createDefaultState();
        saveState({ keepScroll: true });
        refreshSettingsModal();
        closeSettingsModal();
        render({ scrollToTop: true });
        showToast('All local progress cleared.');
      });
    }

    // Auto-save scroll position continuously & on mobile backgrounding
    window.addEventListener(
      'scroll',
      () => {
        clearTimeout(scrollSaveTimer);
        scrollSaveTimer = setTimeout(() => {
          state.scrollY = Math.round(window.scrollY || 0);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          } catch (err) {
            // Silent fail for quota errors during rapid scrolling
          }
        }, 120);
      },
      { passive: true }
    );

    const flushScrollNow = () => {
      state.scrollY = Math.round(window.scrollY || 0);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (err) {
        // Ignore
      }
    };

    window.addEventListener('pagehide', flushScrollNow);
    window.addEventListener('beforeunload', flushScrollNow);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushScrollNow();
    });

    // Update online/offline status feedback
    window.addEventListener('online', () => showToast('Back online.'));
    window.addEventListener('offline', () => showToast('Offline mode — cached lessons remain available.'));

    const installDialog = document.getElementById('install-dialog');
    const installDialogClose = document.getElementById('install-dialog-close');
    const installDialogNativeWrap = document.getElementById('install-dialog-native-wrap');
    const installDialogNativeBtn = document.getElementById('install-dialog-native-btn');
    const installDialogSteps = document.getElementById('install-dialog-steps');

    const mobileMenuInstallBtn = document.getElementById('mobile-menu-install-btn');
    const mobileHeaderMenuBtn = document.getElementById('mobile-header-menu-btn');
    const mobileHeaderMenu = document.getElementById('mobile-header-menu');
    const mobileMenuIconOpen = document.getElementById('mobile-menu-icon-open');
    const mobileMenuIconClose = document.getElementById('mobile-menu-icon-close');
    const mobileMenuThemeBtn = document.getElementById('mobile-menu-theme-btn');
    const mobileMenuThemeLabel = document.getElementById('mobile-menu-theme-label');
    const mobileMenuSettingsBtn = document.getElementById('mobile-menu-settings-btn');
    const mobileMenuUserBtn = document.getElementById('mobile-menu-user-btn');

    function setMobileMenuOpen(open) {
      if (!mobileHeaderMenu || !mobileHeaderMenuBtn) return;
      mobileHeaderMenu.hidden = !open;
      mobileHeaderMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (mobileMenuIconOpen) mobileMenuIconOpen.classList.toggle('hidden', open);
      if (mobileMenuIconClose) mobileMenuIconClose.classList.toggle('hidden', !open);
    }

    function syncMobileThemeLabel() {
      if (!mobileMenuThemeLabel) return;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      mobileMenuThemeLabel.textContent = isDark ? 'Light Mode' : 'Dark Mode';
    }
    syncMobileThemeLabel();

    if (mobileHeaderMenuBtn && mobileHeaderMenu) {
      mobileHeaderMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        playSound('tap');
        setMobileMenuOpen(mobileHeaderMenu.hidden);
      });

      mobileHeaderMenu.querySelectorAll('.mobile-menu-nav-item').forEach((btn) => {
        btn.addEventListener('click', () => setMobileMenuOpen(false));
      });

      document.addEventListener('click', (e) => {
        if (!mobileHeaderMenu.hidden && !mobileHeaderMenu.contains(e.target) && !mobileHeaderMenuBtn.contains(e.target)) {
          setMobileMenuOpen(false);
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !mobileHeaderMenu.hidden) {
          setMobileMenuOpen(false);
        }
      });
    }

    const headerLangBtn = document.getElementById('header-lang-btn');
    const mobileMenuLangBtn = document.getElementById('mobile-menu-lang-btn');
    const settingsLangSelect = document.getElementById('settings-lang-select');
    const langWelcomeDialog = document.getElementById('lang-welcome-dialog');

    if (headerLangBtn) {
      headerLangBtn.addEventListener('click', () => {
        switchUiLanguage(getUiLang() === 'bn' ? 'en' : 'bn');
      });
    }

    if (mobileMenuLangBtn) {
      mobileMenuLangBtn.addEventListener('click', () => {
        setMobileMenuOpen(false);
        switchUiLanguage(getUiLang() === 'bn' ? 'en' : 'bn');
      });
    }

    if (settingsLangSelect) {
      settingsLangSelect.value = getUiLang();
      settingsLangSelect.addEventListener('change', (e) => {
        switchUiLanguage(e.target.value);
      });
    }

    if (langWelcomeDialog) {
      langWelcomeDialog.querySelectorAll('[data-pick-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = btn.dataset.pickLang === 'bn' ? 'bn' : 'en';
          if (langWelcomeDialog.open) langWelcomeDialog.close();
          else langWelcomeDialog.removeAttribute('open');
          switchUiLanguage(picked);
        });
      });
      langWelcomeDialog.addEventListener('cancel', () => {
        if (!state.settings.langChosen) {
          state.settings.langChosen = true;
          saveState({ keepScroll: true });
        }
      });
    }

    const headerSoundBtn = document.getElementById('header-sound-btn');
    const mobileMenuSoundBtn = document.getElementById('mobile-menu-sound-btn');

    function syncSoundToggleUI() {
      const enabled = !state.settings || state.settings.soundEffects !== false;
      const onIcon = document.getElementById('header-sound-on-icon');
      const offIcon = document.getElementById('header-sound-off-icon');
      if (onIcon) onIcon.classList.toggle('hidden', !enabled);
      if (offIcon) offIcon.classList.toggle('hidden', enabled);
      if (headerSoundBtn) {
        headerSoundBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        headerSoundBtn.setAttribute('title', enabled ? 'Sound effects: On' : 'Sound effects: Off');
      }
      const mobileSoundLabel = document.getElementById('mobile-menu-sound-label');
      if (mobileSoundLabel) {
        mobileSoundLabel.textContent = getUiLang() === 'bn'
          ? (enabled ? 'শব্দ: চালু' : 'শব্দ: বন্ধ')
          : (enabled ? 'Sound: On' : 'Sound: Off');
      }
      const settingsSoundToggle = document.getElementById('sound-effects-toggle');
      if (settingsSoundToggle) settingsSoundToggle.checked = enabled;
    }

    function toggleSoundEffects() {
      if (!state.settings) state.settings = createDefaultState().settings;
      const next = state.settings.soundEffects === false;
      state.settings.soundEffects = next;
      syncSoundToggleUI();
      saveState({ keepScroll: true });
      if (next) {
        playSound('save');
        showToast(getUiLang() === 'bn' ? 'সাউন্ড ইফেক্ট চালু হয়েছে।' : 'Sound effects turned on.');
      } else {
        showToast(getUiLang() === 'bn' ? 'সাউন্ড ইফেক্ট বন্ধ হয়েছে।' : 'Sound effects muted.');
      }
    }

    syncSoundToggleUI();

    if (headerSoundBtn) {
      headerSoundBtn.addEventListener('click', toggleSoundEffects);
    }

    if (mobileMenuSoundBtn) {
      mobileMenuSoundBtn.addEventListener('click', () => {
        toggleSoundEffects();
        setMobileMenuOpen(false);
      });
    }

    if (mobileMenuThemeBtn) {
      mobileMenuThemeBtn.addEventListener('click', () => {
        const themeBtn = document.getElementById('theme-toggle-btn');
        if (themeBtn) themeBtn.click();
        syncMobileThemeLabel();
        setMobileMenuOpen(false);
      });
    }

    if (mobileMenuSettingsBtn) {
      mobileMenuSettingsBtn.addEventListener('click', () => {
        setMobileMenuOpen(false);
        openSettingsModal();
      });
    }

    if (mobileMenuUserBtn) {
      mobileMenuUserBtn.addEventListener('click', () => {
        setMobileMenuOpen(false);
        openSettingsModal();
      });
    }

    function updateInstallButtonUI() {
      const standalone = isStandaloneDisplay();
      if (installAppBtn) {
        installAppBtn.hidden = standalone;
        if (!standalone) {
          installAppBtn.setAttribute(
            'title',
            deferredInstallPrompt ? 'Install Vasha Dock app' : 'How to install Vasha Dock on this device'
          );
        }
      }
      if (mobileMenuInstallBtn) {
        mobileMenuInstallBtn.hidden = standalone;
      }
    }

    function openInstallGuide() {
      if (!installDialog) return;
      if (installDialogNativeWrap) {
        installDialogNativeWrap.hidden = !deferredInstallPrompt;
      }
      if (installDialogSteps) {
        const ua = navigator.userAgent || '';
        const isIOS = isIOSDevice();
        const isAndroid = /Android/i.test(ua);
        if (isIOS) {
          installDialogSteps.innerHTML =
            '<p class="font-semibold text-ink">On iPhone or iPad (Safari):</p>' +
            '<ol class="list-decimal space-y-1.5 pl-4">' +
            '<li>Tap the <strong>Share</strong> button at the bottom (or top) of Safari.</li>' +
            '<li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>' +
            '<li>Tap <strong>Add</strong> to launch Vasha Dock full-screen offline.</li>' +
            '</ol>';
        } else if (isAndroid) {
          installDialogSteps.innerHTML =
            '<p class="font-semibold text-ink">On Android (Chrome / Edge):</p>' +
            '<ol class="list-decimal space-y-1.5 pl-4">' +
            '<li>Tap the <strong>⋮ Menu</strong> in the top-right corner of your browser.</li>' +
            '<li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>' +
            '<li>Confirm <strong>Install</strong> to add Vasha Dock to your home screen.</li>' +
            '</ol>';
        } else {
          installDialogSteps.innerHTML =
            '<p class="font-semibold text-ink">On Desktop (Chrome / Edge):</p>' +
            '<ol class="list-decimal space-y-1.5 pl-4">' +
            '<li>Click the <strong>Install</strong> icon in the right side of the address bar, or open the browser <strong>⋮ Menu</strong>.</li>' +
            '<li>Choose <strong>Install Vasha Dock</strong> (or <strong>Cast, save, and share → Install page as app</strong>).</li>' +
            '<li>Vasha Dock will open in its own distraction-free window.</li>' +
            '</ol>';
        }
      }
      if (typeof installDialog.showModal === 'function') {
        installDialog.showModal();
      } else {
        installDialog.setAttribute('open', '');
      }
    }

    async function triggerNativeInstallPrompt() {
      if (!deferredInstallPrompt) {
        openInstallGuide();
        return;
      }
      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      window.__vashaDeferredInstallPrompt = null;
      try {
        promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast('Vasha Dock installed to your device.');
          if (installDialog && installDialog.open) installDialog.close();
          if (installAppBtn) installAppBtn.hidden = true;
          return;
        }
      } catch (err) {
        // Dismissed or unavailable; keep install button available via guide
      }
      updateInstallButtonUI();
    }

    updateInstallButtonUI();

    // Custom PWA Install Prompt (beforeinstallprompt)
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      window.__vashaDeferredInstallPrompt = e;
      updateInstallButtonUI();
    });

    if (installAppBtn) {
      installAppBtn.addEventListener('click', () => {
        triggerNativeInstallPrompt();
      });
    }

    if (mobileMenuInstallBtn) {
      mobileMenuInstallBtn.addEventListener('click', () => {
        setMobileMenuOpen(false);
        triggerNativeInstallPrompt();
      });
    }

    if (installDialogNativeBtn) {
      installDialogNativeBtn.addEventListener('click', () => {
        triggerNativeInstallPrompt();
      });
    }

    if (installDialogClose && installDialog) {
      installDialogClose.addEventListener('click', () => installDialog.close());
      installDialog.addEventListener('click', (e) => {
        if (e.target === installDialog) installDialog.close();
      });
    }

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      window.__vashaDeferredInstallPrompt = null;
      if (installDialog && installDialog.open) installDialog.close();
      if (installAppBtn) installAppBtn.hidden = true;
      if (mobileMenuInstallBtn) mobileMenuInstallBtn.hidden = true;
      showToast('Vasha Dock is ready on your home screen.');
    });
  }

  // ---------------------------------------------------------------------------
  // Service Worker Registration
  // ---------------------------------------------------------------------------
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      return;
    }
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .catch((err) => {
          console.warn('Service worker registration skipped:', err);
        });
    });
  }

  // ---------------------------------------------------------------------------
  // Bootstrap
  // ---------------------------------------------------------------------------
  function renderErrorView(opts) {
    const code = (opts && opts.code) || '404';
    const title = (opts && opts.title) || 'Signal Lost at the Dock';
    const message = (opts && opts.message) || 'We could not load this route or lesson data right now.';
    const detail = (opts && opts.detail) || '';
    const showHome = Boolean(opts && opts.showHome);

    mainEl.innerHTML = `
      <section class="error-card-enter dock-card mx-auto max-w-xl overflow-hidden p-6 text-center sm:p-10">
        <div class="error-stage-orb" aria-hidden="true">
          <span class="error-radar-ring"></span>
          <span class="error-radar-ring error-radar-ring-delayed"></span>
          <div class="error-dock-float">
            <svg class="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="5" r="2.2"/>
              <line x1="12" y1="7.2" x2="12" y2="19"/>
              <path d="M5 13a7 7 0 0 0 14 0"/>
              <line x1="9" y1="10" x2="15" y2="10"/>
            </svg>
          </div>
        </div>

        <svg class="error-wave-drift mx-auto mt-2 h-4 w-32 text-[var(--accent)] opacity-60" viewBox="0 0 120 14" fill="none" aria-hidden="true">
          <path d="M2 7c10-6 20-6 30 0s20 6 30 0 20-6 30 0 20 6 26 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        </svg>

        <p class="font-display mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-0.5 text-xs font-bold tracking-wider accent-text">
          ERROR ${escapeHtml(code)}
        </p>
        <h1 class="font-display mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">${escapeHtml(title)}</h1>
        <p class="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">${message}</p>

        ${
          detail
            ? `
              <div class="mt-4 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-left">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-muted">Diagnostic Detail</p>
                <p class="mt-0.5 break-words font-mono text-xs text-ink">${escapeHtml(detail)}</p>
              </div>
            `
            : ''
        }

        <div class="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button type="button" id="error-retry-btn" class="btn-primary px-5 py-2.5 text-sm">
            ${ICONS.refresh}
            <span>Try Again</span>
          </button>
          ${
            showHome
              ? `
                <button type="button" id="error-home-btn" class="btn-secondary px-4 py-2.5 text-sm">
                  ${ICONS.arrowLeft}
                  <span>Back to Roadmap</span>
                </button>
              `
              : ''
          }
          ${
            detail
              ? `
                <button type="button" id="error-copy-btn" class="btn-secondary px-4 py-2.5 text-sm">
                  <span>Copy Details</span>
                </button>
              `
              : ''
          }
        </div>
      </section>
    `;

    const retryBtn = document.getElementById('error-retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        const icon = retryBtn.querySelector('svg');
        if (icon) icon.classList.add('error-spin');
        playSound('tap');
        setTimeout(() => {
          if (opts && typeof opts.onRetry === 'function') {
            opts.onRetry();
          } else {
            window.location.reload();
          }
        }, 280);
      });
    }

    const homeBtn = document.getElementById('error-home-btn');
    if (homeBtn) {
      homeBtn.addEventListener('click', () => {
        playSound('tap');
        state.activeView = 'roadmap';
        state.activeLessonId = null;
        saveState();
        render({ scrollToTop: true });
      });
    }

    const copyBtn = document.getElementById('error-copy-btn');
    if (copyBtn && detail) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(`Vasha Dock ${code}: ${detail}`);
          showToast('Error details copied.');
        } catch (e) {
          showToast(detail);
        }
      });
    }
  }

  async function init() {
    state = loadState();
    applyTrackTheme(state.activeTrack);
    applyUiLanguage();
    updateHeaderStats();
    initSpeechVoices();
    bindGlobalEvents();
    registerServiceWorker();

    try {
      const [response, bpResponse] = await Promise.all([
        fetchJsonAsset(DATA_URL),
        fetchJsonAsset('./data/curriculum-blueprints.json').catch(() => null)
      ]);
      if (!response || !response.ok) {
        throw new Error('HTTP ' + (response ? response.status : 'network') + ' loading lessons');
      }
      curriculum = await response.json();
      if (!curriculum || !Array.isArray(curriculum.tracks) || curriculum.tracks.length === 0) {
        throw new Error('Invalid lessons.json format');
      }
      if (bpResponse && bpResponse.ok) {
        try {
          blueprintsBank = await bpResponse.json();
        } catch (e) {
          console.warn('Could not parse curriculum-blueprints.json:', e);
        }
      }

      await ensureTrackLoaded(state.activeTrack);

      if (state.activeLessonId && String(state.activeLessonId).startsWith('p-')) {
        const parts = String(state.activeLessonId).split('-');
        if (parts.length >= 3) {
          const lessonCat = parts[1];
          const lessonLvl = parts[2] === 'expert' ? 'professional' : parts[2];
          await ensurePathTrackLoaded(lessonCat, lessonLvl).catch(() => null);
        }
      }

      // Restore exact saved view and scroll position
      const savedScrollY = state.scrollY || 0;
      render({ restoreScrollY: savedScrollY });
      replaceHistorySnapshot();

      if (!state.settings.langChosen) {
        setTimeout(() => openWelcomeLanguageModal(), 260);
      }
    } catch (err) {
      console.error('Failed to load Vasha Dock curriculum:', err);
      const isFileProto = location.protocol === 'file:';
      renderErrorView({
        code: isFileProto ? 'LOCAL' : 'FETCH',
        title: 'Couldn’t load lessons',
        message: isFileProto
          ? 'You opened <code>index.html</code> directly via <code>file://</code>, where browsers block local JSON fetches. Please run a local server or host on GitHub Pages.'
          : 'Could not fetch <code>data/lessons.json</code> from this host. Make sure the <code>data/</code> folder is uploaded alongside <code>index.html</code>.',
        detail: err && err.message ? err.message : 'Unknown network/JSON error'
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
