import asyncio
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.chat import router as chat_router
from routes.timeline import router as timeline_router
from routes.device import router as device_router
from routes.scheduler_routes import router as scheduler_router
from services.scheduler import start_scheduler_loop, stop_scheduler_loop

app = FastAPI(
    title="KIKO - AI Personal Companion API",
    description="Sprint 4D: Real Notification Delivery Engine & Scheduler",
    version="1.0.0",
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(chat_router)
app.include_router(timeline_router)
app.include_router(device_router)
app.include_router(scheduler_router)


@app.on_event("startup")
async def startup_event():
    """Starts the independent background notification delivery scheduler loop."""
    asyncio.create_task(start_scheduler_loop())


@app.on_event("shutdown")
async def shutdown_event():
    """Stops the background notification delivery scheduler gracefully."""
    stop_scheduler_loop()


@app.get("/")
async def root():
    return {
        "status": "online",
        "companion": "KIKO",
        "message": "Your Personal AI Companion, PIE Engine, CAL & Real Notification Delivery Engine are active."
    }


if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
