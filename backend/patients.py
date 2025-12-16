from typing import Optional, List, Any, Dict
import os
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr, Field
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

router = APIRouter(prefix="/patients", tags=["patients"])

def _collection(db: AsyncIOMotorDatabase):
    name = os.getenv("PATIENTS_COLLECTION", "patients").strip() or "patients"
    return db[name]


class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if isinstance(v, ObjectId):
            return v
        try:
            return ObjectId(str(v))
        except Exception:
            raise ValueError("Invalid ObjectId")


def serialize(doc: Dict[str, Any]) -> Dict[str, Any]:
    if not doc:
        return doc
    d = dict(doc)
    if d.get("_id") is not None:
        d["id"] = str(d.pop("_id"))
    return d


class PatientIn(BaseModel):
    full_name: str = Field(..., min_length=1)
    age: Optional[int] = Field(None, ge=0, le=120)
    dob: Optional[str] = None
    gender: Optional[str] = None
    contact_number: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None  # City, State, ZIP
    emergency_contact_name: Optional[str] = None
    emergency_contact_number: Optional[str] = None
    marital_status: Optional[str] = None
    occupation: Optional[str] = None
    user_id: Optional[str] = None  # link to app user if applicable
    assigned_doctor_id: Optional[str] = None


class PatientOut(PatientIn):
    id: str


async def get_db(dep=Depends(lambda: None)) -> AsyncIOMotorDatabase:
    # This dependency will be overridden by main.py to provide app.state.db
    raise RuntimeError("DB dependency not provided")


@router.get("/", response_model=List[PatientOut])
async def list_patients(
    db: AsyncIOMotorDatabase = Depends(get_db),
    user_id: Optional[str] = None,
    assigned_doctor_id: Optional[str] = None,
    limit: int = 100,
    skip: int = 0,
):
    q: Dict[str, Any] = {}
    if user_id:
        q["user_id"] = user_id
    if assigned_doctor_id:
        q["assigned_doctor_id"] = assigned_doctor_id
    cursor = _collection(db).find(q).skip(int(skip)).limit(int(limit))
    items = [serialize(d) async for d in cursor]
    return items  # type: ignore


@router.post("/", response_model=PatientOut)
async def create_patient(body: PatientIn, db: AsyncIOMotorDatabase = Depends(get_db)):
    doc = body.dict(exclude_unset=True)
    res = await _collection(db).insert_one(doc)
    created = await _collection(db).find_one({"_id": res.inserted_id})
    return serialize(created)  # type: ignore


@router.get("/{patient_id}", response_model=PatientOut)
async def get_patient(patient_id: str, db: AsyncIOMotorDatabase = Depends(get_db)):
    try:
        oid = ObjectId(patient_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid ID")
    doc = await _collection(db).find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    return serialize(doc)  # type: ignore


@router.put("/{patient_id}", response_model=PatientOut)
async def update_patient(patient_id: str, body: PatientIn, db: AsyncIOMotorDatabase = Depends(get_db)):
    try:
        oid = ObjectId(patient_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid ID")
    update_doc = {k: v for k, v in body.dict(exclude_unset=True).items()}
    if not update_doc:
        raise HTTPException(status_code=400, detail="No fields to update")
    res = await _collection(db).find_one_and_update({"_id": oid}, {"$set": update_doc}, return_document=True)
    if not res:
        raise HTTPException(status_code=404, detail="Not found")
    return serialize(res)  # type: ignore


@router.delete("/{patient_id}")
async def delete_patient(patient_id: str, db: AsyncIOMotorDatabase = Depends(get_db)):
    try:
        oid = ObjectId(patient_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid ID")
    res = await _collection(db).delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}
