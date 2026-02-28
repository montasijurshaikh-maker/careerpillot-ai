from datetime import datetime, timezone
from typing import Dict, Any

# Analytics tracking functions

async def track_user_signup(db, user_id: str, country: str, email: str):
    """Track user signup event"""
    event = {
        "event_type": "user_signup",
        "user_id": user_id,
        "country": country,
        "email": email,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "metadata": {}
    }
    await db.analytics_events.insert_one(event)

async def track_feature_usage(db, user_id: str, feature: str, metadata: Dict[str, Any] = None):
    """Track feature usage"""
    event = {
        "event_type": "feature_usage",
        "user_id": user_id,
        "feature": feature,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "metadata": metadata or {}
    }
    await db.analytics_events.insert_one(event)

async def track_upgrade_to_pro(db, user_id: str, plan: str, amount: float):
    """Track pro plan upgrade"""
    event = {
        "event_type": "upgrade_to_pro",
        "user_id": user_id,
        "plan": plan,
        "amount": amount,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "metadata": {}
    }
    await db.analytics_events.insert_one(event)

async def get_analytics_summary(db):
    """Get analytics summary for admin"""
    total_users = await db.users.count_documents({})
    pro_users = await db.users.count_documents({"is_pro": True})
    total_resumes = await db.resume_analyses.count_documents({})
    total_interviews = await db.interview_sessions.count_documents({})
    total_roadmaps = await db.roadmaps.count_documents({})
    
    # Get signups by country
    country_pipeline = [
        {"$group": {"_id": "$country", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    countries = await db.users.aggregate(country_pipeline).to_list(100)
    
    # Get recent events
    recent_events = await db.analytics_events.find(
        {}, {"_id": 0}
    ).sort("timestamp", -1).limit(50).to_list(50)
    
    return {
        "total_users": total_users,
        "pro_users": pro_users,
        "free_users": total_users - pro_users,
        "conversion_rate": (pro_users / total_users * 100) if total_users > 0 else 0,
        "total_resumes_analyzed": total_resumes,
        "total_interviews_conducted": total_interviews,
        "total_roadmaps_generated": total_roadmaps,
        "users_by_country": countries,
        "recent_events": recent_events
    }