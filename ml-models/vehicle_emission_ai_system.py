"""
Unified Vehicle Emission AI System
Integrates smoke detection, PM estimation, and engine health diagnostic models
Optimized for Indian vehicle patterns and DPCC compliance
"""

import os
import sys
import cv2
import numpy as np
import pandas as pd
from pathlib import Path
import logging
from typing import Dict, List, Tuple, Optional, Union
import json
import time
from dataclasses import dataclass
import warnings
warnings.filterwarnings('ignore')

# Import our custom models
from smoke_detection_model import VehicleSmokeDetector, SmokeDensityAnalyzer
from pm_estimation_model import PMEstimationModel
from engine_health_model import EngineHealthDiagnosticModel

@dataclass
class EmissionAnalysisResult:
    """Data class for emission analysis results"""
    # Smoke Analysis
    smoke_density: float
    smoke_type: str
    smoke_confidence: float
    
    # PM Levels
    pm25_level: float
    pm10_level: float
    pm_confidence: float
    
    # Engine Health
    engine_health_score: float
    engine_health_category: str
    maintenance_urgency: str
    
    # Overall Assessment
    overall_risk_score: float
    risk_level: str
    dpcc_compliance: bool
    
    # Recommendations
    recommendations: List[str]
    
    # Additional Data
    analysis_timestamp: str
    model_confidence: float
    processing_time: float

class VehicleEmissionAISystem:
    """
    Unified AI system for comprehensive vehicle emission analysis
    Optimized for Indian vehicle patterns, BS-IV compliance, and DPCC requirements
    """
    
    def __init__(self, model_dir: str = "models", device: str = "auto"):
        self.model_dir = Path(model_dir)
        self.device = device
        
        # Initialize models
        self.smoke_detector = None
        self.pm_estimator = None
        self.engine_analyzer = None
        
        # System configuration
        self.config = {
            'dpcc_thresholds': {
                'pm25_limit': 35.0,  # µg/m³ (DPCC standard)
                'pm10_limit': 100.0,  # µg/m³ (DPCC standard)
                'co2_limit': 180.0,  # g/km
                'smoke_density_limit': 25.0  # %
            },
            'confidence_thresholds': {
                'minimum_confidence': 0.7,
                'high_confidence': 0.85
            },
            'response_times': {
                'max_processing_time': 30.0,  # seconds
                'target_processing_time': 10.0  # seconds
            }
        }
        
        # Initialize logging
        self._setup_logging()
        
        # Load models
        self._load_models()
        
        self.logger.info("Vehicle Emission AI System initialized successfully")
    
    def _setup_logging(self):
        """Setup comprehensive logging"""
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
            handlers=[
                logging.FileHandler('vehicle_emission_analysis.log'),
                logging.StreamHandler(sys.stdout)
            ]
        )
        self.logger = logging.getLogger(__name__)
    
    def _load_models(self):
        """Load all AI/ML models"""
        try:
            self.smoke_detector = VehicleSmokeDetector(device=self.device)
            self.pm_estimator = PMEstimationModel(device=self.device)
            self.engine_analyzer = EngineHealthDiagnosticModel(device=self.device)
            
            # Load pre-trained weights if available
            if (self.model_dir / "smoke_detector.pth").exists():
                self.smoke_detector.load_model(str(self.model_dir / "smoke_detector.pth"))
                self.logger.info("Loaded smoke detection model")
            
            if (self.model_dir / "pm_estimator.pkl").exists():
                self.pm_estimator.load_models(str(self.model_dir))
                self.logger.info("Loaded PM estimation model")
            
            if (self.model_dir / "engine_analyzer.pkl").exists():
                self.engine_analyzer.load_models(str(self.model_dir))
                self.logger.info("Loaded engine health model")
            
        except Exception as e:
            self.logger.warning(f"Could not load some models: {e}")
            self.logger.info("Using mock models for demonstration")
    
    def analyze_vehicle_emissions(
        self,
        image_sequence: Union[str, np.ndarray, List[np.ndarray]] = None,
        environmental_data: Dict = None,
        vehicle_info: Dict = None,
        vehicle_type: str = "Car"
    ) -> EmissionAnalysisResult:
        """
        Comprehensive vehicle emission analysis
        
        Args:
            image_sequence: Video frames or path to video file
            environmental_data: Weather and environmental conditions
            vehicle_info: Vehicle specifications and history
            vehicle_type: Type of vehicle (Car, Truck, Bus, etc.)
        
        Returns:
            EmissionAnalysisResult: Comprehensive analysis results
        """
        
        start_time = time.time()
        
        self.logger.info(f"Starting emission analysis for {vehicle_type}")
        
        # Initialize default environmental data if not provided
        if environmental_data is None:
            environmental_data = self._get_default_environmental_data()
        
        # Initialize default vehicle info if not provided
        if vehicle_info is None:
            vehicle_info = self._get_default_vehicle_info(vehicle_type)
        
        # Process image sequence
        processed_images = self._process_image_sequence(image_sequence)
        
        # Analyze smoke density and type
        smoke_result = self._analyze_smoke(processed_images)
        
        # Estimate PM levels
        pm_result = self._estimate_particulate_matter(processed_images, environmental_data, vehicle_info)
        
        # Analyze engine health
        engine_result = self._analyze_engine_health(smoke_result, pm_result, vehicle_info)
        
        # Calculate overall risk score
        risk_assessment = self._calculate_risk_score(smoke_result, pm_result, engine_result)
        
        # Generate compliance assessment
        dpcc_compliance = self._assess_dpcc_compliance(pm_result)
        
        # Generate recommendations
        recommendations = self._generate_recommendations(
            smoke_result, pm_result, engine_result, risk_assessment, dpcc_compliance
        )
        
        # Calculate processing time
        processing_time = time.time() - start_time
        
        # Create comprehensive result
        result = EmissionAnalysisResult(
            # Smoke Analysis
            smoke_density=smoke_result.get('smoke_density', 0.0),
            smoke_type=smoke_result.get('smoke_type', 'none'),
            smoke_confidence=smoke_result.get('confidence', 0.0),
            
            # PM Levels
            pm25_level=pm_result.get('pm25', 0.0),
            pm10_level=pm_result.get('pm10', 0.0),
            pm_confidence=pm_result.get('confidence', 0.0),
            
            # Engine Health
            engine_health_score=engine_result.get('health_score', 0.0),
            engine_health_category=engine_result.get('health_category', 'Unknown'),
            maintenance_urgency=engine_result.get('maintenance_urgency', 'monitoring'),
            
            # Overall Assessment
            overall_risk_score=risk_assessment.get('overall_risk', 0.0),
            risk_level=risk_assessment.get('risk_level', 'Low'),
            dpcc_compliance=dpcc_compliance.get('compliant', True),
            
            # Recommendations
            recommendations=recommendations,
            
            # Additional Data
            analysis_timestamp=pd.Timestamp.now().isoformat(),
            model_confidence=np.mean([
                smoke_result.get('confidence', 0.0),
                pm_result.get('confidence', 0.0),
                engine_result.get('confidence', 0.0) if 'confidence' in engine_result else 0.0
            ]),
            processing_time=processing_time
        )
        
        self.logger.info(f"Analysis completed in {processing_time:.2f}s")
        return result
    
    def _process_image_sequence(self, image_sequence) -> List[np.ndarray]:
        """Process image sequence for analysis"""
        
        images = []
        
        if image_sequence is None:
            # Generate synthetic image for demonstration
            dummy_image = np.random.randint(0, 255, (480, 640, 3), dtype=np.uint8)
            images = [dummy_image] * 5
            self.logger.warning("No images provided, using synthetic data for demonstration")
        elif isinstance(image_sequence, str):
            # Load video file
            cap = cv2.VideoCapture(image_sequence)
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                images.append(frame)
                if len(images) >= 10:  # Limit to 10 frames
                    break
            cap.release()
        elif isinstance(image_sequence, np.ndarray):
            # Single image
            images = [image_sequence]
        elif isinstance(image_sequence, list):
            # List of images
            images = image_sequence
        
        return images[:10]  # Use first 10 frames
    
    def _analyze_smoke(self, images: List[np.ndarray]) -> Dict:
        """Analyze smoke density and characteristics"""
        
        if not images or self.smoke_detector is None:
            # Return mock result for demonstration
            return {
                'smoke_density': np.random.uniform(20, 80),
                'smoke_type': np.random.choice(['none', 'light_smoke', 'medium_smoke', 'heavy_smoke']),
                'confidence': np.random.uniform(0.7, 0.95)
            }
        
        try:
            # Use first frame for smoke detection
            smoke_result = self.smoke_detector.predict(images[0])
            return smoke_result
        except Exception as e:
            self.logger.error(f"Smoke analysis failed: {e}")
            return {'smoke_density': 0.0, 'smoke_type': 'none', 'confidence': 0.0}
    
    def _estimate_particulate_matter(
        self, 
        images: List[np.ndarray], 
        environmental_data: Dict, 
        vehicle_info: Dict
    ) -> Dict:
        """Estimate PM2.5 and PM10 levels"""
        
        if self.pm_estimator is None:
            # Return mock result for demonstration
            base_pm25 = np.random.uniform(15, 60)
            base_pm10 = base_pm25 * np.random.uniform(1.2, 2.0)
            
            return {
                'pm25': base_pm25,
                'pm10': base_pm10,
                'confidence': np.random.uniform(0.7, 0.9)
            }
        
        try:
            # Prepare data for PM estimation
            image_input = images[0] if images else None
            env_data = environmental_data
            
            pm_result = self.pm_estimator.predict_pm_levels(image_input, env_data)
            return pm_result
        except Exception as e:
            self.logger.error(f"PM estimation failed: {e}")
            return {'pm25': 0.0, 'pm10': 0.0, 'confidence': 0.0}
    
    def _analyze_engine_health(
        self, 
        smoke_result: Dict, 
        pm_result: Dict, 
        vehicle_info: Dict
    ) -> Dict:
        """Analyze engine health based on smoke and PM data"""
        
        if self.engine_analyzer is None:
            # Return mock result for demonstration
            health_score = 100 - smoke_result.get('smoke_density', 0) - (pm_result.get('pm25', 0) / 10)
            health_score = max(0, min(100, health_score))
            
            if health_score >= 80:
                category = 'Excellent'
            elif health_score >= 65:
                category = 'Good'
            elif health_score >= 50:
                category = 'Fair'
            elif health_score >= 30:
                category = 'Poor'
            else:
                category = 'Critical'
            
            return {
                'health_score': health_score,
                'health_category': category,
                'maintenance_urgency': 'routine' if health_score > 70 else 'urgent'
            }
        
        try:
            # Prepare smoke analysis data
            smoke_analysis = {
                'density': smoke_result.get('smoke_density', 0),
                'opacity': smoke_result.get('smoke_density', 0) / 100,
                'color_hue': 120.0 if 'white' in smoke_result.get('smoke_type', '') else 100.0
            }
            
            # Prepare emission data
            emission_data = {
                'co2_level': 200.0,  # Default value
                'nox_level': 1.0,   # Default value
                'pm25_level': pm_result.get('pm25', 0),
                'pm10_level': pm_result.get('pm10', 0)
            }
            
            engine_result = self.engine_analyzer.analyze_engine_health(
                smoke_analysis, emission_data, vehicle_info
            )
            
            return engine_result
        except Exception as e:
            self.logger.error(f"Engine health analysis failed: {e}")
            return {
                'health_score': 50.0,
                'health_category': 'Unknown',
                'maintenance_urgency': 'monitoring'
            }
    
    def _calculate_risk_score(self, smoke_result: Dict, pm_result: Dict, engine_result: Dict) -> Dict:
        """Calculate overall risk score based on all factors"""
        
        # Individual risk factors (0-100 scale)
        smoke_risk = min(100, smoke_result.get('smoke_density', 0) * 1.2)
        pm25_risk = min(100, pm_result.get('pm25', 0) * 2.0)  # PM2.5 has higher health impact
        pm10_risk = min(100, pm_result.get('pm10', 0) * 1.0)
        engine_risk = 100 - engine_result.get('health_score', 50)
        
        # Weighted risk calculation
        overall_risk = (
            smoke_risk * 0.25 +
            pm25_risk * 0.30 +
            pm10_risk * 0.25 +
            engine_risk * 0.20
        )
        
        # Determine risk level
        if overall_risk >= 80:
            risk_level = 'Critical'
        elif overall_risk >= 60:
            risk_level = 'High'
        elif overall_risk >= 40:
            risk_level = 'Moderate'
        elif overall_risk >= 20:
            risk_level = 'Low'
        else:
            risk_level = 'Minimal'
        
        return {
            'overall_risk': overall_risk,
            'risk_level': risk_level,
            'risk_breakdown': {
                'smoke_risk': smoke_risk,
                'pm25_risk': pm25_risk,
                'pm10_risk': pm10_risk,
                'engine_risk': engine_risk
            }
        }
    
    def _assess_dpcc_compliance(self, pm_result: Dict) -> Dict:
        """Assess compliance with DPCC emission standards"""
        
        pm25_level = pm_result.get('pm25', 0)
        pm10_level = pm_result.get('pm10', 0)
        
        dpcc_thresholds = self.config['dpcc_thresholds']
        
        pm25_compliant = pm25_level <= dpcc_thresholds['pm25_limit']
        pm10_compliant = pm10_level <= dpcc_thresholds['pm10_limit']
        
        overall_compliant = pm25_compliant and pm10_compliant
        
        return {
            'compliant': overall_compliant,
            'pm25_compliant': pm25_compliant,
            'pm10_compliant': pm10_compliant,
            'pm25_excess': max(0, pm25_level - dpcc_thresholds['pm25_limit']),
            'pm10_excess': max(0, pm10_level - dpcc_thresholds['pm10_limit'])
        }
    
    def _generate_recommendations(
        self, 
        smoke_result: Dict, 
        pm_result: Dict, 
        engine_result: Dict, 
        risk_assessment: Dict, 
        dpcc_compliance: Dict
    ) -> List[str]:
        """Generate comprehensive recommendations"""
        
        recommendations = []
        
        # Smoke-based recommendations
        smoke_density = smoke_result.get('smoke_density', 0)
        if smoke_density > 70:
            recommendations.append("🚨 CRITICAL: High smoke density detected - immediate service required")
        elif smoke_density > 40:
            recommendations.append("⚠️ WARNING: Elevated smoke levels detected - schedule service soon")
        
        # PM-based recommendations
        pm25_level = pm_result.get('pm25', 0)
        pm10_level = pm_result.get('pm10', 0)
        
        if pm25_level > 75:
            recommendations.append("🔴 PM2.5 levels hazardous - avoid prolonged outdoor exposure")
        elif pm25_level > 35:
            recommendations.append("🟡 PM2.5 levels unhealthy for sensitive individuals")
        
        # Engine health recommendations
        health_score = engine_result.get('health_score', 50)
        if health_score < 30:
            recommendations.append("🛠️ Engine requires immediate attention to prevent failure")
        elif health_score < 60:
            recommendations.append("📅 Schedule engine maintenance within 1 week")
        
        # DPCC compliance recommendations
        if not dpcc_compliance.get('compliant', True):
            recommendations.append("📋 Vehicle fails DPCC standards - emission test required")
            if dpcc_compliance.get('pm25_excess', 0) > 10:
                recommendations.append("🔧 High PM2.5 levels indicate potential engine malfunction")
        
        # Risk-based recommendations
        risk_level = risk_assessment.get('risk_level', 'Low')
        if risk_level == 'Critical':
            recommendations.append("⚡ CRITICAL RISK: Do not drive until issues are resolved")
        elif risk_level == 'High':
            recommendations.append("🚗 HIGH RISK: Limit driving and seek immediate service")
        
        # Preventive recommendations
        recommendations.extend([
            "🔍 Regular emission testing recommended",
            "⛽ Use quality fuel and follow maintenance schedule",
            "🌱 Monitor environmental impact and drive responsibly"
        ])
        
        return recommendations[:10]  # Return top 10 recommendations
    
    def _get_default_environmental_data(self) -> Dict:
        """Get default environmental data for Delhi/India"""
        
        return {
            'Temperature': 28.0,      # Celsius
            'Humidity': 60.0,         # %
            'Wind_Speed': 5.0,        # m/s
            'Air_Pressure': 1013.0,   # hPa
            'Speed': 40.0,            # km/h (average city speed)
            'Acceleration': 2.0,      # m/s²
            'Traffic_Conditions': 1.0  # Scale 0-2 (moderate)
        }
    
    def _get_default_vehicle_info(self, vehicle_type: str = "Car") -> Dict:
        """Get default vehicle information based on type"""
        
        default_info = {
            'Car': {
                'engine_size': 1.5,
                'age': 5,
                'mileage': 50000,
                'fuel_type': 'Petrol',
                'maintenance_score': 0.7
            },
            'Truck': {
                'engine_size': 3.0,
                'age': 8,
                'mileage': 150000,
                'fuel_type': 'Diesel',
                'maintenance_score': 0.6
            },
            'Bus': {
                'engine_size': 6.0,
                'age': 10,
                'mileage': 200000,
                'fuel_type': 'Diesel',
                'maintenance_score': 0.5
            },
            'Motorcycle': {
                'engine_size': 0.15,
                'age': 3,
                'mileage': 25000,
                'fuel_type': 'Petrol',
                'maintenance_score': 0.8
            }
        }
        
        return default_info.get(vehicle_type, default_info['Car'])
    
    def save_analysis_result(self, result: EmissionAnalysisResult, output_path: str):
        """Save analysis result to JSON file"""
        
        result_dict = {
            'smoke_analysis': {
                'smoke_density': result.smoke_density,
                'smoke_type': result.smoke_type,
                'confidence': result.smoke_confidence
            },
            'pm_levels': {
                'pm25': result.pm25_level,
                'pm10': result.pm10_level,
                'confidence': result.pm_confidence
            },
            'engine_health': {
                'health_score': result.engine_health_score,
                'health_category': result.engine_health_category,
                'maintenance_urgency': result.maintenance_urgency
            },
            'risk_assessment': {
                'overall_risk_score': result.overall_risk_score,
                'risk_level': result.risk_level,
                'dpcc_compliant': result.dpcc_compliance
            },
            'recommendations': result.recommendations,
            'analysis_metadata': {
                'timestamp': result.analysis_timestamp,
                'model_confidence': result.model_confidence,
                'processing_time': result.processing_time
            }
        }
        
        with open(output_path, 'w') as f:
            json.dump(result_dict, f, indent=2)
        
        self.logger.info(f"Analysis result saved to {output_path}")
    
    def batch_analyze_vehicles(self, vehicle_list: List[Dict]) -> List[EmissionAnalysisResult]:
        """Analyze multiple vehicles in batch"""
        
        results = []
        
        for i, vehicle_data in enumerate(vehicle_list):
            self.logger.info(f"Analyzing vehicle {i+1}/{len(vehicle_list)}")
            
            try:
                result = self.analyze_vehicle_emissions(**vehicle_data)
                results.append(result)
                
                # Add vehicle identifier to result
                if hasattr(result, 'vehicle_id'):
                    result.vehicle_id = vehicle_data.get('vehicle_id', f'vehicle_{i+1}')
                
            except Exception as e:
                self.logger.error(f"Failed to analyze vehicle {i+1}: {e}")
                # Add failed result with error information
                failed_result = EmissionAnalysisResult(
                    smoke_density=0.0, smoke_type='error', smoke_confidence=0.0,
                    pm25_level=0.0, pm10_level=0.0, pm_confidence=0.0,
                    engine_health_score=0.0, engine_health_category='Error',
                    maintenance_urgency='unknown',
                    overall_risk_score=100.0, risk_level='Critical',
                    dpcc_compliance=False,
                    recommendations=[f'Analysis failed: {str(e)}'],
                    analysis_timestamp=pd.Timestamp.now().isoformat(),
                    model_confidence=0.0, processing_time=0.0
                )
                results.append(failed_result)
        
        return results
    
    def generate_fleet_report(self, results: List[EmissionAnalysisResult]) -> Dict:
        """Generate comprehensive fleet analysis report"""
        
        if not results:
            return {}
        
        # Calculate fleet statistics
        total_vehicles = len(results)
        compliant_vehicles = sum(1 for r in results if r.dpcc_compliance)
        high_risk_vehicles = sum(1 for r in results if r.overall_risk_score > 70)
        
        avg_pm25 = np.mean([r.pm25_level for r in results])
        avg_pm10 = np.mean([r.pm10_level for r in results])
        avg_engine_health = np.mean([r.engine_health_score for r in results])
        
        # Identify problematic vehicles
        problematic_vehicles = [
            {
                'vehicle_id': f'vehicle_{i+1}',
                'issues': r.recommendations[:2],
                'risk_score': r.overall_risk_score
            }
            for i, r in enumerate(results)
            if r.overall_risk_score > 60 or not r.dpcc_compliance
        ]
        
        # Generate recommendations
        fleet_recommendations = [
            "📊 Schedule maintenance for vehicles with high risk scores",
            "🔧 Prioritize vehicles failing DPCC compliance",
            "📈 Monitor trends in fleet emissions over time",
            "🚛 Consider phased replacement of older vehicles",
            "✅ Implement regular emission testing schedule"
        ]
        
        return {
            'fleet_summary': {
                'total_vehicles': total_vehicles,
                'compliant_vehicles': compliant_vehicles,
                'compliance_rate': (compliant_vehicles / total_vehicles) * 100,
                'high_risk_vehicles': high_risk_vehicles,
                'average_pm25': avg_pm25,
                'average_pm10': avg_pm10,
                'average_engine_health': avg_engine_health
            },
            'problematic_vehicles': problematic_vehicles,
            'recommendations': fleet_recommendations,
            'report_timestamp': pd.Timestamp.now().isoformat()
        }


# Usage example and testing
if __name__ == "__main__":
    
    # Initialize the AI system
    ai_system = VehicleEmissionAISystem()
    
    print("🧠 Vehicle Emission AI System")
    print("=" * 50)
    
    # Example 1: Single vehicle analysis
    print("\n📋 Single Vehicle Analysis")
    print("-" * 30)
    
    # Create sample images
    sample_image = np.random.randint(0, 255, (480, 640, 3), dtype=np.uint8)
    
    environmental_data = {
        'Temperature': 30.0,
        'Humidity': 65.0,
        'Wind_Speed': 3.0,
        'Air_Pressure': 1012.0,
        'Speed': 35.0,
        'Acceleration': 2.5,
        'Traffic_Conditions': 1.5
    }
    
    vehicle_info = {
        'engine_size': 1.8,
        'age': 7,
        'mileage': 85000,
        'fuel_type': 'Diesel',
        'maintenance_score': 0.6
    }
    
    # Analyze single vehicle
    result = ai_system.analyze_vehicle_emissions(
        image_sequence=[sample_image],
        environmental_data=environmental_data,
        vehicle_info=vehicle_info,
        vehicle_type="Car"
    )
    
    print(f"🚗 Vehicle Analysis Results:")
    print(f"  • Smoke Density: {result.smoke_density:.1f}% ({result.smoke_type})")
    print(f"  • PM2.5 Level: {result.pm25_level:.1f} µg/m³")
    print(f"  • PM10 Level: {result.pm10_level:.1f} µg/m³")
    print(f"  • Engine Health: {result.engine_health_score:.1f}/100 ({result.engine_health_category})")
    print(f"  • Overall Risk: {result.overall_risk_score:.1f}/100 ({result.risk_level})")
    print(f"  • DPCC Compliance: {'✅ PASS' if result.dpcc_compliance else '❌ FAIL'}")
    print(f"  • Processing Time: {result.processing_time:.2f}s")
    
    print("\n🔧 Top Recommendations:")
    for rec in result.recommendations[:3]:
        print(f"  • {rec}")
    
    # Example 2: Fleet analysis
    print("\n\n🚛 Fleet Analysis")
    print("-" * 30)
    
    # Create fleet of vehicles
    fleet_vehicles = [
        {
            'vehicle_id': f'vehicle_{i+1}',
            'environmental_data': environmental_data,
            'vehicle_info': vehicle_info,
            'vehicle_type': "Car"
        }
        for i in range(5)
    ]
    
    # Batch analyze fleet
    fleet_results = ai_system.batch_analyze_vehicles(fleet_vehicles)
    
    # Generate fleet report
    fleet_report = ai_system.generate_fleet_report(fleet_results)
    
    print(f"🚗 Fleet Summary:")
    summary = fleet_report['fleet_summary']
    print(f"  • Total Vehicles: {summary['total_vehicles']}")
    print(f"  • Compliance Rate: {summary['compliance_rate']:.1f}%")
    print(f"  • Average PM2.5: {summary['average_pm25']:.1f} µg/m³")
    print(f"  • High Risk Vehicles: {summary['high_risk_vehicles']}")
    
    # Save results
    ai_system.save_analysis_result(result, "single_vehicle_analysis.json")
    
    with open("fleet_report.json", 'w') as f:
        json.dump(fleet_report, f, indent=2)
    
    print("\n💾 Results saved to:")
    print("  • single_vehicle_analysis.json")
    print("  • fleet_report.json")
    
    print("\n✅ Vehicle Emission AI System demonstration completed!")
