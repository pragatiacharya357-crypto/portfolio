/* ==========================================================================
   NEURODEBUG SYMBOLIC MISCONCEPTION GRAPH
   Contains rule-based logic to analyze algebraic steps and identify errors.
   ========================================================================== */

// Class representing a misconception diagnostic rule
class MisconceptionRule {
    constructor(code, name, category, description, checkFn) {
        this.code = code;
        this.name = name;
        this.category = category;
        this.description = description;
        this.checkFn = checkFn;
    }
}

// Helper to clean and normalize mathematical terms
function cleanString(str) {
    return str.replace(/\s+/g, '').replace(/−/g, '-');
}

// Simple algebraic tokenizer to extract constants, coefficients, and parentheses
function parseEquationSide(sideStr) {
    const side = cleanString(sideStr);
    
    let parsed = {
        hasParentheses: false,
        multiplier: 0,
        insideVar: '',
        insideConst: 0,
        varCoeffs: [], // Array of coefficients of x
        constants: [],  // Array of standalone numbers
        raw: side
    };

    // Check for parentheses pattern like "3(x-4)" or "-2(x+3)"
    const parenRegex = /(-?\d*)\(([^)]+)\)/;
    const parenMatch = side.match(parenRegex);
    if (parenMatch) {
        parsed.hasParentheses = true;
        let multStr = parenMatch[1];
        if (multStr === "" || multStr === "+") parsed.multiplier = 1;
        else if (multStr === "-") parsed.multiplier = -1;
        else parsed.multiplier = parseInt(multStr);

        const inside = parenMatch[2];
        const xMatch = inside.match(/(-?\d*)x/);
        if (xMatch) {
            let xCoeffStr = xMatch[1];
            if (xCoeffStr === "" || xCoeffStr === "+") parsed.insideVarCoeff = 1;
            else if (xCoeffStr === "-") parsed.insideVarCoeff = -1;
            else parsed.insideVarCoeff = parseInt(xCoeffStr);
        } else {
            parsed.insideVarCoeff = 0;
        }

        // Constant inside parentheses
        const constMatch = inside.replace(/-?\d*x/, '').match(/^[+-]?\d+/);
        if (constMatch) {
            parsed.insideConst = parseInt(constMatch[0]);
        }

        // Clean parenthetical expression from remaining parsing
        const cleanedSide = side.replace(parenRegex, '');
        parseTerms(cleanedSide, parsed);
    } else {
        parseTerms(side, parsed);
    }

    return parsed;
}

function parseTerms(termStr, parsedObj) {
    if (!termStr) return;
    
    // Find all terms with x, e.g. +5x, -3x, x
    const xTerms = termStr.match(/[+-]?\d*x/g) || [];
    xTerms.forEach(term => {
        let coeffStr = term.replace('x', '');
        let coeff = 0;
        if (coeffStr === "" || coeffStr === "+") coeff = 1;
        else if (coeffStr === "-") coeff = -1;
        else coeff = parseInt(coeffStr);
        parsedObj.varCoeffs.push(coeff);
    });

    // Find all standalone numbers
    // Remove the x terms first
    const cleanForConsts = termStr.replace(/[+-]?\d*x/g, '');
    const constTerms = cleanForConsts.match(/[+-]?\d+/g) || [];
    constTerms.forEach(term => {
        parsedObj.constants.push(parseInt(term));
    });
}

// Build the collection of rules
const MISCONCEPTION_RULES = [
    // 1. Distribution Error
    new MisconceptionRule(
        "DE",
        "Distributive Failure",
        "distribution",
        "Multiplied the coefficient outside the parentheses to the variable, but forgot to distribute it to the constant.",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            // Check if step 1 has parentheses like A(x + B) and step 2 expanded it to Ax + B instead of Ax + AB
            if (s1_lhs.hasParentheses) {
                const expectedProduct = s1_lhs.multiplier * s1_lhs.insideConst;
                // If the student kept the original constant instead of multiplying:
                const step2LHSConsts = s2_lhs.constants;
                if (step2LHSConsts.includes(s1_lhs.insideConst) && !step2LHSConsts.includes(expectedProduct)) {
                    return true;
                }
            }
            return false;
        }
    ),

    // 2. Negative Distribution Sign Error
    new MisconceptionRule(
        "DSE",
        "Negative Distribution Sign Flip",
        "distribution",
        "Failed to distribute the negative sign to the constant term inside the parentheses (e.g. -2(x - 3) became -2x - 6 instead of -2x + 6).",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            if (s1_lhs.hasParentheses && s1_lhs.multiplier < 0) {
                const expectedProduct = s1_lhs.multiplier * s1_lhs.insideConst;
                const incorrectSignedProduct = Math.abs(s1_lhs.multiplier) * s1_lhs.insideConst;
                // If they have the incorrect product (same absolute value but wrong sign)
                if (s2_lhs.constants.includes(incorrectSignedProduct) && !s2_lhs.constants.includes(expectedProduct)) {
                    return true;
                }
            }
            return false;
        }
    ),

    // 3. Sign Flip Error (Standard Constants Moving)
    new MisconceptionRule(
        "SF",
        "Sign-Flip Transposition Error",
        "transposition",
        "Moved a constant term across the equals sign (=) but failed to invert its sign (e.g., adding instead of subtracting, or vice versa).",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            // Step 1: LHS constant is C, RHS has constant D
            // Step 2: LHS has no constant, RHS has D + C (should be D - C if C was positive, or D + |C| if negative)
            // Let's check Jordans case: 3x - 12 = 5x + 2  -->  3x - 5x = 2 - 12
            // In Step 1: LHS constants has -12. RHS has 2.
            // In Step 2: LHS constants is empty. RHS has 2 and -12 (meaning they moved -12 and kept it as -12!)
            const s1LHSConst = s1_lhs.constants[0];
            const s1RHSConst = s1_rhs.constants[0];
            
            if (s1LHSConst !== undefined && s1RHSConst !== undefined) {
                // If in step 2, that constant is present on the opposite side with the same sign:
                if (s2_rhs.constants.includes(s1LHSConst)) {
                    return true;
                }
            }
            return false;
        }
    ),

    // 4. Variable Sign Flip Error (Variables Moving)
    new MisconceptionRule(
        "VSE",
        "Variable Transposition Sign Error",
        "transposition",
        "Moved a variable term across the equals sign (=) but failed to invert its sign (e.g. moving +5x to LHS as +5x instead of -5x).",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            const s1RHSVar = s1_rhs.varCoeffs[0];
            if (s1RHSVar !== undefined) {
                // If in step 2, it moved to LHS but kept the same sign
                if (s2_lhs.varCoeffs.includes(s1RHSVar)) {
                    return true;
                }
            }
            return false;
        }
    ),

    // 5. Combining Like Terms Error
    new MisconceptionRule(
        "CLT",
        "Combining Unlike Terms",
        "combination",
        "Incorrectly combined a variable coefficient with a constant term (e.g., 4x + 3 became 7x or 7).",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            // Check if Step 1 has separate x and constant, and Step 2 has sum of them.
            // e.g. 3x - 12 = 5x + 2 -> 3x - 5x = 10 (Wait! Jordan did 2 - 12 = -10, but Casey did 3x - 5x = 10)
            // If they did 3x - 5x = 10, LHS constants: -12. If step 2 has RHS constants = 10.
            // Wait, did they combine -12 and 2? 12 - 2 = 10, or did they combine variables?
            // If LHS has coefficient 3 and constant -12, and RHS has constant 2. 
            // If RHS becomes 10 (which is 12 - 2). This could be combined term or arithmetic error.
            // A more direct CLT example: "4x + 3 = 7x"
            if (s1_lhs.varCoeffs.length > 0 && s1_lhs.constants.length > 0) {
                const coeffSum = s1_lhs.varCoeffs.reduce((a, b) => a + b, 0);
                const constSum = s1_lhs.constants.reduce((a, b) => a + b, 0);
                const combined = coeffSum + constSum;
                if (s2_lhs.varCoeffs.includes(combined) && s2_lhs.constants.length === 0) {
                    return true;
                }
            }
            return false;
        }
    ),

    // 6. Coefficient Division Error
    new MisconceptionRule(
        "CDE",
        "Coefficient Subtraction",
        "division",
        "Subtracted the variable coefficient from the constant instead of dividing (e.g. 3x = 6 became x = 6 - 3).",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            // Step 1: Ax = B (LHS has var coeff A, RHS has constant B)
            // Step 2: x = B - A (RHS constant is B - A)
            if (s1_lhs.varCoeffs.length === 1 && s1_lhs.constants.length === 0 && s1_rhs.constants.length === 1) {
                const A = s1_lhs.varCoeffs[0];
                const B = s1_rhs.constants[0];
                const expectedDiff = B - A;
                if (s2_rhs.constants.includes(expectedDiff) && s2_lhs.varCoeffs.length === 0) {
                    return true;
                }
            }
            return false;
        }
    ),

    // 7. Add Subtract Coefficient
    new MisconceptionRule(
        "ASC",
        "Coefficient Addition Error",
        "division",
        "Added the variable coefficient to the constant instead of dividing (e.g. 3x = 6 became x = 6 + 3 = 9).",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            if (s1_lhs.varCoeffs.length === 1 && s1_lhs.constants.length === 0 && s1_rhs.constants.length === 1) {
                const A = s1_lhs.varCoeffs[0];
                const B = s1_rhs.constants[0];
                const expectedSum = B + A;
                if (s2_rhs.constants.includes(expectedSum) && s2_lhs.varCoeffs.length === 0) {
                    return true;
                }
            }
            return false;
        }
    ),

    // 8. Sign Flip Division Error
    new MisconceptionRule(
        "SFD",
        "Division Sign Flip Error",
        "division",
        "Inverted the sign of the divisor when dividing a negative coefficient (e.g. -2x = 6 became x = 6 / 2 = 3).",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            if (s1_lhs.varCoeffs.length === 1 && s1_lhs.varCoeffs[0] < 0) {
                const A = s1_lhs.varCoeffs[0];
                const B = s1_rhs.constants[0];
                const expectedCorrect = B / A;
                const incorrectPosDiv = B / Math.abs(A);
                if (s2_rhs.constants.includes(incorrectPosDiv) && !s2_rhs.constants.includes(expectedCorrect)) {
                    return true;
                }
            }
            return false;
        }
    ),

    // 9. Operation Order Inverse (Dividing only some terms)
    new MisconceptionRule(
        "OOI",
        "Incomplete Division / Order of Ops",
        "arithmetic",
        "Divided some terms by the coefficient but left others undivided (e.g., 2x + 4 = 10 became x + 4 = 5).",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            // Check if LHS has variable and constants, and they divided the variable term and RHS constant, but left LHS constants same.
            if (s1_lhs.varCoeffs.length === 1 && s1_lhs.constants.length === 1) {
                const coeff = s1_lhs.varCoeffs[0];
                if (coeff !== 1 && s2_lhs.varCoeffs.includes(1)) {
                    // Variable coefficient divided to 1, but LHS constant remained same
                    if (s2_lhs.constants.includes(s1_lhs.constants[0])) {
                        return true;
                    }
                }
            }
            return false;
        }
    ),

    // 10. Reciprocal Division Error
    new MisconceptionRule(
        "RDE",
        "Reciprocal Division",
        "division",
        "Divided the coefficient by the constant term instead of dividing the constant by the coefficient (e.g., 4x = 2 became x = 2).",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            if (s1_lhs.varCoeffs.length === 1 && s1_lhs.constants.length === 0 && s1_rhs.constants.length === 1) {
                const A = s1_lhs.varCoeffs[0];
                const B = s1_rhs.constants[0];
                if (A !== 0 && B !== 0) {
                    const reciprocalVal = A / B;
                    if (s2_rhs.constants.includes(reciprocalVal)) {
                        return true;
                    }
                }
            }
            return false;
        }
    ),

    // 11. Equality Balance Violation
    new MisconceptionRule(
        "EBV",
        "Unbalanced Side Operation",
        "equality",
        "Performed an operation on one side of the equation without applying it to the other side.",
        (s1_lhs, s1_rhs, s2_lhs, s2_rhs) => {
            // Check if LHS changed by some operation but RHS is completely identical to step 1
            if (s1_lhs.raw !== s2_lhs.raw && s1_rhs.raw === s2_rhs.raw) {
                return true;
            }
            return false;
        }
    )
];

/**
 * Checks consecutive steps and returns the first diagnosed misconception if any.
 * Returns null if the step transitions correctly.
 */
export function checkStepTransition(step1Str, step2Str) {
    const s1_lhs = parseEquationSide(step1Str.split('=')[0]);
    const s1_rhs = parseEquationSide(step1Str.split('=')[1] || '');
    const s2_lhs = parseEquationSide(step2Str.split('=')[0]);
    const s2_rhs = parseEquationSide(step2Str.split('=')[1] || '');

    // First check if step 2 is mathematically equivalent or a valid algebraic expansion
    // If it's correct, we return null
    if (isValidTransition(step1Str, step2Str)) {
        return null;
    }

    // Run symbolic check rules
    for (const rule of MISCONCEPTION_RULES) {
        try {
            if (rule.checkFn(s1_lhs, s1_rhs, s2_lhs, s2_rhs)) {
                return {
                    code: rule.code,
                    name: rule.name,
                    category: rule.category,
                    description: rule.description,
                    confidence: 0.95 // Symbolic checks have high structural certainty
                };
            }
        } catch (e) {
            console.error(`Rule checker error in ${rule.code}:`, e);
        }
    }

    // Default to an generic Arithmetic or Ambiguous Step error if none matches but step is incorrect
    return {
        code: "GEN_ERR",
        name: "Ambiguous Reasoning Break",
        category: "ambiguous",
        description: "The mathematical transition is incorrect, but does not cleanly fit standard rule patterns. Check for nested calculation errors.",
        confidence: 0.5
    };
}

/**
 * Evaluates whether two algebraic expressions are mathematically equivalent.
 */
function isValidTransition(step1, step2) {
    // Simple mock math evaluator for our specific linear equation domain: 3(x - 4) = 5x + 2
    // We compute the net coefficients of x and constants on both sides
    const s1 = getNetValues(step1);
    const s2 = getNetValues(step2);

    if (!s1 || !s2) return false;

    // Both steps should resolve to the same underlying solution: x = -7
    // i.e. s1.coeff * x + s1.const = 0 and s2.coeff * x + s2.const = 0 should have the same root
    // For "3(x - 4) = 5x + 2" -> LHS is 3x - 12, RHS is 5x + 2. Net equation: -2x - 14 = 0 -> x = -7.
    // Let's verify if s1 root matches s2 root
    const root1 = -s1.constant / s1.coeff;
    const root2 = -s2.constant / s2.coeff;

    // If they represent the same equation balance and arithmetic is correct
    return Math.abs(root1 - root2) < 0.0001;
}

function getNetValues(eqStr) {
    const split = eqStr.split('=');
    if (split.length !== 2) return null;

    const lhs = parseEquationSide(split[0]);
    const rhs = parseEquationSide(split[1]);

    // Expand LHS
    let lhsCoeff = lhs.varCoeffs.reduce((a, b) => a + b, 0);
    let lhsConst = lhs.constants.reduce((a, b) => a + b, 0);
    if (lhs.hasParentheses) {
        lhsCoeff += lhs.multiplier * lhs.insideVarCoeff;
        lhsConst += lhs.multiplier * lhs.insideConst;
    }

    // Expand RHS
    let rhsCoeff = rhs.varCoeffs.reduce((a, b) => a + b, 0);
    let rhsConst = rhs.constants.reduce((a, b) => a + b, 0);
    if (rhs.hasParentheses) {
        rhsCoeff += rhs.multiplier * rhs.insideVarCoeff;
        rhsConst += rhs.multiplier * rhs.insideConst;
    }

    // Net values (LHS - RHS = 0)
    return {
        coeff: lhsCoeff - rhsCoeff,
        constant: lhsConst - rhsConst
    };
}
