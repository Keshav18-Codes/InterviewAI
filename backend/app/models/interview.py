from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from app.database import Base


class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    job_role = Column(String(100), nullable=False)
    interview_type = Column(String(20), nullable=False)
    experience_level = Column(String(50), nullable=False)
    difficulty = Column(String(10), nullable=False)
    items = Column(JSONB, nullable=False)   # questions, answers, feedback
    report = Column(JSONB, nullable=False)  # final AI report
    created_at = Column(DateTime(timezone=True), server_default=func.now())