<!DOCTYPE html>
<html lang="en" data-track="beginner">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>Vasha Dock — Practical English Studio</title>
  <meta name="description" content="A calm, practical English-learning platform for Bangladeshi university students and young professionals. Bridge Bangla-to-English fluency to workplace immersion.">

  <!-- PWA Meta Tags -->
  <link rel="manifest" href="./manifest.json">
  <meta name="theme-color" content="#FAF9F7">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <meta name="apple-mobile-web-app-title" content="Vasha Dock">
  <link rel="icon" type="image/svg+xml" href="./icons/icon-192.svg">
  <link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png">
  <link rel="apple-touch-icon" href="./icons/icon-192.png">

  <!-- Capture beforeinstallprompt early before DOMContentLoaded -->
  <script>
    window.__vashaDeferredInstallPrompt = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      window.__vashaDeferredInstallPrompt = e;
    });
  </script>

  <!-- Prevent flash of wrong track or dark theme before JS loads -->
  <script>
    (function () {
      try {
        var raw = localStorage.getItem('vasha_dock_state_v1') || localStorage.getItem('bhasha_dock_state_v1');
        var themePref = 'light';
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && ['beginner', 'intermediate', 'professional', 'ielts'].indexOf(parsed.activeTrack) !== -1) {
            document.documentElement.setAttribute('data-track', parsed.activeTrack);
          }
          if (parsed && parsed.settings && ['light', 'dark', 'system'].indexOf(parsed.settings.theme) !== -1) {
            themePref = parsed.settings.theme;
          }
        }
        var resolvedTheme = themePref === 'system'
          ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
          : themePref;
        document.documentElement.setAttribute('data-theme', resolvedTheme);
        var metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute('content', resolvedTheme === 'dark' ? '#141210' : '#FAF9F7');
      } catch (e) {}
    })();
  </script>

  <!-- Google Fonts: Space Grotesk, Inter, Hind Siliguri -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">

  <!-- Tailwind CSS via CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            display: ['Space Grotesk', 'system-ui', 'sans-serif'],
            sans: ['Inter', 'system-ui', 'sans-serif'],
            bangla: ['Hind Siliguri', 'Noto Sans Bengali', 'system-ui', 'sans-serif']
          },
          colors: {
            paper: '#FAF9F7',
            ink: '#1C1917',
            muted: '#57534E',
            line: '#E7E5E4'
          }
        }
      }
    };
  </script>

  <!-- Custom Styles & Dynamic Track Themes -->
  <link rel="stylesheet" href="./styles.css">
</head>
<body class="bg-paper text-ink antialiased selection:bg-stone-200 selection:text-stone-900">
  <!-- Skip Link for Keyboard Accessibility -->
  <a href="#app-main" class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white">
    Skip to main content
  </a>

  <!-- Sticky Editorial Header -->
  <header class="dock-header sticky top-0 z-40">
    <div class="header-inner mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6 2xl:max-w-6xl">
      <!-- Left: Persistent Back Button (shown off-root) + Brand Identity -->
      <div class="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
        <button
          type="button"
          id="header-back-btn"
          hidden
          class="back-btn-pill shrink-0"
          aria-label="Go back"
          title="Go back"
        >
          <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          <span class="hidden sm:inline">Back</span>
        </button>

        <button type="button" id="brand-home-btn" class="group flex shrink-0 items-center gap-2 text-left rounded-lg py-1 pr-1 transition hover:opacity-85 sm:gap-2.5 sm:pr-2">
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-stone-700/20 shadow-sm transition group-hover:scale-[1.02] sm:h-9 sm:w-9" style="background-color: #1C1917; color: #FAF9F7;" aria-hidden="true">
            <svg class="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 24 24" fill="none">
              <path d="M5.5 6h2.7l3.2 9.2L14.6 6h2.7l-4.6 12h-2.6L5.5 6Z" fill="currentColor"/>
              <path d="M19 6v12" stroke="#10B981" stroke-width="2.4" stroke-linecap="round"/>
            </svg>
          </span>
          <span class="leading-tight">
            <span class="font-display block whitespace-nowrap text-base font-bold tracking-tight text-ink sm:text-[17px]">Vasha Dock</span>
            <span class="hidden whitespace-nowrap text-[11px] font-medium tracking-wide text-muted sm:block">Practical English Studio</span>
          </span>
        </button>
      </div>

      <!-- Mobile Menu Trigger (phones/small screens: keeps logo & Vasha Dock completely clear) -->
      <div class="flex shrink-0 items-center sm:hidden">
        <button type="button" id="mobile-header-menu-btn" class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-ink transition hover:bg-stone-50" aria-expanded="false" aria-controls="mobile-header-menu" aria-label="Open menu">
          <svg id="mobile-menu-icon-open" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="4" y1="7" x2="20" y2="7"/>
            <line x1="4" y1="12" x2="20" y2="12"/>
            <line x1="4" y1="17" x2="20" y2="17"/>
          </svg>
          <svg id="mobile-menu-icon-close" class="hidden h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
          </svg>
          <span>Menu</span>
        </button>
      </div>

      <!-- Desktop / Tablet Status & Utility Controls -->
      <div class="hidden shrink-0 items-center gap-2 sm:flex">
        <!-- Custom PWA Install Button (revealed on beforeinstallprompt) -->
        <button type="button" id="install-app-btn" hidden class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:opacity-90 sm:px-3 sm:text-sm">
          <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v12"/>
            <path d="m7 10 5 5 5-5"/>
            <path d="M5 20h14"/>
          </svg>
          <span class="hidden sm:inline">Install App</span>
          <span class="hidden min-[380px]:inline sm:hidden">Install</span>
        </button>

        <!-- Streak Badge -->
        <div class="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-line bg-white px-2 py-1 text-xs font-semibold text-ink tabular-nums sm:px-2.5 sm:py-1.5" title="Daily streak">
          <svg class="h-3.5 w-3.5 shrink-0 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3c.5 3.5 4.5 5.2 4.5 9.5a4.5 4.5 0 1 1-9 0c0-2.1.9-3.9 2.2-5.1-.1 1.6.9 2.6 1.8 2.6 1.2 0 1.3-2.5.5-7Z"/>
          </svg>
          <span id="header-streak">0</span>
        </div>

        <!-- XP Badge -->
        <div class="hidden min-h-[34px] items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink tabular-nums sm:inline-flex" title="Total XP earned">
          <svg class="h-3.5 w-3.5 shrink-0 accent-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.9L12 16.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.9L12 3Z"/>
          </svg>
          <span id="header-xp">0 XP</span>
        </div>

        <!-- User Name Pill (shown when personalized) -->
        <button type="button" id="header-user-pill" hidden class="hidden max-w-[110px] items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink transition hover:border-stone-300" title="Edit your profile">
          <span id="header-user-initial" class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[10px] font-bold accent-text">V</span>
          <span id="header-user-name" class="truncate"></span>
        </button>

        <!-- Interactive Language Switcher (EN / বাংলা) -->
        <button type="button" id="header-lang-btn" class="lang-toggle-pill inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-ink transition hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)]" aria-label="Switch app language" title="Switch language anytime (English / বাংলা)">
          <svg class="h-3.5 w-3.5 shrink-0 accent-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9"/>
            <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18"/>
          </svg>
          <span id="header-lang-label">বাং</span>
        </button>

        <!-- Quick Sound Effects Toggle -->
        <button type="button" id="header-sound-btn" class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-stone-300 hover:bg-stone-50 hover:text-ink" aria-label="Toggle sound effects" title="Toggle sound effects">
          <svg id="header-sound-on-icon" class="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
          </svg>
          <svg id="header-sound-off-icon" class="hidden h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <line x1="22" y1="9" x2="16" y2="15"/>
            <line x1="16" y1="9" x2="22" y2="15"/>
          </svg>
        </button>

        <!-- Quick Light / Dark Theme Toggle -->
        <button type="button" id="theme-toggle-btn" class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-stone-300 hover:bg-stone-50 hover:text-ink" aria-label="Toggle dark theme" title="Toggle dark theme">
          <svg id="theme-icon-moon" class="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
          </svg>
          <svg id="theme-icon-sun" class="hidden h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4"/>
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
          </svg>
        </button>

        <!-- Settings Trigger -->
        <button type="button" id="open-settings-btn" class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-stone-300 hover:bg-stone-50 hover:text-ink" aria-label="Open settings and backup">
          <svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Collapsible Mobile Menu Bar (available on all pages on small devices) -->
    <div id="mobile-header-menu" hidden class="sm:hidden border-t border-line bg-surface/95 backdrop-blur-md px-3.5 py-3 space-y-3 shadow-md">
      <!-- Status Row: Streak, XP, Learner Name -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink tabular-nums">
            <svg class="h-3.5 w-3.5 shrink-0 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 3c.5 3.5 4.5 5.2 4.5 9.5a4.5 4.5 0 1 1-9 0c0-2.1.9-3.9 2.2-5.1-.1 1.6.9 2.6 1.8 2.6 1.2 0 1.3-2.5.5-7Z"/>
            </svg>
            <span id="mobile-menu-streak">0</span>d streak
          </span>
          <span class="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink tabular-nums">
            <svg class="h-3.5 w-3.5 shrink-0 accent-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.9L12 16.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.9L12 3Z"/>
            </svg>
            <span id="mobile-menu-xp">0 XP</span>
          </span>
        </div>
        <button type="button" id="mobile-menu-user-btn" hidden class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink">
          <span id="mobile-menu-user-initial" class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[10px] font-bold accent-text">V</span>
          <span id="mobile-menu-user-name" class="max-w-[120px] truncate"></span>
        </button>
      </div>

      <!-- Quick Page Navigation -->
      <div class="grid grid-cols-2 gap-2">
        <button type="button" data-nav="home" class="mobile-menu-nav-item flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink transition hover:border-[var(--accent-border)]">
          <span data-i18n="navHome">Home</span>
        </button>
        <button type="button" data-nav="roadmap" class="mobile-menu-nav-item flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink transition hover:border-[var(--accent-border)]">
          <span data-i18n="navCourses">Courses</span>
        </button>
        <button type="button" data-nav="practice" class="mobile-menu-nav-item flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink transition hover:border-[var(--accent-border)]">
          <span data-i18n="navPracticeLab">Practice Lab</span>
        </button>
        <button type="button" data-nav="dictionary" class="mobile-menu-nav-item flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink transition hover:border-[var(--accent-border)]">
          <span data-i18n="navDictionary">Dictionary</span>
        </button>
        <button type="button" data-nav="saved" class="mobile-menu-nav-item col-span-2 flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink transition hover:border-[var(--accent-border)]">
          <span data-i18n="navSavedPhrases">Saved Phrases</span>
        </button>
      </div>

      <!-- Utility Actions -->
      <div class="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
        <button type="button" id="mobile-menu-lang-btn" class="lang-toggle-pill inline-flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-ink">
          <span class="flex items-center gap-1.5">
            <svg class="h-4 w-4 shrink-0 accent-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9"/>
              <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18"/>
            </svg>
            <span id="mobile-menu-lang-text">Language: English</span>
          </span>
          <span id="mobile-menu-lang-badge" class="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold accent-text">বাং / EN</span>
        </button>
        <button type="button" id="mobile-menu-install-btn" hidden class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent)]">
          <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>
          </svg>
          <span data-i18n="installApp">Install App</span>
        </button>
        <button type="button" id="mobile-menu-theme-btn" class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink">
          <span id="mobile-menu-theme-label">Dark Mode</span>
        </button>
        <button type="button" id="mobile-menu-sound-btn" class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink">
          <span id="mobile-menu-sound-label">Sound: On</span>
        </button>
        <button type="button" id="mobile-menu-settings-btn" class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink">
          <span data-i18n="settingsLabel">Settings</span>
        </button>
      </div>
    </div>
  </header>

  <!-- Main Dynamic Workspace -->
  <main id="app-main" class="main-inner mx-auto max-w-5xl px-3.5 pt-5 sm:px-6 sm:pt-8 2xl:max-w-6xl" tabindex="-1">
    <!-- Loading State -->
    <div class="dock-card p-8 text-center">
      <p class="font-display text-lg font-semibold text-ink">Opening Vasha Dock…</p>
      <p class="mt-1 text-sm text-muted">Loading your tracks and saved progress.</p>
    </div>
  </main>

  <!-- Spacer for fixed bottom navigation dock -->
  <div id="bottom-nav-spacer" class="mobile-nav-spacer" aria-hidden="true"></div>

  <!-- Universal Android-Style Bottom Navigation Dock (Hidden during active lessons) -->
  <nav id="bottom-dock-nav" aria-label="Primary navigation" class="mobile-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur-md md:inset-x-auto md:left-1/2 md:bottom-4 md:-translate-x-1/2 md:rounded-2xl md:border md:px-2 md:shadow-lg">
    <div class="mx-auto grid max-w-lg grid-cols-5 md:flex md:max-w-none md:items-center md:gap-1 md:py-1">
      <button type="button" data-nav="home" class="mobile-nav-btn flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium transition sm:text-[11px] md:flex-row md:gap-2 md:rounded-xl md:px-3.5 md:py-2 md:text-sm">
        <svg class="h-5 w-5 md:h-4 md:w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5"/>
          <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>
        </svg>
        <span data-i18n="navHome">Home</span>
      </button>
      <button type="button" data-nav="roadmap" class="mobile-nav-btn flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium transition sm:text-[11px] md:flex-row md:gap-2 md:rounded-xl md:px-3.5 md:py-2 md:text-sm">
        <svg class="h-5 w-5 md:h-4 md:w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
        </svg>
        <span data-i18n="navCourses">Courses</span>
      </button>
      <button type="button" data-nav="practice" class="mobile-nav-btn flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium transition sm:text-[11px] md:flex-row md:gap-2 md:rounded-xl md:px-3.5 md:py-2 md:text-sm">
        <svg class="h-5 w-5 md:h-4 md:w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
          <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
          <line x1="12" y1="19" x2="12" y2="22"/>
        </svg>
        <span data-i18n="navPractice">Practice</span>
      </button>
      <button type="button" data-nav="dictionary" class="mobile-nav-btn flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium transition sm:text-[11px] md:flex-row md:gap-2 md:rounded-xl md:px-3.5 md:py-2 md:text-sm">
        <svg class="h-5 w-5 md:h-4 md:w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
        </svg>
        <span data-i18n="navDictionary">Dictionary</span>
      </button>
      <button type="button" data-nav="saved" class="mobile-nav-btn relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium transition sm:text-[11px] md:flex-row md:gap-2 md:rounded-xl md:px-3.5 md:py-2 md:text-sm">
        <span class="relative">
          <svg class="h-5 w-5 md:h-4 md:w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
          </svg>
          <span id="mobile-saved-count" class="tabular-nums absolute -right-2.5 -top-1.5 hidden h-4 min-w-[16px] items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-white">0</span>
        </span>
        <span data-i18n="navSaved">Saved</span>
      </button>
    </div>
  </nav>

  <!-- Settings & Backup Modal (Native <dialog>) -->
  <dialog id="settings-dialog" class="dock-dialog" aria-labelledby="settings-title">
    <div class="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-6 sm:py-4">
      <div class="flex min-w-0 items-center gap-2.5">
        <button type="button" id="settings-back-btn" class="back-btn-pill shrink-0" aria-label="Back to app">
          <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          <span>Back</span>
        </button>
        <div class="min-w-0">
          <h2 id="settings-title" class="font-display truncate text-base font-bold tracking-tight text-ink sm:text-lg">Settings &amp; Backup</h2>
          <p class="truncate text-[11px] text-muted sm:text-xs">Everything saves automatically on this device.</p>
        </div>
      </div>
      <button type="button" id="close-settings-btn" class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-stone-100 hover:text-ink" aria-label="Close settings">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 6 6 18"/>
          <path d="m6 6 12 12"/>
        </svg>
      </button>
    </div>

    <div class="space-y-6 p-4 sm:p-6">
      <!-- iOS / iPadOS Add-to-Home-Screen Helper (revealed only on Safari iOS/iPadOS) -->
      <section id="ios-install-tip" hidden class="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 text-xs leading-relaxed text-ink">
        <p class="font-semibold accent-text">Install on iPhone or iPad</p>
        <p class="mt-1 text-stone-700">Tap the Safari <strong>Share</strong> icon, then choose <strong>Add to Home Screen</strong> for the full-screen app experience and offline access.</p>
      </section>
      <!-- Personal Profile & Appearance -->
      <section class="space-y-4">
        <div>
          <h3 class="font-display text-sm font-semibold text-ink">Your Profile &amp; Appearance</h3>
          <p class="mt-0.5 text-xs text-muted">Personalize your greeting, track summary, and backup file name.</p>
        </div>

        <div class="flex flex-col gap-1">
          <label for="profile-name-input" class="text-xs font-medium text-ink">Your name</label>
          <input type="text" id="profile-name-input" maxlength="32" placeholder="e.g., Rafi, Tasnim" class="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink">
        </div>

        <div class="flex flex-col gap-2">
          <div>
            <p class="text-xs font-medium text-ink">Your focus / targets <span class="font-normal text-muted">(select one or more)</span></p>
            <p class="text-[11px] text-muted">Courses, unit badges, and Practice Lab drills adapt to what you choose.</p>
          </div>
          <div id="profile-goals-grid" class="flex flex-wrap gap-2"></div>
        </div>

        <div class="flex items-center justify-between gap-4">
          <label for="theme-mode-select" class="text-sm text-ink">Color theme</label>
          <select id="theme-mode-select" class="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink">
            <option value="light">Warm Light</option>
            <option value="dark">Editorial Dark</option>
            <option value="system">Match Device</option>
          </select>
        </div>
      </section>

      <!-- Progress Summary -->
      <section class="rounded-xl border border-line bg-paper p-4">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-muted">Local Save Summary</h3>
          <span id="offline-status-badge" class="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-medium text-muted">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            Checking offline…
          </span>
        </div>
        <div id="settings-progress-summary" class="mt-3 grid grid-cols-3 gap-3 text-center"></div>
        <p id="settings-last-saved" class="mt-3 text-center text-[11px] text-muted"></p>
      </section>

      <!-- Backup & Restore -->
      <section class="space-y-3">
        <div>
          <h3 class="font-display text-sm font-semibold text-ink">Backup &amp; Restore Progress</h3>
          <p class="mt-0.5 text-xs text-muted leading-relaxed">
            No account needed. Export a small backup file to move your lessons, streak, XP, and saved phrases to a new phone or browser.
          </p>
        </div>
        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button type="button" id="export-backup-btn" class="btn-primary w-full text-sm">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Export Backup (.json)
          </button>
          <button type="button" id="import-backup-trigger" class="btn-secondary w-full text-sm">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            Import Backup
          </button>
          <input type="file" id="import-backup-input" accept=".json,application/json" class="hidden">
        </div>
        <div id="import-feedback" hidden class="rounded-lg border px-3 py-2 text-xs"></div>
      </section>

      <!-- Learning & Audio Preferences -->
      <section class="space-y-4 border-t border-line pt-5">
        <h3 class="font-display text-sm font-semibold text-ink" data-i18n="prefsHeading">Audio &amp; Reading Preferences</h3>

        <div class="flex items-center justify-between gap-4">
          <div>
            <label for="settings-lang-select" class="text-sm text-ink" data-i18n="appLangLabel">App language</label>
            <p class="text-[11px] text-muted" data-i18n="appLangHint">Switch anytime from the top menu.</p>
          </div>
          <select id="settings-lang-select" class="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink">
            <option value="en">English</option>
            <option value="bn">বাংলা (Bangla)</option>
          </select>
        </div>

        <div class="flex items-center justify-between gap-4">
          <label for="speech-rate-select" class="text-sm text-ink">Default speaking speed</label>
          <select id="speech-rate-select" class="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink">
            <option value="0.82">Slow (0.82x)</option>
            <option value="0.95">Calm (0.95x)</option>
            <option value="1.08">Natural (1.08x)</option>
          </select>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="voice-select" class="text-sm text-ink">Pronunciation voice</label>
          <select id="voice-select" class="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink">
            <option value="">System default English voice</option>
          </select>
          <p class="text-[11px] text-muted">Powered directly by your browser’s free built-in speech engine.</p>
        </div>

        <div class="flex items-center justify-between gap-4">
          <label for="bangla-hint-select" class="text-sm text-ink">Bangla hints</label>
          <select id="bangla-hint-select" class="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink">
            <option value="auto">By track (Recommended)</option>
            <option value="always">Show when available</option>
            <option value="off">Minimal / Hidden</option>
          </select>
        </div>

        <div class="flex items-center justify-between gap-4">
          <label for="daily-goal-select" class="text-sm text-ink">Daily XP goal</label>
          <select id="daily-goal-select" class="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink">
            <option value="40">Light (40 XP / day)</option>
            <option value="60">Steady (60 XP / day)</option>
            <option value="100">Intensive (100 XP / day)</option>
          </select>
        </div>

        <div class="flex items-center justify-between gap-4">
          <div>
            <label for="sound-effects-toggle" class="text-sm text-ink">Subtle tactile chimes</label>
            <p class="text-[11px] text-muted">Gentle offline tones for wins, streaks, and completions.</p>
          </div>
          <input type="checkbox" id="sound-effects-toggle" class="dock-checkbox" checked>
        </div>
      </section>

      <!-- Reset Progress -->
      <section class="border-t border-line pt-5">
        <div id="reset-default-row" class="flex items-center justify-between gap-4">
          <div>
            <p class="text-sm font-medium text-ink">Reset local progress</p>
            <p class="text-xs text-muted">Clears lessons, XP, streak, and saved phrases.</p>
          </div>
          <button type="button" id="reset-ask-btn" class="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-100">
            Reset
          </button>
        </div>
        <div id="reset-confirm-row" hidden class="rounded-xl border border-red-200 bg-red-50 p-3.5">
          <p class="text-xs font-medium text-red-900">Are you sure? Export a backup first if you want to keep your progress.</p>
          <div class="mt-3 flex items-center justify-end gap-2">
            <button type="button" id="reset-cancel-btn" class="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink">Cancel</button>
            <button type="button" id="reset-confirm-btn" class="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800">Yes, reset everything</button>
          </div>
        </div>
      </section>
    </div>
  </dialog>

  <!-- First-Time Interactive Language Picker Modal -->
  <dialog id="lang-welcome-dialog" class="dock-dialog lang-modal-enter w-full max-w-md rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-stone-900/50" aria-labelledby="lang-welcome-title">
    <div class="space-y-5 p-6 text-center sm:p-7">
      <div class="lang-orb-float mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] shadow-sm">
        <span class="font-display text-sm font-bold tracking-tight accent-text">EN ⇄ বাং</span>
      </div>

      <div class="space-y-1.5">
        <h2 id="lang-welcome-title" class="font-display text-xl font-bold tracking-tight text-ink">Choose your app language</h2>
        <p class="font-bangla text-sm font-medium accent-text">আপনার পছন্দের ভাষা বেছে নিন</p>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button type="button" data-pick-lang="en" class="lang-choice-card group flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-paper p-4 text-center">
          <span class="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] font-display text-xs font-bold accent-text">EN</span>
          <span class="font-display text-base font-bold text-ink">English</span>
          <span class="text-xs text-muted">Buttons &amp; guides in English</span>
        </button>

        <button type="button" data-pick-lang="bn" class="lang-choice-card group flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-paper p-4 text-center">
          <span class="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] font-bangla text-sm font-bold accent-text">বাং</span>
          <span class="font-bangla text-base font-bold text-ink">বাংলা</span>
          <span class="font-bangla text-xs text-muted">সহজ বাংলা নির্দেশনা ও মেনু</span>
        </button>
      </div>

      <div class="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-xs leading-relaxed">
        <p class="font-medium text-ink">Don’t worry — you can switch languages anytime from the menu.</p>
        <p class="font-bangla mt-1 text-muted">চিন্তা করবেন না — মেনু থেকে যেকোনো সময় ভাষা পরিবর্তন করতে পারবেন।</p>
      </div>
    </div>
  </dialog>

  <!-- Install App Guide Modal (fallback when browser native prompt isn't triggered directly) -->
  <dialog id="install-dialog" class="dock-dialog w-full max-w-md rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-stone-900/40" aria-labelledby="install-dialog-title">
    <div class="flex items-center justify-between border-b border-line px-5 py-4">
      <div class="flex items-center gap-2.5">
        <img src="./icons/icon-192.png" alt="" class="h-8 w-8 rounded-lg border border-line" aria-hidden="true">
        <div>
          <h2 id="install-dialog-title" class="font-display text-base font-semibold tracking-tight">Install Vasha Dock</h2>
          <p class="text-xs text-muted">Offline-ready app on your home screen</p>
        </div>
      </div>
      <button type="button" id="install-dialog-close" class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-muted hover:text-ink" aria-label="Close install guide">
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
      </button>
    </div>
    <div class="space-y-4 p-5">
      <div id="install-dialog-native-wrap" hidden class="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5">
        <p class="text-xs font-medium text-ink">Your browser is ready to install Vasha Dock directly.</p>
        <button type="button" id="install-dialog-native-btn" class="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90">
          Install App Now
        </button>
      </div>
      <div id="install-dialog-steps" class="space-y-2.5 text-xs leading-relaxed text-muted"></div>
      <p class="rounded-lg border border-line bg-paper px-3 py-2 text-[11px] text-muted">
        All lessons, dictionary entries, and practice labs are cached locally for offline use once installed.
      </p>
    </div>
  </dialog>

  <!-- Celebration Particle Layer & Toast Notification -->
  <div id="dock-fx-layer" class="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true"></div>
  <div id="dock-toast" class="dock-toast" role="status" aria-live="polite"></div>

  <!-- Main Application Logic -->
  <script src="./app.js" defer></script>
</body>
</html>
