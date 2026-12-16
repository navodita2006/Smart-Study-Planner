import json
import os
from typing import List
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

load_dotenv()

app = FastAPI(
    title="Smart Study & Syllabus Planner API",
    description="Generates structured day-by-day study schedules and self-check quizzes from syllabus text.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class StudyRequest(BaseModel):
    syllabus_text: str = Field(..., min_length=15, max_length=8000)
    days_available: int = Field(default=5, ge=1, le=30)
    daily_hours: float = Field(default=2.0, ge=0.5, le=12.0)


class DayPlan(BaseModel):
    day: int
    focus_topic: str
    subtopics: List[str]
    actionable_task: str


class QuizQuestion(BaseModel):
    question: str
    options: List[str]
    correct_index: int
    explanation: str


class StudyPlanResponse(BaseModel):
    subject_title: str
    schedule: List[DayPlan]
    quiz: List[QuizQuestion]


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/api/generate", response_model=StudyPlanResponse)
def generate_study_plan(req: StudyRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not configured.")

    client = genai.Client(api_key=api_key)
    prompt = (
        f"Create a realistic {req.days_available}-day study schedule ({req.daily_hours} hours/day) "
        f"and a 5-question multiple-choice diagnostic quiz based ONLY on this syllabus:\n\n"
        f"{req.syllabus_text}"
    )

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=StudyPlanResponse,
                temperature=0.4,
            ),
        )
        data = json.loads(response.text)
        return StudyPlanResponse(**data)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI generation failed: {exc}")
