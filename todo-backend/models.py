from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# Pydantic models for requests/responses
class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    full_name: Optional[str] = None


class UserLogin(BaseModel):
    username: str
    password: str


class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    full_name: Optional[str] = None
    created_at: datetime
    is_active: bool


# Subtask models
class SubtaskCreate(BaseModel):
    title: str
    completed: bool = False


class SubtaskResponse(BaseModel):
    id: str
    title: str
    completed: bool


class TodoCreate(BaseModel):
    title: str
    description: Optional[str] = None
    priority: Optional[str] = "none"  # high, medium, low, none
    category: Optional[str] = "Other"
    due_date: Optional[str] = None
    subtasks: Optional[List[SubtaskCreate]] = []


class TodoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    completed: Optional[bool] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    due_date: Optional[str] = None
    subtasks: Optional[List[dict]] = None


class TodoResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    completed: bool
    priority: str = "none"
    category: str = "Other"
    due_date: Optional[str] = None
    subtasks: List[SubtaskResponse] = []
    created_at: datetime
    updated_at: datetime
    user_id: str


class TodoStats(BaseModel):
    total: int
    completed: int
    pending: int
    overdue: int
    high_priority: int
    by_category: dict


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: Optional[str] = None
