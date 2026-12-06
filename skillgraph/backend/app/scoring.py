import math
import datetime

# Base Weights by Evidence Source
WEIGHTS = {
    "assessment": 1.0,
    "github_repo": 0.8,
    "certificate": 0.5,
    "manual": 0.1
}

# Decay constants based on categories (monthly decay rate lambda)
# React/JS changes quickly -> decays faster. Python/SQL fundamentals decay slower.
DECAY_RATES = {
    "Development Tools": 0.02, # Git
    "Programming Languages": 0.02, # Python
    "Databases": 0.02, # SQL
    "Mathematics": 0.03, # Statistics
    "Machine Learning": 0.04, # ML
    "Frontend Development": 0.05 # React, JS
}

def get_decay_factor(age_days: int, category: str) -> float:
    """
    Computes exp(-lambda * t) where t is in months (days / 30).
    """
    months = age_days / 30.0
    decay_rate = DECAY_RATES.get(category, 0.03)
    return math.exp(-decay_rate * months)

def calculate_student_skill(evidence_list: list, skill_category: str) -> tuple:
    """
    Calculates the aggregate proficiency and evidence confidence for a skill.
    Arguments:
        evidence_list: List of dicts representing evidence, each with keys:
            - 'type': 'assessment', 'github_repo', 'certificate', or 'manual'
            - 'proficiency_score': int [0, 100]
            - 'age_days': int (difference in days since evidence creation)
            - 'weight_modifier': float (optional, adjusts confidence weight)
    Returns:
        (proficiency, confidence)
    """
    if not evidence_list:
        return 0, 0.0

    total_weight = 0.0
    weighted_proficiency = 0.0
    
    # Calculate confidence and collect decay-weighted proficiency
    for e in evidence_list:
        base_weight = WEIGHTS.get(e["type"], 0.1)
        mod = e.get("weight_modifier", 1.0)
        decay = get_decay_factor(e["age_days"], skill_category)
        
        effective_weight = base_weight * mod * decay
        total_weight += effective_weight
        weighted_proficiency += e["proficiency_score"] * effective_weight
    
    # Confidence is the sum of active effective weights, capped at 1.0
    confidence = min(1.0, total_weight)
    
    # Proficiency is the weighted average of proficiency scores
    if total_weight > 0:
        proficiency = int(round(weighted_proficiency / total_weight))
    else:
        proficiency = 0
        
    return proficiency, confidence

def calculate_career_readiness(student_skills: dict, career_reqs: list) -> tuple:
    """
    Calculates overall career readiness percentage based on required skills.
    Arguments:
        student_skills: dict mapping skill_id to {'proficiency': P_s, 'confidence': C_s}
        career_reqs: list of dicts with keys:
            - 'skill_id': str
            - 'importance_weight': float
            - 'target_proficiency': int
    Returns:
        (readiness_score, gaps_dict, contributions_dict)
        - readiness_score: int [0, 100]
        - gaps_dict: dict mapping skill_id to negative values or 0
        - contributions_dict: dict mapping skill_id to negative percentage gap contribution
    """
    if not career_reqs:
        return 100, {}, {}

    gaps = {}
    contributions = {}
    weighted_gap_sum = 0.0

    for req in career_reqs:
        skill_id = req["skill_id"]
        target = req["target_proficiency"]
        weight = req["importance_weight"]

        s_state = student_skills.get(skill_id, {"proficiency": 0, "confidence": 0.0})
        p = s_state["proficiency"]
        c = s_state["confidence"]

        # Discount proficiency by confidence
        effective_score = p * c
        
        # Calculate gap (always <= 0)
        gap = min(0.0, effective_score - target)
        gaps[skill_id] = int(round(gap))

        # Contribution of this skill's gap to the total penalty
        # normalized by the target score and career weight
        weighted_gap_percentage = weight * (gap / target)
        weighted_gap_sum += weighted_gap_percentage
        
        contributions[skill_id] = int(round(weighted_gap_percentage * 100))

    # Readiness score starts at 100% and drops by the sum of weighted gap percentages
    readiness_score = max(0, int(round((1.0 + weighted_gap_sum) * 100)))
    
    return readiness_score, gaps, contributions
