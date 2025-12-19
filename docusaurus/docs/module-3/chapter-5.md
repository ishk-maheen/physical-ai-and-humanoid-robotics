---
sidebar_position: 5
---

# Edge AI Deployment - Transitioning the Brain to Physical Hardware

## Introduction to Edge AI for Robotics

Edge AI deployment involves transitioning AI models from high-performance training environments to resource-constrained embedded platforms that control real robots. In robotics, this often means deploying models to hardware like NVIDIA Jetson platforms, which provide powerful GPU compute in a compact, power-efficient form factor.

The process involves several challenges:
- **Resource constraints**: Limited memory, compute, and power
- **Latency requirements**: Real-time inference for robot control
- **Model optimization**: Reducing model size and complexity without losing performance
- **Hardware compatibility**: Adapting models to run efficiently on target hardware

NVIDIA's Jetson platform is specifically designed for these robotics AI applications, offering substantial GPU acceleration in a power-efficient embedded form factor.

## Jetson Hardware Platforms Overview

NVIDIA offers several Jetson platforms designed for different performance and power requirements:

### Jetson Orin Series
- **Jetson AGX Orin 64GB**: Highest performance, ~60 TOPS AI performance
- **Jetson AGX Orin 32GB**: Reduced memory option, ~60 TOPS AI performance  
- **Jetson Orin NX**: Compact form factor, ~70 TOPS AI performance
- **Jetson Orin Nano**: Cost-optimized, ~10 TOPS AI performance

### Jetson Xavier Series (Previous generation)
- **Jetson AGX Xavier**: ~32 TOPS AI performance
- **Jetson Xavier NX**: ~21 TOPS AI performance

### Jetson Nano
- Cost-effective option with basic GPU acceleration

## Model Optimization for Edge Deployment

Deploying AI models on embedded platforms requires optimization to meet constraints of memory, power, and latency.

### Model Quantization

Quantization reduces precision of model weights to decrease size and increase inference speed:

```python
# TensorRT INT8 Quantization Example
import tensorrt as trt
import pycuda.driver as cuda
import pycuda.autoinit
import numpy as np
from PIL import Image
import os

class TensorRTQuantizer:
    """
    Utility class for quantizing neural networks with TensorRT
    """
    def __init__(self, engine_path, calib_dataset_path, batch_size=1):
        self.engine_path = engine_path
        self.calib_dataset_path = calib_dataset_path
        self.batch_size = batch_size
        self.logger = trt.Logger(trt.Logger.WARNING)
        
    def create_calibration_dataset(self):
        """Create calibration dataset for INT8 quantization"""
        calib_images = []
        image_filenames = os.listdir(self.calib_dataset_path)
        
        for img_filename in image_filenames[:100]:  # Use first 100 images for calibration
            img_path = os.path.join(self.calib_dataset_path, img_filename)
            img = Image.open(img_path).convert('RGB')
            img = img.resize((224, 224))  # Resize to model input size
            img_np = np.array(img, dtype=np.float32)
            img_np = img_np / 255.0  # Normalize to [0,1]
            img_np = np.transpose(img_np, (2, 0, 1))  # CHW format
            img_np = np.expand_dims(img_np, axis=0)  # Add batch dimension
            calib_images.append(img_np)
        
        return np.concatenate(calib_images, axis=0)

    def create_calibrator(self, calib_data):
        """Create TensorRT INT8 calibrator"""
        class Int8EntropyCalibrator(trt.IInt8EntropyCalibrator2):
            def __init__(self, calib_data, batch_size):
                trt.IInt8EntropyCalibrator2.__init__(self)
                self.calib_data = calib_data
                self.batch_size = batch_size
                self.current_index = 0
                
                # Allocate host and device buffers for calibration data
                self.device_input = cuda.mem_alloc(self.calib_data[0].nbytes)
                
            def get_batch_size(self):
                return self.batch_size
                
            def get_batch(self, names):
                if self.current_index + self.batch_size > len(self.calib_data):
                    return None
                
                batch = self.calib_data[self.current_index:self.current_index + self.batch_size]
                cuda.memcpy_htod(self.device_input, batch)
                self.current_index += self.batch_size
                
                return [int(self.device_input)]
                
            def read_calibration_cache(self):
                # Try to read calibration cache if it exists
                cache_file = "calibration.cache"
                if os.path.exists(cache_file):
                    with open(cache_file, "rb") as f:
                        return f.read()
                return None
                
            def write_calibration_cache(self, cache):
                # Write calibration cache for future runs
                with open("calibration.cache", "wb") as f:
                    f.write(cache)
        
        return Int8EntropyCalibrator(calib_data, self.batch_size)

    def optimize_model(self, onnx_model_path):
        """Optimize ONNX model with TensorRT"""
        # Create TensorRT builder
        builder = trt.Builder(self.logger)
        config = builder.create_builder_config()
        
        # Create network
        network = builder.create_network(1 << int(trt.NetworkDefinitionCreationFlag.EXPLICIT_BATCH))
        parser = trt.OnnxParser(network, self.logger)
        
        # Parse ONNX model
        with open(onnx_model_path, 'rb') as model:
            if not parser.parse(model.read()):
                for error in range(parser.num_errors):
                    print(parser.get_error(error))
                return None
        
        # Set optimization profiles
        profile = builder.create_optimization_profile()
        input_name = network.get_input(0).name
        input_shape = network.get_input(0).shape
        
        # Set min/opt/max shapes for dynamic axes
        profile.set_shape(input_name, (1,) + input_shape[1:], 
                         (self.batch_size,) + input_shape[1:], 
                         (self.batch_size * 2,) + input_shape[1:])
        config.add_optimization_profile(profile)
        
        # Configure INT8 precision
        config.set_flag(trt.BuilderFlag.INT8)
        calib_data = self.create_calibration_dataset()
        calibrator = self.create_calibrator(calib_data)
        config.int8_calibrator = calibrator
        
        # Build engine
        print("Building TensorRT engine (this may take a while)...")
        serialized_engine = builder.build_serialized_network(network, config)
        
        if serialized_engine is None:
            print("Failed to build engine")
            return None
            
        # Save optimized engine
        with open(self.engine_path, 'wb') as f:
            f.write(serialized_engine)
            
        print(f"Optimized model saved to {self.engine_path}")
        return serialized_engine

def optimize_model_for_jetson():
    """Function to optimize a model for Jetson deployment"""
    quantizer = TensorRTQuantizer(
        engine_path="optimized_model.plan",
        calib_dataset_path="./calibration_data/",
        batch_size=8
    )
    
    # Optimize the model
    optimized_engine = quantizer.optimize_model("model.onnx")
    return optimized_engine
```

### Model Pruning

Pruning removes redundant connections in neural networks to reduce size:

```python
# Model Pruning Example with PyTorch
import torch
import torch.nn as nn
import torch.nn.utils.prune as prune
import numpy as np

class ModelPruner:
    """Class for pruning neural networks"""
    
    def __init__(self, model):
        self.model = model
        
    def apply_pruning(self, pruning_ratio, method='structured'):
        """Apply pruning to model"""
        if method == 'structured':
            # Apply structured pruning (remove entire channels)
            for name, module in self.model.named_modules():
                if isinstance(module, nn.Conv2d):
                    prune.ln_structured(module, name='weight', amount=pruning_ratio, n=2, dim=0)
                elif isinstance(module, nn.Linear):
                    prune.l1_unstructured(module, name='weight', amount=pruning_ratio)
        else:
            # Apply unstructured pruning (remove individual weights)
            for name, module in self.model.named_modules():
                if isinstance(module, (nn.Conv2d, nn.Linear)):
                    prune.l1_unstructured(module, name='weight', amount=pruning_ratio)
        
        print(f"Applied {pruning_ratio*100}% pruning to model")
        
    def calculate_sparsity(self):
        """Calculate overall sparsity of pruned model"""
        total_zeros = 0
        total_params = 0
        
        for name, param in self.model.named_parameters():
            if 'weight' in name or 'bias' in name:
                total_zeros += torch.sum(param == 0).item()
                total_params += param.nelement()
        
        return total_zeros / total_params if total_params > 0 else 0

def create_jetson_optimized_model(base_model_path, output_path, pruning_ratio=0.3):
    """Create a model optimized for Jetson deployment"""
    # Load base model
    model = torch.load(base_model_path)
    model.eval()
    
    # Create pruner and apply pruning
    pruner = ModelPruner(model)
    pruner.apply_pruning(pruning_ratio, method='structured')
    
    # Calculate sparsity
    sparsity = pruner.calculate_sparsity()
    print(f"Model sparsity after pruning: {sparsity*100:.2f}%")
    
    # Save pruned model
    torch.save(model, output_path)
    print(f"Pruned model saved to {output_path}")
```

## Deployment Architecture on Jetson

The deployment architecture involves several components working together:

```mermaid
graph TB
    A[Sensor Data] --> B(Neural Network Inference)
    B --> C(High-Level Reasoning)
    C --> D[Control System]
    D --> E(Robot Hardware)

    F[ROS 2 Nodes] --> B
    F --> C
    F --> D

    G[TensorRT Engine] -.-> B
    H[System Manager] -.-> F
```

## Containerized Deployment with Docker

For consistent deployment across different Jetson platforms, Docker containers provide isolation and reproducibility:

```dockerfile
# Dockerfile for Jetson AI Application
FROM nvcr.io/nvidia/ros:humble-devel-l4t-r35.4.1

# Set environment variables
ENV NVIDIA_VISIBLE_DEVICES=all
ENV NVIDIA_DRIVER_CAPABILITIES=compute,utility
ENV NVIDIA_REQUIRE_CUDA="cuda>=11.8 brand=tesla,driver>=470,driver<471 brand=unknown,driver>=470,driver<471 brand=nvidia,driver>=470,driver<471 brand=nvidiartx,driver>=470,driver<471 brand=geforce,driver>=470,driver<471 brand=quadro,driver>=470,driver<471 brand=titan,driver>=470,driver<471 brand=titanrtx,driver>=470,driver<471"

# Install dependencies
RUN apt-get update && apt-get install -y \
    python3-pip \
    python3-dev \
    build-essential \
    cmake \
    git \
    && rm -rf /var/lib/apt/lists/*

# Install Isaac ROS packages
RUN apt-get update && apt-get install -y \
    nvidia-isaac-ros-perception \
    nvidia-isaac-ros-gems \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip3 install -r requirements.txt

# Create workspace
WORKDIR /workspace
RUN mkdir -p src

# Copy application code
COPY . src/application

# Build application
RUN source /opt/ros/humble/setup.bash && \
    colcon build --packages-select application_package

# Source ROS environment
RUN echo "source /opt/ros/humble/setup.bash" >> ~/.bashrc
RUN echo "source /workspace/install/setup.bash" >> ~/.bashrc

CMD ["bash", "-c", "source /opt/ros/humble/setup.bash && source /workspace/install/setup.bash && exec \"$@\"", "--", "ros2", "launch", "application_package", "deploy.launch.py"]
```

### Requirements.txt for AI Dependencies

```
torch==2.0.0
torchvision==0.15.0
torchaudio==2.0.0
tensorrt==8.6.1
numpy==1.24.3
opencv-python==4.8.0.74
Pillow==9.5.0
pycuda==2022.2.2
protobuf==4.23.0
```

## Performance Optimization Techniques

### Memory Management on Jetson

```python
# Jetson Memory Management Example
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image
from std_msgs.msg import Float32
from cv_bridge import CvBridge
import torch
import numpy as np
from functools import wraps
import psutil
import GPUtil

def monitor_resources(func):
    """Decorator to monitor CPU and GPU usage during execution"""
    @wraps(func)
    def wrapper(*args, **kwargs):
        # Monitor CPU and memory before execution
        cpu_percent = psutil.cpu_percent()
        memory_percent = psutil.virtual_memory().percent

        # Monitor GPU before execution (if available)
        gpus = GPUtil.getGPUs()
        gpu_load = gpus[0].load * 100 if gpus else 0
        gpu_memory = gpus[0].memoryUtil * 100 if gpus else 0

        print(f"Before {func.__name__} - CPU: {cpu_percent}%, Mem: {memory_percent}%, GPU: {gpu_load}%")

        result = func(*args, **kwargs)

        # Monitor after execution
        cpu_percent_after = psutil.cpu_percent()
        memory_percent_after = psutil.virtual_memory().percent
        gpus_after = GPUtil.getGPUs()
        gpu_load_after = gpus_after[0].load * 100 if gpus_after else 0

        print(f"After {func.__name__} - CPU: {cpu_percent_after}%, Mem: {memory_percent_after}%, GPU: {gpu_load_after}%")

        return result
    return wrapper

class JetsonAIDeployerNode(Node):
    """Node that manages AI model deployment on Jetson hardware"""

    def __init__(self):
        super().__init__('jetson_ai_deployer')

        # Subscription for sensor data (high-bandwidth)
        self.image_sub = self.create_subscription(
            Image,
            '/camera/rgb/image_raw',
            self.image_callback,
            5)  # Lower queue size to manage memory

        # Publisher for inference results
        self.result_pub = self.create_publisher(Float32, '/inference_fps', 10)

        self.cv_bridge = CvBridge()

        # Load optimized model
        self.model = self.load_tensorrt_model('optimized_model.plan')
        self.model_inference_times = []

        # Memory management
        self.inference_counter = 0
        self.memory_cleanup_interval = 100  # Perform memory management every 100 inferences

        # Performance monitoring
        self.inference_timer = self.create_timer(1.0, self.report_performance)

        self.get_logger().info('Jetson AI Deployer initialized with memory management')

    @monitor_resources
    def image_callback(self, msg):
        """Process incoming image with AI model"""
        try:
            # Convert ROS image to suitable format
            cv_image = self.cv_bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')

            # Preprocess image for model input
            input_tensor = self.preprocess_image(cv_image)

            # Perform inference with timing
            start_time = self.get_clock().now()
            with torch.no_grad():  # Disable gradient computation for inference
                output = self.model(input_tensor)
            end_time = self.get_clock().now()

            inference_time = (end_time.nanoseconds - start_time.nanoseconds) / 1e9
            self.model_inference_times.append(inference_time)

            # Calculate FPS
            current_fps = 1.0 / inference_time if inference_time > 0 else 0

            # Publish performance metrics
            fps_msg = Float32()
            fps_msg.data = current_fps
            self.result_publisher.publish(fps_msg)

            # Memory management: Clear cache periodically
            self.inference_counter += 1
            if self.inference_counter % self.memory_cleanup_interval == 0:
                self.cleanup_memory()

        except Exception as e:
            self.get_logger().error(f'Error in AI inference: {e}')

    def preprocess_image(self, image):
        """Preprocess image for model input"""
        # Resize image to model input size
        input_height, input_width = 224, 224  # Example model input size
        resized_image = cv2.resize(image, (input_width, input_height))

        # Normalize image
        normalized_image = (resized_image.astype(np.float32) / 255.0 - 0.5) / 0.5
        tensor_image = np.transpose(normalized_image, (2, 0, 1))  # CHW format
        tensor_image = np.expand_dims(tensor_image, axis=0)  # Add batch dimension

        # Move to GPU if available
        if torch.cuda.is_available():
            return torch.from_numpy(tensor_image).cuda()
        else:
            return torch.from_numpy(tensor_image)

    def load_tensorrt_model(self, engine_path):
        """Load TensorRT optimized model"""
        try:
            with open(engine_path, 'rb') as f:
                engine_data = f.read()

            # Create runtime and deserialize engine
            self.trt_runtime = trt.Runtime(trt.Logger(trt.Logger.WARNING))
            self.trt_engine = self.trt_runtime.deserialize_cuda_engine(engine_data)

            # Create context for inference
            self.context = self.trt_engine.create_execution_context()

            self.get_logger().info(f'Loaded TensorRT model from {engine_path}')
            return self.context
        except FileNotFoundError:
            self.get_logger().error(f'TensorRT engine not found at {engine_path}. Using dummy model.')
            return None

    def cleanup_memory(self):
        """Perform memory cleanup on GPU"""
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
            self.get_logger().debug('Cleared CUDA cache')

        # Clear old inference times to manage memory
        if len(self.model_inference_times) > 1000:
            self.model_inference_times = self.model_inference_times[-500:]  # Keep last 500 measurements

    def report_performance(self):
        """Report performance metrics"""
        if self.model_inference_times:
            avg_inference_time = np.mean(self.model_inference_times[-50:])  # Last 50 inferences
            avg_fps = 1.0 / avg_inference_time if avg_inference_time > 0 else 0

            self.get_logger().info(
                f'Performance: Avg FPS: {avg_fps:.2f}, '
                f'Avg inference time: {avg_inference_time*1000:.2f}ms, '
                f'Active inferences: {len(self.model_inference_times)}'
            )

def main(args=None):
    rclpy.init(args=args)
    node = JetsonAIDeployerNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down Jetson AI deployer')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Practical Exercise: Deploying a Model to Jetson

Create a complete deployment pipeline:

1. Optimize a model for your specific Jetson platform
2. Create a Docker container with all necessary dependencies
3. Deploy to the Jetson device using remote deployment tools
4. Monitor performance and resource usage
5. Implement fallback mechanisms for when inference fails

Try implementing this exercise by adapting the code examples in this chapter. Consider:
- How to handle model loading efficiently
- How to manage memory constraints on embedded platforms
- How to monitor performance and resource usage during operation
- How to implement graceful degradation when resources are limited

## Troubleshooting Common Deployment Issues

### GPU Memory Exhaustion
- **Problem**: Running out of GPU memory during inference
- **Solutions**:
  - Optimize model with quantization (INT8, FP16)
  - Reduce batch size
  - Clear CUDA cache periodically
  - Use TensorRT optimization

### Performance Bottlenecks
- **Problem**: Low inference rates
- **Solutions**:
  - Profile code to identify bottlenecks
  - Optimize data preprocessing pipelines
  - Use TensorRT for inference acceleration
  - Consider model distillation to smaller models

### Deployment Failures
- **Problem**: Model fails to load or run on Jetson
- **Solutions**:
  - Verify CUDA compatibility with JetPack version
  - Check TensorRT compatibility with model
  - Ensure all dependencies are properly installed
  - Verify ARM architecture compatibility

## Summary

This chapter covered the critical process of deploying AI models to physical hardware, specifically NVIDIA Jetson platforms. We explored model optimization techniques like quantization and pruning, containerized deployment approaches, and performance monitoring strategies. The goal is to effectively transition the "brain" - the AI decision-making capability - from simulation and training environments to real physical hardware while managing the resource constraints of embedded systems.

Proper deployment requires balancing model performance with resource constraints, implementing appropriate memory management, and ensuring robust operation in real-world conditions. With these techniques, AI-robotics systems can operate effectively in resource-constrained environments while maintaining the intelligence required for sophisticated robotic applications.