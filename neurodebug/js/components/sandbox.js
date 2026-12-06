/* ==========================================================================
   NEURODEBUG STUDENT SANDBOX COMPONENT
   Renders the workspace for loaded equations, step-by-step edits, and custom tests.
   ========================================================================== */

import { PROBLEMS, getProblemById } from '../problems.js';

export class SandboxComponent {
    constructor(containerId, onDebugStart) {
        this.container = document.getElementById(containerId);
        this.onDebugStart = onDebugStart; // Callback when student clicks "Run Debugger"
        this.activeProblem = PROBLEMS[0];
        this.activeAttempt = this.activeProblem.attempts[1]; // Default to Jordan's attempt (Attempt A)
    }

    render() {
        this.container.innerHTML = `
            <div class="sandbox-grid">
                <!-- Left: Solver Sandbox -->
                <div class="hud-panel">
                    <div class="hud-panel-title">
                        <div class="title-icon-wrap">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z"/>
                            </svg>
                            <span>Reasoning Workspace</span>
                        </div>
                        <span class="title-tag">student_sandbox.js</span>
                    </div>

                    <!-- Problem Dropdown Select -->
                    <div class="problem-selector-row">
                        <span class="problem-label">Equation Profile:</span>
                        <select class="problem-dropdown" id="problem-select">
                            ${PROBLEMS.map(p => `<option value="${p.id}" ${p.id === this.activeProblem.id ? 'selected' : ''}>${p.title} (${p.equation})</option>`).join('')}
                        </select>
                    </div>

                    <!-- Attempt Select Tab Row -->
                    <div class="attempt-preset-row" id="attempt-tabs">
                        ${this.activeProblem.attempts.map(att => `
                            <button class="preset-tab ${att.id === this.activeAttempt.id ? 'active' : ''}" data-attempt-id="${att.id}">
                                ${att.name}
                            </button>
                        `).join('')}
                        <button class="preset-tab" id="custom-preset-btn" data-attempt-id="custom">
                            + Write Custom Steps
                        </button>
                    </div>

                    <!-- The active equation being solved -->
                    <div class="problem-card">
                        <div class="problem-label" style="font-size: 0.68rem; letter-spacing: 0.5px;">TARGET EQUATION</div>
                        <div class="equation-display" id="active-equation-text">
                            ${this.activeProblem.equation}
                        </div>
                    </div>

                    <!-- Step-by-step solver area -->
                    <div class="problem-label" style="margin-bottom: 8px;">SOLVER STEPS</div>
                    <div class="steps-container" id="steps-list">
                        <!-- Step input rows injected here -->
                    </div>

                    <div class="steps-actions">
                        <button class="btn-secondary" id="add-step-btn">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
                            </svg>
                            Add Logical Step
                        </button>
                        <button class="btn-primary" id="run-debug-btn" style="margin-left: auto;">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>
                            </svg>
                            Run Brain Debugger
                        </button>
                    </div>
                </div>

                <!-- Right: Visual Analyzer Outputs (Will be populated by app.js with StackTraceComponent) -->
                <div class="hud-panel" id="debugger-output-panel">
                    <div class="hud-panel-title">
                        <div class="title-icon-wrap">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                <path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.3C.5 6.7.9 9.8 2.9 11.8c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.1z"/>
                            </svg>
                            <span>Diagnostic Engine Console</span>
                        </div>
                        <span class="title-tag">stack_trace_visualizer</span>
                    </div>
                    
                    <div class="stack-trace-view" id="stack-trace-target">
                        <div class="trace-terminal" style="display:flex; align-items:center; justify-content:center; color: var(--text-secondary); text-align: center;">
                            <div>
                                <svg viewBox="0 0 24 24" width="48" height="48" fill="var(--text-muted)" style="margin-bottom: 12px;">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
                                </svg>
                                <p>System Idle.</p>
                                <p style="font-size: 0.72rem; margin-top: 4px;">Click <strong>Run Brain Debugger</strong> to begin cognitive diagnostics.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.attachEventListeners();
        this.loadAttemptSteps();
    }

    attachEventListeners() {
        // Problem Select dropdown
        const probSelect = this.container.querySelector('#problem-select');
        probSelect.addEventListener('change', (e) => {
            this.activeProblem = getProblemById(e.target.value);
            // Default to the first incorrect student attempt
            this.activeAttempt = this.activeProblem.attempts.find(att => !att.id.includes('correct')) || this.activeProblem.attempts[0];
            this.render();
            // Log to terminal
            window.logTerminal('SYSTEM', `Loaded mathematical problem profile: ${this.activeProblem.title}`);
        });

        // Attempt Tabs
        const attemptTabs = this.container.querySelector('#attempt-tabs');
        attemptTabs.addEventListener('click', (e) => {
            const btn = e.target.closest('.preset-tab');
            if (!btn) return;
            
            const attemptId = btn.dataset.attemptId;
            
            attemptTabs.querySelectorAll('.preset-tab').forEach(t => t.classList.remove('active'));
            btn.classList.add('active');

            if (attemptId === 'custom') {
                this.activeAttempt = {
                    id: "custom",
                    name: "Custom Attempt",
                    student: "Custom Tester",
                    steps: [this.activeProblem.equation, ""]
                };
                window.logTerminal('USER', `Switched to custom workspace. Edit steps below.`);
            } else {
                this.activeAttempt = this.activeProblem.attempts.find(att => att.id === attemptId);
                window.logTerminal('SYSTEM', `Loaded attempt profile: ${this.activeAttempt.name} (${this.activeAttempt.student})`);
            }

            this.loadAttemptSteps();
        });

        // Add Step Button
        const addBtn = this.container.querySelector('#add-step-btn');
        addBtn.addEventListener('click', () => {
            this.addNewStepRow("");
        });

        // Run Debugger Button
        const runBtn = this.container.querySelector('#run-debug-btn');
        runBtn.addEventListener('click', () => {
            const steps = this.getEnteredSteps();
            if (steps.length < 2) {
                alert("Please write at least two steps (including the equation itself) to analyze transitions!");
                return;
            }
            this.onDebugStart(this.activeProblem, this.activeAttempt.id, steps);
        });
    }

    loadAttemptSteps() {
        const list = this.container.querySelector('#steps-list');
        list.innerHTML = "";
        this.activeAttempt.steps.forEach((step, idx) => {
            this.addNewStepRow(step, idx === 0); // Lock step 0 (initial equation)
        });
    }

    addNewStepRow(value = "", locked = false) {
        const list = this.container.querySelector('#steps-list');
        const count = list.children.length + 1;
        const row = document.createElement('div');
        row.className = 'step-input-row';
        row.innerHTML = `
            <div class="step-num">${count}</div>
            <input type="text" class="step-input" value="${value}" placeholder="Type next algebraic step..." ${locked ? 'readonly' : ''}>
            <button class="step-delete-btn" ${locked ? 'disabled style="opacity: 0.2; cursor: default;"' : ''}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                </svg>
            </button>
        `;

        if (!locked) {
            row.querySelector('.step-delete-btn').addEventListener('click', () => {
                row.remove();
                this.reindexSteps();
            });
        }

        list.appendChild(row);
        // Scroll to bottom
        list.scrollTop = list.scrollHeight;
    }

    reindexSteps() {
        const rows = this.container.querySelectorAll('.step-input-row');
        rows.forEach((row, idx) => {
            row.querySelector('.step-num').textContent = idx + 1;
        });
    }

    getEnteredSteps() {
        const inputs = this.container.querySelectorAll('.step-input');
        return Array.from(inputs).map(inp => inp.value.trim()).filter(v => v !== "");
    }
}
