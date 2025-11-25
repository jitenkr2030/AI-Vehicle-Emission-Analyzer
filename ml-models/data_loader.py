"""
Indian Vehicle Emission Analysis - Data Loader Module
Integrates TRAQID dataset, vehicle emission data, and custom datasets
"""

import os
import pandas as pd
import numpy as np
import cv2
from pathlib import Path
import requests
import zipfile
from typing import Dict, List, Tuple, Optional
import logging
from tqdm import tqdm
import json
from sklearn.model_selection import train_test_split

class IndianVehicleDataLoader:
    """
    Data loader for Indian vehicle emission datasets
    Supports TRAQID, vehicle emission datasets, and custom data
    """
    
    def __init__(self, data_dir: str = "data"):
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(exist_ok=True)
        
        # Dataset configurations
        self.traiqid_config = {
            "name": "TRAQID",
            "download_url": "https://drive.google.com/drive/folders/1qkHjzeYPTlJiyBh-xCFq_fmSh0qq9UPV",
            "description": "26,678 traffic images with air quality data from Hyderabad/Secunderabad"
        }
        
        self.vehicle_emission_config = {
            "name": "Vehicle_Emission_India",
            "kaggle_url": "s3programmer/vehcle-emission-dataset",
            "description": "Indian vehicle emission data with PM2.5, PM10, CO2 parameters"
        }
        
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger(__name__)
    
    def download_traiqid_dataset(self, local_path: Optional[str] = None) -> bool:
        """
        Download TRAQID dataset (Manual download required due to Google Drive)
        
        Args:
            local_path: Local path where dataset is stored
            
        Returns:
            bool: Success status
        """
        if local_path and os.path.exists(local_path):
            self.logger.info(f"TRAQID dataset found at {local_path}")
            return True
            
        self.logger.warning("""
        TRAQID Dataset Download Required:
        Please download manually from: 
        https://github.com/omkathalkar/TRAQID-Traffic-Related-Air-Quality-Image-Dataset
        
        Expected structure:
        data/TRAQID/
        ├── TRAQID.csv
        └── Images/
            ├── 1/
            │   ├── Front/
            │   └── Rear/
            └── 2/
                ├── Front/
                └── Rear/
        """)
        return False
    
    def load_traiqid_data(self, traiqid_path: str) -> Tuple[pd.DataFrame, Dict]:
        """
        Load TRAQID dataset with images and sensor data
        
        Args:
            traiqid_path: Path to TRAQID dataset directory
            
        Returns:
            Tuple[DataFrame, Dict]: Sensor data and image metadata
        """
        traiqid_path = Path(traqid_path)
        
        # Load sensor data
        sensor_data = pd.read_csv(traqid_path / "TRAQID.csv")
        
        # Create image metadata
        image_metadata = {}
        images_dir = traiqid_path / "Images"
        
        if images_dir.exists():
            for day_dir in images_dir.iterdir():
                if day_dir.is_dir():
                    day_num = day_dir.name
                    for view in ["Front", "Rear"]:
                        view_dir = day_dir / view
                        if view_dir.exists():
                            image_files = list(view_dir.glob("*.jpg"))
                            image_metadata[f"{day_num}_{view}"] = {
                                "day": day_num,
                                "view": view,
                                "images": image_files,
                                "count": len(image_files)
                            }
        
        self.logger.info(f"Loaded TRAQID data: {len(sensor_data)} samples, {len(image_metadata)} image sequences")
        return sensor_data, image_metadata
    
    def download_vehicle_emission_data(self, kaggle_data_path: str = None) -> pd.DataFrame:
        """
        Load vehicle emission dataset (requires Kaggle API setup)
        
        Args:
            kaggle_data_path: Path to downloaded dataset
            
        Returns:
            DataFrame: Vehicle emission data
        """
        if kaggle_data_path and os.path.exists(kaggle_data_path):
            df = pd.read_csv(kaggle_data_path)
            self.logger.info(f"Loaded vehicle emission data: {len(df)} samples")
            return df
        
        # Create sample data for demonstration if real data not available
        self.logger.warning("Using sample vehicle emission data for demonstration")
        
        sample_data = self._create_sample_vehicle_data()
        return sample_data
    
    def _create_sample_vehicle_data(self, n_samples: int = 5000) -> pd.DataFrame:
        """Create sample vehicle emission data for demonstration"""
        
        np.random.seed(42)
        
        # Vehicle types common in India
        vehicle_types = ["Car", "Truck", "Bus", "Motorcycle", "Auto", "Taxi"]
        fuel_types = ["Petrol", "Diesel", "CNG", "LPG", "Electric", "Hybrid"]
        road_types = ["Highway", "City", "Rural"]
        traffic_conditions = ["Free flow", "Moderate", "Heavy"]
        
        data = {
            "Vehicle_Type": np.random.choice(vehicle_types, n_samples),
            "Fuel_Type": np.random.choice(fuel_types, n_samples),
            "Engine_Size": np.random.normal(2.5, 1.2, n_samples).clip(0.8, 8.0),
            "Age_of_Vehicle": np.random.exponential(5, n_samples).clip(0, 20),
            "Mileage": np.random.normal(50000, 30000, n_samples).clip(0, 200000),
            "Speed": np.random.normal(40, 20, n_samples).clip(5, 120),
            "Acceleration": np.random.normal(2.0, 1.5, n_samples).clip(0, 8),
            "Road_Type": np.random.choice(road_types, n_samples),
            "Traffic_Conditions": np.random.choice(traffic_conditions, n_samples),
            "Temperature": np.random.normal(28, 10, n_samples).clip(5, 45),
            "Humidity": np.random.normal(60, 20, n_samples).clip(20, 95),
            "Wind_Speed": np.random.normal(8, 5, n_samples).clip(0, 25),
            "Air_Pressure": np.random.normal(1013, 15, n_samples).clip(980, 1050),
        }
        
        # Generate emission values based on vehicle characteristics
        base_pm25 = np.random.normal(50, 20, n_samples).clip(5, 200)
        base_pm10 = base_pm25 * 1.5
        base_co2 = np.random.normal(180, 50, n_samples).clip(50, 400)
        base_nox = np.random.normal(0.8, 0.4, n_samples).clip(0.1, 2.5)
        base_voc = np.random.normal(1.2, 0.6, n_samples).clip(0.1, 3.0)
        base_so2 = np.random.normal(0.05, 0.03, n_samples).clip(0.01, 0.15)
        
        # Apply vehicle-specific adjustments
        vehicle_adjustments = {
            "Truck": {"pm25": 1.8, "pm10": 1.9, "co2": 2.2, "nox": 2.1, "voc": 1.5, "so2": 1.3},
            "Bus": {"pm25": 1.6, "pm10": 1.7, "co2": 2.0, "nox": 1.8, "voc": 1.4, "so2": 1.2},
            "Motorcycle": {"pm25": 0.8, "pm10": 0.9, "co2": 0.6, "nox": 0.7, "voc": 0.8, "so2": 0.6},
            "Car": {"pm25": 1.0, "pm10": 1.0, "co2": 1.0, "nox": 1.0, "voc": 1.0, "so2": 1.0},
            "Auto": {"pm25": 1.2, "pm10": 1.3, "co2": 1.1, "nox": 1.1, "voc": 1.1, "so2": 1.0},
            "Taxi": {"pm25": 1.1, "pm10": 1.2, "co2": 1.1, "nox": 1.2, "voc": 1.1, "so2": 1.0}
        }
        
        fuel_adjustments = {
            "Diesel": {"pm25": 1.5, "pm10": 1.6, "co2": 1.1, "nox": 1.4, "voc": 0.7, "so2": 1.2},
            "Petrol": {"pm25": 1.0, "pm10": 1.0, "co2": 1.0, "nox": 1.0, "voc": 1.0, "so2": 1.0},
            "CNG": {"pm25": 0.7, "pm10": 0.8, "co2": 0.8, "nox": 0.6, "voc": 0.6, "so2": 0.3},
            "Electric": {"pm25": 0.1, "pm10": 0.1, "co2": 0.0, "nox": 0.0, "voc": 0.0, "so2": 0.0},
            "Hybrid": {"pm25": 0.6, "pm10": 0.7, "co2": 0.7, "nox": 0.6, "voc": 0.6, "so2": 0.5},
            "LPG": {"pm25": 0.8, "pm10": 0.9, "co2": 0.9, "nox": 0.8, "voc": 0.8, "so2": 0.4}
        }
        
        for i in range(n_samples):
            vehicle_type = data["Vehicle_Type"][i]
            fuel_type = data["Fuel_Type"][i]
            
            # Apply adjustments
            base_pm25[i] *= vehicle_adjustments[vehicle_type]["pm25"] * fuel_adjustments[fuel_type]["pm25"]
            base_pm10[i] *= vehicle_adjustments[vehicle_type]["pm10"] * fuel_adjustments[fuel_type]["pm10"]
            base_co2[i] *= vehicle_adjustments[vehicle_type]["co2"] * fuel_adjustments[fuel_type]["co2"]
            base_nox[i] *= vehicle_adjustments[vehicle_type]["nox"] * fuel_adjustments[fuel_type]["nox"]
            base_voc[i] *= vehicle_adjustments[vehicle_type]["voc"] * fuel_adjustments[fuel_type]["voc"]
            base_so2[i] *= vehicle_adjustments[vehicle_type]["so2"] * fuel_adjustments[fuel_type]["so2"]
        
        # Add emission data to dataset
        data.update({
            "PM2.5_Emissions": base_pm25,
            "PM10_Emissions": base_pm10,
            "CO2_Emissions": base_co2,
            "NOx_Emissions": base_nox,
            "VOC_Emissions": base_voc,
            "SO2_Emissions": base_so2
        })
        
        # Create emission level classification
        emission_scores = (
            base_pm25 * 0.3 + base_pm10 * 0.2 + 
            base_co2 * 0.001 + base_nox * 0.4 + 
            base_voc * 0.3 + base_so2 * 2.0
        )
        
        data["Emission_Level"] = pd.cut(
            emission_scores, 
            bins=[0, 50, 100, 150, float('inf')], 
            labels=["Low", "Medium", "High", "Very High"]
        )
        
        return pd.DataFrame(data)
    
    def preprocess_traiqid_images(self, image_dir: Path, target_size: Tuple[int, int] = (416, 416)) -> np.ndarray:
        """
        Preprocess TRAQID images for model training
        
        Args:
            image_dir: Directory containing TRAQID images
            target_size: Target image size (width, height)
            
        Returns:
            np.ndarray: Preprocessed images
        """
        processed_images = []
        image_files = list(image_dir.glob("*.jpg"))
        
        self.logger.info(f"Processing {len(image_files)} images...")
        
        for img_path in tqdm(image_files):
            try:
                # Load image
                img = cv2.imread(str(img_path))
                if img is None:
                    continue
                
                # Resize image
                img = cv2.resize(img, target_size)
                
                # Normalize pixel values
                img = img.astype(np.float32) / 255.0
                
                processed_images.append(img)
                
            except Exception as e:
                self.logger.warning(f"Error processing {img_path}: {e}")
        
        return np.array(processed_images)
    
    def create_train_test_split(self, data: pd.DataFrame, test_size: float = 0.2, random_state: int = 42) -> Tuple[pd.DataFrame, pd.DataFrame]:
        """Create train/test split for model training"""
        train_data, test_data = train_test_split(data, test_size=test_size, random_state=random_state)
        return train_data, test_data
    
    def get_vehicle_statistics(self, data: pd.DataFrame) -> Dict:
        """Generate comprehensive statistics for vehicle data"""
        
        stats = {
            "total_samples": len(data),
            "vehicle_types": data["Vehicle_Type"].value_counts().to_dict(),
            "fuel_types": data["Fuel_Type"].value_counts().to_dict(),
            "emission_levels": data["Emission_Level"].value_counts().to_dict(),
            "emission_statistics": {}
        }
        
        # Emission parameter statistics
        emission_cols = ["PM2.5_Emissions", "PM10_Emissions", "CO2_Emissions", "NOx_Emissions", "VOC_Emissions", "SO2_Emissions"]
        
        for col in emission_cols:
            if col in data.columns:
                stats["emission_statistics"][col] = {
                    "mean": float(data[col].mean()),
                    "std": float(data[col].std()),
                    "min": float(data[col].min()),
                    "max": float(data[col].max()),
                    "median": float(data[col].median())
                }
        
        return stats
    
    def save_data_summary(self, data: pd.DataFrame, output_path: str):
        """Save data summary for analysis"""
        stats = self.get_vehicle_statistics(data)
        
        with open(output_path, 'w') as f:
            json.dump(stats, f, indent=2)
        
        self.logger.info(f"Data summary saved to {output_path}")


# Usage example
if __name__ == "__main__":
    # Initialize data loader
    loader = IndianVehicleDataLoader()
    
    # Load vehicle emission data
    vehicle_data = loader.download_vehicle_emission_data()
    
    # Print statistics
    stats = loader.get_vehicle_statistics(vehicle_data)
    print("Dataset Statistics:")
    print(f"Total samples: {stats['total_samples']}")
    print(f"Vehicle types: {stats['vehicle_types']}")
    print(f"Emission levels: {stats['emission_levels']}")
    
    # Create train/test split
    train_data, test_data = loader.create_train_test_split(vehicle_data)
    print(f"Train samples: {len(train_data)}, Test samples: {len(test_data)}")
