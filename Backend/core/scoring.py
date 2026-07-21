# core/scoring.py
from typing import Dict, Any

def _extract_numeric_score(score_val) -> int:
    """
    Safely unpacks score values regardless of whether the frontend sends
    a raw primitive (int/str) or a nested dictionary payload object.
    """
    if isinstance(score_val, dict):
        # Matches your exact React Native payload 'raw_value' key profile
        for key in ["raw_value", "score", "value", "rating", "index", "score_value"]:
            if key in score_val:
                return int(score_val[key])
        if score_val.values():
            try:
                return int(list(score_val.values())[0])
            except (ValueError, TypeError):
                pass
        return 0
        
    try:
        return int(score_val)
    except (ValueError, TypeError):
        return 0


def calculate_pss10(answers, questions):
    """
    Computes PSS-10 metrics while mapping incoming question UUIDs to database objects.
    """
    if isinstance(answers, list):
        answers = {str(item.get("question")): item for item in answers if item.get("question")}

    total_score = 0
    for q_id, score_val in answers.items():
        q_obj = next((q for q in questions if str(q.id) == str(q_id)), None)
        
        if q_obj:
            val = _extract_numeric_score(score_val)
            if getattr(q_obj, 'is_reverse_scored', False):
                total_score += (4 - val)
            else:
                total_score += val

    if total_score <= 13:
        level = "Low Stress"
    elif total_score <= 26:
        level = "Moderate Stress"
    else:
        level = "High Perceived Helplessness / Severe Stress"

    return {
        "score": total_score,
        "stress_level": level,
        "breakdown": {}
    }


def calculate_dass21(answers, questions):
    """
    Computes DASS-21 metrics targeting the correct 'subscale' schema column.
    """
    if isinstance(answers, list):
        answers = {str(item.get("question")): item for item in answers if item.get("question")}

    scores = {"depression": 0, "anxiety": 0, "stress": 0}

    for q_id, score_val in answers.items():
        q_obj = next((q for q in questions if str(q.id) == str(q_id)), None)
        
        if q_obj and hasattr(q_obj, 'subscale') and q_obj.subscale:
            cat = q_obj.subscale.lower()
            if cat in scores:
                scores[cat] += _extract_numeric_score(score_val)

    dep_final = scores["depression"] * 2
    anx_final = scores["anxiety"] * 2
    str_final = scores["stress"] * 2

    def get_severity(score, thresholds):
        for limit, label in thresholds:
            if score <= limit: return label
        return thresholds[-1][1]

    dep_level = get_severity(dep_final, [(9, "Normal"), (13, "Mild"), (20, "Moderate"), (27, "Severe"), (999, "Extremely Severe")])
    anx_level = get_severity(anx_final, [(7, "Normal"), (9, "Mild"), (14, "Moderate"), (19, "Severe"), (999, "Extremely Severe")])
    str_level = get_severity(str_final, [(14, "Normal"), (18, "Mild"), (25, "Moderate"), (33, "Severe"), (999, "Extremely Severe")])

    combined_score = dep_final + anx_final + str_final
    if "Extremely Severe" in [dep_level, anx_level, str_level] or "Severe" in [dep_level, anx_level, str_level]:
        overall_level = "High Risk"
    elif "Moderate" in [dep_level, anx_level, str_level]:
        overall_level = "Moderate Risk"
    else:
        overall_level = "Low Risk"

    return {
        "score": combined_score,
        "stress_level": overall_level,
        "breakdown": {
            "depression": {"score": dep_final, "severity": dep_level},
            "anxiety": {"score": anx_final, "severity": anx_level},
            "stress": {"score": str_final, "severity": str_level},
        }
    }


def compute_scores(answers, questions, template_key=None):
    """
    💡 RESTORED: Router entrypoint wrapper expected by core/serializers.py
    """
    if not template_key and questions:
        first_q = questions[0] if not hasattr(questions, 'first') else questions.first()
        if first_q and hasattr(first_q, 'template'):
            template_key = first_q.template.key

    clean_key = str(template_key).lower().strip().replace("-", "")

    if clean_key == "pss10":
        return calculate_pss10(answers, questions)
    elif clean_key == "dass21":
        return calculate_dass21(answers, questions)
    else:
        return {"score": 0, "stress_level": "Normal", "breakdown": {}}