from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ['JWT_SECRET']  # Required - no fallback for security
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 30  # 30 days

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ============= Models =============

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    created_at: datetime

class CanvasData(BaseModel):
    objetivo_musical: str = ""
    musicos_referencia: List[str] = []
    ciclo_estudos: str = ""
    metas: List[str] = []
    materiais_referencia: List[str] = []
    harmonia: str = ""
    fraseado: str = ""
    tecnica: str = ""

class CanvasUpdate(BaseModel):
    objetivo_musical: Optional[str] = None
    musicos_referencia: Optional[List[str]] = None
    ciclo_estudos: Optional[str] = None
    metas: Optional[List[str]] = None
    materiais_referencia: Optional[List[str]] = None
    harmonia: Optional[str] = None
    fraseado: Optional[str] = None
    tecnica: Optional[str] = None

class Song(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    artist: str = ""
    difficulty: str = "medium"  # easy, medium, hard
    status: str = "learning"  # learning, practicing, mastered
    bpm_current: Optional[int] = None
    bpm_target: Optional[int] = None
    notes: str = ""
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class SongCreate(BaseModel):
    title: str
    artist: str = ""
    difficulty: str = "medium"
    status: str = "learning"
    bpm_current: Optional[int] = None
    bpm_target: Optional[int] = None
    notes: str = ""

class StudySession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    date: datetime = Field(default_factory=datetime.utcnow)
    duration: int  # minutes
    focus_area: str  # tecnica, harmonia, repertorio, etc
    notes: str = ""
    bpm_achieved: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class StudySessionCreate(BaseModel):
    duration: int
    focus_area: str
    notes: str = ""
    bpm_achieved: Optional[int] = None
    date: Optional[datetime] = None

class AIRequest(BaseModel):
    message: str
    context: Optional[Dict[str, Any]] = None

class AIResponse(BaseModel):
    response: str

# ============= Helper Functions =============

def clean_mongo_document(doc):
    """Remove MongoDB ObjectId and other non-serializable fields"""
    if doc is None:
        return None
    if isinstance(doc, list):
        return [clean_mongo_document(item) for item in doc]
    if isinstance(doc, dict):
        cleaned = {}
        for key, value in doc.items():
            if key == "_id":
                continue  # Skip MongoDB ObjectId
            if hasattr(value, '__dict__'):
                continue  # Skip non-serializable objects
            cleaned[key] = value
        return cleaned
    return doc

# ============= Authentication =============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    expiration = datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    return jwt.encode(
        {"user_id": user_id, "exp": expiration},
        JWT_SECRET,
        algorithm=JWT_ALGORITHM
    )

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============= Auth Routes =============

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    user_doc = {
        "_id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(user_doc)
    
    # Create empty canvas for user
    canvas_doc = {
        "user_id": user_id,
        "objetivo_musical": "",
        "musicos_referencia": [],
        "ciclo_estudos": "",
        "metas": [],
        "materiais_referencia": [],
        "harmonia": "",
        "fraseado": "",
        "tecnica": "",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    await db.canvas.insert_one(canvas_doc)
    
    token = create_token(user_id)
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user_data.email,
            "name": user_data.name
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["_id"])
    return {
        "token": token,
        "user": {
            "id": user["_id"],
            "email": user["email"],
            "name": user["name"]
        }
    }

@api_router.get("/auth/me")
async def get_me(user_id: str = Depends(get_current_user)):
    user = await db.users.find_one({"_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "id": user["_id"],
        "email": user["email"],
        "name": user["name"],
        "created_at": user["created_at"]
    }

# ============= Canvas Routes =============

@api_router.get("/canvas")
async def get_canvas(user_id: str = Depends(get_current_user)):
    canvas = await db.canvas.find_one({"user_id": user_id})
    if not canvas:
        # Create empty canvas if not exists
        canvas = {
            "user_id": user_id,
            "objetivo_musical": "",
            "musicos_referencia": [],
            "ciclo_estudos": "",
            "metas": [],
            "materiais_referencia": [],
            "harmonia": "",
            "fraseado": "",
            "tecnica": "",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        await db.canvas.insert_one(canvas)
    return clean_mongo_document(canvas)

@api_router.put("/canvas")
async def update_canvas(canvas_update: CanvasUpdate, user_id: str = Depends(get_current_user)):
    update_data = {k: v for k, v in canvas_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()
    
    result = await db.canvas.update_one(
        {"user_id": user_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Canvas not found")
    
    canvas = await db.canvas.find_one({"user_id": user_id})
    return clean_mongo_document(canvas)

# ============= Song/Repertoire Routes =============

@api_router.post("/songs")
async def create_song(song_data: SongCreate, user_id: str = Depends(get_current_user)):
    song = Song(user_id=user_id, **song_data.dict())
    await db.songs.insert_one(song.dict())
    return song

@api_router.get("/songs")
async def get_songs(user_id: str = Depends(get_current_user)):
    songs = await db.songs.find({"user_id": user_id}).sort("created_at", -1).limit(100).to_list(100)
    return clean_mongo_document(songs)

@api_router.get("/songs/{song_id}")
async def get_song(song_id: str, user_id: str = Depends(get_current_user)):
    song = await db.songs.find_one({"id": song_id, "user_id": user_id})
    if not song:
        raise HTTPException(status_code=404, detail="Song not found")
    return clean_mongo_document(song)

@api_router.put("/songs/{song_id}")
async def update_song(song_id: str, song_data: SongCreate, user_id: str = Depends(get_current_user)):
    update_data = song_data.dict()
    update_data["updated_at"] = datetime.utcnow()
    
    result = await db.songs.update_one(
        {"id": song_id, "user_id": user_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Song not found")
    
    song = await db.songs.find_one({"id": song_id, "user_id": user_id})
    return clean_mongo_document(song)

@api_router.delete("/songs/{song_id}")
async def delete_song(song_id: str, user_id: str = Depends(get_current_user)):
    result = await db.songs.delete_one({"id": song_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Song not found")
    return {"message": "Song deleted successfully"}

# ============= Study Session Routes =============

@api_router.post("/sessions")
async def create_session(session_data: StudySessionCreate, user_id: str = Depends(get_current_user)):
    session = StudySession(
        user_id=user_id,
        **session_data.dict(exclude={'date'}),
        date=session_data.date or datetime.utcnow()
    )
    await db.sessions.insert_one(session.dict())
    return session

@api_router.get("/sessions")
async def get_sessions(user_id: str = Depends(get_current_user), limit: int = 100):
    sessions = await db.sessions.find({"user_id": user_id}).sort("date", -1).limit(limit).to_list(limit)
    return clean_mongo_document(sessions)

@api_router.get("/sessions/stats")
async def get_session_stats(user_id: str = Depends(get_current_user)):
    # Get last 30 days of sessions
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    sessions = await db.sessions.find(
        {
            "user_id": user_id,
            "date": {"$gte": thirty_days_ago}
        },
        {
            "_id": 0,
            "duration": 1,
            "focus_area": 1
        }
    ).limit(500).to_list(500)
    
    total_minutes = sum(s["duration"] for s in sessions)
    total_sessions = len(sessions)
    
    # Group by focus area
    focus_breakdown = {}
    for session in sessions:
        area = session["focus_area"]
        focus_breakdown[area] = focus_breakdown.get(area, 0) + session["duration"]
    
    return {
        "total_minutes": total_minutes,
        "total_sessions": total_sessions,
        "focus_breakdown": focus_breakdown,
        "period_days": 30
    }

# ============= AI Assistant Routes =============

@api_router.post("/ai/advice")
async def get_ai_advice(request: AIRequest, user_id: str = Depends(get_current_user)):
    try:
        # Get user's canvas data for context
        canvas = await db.canvas.find_one({"user_id": user_id})
        
        # Build context message
        context_parts = []
        if canvas:
            if canvas.get("objetivo_musical"):
                context_parts.append(f"Objetivo Musical: {canvas['objetivo_musical']}")
            if canvas.get("musicos_referencia"):
                context_parts.append(f"Músicos de Referência: {', '.join(canvas['musicos_referencia'])}")
        
        context_str = "\n".join(context_parts) if context_parts else "Sem contexto ainda"
        
        # Initialize AI chat
        system_message = f"""Você é um especialista em aprendizado de guitarra usando o sistema JRS Guitar Canva.
        
Seu papel é ajudar guitarristas a:
- Organizar estudos de forma estruturada
- Criar planos de prática eficientes
- Sugerir exercícios e músicas
- Dar conselhos sobre técnica, harmonia e fraseado
- Monitorar evolução musical

Contexto do usuário:
{context_str}

Sempre seja prático, direto e focado em resultados musicais reais.
Responda em português."""
        
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=f"user_{user_id}",
            system_message=system_message
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=request.message)
        response = await chat.send_message(user_message)
        
        return AIResponse(response=response)
    except Exception as e:
        logging.error(f"AI advice error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")

# ============= Health Check =============

@api_router.get("/")
async def root():
    return {"message": "JRS Guitar Canva API", "status": "running"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
