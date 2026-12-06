/* ==========================================================================
   NEURODEBUG MAIN COORDINATOR
   Ties components together, manages system navigation, logs, and demo triggers.
   ========================================================================== */

import { SandboxComponent } from './components/sandbox.js';
import { StackTraceComponent } from './components/stacktrace.js';
import { PatchComponent } from './components/patch.js';
import { DashboardComponent } from './components/dashboard.js';
import { getProblemById } from './problems.js';

class NeuroDebugApp {
    constructor() {
        this.logCount = 5; // Track line numbers for timestamps in logs
        
        // Initialize Components
        this.sandbox = new SandboxComponent('student-view', this.handleDebugStart.bind(this));
        this.stackTrace = new StackTraceComponent('stack-trace-target', this.handlePatchTrigger.bind(this), this.handleTriageTrigger.bind(this));
        this.patch = new PatchComponent('debugger-output-panel'); // Render patches directly inside output panel
        this.dashboard = new DashboardComponent('teacher-view', this.handleTriageResolve.bind(this));

        this.initTerminalLogger();
        this.initNavigation();
        this.initDemoTriggers();
    }

    init() {
        // Initial rendering of views
        this.sandbox.render();
        this.dashboard.render();

        // Bootstrapping done
        this.log('SYSTEM', 'Cognitive compiler thread bootstrapped. System ready.');
        
        // Start simulated classroom feed
        this.startSimulatedClassroom();
    }

    // Nav-tab router
    initNavigation() {
        const navButtons = document.querySelectorAll('.nav-btn');
        navButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const targetTab = e.currentTarget.dataset.tab;
                
                // Toggle active buttons
                navButtons.forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');

                // Toggle active views
                document.querySelectorAll('.view-panel').forEach(panel => {
                    panel.classList.remove('active');
                });

                if (targetTab === 'student') {
                    document.getElementById('student-view').classList.add('active');
                    this.log('USER', 'Switched focus to Student Sandbox view.');
                    // Rerender sandbox to ensure correct DOM binds
                    this.sandbox.render();
                } else if (targetTab === 'teacher') {
                    document.getElementById('teacher-view').classList.add('active');
                    this.log('USER', 'Switched focus to Teacher Analytics view.');
                    this.dashboard.render();
                }
            });
        });
    }

    // Bulletproof demo shortcuts
    initDemoTriggers() {
        document.getElementById('trigger-align-demo').addEventListener('click', () => {
            this.runPresetDemo("att_1_signflip");
        });

        document.getElementById('trigger-disagree-demo').addEventListener('click', () => {
            this.runPresetDemo("att_1_ambiguous");
        });
    }

    runPresetDemo(attemptId) {
        // 1. Switch to Student Tab
        const studentBtn = document.querySelector('.nav-btn[data-tab="student"]');
        studentBtn.click();

        // 2. Set dropdown value to Equation 1
        const probSelect = document.getElementById('problem-select');
        probSelect.value = "prob_1";
        this.sandbox.activeProblem = getProblemById("prob_1");

        // 3. Set attempt inside sandbox
        this.sandbox.activeAttempt = this.sandbox.activeProblem.attempts.find(att => att.id === attemptId);
        this.sandbox.render(); // Redraw sandbox UI with active inputs

        // 4. Trigger debug automatically
        this.log('DEMO', `Auto-triggering preset demo sequence: ${this.sandbox.activeAttempt.name}`);
        setTimeout(() => {
            const steps = this.sandbox.getEnteredSteps();
            this.handleDebugStart(this.sandbox.activeProblem, attemptId, steps);
        }, 300);
    }

    // Event Handler: Clicked "Run Brain Debugger"
    handleDebugStart(problem, attemptId, steps) {
        this.log('COMPILER', `Analyzing steps for target: "${problem.equation}"`);
        
        // Rerender output panel in sandbox to show stack trace target
        const debugPanel = document.getElementById('debugger-output-panel');
        debugPanel.innerHTML = `
            <div class="hud-panel-title">
                <div class="title-icon-wrap">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                        <path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.3C.5 6.7.9 9.8 2.9 11.8c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.1z"/>
                    </svg>
                    <span>Reasoning Log & Trace</span>
                </div>
                <span class="title-tag">trace_debugger.sh</span>
            </div>
            <div class="stack-trace-view" id="stack-trace-target"></div>
        `;

        // Run stack trace animation
        this.stackTrace = new StackTraceComponent(
            'stack-trace-target',
            this.handlePatchTrigger.bind(this),
            this.handleTriageTrigger.bind(this)
        );
        this.stackTrace.analyzeAndAnimate(problem, attemptId, steps);
    }

    // Event Handler: Agreement detected, clicked "Deploy Patch"
    handlePatchTrigger(misconceptionCode) {
        this.log('PATCH', `Deploying cognitive patch visual for ${misconceptionCode}...`);
        
        // Overlay the patch simulation inside the right-hand output panel
        this.patch = new PatchComponent('debugger-output-panel');
        this.patch.renderPatch(misconceptionCode);
    }

    // Event Handler: Disagreement detected, clicked "Submit Triage Conflict"
    handleTriageTrigger(caseData) {
        this.log('SYSTEM', `Adding interpretation dispute for ${caseData.studentName} to the Teacher Triage queue.`);
        
        // Push triage case to dashboard
        this.dashboard.addTriageCase(caseData);
    }

    // Event Handler: Teacher resolves triage from queue
    handleTriageResolve() {
        this.log('TEACHER', `Classroom state updated. Neural-symbolic consensus restored.`);
    }

    // Logging Mechanics
    initTerminalLogger() {
        window.logTerminal = (source, message) => {
            this.log(source, message);
        };
    }

    log(source, message) {
        const stream = document.getElementById('terminal-logs');
        if (!stream) return;

        const line = document.createElement('div');
        line.className = 'log-line';
        
        const timestamp = new Date().toLocaleTimeString();
        
        let colorClass = 'text-white';
        if (source === 'SYSTEM') colorClass = 'text-green';
        else if (source === 'RULES') colorClass = 'text-cyan';
        else if (source === 'LLM') colorClass = 'text-pink';
        else if (source === 'TEACHER') colorClass = 'text-orange';
        else if (source === 'USER') colorClass = 'text-white';
        else if (source === 'DEMO') colorClass = 'text-cyan';

        line.innerHTML = `<span class="text-muted">[${timestamp}]</span> <span class="${colorClass}">${source}:</span> ${message}`;
        stream.appendChild(line);

        // Keep scroll at bottom
        stream.scrollTop = stream.scrollHeight;
    }

    // Background active stream mimicking classroom activity
    startSimulatedClassroom() {
        const liveLogs = [
            { source: "SYSTEM", text: "Student 'Aria Chen' logged successful solution baseline for Equation 2." },
            { source: "RULES", text: "Liam Patel triggered check SignFlipError (L3 ➜ L4)." },
            { source: "SYSTEM", text: "Liam Patel resolved SignFlipError using interactive balance-scale patch." },
            { source: "LLM", text: "Elena Rostova triggers high-probability (92%) DistributionError matching." },
            { source: "SYSTEM", text: "Elena Rostova launched area distribution micro-lesson." },
            { source: "SYSTEM", text: "Hiroshi Sato completed step transition trace: correct equation balance." },
            { source: "RULES", text: "Hiroshi Sato triggered check SignFlipDivision on division coefficient." }
        ];

        let index = 0;
        setInterval(() => {
            const nextLog = liveLogs[index % liveLogs.length];
            this.log(nextLog.source, nextLog.text);
            
            // Randomly update a dashboard health stat or alert sometimes to make the heatmap look alive!
            if (index % 3 === 0 && this.dashboard) {
                // Shuffle one random student status slightly
                const randomStudent = this.dashboard.students[Math.floor(Math.random() * this.dashboard.students.length)];
                if (randomStudent.name !== "Jordan Taylor" && randomStudent.name !== "Taylor Smith" && randomStudent.name !== "Casey Vance") {
                    const prevStatus = randomStudent.status;
                    randomStudent.status = Math.random() > 0.85 ? "bug" : "pass";
                    randomStudent.bug = randomStudent.status === "bug" ? "CombiningLikeTerms" : "None";
                    
                    if (prevStatus !== randomStudent.status && document.getElementById('teacher-view').classList.contains('active')) {
                        this.dashboard.renderHeatmap();
                    }
                }
            }

            index++;
        }, 12000); // Trigger classroom updates every 12 seconds
    }
}

// Instantiate on load
window.addEventListener('DOMContentLoaded', () => {
    const app = new NeuroDebugApp();
    app.init();
});
