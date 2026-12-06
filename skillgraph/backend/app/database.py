import datetime
from sqlalchemy import create_engine, Column, String, Integer, Float, ForeignKey, DateTime, Text
from sqlalchemy.orm import declarative_base, sessionmaker, relationship
from sqlalchemy.dialects.postgresql import JSONB  # SQLite will fall back to Text/JSON matching

# SQLite DB Path
DATABASE_URL = "sqlite:///./skillgraph.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True)
    email = Column(String, unique=True, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(String, default="student")
    target_career_id = Column(String, ForeignKey("careers.id"), nullable=True)

class Skill(Base):
    __tablename__ = "skills"
    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    description = Column(String)
    prerequisites = Column(String)  # Comma-separated skill IDs

class StudentSkill(Base):
    __tablename__ = "student_skills"
    id = Column(Integer, primary_key=True, autoincrement=True)
    student_id = Column(String, ForeignKey("users.id"))
    skill_id = Column(String, ForeignKey("skills.id"))
    proficiency = Column(Integer, default=0)
    confidence = Column(Float, default=0.0)
    last_demonstrated_at = Column(DateTime, default=datetime.datetime.utcnow)

class Evidence(Base):
    __tablename__ = "evidence"
    id = Column(String, primary_key=True)
    student_id = Column(String, ForeignKey("users.id"))
    type = Column(String, nullable=False) # 'github_repo', 'certificate', 'assessment', 'manual'
    title = Column(String, nullable=False)
    url = Column(String)
    metadata_json = Column(Text)  # Stores commits, languages, etc. as JSON string
    created_at = Column(DateTime, nullable=False)
    ingested_at = Column(DateTime, default=datetime.datetime.utcnow)

class EvidenceSkill(Base):
    __tablename__ = "evidence_skills"
    id = Column(Integer, primary_key=True, autoincrement=True)
    evidence_id = Column(String, ForeignKey("evidence.id"))
    skill_id = Column(String, ForeignKey("skills.id"))
    proficiency_score = Column(Integer)
    evidence_weight = Column(Float)

class Career(Base):
    __tablename__ = "careers"
    id = Column(String, primary_key=True)
    title = Column(String, nullable=False)
    description = Column(String)

class CareerRequirement(Base):
    __tablename__ = "career_requirements"
    id = Column(Integer, primary_key=True, autoincrement=True)
    career_id = Column(String, ForeignKey("careers.id"))
    skill_id = Column(String, ForeignKey("skills.id"))
    importance_weight = Column(Float, nullable=False)
    target_proficiency = Column(Integer, default=70)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, autoincrement=True)
    actor_id = Column(String, ForeignKey("users.id"))
    action = Column(String, nullable=False)
    target_student_id = Column(String, ForeignKey("users.id"))
    target_skill_id = Column(String)
    previous_state = Column(Text)  # JSON string
    new_state = Column(Text)       # JSON string
    reason = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    # 1. Seed Skills if empty
    if db.query(Skill).count() == 0:
        skills = [
            Skill(id="git", name="Git Version Control", category="Development Tools", description="Repository management and source code version tracking."),
            Skill(id="python", name="Python Programming", category="Programming Languages", description="General-purpose programming language."),
            Skill(id="sql", name="SQL Database Querying", category="Databases", description="Querying relational databases, tables, and structures."),
            Skill(id="statistics", name="Statistical Analysis", category="Mathematics", description="Descriptive and inferential stats, probability distributions.", prerequisites="python"),
            Skill(id="machine_learning", name="Machine Learning", category="Machine Learning", description="Supervised and unsupervised models, feature extraction.", prerequisites="python,statistics"),
            Skill(id="mlops", name="MLOps & Deployment", category="Machine Learning", description="Deploying, monitoring, and maintaining ML systems.", prerequisites="python,machine_learning,git"),
            Skill(id="javascript", name="JavaScript Core", category="Frontend Development", description="Vanilla JS, DOM manipulations, and asynchronous code."),
            Skill(id="react", name="React.js Framework", category="Frontend Development", description="UI development using React hooks and component trees.", prerequisites="javascript,git"),
        ]
        db.add_all(skills)
        db.commit()

    # 2. Seed Careers if empty
    if db.query(Career).count() == 0:
        careers = [
            Career(id="data_analyst", title="Data Analyst", description="Analyzes business metrics and prepares explainable dashboards and SQL queries."),
            Career(id="frontend_dev", title="Frontend Developer", description="Builds state-of-the-art web interfaces using React and Javascript."),
            Career(id="ml_engineer", title="Machine Learning Engineer", description="Trains predictive models and deploys them to production environments."),
        ]
        db.add_all(careers)
        db.commit()

    # 3. Seed Career Requirements if empty
    if db.query(CareerRequirement).count() == 0:
        reqs = [
            # Data Analyst requirements
            CareerRequirement(career_id="data_analyst", skill_id="sql", importance_weight=0.40, target_proficiency=80),
            CareerRequirement(career_id="data_analyst", skill_id="statistics", importance_weight=0.30, target_proficiency=70),
            CareerRequirement(career_id="data_analyst", skill_id="python", importance_weight=0.20, target_proficiency=60),
            CareerRequirement(career_id="data_analyst", skill_id="git", importance_weight=0.10, target_proficiency=50),
            
            # Frontend Developer requirements
            CareerRequirement(career_id="frontend_dev", skill_id="react", importance_weight=0.50, target_proficiency=85),
            CareerRequirement(career_id="frontend_dev", skill_id="javascript", importance_weight=0.30, target_proficiency=80),
            CareerRequirement(career_id="frontend_dev", skill_id="git", importance_weight=0.20, target_proficiency=60),
            
            # ML Engineer requirements
            CareerRequirement(career_id="ml_engineer", skill_id="machine_learning", importance_weight=0.35, target_proficiency=80),
            CareerRequirement(career_id="ml_engineer", skill_id="python", importance_weight=0.25, target_proficiency=85),
            CareerRequirement(career_id="ml_engineer", skill_id="mlops", importance_weight=0.25, target_proficiency=70),
            CareerRequirement(career_id="ml_engineer", skill_id="statistics", importance_weight=0.15, target_proficiency=75),
        ]
        db.add_all(reqs)
        db.commit()

    # 4. Seed Default User if empty
    if db.query(User).count() == 0:
        student = User(id="student_1", email="student@example.com", full_name="Jane Doe", role="student", target_career_id="ml_engineer")
        db.add(student)
        db.commit()
        
        # Add basic self-claimed skills as starting points
        initial_skills = [
            StudentSkill(student_id="student_1", skill_id="python", proficiency=60, confidence=0.30),
            StudentSkill(student_id="student_1", skill_id="git", proficiency=50, confidence=0.20),
            StudentSkill(student_id="student_1", skill_id="javascript", proficiency=40, confidence=0.10),
        ]
        db.add_all(initial_skills)
        db.commit()

    db.close()
