import motor.motor_asyncio
import os
from dotenv import load_dotenv

load_dotenv()


class Database:
    client: motor.motor_asyncio.AsyncIOMotorClient = None
    database: motor.motor_asyncio.AsyncIOMotorDatabase = None


db = Database()


async def connect_to_mongo():
    """Create database connection"""
    mongodb_url = os.getenv("MONGODB_URL")
    print(f"Connecting to MongoDB: {mongodb_url}")

    # Add connection timeout
    db.client = motor.motor_asyncio.AsyncIOMotorClient(
        mongodb_url,
        serverSelectionTimeoutMS=5000,  # 5 second timeout
        connectTimeoutMS=5000
    )
    db.database = db.client["test-link"]

    # Test connection
    try:
        await db.client.admin.command('ping')
        print("Connected to MongoDB successfully!")
    except Exception as e:
        print(f"Failed to connect to MongoDB: {e}")
        # Don't raise - allow app to start but operations will fail
        db.database = None


async def close_mongo_connection():
    """Close database connection"""
    if db.client:
        db.client.close()
        print("Disconnected from MongoDB")


def get_database():
    return db.database
