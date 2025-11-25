"""
PM2.5/PM10 Estimation Model for Vehicle Emissions
Using computer vision and deep learning for particulate matter estimation
"""

import torch
import torch.nn as nn
import torch.optim as optim
import torch.nn.functional as F
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler, MinMaxScaler
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.neural_network import MLPRegressor
from sklearn.metrics import mean_squared_error, r2_score, mean_absolute_error
import logging
from typing import Tuple, List, Dict, Optional
import cv2
from pathlib import Path

class PMEstimationModel:
    """
    Ensemble model for PM2.5 and PM10 estimation from images and environmental data
    """
    
    def __init__(self, device: str = 'auto'):
        self.device = torch.device('cuda' if torch.cuda.is_available() and device == 'auto' else device)
        
        # Models
        self.cnn_model = None
        self.environmental_ml_model = None
        self.ensemble_model = None
        
        # Scalers
        self.image_scaler = None
        self.env_scaler = StandardScaler()
        self.target_scaler = MinMaxScaler()
        
        # Configuration
        self.target_classes = ['PM2.5', 'PM10']
        self.feature_columns = [
            'Temperature', 'Humidity', 'Wind_Speed', 'Air_Pressure',
            'Speed', 'Acceleration', 'Traffic_Conditions'
        ]
        
        # Preprocessing
        self.image_transform = self._get_image_transforms()
        
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger(__name__)
    
    def _get_image_transforms(self):
        """Get image preprocessing transforms"""
        import torchvision.transforms as transforms
        
        return transforms.Compose([
            transforms.ToPILImage(),
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
    
    def _build_cnn_model(self, image_shape: Tuple[int, int, int] = (224, 224, 3)) -> nn.Module:
        """Build CNN model for image-based PM estimation"""
        
        class PNCNet(nn.Module):
            """
            Particulate Matter Concentration Network
            Optimized for Indian vehicle traffic patterns
            """
            
            def __init__(self, num_targets=2):
                super(PNCNet, self).__init__()
                self.num_targets = num_targets
                
                # Convolutional backbone
                self.features = nn.Sequential(
                    # Block 1
                    nn.Conv2d(3, 64, 3, padding=1),
                    nn.BatchNorm2d(64),
                    nn.ReLU(inplace=True),
                    nn.Conv2d(64, 64, 3, padding=1),
                    nn.BatchNorm2d(64),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2),
                    nn.Dropout2d(0.1),
                    
                    # Block 2
                    nn.Conv2d(64, 128, 3, padding=1),
                    nn.BatchNorm2d(128),
                    nn.ReLU(inplace=True),
                    nn.Conv2d(128, 128, 3, padding=1),
                    nn.BatchNorm2d(128),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2),
                    nn.Dropout2d(0.1),
                    
                    # Block 3
                    nn.Conv2d(128, 256, 3, padding=1),
                    nn.BatchNorm2d(256),
                    nn.ReLU(inplace=True),
                    nn.Conv2d(256, 256, 3, padding=1),
                    nn.BatchNorm2d(256),
                    nn.ReLU(inplace=True),
                    nn.Conv2d(256, 256, 3, padding=1),
                    nn.BatchNorm2d(256),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2),
                    nn.Dropout2d(0.2),
                    
                    # Block 4
                    nn.Conv2d(256, 512, 3, padding=1),
                    nn.BatchNorm2d(512),
                    nn.ReLU(inplace=True),
                    nn.Conv2d(512, 512, 3, padding=1),
                    nn.BatchNorm2d(512),
                    nn.ReLU(inplace=True),
                    nn.Conv2d(512, 512, 3, padding=1),
                    nn.BatchNorm2d(512),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2),
                    nn.Dropout2d(0.2),
                )
                
                # Global average pooling
                self.global_pool = nn.AdaptiveAvgPool2d((7, 7))
                
                # Fully connected layers
                self.classifier = nn.Sequential(
                    nn.Linear(512 * 7 * 7, 1024),
                    nn.ReLU(inplace=True),
                    nn.Dropout(0.5),
                    nn.Linear(1024, 512),
                    nn.ReLU(inplace=True),
                    nn.Dropout(0.3),
                    nn.Linear(512, self.num_targets)
                )
                
                # Initialize weights
                self._initialize_weights()
            
            def _initialize_weights(self):
                """Initialize model weights"""
                for module in self.modules():
                    if isinstance(module, nn.Conv2d):
                        nn.init.kaiming_normal_(module.weight, mode='fan_out', nonlinearity='relu')
                    elif isinstance(module, nn.BatchNorm2d):
                        nn.init.constant_(module.weight, 1)
                        nn.init.constant_(module.bias, 0)
                    elif isinstance(module, nn.Linear):
                        nn.init.normal_(module.weight, 0, 0.01)
            
            def forward(self, x):
                # Extract features
                x = self.features(x)
                x = self.global_pool(x)
                x = x.view(x.size(0), -1)
                
                # Predict PM concentrations
                pm_predictions = self.classifier(x)
                
                return pm_predictions
        
        return PNCNet(len(self.target_classes)).to(self.device)
    
    def _build_environmental_ml_model(self):
        """Build ML model for environmental data"""
        # Use ensemble of Random Forest and Gradient Boosting
        return {
            'rf': RandomForestRegressor(
                n_estimators=200,
                max_depth=15,
                random_state=42,
                n_jobs=-1
            ),
            'gb': GradientBoostingRegressor(
                n_estimators=200,
                learning_rate=0.1,
                max_depth=6,
                random_state=42
            ),
            'mlp': MLPRegressor(
                hidden_layer_sizes=(128, 64, 32),
                activation='relu',
                solver='adam',
                alpha=0.001,
                max_iter=500,
                random_state=42
            )
        }
    
    def train_models(self, train_data: Dict, val_data: Dict = None):
        """Train both CNN and ML models"""
        
        self.logger.info("Starting PM estimation model training...")
        
        # Train CNN model
        if 'images' in train_data and 'pm_targets' in train_data:
            self.logger.info("Training CNN model...")
            self._train_cnn_model(train_data, val_data)
        
        # Train environmental ML model
        if 'environmental_data' in train_data and 'pm_targets' in train_data:
            self.logger.info("Training environmental ML model...")
            self._train_environmental_model(train_data, val_data)
        
        # Create ensemble model
        self.logger.info("Creating ensemble model...")
        self._create_ensemble_model()
    
    def _train_cnn_model(self, train_data: Dict, val_data: Dict = None):
        """Train CNN model for image-based PM estimation"""
        
        self.cnn_model = self._build_cnn_model()
        optimizer = optim.Adam(self.cnn_model.parameters(), lr=0.001, weight_decay=1e-4)
        scheduler = optim.lr_scheduler.StepLR(optimizer, step_size=10, gamma=0.1)
        criterion = nn.MSELoss()
        
        train_images = torch.tensor(train_data['images'], dtype=torch.float32)
        train_targets = torch.tensor(train_data['pm_targets'], dtype=torch.float32)
        
        # Create data loaders
        train_dataset = torch.utils.data.TensorDataset(train_images, train_targets)
        train_loader = torch.utils.data.DataLoader(train_dataset, batch_size=32, shuffle=True)
        
        num_epochs = 50
        best_loss = float('inf')
        
        self.cnn_model.train()
        
        for epoch in range(num_epochs):
            epoch_loss = 0.0
            
            for batch_images, batch_targets in train_loader:
                batch_images = batch_images.to(self.device)
                batch_targets = batch_targets.to(self.device)
                
                optimizer.zero_grad()
                predictions = self.cnn_model(batch_images)
                loss = criterion(predictions, batch_targets)
                loss.backward()
                optimizer.step()
                
                epoch_loss += loss.item()
            
            scheduler.step()
            avg_loss = epoch_loss / len(train_loader)
            
            if epoch % 10 == 0:
                self.logger.info(f"Epoch {epoch}/{num_epochs}: CNN Loss: {avg_loss:.4f}")
                
                # Save best model
                if avg_loss < best_loss:
                    best_loss = avg_loss
                    torch.save(self.cnn_model.state_dict(), 'best_cnn_model.pth')
        
        # Load best model
        self.cnn_model.load_state_dict(torch.load('best_cnn_model.pth'))
        self.logger.info("CNN model training completed!")
    
    def _train_environmental_model(self, train_data: Dict, val_data: Dict = None):
        """Train environmental ML model"""
        
        self.environmental_ml_model = self._build_environmental_ml_model()
        
        # Prepare data
        X_train = train_data['environmental_data']
        y_train = train_data['pm_targets']
        
        # Scale features
        X_train_scaled = self.env_scaler.fit_transform(X_train)
        y_train_scaled = self.target_scaler.fit_transform(y_train)
        
        # Train models
        for model_name, model in self.environmental_ml_model.items():
            self.logger.info(f"Training {model_name} model...")
            
            if model_name == 'mlp':
                model.fit(X_train_scaled, y_train_scaled)
            else:
                model.fit(X_train, y_train)
            
            # Validation
            if val_data:
                X_val = val_data['environmental_data']
                y_val = val_data['pm_targets']
                
                if model_name == 'mlp':
                    X_val_scaled = self.env_scaler.transform(X_val)
                    y_val_scaled = self.target_scaler.transform(y_val)
                    val_pred = model.predict(X_val_scaled)
                else:
                    val_pred = model.predict(X_val)
                
                mse = mean_squared_error(y_val, val_pred)
                r2 = r2_score(y_val, val_pred)
                
                self.logger.info(f"{model_name} - MSE: {mse:.4f}, R²: {r2:.4f}")
        
        self.logger.info("Environmental ML model training completed!")
    
    def _create_ensemble_model(self):
        """Create ensemble model for better predictions"""
        
        class EnsemblePMModel:
            def __init__(self, cnn_model, ml_models, env_scaler, target_scaler):
                self.cnn_model = cnn_model
                self.ml_models = ml_models
                self.env_scaler = env_scaler
                self.target_scaler = target_scaler
                self.device = next(cnn_model.parameters()).device
                
                # Ensemble weights (can be tuned)
                self.cnn_weight = 0.6
                self.ml_weight = 0.4
                
                # Individual ML model weights
                self.ml_weights = {
                    'rf': 0.4,
                    'gb': 0.3,
                    'mlp': 0.3
                }
            
            def predict(self, images: np.ndarray = None, environmental_data: np.ndarray = None) -> Dict:
                predictions = {}
                weights_sum = 0.0
                weighted_sum = np.zeros(2)  # PM2.5, PM10
                
                # CNN prediction
                if images is not None and self.cnn_model is not None:
                    cnn_input = torch.tensor(images, dtype=torch.float32).to(self.device)
                    cnn_pred = self.cnn_model(cnn_input)
                    cnn_result = cnn_pred.cpu().numpy().mean(axis=0)
                    
                    predictions['cnn'] = cnn_result
                    weighted_sum += self.cnn_weight * cnn_result
                    weights_sum += self.cnn_weight
                
                # ML model predictions
                if environmental_data is not None:
                    env_data_scaled = self.env_scaler.transform(environmental_data.reshape(1, -1))
                    ml_predictions = []
                    
                    for model_name, model in self.ml_models.items():
                        if model_name == 'mlp':
                            env_scaled = self.env_scaler.transform(environmental_data.reshape(1, -1))
                            target_scaled = model.predict(env_scaled)
                            pred = self.target_scaler.inverse_transform(target_scaled.reshape(1, -1))[0]
                        else:
                            pred = model.predict(environmental_data.reshape(1, -1))[0]
                        
                        ml_predictions.append(pred)
                        predictions[model_name] = pred
                    
                    # Weighted average of ML predictions
                    ml_weighted = sum(
                        self.ml_weights[name] * pred 
                        for name, pred in zip(self.ml_models.keys(), ml_predictions)
                    )
                    
                    weighted_sum += self.ml_weight * ml_weighted
                    weights_sum += self.ml_weight
                
                # Final prediction
                if weights_sum > 0:
                    final_prediction = weighted_sum / weights_sum
                else:
                    final_prediction = np.array([0.0, 0.0])
                
                predictions['ensemble'] = final_prediction
                return predictions
        
        self.ensemble_model = EnsemblePMModel(
            self.cnn_model, 
            self.environmental_ml_model, 
            self.env_scaler, 
            self.target_scaler
        )
    
    def predict_pm_levels(self, image: np.ndarray = None, environmental_data: Dict = None) -> Dict:
        """Predict PM2.5 and PM10 levels"""
        
        if self.ensemble_model is None:
            raise ValueError("Models not trained. Please call train_models() first.")
        
        result = {
            'pm25': 0.0,
            'pm10': 0.0,
            'confidence': 0.0,
            'source_contributions': {},
            'health_recommendations': []
        }
        
        # Prepare image data
        image_tensor = None
        if image is not None:
            image_tensor = self.image_transform(image).unsqueeze(0).to(self.device)
            # Duplicate for batch processing
            image_tensor = image_tensor.unsqueeze(0)
        
        # Prepare environmental data
        env_data_array = None
        if environmental_data is not None:
            env_data_array = np.array([
                environmental_data.get(col, 0.0) for col in self.feature_columns
            ])
        
        # Get predictions
        predictions = self.ensemble_model.predict(image_tensor, env_data_array)
        
        # Extract PM values
        if 'ensemble' in predictions:
            pm25, pm10 = predictions['ensemble']
            result['pm25'] = max(0.0, float(pm25))
            result['pm10'] = max(0.0, float(pm10))
        
        # Calculate confidence based on model agreement
        if len(predictions) > 1:
            all_predictions = np.array(list(predictions.values()))
            prediction_std = np.std(all_predictions, axis=0)
            max_std = np.max(prediction_std)
            confidence = max(0.0, 1.0 - max_std / 100.0)  # Normalize confidence
            result['confidence'] = confidence
        
        # Source contributions
        result['source_contributions'] = {
            'image_based': predictions.get('cnn', [0, 0]),
            'environmental': {
                name: pred for name, pred in predictions.items() 
                if name not in ['ensemble', 'cnn']
            }
        }
        
        # Health recommendations
        result['health_recommendations'] = self._generate_health_recommendations(result['pm25'], result['pm10'])
        
        return result
    
    def _generate_health_recommendations(self, pm25: float, pm10: float) -> List[str]:
        """Generate health recommendations based on PM levels"""
        
        recommendations = []
        
        # PM2.5 recommendations
        if pm25 > 75:
            recommendations.append("🔴 PM2.5 levels are hazardous - avoid outdoor activities")
            recommendations.append("Use air purifiers indoors")
        elif pm25 > 35:
            recommendations.append("🟡 PM2.5 levels are unhealthy for sensitive groups")
            recommendations.append("Limit prolonged outdoor exertion")
        elif pm25 > 12:
            recommendations.append("🟢 PM2.5 levels are acceptable for most people")
        else:
            recommendations.append("✅ PM2.5 levels are good")
        
        # PM10 recommendations
        if pm10 > 150:
            recommendations.append("🔴 PM10 levels are hazardous - wear N95 masks outdoors")
        elif pm10 > 100:
            recommendations.append("🟡 PM10 levels are unhealthy - reduce outdoor activities")
        elif pm10 > 50:
            recommendations.append("🟢 PM10 levels are moderate")
        else:
            recommendations.append("✅ PM10 levels are good")
        
        # Vehicle-specific recommendations
        if pm25 > 50 and pm10 > 100:
            recommendations.append("High particulate matter detected from vehicle")
            recommendations.append("Check engine health and consider emission testing")
            recommendations.append("Ensure proper vehicle maintenance")
        
        return recommendations
    
    def analyze_traffic_impact(self, traffic_density: float, weather_data: Dict) -> Dict:
        """Analyze traffic impact on particulate matter levels"""
        
        base_pm25 = weather_data.get('baseline_pm25', 15.0)
        base_pm10 = weather_data.get('baseline_pm10', 50.0)
        
        # Traffic density impact (0-1 scale)
        traffic_factor = 1.0 + (traffic_density * 2.0)  # Up to 3x increase
        
        # Weather adjustments
        humidity_factor = 1.0 - (weather_data.get('humidity', 50) / 200.0)  # High humidity reduces PM
        wind_factor = max(0.5, 1.0 - weather_data.get('wind_speed', 5) / 20.0)  # Wind disperses PM
        temperature_factor = 1.0 + (max(0, weather_data.get('temperature', 25) - 20) / 100.0)  # High temp increases PM
        
        # Calculate estimated PM levels
        estimated_pm25 = base_pm25 * traffic_factor * humidity_factor * wind_factor * temperature_factor
        estimated_pm10 = base_pm10 * traffic_factor * humidity_factor * wind_factor * temperature_factor
        
        return {
            'estimated_pm25': estimated_pm25,
            'estimated_pm10': estimated_pm10,
            'traffic_impact_factor': traffic_factor,
            'weather_impact_factor': {
                'humidity': humidity_factor,
                'wind': wind_factor,
                'temperature': temperature_factor
            }
        }
    
    def save_models(self, model_dir: str = "models"):
        """Save all trained models"""
        
        model_path = Path(model_dir)
        model_path.mkdir(exist_ok=True)
        
        # Save CNN model
        if self.cnn_model:
            torch.save({
                'model_state_dict': self.cnn_model.state_dict(),
                'architecture': 'PNCNet',
                'num_targets': len(self.target_classes),
                'feature_columns': self.feature_columns
            }, model_path / "cnn_pm_model.pth")
        
        # Save environmental model
        if self.environmental_ml_model:
            import pickle
            with open(model_path / "environmental_pm_model.pkl", 'wb') as f:
                pickle.dump({
                    'models': self.environmental_ml_model,
                    'env_scaler': self.env_scaler,
                    'target_scaler': self.target_scaler,
                    'feature_columns': self.feature_columns
                }, f)
        
        self.logger.info(f"Models saved to {model_dir}")
    
    def load_models(self, model_dir: str = "models"):
        """Load trained models"""
        
        model_path = Path(model_dir)
        
        # Load CNN model
        cnn_path = model_path / "cnn_pm_model.pth"
        if cnn_path.exists():
            checkpoint = torch.load(cnn_path, map_location=self.device)
            self.cnn_model = self._build_cnn_model()
            self.cnn_model.load_state_dict(checkpoint['model_state_dict'])
            self.feature_columns = checkpoint.get('feature_columns', self.feature_columns)
        
        # Load environmental model
        env_path = model_path / "environmental_pm_model.pkl"
        if env_path.exists():
            import pickle
            with open(env_path, 'rb') as f:
                model_data = pickle.load(f)
                self.environmental_ml_model = model_data['models']
                self.env_scaler = model_data['env_scaler']
                self.target_scaler = model_data['target_scaler']
                self.feature_columns = model_data.get('feature_columns', self.feature_columns)
        
        # Recreate ensemble model
        if self.cnn_model and self.environmental_ml_model:
            self._create_ensemble_model()
        
        self.logger.info(f"Models loaded from {model_dir}")


# Usage example
if __name__ == "__main__":
    # Initialize PM estimation model
    pm_model = PMEstimationModel()
    
    # Create sample data for demonstration
    sample_images = np.random.rand(100, 3, 224, 224)
    sample_env_data = np.random.rand(100, len(pm_model.feature_columns))
    sample_targets = np.random.rand(100, 2)  # PM2.5, PM10
    
    train_data = {
        'images': sample_images,
        'environmental_data': sample_env_data,
        'pm_targets': sample_targets
    }
    
    # Train models
    pm_model.train_models(train_data)
    
    # Test prediction
    sample_image = np.random.randint(0, 255, (480, 640, 3), dtype=np.uint8)
    sample_env = {
        'Temperature': 30.0,
        'Humidity': 60.0,
        'Wind_Speed': 5.0,
        'Air_Pressure': 1013.0,
        'Speed': 40.0,
        'Acceleration': 2.0,
        'Traffic_Conditions': 1.0
    }
    
    result = pm_model.predict_pm_levels(sample_image, sample_env)
    
    print("PM Estimation Results:")
    print(f"PM2.5: {result['pm25']:.2f} µg/m³")
    print(f"PM10: {result['pm10']:.2f} µg/m³")
    print(f"Confidence: {result['confidence']:.2f}")
    print("Recommendations:", result['health_recommendations'][:3])
