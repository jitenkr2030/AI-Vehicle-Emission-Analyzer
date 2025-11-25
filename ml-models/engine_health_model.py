"""
Engine Health Diagnostic Model for Vehicle Emission Analysis
Analyzes smoke patterns, emission data, and vehicle parameters for engine health assessment
"""

import torch
import torch.nn as nn
import torch.optim as optim
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import classification_report, accuracy_score, confusion_matrix
from sklearn.cluster import KMeans
import joblib
import logging
from typing import Dict, List, Tuple, Optional
import cv2
from pathlib import Path

class EngineHealthDiagnosticModel:
    """
    Comprehensive engine health assessment using multiple AI techniques
    """
    
    def __init__(self, device: str = 'auto'):
        self.device = torch.device('cuda' if torch.cuda.is_available() and device == 'auto' else device)
        
        # Models
        self.smoke_analyzer = None
        self.emission_classifier = None
        self.anomaly_detector = None
        self.health_scorer = None
        
        # Encoders and scalers
        self.scaler = StandardScaler()
        self.label_encoder = LabelEncoder()
        self.feature_scaler = StandardScaler()
        
        # Health categories
        self.health_categories = [
            'Excellent', 'Good', 'Fair', 'Poor', 'Critical', 'Failure Risk'
        ]
        
        # Symptom mapping
        self.symptom_mapping = {
            'white_smoke': {
                'cause': 'Coolant or oil burning',
                'severity': 'moderate',
                'diagnosis': 'Possible head gasket leak or valve guide seals'
            },
            'blue_smoke': {
                'cause': 'Oil burning',
                'severity': 'high',
                'diagnosis': 'Worn piston rings or valve guides'
            },
            'black_smoke': {
                'cause': 'Rich fuel mixture',
                'severity': 'moderate',
                'diagnosis': 'Faulty fuel injector or air filter'
            },
            'heavy_smoke': {
                'cause': 'Severe engine wear',
                'severity': 'critical',
                'diagnosis': 'Multiple engine component failure'
            },
            'light_smoke': {
                'cause': 'Normal operation',
                'severity': 'low',
                'diagnosis': 'Minor wear or normal combustion'
            }
        }
        
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger(__name__)
    
    def _build_smoke_analyzer(self, input_dim: int = 100, hidden_dim: int = 64) -> nn.Module:
        """Build neural network for smoke pattern analysis"""
        
        class SmokePatternAnalyzer(nn.Module):
            def __init__(self, input_dim=100, hidden_dim=64, num_classes=6):
                super(SmokePatternAnalyzer, self).__init__()
                
                self.layers = nn.Sequential(
                    nn.Linear(input_dim, hidden_dim),
                    nn.ReLU(),
                    nn.Dropout(0.2),
                    
                    nn.Linear(hidden_dim, hidden_dim // 2),
                    nn.ReLU(),
                    nn.Dropout(0.2),
                    
                    nn.Linear(hidden_dim // 2, hidden_dim // 4),
                    nn.ReLU(),
                    nn.Dropout(0.1),
                    
                    nn.Linear(hidden_dim // 4, num_classes),
                    nn.Sigmoid()  # Probability outputs
                )
            
            def forward(self, x):
                return self.layers(x)
        
        return SmokePatternAnalyzer(input_dim, hidden_dim, len(self.health_categories)).to(self.device)
    
    def train_engine_health_models(self, training_data: Dict):
        """Train all engine health diagnostic models"""
        
        self.logger.info("Training engine health diagnostic models...")
        
        # Prepare features
        features = self._prepare_features(training_data)
        
        # Train smoke pattern analyzer
        self._train_smoke_analyzer(features, training_data)
        
        # Train emission classifier
        self._train_emission_classifier(features, training_data)
        
        # Train anomaly detector
        self._train_anomaly_detector(features, training_data)
        
        # Create health scoring system
        self._create_health_scorer(features, training_data)
        
        self.logger.info("Engine health diagnostic training completed!")
    
    def _prepare_features(self, data: Dict) -> pd.DataFrame:
        """Prepare and engineer features for engine health analysis"""
        
        # Extract smoke features
        smoke_features = self._extract_smoke_features(data.get('smoke_data', []))
        
        # Extract emission features
        emission_features = self._extract_emission_features(data.get('emission_data', []))
        
        # Extract vehicle features
        vehicle_features = self._extract_vehicle_features(data.get('vehicle_data', []))
        
        # Combine all features
        features_df = pd.concat([smoke_features, emission_features, vehicle_features], axis=1)
        
        # Handle missing values
        features_df = features_df.fillna(features_df.mean())
        
        # Scale features
        features_scaled = self.scaler.fit_transform(features_df)
        features_df = pd.DataFrame(features_scaled, columns=features_df.columns)
        
        return features_df
    
    def _extract_smoke_features(self, smoke_data: List) -> pd.DataFrame:
        """Extract features from smoke analysis"""
        
        features = []
        
        for smoke_info in smoke_data:
            feature_row = {
                'smoke_density': smoke_info.get('density', 0.0),
                'smoke_opacity': smoke_info.get('opacity', 0.0),
                'smoke_color_hue': smoke_info.get('color_hue', 0.0),
                'smoke_color_saturation': smoke_info.get('color_saturation', 0.0),
                'smoke_particle_size': smoke_info.get('particle_size', 0.0),
                'smoke_dispersion_rate': smoke_info.get('dispersion_rate', 0.0),
                'smoke_frequency': smoke_info.get('frequency', 0.0),
                'smoke_pattern_complexity': smoke_info.get('pattern_complexity', 0.0)
            }
            features.append(feature_row)
        
        return pd.DataFrame(features) if features else pd.DataFrame()
    
    def _extract_emission_features(self, emission_data: List) -> pd.DataFrame:
        """Extract features from emission data"""
        
        features = []
        
        for emission_info in emission_data:
            feature_row = {
                'co2_level': emission_info.get('co2', 0.0),
                'nox_level': emission_info.get('nox', 0.0),
                'pm25_level': emission_info.get('pm25', 0.0),
                'pm10_level': emission_info.get('pm10', 0.0),
                'hc_level': emission_info.get('hc', 0.0),
                'co_level': emission_info.get('co', 0.0),
                'emission_ratio_pm25_co2': emission_info.get('pm25', 0.0) / max(emission_info.get('co2', 1.0), 1.0),
                'emission_ratio_nox_co2': emission_info.get('nox', 0.0) / max(emission_info.get('co2', 1.0), 1.0),
                'total_hydrocarbons': emission_info.get('hc', 0.0) + emission_info.get('voc', 0.0),
                'particulate_index': emission_info.get('pm25', 0.0) * 0.6 + emission_info.get('pm10', 0.0) * 0.4
            }
            features.append(feature_row)
        
        return pd.DataFrame(features) if features else pd.DataFrame()
    
    def _extract_vehicle_features(self, vehicle_data: List) -> pd.DataFrame:
        """Extract features from vehicle data"""
        
        features = []
        
        for vehicle_info in vehicle_data:
            feature_row = {
                'engine_size': vehicle_info.get('engine_size', 0.0),
                'vehicle_age': vehicle_info.get('age', 0.0),
                'mileage': vehicle_info.get('mileage', 0.0),
                'fuel_type': self._encode_fuel_type(vehicle_info.get('fuel_type', 'Petrol')),
                'maintenance_history': vehicle_info.get('maintenance_score', 0.5),
                'driving_conditions': vehicle_info.get('driving_severity', 0.5),
                'engine_temperature': vehicle_info.get('avg_temp', 90.0),
                'rpm_stability': vehicle_info.get('rpm_variance', 0.0)
            }
            features.append(feature_row)
        
        return pd.DataFrame(features) if features else pd.DataFrame()
    
    def _encode_fuel_type(self, fuel_type: str) -> float:
        """Encode fuel type as numerical value"""
        fuel_encoding = {
            'Petrol': 0.0,
            'Diesel': 1.0,
            'CNG': 2.0,
            'LPG': 2.5,
            'Hybrid': 0.5,
            'Electric': -1.0
        }
        return fuel_encoding.get(fuel_type, 0.0)
    
    def _train_smoke_analyzer(self, features: pd.DataFrame, training_data: Dict):
        """Train smoke pattern analyzer"""
        
        if features.empty:
            return
        
        self.smoke_analyzer = self._build_smoke_analyzer(input_dim=features.shape[1])
        
        optimizer = optim.Adam(self.smoke_analyzer.parameters(), lr=0.001)
        criterion = nn.BCELoss()
        
        # Prepare targets (health categories)
        health_labels = training_data.get('health_labels', ['Good'] * len(features))
        targets = self.label_encoder.fit_transform(health_labels)
        targets_tensor = torch.tensor(targets, dtype=torch.long).to(self.device)
        
        # One-hot encode targets
        targets_onehot = torch.zeros(len(targets), len(self.health_categories)).to(self.device)
        targets_onehot.scatter_(1, targets_tensor.unsqueeze(1), 1)
        
        # Convert features to tensor
        features_tensor = torch.tensor(features.values, dtype=torch.float32).to(self.device)
        
        # Training
        num_epochs = 100
        self.smoke_analyzer.train()
        
        for epoch in range(num_epochs):
            optimizer.zero_grad()
            predictions = self.smoke_analyzer(features_tensor)
            loss = criterion(predictions, targets_onehot)
            loss.backward()
            optimizer.step()
            
            if epoch % 20 == 0:
                self.logger.info(f"Smoke Analyzer Epoch {epoch}: Loss = {loss.item():.4f}")
    
    def _train_emission_classifier(self, features: pd.DataFrame, training_data: Dict):
        """Train emission-based classifier"""
        
        if features.empty:
            return
        
        # Prepare training data
        health_labels = training_data.get('health_labels', ['Good'] * len(features))
        
        # Train Random Forest classifier
        self.emission_classifier = RandomForestClassifier(
            n_estimators=200,
            max_depth=15,
            min_samples_split=5,
            min_samples_leaf=2,
            random_state=42,
            n_jobs=-1
        )
        
        self.emission_classifier.fit(features, health_labels)
        
        # Evaluate model
        predictions = self.emission_classifier.predict(features)
        accuracy = accuracy_score(health_labels, predictions)
        self.logger.info(f"Emission Classifier Accuracy: {accuracy:.4f}")
    
    def _train_anomaly_detector(self, features: pd.DataFrame, training_data: Dict):
        """Train anomaly detector for unusual patterns"""
        
        if features.empty:
            return
        
        # Use Isolation Forest for anomaly detection
        self.anomaly_detector = IsolationForest(
            contamination=0.1,
            random_state=42,
            n_estimators=200
        )
        
        self.anomaly_detector.fit(features)
        
        # Detect anomalies in training data
        anomaly_scores = self.anomaly_detector.decision_function(features)
        anomalies = self.anomaly_detector.predict(features)
        
        anomaly_count = np.sum(anomalies == -1)
        self.logger.info(f"Detected {anomaly_count} anomalous samples in training data")
    
    def _create_health_scorer(self, features: pd.DataFrame, training_data: Dict):
        """Create comprehensive health scoring system"""
        
        class EngineHealthScorer:
            def __init__(self, scaler, feature_weights=None):
                self.scaler = scaler
                
                # Feature importance weights (can be learned from data)
                if feature_weights is None:
                    self.feature_weights = {
                        'smoke_density': 0.25,
                        'pm25_level': 0.20,
                        'pm10_level': 0.15,
                        'nox_level': 0.10,
                        'engine_size': 0.05,
                        'vehicle_age': 0.10,
                        'maintenance_history': 0.15
                    }
                else:
                    self.feature_weights = feature_weights
            
            def calculate_health_score(self, features: Dict) -> Dict:
                """Calculate comprehensive engine health score"""
                
                score = 100.0  # Start with perfect score
                
                # Smoke density impact
                if features.get('smoke_density', 0) > 70:
                    score -= 30
                elif features.get('smoke_density', 0) > 40:
                    score -= 20
                elif features.get('smoke_density', 0) > 20:
                    score -= 10
                
                # PM2.5 impact
                pm25 = features.get('pm25_level', 0)
                if pm25 > 100:
                    score -= 25
                elif pm25 > 50:
                    score -= 15
                elif pm25 > 25:
                    score -= 8
                
                # PM10 impact
                pm10 = features.get('pm10_level', 0)
                if pm10 > 200:
                    score -= 20
                elif pm10 > 100:
                    score -= 12
                elif pm10 > 50:
                    score -= 6
                
                # NOx impact
                nox = features.get('nox_level', 0)
                if nox > 2.0:
                    score -= 15
                elif nox > 1.0:
                    score -= 8
                
                # Vehicle age impact
                age = features.get('vehicle_age', 0)
                if age > 15:
                    score -= 20
                elif age > 10:
                    score -= 12
                elif age > 5:
                    score -= 6
                
                # Maintenance history impact
                maintenance = features.get('maintenance_history', 0.5)
                if maintenance < 0.3:
                    score -= 25
                elif maintenance < 0.5:
                    score -= 15
                
                # Ensure score is in valid range
                score = max(0, min(100, score))
                
                # Determine health category
                if score >= 90:
                    category = 'Excellent'
                elif score >= 80:
                    category = 'Good'
                elif score >= 65:
                    category = 'Fair'
                elif score >= 45:
                    category = 'Poor'
                elif score >= 25:
                    category = 'Critical'
                else:
                    category = 'Failure Risk'
                
                return {
                    'health_score': score,
                    'health_category': category,
                    'score_breakdown': self._get_score_breakdown(features)
                }
            
            def _get_score_breakdown(self, features: Dict) -> Dict:
                """Get detailed score breakdown"""
                breakdown = {}
                
                for feature, weight in self.feature_weights.items():
                    value = features.get(feature, 0)
                    
                    if feature == 'smoke_density':
                        if value > 70:
                            breakdown[feature] = {'score': 0, 'impact': 'High smoke density'}
                        elif value > 40:
                            breakdown[feature] = {'score': 25, 'impact': 'Moderate smoke density'}
                        else:
                            breakdown[feature] = {'score': 100, 'impact': 'Normal smoke levels'}
                    
                    elif feature in ['pm25_level', 'pm10_level']:
                        if feature == 'pm25_level':
                            threshold_high, threshold_med = 100, 50
                        else:
                            threshold_high, threshold_med = 200, 100
                        
                        if value > threshold_high:
                            breakdown[feature] = {'score': 0, 'impact': 'Extremely high levels'}
                        elif value > threshold_med:
                            breakdown[feature] = {'score': 50, 'impact': 'High levels'}
                        else:
                            breakdown[feature] = {'score': 100, 'impact': 'Normal levels'}
                    
                    else:
                        breakdown[feature] = {'score': 75, 'impact': 'Within normal range'}
                
                return breakdown
        
        self.health_scorer = EngineHealthScorer(self.scaler)
    
    def analyze_engine_health(self, smoke_analysis: Dict, emission_data: Dict, vehicle_info: Dict) -> Dict:
        """Comprehensive engine health analysis"""
        
        # Combine all data
        combined_features = {}
        combined_features.update(smoke_analysis)
        combined_features.update(emission_data)
        combined_features.update(vehicle_info)
        
        # Feature engineering
        combined_features.update(self._engineer_additional_features(combined_features))
        
        # Get health score
        health_result = self.health_scorer.calculate_health_score(combined_features)
        
        # Get predictions from different models
        model_predictions = {}
        
        if self.smoke_analyzer is not None:
            try:
                features_array = np.array([[
                    combined_features.get(col, 0.0) 
                    for col in self.scaler.feature_names_in_
                ]])
                features_scaled = self.scaler.transform(features_array)
                features_tensor = torch.tensor(features_scaled, dtype=torch.float32).to(self.device)
                
                self.smoke_analyzer.eval()
                with torch.no_grad():
                    prediction_probs = self.smoke_analyzer(features_tensor).cpu().numpy()[0]
                    
                model_predictions['smoke_analyzer'] = {
                    'probabilities': dict(zip(self.health_categories, prediction_probs.tolist())),
                    'predicted_category': self.health_categories[np.argmax(prediction_probs)]
                }
            except Exception as e:
                self.logger.warning(f"Smoke analyzer prediction failed: {e}")
        
        if self.emission_classifier is not None:
            try:
                # Convert features to DataFrame
                features_df = pd.DataFrame([combined_features])
                # Ensure all required columns are present
                for col in self.scaler.feature_names_in_:
                    if col not in features_df.columns:
                        features_df[col] = 0
                features_df = features_df[self.scaler.feature_names_in_]
                
                features_scaled = self.scaler.transform(features_df)
                prediction = self.emission_classifier.predict(features_scaled)[0]
                probabilities = self.emission_classifier.predict_proba(features_scaled)[0]
                
                model_predictions['emission_classifier'] = {
                    'prediction': prediction,
                    'probabilities': dict(zip(self.emission_classifier.classes_, probabilities.tolist()))
                }
            except Exception as e:
                self.logger.warning(f"Emission classifier prediction failed: {e}")
        
        if self.anomaly_detector is not None:
            try:
                features_df = pd.DataFrame([combined_features])
                for col in self.scaler.feature_names_in_:
                    if col not in features_df.columns:
                        features_df[col] = 0
                features_df = features_df[self.scaler.feature_names_in_]
                
                features_scaled = self.scaler.transform(features_df)
                anomaly_score = self.anomaly_detector.decision_function(features_scaled)[0]
                is_anomaly = self.anomaly_detector.predict(features_scaled)[0] == -1
                
                model_predictions['anomaly_detector'] = {
                    'anomaly_score': float(anomaly_score),
                    'is_anomaly': bool(is_anomaly)
                }
            except Exception as e:
                self.logger.warning(f"Anomaly detection failed: {e}")
        
        # Generate diagnosis
        diagnosis = self._generate_diagnosis(combined_features, health_result, model_predictions)
        
        return {
            'health_score': health_result['health_score'],
            'health_category': health_result['health_category'],
            'score_breakdown': health_result.get('score_breakdown', {}),
            'model_predictions': model_predictions,
            'diagnosis': diagnosis,
            'recommendations': diagnosis['recommendations'],
            'maintenance_urgency': diagnosis['maintenance_urgency']
        }
    
    def _engineer_additional_features(self, features: Dict) -> Dict:
        """Engineer additional features for better analysis"""
        
        # Emission ratios
        co2 = max(features.get('co2_level', 0), 1e-6)
        pm25 = features.get('pm25_level', 0)
        nox = features.get('nox_level', 0)
        
        features.update({
            'pm25_to_co2_ratio': pm25 / co2,
            'nox_to_co2_ratio': nox / co2,
            'total_pollution_load': pm25 * 0.6 + features.get('pm10_level', 0) * 0.4,
            'smoke_intensity_index': features.get('smoke_density', 0) * features.get('smoke_opacity', 0),
            'engine_wear_indicator': (pm25 + nox) * features.get('vehicle_age', 0) / 100.0
        })
        
        return features
    
    def _generate_diagnosis(self, features: Dict, health_result: Dict, predictions: Dict) -> Dict:
        """Generate comprehensive engine diagnosis"""
        
        health_score = health_result['health_score']
        health_category = health_result['health_category']
        
        # Determine primary issues
        issues = []
        
        if features.get('smoke_density', 0) > 50:
            if features.get('smoke_color_hue', 0) < 30:
                issues.append({
                    'issue': 'White smoke detected',
                    'cause': 'Possible coolant leak or head gasket failure',
                    'severity': 'high',
                    'action': 'Immediate inspection required'
                })
            elif features.get('smoke_color_hue', 0) < 90:
                issues.append({
                    'issue': 'Blue smoke detected',
                    'cause': 'Oil burning from worn piston rings or valve guides',
                    'severity': 'critical',
                    'action': 'Engine rebuild likely needed'
                })
            else:
                issues.append({
                    'issue': 'Black smoke detected',
                    'cause': 'Rich fuel mixture or clogged air filter',
                    'severity': 'moderate',
                    'action': 'Check fuel system and air filter'
                })
        
        # PM analysis
        if features.get('pm25_level', 0) > 75:
            issues.append({
                'issue': 'High PM2.5 emissions',
                'cause': 'Incomplete combustion or engine wear',
                'severity': 'high',
                'action': 'Engine service and fuel system check'
            })
        
        # Generate recommendations
        recommendations = self._generate_recommendations(health_score, health_category, issues)
        
        # Determine maintenance urgency
        if health_score < 30:
            urgency = 'immediate'
        elif health_score < 60:
            urgency = 'urgent'
        elif health_score < 80:
            urgency = 'routine'
        else:
            urgency = 'monitoring'
        
        return {
            'primary_diagnosis': self._get_primary_diagnosis(features, health_category),
            'issues': issues,
            'recommendations': recommendations,
            'maintenance_urgency': urgency,
            'estimated_repair_cost': self._estimate_repair_cost(issues, health_score),
            'estimated_downtime': self._estimate_downtime(issues, health_score)
        }
    
    def _get_primary_diagnosis(self, features: Dict, health_category: str) -> str:
        """Get primary diagnosis based on symptoms"""
        
        smoke_density = features.get('smoke_density', 0)
        pm25 = features.get('pm25_level', 0)
        pm10 = features.get('pm10_level', 0)
        
        if smoke_density > 70 and pm25 > 100:
            return "Severe engine degradation - multiple system failure"
        elif smoke_density > 50 and features.get('smoke_color_hue', 0) < 90:
            return "Oil consumption issues - piston ring or valve guide wear"
        elif pm25 > 75 and pm10 > 150:
            return "Poor combustion efficiency - fuel system and ignition issues"
        elif health_category == "Critical":
            return "Engine requires immediate attention to prevent failure"
        else:
            return "Engine condition acceptable with routine maintenance"
    
    def _generate_recommendations(self, health_score: float, category: str, issues: List) -> List[str]:
        """Generate maintenance recommendations"""
        
        recommendations = []
        
        # General recommendations based on health score
        if health_score < 30:
            recommendations.extend([
                "🔴 CRITICAL: Stop driving immediately",
                "🔴 Arrange for immediate engine inspection",
                "🔴 Check for oil and coolant leaks",
                "🔴 Do not drive until repairs are completed"
            ])
        elif health_score < 60:
            recommendations.extend([
                "🟡 Schedule engine service within 1 week",
                "🟡 Monitor oil consumption closely",
                "🟡 Check for unusual noises or vibrations",
                "🟡 Reduce driving until service is completed"
            ])
        elif health_score < 80:
            recommendations.extend([
                "🟢 Schedule routine maintenance",
                "🟢 Monitor emission levels",
                "🟢 Follow manufacturer service schedule"
            ])
        else:
            recommendations.extend([
                "✅ Continue regular maintenance",
                "✅ Monitor for any changes in performance",
                "✅ Follow scheduled service intervals"
            ])
        
        # Specific recommendations based on issues
        for issue in issues:
            if 'severity' in issue and issue['severity'] == 'critical':
                recommendations.insert(0, f"🚨 URGENT: {issue['action']}")
            elif 'severity' in issue and issue['severity'] == 'high':
                recommendations.append(f"⚠️  HIGH PRIORITY: {issue['action']}")
        
        return recommendations
    
    def _estimate_repair_cost(self, issues: List, health_score: float) -> Dict:
        """Estimate repair costs"""
        
        base_cost = 5000  # Base diagnostic cost
        
        for issue in issues:
            if 'critical' in issue.get('severity', ''):
                base_cost += 50000  # Major engine work
            elif 'high' in issue.get('severity', ''):
                base_cost += 20000  # Significant repairs
            elif 'moderate' in issue.get('severity', ''):
                base_cost += 5000   # Minor repairs
        
        if health_score < 30:
            base_cost += 30000  # Additional emergency costs
        
        return {
            'estimated_cost_min': max(1000, base_cost * 0.8),
            'estimated_cost_max': base_cost * 1.5,
            'cost_breakdown': {
                'diagnostic': 5000,
                'parts': base_cost * 0.6,
                'labor': base_cost * 0.4
            }
        }
    
    def _estimate_downtime(self, issues: List, health_score: float) -> Dict:
        """Estimate repair downtime"""
        
        if health_score < 30:
            return {'min_days': 7, 'max_days': 21, 'reason': 'Major engine work required'}
        elif health_score < 60:
            return {'min_days': 2, 'max_days': 7, 'reason': 'Significant repairs needed'}
        elif health_score < 80:
            return {'min_days': 1, 'max_days': 2, 'reason': 'Routine maintenance'}
        else:
            return {'min_days': 0, 'max_days': 1, 'reason': 'Monitoring only'}
    
    def save_models(self, model_dir: str = "models"):
        """Save all engine health models"""
        
        model_path = Path(model_dir)
        model_path.mkdir(exist_ok=True)
        
        # Save smoke analyzer
        if self.smoke_analyzer:
            torch.save({
                'model_state_dict': self.smoke_analyzer.state_dict(),
                'health_categories': self.health_categories,
                'device': str(self.device)
            }, model_path / "smoke_analyzer.pth")
        
        # Save emission classifier
        if self.emission_classifier:
            joblib.dump(self.emission_classifier, model_path / "emission_classifier.pkl")
        
        # Save anomaly detector
        if self.anomaly_detector:
            joblib.dump(self.anomaly_detector, model_path / "anomaly_detector.pkl")
        
        # Save scalers
        joblib.dump(self.scaler, model_path / "feature_scaler.pkl")
        joblib.dump(self.label_encoder, model_path / "label_encoder.pkl")
        
        self.logger.info(f"Engine health models saved to {model_dir}")
    
    def load_models(self, model_dir: str = "models"):
        """Load all engine health models"""
        
        model_path = Path(model_dir)
        
        # Load smoke analyzer
        smoke_path = model_path / "smoke_analyzer.pth"
        if smoke_path.exists():
            checkpoint = torch.load(smoke_path, map_location=self.device)
            self.smoke_analyzer = self._build_smoke_analyzer()
            self.smoke_analyzer.load_state_dict(checkpoint['model_state_dict'])
            self.health_categories = checkpoint.get('health_categories', self.health_categories)
        
        # Load emission classifier
        emission_path = model_path / "emission_classifier.pkl"
        if emission_path.exists():
            self.emission_classifier = joblib.load(emission_path)
        
        # Load anomaly detector
        anomaly_path = model_path / "anomaly_detector.pkl"
        if anomaly_path.exists():
            self.anomaly_detector = joblib.load(anomaly_path)
        
        # Load scalers
        scaler_path = model_path / "feature_scaler.pkl"
        if scaler_path.exists():
            self.scaler = joblib.load(scaler_path)
        
        label_path = model_path / "label_encoder.pkl"
        if label_path.exists():
            self.label_encoder = joblib.load(label_path)
        
        self.logger.info(f"Engine health models loaded from {model_dir}")


# Usage example
if __name__ == "__main__":
    # Initialize engine health model
    engine_model = EngineHealthDiagnosticModel()
    
    # Create sample training data
    training_data = {
        'smoke_data': [
            {'density': 45.2, 'opacity': 0.6, 'color_hue': 120.0, 'color_saturation': 0.8},
            {'density': 72.1, 'opacity': 0.9, 'color_hue': 80.0, 'color_saturation': 0.9}
        ],
        'emission_data': [
            {'co2': 220.5, 'nox': 1.2, 'pm25': 85.3, 'pm10': 120.7, 'hc': 0.8},
            {'co2': 310.2, 'nox': 2.1, 'pm25': 145.8, 'pm10': 200.3, 'hc': 1.5}
        ],
        'vehicle_data': [
            {'engine_size': 2.0, 'age': 8, 'mileage': 80000, 'fuel_type': 'Diesel', 'maintenance_score': 0.7},
            {'engine_size': 1.6, 'age': 12, 'mileage': 120000, 'fuel_type': 'Petrol', 'maintenance_score': 0.4}
        ],
        'health_labels': ['Fair', 'Poor']
    }
    
    # Train models
    engine_model.train_engine_health_models(training_data)
    
    # Test analysis
    smoke_analysis = {'density': 65.0, 'opacity': 0.8, 'color_hue': 100.0}
    emission_data = {'co2_level': 250.0, 'nox_level': 1.5, 'pm25_level': 95.0, 'pm10_level': 140.0}
    vehicle_info = {'engine_size': 2.0, 'age': 10, 'fuel_type': 'Diesel', 'maintenance_score': 0.6}
    
    result = engine_model.analyze_engine_health(smoke_analysis, emission_data, vehicle_info)
    
    print("Engine Health Analysis Results:")
    print(f"Health Score: {result['health_score']:.1f}")
    print(f"Health Category: {result['health_category']}")
    print(f"Primary Diagnosis: {result['diagnosis']['primary_diagnosis']}")
    print(f"Maintenance Urgency: {result['maintenance_urgency']}")
    print("\nTop Recommendations:")
    for rec in result['recommendations'][:3]:
        print(f"  • {rec}")
