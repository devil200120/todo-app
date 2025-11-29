# 📱 Todo Mobile Application

A full-stack Todo application built with **React Native (Expo)** frontend and **Python FastAPI** backend with **MongoDB** database.

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Screenshots](#-screenshots)
- [Project Structure](#-project-structure)
- [API Endpoints](#-api-endpoints)
- [Installation & Setup](#-installation--setup)
- [Running the App](#-running-the-app)

---

## ✨ Features

### Authentication
- ✅ User Registration with email validation
- ✅ User Login with JWT token authentication
- ✅ Secure password hashing with bcrypt
- ✅ Persistent login sessions

### Todo Management
- ✅ Create, Read, Update, Delete todos
- ✅ Mark todos as complete/incomplete
- ✅ Priority levels (High, Medium, Low, None)
- ✅ Categories (Work, Personal, Shopping, Health, Finance, Other)
- ✅ Due dates support
- ✅ Subtasks with individual completion tracking
- ✅ Search and filter todos
- ✅ Todo statistics dashboard

### User Profile
- ✅ View user profile details
- ✅ Account information display
- ✅ Logout functionality

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React Native, Expo |
| **Backend** | Python, FastAPI |
| **Database** | MongoDB |
| **Authentication** | JWT (JSON Web Tokens) |
| **Password Hashing** | bcrypt |
| **HTTP Client** | Axios |
| **State Management** | React Hooks |

---

## 📸 Screenshots

### Authentication Screens

| Login Screen | Sign Up Screen |
|:------------:|:--------------:|
| ![Login](image.png) | ![Sign Up](image-1.png) |

### Dashboard & Todo Management

| Dashboard | Create Todo | Todo with Subtasks |
|:---------:|:-----------:|:------------------:|
| ![Dashboard](image-2.png) | ![Create Todo](image-3.png) | ![Subtasks](image-4.png) |

### Todo Features

| Priority & Categories | Todo List | Completed Todos |
|:---------------------:|:---------:|:---------------:|
| ![Priority](image-5.png) | ![Todo List](image-6.png) | ![Completed](image-7.png) |

### Profile Screen

| User Profile |
|:------------:|
| ![Profile](image-8.png) |

---

## 📁 Project Structure

```
Task/
├── todo-backend/           # Python FastAPI Backend
│   ├── main.py            # FastAPI application & routes
│   ├── auth.py            # Authentication logic (JWT, bcrypt)
│   ├── database.py        # MongoDB connection
│   ├── models.py          # Pydantic models
│   ├── requirements.txt   # Python dependencies
│   └── .env               # Environment variables
│
├── todo-frontend/          # React Native Frontend
│   └── TodoMobileApp/
│       ├── src/
│       │   ├── components/    # Reusable UI components
│       │   ├── screens/       # App screens
│       │   │   ├── AuthScreen.js
│       │   │   ├── DashboardScreen.js
│       │   │   └── ProfileScreen.js
│       │   ├── navigation/    # React Navigation setup
│       │   └── services/      # API service layer
│       │       └── api.js
│       ├── App.js
│       └── package.json
│
└── README.md
```

---

## 🔌 API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/auth/register` | Register a new user |
| `POST` | `/auth/login` | Login and get JWT token |
| `GET` | `/users/me` | Get current user profile |

### Todos

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/todos` | Get all todos (with filters) |
| `POST` | `/todos` | Create a new todo |
| `GET` | `/todos/{id}` | Get a specific todo |
| `PUT` | `/todos/{id}` | Update a todo |
| `DELETE` | `/todos/{id}` | Delete a todo |
| `GET` | `/todos/stats/summary` | Get todo statistics |

### Categories

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/categories` | Get available categories |

---

## ⚙️ Installation & Setup

### Prerequisites

- Python 3.10+
- Node.js 18+
- MongoDB (local or Atlas)
- Expo CLI
- Android Studio / Xcode (for emulators)

### Backend Setup

```bash
# Navigate to backend directory
cd todo-backend

# Install dependencies
pip install -r requirements.txt

# Create .env file with:
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
MONGODB_URL=mongodb://your-mongodb-url:27017/database-name

# Run the server
python main.py
```

### Frontend Setup

```bash
# Navigate to frontend directory
cd todo-frontend/TodoMobileApp

# Install dependencies
npm install

# Update API URL in src/services/api.js
# For Android Emulator: http://10.0.2.2:8000
# For Physical Device: http://YOUR_COMPUTER_IP:8000

# Start Expo
npx expo start
```

---

## 🚀 Running the App

1. **Start the Backend Server**
   ```bash
   cd todo-backend
   python main.py
   ```
   Server runs at `http://localhost:8000`

2. **Start the Mobile App**
   ```bash
   cd todo-frontend/TodoMobileApp
   npx expo start
   ```

3. **Open on Device/Emulator**
   - Press `a` for Android emulator
   - Press `i` for iOS simulator
   - Scan QR code with Expo Go app for physical device

---

## 👨‍💻 Author

**Assignment Submission for GrowEasy Full-Stack Developer Position**

---

## 📄 License

This project is created as part of a job application assignment.