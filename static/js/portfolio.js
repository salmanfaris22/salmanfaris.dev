// ============================================
//  Salman Faris Portfolio — VS Code Interactions
//  Built with NexGo v2.2.1
//  Features: Custom cursor, interactive terminal,
//  localStorage persistence, file simulation, and more
// ============================================

(function () {
  'use strict';

  // ---- Helpers ----
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  // ---- Storage Keys ----
  var STORAGE_KEYS = {
    activeTab: 'portfolio_active_tab',
    sidebarOpen: 'portfolio_sidebar_open',
    terminalOpen: 'portfolio_terminal_open',
    cmdHistory: 'portfolio_cmd_history',
    createdFiles: 'portfolio_created_files'
  };

  // ---- Safe localStorage Wrapper ----
  function storageGet(key, fallback) {
    try {
      var val = localStorage.getItem(key);
      return val !== null ? JSON.parse(val) : fallback;
    } catch (e) { return fallback; }
  }

  function storageSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* quota exceeded */ }
  }

  // ---- Toast Notification ----
  var toastTimer;
  function showToast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2500);
  }

  // ============================================
  //  1. CUSTOM MOUSE CURSOR WITH GLOW TRAIL
  // ============================================

  var cursor = {
    dot: null,
    glow: null,
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    visible: false,
    hovering: false,
    rafId: null
  };

  function initCustomCursor() {
    // Only on non-touch devices
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) return;

    var container = $('.vscode-container');
    if (!container) return;

    // Create cursor elements
    cursor.dot = document.createElement('div');
    cursor.dot.className = 'custom-cursor-dot';
    document.body.appendChild(cursor.dot);

    cursor.glow = document.createElement('div');
    cursor.glow.className = 'custom-cursor-glow';
    document.body.appendChild(cursor.glow);

    // Inject cursor styles
    var style = document.createElement('style');
    style.textContent =
      '.vscode-container, .vscode-container * { cursor: none !important; }' +
      '.titlebar, .titlebar * { cursor: none !important; }' +
      '.statusbar, .statusbar * { cursor: none !important; }' +
      '.custom-cursor-dot {' +
      '  position: fixed; top: 0; left: 0; width: 8px; height: 8px;' +
      '  background: #569cd6; border-radius: 50%;' +
      '  pointer-events: none; z-index: 100000;' +
      '  transform: translate(-50%, -50%);' +
      '  transition: width 0.15s ease, height 0.15s ease, background 0.15s ease;' +
      '  opacity: 0; will-change: transform;' +
      '}' +
      '.custom-cursor-dot.visible { opacity: 1; }' +
      '.custom-cursor-dot.hover {' +
      '  width: 16px; height: 16px; background: #007acc;' +
      '  mix-blend-mode: screen;' +
      '}' +
      '.custom-cursor-glow {' +
      '  position: fixed; top: 0; left: 0; width: 32px; height: 32px;' +
      '  background: radial-gradient(circle, rgba(86,156,214,0.25) 0%, transparent 70%);' +
      '  border-radius: 50%; pointer-events: none; z-index: 99999;' +
      '  transform: translate(-50%, -50%);' +
      '  opacity: 0; will-change: transform;' +
      '}' +
      '.custom-cursor-glow.visible { opacity: 1; }' +
      '.custom-cursor-glow.hover {' +
      '  width: 48px; height: 48px;' +
      '  background: radial-gradient(circle, rgba(0,122,204,0.2) 0%, transparent 70%);' +
      '}';
    document.head.appendChild(style);

    // Track mouse position
    document.addEventListener('mousemove', function (e) {
      cursor.targetX = e.clientX;
      cursor.targetY = e.clientY;
      if (!cursor.visible) {
        cursor.visible = true;
        cursor.x = e.clientX;
        cursor.y = e.clientY;
        cursor.dot.classList.add('visible');
        cursor.glow.classList.add('visible');
      }
    });

    // Hover detection for clickable elements
    document.addEventListener('mouseover', function (e) {
      var el = e.target;
      var isClickable = el.tagName === 'BUTTON' || el.tagName === 'A' ||
        el.closest('button') || el.closest('a') ||
        el.classList.contains('editor-tab') || el.classList.contains('sidebar-file') ||
        el.classList.contains('menu-trigger') || el.classList.contains('menu-action') ||
        el.classList.contains('project-card') || el.classList.contains('skill-chip') ||
        el.classList.contains('activity-icon') || el.classList.contains('search-result-item') ||
        el.closest('.editor-tab') || el.closest('.sidebar-file') ||
        el.closest('.menu-action') || el.closest('.activity-icon');
      if (isClickable) {
        cursor.hovering = true;
        cursor.dot.classList.add('hover');
        cursor.glow.classList.add('hover');
      }
    });

    document.addEventListener('mouseout', function (e) {
      var el = e.target;
      var isClickable = el.tagName === 'BUTTON' || el.tagName === 'A' ||
        el.closest('button') || el.closest('a') ||
        el.classList.contains('editor-tab') || el.classList.contains('sidebar-file') ||
        el.classList.contains('menu-trigger') || el.classList.contains('menu-action') ||
        el.classList.contains('project-card') || el.classList.contains('skill-chip') ||
        el.classList.contains('activity-icon') || el.classList.contains('search-result-item') ||
        el.closest('.editor-tab') || el.closest('.sidebar-file') ||
        el.closest('.menu-action') || el.closest('.activity-icon');
      if (isClickable) {
        cursor.hovering = false;
        cursor.dot.classList.remove('hover');
        cursor.glow.classList.remove('hover');
      }
    });

    // Hide cursor when leaving window
    document.addEventListener('mouseleave', function () {
      cursor.visible = false;
      cursor.dot.classList.remove('visible');
      cursor.glow.classList.remove('visible');
    });
    document.addEventListener('mouseenter', function () {
      cursor.visible = true;
      cursor.dot.classList.add('visible');
      cursor.glow.classList.add('visible');
    });

    // Animation loop
    function animateCursor() {
      // Lerp for smooth follow
      var lerpDot = 0.18;
      var lerpGlow = 0.1;

      cursor.x += (cursor.targetX - cursor.x) * lerpDot;
      cursor.y += (cursor.targetY - cursor.y) * lerpDot;

      cursor.dot.style.left = cursor.x + 'px';
      cursor.dot.style.top = cursor.y + 'px';

      // Glow trails behind with even more lag
      var glowX = parseFloat(cursor.glow.style.left) || cursor.x;
      var glowY = parseFloat(cursor.glow.style.top) || cursor.y;
      glowX += (cursor.targetX - glowX) * lerpGlow;
      glowY += (cursor.targetY - glowY) * lerpGlow;
      cursor.glow.style.left = glowX + 'px';
      cursor.glow.style.top = glowY + 'px';

      cursor.rafId = requestAnimationFrame(animateCursor);
    }
    cursor.rafId = requestAnimationFrame(animateCursor);
  }

  // ============================================
  //  2. TAB SWITCHING
  // ============================================

  var langMap = {
    landing: 'HTML',
    about: 'Go',
    skills: 'JSON',
    projects: 'TypeScript React',
    experience: 'Markdown',
    contact: 'HTML'
  };

  function switchTab(tabId) {
    $$('.editor-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === tabId);
      t.setAttribute('aria-selected', t.dataset.tab === tabId ? 'true' : 'false');
    });
    $$('.sidebar-file[data-tab]').forEach(function (f) {
      f.classList.toggle('active', f.dataset.tab === tabId);
    });
    $$('.tab-panel').forEach(function (p) {
      p.classList.toggle('active', p.id === 'panel-' + tabId);
    });
    var panel = $('#panel-' + tabId);
    var bc = $('#breadcrumb-file');
    if (bc && panel) bc.textContent = panel.dataset.file || tabId;

    // Update status bar language
    var langEl = $('#statusbar-lang');
    if (langEl && langMap[tabId]) langEl.textContent = langMap[tabId];

    // Persist active tab
    storageSet(STORAGE_KEYS.activeTab, tabId);

    setTimeout(checkScrollAnimations, 100);
    closeMobileSidebar();
    closeAllMenus();
  }

  function initTabs() {
    $$('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        // Skip menu-action items that also have data-tab (handled in menu init)
        if (btn.classList.contains('menu-action')) return;
        e.preventDefault();
        if (btn.dataset.tab) switchTab(btn.dataset.tab);
      });
    });
  }

  // ============================================
  //  3. MENU DROPDOWNS
  // ============================================

  function closeAllMenus() {
    $$('.menu-item').forEach(function (m) { m.classList.remove('open'); });
  }

  var menuOpen = false;

  function initMenus() {
    $$('.menu-trigger').forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        e.stopPropagation();
        var item = trigger.parentElement;
        var isOpen = item.classList.contains('open');
        closeAllMenus();
        if (!isOpen) { item.classList.add('open'); menuOpen = true; }
        else { menuOpen = false; }
      });
      trigger.parentElement.addEventListener('mouseenter', function () {
        if (menuOpen) {
          closeAllMenus();
          trigger.parentElement.classList.add('open');
        }
      });
    });

    // Menu actions
    $$('.menu-action[data-action]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeAllMenus();
        menuOpen = false;
        handleAction(btn.dataset.action);
      });
    });

    // Menu items with data-tab (Go menu, View menu tab shortcuts)
    $$('.menu-action[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeAllMenus();
        menuOpen = false;
        if (btn.dataset.tab) switchTab(btn.dataset.tab);
      });
    });

    // Close menus on outside click
    document.addEventListener('click', function () { closeAllMenus(); menuOpen = false; });
  }

  function handleAction(action) {
    switch (action) {
      case 'toggle-sidebar':
        toggleSidebar();
        break;
      case 'toggle-terminal':
        toggleTerminal();
        break;
      case 'find':
        toggleSearch();
        break;
      case 'copy-email':
        copyToClipboard('salmanfariskalm@gmail.com');
        showToast('Email copied to clipboard!');
        break;
      case 'copy-phone':
        copyToClipboard('+99618219977');
        showToast('Phone copied to clipboard!');
        break;
      case 'toggle-fullscreen':
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
        break;
      case 'show-about':
        var modal = $('#about-modal');
        if (modal) modal.classList.add('open');
        break;
      case 'close-tab':
        showToast('All tabs are pinned');
        break;
      case 'save':
        showToast('All changes saved!');
        break;
      case 'save-as':
        showToast('File > Save As...');
        break;
      case 'new-file':
        startNewFileCreation();
        break;
      case 'open-file':
        showToast('Open file dialog');
        break;
      case 'open-folder':
        showToast('Open folder dialog');
        break;
      case 'download-cv':
        showToast('Resume download started');
        break;
      case 'find-replace':
        toggleSearch();
        break;
      case 'clear-terminal':
        terminalClear();
        break;
      case 'run-build':
        terminalRunCommand('go build -o portfolio ./...');
        setTimeout(function () {
          terminalAddOutput('[NexGo] Build completed successfully!', 't-success');
          terminalShowPrompt();
        }, 800);
        break;
      case 'run-task':
        terminalRunCommand('nexgo dev --port 3000');
        setTimeout(function () {
          terminalAddOutput('[NexGo] Dev server started on http://localhost:3000', 't-success');
          terminalShowPrompt();
        }, 600);
        break;
    }
  }

  function copyToClipboard(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  }

  // ============================================
  //  4. SIDEBAR TOGGLE (with persistence)
  // ============================================

  function toggleSidebar() {
    var sidebar = $('#sidebar');
    if (!sidebar) return;
    sidebar.classList.toggle('hidden');
    storageSet(STORAGE_KEYS.sidebarOpen, !sidebar.classList.contains('hidden'));
  }

  // ============================================
  //  5. TERMINAL PANEL (with persistence)
  // ============================================

  function toggleTerminal() {
    var panel = $('#terminal-panel');
    if (!panel) return;
    panel.classList.toggle('hidden');
    var isOpen = !panel.classList.contains('hidden');
    storageSet(STORAGE_KEYS.terminalOpen, isOpen);
    if (isOpen) {
      // Focus terminal input if it exists
      var input = $('#terminal-input');
      if (input) input.focus();
    }
  }

  // ============================================
  //  6. INTERACTIVE TERMINAL
  // ============================================

  var terminalState = {
    history: [],
    historyIndex: -1,
    currentInput: '',
    focused: false,
    initialized: false
  };

  // Neofetch ASCII output
  var neofetchOutput = [
    '<div class="t-output t-ascii">',
    ' ____        _                         _____          _',
    '/ ___|  __ _| |_ __ ___   __ _ _ __   |  ___|_ _ _ __(_)___',
    '\\___ \\ / _` | | \'_ ` _ \\ / _` | \'_ \\  | |_ / _` | \'__| / __|',
    ' ___) | (_| | | | | | | | (_| | | | | |  _| (_| | |  | \\__ \\',
    '|____/ \\__,_|_|_| |_| |_|\\__,_|_| |_| |_|  \\__,_|_|  |_|___/',
    '</div>',
    '<div class="t-output"><span class="t-info-label">OS:</span> NexGo v2.2.1</div>',
    '<div class="t-output"><span class="t-info-label">Role:</span> Full Stack Developer</div>',
    '<div class="t-output"><span class="t-info-label">Lang:</span> Go, TypeScript, Python</div>',
    '<div class="t-output"><span class="t-info-label">Stack:</span> Go + React + Docker + K8s + AWS</div>',
    '<div class="t-output"><span class="t-info-label">Email:</span> salmanfariskalm@gmail.com</div>',
    '<div class="t-output"><span class="t-info-label">Web:</span> salmanfaris.dev</div>'
  ];

  // Command definitions
  var terminalCommands = {
    '/help': function () {
      return [
        '<div class="t-output"><span class="t-info-label">Available Commands:</span></div>',
        '<div class="t-output">  <span class="t-success">/help</span>        — Show this help message</div>',
        '<div class="t-output">  <span class="t-success">/about</span>       — About Salman Faris</div>',
        '<div class="t-output">  <span class="t-success">/skills</span>      — List technical skills</div>',
        '<div class="t-output">  <span class="t-success">/projects</span>    — List featured projects</div>',
        '<div class="t-output">  <span class="t-success">/experience</span>  — Work experience timeline</div>',
        '<div class="t-output">  <span class="t-success">/contact</span>     — Contact information</div>',
        '<div class="t-output">  <span class="t-success">/clear</span>       — Clear terminal</div>',
        '<div class="t-output">  <span class="t-success">/goto &lt;tab&gt;</span>  — Switch to a tab (about, skills, projects, experience, contact)</div>',
        '<div class="t-output">  <span class="t-success">/theme</span>       — Show current theme info</div>',
        '<div class="t-output">  <span class="t-success">/neofetch</span>    — System info with ASCII art</div>'
      ];
    },
    '/about': function () {
      return [
        '<div class="t-output"><span class="t-info-label">Salman Faris</span></div>',
        '<div class="t-output">Full Stack Developer specializing in Go (Golang)</div>',
        '<div class="t-output">Building high-performance, scalable applications</div>',
        '<div class="t-output">with modern web technologies.</div>',
        '<div class="t-output">&nbsp;</div>',
        '<div class="t-output"><span class="t-info-label">Location:</span> India</div>',
        '<div class="t-output"><span class="t-info-label">Website:</span> salmanfaris.dev</div>',
        '<div class="t-output"><span class="t-info-label">Available:</span> <span class="t-success">Yes — Open to opportunities!</span></div>'
      ];
    },
    '/skills': function () {
      return [
        '<div class="t-output"><span class="t-info-label">Technical Skills:</span></div>',
        '<div class="t-output">&nbsp;</div>',
        '<div class="t-output"><span class="t-info-label">Backend:</span>    Go (Golang) | Node.js | Python | REST | GraphQL | gRPC</div>',
        '<div class="t-output"><span class="t-info-label">Frontend:</span>   React | TypeScript | Next.js | CSS/Tailwind | HTML5 | Vue.js</div>',
        '<div class="t-output"><span class="t-info-label">DevOps:</span>     Docker | Kubernetes | AWS | Git | CI/CD | Terraform</div>',
        '<div class="t-output"><span class="t-info-label">Databases:</span>  PostgreSQL | MongoDB | Redis | MySQL | Elasticsearch | SQLite</div>'
      ];
    },
    '/projects': function () {
      return [
        '<div class="t-output"><span class="t-info-label">Featured Projects:</span></div>',
        '<div class="t-output">&nbsp;</div>',
        '<div class="t-output">  <span class="t-success">1.</span> <span class="t-info-label">NexGo Framework</span>   — Next.js-inspired Go web framework (Go, HTTP, SSR, Islands)</div>',
        '<div class="t-output">  <span class="t-success">2.</span> <span class="t-info-label">GoAPI Gateway</span>     — High-performance API gateway (Go, gRPC, Redis, Docker)</div>',
        '<div class="t-output">  <span class="t-success">3.</span> <span class="t-info-label">DevDash</span>           — Real-time developer dashboard (Go, React, WebSocket, PostgreSQL)</div>',
        '<div class="t-output">  <span class="t-success">4.</span> <span class="t-info-label">AuthForge</span>         — Zero-dependency auth library (Go, JWT, OAuth2, Security)</div>',
        '<div class="t-output">  <span class="t-success">5.</span> <span class="t-info-label">CloudStore</span>        — Distributed file storage (Go, S3, Distributed, CLI)</div>',
        '<div class="t-output">  <span class="t-success">6.</span> <span class="t-info-label">LogStream</span>         — Real-time log aggregation (Go, Kafka, Elasticsearch, Grafana)</div>'
      ];
    },
    '/experience': function () {
      return [
        '<div class="t-output"><span class="t-info-label">Work Experience:</span></div>',
        '<div class="t-output">&nbsp;</div>',
        '<div class="t-output"><span class="t-success">2022 — Present</span>  <span class="t-info-label">Senior Full Stack Developer</span></div>',
        '<div class="t-output">                    Building scalable microservices architecture with Go</div>',
        '<div class="t-output">                    Leading team of 5 developers on core platform</div>',
        '<div class="t-output">&nbsp;</div>',
        '<div class="t-output"><span class="t-success">2020 — 2022</span>     <span class="t-info-label">Full Stack Developer</span></div>',
        '<div class="t-output">                    Built real-time data pipelines processing 1M+ events/day</div>',
        '<div class="t-output">                    Migrated monolith to microservices with Docker + K8s</div>',
        '<div class="t-output">&nbsp;</div>',
        '<div class="t-output"><span class="t-success">2019 — 2020</span>     <span class="t-info-label">Backend Developer</span></div>',
        '<div class="t-output">                    Developed RESTful APIs serving 100k+ daily users</div>',
        '<div class="t-output">                    Implemented CI/CD pipelines reducing deploy time by 70%</div>'
      ];
    },
    '/contact': function () {
      return [
        '<div class="t-output"><span class="t-info-label">Contact Information:</span></div>',
        '<div class="t-output">&nbsp;</div>',
        '<div class="t-output"><span class="t-info-label">Email:</span>    salmanfariskalm@gmail.com</div>',
        '<div class="t-output"><span class="t-info-label">Phone:</span>    +996 182 19977</div>',
        '<div class="t-output"><span class="t-info-label">Website:</span>  salmanfaris.dev</div>',
        '<div class="t-output"><span class="t-info-label">GitHub:</span>   github.com/salmanfaris22</div>',
        '<div class="t-output">&nbsp;</div>',
        '<div class="t-output"><span class="t-success">Tip:</span> Use /goto contact to open the contact tab</div>'
      ];
    },
    '/theme': function () {
      return [
        '<div class="t-output"><span class="t-info-label">Current Theme:</span></div>',
        '<div class="t-output">&nbsp;</div>',
        '<div class="t-output"><span class="t-info-label">Name:</span>     Dark+ (VS Code Default Dark)</div>',
        '<div class="t-output"><span class="t-info-label">Type:</span>     Dark</div>',
        '<div class="t-output"><span class="t-info-label">Font:</span>     JetBrains Mono, 14px</div>',
        '<div class="t-output"><span class="t-info-label">Engine:</span>   NexGo v2.2.1 (Go)</div>'
      ];
    },
    '/neofetch': function () {
      return neofetchOutput;
    },
    '/clear': function () {
      return null; // Special case handled in executeCommand
    }
  };

  // Build the prompt HTML
  function terminalPromptHTML() {
    return '<span class="t-prompt">salman@portfolio</span>' +
      '<span class="t-sep">:</span>' +
      '<span class="t-path">~/portfolio</span>' +
      '<span class="t-dollar">$</span> ';
  }

  // Build the input line HTML
  function terminalInputLineHTML(text) {
    var safeText = escapeHtml(text || '');
    return '<div class="t-line t-input-line" id="terminal-input-line">' +
      terminalPromptHTML() +
      '<span class="t-input-text" id="terminal-input">' + safeText + '</span>' +
      '<span class="t-cursor t-blink-cursor">_</span>' +
      '</div>';
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  // Execute a command in the terminal
  function terminalExecuteCommand(cmd) {
    var body = $('#terminal-body');
    if (!body) return;

    // Remove the input line
    var inputLine = $('#terminal-input-line');
    if (inputLine) inputLine.remove();

    // Show the command as executed
    var cmdLine = document.createElement('div');
    cmdLine.className = 't-line';
    cmdLine.innerHTML = terminalPromptHTML() + '<span class="t-text">' + escapeHtml(cmd) + '</span>';
    body.appendChild(cmdLine);

    // Add to history
    if (cmd.trim()) {
      terminalState.history.push(cmd);
      // Cap history at 100 entries
      if (terminalState.history.length > 100) {
        terminalState.history = terminalState.history.slice(-100);
      }
      storageSet(STORAGE_KEYS.cmdHistory, terminalState.history);
    }
    terminalState.historyIndex = -1;
    terminalState.currentInput = '';

    var trimmed = cmd.trim().toLowerCase();

    // Handle /clear
    if (trimmed === '/clear') {
      terminalClear();
      return;
    }

    // Handle /goto
    if (trimmed.indexOf('/goto') === 0) {
      var parts = trimmed.split(/\s+/);
      var tabName = parts[1];
      var validTabs = ['about', 'skills', 'projects', 'experience', 'contact'];
      if (tabName && validTabs.indexOf(tabName) !== -1) {
        terminalAddOutput('Switching to ' + tabName + '...', 't-success');
        terminalShowPrompt();
        setTimeout(function () { switchTab(tabName); }, 300);
      } else {
        terminalAddOutput('Usage: /goto <tab>', null);
        terminalAddOutput('Valid tabs: about, skills, projects, experience, contact', null);
        terminalShowPrompt();
      }
      return;
    }

    // Look up command
    var handler = terminalCommands[trimmed];
    if (handler) {
      var output = handler();
      if (output && output.length) {
        output.forEach(function (line) {
          var div = document.createElement('div');
          // Lines already contain full HTML wrapping
          if (line.indexOf('<div') === 0) {
            // It's a pre-wrapped div, insert as raw HTML
            var wrapper = document.createElement('div');
            wrapper.innerHTML = line;
            if (wrapper.firstChild) body.appendChild(wrapper.firstChild);
          } else {
            div.className = 't-output';
            div.textContent = line;
            body.appendChild(div);
          }
        });
      }
      terminalShowPrompt();
      return;
    }

    // Unknown command
    if (trimmed) {
      terminalAddOutput('Command not found. Type /help for available commands.', null);
    }
    terminalShowPrompt();
  }

  // Run a command programmatically (from menu actions)
  function terminalRunCommand(cmd) {
    var body = $('#terminal-body');
    if (!body) return;

    // Remove input line
    var inputLine = $('#terminal-input-line');
    if (inputLine) inputLine.remove();

    // Add command line
    var cmdLine = document.createElement('div');
    cmdLine.className = 't-line';
    cmdLine.innerHTML = terminalPromptHTML() + '<span class="t-text">' + escapeHtml(cmd) + '</span>';
    body.appendChild(cmdLine);
    terminalScrollToBottom();
  }

  // Add output to terminal
  function terminalAddOutput(text, cls) {
    var body = $('#terminal-body');
    if (!body) return;
    var out = document.createElement('div');
    out.className = 't-output';
    if (cls) {
      out.innerHTML = '<span class="' + cls + '">' + escapeHtml(text) + '</span>';
    } else {
      out.textContent = text;
    }
    body.appendChild(out);
    terminalScrollToBottom();
  }

  // Show prompt (input line) at bottom
  function terminalShowPrompt() {
    var body = $('#terminal-body');
    if (!body) return;
    // Remove any existing input line
    var existing = $('#terminal-input-line');
    if (existing) existing.remove();
    var wrapper = document.createElement('div');
    wrapper.innerHTML = terminalInputLineHTML('');
    if (wrapper.firstChild) body.appendChild(wrapper.firstChild);
    terminalScrollToBottom();
  }

  // Clear terminal
  function terminalClear() {
    var body = $('#terminal-body');
    if (!body) return;
    body.innerHTML = '';
    terminalShowPrompt();
  }

  // Scroll terminal to bottom
  function terminalScrollToBottom() {
    var body = $('#terminal-body');
    if (body) body.scrollTop = body.scrollHeight;
  }

  // Update the input text display
  function terminalUpdateInput() {
    var inputEl = $('#terminal-input');
    if (inputEl) {
      inputEl.textContent = terminalState.currentInput;
    }
    terminalScrollToBottom();
  }

  // Initialize interactive terminal
  function initInteractiveTerminal() {
    var body = $('#terminal-body');
    if (!body) return;

    // Load command history from localStorage
    terminalState.history = storageGet(STORAGE_KEYS.cmdHistory, []);

    // Remove the old auto-typing line and replace with interactive prompt
    var oldTypingLine = body.querySelector('.t-line:last-child');
    if (oldTypingLine) {
      var typingCmd = oldTypingLine.querySelector('#terminal-typing-cmd');
      if (typingCmd) {
        oldTypingLine.remove();
      }
    }

    // Add interactive input line
    terminalShowPrompt();
    terminalState.initialized = true;

    // Click to focus terminal
    body.addEventListener('click', function () {
      terminalState.focused = true;
      body.classList.add('terminal-focused');
      // Ensure cursor is blinking
      var cur = body.querySelector('.t-blink-cursor');
      if (cur) cur.classList.add('t-blink-cursor');
    });

    // Keyboard input handling (on document level, check if terminal focused)
    document.addEventListener('keydown', function (e) {
      if (!terminalState.focused) return;
      if (!terminalState.initialized) return;

      // Don't capture if search panel is open or modal is open
      var search = $('#search-panel');
      if (search && search.classList.contains('open')) return;
      var modal = $('#about-modal');
      if (modal && modal.classList.contains('open')) return;
      // Don't capture if new-file input is active
      var newFileInput = $('#new-file-input');
      if (newFileInput && document.activeElement === newFileInput) return;

      var key = e.key;

      // Enter: execute command
      if (key === 'Enter') {
        e.preventDefault();
        var cmd = terminalState.currentInput;
        terminalState.currentInput = '';
        terminalExecuteCommand(cmd);
        return;
      }

      // Backspace
      if (key === 'Backspace') {
        e.preventDefault();
        terminalState.currentInput = terminalState.currentInput.slice(0, -1);
        terminalUpdateInput();
        return;
      }

      // Arrow Up: previous command from history
      if (key === 'ArrowUp') {
        e.preventDefault();
        if (terminalState.history.length === 0) return;
        if (terminalState.historyIndex === -1) {
          terminalState.historyIndex = terminalState.history.length - 1;
        } else if (terminalState.historyIndex > 0) {
          terminalState.historyIndex--;
        }
        terminalState.currentInput = terminalState.history[terminalState.historyIndex] || '';
        terminalUpdateInput();
        return;
      }

      // Arrow Down: next command from history
      if (key === 'ArrowDown') {
        e.preventDefault();
        if (terminalState.historyIndex === -1) return;
        if (terminalState.historyIndex < terminalState.history.length - 1) {
          terminalState.historyIndex++;
          terminalState.currentInput = terminalState.history[terminalState.historyIndex] || '';
        } else {
          terminalState.historyIndex = -1;
          terminalState.currentInput = '';
        }
        terminalUpdateInput();
        return;
      }

      // Tab key: auto-complete command names
      if (key === 'Tab') {
        e.preventDefault();
        var partial = terminalState.currentInput.trim().toLowerCase();
        if (partial.charAt(0) === '/') {
          var matches = Object.keys(terminalCommands).filter(function (c) {
            return c.indexOf(partial) === 0;
          });
          if (partial.indexOf('/goto') === 0) {
            matches.push('/goto');
          }
          if (matches.length === 1) {
            terminalState.currentInput = matches[0];
            terminalUpdateInput();
          }
        }
        return;
      }

      // Escape: unfocus terminal
      if (key === 'Escape') {
        terminalState.focused = false;
        body.classList.remove('terminal-focused');
        return;
      }

      // Ctrl+C: cancel current input
      if (key === 'c' && e.ctrlKey) {
        e.preventDefault();
        // Show current input with ^C
        var inputLine = $('#terminal-input-line');
        if (inputLine) {
          inputLine.remove();
          var cancelLine = document.createElement('div');
          cancelLine.className = 't-line';
          cancelLine.innerHTML = terminalPromptHTML() +
            '<span class="t-text">' + escapeHtml(terminalState.currentInput) + '^C</span>';
          body.appendChild(cancelLine);
        }
        terminalState.currentInput = '';
        terminalState.historyIndex = -1;
        terminalShowPrompt();
        return;
      }

      // Ctrl+L: clear
      if (key === 'l' && e.ctrlKey) {
        e.preventDefault();
        terminalClear();
        return;
      }

      // Ignore other control/meta keys
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (key.length > 1) return; // Ignore function keys, arrows, etc.

      // Type character
      e.preventDefault();
      terminalState.currentInput += key;
      terminalUpdateInput();
    });

    // Unfocus terminal when clicking outside
    document.addEventListener('click', function (e) {
      var termPanel = $('#terminal-panel');
      if (termPanel && !termPanel.contains(e.target)) {
        terminalState.focused = false;
        if (body) body.classList.remove('terminal-focused');
      }
    });

    // Inject blink cursor styles
    var style = document.createElement('style');
    style.textContent =
      '@keyframes termBlink { 0%,49% { opacity: 1; } 50%,100% { opacity: 0; } }' +
      '.t-blink-cursor { animation: termBlink 1s step-end infinite; }' +
      '.terminal-focused .t-blink-cursor { color: #569cd6; }';
    document.head.appendChild(style);
  }

  // ============================================
  //  7. NEW FILE / SAVE SIMULATION
  // ============================================

  var createdFiles = [];

  // Icon class mapping by extension
  function getFileIconClass(filename) {
    var ext = filename.split('.').pop().toLowerCase();
    var map = {
      go: 'go', js: 'js', ts: 'ts', tsx: 'ts',
      json: 'json', html: 'html', css: 'css',
      md: 'md', py: 'py', yaml: 'yaml', yml: 'yaml',
      sh: 'sh', sql: 'sql', xml: 'html', txt: 'txt'
    };
    return map[ext] || 'txt';
  }

  function addFileToSidebar(filename) {
    var filesContainer = $('#portfolio-files');
    if (!filesContainer) return;

    // Check if already exists
    var existing = filesContainer.querySelector('[data-created-file="' + filename + '"]');
    if (existing) return;

    var btn = document.createElement('button');
    btn.className = 'sidebar-file';
    btn.setAttribute('data-created-file', filename);
    btn.innerHTML = '<span class="file-icon ' + getFileIconClass(filename) + '"></span> ' + escapeHtml(filename);

    // Click opens a toast (no real panel to display)
    btn.addEventListener('click', function () {
      showToast('Opened ' + filename);
    });

    filesContainer.appendChild(btn);
  }

  function loadCreatedFiles() {
    createdFiles = storageGet(STORAGE_KEYS.createdFiles, []);
    createdFiles.forEach(function (f) {
      addFileToSidebar(f);
    });
  }

  function startNewFileCreation() {
    var filesContainer = $('#portfolio-files');
    if (!filesContainer) return;

    // Check if input already exists
    if ($('#new-file-input')) return;

    // Unfocus terminal
    terminalState.focused = false;
    var body = $('#terminal-body');
    if (body) body.classList.remove('terminal-focused');

    // Create inline input
    var inputWrap = document.createElement('div');
    inputWrap.className = 'sidebar-file new-file-input-wrap';
    inputWrap.innerHTML = '<span class="file-icon txt"></span>' +
      '<input type="text" id="new-file-input" class="new-file-input" placeholder="filename.go" autocomplete="off">';
    filesContainer.appendChild(inputWrap);

    // Inject new-file input styles if not already
    if (!$('#new-file-styles')) {
      var style = document.createElement('style');
      style.id = 'new-file-styles';
      style.textContent =
        '.new-file-input-wrap { display: flex; align-items: center; padding: 2px 8px 2px 16px; }' +
        '.new-file-input {' +
        '  background: var(--input-bg, #3c3c3c); color: var(--text, #cccccc);' +
        '  border: 1px solid var(--accent, #007acc); outline: none;' +
        '  font-family: inherit; font-size: 12px; padding: 2px 6px;' +
        '  width: 100%; border-radius: 2px;' +
        '}';
      document.head.appendChild(style);
    }

    var input = $('#new-file-input');
    if (input) {
      input.focus();

      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          var name = input.value.trim();
          if (name) {
            // Remove the input wrap
            inputWrap.remove();
            // Add file
            createdFiles.push(name);
            storageSet(STORAGE_KEYS.createdFiles, createdFiles);
            addFileToSidebar(name);
            showToast('Created ' + name);
          } else {
            inputWrap.remove();
          }
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          inputWrap.remove();
        }
      });

      input.addEventListener('blur', function () {
        // Small delay so Enter can fire first
        setTimeout(function () {
          if (inputWrap.parentNode) inputWrap.remove();
        }, 150);
      });
    }
  }

  // ============================================
  //  8. SEARCH PANEL
  // ============================================

  function toggleSearch() {
    var panel = $('#search-panel');
    if (!panel) return;
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) {
      // Unfocus terminal
      terminalState.focused = false;
      var body = $('#terminal-body');
      if (body) body.classList.remove('terminal-focused');

      var input = $('#search-input');
      if (input) { input.value = ''; input.focus(); }
      updateSearchResults('');
    }
  }

  function initSearch() {
    var input = $('#search-input');
    var close = $('#search-close');
    if (input) {
      input.addEventListener('input', function () { updateSearchResults(input.value); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') toggleSearch();
        if (e.key === 'Enter') {
          var active = $('.search-result-item.active') || $('.search-result-item');
          if (active && active.dataset.tab) { switchTab(active.dataset.tab); toggleSearch(); }
        }
        // Arrow down/up through results
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          var items = $$('.search-result-item');
          if (!items.length) return;
          var current = -1;
          items.forEach(function (item, i) { if (item.classList.contains('active')) current = i; });
          items.forEach(function (item) { item.classList.remove('active'); });
          if (e.key === 'ArrowDown') {
            current = (current + 1) % items.length;
          } else {
            current = current <= 0 ? items.length - 1 : current - 1;
          }
          items[current].classList.add('active');
        }
      });
    }
    if (close) close.addEventListener('click', toggleSearch);
  }

  var searchData = [
    { tab: 'landing', label: 'index.html', desc: 'Home / Landing Page', icon: '<>' },
    { tab: 'about', label: 'About.go', desc: 'Introduction & Bio', icon: 'GO' },
    { tab: 'skills', label: 'Skills.json', desc: 'Technical Skills', icon: '{}' },
    { tab: 'projects', label: 'Projects.tsx', desc: 'Featured Projects', icon: 'TS' },
    { tab: 'experience', label: 'Experience.md', desc: 'Work History', icon: 'MD' },
    { tab: 'contact', label: 'Contact.html', desc: 'Get in Touch', icon: '<>' }
  ];

  function updateSearchResults(query) {
    var results = $('#search-results');
    if (!results) return;
    var q = query.toLowerCase();
    var filtered = searchData.filter(function (d) {
      return !q || d.label.toLowerCase().indexOf(q) !== -1 || d.desc.toLowerCase().indexOf(q) !== -1;
    });
    results.innerHTML = filtered.map(function (d, i) {
      return '<button class="search-result-item' + (i === 0 ? ' active' : '') + '" data-tab="' + d.tab + '">' +
        '<span class="search-result-icon">' + d.icon + '</span>' +
        '<span>' + d.label + ' <span style="color:var(--text-dimmed);margin-left:8px;">' + d.desc + '</span></span>' +
        '</button>';
    }).join('');
    // Click handlers
    results.querySelectorAll('.search-result-item').forEach(function (item) {
      item.addEventListener('click', function () {
        if (item.dataset.tab) { switchTab(item.dataset.tab); toggleSearch(); }
      });
    });
  }

  // ============================================
  //  9. MODAL
  // ============================================

  function initModal() {
    var close = $('#modal-close');
    var modal = $('#about-modal');
    if (close && modal) {
      close.addEventListener('click', function () { modal.classList.remove('open'); });
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('open'); });
    }
  }

  // ============================================
  //  10. MOBILE SIDEBAR
  // ============================================

  function closeMobileSidebar() {
    var sidebar = $('.sidebar');
    var overlay = $('.sidebar-overlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('active');
  }

  function initMobileSidebar() {
    var toggle = $('.mobile-sidebar-toggle');
    var sidebar = $('.sidebar');
    if (!toggle || !sidebar) return;
    var overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);
    toggle.addEventListener('click', function () {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('active');
    });
    overlay.addEventListener('click', closeMobileSidebar);
  }

  // ============================================
  //  11. SIDEBAR COLLAPSE
  // ============================================

  function initSidebarCollapse() {
    $$('.sidebar-section-title').forEach(function (title) {
      title.addEventListener('click', function () {
        var target = title.dataset.collapse;
        var files = document.getElementById(target + '-files');
        var chevron = title.querySelector('.chevron');
        if (files) {
          var isOpen = files.style.display !== 'none';
          files.style.display = isOpen ? 'none' : 'flex';
          if (chevron) chevron.classList.toggle('open', !isOpen);
        }
      });
    });
  }

  // ============================================
  //  12. SCROLL ANIMATIONS
  // ============================================

  function initScrollAnimations() {
    if (!('IntersectionObserver' in window)) {
      $$('.animate-on-scroll').forEach(function (el) { el.classList.add('visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    $$('.animate-on-scroll').forEach(function (el) { observer.observe(el); });
  }

  function checkScrollAnimations() {
    var elements = $$('.animate-on-scroll:not(.visible)');
    if (!('IntersectionObserver' in window)) {
      elements.forEach(function (el) { el.classList.add('visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    elements.forEach(function (el) { observer.observe(el); });
  }

  // ============================================
  //  13. COUNTER ANIMATION
  // ============================================

  function initCounterAnimation() {
    var counters = $$('.stat-number[data-count]');
    if (!counters.length) return;
    function animateCounter(el) {
      var target = parseInt(el.dataset.count, 10);
      var duration = 1500;
      var startTime = null;
      function step(ts) {
        if (!startTime) startTime = ts;
        var progress = Math.min((ts - startTime) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(eased * target);
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = target;
      }
      requestAnimationFrame(step);
    }
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { animateCounter(e.target); obs.unobserve(e.target); }
        });
      }, { threshold: 0.5 });
      counters.forEach(function (c) { obs.observe(c); });
    } else {
      counters.forEach(animateCounter);
    }
  }

  // ============================================
  //  14. HERO TYPING EFFECT (multi-string)
  // ============================================

  function initHeroTyping() {
    var el = $('#hero-typing');
    if (!el) return;
    var titles = [
      'Full Stack Developer',
      'Go (Golang) Specialist',
      'System Architect',
      'Open Source Contributor',
      'Backend Engineer'
    ];
    var ti = 0, ci = 0, deleting = false;
    function type() {
      var current = titles[ti];
      if (!deleting) {
        el.textContent = current.substring(0, ci + 1);
        ci++;
        if (ci === current.length) {
          setTimeout(function () { deleting = true; type(); }, 2000);
          return;
        }
        setTimeout(type, 70 + Math.random() * 30);
      } else {
        el.textContent = current.substring(0, ci - 1);
        ci--;
        if (ci === 0) {
          deleting = false;
          ti = (ti + 1) % titles.length;
          setTimeout(type, 400);
          return;
        }
        setTimeout(type, 35);
      }
    }
    setTimeout(type, 600);
  }

  // ============================================
  //  15. CONTACT TERMINAL TYPING
  // ============================================

  function initTerminalTyping() {
    var el = $('.terminal-typing');
    if (!el) return;
    var cmds = [
      'go build -o portfolio ./...',
      'docker push salmanfaris/app:latest',
      'kubectl apply -f deploy.yaml',
      'echo "Ready to collaborate!"'
    ];
    var ci2 = 0, ch2 = 0, del2 = false;
    function t2() {
      var cur = cmds[ci2];
      if (!del2) {
        el.textContent = cur.substring(0, ch2 + 1);
        ch2++;
        if (ch2 === cur.length) { setTimeout(function () { del2 = true; t2(); }, 2000); return; }
        setTimeout(t2, 60 + Math.random() * 40);
      } else {
        el.textContent = cur.substring(0, ch2 - 1);
        ch2--;
        if (ch2 === 0) { del2 = false; ci2 = (ci2 + 1) % cmds.length; setTimeout(t2, 500); return; }
        setTimeout(t2, 30);
      }
    }
    setTimeout(t2, 1000);
  }

  // ============================================
  //  16. SKILL CHIP LEVELS
  // ============================================

  function initSkillLevels() {
    $$('.skill-chip[data-level]').forEach(function (c) {
      c.style.setProperty('--level', c.dataset.level);
    });
  }

  // ============================================
  //  17. ACTIVITY BAR
  // ============================================

  function initActivityBar() {
    $$('.activity-icon[data-section]').forEach(function (icon) {
      icon.addEventListener('click', function () {
        $$('.activity-icon').forEach(function (i) { i.classList.remove('active'); });
        icon.classList.add('active');
      });
    });
    // Search icon in activity bar
    $$('.activity-icon[data-action]').forEach(function (icon) {
      icon.addEventListener('click', function () {
        handleAction(icon.dataset.action);
      });
    });
  }

  // ============================================
  //  18. TERMINAL PANEL ACTIONS
  // ============================================

  function initTerminalPanel() {
    $$('.terminal-panel-btn[data-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        handleAction(btn.dataset.action);
      });
    });
  }

  // ============================================
  //  19. KEYBOARD SHORTCUTS
  // ============================================

  function initKeyboardShortcuts() {
    document.addEventListener('keydown', function (e) {
      // If terminal is focused, let terminal handle most keys
      if (terminalState.focused && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Don't intercept terminal typing
        if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter' ||
            e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Tab') {
          return;
        }
      }

      // Ctrl+` — Toggle Terminal
      if (e.key === '`' && e.ctrlKey) { e.preventDefault(); toggleTerminal(); }
      // Ctrl+B — Toggle Sidebar
      if (e.key === 'b' && e.ctrlKey) { e.preventDefault(); toggleSidebar(); }
      // Ctrl+F or Ctrl+P — Search
      if ((e.key === 'f' || e.key === 'p') && e.ctrlKey) { e.preventDefault(); toggleSearch(); }
      // Ctrl+S — Save
      if (e.key === 's' && e.ctrlKey) { e.preventDefault(); showToast('All changes saved!'); }
      // Ctrl+N — New File
      if (e.key === 'n' && e.ctrlKey) { e.preventDefault(); startNewFileCreation(); }
      // Escape — Close search/modal, unfocus terminal
      if (e.key === 'Escape') {
        var search = $('#search-panel');
        if (search && search.classList.contains('open')) { toggleSearch(); return; }
        var modal = $('#about-modal');
        if (modal && modal.classList.contains('open')) { modal.classList.remove('open'); return; }
        if (terminalState.focused) {
          terminalState.focused = false;
          var body = $('#terminal-body');
          if (body) body.classList.remove('terminal-focused');
        }
      }
      // Number keys 1–5 to switch tabs (only when no input focused)
      if (!e.ctrlKey && !e.altKey && !e.metaKey && !terminalState.focused) {
        var tabs = ['about', 'skills', 'projects', 'experience', 'contact'];
        var num = parseInt(e.key, 10);
        if (num >= 1 && num <= 5 && !isInputFocused()) {
          switchTab(tabs[num - 1]);
        }
      }
    });
  }

  function isInputFocused() {
    var el = document.activeElement;
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  }

  // ============================================
  //  20. SCROLLING FIX
  // ============================================

  function initScrollFix() {
    // Ensure editor content area scrolls properly
    var style = document.createElement('style');
    style.textContent =
      '.editor-content { overflow-y: auto; overflow-x: hidden; flex: 1; }' +
      '.tab-panel { overflow-y: auto; overflow-x: hidden; }' +
      '.tab-panel.active { overflow-y: auto; }' +
      '.code-editor { overflow-y: auto; overflow-x: auto; max-height: none; }' +
      '.editor-area { overflow-y: auto; overflow-x: hidden; display: flex; flex-direction: column; }' +
      '.editor-wrapper { overflow: hidden; display: flex; flex-direction: column; flex: 1; min-height: 0; }' +
      '#terminal-body { overflow-y: auto; overflow-x: hidden; max-height: 100%; }';
    document.head.appendChild(style);
  }

  // ============================================
  //  21. LOCALSTORAGE PERSISTENCE (restore)
  // ============================================

  function restoreState() {
    // Restore active tab
    var savedTab = storageGet(STORAGE_KEYS.activeTab, null);
    if (savedTab) {
      var validTabs = ['about', 'skills', 'projects', 'experience', 'contact'];
      if (validTabs.indexOf(savedTab) !== -1) {
        switchTab(savedTab);
      }
    }

    // Restore sidebar state
    var sidebarOpen = storageGet(STORAGE_KEYS.sidebarOpen, true);
    var sidebar = $('#sidebar');
    if (sidebar) {
      if (sidebarOpen) {
        sidebar.classList.remove('hidden');
      } else {
        sidebar.classList.add('hidden');
      }
    }

    // Restore terminal state
    var termOpen = storageGet(STORAGE_KEYS.terminalOpen, true);
    var termPanel = $('#terminal-panel');
    if (termPanel) {
      if (termOpen) {
        termPanel.classList.remove('hidden');
      } else {
        termPanel.classList.add('hidden');
      }
    }

    // Load created files
    loadCreatedFiles();
  }

  // ============================================
  //  22. STATUS BAR LINE/COL TRACKER
  // ============================================

  function initStatusBarTracker() {
    var lineEl = $('#statusbar-line');
    if (!lineEl) return;

    // Update on mouse movement in editor
    var editorArea = $('.editor-area');
    if (!editorArea) return;

    editorArea.addEventListener('click', function (e) {
      // Find closest code-line
      var codeLine = e.target.closest('.code-line');
      if (codeLine) {
        var parent = codeLine.parentElement;
        var lines = parent ? Array.prototype.slice.call(parent.querySelectorAll('.code-line')) : [];
        var lineNum = lines.indexOf(codeLine) + 1;
        if (lineNum > 0) {
          lineEl.textContent = 'Ln ' + lineNum + ', Col 1';
        }
      }
    });
  }

  // ============================================
  //  INIT — Wire everything up
  // ============================================

  function init() {
    // Core UI
    initTabs();
    initMenus();
    initSearch();
    initModal();
    initMobileSidebar();
    initSidebarCollapse();

    // Animations & Effects
    initScrollAnimations();
    initCounterAnimation();
    initHeroTyping();
    initTerminalTyping();
    initSkillLevels();

    // Activity bar & terminal panel buttons
    initActivityBar();
    initTerminalPanel();

    // Keyboard shortcuts
    initKeyboardShortcuts();

    // Interactive terminal (replaces old auto-typing terminal)
    initInteractiveTerminal();

    // Custom cursor disabled per user request
    // initCustomCursor();

    // Scrolling fix
    initScrollFix();

    // Status bar tracker
    initStatusBarTracker();

    // Restore persisted state (must be last so DOM is ready)
    restoreState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
