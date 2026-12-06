/* ==========================================================================
   NEURODEBUG MICRO-LESSON PATCH COMPONENT
   Renders high-fidelity, interactive 30-second simulations to fix misconceptions.
   ========================================================================== */

export class PatchComponent {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
    }

    reset() {
        this.container.innerHTML = "";
    }

    renderPatch(misconceptionCode) {
        this.reset();
        
        let patchHTML = "";
        if (misconceptionCode === "SF") {
            patchHTML = this.getScaleBalanceHTML();
        } else if (misconceptionCode === "DE") {
            patchHTML = this.getDistributionBlocksHTML();
        } else {
            // Default generic patch
            patchHTML = this.getGenericPatchHTML(misconceptionCode);
        }

        const wrapper = document.createElement('div');
        wrapper.className = 'patch-overlay-panel';
        wrapper.innerHTML = `
            <div class="patch-box">
                <div class="patch-header">
                    <svg class="patch-icon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm0-4h-2v-4h2v4zm0-6h-2V7h2v2z"/>
                    </svg>
                    <span>COGNITIVE PATCH DEPLOYED // INTERACTIVE RE-TRAINING</span>
                </div>
                ${patchHTML}
            </div>
        `;

        this.container.appendChild(wrapper);
        
        // Initialize interactive events based on patch type
        if (misconceptionCode === "SF") {
            this.initScaleSimulation();
        } else if (misconceptionCode === "DE") {
            this.initDistributionSimulation();
        }
    }

    // 1. Balance Scale Simulation for Sign-Flip Bugs
    getScaleBalanceHTML() {
        return `
            <p class="patch-lesson-text">
                <strong>Concept: Balanced Equations.</strong> An equation is like a balance scale. To shift a value (like <span class="text-pink">-12</span>) to the other side, you must apply the <strong>inverse operation</strong> (+12) to both sides to maintain equity.
            </p>
            
            <div class="patch-simulation-container">
                <div class="balance-scale-wrap">
                    <!-- Equation values overlay -->
                    <div class="scale-equation-overlay">
                        <span id="eq-lhs" class="text-cyan">3x - 12</span>
                        <span id="eq-rhs" class="text-pink">5x + 2</span>
                    </div>

                    <!-- Physical scale drawing -->
                    <div class="scale-beam-group" id="scale-beam-node" style="transform: rotate(-10deg);">
                        <!-- Left scale pan -->
                        <div class="scale-pan left">
                            <div class="scale-weight-wrap left-weights" id="left-weights-list">
                                <div class="math-weight x-block">x</div>
                                <div class="math-weight x-block">x</div>
                                <div class="math-weight x-block">x</div>
                                <div class="math-weight const-neg">-12</div>
                            </div>
                        </div>

                        <!-- Main balancing cross-beam -->
                        <div class="scale-beam"></div>

                        <!-- Right scale pan -->
                        <div class="scale-pan right">
                            <div class="scale-weight-wrap right-weights" id="right-weights-list">
                                <div class="math-weight x-block">x</div>
                                <div class="math-weight x-block">x</div>
                                <div class="math-weight x-block">x</div>
                                <div class="math-weight x-block">x</div>
                                <div class="math-weight x-block">x</div>
                                <div class="math-weight const-block">+2</div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="scale-pillar"></div>
                    <div class="scale-base"></div>
                </div>
            </div>

            <div class="scale-slider-row">
                <input type="range" class="patch-slider" id="scale-slider" min="0" max="100" value="0">
                <span class="scale-status-lbl text-pink" id="scale-status-text">TILTED</span>
            </div>
        `;
    }

    initScaleSimulation() {
        const slider = this.container.querySelector('#scale-slider');
        const scaleBeam = this.container.querySelector('#scale-beam-node');
        const eqLHS = this.container.querySelector('#eq-lhs');
        const eqRHS = this.container.querySelector('#eq-rhs');
        const statusText = this.container.querySelector('#scale-status-text');
        
        const leftWeights = this.container.querySelector('#left-weights-list');
        const rightWeights = this.container.querySelector('#right-weights-list');

        slider.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            
            // Adjust tilt from -10deg (tilted left/uneven) to 0deg (perfectly balanced)
            const currentRotation = -10 + (val / 10);
            scaleBeam.style.transform = `rotate(${currentRotation}deg)`;

            if (val < 30) {
                // Initial state
                eqLHS.innerHTML = `3x - 12`;
                eqRHS.innerHTML = `5x + 2`;
                statusText.textContent = "TILTED";
                statusText.className = "scale-status-lbl text-pink";
                
                // Reset weights
                leftWeights.innerHTML = `
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight const-neg">-12</div>
                `;
                rightWeights.innerHTML = `
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight const-block">+2</div>
                `;
            } else if (val >= 30 && val < 85) {
                // Adding +12 to both sides
                eqLHS.innerHTML = `3x - 12 <span class="text-green">+ 12</span>`;
                eqRHS.innerHTML = `5x + 2 <span class="text-green">+ 12</span>`;
                statusText.textContent = "BALANCING";
                statusText.className = "scale-status-lbl text-cyan";

                leftWeights.innerHTML = `
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight const-neg">-12</div>
                    <div class="math-weight const-block" style="border:1px solid var(--color-green)">+12</div>
                `;
                rightWeights.innerHTML = `
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight const-block">+2</div>
                    <div class="math-weight const-block" style="border:1px solid var(--color-green)">+12</div>
                `;
            } else {
                // Balanced and simplified
                eqLHS.innerHTML = `3x`;
                eqRHS.innerHTML = `5x + 14`;
                statusText.textContent = "BALANCED";
                statusText.className = "scale-status-lbl text-green";

                leftWeights.innerHTML = `
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                `;
                rightWeights.innerHTML = `
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight const-block">+14</div>
                `;
                
                // Small success animation trigger
                if (val === 100) {
                    scaleBeam.style.transform = `rotate(0deg)`;
                    window.logTerminal('STUDENT', `Jordan resolved scale transposition mismatch!`);
                }
            }
        });
    }

    // 2. Distribution Model Simulation for Parentheses Bugs
    getDistributionBlocksHTML() {
        return `
            <p class="patch-lesson-text">
                <strong>Concept: Distribution Multiplier.</strong> The outside factor <span class="text-green">3</span> acts as a multiplier for <em>every individual term</em> inside the grouping parentheses.
            </p>
            
            <div class="patch-simulation-container">
                <div class="dist-blocks-wrap">
                    <!-- Multiplier outside -->
                    <div class="multiplier-box" id="dist-multiplier">3 ×</div>
                    
                    <!-- Parentheses bag -->
                    <div class="parentheses-box" id="dist-bag">
                        <!-- Curved SVG distribution arrows -->
                        <svg class="dist-arrow" width="120" height="20" id="dist-arrow-svg" style="display:none;">
                            <path d="M 10 20 Q 30 5 60 20" stroke="var(--color-green)" stroke-width="2" fill="none"/>
                            <path d="M 10 20 Q 50 0 110 20" stroke="var(--color-green)" stroke-width="2" fill="none"/>
                        </svg>

                        <div class="dist-term" id="term-x">
                            <span class="dist-term-val">x</span>
                            <div class="term-visual-blocks" id="vis-x">
                                <div class="math-weight x-block">x</div>
                            </div>
                        </div>
                        
                        <div class="dist-term" id="term-const">
                            <span class="dist-term-val">-4</span>
                            <div class="term-visual-blocks" id="vis-const">
                                <div class="math-weight const-neg">-4</div>
                            </div>
                        </div>
                    </div>

                    <div style="font-family:var(--font-mono); font-size:0.9rem; font-weight:700; color:var(--color-cyan)" id="dist-formula-text">
                        3(x - 4)
                    </div>
                </div>
            </div>

            <div class="scale-slider-row">
                <input type="range" class="patch-slider" id="dist-slider" min="0" max="100" value="0">
                <span class="scale-status-lbl text-pink" id="dist-status-text">LOCKED</span>
            </div>
        `;
    }

    initDistributionSimulation() {
        const slider = this.container.querySelector('#dist-slider');
        const multiplier = this.container.querySelector('#dist-multiplier');
        const arrows = this.container.querySelector('#dist-arrow-svg');
        const visX = this.container.querySelector('#vis-x');
        const visConst = this.container.querySelector('#vis-const');
        const formula = this.container.querySelector('#dist-formula-text');
        const statusText = this.container.querySelector('#dist-status-text');

        slider.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            
            if (val < 25) {
                arrows.style.display = "none";
                multiplier.style.transform = "scale(1)";
                statusText.textContent = "LOCKED";
                statusText.className = "scale-status-lbl text-pink";
                formula.innerHTML = `3(x - 4)`;
                
                visX.innerHTML = `<div class="math-weight x-block">x</div>`;
                visConst.innerHTML = `<div class="math-weight const-neg">-4</div>`;
            } else if (val >= 25 && val < 75) {
                // Show distribution actions (arrows drawing)
                arrows.style.display = "block";
                multiplier.style.transform = "scale(1.15)";
                statusText.textContent = "DISTRIBUTING";
                statusText.className = "scale-status-lbl text-cyan";
                formula.innerHTML = `<span class="text-green">3(x)</span> + <span class="text-green">3(-4)</span>`;
                
                visX.innerHTML = `
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block" style="border: 1px solid var(--color-green)">x</div>
                    <div class="math-weight x-block" style="border: 1px solid var(--color-green)">x</div>
                `;
                visConst.innerHTML = `
                    <div class="math-weight const-neg">-4</div>
                    <div class="math-weight const-neg" style="border: 1px solid var(--color-green)">-4</div>
                    <div class="math-weight const-neg" style="border: 1px solid var(--color-green)">-4</div>
                `;
            } else {
                // Multiplying done, bag simplified
                arrows.style.display = "none";
                multiplier.style.transform = "scale(0.8)";
                multiplier.style.opacity = "0.5";
                statusText.textContent = "PATCHED";
                statusText.className = "scale-status-lbl text-green";
                formula.innerHTML = `<span class="text-green">3x - 12</span>`;

                visX.innerHTML = `
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                    <div class="math-weight x-block">x</div>
                `;
                visConst.innerHTML = `
                    <div class="math-weight const-neg">-12</div>
                `;

                if (val === 100) {
                    window.logTerminal('STUDENT', `Taylor completed visual area multiplication patch!`);
                }
            }
        });
    }

    // 3. Fallback General lesson HTML
    getGenericPatchHTML(misconceptionCode) {
        return `
            <p class="patch-lesson-text">
                <strong>Concept: Logical Verification.</strong> A cognitive compiler discrepancy was patched by checking rule constraints for code: <strong>${misconceptionCode}</strong>.
            </p>
            <div class="patch-simulation-container" style="color:var(--color-green); font-family:var(--font-mono); font-size:0.8rem; display:flex; flex-direction:column; gap:6px; align-items:flex-start; padding:20px;">
                <div>[OK] Running symbolic repair checker...</div>
                <div>[OK] Deploying synthetic rule lesson vectors.</div>
                <div class="text-white">Reasoning rule applied: Multiply or divide both sides by equivalent factors, maintaining algebraic balance equations.</div>
            </div>
            <div style="text-align:right;">
                <button class="btn-secondary" onclick="this.closest('.patch-overlay-panel').remove(); window.logTerminal('SYSTEM', 'Generic patch dismissed.');">Dismiss Patch</button>
            </div>
        `;
    }
}
