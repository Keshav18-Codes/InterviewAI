from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class InterviewSettings(BaseModel):
    job_role: str = Field(min_length=2, max_length=100, examples=["Python Developer"])
    interview_type: Literal["Technical", "HR", "Behavioral", "Mixed"] = "Technical"
    experience_level: str = Field(default="Fresher", max_length=50)
    difficulty: Literal["Easy", "Medium", "Hard"] = "Easy"


class QuestionRequest(InterviewSettings):
    previous_questions: list[str] = Field(default_factory=list, max_length=20)


class Question(BaseModel):
    question: str
    topic: str


class EvaluationRequest(InterviewSettings):
    question: str = Field(min_length=5, max_length=1000)
    answer: str = Field(min_length=1, max_length=2000)


class Evaluation(BaseModel):
    score: int = Field(ge=0, le=10)
    relevance: str
    correctness: str
    clarity: str
    missing_concepts: list[str]
    suggestions: list[str]
    follow_up_question: str


class AnsweredQuestion(BaseModel):
    question: str = Field(max_length=1000)
    answer: str = Field(max_length=2000)
    evaluation: Evaluation | None = None


class ReportRequest(InterviewSettings):
    items: list[AnsweredQuestion] = Field(min_length=1, max_length=10)


class TopicFeedback(BaseModel):
    topic: str
    feedback: str


class Report(BaseModel):
    overall_score: int = Field(ge=0, le=10)
    summary: str
    topic_feedback: list[TopicFeedback]
    strengths: list[str]
    improvements: list[str]
    recommended_topics: list[str]


class HistoryEntry(BaseModel):
    id: int
    job_role: str
    interview_type: str
    difficulty: str
    overall_score: int
    created_at: datetime


class SavedInterview(InterviewSettings):
    id: int
    items: list[AnsweredQuestion]
    report: Report
    created_at: datetime