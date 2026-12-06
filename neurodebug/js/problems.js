/* ==========================================================================
   NEURODEBUG PROBLEMS & ATTEMPTS DATABASE
   Defines the mathematical challenges and preset student solutions.
   ========================================================================== */

export const PROBLEMS = [
    {
        id: "prob_1",
        title: "Distribution & Variables",
        equation: "3(x - 4) = 5x + 2",
        targetVariable: "x",
        correctSolution: [
            "3(x - 4) = 5x + 2",
            "3x - 12 = 5x + 2",
            "3x - 5x = 2 + 12",
            "-2x = 14",
            "x = -7"
        ],
        attempts: [
            {
                id: "att_1_correct",
                name: "Correct Baseline",
                student: "Alex Rivera",
                steps: [
                    "3(x - 4) = 5x + 2",
                    "3x - 12 = 5x + 2",
                    "3x - 5x = 2 + 12",
                    "-2x = 14",
                    "x = -7"
                ],
                meta: "Baseline correct steps."
            },
            {
                id: "att_1_signflip",
                name: "Attempt A: Sign-Flip Bug (Agreement)",
                student: "Jordan Taylor",
                steps: [
                    "3(x - 4) = 5x + 2",
                    "3x - 12 = 5x + 2",
                    "3x - 5x = 2 - 12", // Moved -12, kept -12
                    "-2x = -10",
                    "x = 5"
                ],
                meta: "Common sign inversion error when shifting constants."
            },
            {
                id: "att_1_distribute",
                name: "Attempt C: Distributive Bug (Agreement)",
                student: "Taylor Smith",
                steps: [
                    "3(x - 4) = 5x + 2",
                    "3x - 4 = 5x + 2",  // Forgot to multiply 3 * -4
                    "3x - 5x = 2 + 4",
                    "-2x = 6",
                    "x = -3"
                ],
                meta: "Failure to distribute the multiplier to the constant."
            },
            {
                id: "att_1_ambiguous",
                name: "Attempt B: Ambiguous Step (Disagreement)",
                student: "Casey Vance",
                steps: [
                    "3(x - 4) = 5x + 2",
                    "3x - 12 = 5x + 2",
                    "3x - 5x = 10",     // Confusing: where did 10 come from? Is it 12 - 2, or sign error + division?
                    "-2x = 10",
                    "x = -5"
                ],
                meta: "Ambiguous step that splits rule checks and LLM interpretation."
            }
        ]
    },
    {
        id: "prob_2",
        title: "Negative Distribution",
        equation: "-2(x - 3) = 4x + 18",
        targetVariable: "x",
        correctSolution: [
            "-2(x - 3) = 4x + 18",
            "-2x + 6 = 4x + 18",
            "-2x - 4x = 18 - 6",
            "-6x = 12",
            "x = -2"
        ],
        attempts: [
            {
                id: "att_2_negdist",
                name: "Attempt A: Negative Distribute Bug (Agreement)",
                student: "Morgan Finch",
                steps: [
                    "-2(x - 3) = 4x + 18",
                    "-2x - 6 = 4x + 18", // Distributing negative to negative became negative
                    "-2x - 4x = 18 + 6",
                    "-6x = 24",
                    "x = -4"
                ],
                meta: "Negative sign distribution error inside parentheses."
            },
            {
                id: "att_2_coefdiv",
                name: "Attempt B: Coefficient Subtract (Disagreement)",
                student: "Dana Miller",
                steps: [
                    "-2(x - 3) = 4x + 18",
                    "-2x + 6 = 4x + 18",
                    "-6x = 12",
                    "x = 12 + 6"        // Instead of dividing by -6, added 6
                ],
                meta: "Treating a multiplicative coefficient as an additive term."
            }
        ]
    }
];

export function getProblemById(id) {
    return PROBLEMS.find(p => p.id === id) || PROBLEMS[0];
}
