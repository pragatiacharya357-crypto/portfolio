import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'app')))

from scoring import calculate_student_skill, calculate_career_readiness

def test_scoring():
    prof, conf = calculate_student_skill([], 'Programming Languages')
    assert prof == 0
    assert conf == 0.0

    evidence = [{'type': 'assessment', 'proficiency_score': 80, 'age_days': 0}]
    prof, conf = calculate_student_skill(evidence, 'Programming Languages')
    assert prof == 80
    assert conf == 1.0

    evidence = [{'type': 'certificate', 'proficiency_score': 90, 'age_days': 180}]
    prof, conf = calculate_student_skill(evidence, 'Frontend Development')
    assert prof == 90
    assert abs(conf - 0.37) < 0.01

    student_skills = {
        'python': {'proficiency': 80, 'confidence': 0.5},
        'sql': {'proficiency': 70, 'confidence': 0.9}
    }
    career_reqs = [
        {'skill_id': 'python', 'importance_weight': 0.4, 'target_proficiency': 80},
        {'skill_id': 'sql', 'importance_weight': 0.6, 'target_proficiency': 80}
    ]
    readiness, gaps, contributions = calculate_career_readiness(student_skills, career_reqs)
    assert readiness == 67
    assert gaps['python'] == -40
    assert gaps['sql'] == -17
    assert contributions['python'] == -20
    assert contributions['sql'] == -13
    print('ALL SCORING MATHEMATICAL TESTS PASSED SUCCESSFULLY!')

if __name__ == '__main__':
    test_scoring()
