from typing import Any, Dict, List


def generate_recommendations(risk_category: str, immediate_safety_flag: bool = False) -> List[Dict[str, Any]]:
    """
    Map risk category and safety flags to human-reviewed support pathways.
    Never automatically dispatches police, medical, or legal referrals without human approval.
    """
    recs: List[Dict[str, Any]] = []

    if immediate_safety_flag:
        recs.append({
            "pathway_type": "safety_review_pathway",
            "title": "Immediate Safety & Safeguarding Human Review",
            "description": (
                "Potential self-harm or immediate physical danger indicators detected. "
                "Trigger immediate authorized human safety protocol and verify complainant safety with consent."
            ),
            "urgency": "urgent",
            "requires_human_approval": True,
        })

    if risk_category == "Low":
        recs.extend([
            {
                "pathway_type": "routine_followup",
                "title": "Routine Follow-Up & Support Information",
                "description": "Provide helpline support resources and allow complainant to request callback or counselling.",
                "urgency": "routine",
                "requires_human_approval": False,
            },
        ])
    elif risk_category == "Moderate":
        recs.extend([
            {
                "pathway_type": "human_review",
                "title": "Counsellor Screening Review",
                "description": "Recommend timely review by an authorized helpline officer or counsellor.",
                "urgency": "standard",
                "requires_human_approval": True,
            },
            {
                "pathway_type": "counselling_legal_aid",
                "title": "Counselling & Legal Aid Information",
                "description": "Offer psychosocial counselling options and free legal aid contact details.",
                "urgency": "standard",
                "requires_human_approval": True,
            },
        ])
    elif risk_category == "High":
        recs.extend([
            {
                "pathway_type": "priority_human_review",
                "title": "Prioritized Professional Review",
                "description": "Assign to senior counsellor/authorized officer for prioritized assessment and outreach.",
                "urgency": "high",
                "requires_human_approval": True,
            },
            {
                "pathway_type": "multi_support_pathway",
                "title": "Medical, Counselling & Legal Support Pathways",
                "description": "Prepare coordinated medical, psychological, and legal support referrals pending officer/counsellor approval and complainant consent.",
                "urgency": "high",
                "requires_human_approval": True,
            },
        ])
    elif risk_category == "Critical":
        recs.extend([
            {
                "pathway_type": "urgent_human_intervention",
                "title": "Urgent Human-Review Alert & Safeguarding Protocol",
                "description": "Display urgent alert to authorized personnel. Follow approved safeguarding protocols; do not auto-dispatch external agencies without human authorization.",
                "urgency": "urgent",
                "requires_human_approval": True,
            },
            {
                "pathway_type": "emergency_support_info",
                "title": "Emergency Support Resources",
                "description": "Provide immediate access to emergency helpline numbers (112, 181, 1098, Tele-MANAS 14416) and safe shelter contacts.",
                "urgency": "urgent",
                "requires_human_approval": False,
            },
        ])
    else:
        recs.append({
            "pathway_type": "manual_intake",
            "title": "Manual Officer Intake Recommended",
            "description": "Insufficient automated evidence; an authorized officer should conduct gentle, supportive direct intake.",
            "urgency": "standard",
            "requires_human_approval": True,
        })

    return recs
