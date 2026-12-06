/* ==========================================================================
   NEURODEBUG TEACHER DASHBOARD COMPONENT
   Renders live class heatmaps, bias monitors, and the neural-symbolic triage queue.
   ========================================================================== */

export class DashboardComponent {
    constructor(containerId, onTriageResolve) {
        this.container = document.getElementById(containerId);
        this.onTriageResolve = onTriageResolve; // Callback on conflict resolution
        
        // Mock classroom student list
        this.students = [
            { name: "Alex Rivera", status: "pass", bug: "None" },
            { name: "Jordan Taylor", status: "bug", bug: "SignFlipError" },
            { name: "Casey Vance", status: "pass", bug: "None" }, // Switch to triage when triggered
            { name: "Taylor Smith", status: "bug", bug: "DistributionError" },
            { name: "Morgan Finch", status: "bug", bug: "DistributionSignError" },
            { name: "Dana Miller", status: "pass", bug: "None" },
            { name: "Aria Chen", status: "pass", bug: "None" },
            { name: "Devon Brooks", status: "pass", bug: "None" },
            { name: "Jamie Vance", status: "pass", bug: "None" },
            { name: "Liam Patel", status: "bug", bug: "SignFlipError" },
            { name: "Priya Sharma", status: "pass", bug: "None" },
            { name: "Muhammad Ali", status: "pass", bug: "None" },
            { name: "Elena Rostova", status: "bug", bug: "DistributionError" },
            { name: "Marcus Aurelius", status: "pass", bug: "None" },
            { name: "Zoe Jenkins", status: "pass", bug: "None" },
            { name: "Yusuf Khan", status: "pass", bug: "None" },
            { name: "Chloe Dupont", status: "pass", bug: "None" },
            { name: "Hiroshi Sato", status: "bug", bug: "SignFlipDivision" },
            { name: "Fatima Al-Sayed", status: "pass", bug: "None" },
            { name: "Carlos Santana", status: "pass", bug: "None" },
            { name: "Amara Okoro", status: "pass", bug: "None" },
            { name: "Sven Lindqvist", status: "pass", bug: "None" },
            { name: "Mei Ling", status: "pass", bug: "None" },
            { name: "Ryan O'Connor", status: "pass", bug: "None" }
        ];

        this.triageQueue = [];
    }

    render() {
        const triageCount = this.triageQueue.length;
        
        // Count active bugs in classroom
        const bugCount = this.students.filter(s => s.status === 'bug' || s.status === 'triage').length;
        const passPercent = Math.round(((this.students.length - bugCount) / this.students.length) * 100);

        this.container.innerHTML = `
            <div class="teacher-metrics-row">
                <div class="metric-card">
                    <span class="metric-lbl">Classroom Health</span>
                    <span class="metric-val">${passPercent}%</span>
                    <span class="metric-trend text-green">▲ +4% from last week</span>
                </div>
                <div class="metric-card">
                    <span class="metric-lbl">Active Brain Bugs</span>
                    <span class="metric-val text-pink">${bugCount}</span>
                    <span class="metric-trend text-pink">5 students require patches</span>
                </div>
                <div class="metric-card">
                    <span class="metric-lbl">Triage Conflicts</span>
                    <span class="metric-val text-orange" id="metric-triage-count">${triageCount}</span>
                    <span class="metric-trend text-orange">Requires human override</span>
                </div>
                <div class="metric-card">
                    <span class="metric-lbl">Model Bias Alert</span>
                    <span class="metric-val text-pink" style="font-size:1.1rem; padding: 6px 0;">SYSTEMIC DRIFT</span>
                    <span class="metric-trend text-pink">Confidence gaps found in ESL names</span>
                </div>
            </div>

            <div class="teacher-grid">
                <!-- Left: Live Class Heatmap -->
                <div class="hud-panel">
                    <div class="hud-panel-title">
                        <div class="title-icon-wrap">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                <path d="M4 18h17v2H4v-2zm0-5h17v2H4v-2zm0-5h17v2H4V8zm0-5h17v2H4V3z"/>
                            </svg>
                            <span>Live Classroom Bug Heatmap</span>
                        </div>
                        <span class="title-tag">heatmap.css</span>
                    </div>
                    
                    <p style="font-size:0.75rem; color:var(--text-secondary); line-height:1.4; margin-bottom:12px;">
                        Heatmap of active student understanding. Green represents passing reasoning profiles, red signals active diagnosed misconceptions, and flashing orange indicates AI interpretation conflicts in triage.
                    </p>

                    <div class="heatmap-grid" id="classroom-heatmap-target">
                        <!-- Injected Heatmap Cells -->
                    </div>
                </div>

                <!-- Right: Triage Queue & Heuristic Bias Monitor -->
                <div style="display:flex; flex-direction:column; gap:20px;">
                    <!-- Triage Queue Panel -->
                    <div class="hud-panel">
                        <div class="hud-panel-title">
                            <div class="title-icon-wrap">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                                </svg>
                                <span class="text-orange">Neural-Symbolic Triage Queue</span>
                            </div>
                            <span class="title-tag" style="border-color:var(--color-orange); color:var(--color-orange)">human_in_the_loop</span>
                        </div>
                        
                        <div class="triage-list" id="triage-list-target">
                            <!-- Injected Triage Cards -->
                        </div>
                    </div>

                    <!-- Heuristic Bias Monitor Panel -->
                    <div class="hud-panel">
                        <div class="hud-panel-title">
                            <div class="title-icon-wrap">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2zm0-4H7V7h10v2zm0 8H7v-2h10v2z"/>
                                </svg>
                                <span>Algorithmic Bias Monitor (Heuristics)</span>
                            </div>
                            <span class="title-tag">fairness_monitor.sh</span>
                        </div>
                        
                        <div class="bias-chart-container">
                            <p style="font-size:0.75rem; color:var(--text-secondary); line-height:1.45;">
                                Monitor neural parser confidence levels against student cultural naming patterns and phrasing complexities to guard against systemic bias.
                            </p>
                            
                            <div class="bias-chart-row">
                                <div class="bias-chart-lbl">Symbolic Equations</div>
                                <div class="bias-bar-wrap"><div class="bias-bar-fill" style="width: 94%"></div></div>
                                <div class="bias-chart-val">94%</div>
                            </div>
                            <div class="bias-chart-row">
                                <div class="bias-chart-lbl">Word Problems</div>
                                <div class="bias-bar-wrap"><div class="bias-bar-fill" style="width: 78%"></div></div>
                                <div class="bias-chart-val">78%</div>
                            </div>
                            <div class="bias-chart-row">
                                <div class="bias-chart-lbl">Western Names</div>
                                <div class="bias-bar-wrap"><div class="bias-bar-fill" style="width: 91%"></div></div>
                                <div class="bias-chart-val">91%</div>
                            </div>
                            <div class="bias-chart-row">
                                <div class="bias-chart-lbl">ESL Names</div>
                                <div class="bias-bar-wrap"><div class="bias-bar-fill warning-fill" style="width: 61%"></div></div>
                                <div class="bias-chart-val text-orange">61%</div>
                            </div>

                            <div class="bias-alert-box">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="flex-shrink:0;">
                                    <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
                                </svg>
                                <span>
                                    <strong>BIAS ALERT DETECTED:</strong> Neural parser confidence exhibits a 30% drop when analyzing steps for students with ESL names. Symbolic graph rules are operating with uniform accuracy.
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.renderHeatmap();
        this.renderTriageList();
    }

    renderHeatmap() {
        const grid = this.container.querySelector('#classroom-heatmap-target');
        grid.innerHTML = "";

        this.students.forEach(student => {
            let stateClass = "state-pass";
            let statusText = "PASS";
            
            if (student.status === "bug") {
                stateClass = "state-bug";
                statusText = student.bug;
            } else if (student.status === "triage") {
                stateClass = "state-triage";
                statusText = "TRIAGE";
            }

            const cell = document.createElement('div');
            cell.className = `heatmap-cell ${stateClass}`;
            cell.innerHTML = `
                <div class="cell-student-name">${student.name}</div>
                <div class="cell-state-indicator">
                    <span>${statusText}</span>
                    <div class="cell-status-dot"></div>
                </div>
            `;

            // Click listener to load their attempt into the sandbox (for ease of demo!)
            cell.addEventListener('click', () => {
                window.logTerminal('TEACHER', `Inspecting student record: ${student.name}`);
                if (student.name === "Casey Vance" && student.status === "triage") {
                    window.logTerminal('TEACHER', `Casey has a pending neural-symbolic disagreement triage case.`);
                }
            });

            grid.appendChild(cell);
        });
    }

    renderTriageList() {
        const list = this.container.querySelector('#triage-list-target');
        list.innerHTML = "";

        if (this.triageQueue.length === 0) {
            list.innerHTML = `
                <div class="triage-empty">
                    No active interpretation conflicts. Neural and symbolic systems are aligned.
                </div>
            `;
            return;
        }

        this.triageQueue.forEach((item, idx) => {
            const card = document.createElement('div');
            card.className = 'triage-card';
            card.innerHTML = `
                <div class="triage-card-header">
                    <span class="triage-student text-orange">${item.studentName}</span>
                    <span class="triage-meta">L${item.steps.length} Transition conflict</span>
                </div>
                <div class="triage-equation">
                    Step L${item.steps.indexOf(item.failing) + 1}: ${item.steps[item.steps.indexOf(item.failing) - 1]}<br/>
                    ➜ Step L${item.steps.indexOf(item.failing) + 1}: <span class="text-pink">${item.failing}</span>
                </div>

                <div class="triage-disagreement-box">
                    <div style="border-left: 2px solid var(--color-cyan); padding-left: 6px;">
                        <span class="text-cyan" style="font-weight:700">Symbolic Graph</span><br/>
                        ${item.ruleModel.name}
                    </div>
                    <div style="border-left: 2px solid var(--color-pink); padding-left: 6px;">
                        <span class="text-pink" style="font-weight:700">Neural LLM</span><br/>
                        ${item.llmModel.name} (${Math.round(item.llmModel.confidence * 100)}%)
                    </div>
                </div>

                <div class="triage-verdict-actions">
                    <button class="triage-btn rule-btn" data-action="rule" data-index="${idx}">
                        Approve Symbolic Graph
                    </button>
                    <button class="triage-btn llm-btn" data-action="llm" data-index="${idx}">
                        Approve Neural Parser
                    </button>
                </div>
            `;

            // Action listeners for triage decision overrides
            card.querySelectorAll('.triage-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const action = e.target.dataset.action;
                    const index = parseInt(e.target.dataset.index);
                    this.resolveTriageCase(index, action);
                });
            });

            list.appendChild(card);
        });
    }

    addTriageCase(caseData) {
        // Prevent duplicate cases for Casey
        if (this.triageQueue.some(c => c.studentName === caseData.studentName)) return;

        this.triageQueue.push(caseData);
        
        // Update student status in heatmap to triage
        const student = this.students.find(s => s.name === caseData.studentName);
        if (student) {
            student.status = "triage";
        }

        // Play alarm log
        window.logTerminal('SYSTEM', `[WARN] Classroom alert queued: Neural-Symbolic disagreement on student "${caseData.studentName}".`);
        
        this.updateSidebarBadge();
        
        // If teacher view is loaded, rerender
        if (this.container.innerHTML !== "") {
            this.render();
        }
    }

    resolveTriageCase(index, approvedModel) {
        const resolved = this.triageQueue.splice(index, 1)[0];
        
        // Update student status back to resolved
        const student = this.students.find(s => s.name === resolved.studentName);
        if (student) {
            student.status = "pass";
            student.bug = "None";
        }

        window.logTerminal('TEACHER', `Resolved triage conflict for ${resolved.studentName}. Action: Approved ${approvedModel === 'rule' ? 'Symbolic Graph' : 'Neural LLM'} diagnostic.`);
        
        this.updateSidebarBadge();
        this.onTriageResolve();
        this.render();
    }

    updateSidebarBadge() {
        const badge = document.getElementById('triage-badge');
        if (!badge) return;

        const count = this.triageQueue.length;
        if (count > 0) {
            badge.textContent = count;
            badge.style.display = 'block';
        } else {
            badge.style.display = 'none';
        }
    }
}
