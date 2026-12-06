/* ==========================================================================
   NEURODEBUG LLM DIAGNOSTIC SIMULATOR
   Mocks LLM inference with structured output schema, evidence, and prompts.
   ========================================================================== */

// The system prompt template designed to force JSON evidence outputs
export const LLM_SYSTEM_PROMPT = `
You are a cognitive parser debugger for human mathematical reasoning.
Your task is to analyze a student's step-by-step math reasoning, identify where they made a logical error, and diagnose the underlying misconception.

CRITICAL REQUIREMENTS:
1. You must pinpoint the exact step index where the reasoning first broke.
2. You must extract the specific mathematical substring/expression that contains the error as evidence.
3. You must calculate a confidence score (0.0 to 1.0) based on how clearly the error matches typical misconception profiles.
4. You must output your diagnosis in a strict JSON format matching the schema below.

JSON SCHEMA:
{
  "failingStepIndex": integer,
  "diagnosedMisconceptionCode": "SF" | "DE" | "DSE" | "CLT" | "CDE" | "ASC" | "SFD" | "OOI" | "RDE" | "EBV" | "UNKNOWN",
  "misconceptionName": "string",
  "confidenceScore": float,
  "evidenceSubstring": "string",
  "reasoningExplanation": "string"
}
`;

// Helper to generate the exact prompt sent to the LLM
export function generateUserPrompt(problemEquation, steps) {
    return `
PROBLEM: Solve for x: ${problemEquation}

STUDENT STEPS:
${steps.map((step, idx) => `Step ${idx + 1}: ${step}`).join('\n')}

Analyze the transition between steps and return the JSON payload diagnostic.
`;
}

// Database of simulated LLM diagnostic outputs matching student attempts
const SIMULATED_LLM_RESPONSES = {
    // Jordan Taylor: Sign-Flip (Agreement)
    "att_1_signflip": {
        failingStepIndex: 2, // Step 3: 3x - 5x = 2 - 12 (1-indexed index 2)
        diagnosedMisconceptionCode: "SF",
        misconceptionName: "Sign-Flip Transposition Error",
        confidenceScore: 0.94,
        evidenceSubstring: "2 - 12",
        reasoningExplanation: "The student shifted the constant term -12 from the left side of the equation to the right side but failed to invert the subtraction to addition, keeping it as -12."
    },
    
    // Taylor Smith: Distributive Bug (Agreement)
    "att_1_distribute": {
        failingStepIndex: 1, // Step 2: 3x - 4 = 5x + 2
        diagnosedMisconceptionCode: "DE",
        misconceptionName: "Distributive Failure",
        confidenceScore: 0.96,
        evidenceSubstring: "3x - 4",
        reasoningExplanation: "The student multiplied the coefficient 3 with the variable x, but failed to multiply it with the constant -4 inside the parentheses, resulting in -4 instead of -12."
    },
    
    // Casey Vance: Ambiguous Step (Disagreement - LLM guess vs Rule Graph)
    "att_1_ambiguous": {
        failingStepIndex: 2, // Step 3: 3x - 5x = 10
        diagnosedMisconceptionCode: "SF", // LLM guesses Sign Flip with lower confidence
        misconceptionName: "Sign-Flip Transposition Error",
        confidenceScore: 0.65,
        evidenceSubstring: "= 10",
        reasoningExplanation: "The student wrote 10 on the RHS. The model guesses they did 12 - 2 = 10 (a combination of sign flip and sub-arithmetic), but it is highly ambiguous and requires human verification."
    },

    // Morgan Finch: Negative Distribution (Agreement)
    "att_2_negdist": {
        failingStepIndex: 1, // Step 2: -2x - 6 = 4x + 18
        diagnosedMisconceptionCode: "DSE",
        misconceptionName: "Negative Distribution Sign Flip",
        confidenceScore: 0.92,
        evidenceSubstring: "-2x - 6",
        reasoningExplanation: "The student distributed -2 inside the parentheses (x - 3). While multiplying -2 * x correctly yielded -2x, multiplying -2 * -3 incorrectly yielded -6, missing the negative-negative flip to +6."
    },

    // Dana Miller: Coefficient Subtract (Disagreement)
    "att_2_coefdiv": {
        failingStepIndex: 3, // Step 4: x = 12 + 6
        diagnosedMisconceptionCode: "ASC", // LLM guess
        misconceptionName: "Coefficient Addition Error",
        confidenceScore: 0.58,
        evidenceSubstring: "12 + 6",
        reasoningExplanation: "Instead of dividing 12 by the coefficient -6, the student inverted the negative sign and added 6 to the RHS. The model is moderately confident, but symbolic verification flagged division mechanics."
    }
};

/**
 * Runs simulated LLM diagnostic engine.
 * Returns the structured JSON, together with the rendered prompt for display.
 */
export function runLLMAnalysis(attemptId, problemEquation, steps) {
    const response = SIMULATED_LLM_RESPONSES[attemptId] || {
        failingStepIndex: -1,
        diagnosedMisconceptionCode: "UNKNOWN",
        misconceptionName: "Unknown Error",
        confidenceScore: 0.0,
        evidenceSubstring: "",
        reasoningExplanation: "No matching attempt trace found in simulation workspace."
    };

    const userPrompt = generateUserPrompt(problemEquation, steps);

    return {
        promptSent: userPrompt.trim(),
        systemPrompt: LLM_SYSTEM_PROMPT.trim(),
        result: response
    };
}
