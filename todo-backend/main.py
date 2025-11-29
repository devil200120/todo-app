from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from datetime import timedelta, datetime
from typing import List, Optional
from bson import ObjectId
import uuid

from models import (
    UserCreate, UserLogin, UserResponse,
    TodoCreate, TodoUpdate, TodoResponse, TodoStats, Token,
    SubtaskResponse
)
from auth import (
    authenticate_user, create_access_token, get_current_active_user,
    get_password_hash, ACCESS_TOKEN_EXPIRE_MINUTES
)
from database import connect_to_mongo, close_mongo_connection, get_database


# Default categories
DEFAULT_CATEGORIES = [
    {"name": "Work", "icon": "briefcase", "color": "#3b82f6"},
    {"name": "Personal", "icon": "person", "color": "#8b5cf6"},
    {"name": "Shopping", "icon": "cart", "color": "#10b981"},
    {"name": "Health", "icon": "fitness", "color": "#ef4444"},
    {"name": "Finance", "icon": "wallet", "color": "#f59e0b"},
    {"name": "Other", "icon": "ellipsis-horizontal", "color": "#6b7280"},
]


# Create FastAPI app
app = FastAPI(
    title="Todo API",
    description="A simple Todo API with authentication",
    version="1.0.0"
)


@app.on_event("startup")
async def startup_event():
    await connect_to_mongo()


@app.on_event("shutdown")
async def shutdown_event():
    await close_mongo_connection()


# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Authentication endpoints
@app.post("/auth/register", response_model=UserResponse)
async def register_user(user_data: UserCreate):
    """Register a new user"""
    database = get_database()

    # Check if user already exists
    existing_user_username = await database.users.find_one({"username": user_data.username})
    if existing_user_username:
        raise HTTPException(
            status_code=400,
            detail="Username already registered"
        )

    existing_user_email = await database.users.find_one({"email": user_data.email})
    if existing_user_email:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    # Create new user
    hashed_password = get_password_hash(user_data.password)
    user_doc = {
        "username": user_data.username,
        "email": user_data.email,
        "hashed_password": hashed_password,
        "full_name": user_data.full_name,
        "created_at": datetime.utcnow(),
        "is_active": True
    }

    result = await database.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id

    return UserResponse(
        id=str(user_doc["_id"]),
        username=user_doc["username"],
        email=user_doc["email"],
        full_name=user_doc["full_name"],
        created_at=user_doc["created_at"],
        is_active=user_doc["is_active"]
    )


@app.post("/auth/login", response_model=Token)
async def login_user(form_data: OAuth2PasswordRequestForm = Depends()):
    """Login user and return access token"""
    user_doc = await authenticate_user(form_data.username, form_data.password)
    if not user_doc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user_doc["username"]}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}


# User endpoints
@app.get("/users/me", response_model=UserResponse)
async def read_users_me(current_user_doc=Depends(get_current_active_user)):
    """Get current user profile"""
    return UserResponse(
        id=str(current_user_doc["_id"]),
        username=current_user_doc["username"],
        email=current_user_doc["email"],
        full_name=current_user_doc.get("full_name"),
        created_at=current_user_doc["created_at"],
        is_active=current_user_doc.get("is_active", True)
    )


# Todo endpoints
@app.post("/todos", response_model=TodoResponse)
async def create_todo(
    todo_data: TodoCreate,
    current_user_doc=Depends(get_current_active_user)
):
    """Create a new todo"""
    database = get_database()

    # Process subtasks with IDs
    subtasks = []
    if todo_data.subtasks:
        for st in todo_data.subtasks:
            subtasks.append({
                "id": f"subtask_{uuid.uuid4().hex[:8]}",
                "title": st.title,
                "completed": st.completed
            })

    todo_doc = {
        "title": todo_data.title,
        "description": todo_data.description,
        "completed": False,
        "priority": todo_data.priority or "none",
        "category": todo_data.category or "Other",
        "due_date": todo_data.due_date,
        "subtasks": subtasks,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "user_id": str(current_user_doc["_id"])
    }

    result = await database.todos.insert_one(todo_doc)
    todo_doc["_id"] = result.inserted_id

    return TodoResponse(
        id=str(todo_doc["_id"]),
        title=todo_doc["title"],
        description=todo_doc["description"],
        completed=todo_doc["completed"],
        priority=todo_doc["priority"],
        category=todo_doc["category"],
        due_date=todo_doc["due_date"],
        subtasks=[SubtaskResponse(**st) for st in todo_doc["subtasks"]],
        created_at=todo_doc["created_at"],
        updated_at=todo_doc["updated_at"],
        user_id=todo_doc["user_id"]
    )


@app.get("/todos", response_model=List[TodoResponse])
async def get_todos(
    current_user_doc=Depends(get_current_active_user),
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None
):
    """Get all todos for the current user with optional filters"""
    database = get_database()

    # Build query filter
    query = {"user_id": str(current_user_doc["_id"])}

    if status == "completed":
        query["completed"] = True
    elif status == "pending":
        query["completed"] = False
    elif status == "overdue":
        query["completed"] = False
        query["due_date"] = {"$lt": datetime.utcnow().isoformat(), "$ne": None}

    if priority:
        query["priority"] = priority

    if category:
        query["category"] = category

    todos_cursor = database.todos.find(query).sort("created_at", -1)
    todos = await todos_cursor.to_list(None)

    # Apply search filter if provided
    if search:
        search_lower = search.lower()
        todos = [t for t in todos if
                 search_lower in t.get("title", "").lower() or
                 search_lower in (t.get("description") or "").lower()]

    return [
        TodoResponse(
            id=str(todo["_id"]),
            title=todo["title"],
            description=todo.get("description"),
            completed=todo["completed"],
            priority=todo.get("priority", "none"),
            category=todo.get("category", "Other"),
            due_date=todo.get("due_date"),
            subtasks=[SubtaskResponse(**st)
                      for st in todo.get("subtasks", [])],
            created_at=todo["created_at"],
            updated_at=todo["updated_at"],
            user_id=todo["user_id"]
        )
        for todo in todos
    ]


# Stats endpoint - MUST be before /todos/{todo_id} routes
@app.get("/todos/stats/summary", response_model=TodoStats)
async def get_todo_stats(current_user_doc=Depends(get_current_active_user)):
    """Get todo statistics for current user"""
    database = get_database()

    user_id = str(current_user_doc["_id"])
    todos_cursor = database.todos.find({"user_id": user_id})
    todos = await todos_cursor.to_list(None)

    now = datetime.utcnow().isoformat()

    total = len(todos)
    completed = sum(1 for t in todos if t.get("completed", False))
    pending = total - completed
    overdue = sum(1 for t in todos if not t.get("completed", False)
                  and t.get("due_date") and t["due_date"] < now)
    high_priority = sum(1 for t in todos if t.get("priority") == "high")

    # Count by category
    by_category = {}
    for todo in todos:
        cat = todo.get("category", "Other")
        by_category[cat] = by_category.get(cat, 0) + 1

    return TodoStats(
        total=total,
        completed=completed,
        pending=pending,
        overdue=overdue,
        high_priority=high_priority,
        by_category=by_category
    )


@app.get("/todos/{todo_id}", response_model=TodoResponse)
async def get_todo(
    todo_id: str,
    current_user_doc=Depends(get_current_active_user)
):
    """Get a specific todo"""
    database = get_database()

    if not ObjectId.is_valid(todo_id):
        raise HTTPException(status_code=400, detail="Invalid todo ID")

    todo = await database.todos.find_one({"_id": ObjectId(todo_id)})
    if not todo or todo["user_id"] != str(current_user_doc["_id"]):
        raise HTTPException(status_code=404, detail="Todo not found")

    return TodoResponse(
        id=str(todo["_id"]),
        title=todo["title"],
        description=todo.get("description"),
        completed=todo["completed"],
        priority=todo.get("priority", "none"),
        category=todo.get("category", "Other"),
        due_date=todo.get("due_date"),
        subtasks=[SubtaskResponse(**st) for st in todo.get("subtasks", [])],
        created_at=todo["created_at"],
        updated_at=todo["updated_at"],
        user_id=todo["user_id"]
    )


@app.put("/todos/{todo_id}", response_model=TodoResponse)
async def update_todo(
    todo_id: str,
    todo_data: TodoUpdate,
    current_user_doc=Depends(get_current_active_user)
):
    """Update a todo"""
    database = get_database()

    if not ObjectId.is_valid(todo_id):
        raise HTTPException(status_code=400, detail="Invalid todo ID")

    todo = await database.todos.find_one({"_id": ObjectId(todo_id)})
    if not todo or todo["user_id"] != str(current_user_doc["_id"]):
        raise HTTPException(status_code=404, detail="Todo not found")

    # Update fields
    update_data = {"updated_at": datetime.utcnow()}
    if todo_data.title is not None:
        update_data["title"] = todo_data.title
    if todo_data.description is not None:
        update_data["description"] = todo_data.description
    if todo_data.completed is not None:
        update_data["completed"] = todo_data.completed
    if todo_data.priority is not None:
        update_data["priority"] = todo_data.priority
    if todo_data.category is not None:
        update_data["category"] = todo_data.category
    if todo_data.due_date is not None:
        update_data["due_date"] = todo_data.due_date
    if todo_data.subtasks is not None:
        # Process subtasks - ensure each has an id
        processed_subtasks = []
        for st in todo_data.subtasks:
            if isinstance(st, dict):
                if "id" not in st or not st["id"]:
                    st["id"] = f"subtask_{uuid.uuid4().hex[:8]}"
                processed_subtasks.append(st)
        update_data["subtasks"] = processed_subtasks

    await database.todos.update_one(
        {"_id": ObjectId(todo_id)},
        {"$set": update_data}
    )

    # Fetch updated todo
    updated_todo = await database.todos.find_one({"_id": ObjectId(todo_id)})

    return TodoResponse(
        id=str(updated_todo["_id"]),
        title=updated_todo["title"],
        description=updated_todo.get("description"),
        completed=updated_todo["completed"],
        priority=updated_todo.get("priority", "none"),
        category=updated_todo.get("category", "Other"),
        due_date=updated_todo.get("due_date"),
        subtasks=[SubtaskResponse(**st)
                  for st in updated_todo.get("subtasks", [])],
        created_at=updated_todo["created_at"],
        updated_at=updated_todo["updated_at"],
        user_id=updated_todo["user_id"]
    )


@app.delete("/todos/{todo_id}")
async def delete_todo(
    todo_id: str,
    current_user_doc=Depends(get_current_active_user)
):
    """Delete a todo"""
    database = get_database()

    if not ObjectId.is_valid(todo_id):
        raise HTTPException(status_code=400, detail="Invalid todo ID")

    todo = await database.todos.find_one({"_id": ObjectId(todo_id)})
    if not todo or todo["user_id"] != str(current_user_doc["_id"]):
        raise HTTPException(status_code=404, detail="Todo not found")

    await database.todos.delete_one({"_id": ObjectId(todo_id)})
    return {"message": "Todo deleted successfully"}


# Categories endpoint
@app.get("/categories")
async def get_categories():
    """Get available categories"""
    return DEFAULT_CATEGORIES


@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "Welcome to Todo API"}


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
