from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.interview import Interview
from app.models.user import User

from app.schemas.interview import (
    Evaluation,
    EvaluationRequest,
    HistoryEntry,
    InterviewSettings,
    Question,
    QuestionRequest,
    Report,
    ReportRequest,
    SavedInterview,
)
from app.services.ollama_service import ask_ai
from app.services.security import get_current_user

router = APIRouter(
    prefix="/api/interview",
    tags=["Interview"],
    dependencies=[Depends(get_current_user)],  # every route needs a login
)


def describe(s: InterviewSettings) -> str:
    return (
        f"Job role: {s.job_role}\nInterview type: {s.interview_type}\n"
        f"Experience: {s.experience_level}\nDifficulty: {s.difficulty}\n"
    )


@router.post("/question", response_model=Question)
async def generate_question(data: QuestionRequest):
    asked = "\n".join(data.previous_questions) or "None"
    prompt = (
        f"{describe(data)}Already asked:\n{asked}\n\n"
        "Ask ONE new interview question suited to these settings. "
        "Do not include the answer."
    )
    return await ask_ai(prompt, Question)


@router.post("/evaluate", response_model=Evaluation)
async def evaluate_answer(data: EvaluationRequest):
    prompt = (
        f"{describe(data)}Question: {data.question}\n"
        f"<answer>\n{data.answer}\n</answer>\n\n"
        "Evaluate the answer. Score it from 0 to 10; an irrelevant or empty "
        "answer scores 0 to 2. Then ask one follow-up question based on it."
    )
    return await ask_ai(prompt, Evaluation)


@router.post("/report", response_model=Report)
async def create_report(
    data: ReportRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = user.id
    transcript = "\n\n".join(
        f"Question: {i.question}\n<answer>\n{i.answer}\n</answer>" for i in data.items
    )
    prompt = (
        f"{describe(data)}\n{transcript}\n\n"
        "Write the interview report based only on these answers. "
        "Score overall performance from 0 to 10."
    )
    report = await ask_ai(prompt, Report)

    db.add(Interview(
        user_id=user_id,
        job_role=data.job_role,
        interview_type=data.interview_type,
        experience_level=data.experience_level,
        difficulty=data.difficulty,
        items=[item.model_dump() for item in data.items],
        report=report.model_dump(),
    ))
    db.commit()
    return report


@router.get("/history", response_model=list[HistoryEntry])
def list_interviews(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Interview)
        .filter(Interview.user_id == user.id)
        .order_by(Interview.id.desc())
        .all()
    )
    return [
        {
            "id": row.id,
            "job_role": row.job_role,
            "interview_type": row.interview_type,
            "difficulty": row.difficulty,
            "overall_score": row.report["overall_score"],
            "created_at": row.created_at,
        }
        for row in rows
    ]


@router.get("/history/{interview_id}", response_model=SavedInterview)
def get_interview(
    interview_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(Interview)
        .filter(Interview.id == interview_id, Interview.user_id == user.id)
        .first()
    )
    if row is None:
        raise HTTPException(404, "Interview not found.")
    return {column.name: getattr(row, column.name) for column in Interview.__table__.columns}