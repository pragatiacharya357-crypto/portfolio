/* ============================================================
   PRAGATI ACHARYA — PORTFOLIO JAVASCRIPT (UPGRADED)
   Sections:
   1.  System Loader
   2.  Custom Morphing Cursor
   3.  Circular Theme Transition Canvas
   4.  Interactive CLI Developer Terminal
   5.  Projects Filter & Detailed Modals
   6.  Timeline Achievements Accordion
   7.  CS Riddle & Matrix digital rain Easter Egg
   8.  Toast Alert & Copy-to-Clipboard
   9.  Scroll Reveal & Skill Meters
   10. Contact Validation & Submission
============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ==========================================================
     1. LOADER
     Hides the loading screen.
  ========================================================== */
  const loader = document.getElementById('loader');
  setTimeout(() => {
    loader.classList.add('hidden');
    document.body.classList.add('loaded');
  }, 1800);


  /* ==========================================================
     2. CUSTOM MORPHING CURSOR
     Smooth cursor tracking that morphs based on hovered elements.
  ========================================================== */
  const cursor = document.getElementById('cursor');
  const cursorFollower = document.getElementById('cursorFollower');
  let mouseX = 0, mouseY = 0;
  let followerX = 0, followerY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    
    cursor.style.left = mouseX + 'px';
    cursor.style.top = mouseY + 'px';
  });

  // Smooth lagging animation for cursor follower
  function animateFollower() {
    let dx = mouseX - followerX;
    let dy = mouseY - followerY;
    
    followerX += dx * 0.15;
    followerY += dy * 0.15;
    
    cursorFollower.style.left = followerX + 'px';
    cursorFollower.style.top = followerY + 'px';
    
    requestAnimationFrame(animateFollower);
  }
  animateFollower();

  // Morph cursor states based on hovered elements
  function setupCursorListeners() {
    const linkHoverTargets = document.querySelectorAll('a, .nav-logo, .theme-toggle, .hamburger, .social-card, .filter-tab');
    linkHoverTargets.forEach(el => {
      el.addEventListener('mouseenter', () => {
        document.body.className = document.body.className.replace(/\bcursor-hover-\S+/g, '');
        document.body.classList.add('cursor-hover-link');
      });
      el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover-link'));
    });

    const clickHoverTargets = document.querySelectorAll('.quiz-option, .timeline-content, .btn-primary');
    clickHoverTargets.forEach(el => {
      el.addEventListener('mouseenter', () => {
        document.body.className = document.body.className.replace(/\bcursor-hover-\S+/g, '');
        document.body.classList.add('cursor-hover-click');
      });
      el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover-click'));
    });

    const viewHoverTargets = document.querySelectorAll('.project-card, .view-details-btn');
    viewHoverTargets.forEach(el => {
      el.addEventListener('mouseenter', () => {
        document.body.className = document.body.className.replace(/\bcursor-hover-\S+/g, '');
        document.body.classList.add('cursor-hover-view');
      });
      el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover-view'));
    });

    const inputHoverTargets = document.querySelectorAll('input, textarea');
    inputHoverTargets.forEach(el => {
      el.addEventListener('mouseenter', () => {
        document.body.className = document.body.className.replace(/\bcursor-hover-\S+/g, '');
        document.body.classList.add('cursor-hover-input');
      });
      el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover-input'));
    });
  }
  setupCursorListeners();


  /* ==========================================================
     3. CIRCULAR THEME TRANSITION CANVAS
     A highly visual expanding circular canvas wave when theme toggles.
  ========================================================== */
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const transitionCanvas = document.getElementById('theme-transition-canvas');
  const tCtx = transitionCanvas.getContext('2d');
  
  transitionCanvas.width = window.innerWidth;
  transitionCanvas.height = window.innerHeight;

  window.addEventListener('resize', () => {
    transitionCanvas.width = window.innerWidth;
    transitionCanvas.height = window.innerHeight;
  });

  themeToggle.addEventListener('click', (e) => {
    // Get center coordinates of the toggle button click
    const rect = themeToggle.getBoundingClientRect();
    const startX = rect.left + rect.width / 2;
    const startY = rect.top + rect.height / 2;
    
    // Calculate maximum radius required to cover the screen
    const maxRadius = Math.sqrt(
      Math.pow(Math.max(startX, window.innerWidth - startX), 2) +
      Math.pow(Math.max(startY, window.innerHeight - startY), 2)
    );
    
    let currentRadius = 0;
    const isDark = !document.body.classList.contains('light-theme');
    const color = isDark ? '#ffffff' : '#07070a'; // color wave based on target theme

    function drawWave() {
      tCtx.beginPath();
      tCtx.arc(startX, startY, currentRadius, 0, Math.PI * 2);
      tCtx.fillStyle = color;
      tCtx.fill();
      
      currentRadius += maxRadius * 0.08; // Wave expansion speed
      
      if (currentRadius < maxRadius * 1.1) {
        requestAnimationFrame(drawWave);
      } else {
        // Toggle theme values when full screen covered
        document.body.classList.toggle('light-theme');
        const nowLight = document.body.classList.contains('light-theme');
        themeIcon.className = nowLight ? 'ri-sun-line' : 'ri-moon-line';
        localStorage.setItem('theme', nowLight ? 'light' : 'dark');
        
        // Reverse wave contraction
        let contractRadius = maxRadius;
        function contractWave() {
          tCtx.clearRect(0, 0, transitionCanvas.width, transitionCanvas.height);
          tCtx.beginPath();
          tCtx.arc(startX, startY, contractRadius, 0, Math.PI * 2);
          tCtx.fillStyle = color;
          tCtx.fill();
          
          contractRadius -= maxRadius * 0.06;
          
          if (contractRadius > 0) {
            requestAnimationFrame(contractWave);
          } else {
            tCtx.clearRect(0, 0, transitionCanvas.width, transitionCanvas.height);
          }
        }
        contractWave();
      }
    }
    drawWave();
  });

  // Restore Theme on load
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
    themeIcon.className = 'ri-sun-line';
  }


  /* ==========================================================
     4. INTERACTIVE CLI DEVELOPER TERMINAL
     Retro shell console responding to visitor keyboard inputs.
  ========================================================== */
  const terminalInput = document.getElementById('terminalInput');
  const terminalOutput = document.getElementById('terminalOutput');
  const terminalBody = document.getElementById('terminalBody');
  const terminalCliCursor = document.getElementById('terminalCliCursor');

  // Command History
  const cmdHistory = [];
  let historyIndex = -1;

  // CLI commands dictionary
  const commands = {
    help: 'Available commands:\n  <span class="t-cyan">about</span>       - Show overview details\n  <span class="t-cyan">skills</span>      - Print technical skills progress bar\n  <span class="t-cyan">projects</span>    - List portfolio builds\n  <span class="t-cyan">hackathons</span>  - Display hackathons history\n  <span class="t-cyan">python pragati.py</span> - Run profile check script\n  <span class="t-cyan">contact</span>     - Display reach links\n  <span class="t-cyan">quiz</span>        - Start riddle logic game\n  <span class="t-cyan">clear</span>       - Clear shell console lines',
    
    about: '<span class="t-purple">Pragati Acharya</span> - First-year Computer Science Engineering Student\nSchool: Global Institute of Technology, Jaipur\nSGPA: <span class="t-yellow">9.98</span> (Sem 1 Rank #1)\nTopped school CBSE Class 12 CS with <span class="t-yellow">99/100</span> marks.\nSpecialization: UI/UX frontends & automated Python scripts.',
    
    skills: 'Technical Skills Profile:\n  <span class="t-purple">HTML5 / CSS3</span>    [██████████████████░░] 90%\n  <span class="t-purple">JavaScript</span>      [███████████████░░░░░] 75%\n  <span class="t-purple">Python Dev</span>      [████████████████░░░░] 80%\n  <span class="t-purple">C / C++ Code</span>    [█████████████░░░░░░░] 65%\n  <span class="t-purple">Databases SQL</span>   [█████████████░░░░░░░] 65%',
    
    projects: 'Projects built:\n  1. <span class="t-purple">University Hub</span>   - Private campus social media concept\n  2. <span class="t-purple">Weather Forecast</span> - Live location mobile app with forecast updates\n  3. <span class="t-purple">Stock Tracker</span>    - Python portfolio serialization script\n  4. <span class="t-purple">Hangman Game</span>     - CLI-based word guessing simulator\nType <span class="t-yellow">python pragati.py</span> to run profile simulator program.',
    
    hackathons: 'Hackathons Milestones:\n  - <span class="t-cyan">Smart India Hackathon (SIH)</span>: National prototype submission\n  - <span class="t-cyan">CodeFista 4.0</span>: Campus hackathon, rapid layout design\n  - <span class="t-cyan">AESTRA ALPHA Cybrathon 2K25</span>: Cyber security code pitching\n  - <span class="t-cyan">GIT Cybrathon</span>: Coding sprints & algos',
    
    contact: 'Contact Info:\n  Email:    <span class="t-yellow">pragatiacharya357@gmail.com</span>\n  Phone:    <span class="t-yellow">+91 82876 61525</span>\n  Github:   <span class="t-yellow">https://github.com/pragatiacharya357-crypto</span>\n  LinkedIn: <span class="t-yellow">https://www.linkedin.com/in/pragati-acharya-067b14342</span>',
    
    clear: '',
    
    quiz: 'Start the CS Trivia Riddle by scrolling down to the <span class="t-yellow">Riddle</span> section!'
  };

  // Run customized mock python profile script
  function runPythonScript() {
    let outputLines = [
      '<span class="t-grey">Executing: python pragati.py</span>',
      '<span class="t-purple">Initializing python interpreter...</span>',
      '==============================================',
      '      ____                            __   _ ',
      '     / __ \\_____ ____ _ ____ _ _____ / /_ (_)',
      '    / /_/ // ___// __ `// __ `// ___// __// / ',
      '   / ____// /   / /_/ // /_/ // /__ / /_ / /  ',
      '  /_/    /_/    \\__,_/ \\__, / \\___/ \\__//_/   ',
      '                      /____/                  ',
      '==============================================',
      'Fetching system data metrics...',
      'Status: <span class="t-cyan">ACTIVE</span>',
      'GPA:    <span class="t-yellow">9.98 SGPA</span>',
      'CS Topper Score: <span class="t-yellow">99%</span>',
      'Hackathons participated: <span class="t-yellow">4</span>',
      'Ready to accept internships: <span class="t-yellow">TRUE</span>',
      'Program finished with exit code 0.'
    ];

    let lineIndex = 0;
    function printLine() {
      if (lineIndex < outputLines.length) {
        writeToTerminal(outputLines[lineIndex]);
        lineIndex++;
        setTimeout(printLine, 120);
      }
    }
    printLine();
  }

  function writeToTerminal(text) {
    const line = document.createElement('div');
    line.className = 'terminal-line t-white';
    line.innerHTML = text;
    terminalOutput.appendChild(line);
    terminalBody.scrollTop = terminalBody.scrollHeight;
  }

  // Handle cursor positioning within hidden input text width
  terminalInput.addEventListener('input', () => {
    const textWidth = getTextWidth(terminalInput.value, '14px "Fira Code", monospace');
    terminalCliCursor.style.left = (textWidth + 2) + 'px';
  });

  // Calculate text width helper for custom cursor
  function getTextWidth(text, font) {
    const canvas = getTextWidth.canvas || (getTextWidth.canvas = document.createElement('canvas'));
    const context = canvas.getContext('2d');
    context.font = font;
    return context.measureText(text).width;
  }

  // CLI key press listener
  terminalInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const inputVal = terminalInput.value.trim();
      terminalInput.value = '';
      terminalCliCursor.style.left = '2px';
      
      if (!inputVal) return;

      // Print prompt command line
      const promptLine = document.createElement('div');
      promptLine.className = 'terminal-line';
      promptLine.innerHTML = `<span class="terminal-prompt">visitor@pragati:~$</span> <span class="t-white">${inputVal}</span>`;
      terminalOutput.appendChild(promptLine);

      cmdHistory.push(inputVal);
      historyIndex = cmdHistory.length;

      // Parse Command
      const normInput = inputVal.toLowerCase();
      if (normInput === 'clear') {
        terminalOutput.innerHTML = '';
      } else if (normInput === 'python pragati.py') {
        runPythonScript();
      } else if (commands[normInput] !== undefined) {
        writeToTerminal(commands[normInput]);
      } else {
        writeToTerminal(`bash: command not found: ${inputVal}. Type <span class="t-yellow">help</span> for commands.`);
      }
      
      terminalBody.scrollTop = terminalBody.scrollHeight;
    }
    
    // Command History Navigation
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIndex > 0) {
        historyIndex--;
        terminalInput.value = cmdHistory[historyIndex];
        terminalInput.dispatchEvent(new Event('input'));
      }
    }
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex < cmdHistory.length - 1) {
        historyIndex++;
        terminalInput.value = cmdHistory[historyIndex];
        terminalInput.dispatchEvent(new Event('input'));
      } else {
        historyIndex = cmdHistory.length;
        terminalInput.value = '';
        terminalInput.dispatchEvent(new Event('input'));
      }
    }
    
    // Tab Autocomplete
    else if (e.key === 'Tab') {
      e.preventDefault();
      const currentInput = terminalInput.value.trim();
      if (!currentInput) return;

      const availableCmds = Object.keys(commands).concat(['python pragati.py']);
      const matches = availableCmds.filter(c => c.startsWith(currentInput));

      if (matches.length === 1) {
        terminalInput.value = matches[0];
        terminalInput.dispatchEvent(new Event('input'));
      } else if (matches.length > 1) {
        writeToTerminal(matches.join('    '));
      }
    }
  });

  // Keep terminal text input focused when clicking anywhere inside terminal body
  terminalBody.addEventListener('click', () => {
    terminalInput.focus();
  });


  /* ==========================================================
     5. PROJECTS FILTER & DETAILED MODALS
     Handles category project sorting and modal dynamic injection.
  ========================================================== */
  const filterTabs = document.querySelectorAll('.filter-tab');
  const projectCards = document.querySelectorAll('.project-card');

  // Filtering Logic
  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const filterValue = tab.getAttribute('data-filter');

      projectCards.forEach(card => {
        const cardCat = card.getAttribute('data-category');
        
        if (filterValue === 'all' || cardCat === filterValue) {
          card.style.display = 'flex';
          setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          }, 100);
        } else {
          card.style.opacity = '0';
          card.style.transform = 'translateY(20px)';
          setTimeout(() => {
            card.style.display = 'none';
          }, 350);
        }
      });
    });
  });

  // Detailed Modal Data
  const modalInfo = {
    'uni-hub': {
      title: 'University Hub Campus Platform',
      desc: 'An advanced, university-centric private social network developed to simulate interaction hubs in student councils and campuses. Enables users to post status feeds, write comment trees, upvote events, and share files within specific university domain directories.',
      features: [
        'Domain-specific user signup validation',
        'Interactive post feed with image upload renderings',
        'Mock database handling using LocalStorage',
        'Sleek and responsive mobile viewports'
      ],
      mockup: `
        <div class="mockup-uni-hub">
          <div class="mockup-nav">
            <div class="mockup-nav-dots">
              <span class="mockup-nav-dot" style="background:#ff5f56;"></span>
              <span class="mockup-nav-dot" style="background:#ffbd2e;"></span>
              <span class="mockup-nav-dot" style="background:#27c93f;"></span>
            </div>
            <div class="mockup-nav-logo">UniHub.</div>
            <div class="mockup-nav-avatar"></div>
          </div>
          <div class="mockup-body">
            <div class="mockup-sidebar">
              <div class="mockup-side-item" style="width:50%; margin-top:6px;"></div>
              <div class="mockup-side-item" style="width:70%;"></div>
              <div class="mockup-side-item" style="width:60%;"></div>
            </div>
            <div class="mockup-main">
              <div class="mockup-post-card">
                <div class="mockup-post-header">
                  <div class="mockup-post-avatar"></div>
                  <div class="mockup-post-user"></div>
                </div>
                <div class="mockup-post-text"></div>
                <div class="mockup-post-text-short"></div>
                <div class="mockup-post-img"></div>
              </div>
            </div>
          </div>
        </div>
      `
    },
    'weather': {
      title: 'Weather Forecast Mobile App',
      desc: 'Weather Forecast App retrieves live coordinates via navigator location APIs and queries third-party meteorology engines (OpenWeather) to calculate current temperatures, wind velocity vectors, UV indexes, and output a multi-day forecast graph.',
      features: [
        'Auto-geolocation weather updates',
        'Real-time temperature and humidity indicators',
        'Dynamic weather animations (sun, cloud, rain vector graphics)',
        'Built with standard responsive vanilla JS API calls'
      ],
      mockup: `
        <div class="mockup-weather">
          <i class="ri-sun-cloud-fill mockup-weather-sun"></i>
          <div class="mockup-weather-temp">29°C</div>
          <div class="mockup-weather-city">Jaipur, Rajasthan</div>
          <div class="mockup-weather-details">
            <div class="mockup-w-det">
              <span class="mockup-w-lbl">Humidity</span>
              <span class="mockup-w-val">42%</span>
            </div>
            <div class="mockup-w-det">
              <span class="mockup-w-lbl">Wind</span>
              <span class="mockup-w-val">12 km/h</span>
            </div>
          </div>
        </div>
      `
    },
    'stock': {
      title: 'Stock Portfolio Tracker script',
      desc: 'Written in Python, this application allows users to monitor active investments, query market valuations, serialize user portfolios to JSON files, and render text-based graph outputs demonstrating valuation shifts.',
      features: [
        'Portfolio JSON local file serialization',
        'Automatic valuation calculation logic',
        'Add/remove and purchase quantity checks',
        'Text-based summary exports'
      ],
      mockup: `
        <div class="mockup-stock">
          <div class="mockup-stock-header">
            <span class="mockup-stock-title">PORTFOLIO SHIFT</span>
            <span class="mockup-stock-price">+12.4% <i class="ri-arrow-right-up-line"></i></span>
          </div>
          <div class="mockup-stock-graph">
            <svg class="mockup-stock-svg" viewBox="0 0 100 50">
              <path d="M 0,40 L 20,38 L 40,42 L 60,30 L 80,15 L 100,5" />
            </svg>
          </div>
        </div>
      `
    },
    'hangman': {
      title: 'Hangman word logic game',
      desc: 'Classic Hangman game logic implemented in Python. Features file reads from a dictionary word bank, parses string indexes to draw ASCII hangman vectors upon invalid turns, and tracks score states.',
      features: [
        'Automated file reading of word keys',
        'Visual terminal-rendered ASCII hanging drawings',
        'Exception error handling for double typing letters',
        'Win/Loss streak tracking indicators'
      ],
      mockup: `
        <div class="mockup-game">
          <div style="color: #75715e;"># Python Hangman Console</div>
          <div>Word: P _ _ G _ T I</div>
          <div>Attempts Left: 4</div>
          <pre style="font-size: 8px; line-height: 1.1; margin: 5px 0;">
  +---+
  |   |
  O   |
 /|   |
      |
      |
=========
          </pre>
          <div style="color: #a6e22e;">>>> Type guess: A</div>
        </div>
      `
    },
    'chatbot': {
      title: 'Rule-based dialogue AI chatbot',
      desc: 'An automated chatbot engine leveraging basic NLP regex trees to respond to user dialogues naturally. Built with Python dictionary queries and text formatting rules.',
      features: [
        'Regular expression pattern matching engine',
        'Dictionary-mapped quick replies database',
        'Automated terminal log saving options',
        'Easy framework to expand responses'
      ],
      mockup: `
        <div class="mockup-game" style="color: #a6e22e;">
          <div style="color: #75715e;"># Bot Shell Activated</div>
          <div style="color: #66d9ef;">Visitor: Hello, tell me about Pragati.</div>
          <div style="color: #f8f8f2;">Bot: Pragati Acharya is a B.Tech CSE student at GIT Jaipur. She scored 9.98 SGPA in Sem 1!</div>
          <div style="color: #66d9ef;">Visitor: What skills does she have?</div>
          <div style="color: #f8f8f2;">Bot: She specializes in HTML, CSS, JavaScript, and Python scripts!</div>
        </div>
      `
    }
  };

  const projectModal = document.getElementById('projectModal');
  const modalClose = document.getElementById('modalClose');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalFeatures = document.getElementById('modalFeatures');
  const modalVisual = document.getElementById('modalVisual');

  document.querySelectorAll('.view-details-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const projKey = btn.getAttribute('data-project');
      const data = modalInfo[projKey];
      
      if (!data) return;

      modalTitle.innerText = data.title;
      modalDesc.innerText = data.desc;
      modalVisual.innerHTML = data.mockup;

      modalFeatures.innerHTML = '';
      data.features.forEach(feat => {
        const li = document.createElement('li');
        li.innerHTML = `<i class="ri-checkbox-circle-fill"></i> ${feat}`;
        modalFeatures.appendChild(li);
      });

      projectModal.classList.add('active');
      document.body.style.overflow = 'hidden'; // Disable background scrolling
    });
  });

  modalClose.addEventListener('click', () => {
    projectModal.classList.remove('active');
    document.body.style.overflow = '';
  });

  projectModal.addEventListener('click', (e) => {
    if (e.target === projectModal) {
      projectModal.classList.remove('active');
      document.body.style.overflow = '';
    }
  });


  /* ==========================================================
     6. TIMELINE ACHIEVEMENTS ACCORDION
     Accordion disclosure to reveal learning indicators on click.
  ========================================================= */
  const timelineContents = document.querySelectorAll('.timeline-content');
  
  timelineContents.forEach(content => {
    content.addEventListener('click', () => {
      const parent = content.parentElement;
      const detail = content.querySelector('.timeline-detail');
      
      // Close other active items
      document.querySelectorAll('.timeline-item').forEach(item => {
        if (item !== parent && item.classList.contains('active')) {
          item.classList.remove('active');
          item.querySelector('.timeline-detail').style.maxHeight = '0';
        }
      });

      parent.classList.toggle('active');
      
      if (parent.classList.contains('active')) {
        detail.style.maxHeight = detail.scrollHeight + 'px';
      } else {
        detail.style.maxHeight = '0';
      }
    });
  });


  /* ==========================================================
     7. CS RIDDLE & MATRIX DIGITAL RAIN EASTER EGG
     Solving the riddle triggers digital rain on canvas.
  ========================================================== */
  const quizOptions = document.querySelectorAll('.quiz-option');
  const quizFeedback = document.getElementById('quizFeedback');
  const matrixCanvas = document.getElementById('matrixCanvas');
  const mCtx = matrixCanvas.getContext('2d');
  let animationRunning = false;

  matrixCanvas.width = window.innerWidth;
  matrixCanvas.height = window.innerHeight;

  window.addEventListener('resize', () => {
    matrixCanvas.width = window.innerWidth;
    matrixCanvas.height = window.innerHeight;
  });

  // Matrix falling rain logic
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/*-+[]{}';
  const fontSize = 16;
  let columns = Math.floor(matrixCanvas.width / fontSize);
  let rainDrops = Array(columns).fill(1);

  function drawMatrix() {
    mCtx.fillStyle = 'rgba(7, 7, 10, 0.05)'; // slight trail fade
    mCtx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
    
    mCtx.fillStyle = '#0F0'; // green color
    mCtx.font = fontSize + 'px monospace';
    
    for (let i = 0; i < rainDrops.length; i++) {
      const text = alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      mCtx.fillText(text, i * fontSize, rainDrops[i] * fontSize);
      
      if (rainDrops[i] * fontSize > matrixCanvas.height && Math.random() > 0.975) {
        rainDrops[i] = 0;
      }
      rainDrops[i]++;
    }
  }

  function startMatrixRain() {
    matrixCanvas.classList.add('active');
    columns = Math.floor(matrixCanvas.width / fontSize);
    rainDrops = Array(columns).fill(1);
    
    if (!animationRunning) {
      animationRunning = true;
      function loop() {
        if (animationRunning) {
          drawMatrix();
          setTimeout(() => requestAnimationFrame(loop), 35);
        }
      }
      loop();
    }
  }

  quizOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      // Clear options state
      quizOptions.forEach(o => {
        o.classList.remove('selected', 'correct', 'incorrect');
        o.querySelector('i').className = 'ri-checkbox-blank-circle-line';
      });

      opt.classList.add('selected');
      const selOpt = opt.getAttribute('data-option');

      if (selOpt === 'a') {
        opt.classList.add('correct');
        opt.querySelector('i').className = 'ri-checkbox-circle-fill';
        quizFeedback.className = 'quiz-feedback success';
        quizFeedback.innerHTML = '<i class="ri-shield-check-line"></i> CORRECT! Easter Egg Activated: Look at the background digital rain!';
        startMatrixRain();
        showToast('Matrix Rain Mode Unlocked!', 'success');
      } else {
        opt.classList.add('incorrect');
        opt.querySelector('i').className = 'ri-close-circle-fill';
        quizFeedback.className = 'quiz-feedback error';
        quizFeedback.innerHTML = '<i class="ri-error-warning-line"></i> INCORRECT. Hint: Python dictionaries use curly braces and key-value pairs linked by colons.';
        
        // Deactivate matrix rain
        animationRunning = false;
        matrixCanvas.classList.remove('active');
      }
    });
  });


  /* ==========================================================
     8. TOAST ALERT & COPY-TO-CLIPBOARD
     Popup indicators upon contact clicks.
  ========================================================== */
  const toastContainer = document.getElementById('toastContainer');

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const icon = type === 'success' ? 'ri-checkbox-circle-line' : 'ri-information-line';
    toast.innerHTML = `<i class="${icon}"></i> <span>${message}</span>`;
    
    toastContainer.appendChild(toast);
    
    // Animate in
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Animate out and destroy
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 3800);
  }

  // Copy-to-clipboard handler
  function registerCopyToClipboard(triggerEl, textToCopy, labelName) {
    if (!triggerEl) return;
    triggerEl.addEventListener('click', (e) => {
      navigator.clipboard.writeText(textToCopy).then(() => {
        showToast(`${labelName} copied to clipboard!`, 'success');
      }).catch(err => {
        showToast('Could not copy automatically.', 'info');
      });
    });
  }

  registerCopyToClipboard(document.getElementById('cardEmail'), 'pragatiacharya357@gmail.com', 'Email ID');
  registerCopyToClipboard(document.getElementById('contactCopyEmail'), 'pragatiacharya357@gmail.com', 'Email ID');
  registerCopyToClipboard(document.getElementById('contactCopyPhone'), '+918287661525', 'Phone number');


  /* ==========================================================
     9. SCROLL REVEAL & SKILL METERS
     Intersection Observer to trigger transitions and skills fills.
  ========================================================== */
  const sections = document.querySelectorAll('section[id]');
  const allNavLinks = document.querySelectorAll('.nav-link');

  // Active Link Highlighting
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        allNavLinks.forEach(l => l.classList.remove('active'));
        const activeLink = document.querySelector(`.nav-link[href="#${entry.target.id}"]`);
        if (activeLink) activeLink.classList.add('active');
      }
    });
  }, {
    threshold: 0.25,
    rootMargin: '-80px 0px -40% 0px'
  });

  sections.forEach(s => sectionObserver.observe(s));

  // Typist subtitle loop
  const typedTextEl = document.getElementById('typedText');
  const words = [
    'Frontend Developer',
    'B.Tech CSE Student',
    'Python Programmer',
    'UI Enthusiast',
    'Aspiring Engineer'
  ];
  let wordIdx = 0, charIdx = 0;
  let isDeleting = false;

  function typeEffect() {
    const currentWord = words[wordIdx];

    if (!isDeleting) {
      typedTextEl.textContent = currentWord.substring(0, charIdx + 1);
      charIdx++;

      if (charIdx === currentWord.length) {
        isDeleting = true;
        setTimeout(typeEffect, 2200);
        return;
      }
    } else {
      typedTextEl.textContent = currentWord.substring(0, charIdx - 1);
      charIdx--;

      if (charIdx === 0) {
        isDeleting = false;
        wordIdx = (wordIdx + 1) % words.length;
      }
    }

    setTimeout(typeEffect, isDeleting ? 40 : 80);
  }
  if (typedTextEl) typeEffect();

  // Floating canvas particle background (Enhanced)
  const pCanvas = document.getElementById('particleCanvas');
  const pCtx = pCanvas.getContext('2d');
  pCanvas.width = window.innerWidth;
  pCanvas.height = window.innerHeight;

  window.addEventListener('resize', () => {
    pCanvas.width = window.innerWidth;
    pCanvas.height = window.innerHeight;
  });

  const pCount = 70;
  const particles = [];

  class Particle {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * pCanvas.width;
      this.y = Math.random() * pCanvas.height;
      this.size = Math.random() * 2 + 0.6;
      this.speedX = (Math.random() - 0.5) * 0.35;
      this.speedY = (Math.random() - 0.5) * 0.35;
      this.opacity = Math.random() * 0.45 + 0.15;
      this.color = Math.random() > 0.5 
        ? `rgba(139, 92, 246, ${this.opacity})` 
        : `rgba(59, 130, 246, ${this.opacity})`;
    }
    update() {
      this.x += this.speedX;
      this.y += this.speedY;

      if (this.x < 0 || this.x > pCanvas.width || this.y < 0 || this.y > pCanvas.height) {
        this.reset();
      }
    }
    draw() {
      pCtx.beginPath();
      pCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      pCtx.fillStyle = this.color;
      pCtx.fill();
    }
  }

  for (let i = 0; i < pCount; i++) {
    particles.push(new Particle());
  }

  function drawConnections() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 110) {
          const op = (1 - dist / 110) * 0.11;
          pCtx.beginPath();
          pCtx.moveTo(particles[i].x, particles[i].y);
          pCtx.lineTo(particles[j].x, particles[j].y);
          pCtx.strokeStyle = `rgba(139, 92, 246, ${op})`;
          pCtx.lineWidth = 0.55;
          pCtx.stroke();
        }
      }
    }
  }

  function animateParticles() {
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
    particles.forEach(p => {
      p.update();
      p.draw();
    });
    drawConnections();
    requestAnimationFrame(animateParticles);
  }
  animateParticles();

  // Scroll Reveal Observer
  const revealElements = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, idx) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, idx * 80);
      }
    });
  }, {
    threshold: 0.08,
    rootMargin: '0px 0px -40px 0px'
  });
  revealElements.forEach(el => revealObserver.observe(el));

  // Skill Fill Width Animation
  const skillFills = document.querySelectorAll('.skill-fill');
  const skillObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const targetW = entry.target.getAttribute('data-width');
        setTimeout(() => {
          entry.target.style.width = targetW + '%';
        }, 150);
        skillObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  skillFills.forEach(fill => skillObserver.observe(fill));


  /* ==========================================================
     10. CONTACT VALIDATION & SUBMISSION
     Custom validator indicators and mocks.
  ========================================================== */
  const contactForm = document.getElementById('contactForm');
  const formSuccess = document.getElementById('formSuccess');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const message = document.getElementById('message').value.trim();

      if (!name || !email || !message) {
        showToast('Please fill out all required form fields.', 'info');
        return;
      }

      const submitBtn = document.getElementById('btnSubmitForm');
      submitBtn.innerHTML = '<i class="ri-loader-4-line"></i> Sending...';
      submitBtn.disabled = true;

      // Simulate network request
      setTimeout(() => {
        formSuccess.classList.add('show');
        contactForm.reset();
        submitBtn.innerHTML = '<i class="ri-send-plane-line"></i> Send Message';
        submitBtn.disabled = false;
        
        showToast('Message sent successfully! Pragati will reply soon.', 'success');
        
        setTimeout(() => formSuccess.classList.remove('show'), 6000);
      }, 1500);
    });
  }

  // Back to Top button
  const backToTopBtn = document.getElementById('backToTop');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 400) {
      backToTopBtn.classList.add('show');
    } else {
      backToTopBtn.classList.remove('show');
    }
  });
  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Mobile Hamburger menu toggle
  const hamburger = document.getElementById('hamburger');
  const navLinksList = document.getElementById('navLinks');
  
  if (hamburger && navLinksList) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      navLinksList.classList.toggle('open');
    });

    navLinksList.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        navLinksList.classList.remove('open');
      });
    });
  }

}); // End of DOMContentLoaded
