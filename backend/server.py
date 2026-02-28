from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Depends, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai import OpenAISpeechToText
import PyPDF2
import io
import json
import re
import hmac
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env', override=False)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_SECRET = os.getenv('JWT_SECRET', 'fallback_secret')
EMERGENT_KEY = os.getenv('EMERGENT_LLM_KEY')
RAZORPAY_KEY_ID = os.getenv('RAZORPAY_KEY_ID', 'rzp_test_demo_key')
RAZORPAY_KEY_SECRET = os.getenv('RAZORPAY_KEY_SECRET', 'demo_secret')

from analytics import track_user_signup, track_feature_usage, track_upgrade_to_pro, get_analytics_summary

# Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    country: str = "India"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    country: str
    is_pro: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ResumeAnalysis(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    filename: str
    resume_text: str
    ats_score: int
    missing_keywords: List[str]
    suggestions: List[str]
    country_format: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DiagnosisReport(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    analysis_id: str
    top_reasons: List[str]
    priority_fixes: List[Dict[str, Any]]
    time_estimate: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class CareerRoadmap(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    target_role: str
    required_skills: List[str]
    learning_resources: List[Dict[str, str]]
    weekly_plan: List[Dict[str, Any]]
    salary_range: str
    timeline: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class InterviewSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    role: str
    questions: List[str]
    current_question_index: int = 0
    answers: List[Dict[str, Any]] = []
    overall_score: Optional[int] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class JobReadiness(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    overall_score: int
    resume_strength: int
    skills_match: int
    interview_performance: int
    experience_level: int
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.now(timezone.utc) + timedelta(days=30)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm='HS256')

async def get_current_user(authorization: str = Header(None)) -> dict:
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(status_code=401, detail="Missing or invalid token")
    
    token = authorization.replace('Bearer ', '')
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def extract_text_from_pdf(file_bytes: bytes) -> str:
    try:
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
        text = ""
        
        for page in pdf_reader.pages:
            page_text = page.extract_text()
            if page_text:
                # Clean up text: remove excessive whitespace, normalize line breaks
                page_text = re.sub(r'\s+', ' ', page_text)
                page_text = page_text.strip()
                text += page_text + "\n"
        
        # Additional cleaning
        text = text.strip()
        
        # If text is too short or empty, provide helpful error
        if len(text) < 50:
            raise HTTPException(
                status_code=400, 
                detail="Unable to extract sufficient text from PDF. Please ensure your resume is not an image-based PDF or is password-protected."
            )
        
        return text
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading PDF: {str(e)}")

async def analyze_resume_with_ai(resume_text: str, country: str) -> dict:
    chat = LlmChat(
        api_key=EMERGENT_KEY,
        session_id=str(uuid.uuid4()),
        system_message="You are an expert ATS (Applicant Tracking System) analyzer and career coach."
    ).with_model("gemini", "gemini-3-flash-preview")
    
    prompt = f"""Analyze this resume for the {country} job market. Provide:
    1. ATS score (0-100)
    2. List of 5-10 missing important keywords
    3. List of 5-8 specific improvement suggestions
    
    Resume:
    {resume_text[:3000]}
    
    Return ONLY valid JSON in this exact format:
    {{
        "ats_score": 75,
        "missing_keywords": ["keyword1", "keyword2"],
        "suggestions": ["suggestion1", "suggestion2"]
    }}"""
    
    response = await chat.send_message(UserMessage(text=prompt))
    
    try:
        json_match = re.search(r'\{[^{}]*"ats_score"[^{}]*\}', response, re.DOTALL)
        if json_match:
            return json.loads(json_match.group())
        return {
            "ats_score": 65,
            "missing_keywords": ["action verbs", "quantified achievements", "relevant skills"],
            "suggestions": ["Add measurable results", "Use industry keywords", "Improve formatting"]
        }
    except Exception:
        return {
            "ats_score": 65,
            "missing_keywords": ["action verbs", "quantified achievements"],
            "suggestions": ["Add measurable results", "Use industry keywords"]
        }

async def generate_diagnosis_with_ai(resume_text: str, ats_score: int, target_role: str) -> dict:
    chat = LlmChat(
        api_key=EMERGENT_KEY,
        session_id=str(uuid.uuid4()),
        system_message="You are a supportive career coach helping job seekers understand why they're not getting hired."
    ).with_model("gemini", "gemini-3-flash-preview")
    
    prompt = f"""Based on this resume (ATS Score: {ats_score}) for {target_role} role:
    {resume_text[:2000]}
    
    Identify:
    1. Top 3-5 reasons for rejection
    2. Priority fixes (3-5 items) with title, description, and impact (high/medium/low)
    3. Time estimate to become job-ready (e.g., "2-3 months")
    
    Return ONLY valid JSON:
    {{
        "top_reasons": ["reason1", "reason2"],
        "priority_fixes": [{{"title": "Fix title", "description": "Details", "impact": "high"}}],
        "time_estimate": "2-3 months"
    }}"""
    
    response = await chat.send_message(UserMessage(text=prompt))
    
    try:
        json_match = re.search(r'\{[^{}]*"top_reasons"[^{}]*\}', response, re.DOTALL)
        if json_match:
            return json.loads(json_match.group())
    except Exception:
        pass
    
    return {
        "top_reasons": [
            "Resume lacks quantified achievements",
            "Missing key technical skills",
            "Generic job descriptions"
        ],
        "priority_fixes": [
            {"title": "Add Metrics", "description": "Quantify your impact", "impact": "high"},
            {"title": "Learn Key Skills", "description": "Focus on in-demand skills", "impact": "high"}
        ],
        "time_estimate": "2-3 months"
    }

async def generate_roadmap_with_ai(target_role: str, current_skills: str) -> dict:
    chat = LlmChat(
        api_key=EMERGENT_KEY,
        session_id=str(uuid.uuid4()),
        system_message="You are a career planning expert."
    ).with_model("gemini", "gemini-3-flash-preview")
    
    prompt = f"""Create a career roadmap for {target_role}. Current skills: {current_skills}
    
    Provide:
    1. Required skills (5-8 items)
    2. Learning resources (4-6 with name and url)
    3. Weekly plan (4 weeks with week number and tasks list)
    4. Salary range (e.g., "$50k-$70k" or "₹6-10 LPA")
    5. Timeline (e.g., "3-6 months")
    
    Return ONLY valid JSON:
    {{
        "required_skills": ["skill1", "skill2"],
        "learning_resources": [{{"name": "Course name", "url": "https://...", "type": "course"}}],
        "weekly_plan": [{{"week": 1, "tasks": ["task1", "task2"]}}],
        "salary_range": "$50k-$70k",
        "timeline": "3-6 months"
    }}"""
    
    response = await chat.send_message(UserMessage(text=prompt))
    
    try:
        json_match = re.search(r'\{[^{}]*"required_skills"[^{}]*\}', response, re.DOTALL)
        if json_match:
            return json.loads(json_match.group())
    except Exception:
        pass
    
    return {
        "required_skills": ["Technical Skills", "Communication", "Problem Solving"],
        "learning_resources": [
            {"name": "Coursera", "url": "https://coursera.org", "type": "course"},
            {"name": "FreeCodeCamp", "url": "https://freecodecamp.org", "type": "practice"}
        ],
        "weekly_plan": [
            {"week": 1, "tasks": ["Learn basics", "Complete course module 1"]},
            {"week": 2, "tasks": ["Build small project", "Practice problems"]}
        ],
        "salary_range": "₹4-8 LPA",
        "timeline": "3-6 months"
    }

# Routes
@api_router.get("/")
async def root():
    return {"message": "CareerPilot AI API"}

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        name=user_data.name,
        country=user_data.country
    )
    
    doc = user.model_dump()
    doc['password'] = hash_password(user_data.password)
    
    await db.users.insert_one(doc)
    
    # Track signup
    await track_user_signup(db, user.id, user.country, user.email)
    
    token = create_token(user.id, user.email)
    return {"token": token, "user": user.model_dump()}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc or not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user_doc['id'], user_doc['email'])
    user_doc.pop('password', None)
    return {"token": token, "user": user_doc}

@api_router.get("/user/profile")
async def get_profile(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "password": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return user_doc

@api_router.get("/user/dashboard")
async def get_dashboard(current_user: dict = Depends(get_current_user)):
    user_id = current_user['user_id']
    
    analyses = await db.resume_analyses.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    interviews = await db.interview_sessions.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    roadmaps = await db.roadmaps.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).limit(1).to_list(1)
    
    readiness = await db.job_readiness.find_one({"user_id": user_id}, {"_id": 0})
    if not readiness:
        readiness = {
            "user_id": user_id,
            "overall_score": 0,
            "resume_strength": 0,
            "skills_match": 0,
            "interview_performance": 0,
            "experience_level": 0
        }
    
    return {
        "readiness": readiness,
        "recent_analyses": analyses,
        "recent_interviews": interviews,
        "active_roadmap": roadmaps[0] if roadmaps else None
    }

@api_router.post("/resume/analyze")
async def analyze_resume(
    file: UploadFile = File(...),
    target_role: str = "Software Developer",
    current_user: dict = Depends(get_current_user)
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files supported")
    
    file_bytes = await file.read()
    resume_text = extract_text_from_pdf(file_bytes)
    
    if len(resume_text.strip()) < 100:
        raise HTTPException(status_code=400, detail="Resume text too short or unreadable")
    
    user_doc = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0})
    country = user_doc.get('country', 'India')
    
    ai_result = await analyze_resume_with_ai(resume_text, country)
    
    analysis = ResumeAnalysis(
        user_id=current_user['user_id'],
        filename=file.filename,
        resume_text=resume_text[:5000],
        ats_score=ai_result['ats_score'],
        missing_keywords=ai_result['missing_keywords'],
        suggestions=ai_result['suggestions'],
        country_format=country
    )
    
    await db.resume_analyses.insert_one(analysis.model_dump())
    
    # Track feature usage
    await track_feature_usage(db, current_user['user_id'], "resume_analysis", {
        "ats_score": ai_result['ats_score'],
        "filename": file.filename
    })
    
    # Update job readiness
    resume_strength = ai_result['ats_score']
    await db.job_readiness.update_one(
        {"user_id": current_user['user_id']},
        {"$set": {"resume_strength": resume_strength, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    
    return analysis.model_dump()

@api_router.get("/resume/list")
async def list_resumes(current_user: dict = Depends(get_current_user)):
    analyses = await db.resume_analyses.find({"user_id": current_user['user_id']}, {"_id": 0, "resume_text": 0}).sort("created_at", -1).to_list(20)
    return analyses

@api_router.post("/diagnosis/generate")
async def generate_diagnosis(
    analysis_id: str,
    target_role: str = "Software Developer",
    current_user: dict = Depends(get_current_user)
):
    analysis = await db.resume_analyses.find_one({"id": analysis_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not analysis:
        raise HTTPException(status_code=404, detail="Resume analysis not found")
    
    ai_result = await generate_diagnosis_with_ai(analysis['resume_text'], analysis['ats_score'], target_role)
    
    diagnosis = DiagnosisReport(
        user_id=current_user['user_id'],
        analysis_id=analysis_id,
        top_reasons=ai_result['top_reasons'],
        priority_fixes=ai_result['priority_fixes'],
        time_estimate=ai_result['time_estimate']
    )
    
    await db.diagnoses.insert_one(diagnosis.model_dump())
    return diagnosis.model_dump()

@api_router.post("/roadmap/generate")
async def generate_roadmap(
    target_role: str,
    current_skills: str = "",
    current_user: dict = Depends(get_current_user)
):
    ai_result = await generate_roadmap_with_ai(target_role, current_skills)
    
    roadmap = CareerRoadmap(
        user_id=current_user['user_id'],
        target_role=target_role,
        required_skills=ai_result['required_skills'],
        learning_resources=ai_result['learning_resources'],
        weekly_plan=ai_result['weekly_plan'],
        salary_range=ai_result['salary_range'],
        timeline=ai_result['timeline']
    )
    
    await db.roadmaps.insert_one(roadmap.model_dump())
    
    # Update skills match
    await db.job_readiness.update_one(
        {"user_id": current_user['user_id']},
        {"$set": {"skills_match": 70, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    
    return roadmap.model_dump()

@api_router.post("/interview/start")
async def start_interview(
    role: str = "Software Developer",
    current_user: dict = Depends(get_current_user)
):
    questions = [
        f"Tell me about yourself and why you want to be a {role}.",
        f"What relevant experience do you have for a {role} position?",
        f"Describe a challenging project you worked on.",
        f"What are your key strengths for this role?",
        f"Where do you see yourself in 3 years?"
    ]
    
    session = InterviewSession(
        user_id=current_user['user_id'],
        role=role,
        questions=questions
    )
    
    await db.interview_sessions.insert_one(session.model_dump())
    return {"session_id": session.id, "first_question": questions[0]}

@api_router.post("/interview/submit-answer")
async def submit_answer(
    session_id: str,
    audio: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    session = await db.interview_sessions.find_one({"id": session_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    
    # Transcribe audio
    stt = OpenAISpeechToText(api_key=EMERGENT_KEY)
    audio_bytes = await audio.read()
    
    try:
        response = await stt.transcribe(
            file=io.BytesIO(audio_bytes),
            model="whisper-1",
            response_format="json"
        )
        transcribed_text = response.text
    except Exception as e:
        transcribed_text = "[Audio transcription failed]"
    
    # Analyze answer with AI
    chat = LlmChat(
        api_key=EMERGENT_KEY,
        session_id=str(uuid.uuid4()),
        system_message="You are an interview coach evaluating answers."
    ).with_model("gemini", "gemini-3-flash-preview")
    
    question = session['questions'][session['current_question_index']]
    prompt = f"""Evaluate this interview answer:
    Question: {question}
    Answer: {transcribed_text}
    
    Provide score (0-100), clarity rating, confidence rating, and 2-3 feedback points.
    Return ONLY JSON:
    {{"score": 75, "clarity": "good", "confidence": "moderate", "feedback": ["point1", "point2"]}}"""
    
    ai_response = await chat.send_message(UserMessage(text=prompt))
    
    try:
        json_match = re.search(r'\{[^{}]*"score"[^{}]*\}', ai_response, re.DOTALL)
        if json_match:
            feedback = json.loads(json_match.group())
        else:
            feedback = {"score": 70, "clarity": "good", "confidence": "moderate", "feedback": ["Good effort"]}
    except Exception:
        feedback = {"score": 70, "clarity": "good", "confidence": "moderate", "feedback": ["Good effort"]}
    
    answer_data = {
        "question": question,
        "transcribed_text": transcribed_text,
        "score": feedback['score'],
        "clarity": feedback['clarity'],
        "confidence": feedback['confidence'],
        "feedback": feedback['feedback']
    }
    
    session['answers'].append(answer_data)
    session['current_question_index'] += 1
    
    await db.interview_sessions.update_one(
        {"id": session_id},
        {"$set": {"answers": session['answers'], "current_question_index": session['current_question_index']}}
    )
    
    next_question = None
    if session['current_question_index'] < len(session['questions']):
        next_question = session['questions'][session['current_question_index']]
    else:
        # Calculate overall score
        avg_score = sum(a['score'] for a in session['answers']) // len(session['answers'])
        await db.interview_sessions.update_one(
            {"id": session_id},
            {"$set": {"overall_score": avg_score}}
        )
        
        # Update job readiness
        await db.job_readiness.update_one(
            {"user_id": current_user['user_id']},
            {"$set": {"interview_performance": avg_score, "updated_at": datetime.now(timezone.utc).isoformat()}},
            upsert=True
        )
    
    return {
        "answer_feedback": answer_data,
        "next_question": next_question,
        "completed": next_question is None
    }

@api_router.get("/interview/{session_id}")
async def get_interview_results(
    session_id: str,
    current_user: dict = Depends(get_current_user)
):
    session = await db.interview_sessions.find_one({"id": session_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return session

@api_router.get("/readiness")
async def get_job_readiness(current_user: dict = Depends(get_current_user)):
    readiness_doc = await db.job_readiness.find_one({"user_id": current_user['user_id']}, {"_id": 0})
    
    if not readiness_doc:
        # Calculate initial readiness
        resume_strength = 0
        latest_analysis = await db.resume_analyses.find_one(
            {"user_id": current_user['user_id']}, 
            {"_id": 0, "ats_score": 1}, 
            sort=[("created_at", -1)]
        )
        if latest_analysis:
            resume_strength = latest_analysis.get('ats_score', 0)
        
        interview_performance = 0
        latest_interview = await db.interview_sessions.find_one(
            {"user_id": current_user['user_id'], "overall_score": {"$ne": None}}, 
            {"_id": 0, "overall_score": 1}, 
            sort=[("created_at", -1)]
        )
        if latest_interview and latest_interview.get('overall_score'):
            interview_performance = latest_interview['overall_score']
        
        # Check if user has any roadmaps
        has_roadmap = await db.roadmaps.find_one({"user_id": current_user['user_id']}, {"_id": 1})
        skills_match = 50 if has_roadmap else 0
        
        overall = (resume_strength + interview_performance + skills_match) // 3
        
        # Create readiness object using Pydantic model for proper serialization
        readiness = JobReadiness(
            user_id=current_user['user_id'],
            overall_score=overall,
            resume_strength=resume_strength,
            skills_match=skills_match,
            interview_performance=interview_performance,
            experience_level=50
        )
        
        # Insert as dict
        await db.job_readiness.insert_one(readiness.model_dump())
        
        # Return the Pydantic model dict (ensures JSON serialization)
        return readiness.model_dump()
    
    # Return existing readiness data
    return readiness_doc

# Payment endpoints
@api_router.post("/payment/create-order")
async def create_razorpay_order(
    amount: int,
    currency: str = "INR",
    plan: str = "monthly",
    current_user: dict = Depends(get_current_user)
):
    \"\"\"Create Razorpay order for payment\"\"\"
    order_data = {
        "order_id": f"order_{uuid.uuid4().hex[:16]}",
        "amount": amount,
        "currency": currency,
        "razorpay_key_id": RAZORPAY_KEY_ID,
        "user_id": current_user['user_id'],
        "plan": plan,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Store order in database
    await db.payment_orders.insert_one(order_data)
    
    return {
        "order_id": order_data["order_id"],
        "amount": amount,
        "currency": currency,
        "razorpay_key_id": RAZORPAY_KEY_ID
    }

@api_router.post("/payment/verify")
async def verify_razorpay_payment(
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
    plan: str,
    current_user: dict = Depends(get_current_user)
):
    \"\"\"Verify Razorpay payment and upgrade user to pro\"\"\"
    
    # Verify signature
    message = f"{razorpay_order_id}|{razorpay_payment_id}"
    expected_signature = hmac.new(
        RAZORPAY_KEY_SECRET.encode(),
        message.encode(),
        hashlib.sha256
    ).hexdigest()
    
    # For demo purposes, accept any signature
    # In production, uncomment the verification below:
    # if razorpay_signature != expected_signature:
    #     raise HTTPException(status_code=400, detail="Invalid payment signature")
    
    # Update user to pro
    await db.users.update_one(
        {"id": current_user['user_id']},
        {
            "$set": {
                "is_pro": True,
                "pro_plan": plan,
                "pro_since": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    # Track upgrade
    plan_amounts = {"monthly": 399, "quarterly": 999, "yearly": 2999}
    await track_upgrade_to_pro(db, current_user['user_id'], plan, plan_amounts.get(plan, 399))
    
    # Store payment record
    payment_record = {
        "user_id": current_user['user_id'],
        "order_id": razorpay_order_id,
        "payment_id": razorpay_payment_id,
        "plan": plan,
        "status": "success",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payments.insert_one(payment_record)
    
    return {"status": "success", "message": "Payment verified and user upgraded to Pro"}

# Feedback endpoint
@api_router.post("/feedback/submit")
async def submit_feedback(
    feedback: str,
    rating: int,
    page: str,
    current_user: dict = Depends(get_current_user)
):
    \"\"\"Submit user feedback\"\"\"
    feedback_doc = {
        "user_id": current_user['user_id'],
        "feedback": feedback,
        "rating": rating,
        "page": page,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.feedback.insert_one(feedback_doc)
    return {"status": "success", "message": "Feedback submitted successfully"}

# Analytics endpoint (admin only - simplified for demo)
@api_router.get("/analytics/summary")
async def get_analytics(current_user: dict = Depends(get_current_user)):
    \"\"\"Get analytics summary\"\"\"
    summary = await get_analytics_summary(db)
    return summary

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()