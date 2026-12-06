import datetime
from fastapi import FastAPI, Depends, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import json

from .database import engine, SessionLocal, init_db, User, Skill, StudentSkill, Evidence, EvidenceSkill, Career, CareerRequirement, AuditLog
from .scoring import calculate_student_skill, calculate_career_readiness
from . import gemini_client

app = FastAPI(title="SkillGraph API", version="0.1.0")

# CORS Setup for Vite Dev server on localhost
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Database and Seed Data
init_db()

# Dependency for DB Session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ----------------- ENDPOINTS -----------------

@app.get("/api/careers")
def get_careers(db: Session = Depends(get_db)):
    careers = db.query(Career).all()
    results = []
    for c in careers:
        reqs = db.query(CareerRequirement).filter(CareerRequirement.career_id == c.id).all()
        req_list = [{"skill_id": r.skill_id, "importance_weight": r.importance_weight, "target_proficiency": r.target_proficiency} for r in reqs]
        results.append({
            "id": c.id,
            "title": c.title,
            "description": c.description,
            "requirements": req_list
        })
    return results

@app.get("/api/profile")
def get_profile(db: Session = Depends(get_db)):
    # Jane Doe is the seeded user
    student = db.query(User).filter(User.id == "student_1").first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Fetch student skills
    s_skills = db.query(StudentSkill).filter(StudentSkill.student_id == student.id).all()
    skills_map = {}
    for s in s_skills:
        skills_map[s.skill_id] = {
            "proficiency": s.proficiency,
            "confidence": s.confidence,
            "last_demonstrated": s.last_demonstrated_at.isoformat()
        }
        
    # Standardize all skills from db
    all_skills = db.query(Skill).all()
    for s in all_skills:
        if s.id not in skills_map:
            skills_map[s.id] = {
                "proficiency": 0,
                "confidence": 0.0,
                "last_demonstrated": None
            }
            
    # Include metadata like description & prereqs
    skills_list = []
    for s in all_skills:
        skills_list.append({
            "id": s.id,
            "name": s.name,
            "category": s.category,
            "description": s.description,
            "prerequisites": [p.strip() for p in s.prerequisites.split(",")] if s.prerequisites else [],
            "proficiency": skills_map[s.id]["proficiency"],
            "confidence": skills_map[s.id]["confidence"],
            "last_demonstrated": skills_map[s.id]["last_demonstrated"]
        })
        
    # Ingested evidence list
    evidences = db.query(Evidence).filter(Evidence.student_id == student.id).all()
    evidence_list = []
    for ev in evidences:
        skills_linked = db.query(EvidenceSkill).filter(EvidenceSkill.evidence_id == ev.id).all()
        evidence_list.append({
            "id": ev.id,
            "type": ev.type,
            "title": ev.title,
            "url": ev.url,
            "created_at": ev.created_at.isoformat(),
            "skills": [{"skill_id": sk.skill_id, "proficiency": sk.proficiency_score, "weight": sk.evidence_weight} for sk in skills_linked]
        })
        
    return {
        "id": student.id,
        "full_name": student.full_name,
        "email": student.email,
        "target_career_id": student.target_career_id,
        "skills": skills_list,
        "evidence": evidence_list
    }

@app.post("/api/select-career/{career_id}")
def select_career(career_id: str, db: Session = Depends(get_db)):
    student = db.query(User).filter(User.id == "student_1").first()
    career = db.query(Career).filter(Career.id == career_id).first()
    if not student or not career:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    student.target_career_id = career_id
    db.commit()
    return {"status": "success", "target_career_id": career_id}

@app.get("/api/readiness")
def get_readiness(db: Session = Depends(get_db)):
    student = db.query(User).filter(User.id == "student_1").first()
    if not student or not student.target_career_id:
        return {"readiness_score": 0, "gaps": {}, "contributions": {}, "explanation": "Please select a target career first."}
        
    career = db.query(Career).filter(Career.id == student.target_career_id).first()
    reqs = db.query(CareerRequirement).filter(CareerRequirement.career_id == student.target_career_id).all()
    s_skills = db.query(StudentSkill).filter(StudentSkill.student_id == student.id).all()
    
    student_skills_dict = {s.skill_id: {"proficiency": s.proficiency, "confidence": s.confidence} for s in s_skills}
    # Pre-populate missing skills as 0
    all_skills = db.query(Skill).all()
    for s in all_skills:
        if s.id not in student_skills_dict:
            student_skills_dict[s.id] = {"proficiency": 0, "confidence": 0.0}
            
    career_reqs = [{"skill_id": r.skill_id, "importance_weight": r.importance_weight, "target_proficiency": r.target_proficiency} for r in reqs]
    
    # Deterministic readiness calculations
    readiness, gaps, contributions = calculate_career_readiness(student_skills_dict, career_reqs)
    
    # Fetch evidence titles for Gemini
    evs = db.query(Evidence).filter(Evidence.student_id == student.id).all()
    ev_titles = [ev.title for ev in evs]
    
    # Call explainability cognitive layer (Gemini API with fallback)
    explanation = gemini_client.generate_roadmap_and_explanations(
        career.title, readiness, gaps, contributions, ev_titles
    )
    
    return {
        "career_title": career.title,
        "readiness_score": readiness,
        "gaps": gaps,
        "contributions": contributions,
        "explanation": explanation
    }

@app.post("/api/sandbox")
def post_sandbox(payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    """
    Calculates readiness on hypothetical inputs (sliders)
    Payload schema:
        {
            "career_id": "ml_engineer",
            "skills": {
                "python": {"proficiency": 80, "confidence": 0.90},
                ...
            }
        }
    """
    career_id = payload.get("career_id")
    hypothetical_skills = payload.get("skills", {})
    
    reqs = db.query(CareerRequirement).filter(CareerRequirement.career_id == career_id).all()
    career_reqs = [{"skill_id": r.skill_id, "importance_weight": r.importance_weight, "target_proficiency": r.target_proficiency} for r in reqs]
    
    # Calculate simulated readiness
    readiness, gaps, contributions = calculate_career_readiness(hypothetical_skills, career_reqs)
    
    return {
        "readiness_score": readiness,
        "gaps": gaps,
        "contributions": contributions
    }

@app.post("/api/evidence")
def post_evidence(payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    """
    Ingest a text summary or cert description, extract skills, and recalculate profile
    Payload Schema:
        {
            "title": "Text description or title",
            "type": "github_repo",  # 'github_repo', 'certificate', 'manual'
            "url": "optional url",
            "text": "project details or description"
        }
    """
    student_id = "student_1"
    ev_id = f"ev_{int(datetime.datetime.utcnow().timestamp())}"
    
    # Extract skills using Gemini LLM or Local Fallback
    extracted = gemini_client.extract_skills_from_text(payload.get("text", ""))
    
    if not extracted:
        raise HTTPException(status_code=400, detail="No relevant skills could be extracted from the evidence.")
        
    # 1. Save Evidence
    new_evidence = Evidence(
        id=ev_id,
        student_id=student_id,
        type=payload.get("type", "manual"),
        title=payload.get("title", "Ingested Evidence"),
        url=payload.get("url"),
        metadata_json=json.dumps({"text": payload.get("text")}),
        created_at=datetime.datetime.utcnow()
    )
    db.add(new_evidence)
    
    # 2. Link Evidence Skills
    for sk in extracted:
        ev_skill = EvidenceSkill(
            evidence_id=ev_id,
            skill_id=sk["skill_id"],
            proficiency_score=sk["proficiency"],
            evidence_weight=sk["confidence_weight"]
        )
        db.add(ev_skill)
        
    db.commit()
    
    # 3. Recalculate Aggregates for modified skills
    # Fetch all evidence linked to these extracted skills for this student
    modified_skill_ids = [sk["skill_id"] for sk in extracted]
    
    for skill_id in modified_skill_ids:
        # Fetch skill details for category lookup
        skill_obj = db.query(Skill).filter(Skill.id == skill_id).first()
        if not skill_obj:
            continue
            
        # Get all evidence instances for this student and this skill
        ev_joins = db.query(Evidence, EvidenceSkill).join(
            EvidenceSkill, Evidence.id == EvidenceSkill.evidence_id
        ).filter(
            Evidence.student_id == student_id,
            EvidenceSkill.skill_id == skill_id
        ).all()
        
        recalc_inputs = []
        for ev, evs in ev_joins:
            age_days = (datetime.datetime.utcnow() - ev.created_at).days
            recalc_inputs.append({
                "type": ev.type,
                "proficiency_score": evs.proficiency_score,
                "age_days": age_days,
                "weight_modifier": evs.evidence_weight
            })
            
        # Recalculate
        new_prof, new_conf = calculate_student_skill(recalc_inputs, skill_obj.category)
        
        # Update or create student_skill profile record
        s_skill = db.query(StudentSkill).filter(
            StudentSkill.student_id == student_id,
            StudentSkill.skill_id == skill_id
        ).first()
        
        before_state = None
        if s_skill:
            before_state = {"proficiency": s_skill.proficiency, "confidence": s_skill.confidence}
            s_skill.proficiency = new_prof
            s_skill.confidence = new_conf
            s_skill.last_demonstrated_at = datetime.datetime.utcnow()
        else:
            s_skill = StudentSkill(
                student_id=student_id,
                skill_id=skill_id,
                proficiency=new_prof,
                confidence=new_conf,
                last_demonstrated_at=datetime.datetime.utcnow()
            )
            db.add(s_skill)
            
        db.commit()
        
        # Log Audit entry (Human-in-the-Loop trace)
        audit = AuditLog(
            actor_id=student_id,
            action="AUTO_SKILL_INGEST",
            target_student_id=student_id,
            target_skill_id=skill_id,
            previous_state=json.dumps(before_state) if before_state else "null",
            new_state=json.dumps({"proficiency": new_prof, "confidence": new_conf}),
            reason=f"System processed evidence '{new_evidence.title}' and updated skill parameters."
        )
        db.add(audit)
        db.commit()
        
    return {"status": "success", "extracted": extracted}

@app.post("/api/override")
def post_override(payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    """
    Enables mentors/teachers to perform a manual override on skills (Human-in-the-Loop principle)
    """
    student_id = "student_1"
    skill_id = payload.get("skill_id")
    target_prof = payload.get("proficiency")
    target_conf = payload.get("confidence")
    reason = payload.get("reason", "Manual adjustment by Mentor.")
    
    s_skill = db.query(StudentSkill).filter(
        StudentSkill.student_id == student_id,
        StudentSkill.skill_id == skill_id
    ).first()
    
    before_state = None
    if s_skill:
        before_state = {"proficiency": s_skill.proficiency, "confidence": s_skill.confidence}
        if target_prof is not None:
            s_skill.proficiency = target_prof
        if target_conf is not None:
            s_skill.confidence = target_conf
        s_skill.last_demonstrated_at = datetime.datetime.utcnow()
    else:
        s_skill = StudentSkill(
            student_id=student_id,
            skill_id=skill_id,
            proficiency=target_prof or 0,
            confidence=target_conf or 0.0,
            last_demonstrated_at=datetime.datetime.utcnow()
        )
        db.add(s_skill)
        
    db.commit()
    
    # Audit log
    audit = AuditLog(
        actor_id="mentor_id",  # Hardcoded simulator role
        action="MENTOR_MANUAL_OVERRIDE",
        target_student_id=student_id,
        target_skill_id=skill_id,
        previous_state=json.dumps(before_state) if before_state else "null",
        new_state=json.dumps({"proficiency": s_skill.proficiency, "confidence": s_skill.confidence}),
        reason=reason
    )
    db.add(audit)
    db.commit()
    
    return {"status": "success", "skill_id": skill_id, "new_state": {"proficiency": s_skill.proficiency, "confidence": s_skill.confidence}}

@app.get("/api/logs")
def get_logs(db: Session = Depends(get_db)):
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).all()
    return [{
        "id": l.id,
        "actor": "Student" if l.actor_id == "student_1" else "Mentor/Teacher",
        "action": l.action,
        "target_skill": l.target_skill_id,
        "previous_state": json.loads(l.previous_state) if l.previous_state and l.previous_state != "null" else None,
        "new_state": json.loads(l.new_state) if l.new_state else None,
        "reason": l.reason,
        "timestamp": l.timestamp.isoformat()
    } for l in logs]

# Quiz Questions Dictionary
QUIZZES = {
    "python": [
        {"q": "What is the output of len(set([1, 2, 2, 3])) in Python?", "options": ["3", "4", "2", "Error"], "answer": "3"},
        {"q": "Which keyword is used to declare a class constructor in Python?", "options": ["def constructor()", "def __init__()", "def create()", "def init()"], "answer": "def __init__()"},
        {"q": "Which core data structure in Python is mutable?", "options": ["tuple", "string", "list", "frozenset"], "answer": "list"}
    ],
    "sql": [
        {"q": "Which SQL clause is used to filter aggregated group rows?", "options": ["WHERE", "HAVING", "ORDER BY", "GROUP BY"], "answer": "HAVING"},
        {"q": "Which JOIN returns all records from the left table and matched rows from the right?", "options": ["INNER JOIN", "FULL JOIN", "RIGHT JOIN", "LEFT JOIN"], "answer": "LEFT JOIN"},
        {"q": "Which aggregate function counts non-NULL values in SQL?", "options": ["COUNT()", "SUM()", "TOTAL()", "ALL()"], "answer": "COUNT()"}
    ],
    "git": [
        {"q": "Which command is used to stage modified file changes in Git?", "options": ["git stage", "git add", "git commit", "git push"], "answer": "git add"},
        {"q": "How do you check commit logs in Git?", "options": ["git status", "git log", "git show", "git trace"], "answer": "git log"}
    ]
}

@app.get("/api/verify/quiz/{skill_id}")
def get_quiz(skill_id: str):
    if skill_id not in QUIZZES:
        raise HTTPException(status_code=404, detail="No quiz available for this skill.")
    return QUIZZES[skill_id]

@app.post("/api/verify/quiz/{skill_id}")
def post_quiz_answers(skill_id: str, payload: List[Dict[str, str]] = Body(...), db: Session = Depends(get_db)):
    """
    Validates answers and updates skill proficiency and confidence.
    """
    questions = QUIZZES.get(skill_id)
    if not questions:
        raise HTTPException(status_code=404, detail="No quiz available.")
        
    correct_count = 0
    total = len(questions)
    
    # Expects payload as: [{"q": "Question Text", "ans": "Selected Option"}]
    for q_attempt in payload:
        target_q = next((q for q in questions if q["q"] == q_attempt["q"]), None)
        if target_q and target_q["answer"] == q_attempt["ans"]:
            correct_count += 1
            
    score_percentage = int((correct_count / total) * 100)
    
    # Store quiz result as direct verified evidence
    student_id = "student_1"
    ev_id = f"ev_quiz_{int(datetime.datetime.utcnow().timestamp())}"
    
    new_evidence = Evidence(
        id=ev_id,
        student_id=student_id,
        type="assessment",
        title=f"{skill_id.capitalize()} Verification Quiz",
        url=None,
        metadata_json=json.dumps({"correct": correct_count, "total": total, "score": score_percentage}),
        created_at=datetime.datetime.utcnow()
    )
    db.add(new_evidence)
    
    # Quiz assessment carries full confidence weight of 1.0
    ev_skill = EvidenceSkill(
        evidence_id=ev_id,
        skill_id=skill_id,
        proficiency_score=score_percentage,
        evidence_weight=1.0
    )
    db.add(ev_skill)
    db.commit()
    
    # Recalculate student skill aggregates
    skill_obj = db.query(Skill).filter(Skill.id == skill_id).first()
    ev_joins = db.query(Evidence, EvidenceSkill).join(
        EvidenceSkill, Evidence.id == EvidenceSkill.evidence_id
    ).filter(
        Evidence.student_id == student_id,
        EvidenceSkill.skill_id == skill_id
    ).all()
    
    recalc_inputs = []
    for ev, evs in ev_joins:
        age_days = (datetime.datetime.utcnow() - ev.created_at).days
        recalc_inputs.append({
            "type": ev.type,
            "proficiency_score": evs.proficiency_score,
            "age_days": age_days,
            "weight_modifier": evs.evidence_weight
        })
        
    new_prof, new_conf = calculate_student_skill(recalc_inputs, skill_obj.category)
    
    s_skill = db.query(StudentSkill).filter(
        StudentSkill.student_id == student_id,
        StudentSkill.skill_id == skill_id
    ).first()
    
    before_state = None
    if s_skill:
        before_state = {"proficiency": s_skill.proficiency, "confidence": s_skill.confidence}
        s_skill.proficiency = new_prof
        s_skill.confidence = new_conf
        s_skill.last_demonstrated_at = datetime.datetime.utcnow()
    else:
        s_skill = StudentSkill(
            student_id=student_id,
            skill_id=skill_id,
            proficiency=new_prof,
            confidence=new_conf,
            last_demonstrated_at=datetime.datetime.utcnow()
        )
        db.add(s_skill)
        
    db.commit()
    
    # Audit log
    audit = AuditLog(
        actor_id=student_id,
        action="QUIZ_COMPLETION",
        target_student_id=student_id,
        target_skill_id=skill_id,
        previous_state=json.dumps(before_state) if before_state else "null",
        new_state=json.dumps({"proficiency": new_prof, "confidence": new_conf}),
        reason=f"Student scored {score_percentage}% on standard skill assessment. Recalculated twin state."
    )
    db.add(audit)
    db.commit()
    
    return {
        "correct": correct_count,
        "total": total,
        "score_percentage": score_percentage,
        "new_proficiency": new_prof,
        "new_confidence": new_conf
    }
