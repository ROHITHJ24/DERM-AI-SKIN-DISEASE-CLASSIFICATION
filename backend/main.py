import os
import re
import io
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from backend.inference import load_models, predict_image
from backend.utils import load_classes
from PIL import Image, UnidentifiedImageError
import google.generativeai as genai
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from backend import patients as patients_router

load_dotenv()
app = FastAPI()

# MongoDB (Motor) setup (support both new and legacy env vars)
MONGODB_URI = (os.getenv("MONGODB_URI") or os.getenv("MONGO_URI") or "").strip()
DB_NAME = (os.getenv("MONGODB_DB") or os.getenv("DB_NAME") or "dermai")

@app.on_event("startup")
async def _startup_mongo():
    if MONGODB_URI:
        client = AsyncIOMotorClient(MONGODB_URI)
        app.state.mongo_client = client
        app.state.db = client[DB_NAME]
    else:
        app.state.mongo_client = None
        app.state.db = None

@app.on_event("shutdown")
async def _shutdown_mongo():
    client = getattr(app.state, "mongo_client", None)
    if client is not None:
        client.close()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PredictResponse(BaseModel):
    label: str
    confidence: float
    logits: list[float]

MODELS = None  # Lazy-load on first prediction so server can start without weights

@app.get("/ping")
def ping():
    return {"status": "ok"}

# Patients router (MongoDB-backed CRUD)
def _get_db():
    db = getattr(app.state, "db", None)
    if db is None:
        raise HTTPException(status_code=500, detail="Database not configured")
    return db

# Provide the DB to patients router via dependency override
app.dependency_overrides[getattr(patients_router, 'get_db')] = _get_db  # type: ignore
app.include_router(patients_router.router)

class ClassesResponse(BaseModel):
    classes: list[str]

@app.get("/classes", response_model=ClassesResponse)
def classes():
    global MODELS
    if MODELS and MODELS.get("classes"):
        return {"classes": MODELS.get("classes", [])}
    # Fallback: read directly from data/classes.txt
    classes_file = os.getenv("CLASSES_FILE", os.path.join(os.path.dirname(__file__), "..", "data", "classes.txt"))
    return {"classes": load_classes(classes_file)}

class StatusResponse(BaseModel):
    ok: bool
    mock: bool
    loaded_eff: bool
    loaded_swin: bool
    num_classes: int
    device: str
    eff_weights: str | None = None
    swin_weights: str | None = None

@app.get("/status", response_model=StatusResponse)
def status():
    global MODELS
    if MODELS is None:
        # Not loaded yet; report env-configured expectations
        return {
            "ok": False,
            "mock": os.getenv("MOCK_INFERENCE", "0") == "1",
            "loaded_eff": False,
            "loaded_swin": False,
            "num_classes": len(load_classes(os.getenv("CLASSES_FILE", os.path.join(os.path.dirname(__file__), "..", "data", "classes.txt")))) ,
            "device": "uninitialized",
            "eff_weights": os.getenv("EFF_WEIGHTS"),
            "swin_weights": os.getenv("SWIN_WEIGHTS"),
        }


class DBStatusResponse(BaseModel):
    ok: bool
    db_name: str | None = None
    collection: str | None = None
    can_connect: bool = False
    sample_count: int = 0


@app.get("/db-status", response_model=DBStatusResponse)
async def db_status():
    try:
        db = getattr(app.state, "db", None)
        if db is None:
            return {"ok": False, "db_name": None, "collection": None, "can_connect": False, "sample_count": 0}
        # Ping
        await db.command("ping")
        # Determine patients collection name similar to patients router
        import os as _os
        coll_name = (_os.getenv("PATIENTS_COLLECTION") or "patients").strip() or "patients"
        coll = db[coll_name]
        # Count a small sample to avoid heavy ops
        cnt = await coll.count_documents({}, limit=1)
        return {"ok": True, "db_name": str(db.name), "collection": coll_name, "can_connect": True, "sample_count": int(cnt)}
    except Exception:
        return {"ok": False, "db_name": str(getattr(getattr(app.state, "db", None), "name", None)), "collection": None, "can_connect": False, "sample_count": 0}
    return {
        "ok": bool(MODELS.get("mock") or MODELS.get("loaded_eff") or MODELS.get("loaded_swin")),
        "mock": bool(MODELS.get("mock")),
        "loaded_eff": bool(MODELS.get("loaded_eff")),
        "loaded_swin": bool(MODELS.get("loaded_swin")),
        "num_classes": len(MODELS.get("classes") or []),
        "device": str(MODELS.get("device")),
        "eff_weights": os.getenv("EFF_WEIGHTS"),
        "swin_weights": os.getenv("SWIN_WEIGHTS"),
    }

@app.post("/predict", response_model=PredictResponse)
async def predict(file: UploadFile = File(...)):
    try:
        global MODELS
        if MODELS is None:
            MODELS = load_models()
        if not file.content_type or not file.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="Please upload an image file")
        image_bytes = await file.read()
        # Validate that the payload is a real image
        try:
            img = Image.open(io.BytesIO(image_bytes))
            img.verify()  # Ensure it's decodable as an image
        except UnidentifiedImageError:
            raise HTTPException(status_code=400, detail="Invalid image file")
        except Exception:
            raise HTTPException(status_code=400, detail="Could not process the image")
        result = predict_image(image_bytes, MODELS)
        # Enforce a minimum confidence threshold for reliable outputs
        min_conf = float(os.getenv("MIN_CONFIDENCE", "0.5"))
        if result.get("confidence", 0.0) < min_conf:
            raise HTTPException(status_code=422, detail=f"Low confidence ({result.get('confidence'):.2f}); the image may not be a skin lesion or is unclear.")
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"inference_error: {e}")

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    model: str | None = None

class ChatResponse(BaseModel):
    reply: str

def _derm_reply(user_text: str) -> str:
    text = (user_text or '').strip()
    if not text:
        return (
            "Hello, I’m your dermatology assistant. Tell me about the skin concern—location, how long it’s been present, symptoms (itch, pain, bleeding), size/shape changes, and anything that worsens or improves it."
        )
    lower = text.lower()
    cues = {
        'acne': ['acne', 'pimple', 'whitehead', 'blackhead', 'comedone', 'breakout'],
        'eczema': ['eczema', 'atopic', 'dermatitis', 'itchy', 'itch', 'dry', 'flexural', 'flare'],
        'psoriasis': ['psoriasis', 'plaque', 'silvery', 'scaly', 'scalp', 'elbow', 'knee'],
        'fungal': ['ringworm', 'tinea', 'fungal', 'itchy ring', 'athlete', 'groin', 'peeling'],
        'bacterial': ['impetigo', 'honey crust', 'pus', 'boil', 'abscess', 'folliculitis'],
        'viral': ['wart', 'molluscum', 'herpes', 'cold sore'],
        'allergy': ['allergy', 'allergic', 'hives', 'urticaria', 'contact', 'nickel', 'rash after'],
        'rosacea': ['rosacea', 'flushing', 'persistent redness', 'telangiectasia'],
        'melanocytic': ['mole', 'nevus', 'changing spot', 'asymmetry', 'irregular border', 'bleeding'],
    }
    matched = []
    for label, kws in cues.items():
        if any(k in lower for k in kws):
            matched.append(label)
    # Extract simple features
    pain = bool(re.search(r"\b(pain|tender|hurts)\b", lower))
    itch = bool(re.search(r"\b(itch|itchy|pruritus)\b", lower))
    bleed = bool(re.search(r"\b(bleed|bleeding|blood)\b", lower))
    fever = bool(re.search(r"\b(fever|chills)\b", lower))
    growing = bool(re.search(r"\b(grow|growing|bigger|rapid)\b", lower))

    differentials_map = {
        'acne': 'Acne vulgaris',
        'eczema': 'Atopic dermatitis',
        'psoriasis': 'Psoriasis (plaque type)',
        'fungal': 'Tinea/fungal dermatitis',
        'bacterial': 'Bacterial folliculitis/impetigo',
        'viral': 'Viral lesion (e.g., wart/molluscum)',
        'allergy': 'Allergic/irritant contact dermatitis',
        'rosacea': 'Rosacea',
        'melanocytic': 'Atypical mole—needs in-person evaluation',
    }
    diffs = [differentials_map[m] for m in matched[:3]] or ['Non-specific dermatitis']

    red_flags = []
    if bleed or growing:
        red_flags.append('a changing or bleeding lesion')
    if fever or pain:
        red_flags.append('systemic symptoms (fever) or significant pain')

    advice = []
    if 'eczema' in matched:
        advice.append('Use gentle cleansers, liberal moisturizers; consider short course of low-to-mid potency topical steroid for flares.')
    if 'fungal' in matched:
        advice.append('Keep area dry; consider topical antifungal (e.g., clotrimazole) twice daily for 2–4 weeks.')
    if 'acne' in matched:
        advice.append('Non-comedogenic skincare; benzoyl peroxide or adapalene nightly as tolerated.')
    if not advice:
        advice.append('Avoid harsh scrubbing; use bland emollients; avoid new cosmetics or irritants until clarified.')

    triage = (
        "A few details help me narrow this: location, duration, evolution (growth/shape/color), symptoms (itch/pain/bleeding), distribution (one vs many), triggers (sun, soaps, metals), and prior treatments."
    )

    red = (" Additionally, please seek in-person care promptly for " + ", ".join(red_flags) + ".") if red_flags else ""

    return (
        "As your dermatology assistant: From what you shared, possible considerations include: "
        + "; ".join(diffs)
        + ". "
        + triage
        + " Initial guidance: "
        + " ".join(advice)
        + red
    )

def _gemini_reply(messages: list[dict], persona_hint: str = "") -> str:
    api_key = os.getenv("GOOGLE_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GOOGLE_API_KEY not set")
    genai.configure(api_key=api_key)
    model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
    model = genai.GenerativeModel(model_name)
    sys = (
        "You are a board-certified dermatologist. Communicate clearly and empathetically. "
        "Offer likely differentials, initial care advice, and red-flag guidance. "
        "Avoid definitive diagnosis without examination. Be concise and helpful."
    )
    if persona_hint:
        sys += " " + persona_hint
    history = []
    for m in messages:
        role = m.get("role", "user")
        content = m.get("content", "")
        history.append({"role": role, "parts": [content]})
    contents = [{"role": "user", "parts": [sys]}] + history
    resp = model.generate_content(contents)
    return getattr(resp, "text", "") or (resp.candidates[0].content.parts[0].text if getattr(resp, "candidates", None) else "")

@app.post("/chat", response_model=ChatResponse)
async def chat(body: ChatRequest):
    if not body.messages:
        raise HTTPException(status_code=400, detail="messages required")
    use_gemini = os.getenv("USE_GEMINI", "0") == "1" or (body.model or "").lower().startswith("gemini") or (body.model or "").lower().startswith("google")
    if use_gemini:
        try:
            reply = _gemini_reply([m.dict() if hasattr(m, "dict") else m for m in body.messages])
            if not reply.strip():
                raise RuntimeError("Empty reply from Gemini")
            return {"reply": reply.strip()}
        except Exception as e:
            last_user = next((m.content for m in reversed(body.messages) if m.role == "user"), "")
            fallback = _derm_reply(last_user)
            return {"reply": fallback}
    last_user = next((m.content for m in reversed(body.messages) if m.role == "user"), "")
    reply = _derm_reply(last_user)
    return {"reply": reply}
