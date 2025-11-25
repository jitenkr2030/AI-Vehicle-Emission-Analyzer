"""
Smoke Detection Model for Vehicle Exhaust Analysis
Optimized for Indian vehicle emission patterns and traffic conditions
"""

import torch
import torch.nn as nn
import torch.optim as optim
import torch.nn.functional as F
from torchvision import transforms
import cv2
import numpy as np
from typing import Tuple, List, Dict
import logging
from pathlib import Path

class VehicleSmokeDetector:
    """
    YOLO-based smoke detection model optimized for vehicle exhaust
    """
    
    def __init__(self, model_path: str = None, device: str = 'auto'):
        self.device = self._get_device(device)
        self.model = None
        self.class_names = ['background', 'light_smoke', 'medium_smoke', 'heavy_smoke', 'black_smoke']
        self.num_classes = len(self.class_names)
        
        # Preprocessing transforms
        self.transform = transforms.Compose([
            transforms.ToPILImage(),
            transforms.Resize((416, 416)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
        
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger(__name__)
        
        if model_path:
            self.load_model(model_path)
        else:
            self._build_model()
    
    def _get_device(self, device: str) -> torch.device:
        """Get appropriate device for training/inference"""
        if device == 'auto':
            if torch.cuda.is_available():
                return torch.device('cuda')
            elif torch.backends.mps.is_available():
                return torch.device('mps')
            else:
                return torch.device('cpu')
        return torch.device(device)
    
    def _build_model(self):
        """Build custom YOLO-based smoke detection model"""
        
        class SmokeYOLO(nn.Module):
            def __init__(self, num_classes=5):
                super(SmokeYOLO, self).__init__()
                self.num_classes = num_classes
                
                # Backbone - Efficient and lightweight
                self.backbone = self._build_backbone()
                
                # Neck - Feature pyramid network
                self.neck = self._build_neck()
                
                # Head - Detection heads for different scales
                self.head = self._build_head()
            
            def _build_backbone(self):
                """Build efficient backbone for smoke detection"""
                return nn.Sequential(
                    # Block 1
                    nn.Conv2d(3, 32, 3, stride=1, padding=1),
                    nn.BatchNorm2d(32),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2, 2),
                    
                    # Block 2
                    nn.Conv2d(32, 64, 3, stride=1, padding=1),
                    nn.BatchNorm2d(64),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2, 2),
                    
                    # Block 3
                    self._make_residual_block(64, 128, 2),
                    nn.MaxPool2d(2, 2),
                    
                    # Block 4
                    self._make_residual_block(128, 256, 2),
                    nn.MaxPool2d(2, 2),
                    
                    # Block 5
                    self._make_residual_block(256, 512, 2),
                    nn.MaxPool2d(2, 2),
                )
            
            def _make_residual_block(self, in_channels, out_channels, num_blocks):
                """Create residual blocks for better feature learning"""
                layers = []
                
                # First block with stride
                layers.append(self._make_block(in_channels, out_channels, stride=2))
                
                # Remaining blocks
                for _ in range(num_blocks - 1):
                    layers.append(self._make_block(out_channels, out_channels, stride=1))
                
                return nn.Sequential(*layers)
            
            def _make_block(self, in_channels, out_channels, stride):
                """Create a residual block"""
                return nn.Sequential(
                    nn.Conv2d(in_channels, out_channels, 3, stride=stride, padding=1),
                    nn.BatchNorm2d(out_channels),
                    nn.ReLU(inplace=True),
                    nn.Conv2d(out_channels, out_channels, 3, stride=1, padding=1),
                    nn.BatchNorm2d(out_channels),
                    nn.ReLU(inplace=True)
                )
            
            def _build_neck(self):
                """Feature pyramid network for multi-scale detection"""
                return nn.ModuleDict({
                    'conv_1x1_1': nn.Conv2d(512, 256, 1),
                    'upsample_1': nn.Upsample(scale_factor=2, mode='bilinear'),
                    'concat_conv_1': self._make_residual_block(512, 256, 1),
                    
                    'conv_1x1_2': nn.Conv2d(256, 128, 1),
                    'upsample_2': nn.Upsample(scale_factor=2, mode='bilinear'),
                    'concat_conv_2': self._make_residual_block(256, 128, 1),
                })
            
            def _build_head(self):
                """Detection heads for different scales"""
                return nn.ModuleDict({
                    'large_head': nn.Conv2d(512, (5 + self.num_classes) * 3, 1),  # 3 anchors
                    'medium_head': nn.Conv2d(256, (5 + self.num_classes) * 3, 1),
                    'small_head': nn.Conv2d(128, (5 + self.num_classes) * 3, 1),
                })
            
            def forward(self, x):
                # Backbone
                features = self.backbone(x)
                
                # Multi-scale features
                large_feat = features
                medium_feat = self.neck['concat_conv_1'](
                    torch.cat([
                        self.neck['upsample_1'](features),
                        features  # Skip connection
                    ], dim=1)
                )
                small_feat = self.neck['concat_conv_2'](
                    torch.cat([
                        self.neck['upsample_2'](medium_feat),
                        medium_feat  # Skip connection
                    ], dim=1)
                )
                
                # Detection heads
                large_pred = self.head['large_head'](large_feat)
                medium_pred = self.head['medium_head'](medium_feat)
                small_pred = self.head['small_head'](small_feat)
                
                return {
                    'large': large_pred,
                    'medium': medium_pred,
                    'small': small_pred
                }
        
        self.model = SmokeYOLO(self.num_classes).to(self.device)
        self.logger.info(f"Built smoke detection model with {self.num_classes} classes")
    
    def train_model(self, train_loader, val_loader, num_epochs=50, learning_rate=0.001):
        """Train the smoke detection model"""
        
        optimizer = optim.Adam(self.model.parameters(), lr=learning_rate)
        scheduler = optim.lr_scheduler.StepLR(optimizer, step_size=10, gamma=0.1)
        criterion = self._get_loss_function()
        
        train_losses = []
        val_losses = []
        
        self.logger.info(f"Starting training for {num_epochs} epochs...")
        
        for epoch in range(num_epochs):
            # Training phase
            self.model.train()
            train_loss = 0.0
            
            for batch_idx, (images, targets) in enumerate(train_loader):
                images = images.to(self.device)
                targets = targets.to(self.device)
                
                optimizer.zero_grad()
                
                # Forward pass
                predictions = self.model(images)
                loss = self._calculate_loss(predictions, targets, criterion)
                
                # Backward pass
                loss.backward()
                optimizer.step()
                
                train_loss += loss.item()
            
            # Validation phase
            self.model.eval()
            val_loss = 0.0
            
            with torch.no_grad():
                for images, targets in val_loader:
                    images = images.to(self.device)
                    targets = targets.to(self.device)
                    
                    predictions = self.model(images)
                    loss = self._calculate_loss(predictions, targets, criterion)
                    val_loss += loss.item()
            
            # Average losses
            avg_train_loss = train_loss / len(train_loader)
            avg_val_loss = val_loss / len(val_loader)
            
            train_losses.append(avg_train_loss)
            val_losses.append(avg_val_loss)
            
            # Learning rate scheduling
            scheduler.step()
            
            # Log progress
            if epoch % 10 == 0:
                self.logger.info(f"Epoch {epoch}/{num_epochs}: Train Loss: {avg_train_loss:.4f}, Val Loss: {avg_val_loss:.4f}")
        
        self.logger.info("Training completed!")
        return train_losses, val_losses
    
    def _get_loss_function(self):
        """Get loss function for smoke detection"""
        
        class YOLOLoss(nn.Module):
            def __init__(self, num_classes=5):
                super(YOLOLoss, self).__init__()
                self.num_classes = num_classes
                
                # Loss weights
                self.lambda_coord = 5.0
                self.lambda_noobj = 0.5
                self.lambda_class = 1.0
                
            def forward(self, predictions, targets):
                total_loss = 0.0
                
                # Process each scale
                for scale, pred in predictions.items():
                    scale_loss = self._calculate_scale_loss(pred, targets, scale)
                    total_loss += scale_loss
                
                return total_loss
            
            def _calculate_scale_loss(self, pred, targets, scale):
                """Calculate loss for a specific scale"""
                # Reshape predictions
                batch_size, channels, height, width = pred.shape
                num_anchors = 3
                box_attrs = 5
                
                pred = pred.view(batch_size, num_anchors, box_attrs + self.num_classes, height, width)
                pred = pred.permute(0, 1, 3, 4, 2).contiguous()
                
                # Coordinate prediction
                pred_bbox_xy = torch.sigmoid(pred[..., :2])
                pred_bbox_wh = torch.exp(pred[..., 2:4])
                
                # Confidence and class prediction
                pred_conf = torch.sigmoid(pred[..., 4])
                pred_cls = torch.sigmoid(pred[..., 5:])
                
                # Calculate losses (simplified for demo)
                loss_xy = torch.mean((pred_bbox_xy - targets[..., :2]) ** 2)
                loss_wh = torch.mean((pred_bbox_wh - targets[..., 2:4]) ** 2)
                loss_conf = torch.mean((pred_conf - targets[..., 4]) ** 2)
                loss_cls = torch.mean((pred_cls - targets[..., 5:]) ** 2)
                
                return self.lambda_coord * (loss_xy + loss_wh) + loss_conf + self.lambda_class * loss_cls
        
        return YOLOLoss(self.num_classes)
    
    def _calculate_loss(self, predictions, targets, criterion):
        """Calculate total loss"""
        return criterion(predictions, targets)
    
    def predict(self, image: np.ndarray) -> Dict:
        """Predict smoke density and type from image"""
        
        if self.model is None:
            raise ValueError("Model not loaded. Please load or train the model first.")
        
        # Preprocess image
        image_tensor = self.transform(image).unsqueeze(0).to(self.device)
        
        # Inference
        self.model.eval()
        with torch.no_grad():
            predictions = self.model(image_tensor)
        
        # Post-process predictions
        results = self._postprocess_predictions(predictions)
        
        return results
    
    def _postprocess_predictions(self, predictions) -> Dict:
        """Post-process model predictions"""
        
        # Extract smoke density and type from predictions
        # This is a simplified version - real implementation would need
        # proper NMS and confidence thresholding
        
        smoke_density = 0.0
        smoke_type = "none"
        confidence = 0.0
        
        # Process each scale
        for scale, pred in predictions.items():
            if pred.numel() > 0:
                # Extract confidence scores
                conf_scores = torch.sigmoid(pred[..., 4])
                max_conf, _ = torch.max(conf_scores.view(-1), dim=0)
                
                if max_conf > confidence:
                    confidence = float(max_conf)
                    
                    # Determine smoke type based on predictions
                    class_scores = torch.sigmoid(pred[..., 5:])
                    max_class_score, max_class_idx = torch.max(class_scores.view(-1, self.num_classes), dim=0)
                    
                    if max_class_idx > 0:  # Not background
                        smoke_type = self.class_names[max_class_idx]
                        smoke_density = float(max_conf * 100)  # Convert to percentage
        
        return {
            "smoke_density": min(smoke_density, 100.0),
            "smoke_type": smoke_type,
            "confidence": confidence,
            "recommendations": self._generate_recommendations(smoke_density, smoke_type)
        }
    
    def _generate_recommendations(self, density: float, smoke_type: str) -> List[str]:
        """Generate recommendations based on smoke analysis"""
        
        recommendations = []
        
        if density > 80:
            recommendations.append("Critical: High smoke density detected - immediate attention required")
        elif density > 60:
            recommendations.append("Warning: Elevated smoke density - service recommended")
        elif density > 30:
            recommendations.append("Notice: Moderate smoke detected - monitor closely")
        
        if "heavy" in smoke_type or "black" in smoke_type:
            recommendations.append("Possible engine malfunction - engine health check recommended")
            recommendations.append("May indicate worn piston rings or valve seals")
        elif "medium" in smoke_type:
            recommendations.append("Check air filter and fuel system")
        elif "light" in smoke_type:
            recommendations.append("Normal operation - continue monitoring")
        
        return recommendations
    
    def save_model(self, model_path: str):
        """Save trained model"""
        torch.save({
            'model_state_dict': self.model.state_dict(),
            'class_names': self.class_names,
            'num_classes': self.num_classes
        }, model_path)
        self.logger.info(f"Model saved to {model_path}")
    
    def load_model(self, model_path: str):
        """Load trained model"""
        checkpoint = torch.load(model_path, map_location=self.device)
        
        self.model.load_state_dict(checkpoint['model_state_dict'])
        self.class_names = checkpoint['class_names']
        self.num_classes = checkpoint['num_classes']
        
        self.logger.info(f"Model loaded from {model_path}")


class SmokeDensityAnalyzer:
    """
    Analyzes smoke density using optical flow and image processing
    """
    
    def __init__(self):
        self.bg_subtractor = cv2.createBackgroundSubtractorMOG2()
    
    def calculate_smoke_density(self, image_sequence: List[np.ndarray]) -> float:
        """
        Calculate smoke density using optical flow and background subtraction
        
        Args:
            image_sequence: List of consecutive frames
            
        Returns:
            float: Smoke density percentage (0-100)
        """
        
        if len(image_sequence) < 2:
            return 0.0
        
        smoke_regions = []
        
        for i in range(1, len(image_sequence)):
            prev_frame = image_sequence[i-1]
            curr_frame = image_sequence[i]
            
            # Background subtraction
            fg_mask = self.bg_subtractor.apply(curr_frame)
            
            # Optical flow for smoke movement detection
            flow = cv2.calcOpticalFlowPyrLK(
                prev_frame, curr_frame,
                cv2.goodFeaturesToTrack(prev_frame, maxCorners=100, qualityLevel=0.3, minDistance=30, blockSize=7),
                None,
                winSize=(15, 15),
                maxLevel=2,
                criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 10, 0.03)
            )
            
            # Detect smoke-like regions (grayish, semi-transparent)
            hsv = cv2.cvtColor(curr_frame, cv2.COLOR_BGR2HSV)
            
            # Create smoke mask based on HSV values
            lower_smoke = np.array([0, 0, 120])  # Low saturation, medium-high value
            upper_smoke = np.array([180, 50, 255])  # Low saturation, high value
            smoke_mask = cv2.inRange(hsv, lower_smoke, upper_smoke)
            
            # Combine masks
            combined_mask = cv2.bitwise_and(fg_mask, smoke_mask)
            
            # Calculate smoke density
            total_pixels = curr_frame.shape[0] * curr_frame.shape[1]
            smoke_pixels = np.sum(combined_mask > 0)
            smoke_density = (smoke_pixels / total_pixels) * 100
            
            smoke_regions.append(smoke_density)
        
        # Return average smoke density
        return np.mean(smoke_regions) if smoke_regions else 0.0


# Usage example
if __name__ == "__main__":
    # Initialize smoke detector
    detector = VehicleSmokeDetector()
    
    # Example prediction
    dummy_image = np.random.randint(0, 255, (480, 640, 3), dtype=np.uint8)
    result = detector.predict(dummy_image)
    
    print("Smoke Detection Result:")
    print(f"Density: {result['smoke_density']:.2f}%")
    print(f"Type: {result['smoke_type']}")
    print(f"Confidence: {result['confidence']:.3f}")
    print("Recommendations:", result['recommendations'])
