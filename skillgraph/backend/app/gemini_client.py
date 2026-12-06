import os
import json
import re
from pydantic import BaseModel, Field
from typing import List, Optional
import google.generativeai as genai

# Setup Gemini API Key
API_KEY = os.getenv("GEMINI_API_KEY")
if API_KEY:
    genai.configure(api_key=API_KEY)

# Define schemas for structured outputs
class ExtractedSkill(BaseModel):
    skill_id: str = Field(description="Must match one of these taxonomy IDs: git, python, sql, statistics, machine_learning, mlops, javascript, react")
    proficiency: int = Field(description="Estimated proficiency score, integer from 0 to 100.")
    confidence_weight: float = Field(description="Weight representing confidence in evidence, from 0.0 to 1.0.")
    justification: str = Field(description="Detailed reason for this extraction, quoting the text.")

class SkillExtractionResult(BaseModel):
    extracted_skills: List[ExtractedSkill]

def extract_skills_from_text(text: str) -> List[dict]:
    """
    Extracts skills, estimated scores, and weights from an unstructured project readme or text submission.
    """
    if not API_KEY:
        # Fallback to local keyword matcher (Responsible AI failure management)
        return _fallback_keyword_extraction(text)
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        prompt = f"""
        You are an expert technical evaluator in EdTech.
        Analyze the following student project description/evidence and extract any skills matching this taxonomy:
        - git (Git version control, repositories)
        - python (Python programming, data science libraries)
        - sql (Relational querying, postgres, mysql, database design)
        - statistics (Probability, AB testing, hypothesis tests, pandas)
        - machine_learning (Scikit-Learn, regression, random forests, classification)
        - mlops (Docker, streamlit, deploy, monitoring, MLflow)
        - javascript (Vanilla script, DOM, async fetch)
        - react (React hooks, state management, components)

        Provide estimated proficiency [0-100] and confidence weight [0.0-1.0] based on the details. 
        If the student only mentions using Python, confidence should be low (~0.3). If they write functions, algorithms, or complex pipelines, confidence and proficiency should scale up.

        Student Evidence Text:
        """{text}"""
        """
        
        response = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json", "response_schema": SkillExtractionResult}
        )
        
        data = json.loads(response.text)
        return data.get("extracted_skills", [])
    except Exception as e:
        print(f"Gemini Skill Extraction Error: {e}. Falling back to keyword search.")
        return _fallback_keyword_extraction(text)

def generate_roadmap_and_explanations(career_title: str, readiness_score: int, gaps: dict, contributions: dict, evidence_titles: List[str]) -> str:
    """
    Generates explainable narrative text and a learning roadmap for the student dashboard.
    """
    # Format gaps and contributions for prompt
    gap_summary = []
    for skill_id, gap_val in gaps.items():
        weight = contributions.get(skill_id, 0)
        gap_summary.append(f"- {skill_id}: Gap of {gap_val} points (Contributes {weight}% penalty to readiness)")
    gap_summary_str = "\n".join(gap_summary)
    
    evidence_str = ", ".join(evidence_titles) if evidence_titles else "No active evidence files connected."

    if not API_KEY:
        return _generate_fallback_explanation(career_title, readiness_score, gap_summary)

    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        prompt = f"""
        You are an AI EdTech Career Counselor. Your goal is to write a highly detailed, explainable career recommendation summary and learning roadmap for a student.
        
        Here is the deterministic calculation of their status:
        - Target Career: {career_title}
        - Overall Career Readiness Score: {readiness_score}%
        - Required Skill Gaps & Negative Contributions:
        {gap_summary_str}
        
        Connected Evidence Provided by Student:
        [{evidence_str}]
        
        Structure your response in exactly three sections:
        1. ### Status Breakdown
           Explain why the student got a {readiness_score}% readiness score. Address the key gaps and how their connected evidence contributed. Be transparent about evidence confidence and recency decay.
        2. ### Explaining the Gap Impact
           Explain which missing skills should be prioritized first and how improving them will bump their career readiness score (refer to the gap penalties).
        3. ### Next Steps Learning Roadmap
           Provide a weekly action plan (Weeks 1-4) listing what projects or short assessments they should do next to prove these skills.
        """
        
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        print(f"Gemini Explanation Error: {e}. Falling back.")
        return _generate_fallback_explanation(career_title, readiness_score, gap_summary)

def _fallback_keyword_extraction(text: str) -> List[dict]:
    """
    Deterministic, rule-based fallback keyword parser.
    """
    text_lower = text.lower()
    results = []
    
    keyword_map = {
        "python": ("python", 60, 0.4, "Mentioned python coding in project text."),
        "git": ("git", 50, 0.3, "Mentioned git repositories or version control."),
        "sql": ("sql", 55, 0.4, "Mentioned databases, tables, or SQL query construction."),
        "statistics": ("statistics", 50, 0.3, "Mentioned data analysis, distributions, or statistical models."),
        "machine learning": ("machine_learning", 55, 0.4, "Mentioned regression, training models, or machine learning algorithms."),
        "mlops": ("mlops", 50, 0.3, "Mentioned Docker, deployment, or MLOps practices."),
        "javascript": ("javascript", 50, 0.3, "Mentioned JS logic or asynchronous execution."),
        "react": ("react", 60, 0.4, "Mentioned React hooks or frontend development.")
    }
    
    for kw, (skill_id, prof, conf, just) in keyword_map.items():
        if kw in text_lower:
            results.append({
                "skill_id": skill_id,
                "proficiency": prof,
                "confidence_weight": conf,
                "justification": f"[Mock Engine] {just}"
            })
            
    return results

def _generate_fallback_explanation(career_title: str, readiness_score: int, gap_summary: List[str]) -> str:
    gaps_bullet_str = "\n".join(gap_summary)
    return f"""### Status Breakdown
Your readiness for **{career_title}** is currently estimated at **{readiness_score}%**. 
This evaluation is calculated using algebraic mappings of your connected evidence, which discounts scores in areas where proof is old or lacking.

### Explaining the Gap Impact
According to the deterministic attribution matrix:
{gaps_bullet_str}

Improving these gaps (especially those with the largest negative contribution percentages) is the fastest mathematical path to boosting your career readiness.

### Next Steps Learning Roadmap
- **Week 1 (Close Key Gap):** Click the "Prove It" button next to your weakest skill to take a micro-assessment and instantly double your evidence confidence rating.
- **Week 2 (Build Practical Proof):** Create a small repository addressing the skills marked with large gaps, and link the GitHub repository here.
- **Week 3 (System Synthesis):** Refine project readmes to make code deliverables clear.
- **Week 4 (Simulate Results):** Verify your progression in the Sandbox.
"""
