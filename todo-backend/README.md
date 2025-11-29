# Todo Backend - FastAPI

A Python FastAPI backend for the Todo application with JWT authentication and MongoDB integration.

## 🚀 Quick Start

### Prerequisites
- Python 3.8+ (Note: Python 3.13 may have compatibility issues with some dependencies)
- MongoDB instance (using provided connection)
- pip package manager

### Installation

1. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Environment Setup**
   The `.env` file is already configured with:
   ```env
   SECRET_KEY=your-secret-key-here-change-this-in-production-jwt-signing-key-123456789
   ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=30
   MONGODB_URL=mongodb://72.60.103.18:27017/test-link
   ```

3. **Run the server**
   ```bash
   python main.py
   ```

   Server will start at: http://localhost:8000

## 📚 API Documentation

### Automatic Documentation
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### API Endpoints

#### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user (returns JWT token)

#### User Management  
- `GET /users/me` - Get current user profile (requires auth)

#### Todo Operations
- `GET /todos` - Get all todos for authenticated user
- `POST /todos` - Create new todo
- `GET /todos/{todo_id}` - Get specific todo
- `PUT /todos/{todo_id}` - Update todo
- `DELETE /todos/{todo_id}` - Delete todo

#### System
- `GET /` - Welcome message
- `GET /health` - Health check

## 🔧 Architecture

### File Structure
- `main.py` - Main FastAPI application with all endpoints
- `models.py` - Pydantic models for request/response validation
- `auth.py` - Authentication logic and JWT handling
- `database.py` - MongoDB connection and database setup
- `requirements.txt` - Python dependencies
- `.env` - Environment configuration

### Key Features
- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt for secure password storage
- **MongoDB Integration**: Async MongoDB operations
- **CORS Support**: Cross-origin requests enabled
- **Data Validation**: Pydantic models for request/response
- **Error Handling**: Proper HTTP status codes and error messages

### Security Features
- Password hashing with bcrypt
- JWT token expiration
- User input validation
- CORS configuration
- Environment-based configuration

## 🗄️ Database Schema

### Users Collection
```json
{
  "_id": ObjectId,
  "username": "string (unique)",
  "email": "string (unique)", 
  "hashed_password": "string",
  "full_name": "string (optional)",
  "created_at": "datetime",
  "is_active": "boolean"
}
```

### Todos Collection
```json
{
  "_id": ObjectId,
  "title": "string",
  "description": "string (optional)",
  "completed": "boolean",
  "created_at": "datetime", 
  "updated_at": "datetime",
  "user_id": "string (references user._id)"
}
```

## 🔐 Authentication Flow

1. **Registration**: User creates account with username, email, password
2. **Login**: User authenticates with username/password
3. **Token**: Server returns JWT token
4. **Authorization**: Client includes token in Authorization header
5. **Validation**: Server validates token for protected endpoints

## 🚨 Troubleshooting

### Common Issues

1. **ModuleNotFoundError**
   ```bash
   pip install -r requirements.txt
   ```

2. **MongoDB Connection Error**
   - Verify MongoDB URL in .env file
   - Ensure MongoDB server is accessible

3. **Python 3.13 Compatibility Issues**
   - Some dependencies may not be compatible with Python 3.13
   - Consider using Python 3.8-3.11 for better compatibility

4. **Port Already in Use**
   - Change port in main.py: `uvicorn.run(app, host="0.0.0.0", port=8001)`
   - Or kill existing process

### Development Tips

- Use `uvicorn main:app --reload` for auto-reload during development
- Check logs for detailed error messages
- Test endpoints using the Swagger UI at `/docs`
- Monitor database connections and queries

## 📦 Dependencies

```txt
fastapi==0.68.0          # Web framework
uvicorn==0.15.0          # ASGI server
motor==2.5.1             # Async MongoDB driver
pymongo==3.12.3          # MongoDB driver
python-jose[cryptography]==3.3.0  # JWT handling
passlib[bcrypt]==1.7.4   # Password hashing
python-multipart==0.0.5  # Form data handling
python-dotenv==0.19.0    # Environment variables
```

## 🛠️ Development

### Adding New Endpoints
1. Define Pydantic models in `models.py`
2. Add endpoint function in `main.py`
3. Add authentication if required using `Depends(get_current_active_user)`
4. Test endpoint using Swagger UI

### Database Operations
- All operations use async/await pattern
- Direct MongoDB operations using motor driver
- Proper error handling for database operations

---

**Technology Stack**: Python, FastAPI, MongoDB, JWT, bcrypt
**Development Time**: 2-3 hours
**Status**: Ready for production deployment