#!/bin/bash
# Quick Deployment Script for AI Vehicle Emission Analyzer
# This will get the basic system running for demonstration

echo "🚀 Starting Quick Deployment..."

# 1. Install Frontend Dependencies
echo "📦 Installing frontend dependencies..."
cd /workspace/client
npm install

# 2. Install Backend Dependencies  
echo "📦 Installing backend dependencies..."
cd /workspace/server
npm install

# 3. Install Python ML Dependencies
echo "📦 Installing Python ML dependencies..."
cd /workspace/ml-models
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
pip install tensorflow scikit-learn fastapi uvicorn websockets
pip install yolov5 transformers shap lime
pip install pandas numpy scipy albumentations
pip install pymongo geopy imageio tqdm

# 4. Start Backend Server
echo "🔧 Starting backend server..."
cd /workspace/server
node simple-backend.js &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"

# 5. Wait for backend to be ready
echo "⏳ Waiting for backend to start..."
sleep 5

# 6. Test Backend Health
echo "🩺 Testing backend health..."
curl -f http://localhost:3001/health || {
    echo "❌ Backend health check failed"
    exit 1
}

echo "✅ Backend is healthy!"

# 7. Start Frontend Development Server
echo "🌐 Starting frontend..."
cd /workspace/client
npm start &
FRONTEND_PID=$!
echo "Frontend PID: $FRONTEND_PID"

echo "🎉 Quick deployment complete!"
echo "Backend: http://localhost:3001"
echo "Frontend: http://localhost:3000"
echo ""
echo "Process PIDs:"
echo "- Backend: $BACKEND_PID"
echo "- Frontend: $FRONTEND_PID"
echo ""
echo "To stop: kill $BACKEND_PID $FRONTEND_PID"

# Keep script running
wait