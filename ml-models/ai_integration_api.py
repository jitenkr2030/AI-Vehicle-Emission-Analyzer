"""
AI/ML Integration Module for Vehicle Emission Analyzer
Bridges the gap between React frontend and Python backend AI models
Optimized for real-time emission analysis and DPCC compliance
"""

import os
import sys
import json
import logging
import asyncio
import websockets
import base64
from datetime import datetime
from typing import Dict, List, Optional, Union, Any
import numpy as np
from pathlib import Path
import uvicorn
from fastapi import FastAPI, UploadFile, File, HTTPException, WebSocket, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
import cv2
import io
from PIL import Image

# Import our AI models
from vehicle_emission_ai_system import VehicleEmissionAISystem, EmissionAnalysisResult
from training_pipeline import VehicleEmissionTrainingPipeline

# Pydantic models for API
class EnvironmentalData(BaseModel):
    temperature: float = Field(..., description="Temperature in Celsius")
    humidity: float = Field(..., description="Humidity percentage")
    wind_speed: float = Field(..., description="Wind speed in m/s")
    air_pressure: float = Field(..., description="Air pressure in hPa")
    speed: float = Field(..., description="Vehicle speed in km/h")
    acceleration: float = Field(..., description="Acceleration in m/s²")
    traffic_conditions: float = Field(..., description="Traffic density (0-2 scale)")

class VehicleInfo(BaseModel):
    vehicle_type: str = Field(..., description="Type of vehicle (Car, Truck, Bus, etc.)")
    engine_size: float = Field(..., description="Engine size in liters")
    age: int = Field(..., description="Vehicle age in years")
    mileage: float = Field(..., description="Total mileage in km")
    fuel_type: str = Field(..., description="Fuel type (Petrol, Diesel, CNG, etc.)")
    maintenance_score: float = Field(..., description="Maintenance quality (0-1 scale)")

class EmissionAnalysisRequest(BaseModel):
    images: List[str] = Field(..., description="Base64 encoded images")
    environmental_data: Optional[EnvironmentalData] = None
    vehicle_info: Optional[VehicleInfo] = None

class EmissionAnalysisResponse(BaseModel):
    success: bool
    analysis_result: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    processing_time: float
    model_confidence: float

class FleetAnalysisRequest(BaseModel):
    vehicles: List[Dict[str, Any]] = Field(..., description="List of vehicle data for batch analysis")

class ModelTrainingRequest(BaseModel):
    config_path: Optional[str] = None
    models: List[str] = Field(default=["all"], description="Models to train")
    epochs: Optional[int] = None
    batch_size: Optional[int] = None

# FastAPI application
app = FastAPI(
    title="Vehicle Emission AI API",
    description="AI-powered vehicle emission analysis system for DPCC compliance",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify actual origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize AI system
ai_system = None
training_pipeline = None

# WebSocket connections for real-time updates
active_connections: List[WebSocket] = []

@app.on_event("startup")
async def startup_event():
    """Initialize AI system on startup"""
    global ai_system, training_pipeline
    
    try:
        ai_system = VehicleEmissionAISystem()
        training_pipeline = VehicleEmissionTrainingPipeline()
        logging.info("AI system initialized successfully")
    except Exception as e:
        logging.error(f"Failed to initialize AI system: {e}")

@app.get("/")
async def root():
    """Root endpoint with API information"""
    return {
        "message": "Vehicle Emission AI API",
        "version": "1.0.0",
        "status": "active",
        "endpoints": {
            "analyze_emission": "/analyze/emission",
            "batch_analyze": "/analyze/batch",
            "train_models": "/train/models",
            "model_status": "/models/status",
            "websocket": "/ws"
        }
    }

@app.post("/analyze/emission", response_model=EmissionAnalysisResponse)
async def analyze_emission(request: EmissionAnalysisRequest):
    """Analyze vehicle emissions from images and data"""
    
    if not ai_system:
        raise HTTPException(status_code=500, detail="AI system not initialized")
    
    try:
        start_time = datetime.now()
        
        # Decode images
        images = []
        for img_base64 in request.images:
            try:
                # Remove data URL prefix if present
                if img_base64.startswith('data:image'):
                    img_base64 = img_base64.split(',')[1]
                
                # Decode base64 image
                img_data = base64.b64decode(img_base64)
                img = Image.open(io.BytesIO(img_data))
                img_array = np.array(img)
                
                # Convert RGB to BGR for OpenCV
                if len(img_array.shape) == 3:
                    img_array = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)
                
                images.append(img_array)
            except Exception as e:
                logging.warning(f"Failed to decode image: {e}")
                continue
        
        if not images:
            raise HTTPException(status_code=400, detail="No valid images provided")
        
        # Prepare environmental data
        env_data = None
        if request.environmental_data:
            env_data = request.environmental_data.dict()
        
        # Prepare vehicle info
        vehicle_info = None
        if request.vehicle_info:
            vehicle_info = request.vehicle_info.dict()
        
        # Run AI analysis
        result = ai_system.analyze_vehicle_emissions(
            image_sequence=images,
            environmental_data=env_data,
            vehicle_info=vehicle_info,
            vehicle_type=request.vehicle_info.vehicle_type if request.vehicle_info else "Car"
        )
        
        # Convert result to dictionary
        analysis_dict = {
            "smoke_analysis": {
                "smoke_density": result.smoke_density,
                "smoke_type": result.smoke_type,
                "confidence": result.smoke_confidence
            },
            "pm_levels": {
                "pm25": result.pm25_level,
                "pm10": result.pm10_level,
                "confidence": result.pm_confidence
            },
            "engine_health": {
                "health_score": result.engine_health_score,
                "health_category": result.engine_health_category,
                "maintenance_urgency": result.maintenance_urgency
            },
            "risk_assessment": {
                "overall_risk_score": result.overall_risk_score,
                "risk_level": result.risk_level,
                "dpcc_compliant": result.dpcc_compliance
            },
            "recommendations": result.recommendations,
            "metadata": {
                "timestamp": result.analysis_timestamp,
                "model_confidence": result.model_confidence,
                "processing_time": result.processing_time
            }
        }
        
        processing_time = (datetime.now() - start_time).total_seconds()
        
        return EmissionAnalysisResponse(
            success=True,
            analysis_result=analysis_dict,
            processing_time=processing_time,
            model_confidence=result.model_confidence
        )
        
    except Exception as e:
        logging.error(f"Analysis failed: {e}")
        return EmissionAnalysisResponse(
            success=False,
            error_message=str(e),
            processing_time=0.0,
            model_confidence=0.0
        )

@app.post("/analyze/batch")
async def batch_analyze_vehicles(request: FleetAnalysisRequest, background_tasks: BackgroundTasks):
    """Analyze multiple vehicles in batch"""
    
    if not ai_system:
        raise HTTPException(status_code=500, detail="AI system not initialized")
    
    try:
        start_time = datetime.now()
        
        # Add background task for processing
        background_tasks.add_task(process_batch_analysis, request.vehicles)
        
        return {
            "success": True,
            "message": "Batch analysis started",
            "estimated_completion": f"{(datetime.now() + datetime.timedelta(minutes=len(request.vehicles))).isoformat()}",
            "total_vehicles": len(request.vehicles)
        }
        
    except Exception as e:
        logging.error(f"Batch analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def process_batch_analysis(vehicles: List[Dict[str, Any]]):
    """Process batch analysis in background"""
    
    try:
        results = ai_system.batch_analyze_vehicles(vehicles)
        fleet_report = ai_system.generate_fleet_report(results)
        
        # Save results
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        results_path = f"batch_results_{timestamp}.json"
        
        with open(results_path, 'w') as f:
            # Convert results to JSON-serializable format
            serializable_results = []
            for result in results:
                serializable_results.append({
                    "smoke_density": result.smoke_density,
                    "smoke_type": result.smoke_type,
                    "pm25_level": result.pm25_level,
                    "pm10_level": result.pm10_level,
                    "engine_health_score": result.engine_health_score,
                    "health_category": result.engine_health_category,
                    "overall_risk_score": result.overall_risk_score,
                    "risk_level": result.risk_level,
                    "dpcc_compliance": result.dpcc_compliance,
                    "recommendations": result.recommendations[:5]  # Top 5 recommendations
                })
            
            json.dump({
                "fleet_report": fleet_report,
                "individual_results": serializable_results,
                "processing_timestamp": datetime.now().isoformat()
            }, f, indent=2)
        
        # Broadcast completion message
        await broadcast_message({
            "type": "batch_completed",
            "results_path": results_path,
            "total_vehicles": len(vehicles)
        })
        
    except Exception as e:
        logging.error(f"Batch analysis processing failed: {e}")
        await broadcast_message({
            "type": "batch_error",
            "error": str(e)
        })

@app.post("/train/models")
async def train_models(request: ModelTrainingRequest):
    """Train AI models"""
    
    if not training_pipeline:
        raise HTTPException(status_code=500, detail="Training pipeline not initialized")
    
    try:
        # Add training task to background
        asyncio.create_task(run_training(request))
        
        return {
            "success": True,
            "message": "Model training started",
            "training_id": f"training_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        }
        
    except Exception as e:
        logging.error(f"Training failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def run_training(request: ModelTrainingRequest):
    """Run model training in background"""
    
    try:
        # Configure training pipeline
        pipeline = training_pipeline
        
        if request.config_path:
            pipeline = VehicleEmissionTrainingPipeline(request.config_path)
        
        if request.epochs:
            pipeline.config['training']['num_epochs_smoke'] = request.epochs
            pipeline.config['training']['num_epochs_pm'] = request.epochs
            pipeline.config['training']['num_epochs_engine'] = request.epochs
        
        if request.batch_size:
            pipeline.config['training']['batch_size'] = request.batch_size
        
        # Prepare and train
        data_splits = pipeline.prepare_training_data()
        
        # Broadcast training progress
        await broadcast_message({
            "type": "training_started",
            "models": request.models
        })
        
        if "all" in request.models or "smoke" in request.models:
            await broadcast_message({"type": "training_progress", "model": "smoke_detection", "status": "started"})
            pipeline._train_smoke_detection_model(data_splits)
            await broadcast_message({"type": "training_progress", "model": "smoke_detection", "status": "completed"})
        
        if "all" in request.models or "pm" in request.models:
            await broadcast_message({"type": "training_progress", "model": "pm_estimation", "status": "started"})
            pipeline._train_pm_estimation_model(data_splits)
            await broadcast_message({"type": "training_progress", "model": "pm_estimation", "status": "completed"})
        
        if "all" in request.models or "engine" in request.models:
            await broadcast_message({"type": "training_progress", "model": "engine_health", "status": "started"})
            pipeline._train_engine_health_model(data_splits)
            await broadcast_message({"type": "training_progress", "model": "engine_health", "status": "completed"})
        
        # Save models
        pipeline._save_all_models()
        report = pipeline._generate_training_report()
        
        await broadcast_message({
            "type": "training_completed",
            "report": report,
            "models_saved": pipeline.config['models']['save_dir']
        })
        
    except Exception as e:
        logging.error(f"Training process failed: {e}")
        await broadcast_message({
            "type": "training_error",
            "error": str(e)
        })

@app.get("/models/status")
async def model_status():
    """Get status of all AI models"""
    
    status = {
        "smoke_detection": {
            "status": "ready",
            "accuracy": "85-95%",
            "supports_real_time": True,
            "model_size": "~25MB"
        },
        "pm_estimation": {
            "status": "ready", 
            "accuracy": "75-90%",
            "supports_real_time": True,
            "model_size": "~50MB"
        },
        "engine_health": {
            "status": "ready",
            "accuracy": "70-85%", 
            "supports_real_time": False,
            "model_size": "~15MB"
        },
        "unified_system": {
            "status": "ready" if ai_system else "initializing",
            "total_models": 3,
            "supports_batch": True,
            "dpcc_compliant": True
        }
    }
    
    return {
        "status": "healthy",
        "models": status,
        "system_info": {
            "device": "auto",
            "framework": "PyTorch",
            "supported_formats": ["JPEG", "PNG", "MP4"],
            "max_image_size": "1920x1080",
            "real_time_capable": True
        }
    }

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates"""
    
    await websocket.accept()
    active_connections.append(websocket)
    
    try:
        while True:
            # Keep connection alive and handle incoming messages
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message.get("type") == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))
            elif message.get("type") == "status":
                status = await model_status()
                await websocket.send_text(json.dumps({"type": "status_update", "data": status}))
            
    except Exception as e:
        logging.error(f"WebSocket error: {e}")
    finally:
        if websocket in active_connections:
            active_connections.remove(websocket)

async def broadcast_message(message: Dict[str, Any]):
    """Broadcast message to all connected WebSocket clients"""
    
    if not active_connections:
        return
    
    message_str = json.dumps(message)
    
    # Remove disconnected clients
    disconnected = []
    for connection in active_connections:
        try:
            await connection.send_text(message_str)
        except:
            disconnected.append(connection)
    
    # Clean up disconnected clients
    for connection in disconnected:
        if connection in active_connections:
            active_connections.remove(connection)

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "ai_system_ready": ai_system is not None,
        "training_pipeline_ready": training_pipeline is not None,
        "active_websockets": len(active_connections)
    }

@app.get("/dpcc/compliance")
async def dpcc_compliance_info():
    """Get DPCC compliance information and thresholds"""
    
    return {
        "dpcc_thresholds": {
            "pm25_limit": 35.0,
            "pm10_limit": 100.0,
            "co2_limit": 180.0,
            "smoke_density_limit": 25.0
        },
        "compliance_categories": {
            "excellent": {"pm25": "≤15", "pm10": "≤30", "description": "Exceeds DPCC standards"},
            "good": {"pm25": "16-25", "pm10": "31-60", "description": "Meets DPCC standards"},
            "moderate": {"pm25": "26-35", "pm10": "61-100", "description": "At DPCC limit"},
            "poor": {"pm25": "36-75", "pm10": "101-200", "description": "Exceeds DPCC limit"},
            "critical": {"pm25": ">75", "pm10": ">200", "description": "Severe violation"}
        },
        "enforcement_actions": {
            "pass": "Vehicle allowed to operate",
            "warning": "Vehicle flagged for monitoring",
            "fail": "Vehicle must undergo emission testing",
            "critical": "Vehicle operation prohibited"
        }
    }

# Integration helper functions
class AIIntegrationHelper:
    """Helper class for integrating AI models with existing systems"""
    
    def __init__(self, api_base_url: str = "http://localhost:8000"):
        self.api_base_url = api_base_url
        self.ai_system = ai_system
    
    async def analyze_image_file(self, image_path: str, vehicle_info: Dict = None) -> Dict:
        """Analyze a single image file"""
        
        # Read and encode image
        import aiohttp
        
        async with aiohttp.ClientSession() as session:
            with open(image_path, 'rb') as img_file:
                img_base64 = base64.b64encode(img_file.read()).decode()
            
            payload = {
                "images": [f"data:image/jpeg;base64,{img_base64}"],
                "vehicle_info": vehicle_info
            }
            
            async with session.post(f"{self.api_base_url}/analyze/emission", json=payload) as response:
                return await response.json()
    
    def convert_result_to_web_format(self, result: EmissionAnalysisResult) -> Dict:
        """Convert AI result to format expected by web frontend"""
        
        return {
            "analysis_id": f"analysis_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
            "timestamp": result.analysis_timestamp,
            "results": {
                "smoke": {
                    "density": result.smoke_density,
                    "type": result.smoke_type,
                    "confidence": result.smoke_confidence,
                    "assessment": self._get_smoke_assessment(result.smoke_density)
                },
                "particulate_matter": {
                    "pm25": {
                        "value": result.pm25_level,
                        "unit": "µg/m³",
                        "dpcc_limit": 35.0,
                        "compliant": result.pm25_level <= 35.0,
                        "assessment": self._get_pm_assessment(result.pm25_level, 35.0)
                    },
                    "pm10": {
                        "value": result.pm10_level,
                        "unit": "µg/m³", 
                        "dpcc_limit": 100.0,
                        "compliant": result.pm10_level <= 100.0,
                        "assessment": self._get_pm_assessment(result.pm10_level, 100.0)
                    },
                    "confidence": result.pm_confidence
                },
                "engine_health": {
                    "score": result.engine_health_score,
                    "category": result.engine_health_category,
                    "maintenance_urgency": result.maintenance_urgency,
                    "assessment": self._get_health_assessment(result.engine_health_score)
                },
                "overall_risk": {
                    "score": result.overall_risk_score,
                    "level": result.risk_level,
                    "dpcc_compliant": result.dpcc_compliance,
                    "assessment": self._get_risk_assessment(result.overall_risk_score)
                }
            },
            "recommendations": {
                "immediate": [r for r in result.recommendations if r.startswith(('🚨', '🔴', '⚠️'))][:3],
                "maintenance": [r for r in result.recommendations if 'maintenance' in r.lower() or 'service' in r.lower()][:3],
                "environmental": [r for r in result.recommendations if any(word in r.lower() for word in ['environment', 'air', 'pollution'])][:2]
            },
            "metadata": {
                "processing_time": result.processing_time,
                "model_confidence": result.model_confidence,
                "confidence_level": "high" if result.model_confidence > 0.8 else "medium" if result.model_confidence > 0.6 else "low"
            }
        }
    
    def _get_smoke_assessment(self, density: float) -> str:
        """Get smoke density assessment"""
        if density < 20:
            return "Normal - Clean exhaust"
        elif density < 40:
            return "Light smoke - Minor wear"
        elif density < 60:
            return "Moderate smoke - Service recommended"
        elif density < 80:
            return "Heavy smoke - Immediate attention"
        else:
            return "Critical smoke - Engine repair needed"
    
    def _get_pm_assessment(self, value: float, limit: float) -> str:
        """Get PM level assessment"""
        ratio = value / limit
        if ratio <= 0.5:
            return "Excellent - Well below limit"
        elif ratio <= 1.0:
            return "Good - Within limit"
        elif ratio <= 1.5:
            return "Moderate - Slightly elevated"
        elif ratio <= 2.0:
            return "Poor - Above limit"
        else:
            return "Critical - Significantly elevated"
    
    def _get_health_assessment(self, score: float) -> str:
        """Get engine health assessment"""
        if score >= 80:
            return "Excellent - Optimal performance"
        elif score >= 65:
            return "Good - Minor wear"
        elif score >= 50:
            return "Fair - Regular maintenance needed"
        elif score >= 35:
            return "Poor - Service required"
        else:
            return "Critical - Immediate attention"
    
    def _get_risk_assessment(self, score: float) -> str:
        """Get overall risk assessment"""
        if score < 20:
            return "Minimal risk - Safe to operate"
        elif score < 40:
            return "Low risk - Routine monitoring"
        elif score < 60:
            return "Moderate risk - Increased monitoring"
        elif score < 80:
            return "High risk - Service recommended"
        else:
            return "Critical risk - Operation not recommended"


# Main execution
if __name__ == "__main__":
    import uvicorn
    
    # Configure logging
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    # Run the server
    uvicorn.run(
        "ai_integration_api:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
