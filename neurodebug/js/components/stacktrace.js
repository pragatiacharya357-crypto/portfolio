/* ==========================================================================
   NEURODEBUG STACK TRACE VISUALIZER COMPONENT
   Handles step-by-step crawl animations, SVG logic paths, and alignment states.
   ========================================================================== */

import { checkStepTransition } from '../misconceptions.js';
import { runLLMAnalysis } from '../llm_simulator.js';

export class StackTraceComponent {
    constructor(containerId, onPatchTrigger, onTriageTrigger) {
        this.container = document.getElementById(containerId);
        this.onPatchTrigger = onPatchTrigger; // Callback to trigger micro-lesson
        this.onTriageTrigger = onTriageTrigger; // Callback to send to teacher dashboard
        this.animationTimer = null;
    }

    reset() {
        if (this.animationTimer) {
            clearTimeout(this.animationTimer);
        }
        this.container.innerHTML = "";
    }

    analyzeAndAnimate(problem, attemptId, steps) {
        this.reset();

        // 1. Diagnose step-by-step
        let symbolicDiagnosis = null;
        let failingStepIdx = -1; // Index in the steps array where reasoning breaks

        for (let i = 0; i < steps.length - 1; i++) {
            const diag = checkStepTransition(steps[i], steps[i+1]);
            if (diag !== null) {
                symbolicDiagnosis = diag;
                failingStepIdx = i + 1; // Step 2 is index 1, etc.
                break;
            }
        }

        // 2. Run LLM simulated analysis
        const llmPayload = runLLMAnalysis(attemptId, problem.equation, steps);
        const llmResult = llmPayload.result;

        // If custom workspace, let LLM outcome match Symbolic Graph
        if (attemptId === "custom") {
            if (symbolicDiagnosis) {
                llmResult.failingStepIndex = failingStepIdx;
                llmResult.diagnosedMisconceptionCode = symbolicDiagnosis.code;
                llmResult.misconceptionName = symbolicDiagnosis.name;
                llmResult.confidenceScore = 0.91;
                llmResult.evidenceSubstring = steps[failingStepIdx].replace(/\s+/g, '');
                llmResult.reasoningExplanation = `Logical break analyzed by custom parser matching rule ${symbolicDiagnosis.code}.`;
            } else {
                llmResult.failingStepIndex = -1;
                llmResult.diagnosedMisconceptionCode = "NONE";
                llmResult.confidenceScore = 1.0;
            }
        }

        // 3. Render base SVG structure and Console wrapper
        const totalNodes = steps.length;
        const svgHeight = (totalNodes - 1) * 55 + 40;
        
        this.container.innerHTML = `
            <div class="stack-trace-view">
                <!-- SVG Crawl Path -->
                <div class="svg-trace-wrapper">
                    <svg width="220" height="${svgHeight}" class="trace-svg" viewBox="0 0 220 ${svgHeight}">
                        <!-- Static Background Line -->
                        <path d="${this.generatePathD(totalNodes)}" class="trace-path-bg" />
                        <!-- Animated Path -->
                        <path d="${this.generatePathD(totalNodes)}" class="trace-path-active" id="active-trace-path" />
                        
                        <!-- Nodes -->
                        ${steps.map((step, idx) => {
                            const cy = idx * 55 + 20;
                            return `
                                <circle cx="110" cy="${cy}" r="12" class="trace-node" id="node-${idx}" />
                                <text x="135" y="${cy + 4}" fill="var(--text-secondary)" font-family="var(--font-mono)" font-size="11" id="node-text-${idx}">
                                    Step ${idx + 1}
                                </text>
                            `;
                        }).join('')}
                    </svg>
                </div>

                <!-- Live Monospace Log Terminal -->
                <div class="trace-terminal" id="terminal-diagnostics">
                    <div class="terminal-header-line">
                        <span>NEURO_DEBUGGER_v1.0.0</span>
                        <span>BAUD: 115200</span>
                    </div>
                    <div id="terminal-content"></div>
                </div>

                <!-- Alignment / Agreement Diagnostic HUD Panel (Hidden initially) -->
                <div id="diagnostic-hud-target"></div>
            </div>
        `;

        // 4. Kickoff trace animation sequence
        this.runCrawlAnimation(steps, failingStepIdx, symbolicDiagnosis, llmResult, llmPayload);
    }

    generatePathD(totalNodes) {
        let d = `M 110 20`;
        for (let i = 1; i < totalNodes; i++) {
            d += ` L 110 ${i * 55 + 20}`;
        }
        return d;
    }

    runCrawlAnimation(steps, failingStepIdx, ruleDiag, llmDiag, llmPayload) {
        const terminalContent = this.container.querySelector('#terminal-content');
        const activePath = this.container.querySelector('#active-trace-path');
        
        let currentIdx = 0;
        const totalSteps = steps.length;

        // Terminal initial logs
        this.appendTerminalLine("info", `[INIT] Spawning cognitive compilation thread...`);
        this.appendTerminalLine("info", `[INIT] Target reasoning verification loaded.`);

        const tick = () => {
            if (currentIdx >= totalSteps) {
                // Done with all steps, correct solution!
                this.appendTerminalLine("success", `[SUCCESS] Cognitive stack trace completed without warnings.`);
                this.appendTerminalLine("success", `[READY] Brain reasoning compiled successfully: x matches root.`);
                this.container.querySelector(`#node-${totalSteps - 1}`).classList.add('success');
                this.container.querySelector(`#node-text-${totalSteps - 1}`).classList.add('text-green');
                activePath.classList.add('success-path');
                return;
            }

            // Animate node traversal
            const node = this.container.querySelector(`#node-${currentIdx}`);
            const text = this.container.querySelector(`#node-text-${currentIdx}`);
            node.classList.add('active');

            // Draw line up to this step
            if (currentIdx > 0) {
                const percentage = (currentIdx / (totalSteps - 1)) * 100;
                // Animate SVG path dashoffset
                // Path total length is (totalSteps - 1) * 55
                const totalLength = (totalSteps - 1) * 55;
                const drawnLength = totalLength - (currentIdx * 55);
                activePath.style.strokeDashoffset = drawnLength;
            }

            // Inspect if this is the failing step
            if (failingStepIdx !== -1 && currentIdx === failingStepIdx) {
                // Halt trace! Reason broke!
                node.classList.add('error');
                text.classList.add('text-pink');
                activePath.classList.add('fail-path');

                this.appendTerminalLine("fail", `[FAIL] Step ${currentIdx + 1}: ${steps[currentIdx]}`);
                this.appendTerminalLine("critical", `[CRITICAL] Reasoning error isolated. Stack trace halted.`);
                this.appendTerminalLine("critical", `[CRITICAL] Exception dumped at logic line L${currentIdx + 1}.`);

                // Log system console
                window.logTerminal('RULES', `Checked transition L${currentIdx} ➜ L${currentIdx+1}: mismatch detected.`);

                // Show diagnostic panels after brief delay
                this.animationTimer = setTimeout(() => {
                    this.mountDiagnosticHUD(steps[failingStepIdx], ruleDiag, llmDiag, llmPayload);
                }, 800);
                return;
            }

            // Step passed check
            node.classList.remove('active');
            node.classList.add('success');
            text.classList.add('text-green');
            this.appendTerminalLine("pass", `[OK] Step ${currentIdx + 1}: ${steps[currentIdx]}`);

            currentIdx++;
            this.animationTimer = setTimeout(tick, 700);
        };

        this.animationTimer = setTimeout(tick, 600);
    }

    appendTerminalLine(type, text) {
        const term = this.container.querySelector('#terminal-content');
        if (!term) return;

        const line = document.createElement('div');
        line.className = 'trace-line-item';
        
        if (type === 'info') line.classList.add('text-muted');
        else if (type === 'pass') line.classList.add('pass');
        else if (type === 'fail') line.classList.add('fail');
        else if (type === 'success') line.classList.add('text-green');
        else if (type === 'critical') line.classList.add('text-pink');

        line.textContent = text;
        term.appendChild(line);

        // Micro animation trigger
        setTimeout(() => line.classList.add('visible'), 50);

        // Scroll
        const termParent = this.container.querySelector('#terminal-diagnostics');
        termParent.scrollTop = termParent.scrollHeight;
    }

    mountDiagnosticHUD(failingStepString, ruleDiag, llmDiag, llmPayload) {
        const hudTarget = this.container.querySelector('#diagnostic-hud-target');
        if (!hudTarget) return;

        // Check Agreement vs Disagreement
        // Agreement is when they diagnose the same misconception code
        const isAgreement = ruleDiag && llmDiag && ruleDiag.code === llmDiag.diagnosedMisconceptionCode;

        if (isAgreement) {
            window.logTerminal('SYSTEM', `AI diagnostic alignment: Symbolic and Neural modules AGREE.`);
            hudTarget.innerHTML = `
                <div class="diagnosis-hud agree">
                    <div class="diagnosis-status-header">
                        <div class="title-icon-wrap">
                            <span class="status-badge agree-badge">COMPILER ALIGNED</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span style="font-size:0.7rem; color:var(--text-secondary)">LLM CONFIDENCE:</span>
                            <div class="gauge-container">
                                <svg class="gauge-svg" width="50" height="50">
                                    <circle cx="25" cy="25" r="20" class="gauge-bg" />
                                    <circle cx="25" cy="25" r="20" class="gauge-val" style="stroke-dashoffset: ${125.6 - (125.6 * llmDiag.confidenceScore)}" />
                                </svg>
                                <div class="gauge-text">${Math.round(llmDiag.confidenceScore * 100)}%</div>
                            </div>
                        </div>
                    </div>

                    <div class="evidence-box">
                        <span style="color:var(--text-secondary)">Evidence Found:</span>
                        <div style="margin-top:4px; font-size:0.9rem;">
                            ${this.highlightEvidence(failingStepString, llmDiag.evidenceSubstring)}
                        </div>
                    </div>

                    <div class="hypothesis-row" style="margin-bottom:12px;">
                        <div class="hyp-card" style="border-left: 3px solid var(--color-green)">
                            <div class="hyp-source">DIAGNOSED BUG</div>
                            <div class="hyp-name text-green">${ruleDiag.name}</div>
                            <div class="hyp-source" style="margin-top:6px; line-height:1.3">${ruleDiag.description}</div>
                        </div>
                    </div>

                    <button class="btn-primary" id="trigger-patch-btn" style="width: 100%; display:flex; justify-content:center;">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                        </svg>
                        Deploy 30-Second Micro-Patch
                    </button>
                </div>
            `;

            // Wire Patch click listener
            hudTarget.querySelector('#trigger-patch-btn').addEventListener('click', () => {
                this.onPatchTrigger(ruleDiag.code);
            });

        } else {
            // Disagreement
            window.logTerminal('SYSTEM', `AI diagnostic hazard: Neural (${llmDiag.diagnosedMisconceptionCode}) and Symbolic (${ruleDiag ? ruleDiag.code : 'UNKNOWN'}) DISAGREE.`);
            hudTarget.innerHTML = `
                <div class="diagnosis-hud disagree">
                    <div class="diagnosis-status-header">
                        <span class="status-badge disagree-badge">AI DISAGREEMENT DETECTED</span>
                        <span class="text-orange" style="font-family:var(--font-mono); font-size:0.75rem;">TRIAGE FLAGGED</span>
                    </div>

                    <p style="font-size:0.78rem; color:var(--text-secondary); line-height:1.4; margin-bottom:10px;">
                        The symbolic graph and neural parser disagree on Casey's logic. Rather than faking certainty, this conflict has been isolated for teacher review.
                    </p>

                    <div class="hypothesis-row">
                        <!-- Symbolic graph prediction -->
                        <div class="hyp-card" style="border-left: 2px solid var(--color-cyan)">
                            <div class="hyp-source">SYMBOLIC RULE GRAPH</div>
                            <div class="hyp-name text-cyan">${ruleDiag ? ruleDiag.name : "Unmapped Shift"}</div>
                            <div class="hyp-confidence text-cyan">Confidence: 95%</div>
                        </div>
                        
                        <!-- LLM prediction -->
                        <div class="hyp-card" style="border-left: 2px solid var(--color-pink)">
                            <div class="hyp-source">NEURAL LLM PARSER</div>
                            <div class="hyp-name text-pink">${llmDiag.misconceptionName}</div>
                            <div class="hyp-confidence text-pink">Confidence: ${Math.round(llmDiag.confidenceScore * 100)}%</div>
                        </div>
                    </div>

                    <button class="triage-action-button" id="submit-triage-btn">
                        Submit Conflict to Teacher Triage Queue
                    </button>
                </div>
            `;

            // Wire Triage click listener
            hudTarget.querySelector('#submit-triage-btn').addEventListener('click', (e) => {
                const btn = e.target;
                btn.disabled = true;
                btn.textContent = "Disagreement Logged in Dashboard";
                btn.style.borderColor = "var(--text-muted)";
                btn.style.color = "var(--text-secondary)";
                btn.style.background = "rgba(255,255,255,0.05)";
                
                // Fire callback to triage queue in dashboard
                this.onTriageTrigger({
                    studentName: llmPayload.result.student || "Casey Vance",
                    problemId: llmPayload.result.problemId || problem.id,
                    equation: problem.equation,
                    steps: steps,
                    failingStep: failingStepString,
                    ruleModel: ruleDiag ? { code: ruleDiag.code, name: ruleDiag.name } : { code: "CLT", name: "Combining Unlike Terms" },
                    llmModel: { code: llmDiag.diagnosedMisconceptionCode, name: llmDiag.misconceptionName, confidence: llmDiag.confidenceScore, explanation: llmDiag.reasoningExplanation }
                });
            });
        }
    }

    highlightEvidence(fullStepStr, evidenceStr) {
        if (!evidenceStr) return fullStepStr;
        
        // Remove spaces for robust comparison
        const normFull = fullStepStr.replace(/\s+/g, '');
        const normEv = evidenceStr.replace(/\s+/g, '');

        const evIdx = normFull.indexOf(normEv);
        if (evIdx === -1) {
            // Fallback: search raw substring
            const rawIdx = fullStepStr.indexOf(evidenceStr);
            if (rawIdx === -1) return fullStepStr;
            return fullStepStr.replace(evidenceStr, `<span class="evidence-highlight">${evidenceStr}</span>`);
        }

        // Reconstruct highlighting on full string preserving spaces
        // We find the character boundaries in the original step string
        let startCharIdx = -1;
        let endCharIdx = -1;
        
        let matchCounter = 0;
        for (let i = 0; i < fullStepStr.length; i++) {
            if (fullStepStr[i] === ' ') continue;
            if (matchCounter === evIdx) {
                startCharIdx = i;
            }
            if (matchCounter === evIdx + normEv.length - 1) {
                endCharIdx = i + 1;
                break;
            }
            matchCounter++;
        }

        if (startCharIdx !== -1 && endCharIdx !== -1) {
            const pre = fullStepStr.substring(0, startCharIdx);
            const mid = fullStepStr.substring(startCharIdx, endCharIdx);
            const post = fullStepStr.substring(endCharIdx);
            return `${pre}<span class="evidence-highlight">${mid}</span>${post}`;
        }

        return fullStepStr;
    }
}
