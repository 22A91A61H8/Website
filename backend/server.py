from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient
from typing import List, Optional, Dict, Any
import os
import uuid
import hashlib
from datetime import datetime, timedelta
import random

# Environment variables
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")

# MongoDB setup
client = MongoClient(MONGO_URL)
db = client.learning_platform

app = FastAPI(title="Learning Platform API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class UserRegister(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class User(BaseModel):
    id: str
    username: str
    email: str
    created_at: datetime
    progress: Dict[str, Any] = {}

class AttemptResponse(BaseModel):
    question_id: str
    user_answer: str
    is_correct: bool
    time_taken: int  # seconds

class AttemptRequest(BaseModel):
    domain: str
    topic: str
    mode: str  # quiz, flashcard, learning, practice, mock_interview
    responses: List[AttemptResponse]

# Sample question banks
QUESTION_BANKS = {
    "programming_languages": {
        "python": {
            "beginner": [
                {
                    "id": "py_b_1",
                    "question": "What is the correct way to create a list in Python?",
                    "options": ["list = [1, 2, 3]", "list = {1, 2, 3}", "list = (1, 2, 3)", "list = <1, 2, 3>"],
                    "correct_answer": "list = [1, 2, 3]",
                    "explanation": "Lists in Python are created using square brackets []",
                    "difficulty": "beginner"
                },
                {
                    "id": "py_b_2", 
                    "question": "Which keyword is used to define a function in Python?",
                    "options": ["func", "def", "function", "define"],
                    "correct_answer": "def",
                    "explanation": "The 'def' keyword is used to define functions in Python",
                    "difficulty": "beginner"
                },
                {
                    "id": "py_b_3",
                    "question": "What will print(type(5)) output?",
                    "options": ["<class 'int'>", "<class 'number'>", "<class 'integer'>", "<class 'num'>"],
                    "correct_answer": "<class 'int'>",
                    "explanation": "In Python, integers have the type 'int'",
                    "difficulty": "beginner"
                }
            ],
            "intermediate": [
                {
                    "id": "py_i_1",
                    "question": "What is a decorator in Python?",
                    "options": [
                        "A function that modifies another function",
                        "A type of variable",
                        "A loop structure", 
                        "A data type"
                    ],
                    "correct_answer": "A function that modifies another function",
                    "explanation": "Decorators are functions that modify or extend the functionality of other functions",
                    "difficulty": "intermediate"
                }
            ]
        },
        "javascript": {
            "beginner": [
                {
                    "id": "js_b_1",
                    "question": "How do you declare a variable in JavaScript?",
                    "options": ["var x = 5", "variable x = 5", "v x = 5", "declare x = 5"],
                    "correct_answer": "var x = 5",
                    "explanation": "Variables in JavaScript can be declared using var, let, or const",
                    "difficulty": "beginner"
                }
            ]
        }
    },
    "technologies": {
        "react": {
            "beginner": [
                {
                    "id": "react_b_1",
                    "question": "What is JSX in React?",
                    "options": [
                        "JavaScript XML - a syntax extension",
                        "Java Script eXtension",
                        "JSON XML format",
                        "JavaScript CSS extension"
                    ],
                    "correct_answer": "JavaScript XML - a syntax extension",
                    "explanation": "JSX allows you to write HTML-like syntax in JavaScript",
                    "difficulty": "beginner"
                }
            ]
        }
    },
    "soft_skills": {
        "communication": {
            "beginner": [
                {
                    "id": "comm_b_1",
                    "question": "What is active listening?",
                    "options": [
                        "Fully concentrating and responding to the speaker",
                        "Listening while doing other tasks",
                        "Waiting for your turn to speak",
                        "Hearing without paying attention"
                    ],
                    "correct_answer": "Fully concentrating and responding to the speaker",
                    "explanation": "Active listening involves full attention and engagement with the speaker",
                    "difficulty": "beginner"
                }
            ]
        }
    },
    "aptitude": {
        "logical_reasoning": {
            "beginner": [
                {
                    "id": "logic_b_1",
                    "question": "If all roses are flowers and some flowers are red, which statement is definitely true?",
                    "options": [
                        "All roses are red",
                        "Some roses are red", 
                        "No roses are red",
                        "Some roses may be red"
                    ],
                    "correct_answer": "Some roses may be red",
                    "explanation": "We cannot definitively say roses are red, only that it's possible",
                    "difficulty": "beginner"
                }
            ]
        }
    }
}

# Mock interview questions
MOCK_INTERVIEW_QUESTIONS = {
    "programming_languages": [
        "Tell me about your experience with Python programming.",
        "Explain the difference between list and tuple in Python.",
        "How do you handle errors in your code?",
        "Describe your approach to debugging complex problems."
    ],
    "technologies": [
        "What interests you most about React development?",
        "How do you ensure your applications are performant?",
        "Describe a challenging project you've worked on.",
        "How do you stay updated with new technologies?"
    ]
}

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def generate_user_id() -> str:
    return str(uuid.uuid4())

def get_questions_for_topic(domain: str, topic: str, difficulty: str = "beginner", count: int = 5) -> List[Dict]:
    """Get questions for a specific domain and topic"""
    if domain in QUESTION_BANKS and topic in QUESTION_BANKS[domain]:
        questions = QUESTION_BANKS[domain][topic].get(difficulty, [])
        return random.sample(questions, min(count, len(questions)))
    return []

def calculate_score(responses: List[AttemptResponse]) -> Dict[str, Any]:
    """Calculate score and generate improvement suggestions"""
    total_questions = len(responses)
    correct_answers = sum(1 for r in responses if r.is_correct)
    score_percentage = (correct_answers / total_questions) * 100 if total_questions > 0 else 0
    
    # Generate improvement suggestions based on performance
    suggestions = []
    if score_percentage < 50:
        suggestions.extend([
            "Focus on fundamental concepts",
            "Practice more basic questions",
            "Review core materials thoroughly"
        ])
    elif score_percentage < 75:
        suggestions.extend([
            "Good foundation, work on intermediate concepts",
            "Practice problem-solving techniques",
            "Focus on areas where you made mistakes"
        ])
    else:
        suggestions.extend([
            "Excellent performance! Try advanced topics",
            "Consider helping others to reinforce learning",
            "Explore real-world applications"
        ])
    
    # Analyze time performance
    avg_time = sum(r.time_taken for r in responses) / total_questions if total_questions > 0 else 0
    if avg_time > 60:  # More than 1 minute per question
        suggestions.append("Work on answering questions more quickly")
    
    return {
        "total_questions": total_questions,
        "correct_answers": correct_answers,
        "score_percentage": round(score_percentage, 2),
        "grade": get_grade(score_percentage),
        "time_analysis": {
            "average_time_per_question": round(avg_time, 2),
            "total_time": sum(r.time_taken for r in responses)
        },
        "improvement_suggestions": suggestions,
        "strengths": get_strengths(responses),
        "areas_for_improvement": get_improvement_areas(responses)
    }

def get_grade(percentage: float) -> str:
    if percentage >= 90: return "A+"
    elif percentage >= 80: return "A"
    elif percentage >= 70: return "B"
    elif percentage >= 60: return "C"
    elif percentage >= 50: return "D"
    else: return "F"

def get_strengths(responses: List[AttemptResponse]) -> List[str]:
    correct_responses = [r for r in responses if r.is_correct]
    if len(correct_responses) > len(responses) * 0.7:
        return ["Strong conceptual understanding", "Good problem-solving skills"]
    elif len(correct_responses) > len(responses) * 0.5:
        return ["Decent foundational knowledge"]
    else:
        return ["Room for improvement in all areas"]

def get_improvement_areas(responses: List[AttemptResponse]) -> List[str]:
    incorrect_responses = [r for r in responses if not r.is_correct]
    if len(incorrect_responses) > len(responses) * 0.5:
        return ["Basic concepts need reinforcement", "More practice required"]
    elif len(incorrect_responses) > 0:
        return ["Focus on specific weak areas"]
    else:
        return ["Continue with advanced topics"]

# API Routes
@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "message": "Learning Platform API is running"}

@app.post("/api/auth/register")
async def register_user(user_data: UserRegister):
    # Check if user already exists
    existing_user = db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")
    
    # Create new user
    user_id = generate_user_id()
    hashed_password = hash_password(user_data.password)
    
    user_doc = {
        "id": user_id,
        "username": user_data.username,
        "email": user_data.email,
        "password": hashed_password,
        "created_at": datetime.utcnow(),
        "progress": {}
    }
    
    db.users.insert_one(user_doc)
    
    # Return user without password
    return {
        "id": user_id,
        "username": user_data.username,
        "email": user_data.email,
        "message": "User registered successfully"
    }

@app.post("/api/auth/login")
async def login_user(login_data: UserLogin):
    hashed_password = hash_password(login_data.password)
    user = db.users.find_one({
        "email": login_data.email,
        "password": hashed_password
    })
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    return {
        "id": user["id"],
        "username": user["username"],
        "email": user["email"],
        "message": "Login successful"
    }

@app.get("/api/domains")
async def get_domains():
    return {
        "domains": [
            {
                "id": "programming_languages",
                "name": "Programming Languages",
                "description": "Learn and practice programming concepts",
                "topics": ["python", "javascript", "java", "cpp", "go"]
            },
            {
                "id": "technologies",
                "name": "Technologies",
                "description": "Master modern tech stacks",
                "topics": ["react", "nodejs", "docker", "kubernetes", "aws"]
            },
            {
                "id": "soft_skills",
                "name": "Soft Skills", 
                "description": "Develop interpersonal and communication skills",
                "topics": ["communication", "leadership", "teamwork", "time_management"]
            },
            {
                "id": "aptitude",
                "name": "Aptitude",
                "description": "Enhance logical and analytical thinking",
                "topics": ["logical_reasoning", "quantitative", "verbal", "analytical"]
            }
        ]
    }

@app.get("/api/domains/{domain}/topics")
async def get_topics(domain: str):
    domain_info = {
        "programming_languages": {
            "python": {"name": "Python", "difficulty": ["beginner", "intermediate", "advanced"]},
            "javascript": {"name": "JavaScript", "difficulty": ["beginner", "intermediate", "advanced"]},
            "java": {"name": "Java", "difficulty": ["beginner", "intermediate", "advanced"]},
            "cpp": {"name": "C++", "difficulty": ["beginner", "intermediate", "advanced"]},
            "go": {"name": "Go", "difficulty": ["beginner", "intermediate", "advanced"]}
        },
        "technologies": {
            "react": {"name": "React", "difficulty": ["beginner", "intermediate", "advanced"]},
            "nodejs": {"name": "Node.js", "difficulty": ["beginner", "intermediate", "advanced"]},
            "docker": {"name": "Docker", "difficulty": ["beginner", "intermediate", "advanced"]},
            "kubernetes": {"name": "Kubernetes", "difficulty": ["beginner", "intermediate", "advanced"]},
            "aws": {"name": "AWS", "difficulty": ["beginner", "intermediate", "advanced"]}
        },
        "soft_skills": {
            "communication": {"name": "Communication", "difficulty": ["beginner", "intermediate", "advanced"]},
            "leadership": {"name": "Leadership", "difficulty": ["beginner", "intermediate", "advanced"]},
            "teamwork": {"name": "Teamwork", "difficulty": ["beginner", "intermediate", "advanced"]},
            "time_management": {"name": "Time Management", "difficulty": ["beginner", "intermediate", "advanced"]}
        },
        "aptitude": {
            "logical_reasoning": {"name": "Logical Reasoning", "difficulty": ["beginner", "intermediate", "advanced"]},
            "quantitative": {"name": "Quantitative Aptitude", "difficulty": ["beginner", "intermediate", "advanced"]},
            "verbal": {"name": "Verbal Ability", "difficulty": ["beginner", "intermediate", "advanced"]},
            "analytical": {"name": "Analytical Reasoning", "difficulty": ["beginner", "intermediate", "advanced"]}
        }
    }
    
    if domain not in domain_info:
        raise HTTPException(status_code=404, detail="Domain not found")
    
    return {"topics": domain_info[domain]}

@app.get("/api/questions/{domain}/{topic}")
async def get_questions(domain: str, topic: str, difficulty: str = "beginner", count: int = 5):
    questions = get_questions_for_topic(domain, topic, difficulty, count)
    
    if not questions:
        # Return sample questions if none found
        questions = [{
            "id": f"sample_{domain}_{topic}_1",
            "question": f"Sample question for {topic} in {domain}",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correct_answer": "Option A",
            "explanation": "This is a sample question for demonstration",
            "difficulty": difficulty
        }]
    
    return {"questions": questions}

@app.post("/api/attempts")
async def submit_attempt(attempt: AttemptRequest):
    # Calculate score and generate report
    report = calculate_score(attempt.responses)
    
    # Save attempt to database
    attempt_doc = {
        "id": str(uuid.uuid4()),
        "domain": attempt.domain,
        "topic": attempt.topic,
        "mode": attempt.mode,
        "responses": [r.dict() for r in attempt.responses],
        "report": report,
        "created_at": datetime.utcnow()
    }
    
    db.attempts.insert_one(attempt_doc)
    
    return {
        "attempt_id": attempt_doc["id"],
        "report": report,
        "message": "Attempt submitted successfully"
    }

@app.get("/api/mock-interview/{domain}")
async def get_mock_interview_questions(domain: str):
    questions = MOCK_INTERVIEW_QUESTIONS.get(domain, [
        "Tell me about yourself and your interest in this field.",
        "What are your strengths and areas for improvement?",
        "Describe a challenging situation you've faced.",
        "Where do you see yourself in the next few years?"
    ])
    
    return {"questions": random.sample(questions, min(4, len(questions)))}

@app.get("/api/flashcards/{domain}/{topic}")
async def get_flashcards(domain: str, topic: str, difficulty: str = "beginner"):
    questions = get_questions_for_topic(domain, topic, difficulty, 10)
    
    # Convert questions to flashcard format
    flashcards = []
    for q in questions:
        flashcards.append({
            "id": q["id"],
            "front": q["question"],
            "back": f"Answer: {q['correct_answer']}\n\nExplanation: {q['explanation']}",
            "difficulty": q["difficulty"]
        })
    
    return {"flashcards": flashcards}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)