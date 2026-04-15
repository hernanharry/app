from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File, Header, Query, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import os
import logging
import uuid
import bcrypt
import jwt
import requests
import secrets

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "crm-asana"
storage_key = None

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=15), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str) -> tuple:
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

class RegisterInput(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    avatar: Optional[str] = None
    created_at: str

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    color: Optional[str] = "#ef4444"

class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    color: str
    owner_id: str
    team_members: List[str]
    created_at: str

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    project_id: str
    status: str = "todo"
    priority: str = "medium"
    assigned_to: Optional[str] = None
    due_date: Optional[str] = None
    tags: List[str] = []

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    assigned_to: Optional[str] = None
    due_date: Optional[str] = None
    tags: Optional[List[str]] = None

class TaskResponse(BaseModel):
    id: str
    title: str
    description: Optional[str]
    project_id: str
    project_name: Optional[str] = None
    status: str
    priority: str
    assigned_to: Optional[str]
    assigned_to_name: Optional[str] = None
    assigned_to_avatar: Optional[str] = None
    due_date: Optional[str]
    tags: List[str]
    attachments: List[dict]
    created_by: str
    created_at: str
    updated_at: str

class CommentCreate(BaseModel):
    task_id: str
    content: str

class CommentResponse(BaseModel):
    id: str
    task_id: str
    user_id: str
    user_name: str
    user_avatar: Optional[str]
    content: str
    created_at: str

@api_router.post("/auth/register", response_model=UserResponse)
async def register(input: RegisterInput, response: Response):
    email_lower = input.email.lower()
    existing = await db.users.find_one({"email": email_lower})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    hashed = hash_password(input.password)
    user_doc = {
        "_id": ObjectId(),
        "id": user_id,
        "email": email_lower,
        "password_hash": hashed,
        "name": input.name,
        "role": "user",
        "avatar": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    access_token = create_access_token(str(user_doc["_id"]), email_lower)
    refresh_token = create_refresh_token(str(user_doc["_id"]))
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return UserResponse(
        id=user_id,
        email=email_lower,
        name=input.name,
        role="user",
        avatar=None,
        created_at=user_doc["created_at"]
    )

@api_router.post("/auth/login", response_model=UserResponse)
async def login(input: LoginInput, response: Response):
    email_lower = input.email.lower()
    user = await db.users.find_one({"email": email_lower})
    if not user or not verify_password(input.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    access_token = create_access_token(str(user["_id"]), email_lower)
    refresh_token = create_refresh_token(str(user["_id"]))
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return UserResponse(
        id=user.get("id", str(user["_id"])),
        email=user["email"],
        name=user["name"],
        role=user["role"],
        avatar=user.get("avatar"),
        created_at=user["created_at"]
    )

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out successfully"}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user.get("id", current_user.get("_id")),
        email=current_user["email"],
        name=current_user["name"],
        role=current_user["role"],
        avatar=current_user.get("avatar"),
        created_at=current_user["created_at"]
    )

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(current_user: dict = Depends(get_current_user)):
    users = await db.users.find({}, {"password_hash": 0}).to_list(100)
    return [
        UserResponse(
            id=u.get("id", str(u["_id"])),
            email=u["email"],
            name=u["name"],
            role=u["role"],
            avatar=u.get("avatar"),
            created_at=u["created_at"]
        ) for u in users
    ]

@api_router.post("/projects", response_model=ProjectResponse)
async def create_project(input: ProjectCreate, current_user: dict = Depends(get_current_user)):
    project_id = str(uuid.uuid4())
    user_id = current_user.get("id", current_user.get("_id"))
    project_doc = {
        "id": project_id,
        "name": input.name,
        "description": input.description,
        "color": input.color,
        "owner_id": user_id,
        "team_members": [user_id],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.projects.insert_one(project_doc)
    return ProjectResponse(**project_doc)

@api_router.get("/projects", response_model=List[ProjectResponse])
async def get_projects(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id", current_user.get("_id"))
    projects = await db.projects.find(
        {"team_members": user_id},
        {"_id": 0}
    ).to_list(100)
    return [ProjectResponse(**p) for p in projects]

@api_router.get("/projects/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectResponse(**project)

@api_router.post("/tasks", response_model=TaskResponse)
async def create_task(input: TaskCreate, current_user: dict = Depends(get_current_user)):
    task_id = str(uuid.uuid4())
    user_id = current_user.get("id", current_user.get("_id"))
    task_doc = {
        "id": task_id,
        "title": input.title,
        "description": input.description,
        "project_id": input.project_id,
        "status": input.status,
        "priority": input.priority,
        "assigned_to": input.assigned_to,
        "due_date": input.due_date,
        "tags": input.tags,
        "attachments": [],
        "created_by": user_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.tasks.insert_one(task_doc)
    
    project = await db.projects.find_one({"id": input.project_id}, {"_id": 0})
    assigned_user = None
    if input.assigned_to:
        assigned_user = await db.users.find_one({"id": input.assigned_to}, {"_id": 0})
    
    return TaskResponse(
        **task_doc,
        project_name=project["name"] if project else None,
        assigned_to_name=assigned_user["name"] if assigned_user else None,
        assigned_to_avatar=assigned_user.get("avatar") if assigned_user else None
    )

@api_router.get("/tasks", response_model=List[TaskResponse])
async def get_tasks(
    project_id: Optional[str] = None,
    status: Optional[str] = None,
    assigned_to: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if project_id:
        query["project_id"] = project_id
    if status:
        query["status"] = status
    if assigned_to:
        query["assigned_to"] = assigned_to
    
    tasks = await db.tasks.find(query, {"_id": 0}).to_list(1000)
    
    project_ids = list(set([t["project_id"] for t in tasks]))
    projects_map = {}
    if project_ids:
        projects = await db.projects.find({"id": {"$in": project_ids}}, {"_id": 0}).to_list(100)
        projects_map = {p["id"]: p for p in projects}
    
    user_ids = list(set([t.get("assigned_to") for t in tasks if t.get("assigned_to")]))
    users_map = {}
    if user_ids:
        users = await db.users.find({"id": {"$in": user_ids}}, {"_id": 0}).to_list(100)
        users_map = {u["id"]: u for u in users}
    
    result = []
    for t in tasks:
        project = projects_map.get(t["project_id"])
        assigned_user = users_map.get(t.get("assigned_to"))
        result.append(TaskResponse(
            **t,
            project_name=project["name"] if project else None,
            assigned_to_name=assigned_user["name"] if assigned_user else None,
            assigned_to_avatar=assigned_user.get("avatar") if assigned_user else None
        ))
    return result

@api_router.get("/tasks/{task_id}", response_model=TaskResponse)
async def get_task(task_id: str, current_user: dict = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    project = await db.projects.find_one({"id": task["project_id"]}, {"_id": 0})
    assigned_user = None
    if task.get("assigned_to"):
        assigned_user = await db.users.find_one({"id": task["assigned_to"]}, {"_id": 0})
    
    return TaskResponse(
        **task,
        project_name=project["name"] if project else None,
        assigned_to_name=assigned_user["name"] if assigned_user else None,
        assigned_to_avatar=assigned_user.get("avatar") if assigned_user else None
    )

@api_router.patch("/tasks/{task_id}", response_model=TaskResponse)
async def update_task(task_id: str, input: TaskUpdate, current_user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in input.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.tasks.update_one({"id": task_id}, {"$set": update_data})
    
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    project = await db.projects.find_one({"id": task["project_id"]}, {"_id": 0})
    assigned_user = None
    if task.get("assigned_to"):
        assigned_user = await db.users.find_one({"id": task["assigned_to"]}, {"_id": 0})
    
    return TaskResponse(
        **task,
        project_name=project["name"] if project else None,
        assigned_to_name=assigned_user["name"] if assigned_user else None,
        assigned_to_avatar=assigned_user.get("avatar") if assigned_user else None
    )

@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.tasks.delete_one({"id": task_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted successfully"}

@api_router.post("/tasks/{task_id}/upload")
async def upload_attachment(task_id: str, file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    user_id = current_user.get("id", current_user.get("_id"))
    path = f"{APP_NAME}/uploads/{user_id}/{uuid.uuid4()}.{ext}"
    data = await file.read()
    result = put_object(path, data, file.content_type or "application/octet-stream")
    
    file_id = str(uuid.uuid4())
    file_doc = {
        "id": file_id,
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": result["size"],
        "task_id": task_id,
        "uploaded_by": user_id,
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.files.insert_one(file_doc)
    
    await db.tasks.update_one(
        {"id": task_id},
        {"$push": {"attachments": {
            "id": file_id,
            "filename": file.filename,
            "size": result["size"],
            "path": result["path"]
        }}}
    )
    
    return {
        "id": file_id,
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": result["size"],
        "task_id": task_id,
        "created_at": file_doc["created_at"]
    }

@api_router.get("/files/{file_id}/download")
async def download_file(
    file_id: str,
    authorization: Optional[str] = Header(None),
    auth: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user)
):
    record = await db.files.find_one({"id": file_id, "is_deleted": False}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    
    data, content_type = get_object(record["storage_path"])
    return Response(content=data, media_type=record.get("content_type", content_type))

@api_router.post("/comments", response_model=CommentResponse)
async def create_comment(input: CommentCreate, current_user: dict = Depends(get_current_user)):
    comment_id = str(uuid.uuid4())
    user_id = current_user.get("id", current_user.get("_id"))
    comment_doc = {
        "id": comment_id,
        "task_id": input.task_id,
        "user_id": user_id,
        "content": input.content,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.comments.insert_one(comment_doc)
    
    return CommentResponse(
        id=comment_id,
        task_id=input.task_id,
        user_id=user_id,
        user_name=current_user["name"],
        user_avatar=current_user.get("avatar"),
        content=input.content,
        created_at=comment_doc["created_at"]
    )

@api_router.get("/comments/{task_id}", response_model=List[CommentResponse])
async def get_comments(task_id: str, current_user: dict = Depends(get_current_user)):
    comments = await db.comments.find({"task_id": task_id}, {"_id": 0}).to_list(100)
    
    user_ids = list(set([c["user_id"] for c in comments]))
    users_map = {}
    if user_ids:
        users = await db.users.find({"id": {"$in": user_ids}}, {"_id": 0}).to_list(100)
        users_map = {u["id"]: u for u in users}
    
    result = []
    for c in comments:
        user = users_map.get(c["user_id"])
        result.append(CommentResponse(
            **c,
            user_name=user["name"] if user else "Unknown",
            user_avatar=user.get("avatar") if user else None
        ))
    return result

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id", current_user.get("_id"))
    
    projects = await db.projects.find({"team_members": user_id}, {"_id": 0}).to_list(100)
    project_ids = [p["id"] for p in projects]
    
    all_tasks = await db.tasks.find({"project_id": {"$in": project_ids}}, {"_id": 0}).to_list(1000)
    
    my_tasks = [t for t in all_tasks if t.get("assigned_to") == user_id]
    
    total_tasks = len(all_tasks)
    completed_tasks = len([t for t in all_tasks if t["status"] == "done"])
    in_progress = len([t for t in all_tasks if t["status"] == "in_progress"])
    todo = len([t for t in all_tasks if t["status"] == "todo"])
    
    my_total = len(my_tasks)
    my_completed = len([t for t in my_tasks if t["status"] == "done"])
    my_pending = my_total - my_completed
    
    priority_breakdown = {
        "urgent": len([t for t in all_tasks if t["priority"] == "urgent"]),
        "high": len([t for t in all_tasks if t["priority"] == "high"]),
        "medium": len([t for t in all_tasks if t["priority"] == "medium"]),
        "low": len([t for t in all_tasks if t["priority"] == "low"])
    }
    
    return {
        "total_projects": len(projects),
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "in_progress": in_progress,
        "todo": todo,
        "my_tasks": my_total,
        "my_completed": my_completed,
        "my_pending": my_pending,
        "priority_breakdown": priority_breakdown,
        "completion_rate": round((completed_tasks / total_tasks * 100) if total_tasks > 0 else 0, 1)
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[os.environ.get('FRONTEND_URL', 'http://localhost:3000')],
    allow_methods=["*"],
    allow_headers=["*"],
)

async def seed_admin(db):
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@crm.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        hashed = hash_password(admin_password)
        admin_doc = {
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin User",
            "role": "admin",
            "avatar": "https://images.unsplash.com/photo-1680104073282-8462cdf70b6a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjV8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBwb3J0cmFpdCUyMGZhY2V8ZW58MHx8fHwxNzc2MjcwOTE2fDA&ixlib=rb-4.1.0&q=85",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_doc)
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
        logger.info("Admin password updated")

@app.on_event("startup")
async def startup():
    try:
        await seed_admin(db)
        await db.users.create_index("email", unique=True)
        await db.users.create_index("id", unique=True)
        await db.projects.create_index("id", unique=True)
        await db.tasks.create_index("id", unique=True)
        await db.comments.create_index("task_id")
        await db.files.create_index("task_id")
        init_storage()
        logger.info("Application started successfully")
    except Exception as e:
        logger.error(f"Startup error: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()