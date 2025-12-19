---
sidebar_position: 2
---

# Hardware-Accelerated Perception using Isaac ROS

## Introduction to Isaac ROS

Isaac ROS is NVIDIA's collection of hardware-accelerated packages designed to accelerate perception and autonomy tasks on NVIDIA platforms. These packages, often referred to as "GEMs" (GPU Embedded Modules), leverage NVIDIA's GPU computing capabilities to achieve performance levels that are impossible with CPU-only processing.

The Isaac ROS GEMs provide optimized implementations for critical robotics perception tasks such as object detection, depth estimation, SLAM, and sensor processing. By utilizing GPU acceleration, these packages can process high-bandwidth sensor data in real-time, enabling sophisticated AI applications on robotic platforms.

## Understanding Isaac ROS GEMs Architecture

Isaac ROS GEMs follow the ROS 2 package structure but incorporate NVIDIA-specific optimizations including:

- CUDA kernels for parallel processing
- TensorRT integration for optimized inference
- Hardware-specific optimizations for Jetson and discrete GPUs
- Tight integration with OpenGL/DirectX for sensor simulation

The architecture follows the node-composition pattern common in ROS 2, but with performance optimizations at each level:

```mermaid
graph TB
    A[Raw Sensor Data] --> B(GPU Memory)
    B --> C{Isaac ROS GEM}
    C --> D[Accelerated Processing]
    D --> E[GPU Memory]
    E --> F(ROS 2 Message)
    F --> G[Downstream Nodes]
    
    style C fill:#4CAF50,stroke:#388E3C,stroke-width:2px,color:#fff
```

## Key Isaac ROS Packages

### Isaac ROS Apriltag

The Isaac ROS Apriltag package provides GPU-accelerated fiducial marker detection, capable of detecting and estimating the 6DOF pose of AprilTag markers up to 70x faster than CPU-based alternatives.

```python
# Isaac ROS Apriltag Example
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image
from geometry_msgs.msg import PoseStamped
from isaac_ros_apriltag_interfaces.msg import AprilTagDetectionArray
import cv2
from cv_bridge import CvBridge
import numpy as np

class AprilTagDetector(Node):
    def __init__(self):
        super().__init__('apriltag_detector')
        
        # Subscription to camera image
        self.subscription = self.create_subscription(
            Image,
            '/camera/image_rect_color',
            self.image_callback,
            10)
        
        # Publisher for tag detections
        self.detection_publisher = self.create_publisher(
            AprilTagDetectionArray,
            '/apriltag_detections',
            10)
        
        # Publisher for overlay image with tag visualization
        self.overlay_publisher = self.create_publisher(
            Image,
            '/tag_overlay',
            10)
        
        self.cv_bridge = CvBridge()
        
        # For camera calibration parameters
        self.camera_matrix = None
        self.dist_coeffs = None
        
        self.get_logger().info('AprilTag Detector initialized')

    def image_callback(self, msg):
        # Convert ROS image to OpenCV format
        cv_image = self.cv_bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')
        
        # Detect AprilTags
        detections = self.detect_apriltags(cv_image)
        
        # Publish detections
        detection_msg = self.create_detection_message(detections, msg.header)
        self.detection_publisher.publish(detection_msg)
        
        # Create and publish overlay image
        overlay_img = self.draw_detections(cv_image, detections)
        overlay_msg = self.cv_bridge.cv2_to_imgmsg(overlay_img, encoding='bgr8')
        overlay_msg.header = msg.header
        self.overlay_publisher.publish(overlay_msg)

    def detect_apriltags(self, image):
        # In a real implementation, this would use the Isaac ROS GEM
        # For demonstration, we'll use an OpenCV-based approach
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # AprilTag detector using the apriltag-py library
        try:
            import apriltag
            detector = apriltag.Detector()
            results = detector.detect(gray)
            
            # Convert results to appropriate format
            detections = []
            for r in results:
                detection = {
                    'tag_id': r.tag_id,
                    'center': r.center,
                    'corners': r.corners,
                    'homography': r.homography
                }
                detections.append(detection)
                
            return detections
        except ImportError:
            self.get_logger().warn('AprilTag library not installed')
            return []

    def create_detection_message(self, detections, header):
        # Create Isaac ROS ApriltagDetectionArray message
        detection_array = AprilTagDetectionArray()
        detection_array.header = header
        
        for detection in detections:
            tag_detection = AprilTagDetection()
            tag_detection.id = detection['tag_id']
            
            # Calculate pose (simplified implementation)
            # In reality, this would use camera intrinsics to compute 6DOF pose
            tag_detection.pose = self.compute_pose(detection)
            detection_array.detections.append(tag_detection)
            
        return detection_array

    def compute_pose(self, detection):
        # Placeholder for pose computation
        pose = PoseStamped()
        pose.header.frame_id = "camera_rgb_optical_frame"
        # This would involve using camera intrinsics to triangulate 3D pose
        return pose

    def draw_detections(self, image, detections):
        overlay = image.copy()
        
        for detection in detections:
            # Draw corners
            corners = np.array(detection['corners'], dtype=np.int32)
            cv2.polylines(overlay, [corners], True, (0, 255, 0), thickness=2)
            
            # Draw center
            center = tuple(map(int, detection['center']))
            cv2.circle(overlay, center, 5, (0, 0, 255), -1)
            
            # Draw tag ID
            cv2.putText(overlay, f"ID: {detection['tag_id']}", 
                       (center[0] + 10, center[1]), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
        
        # Blend overlay with original image
        result = cv2.addWeighted(image, 0.8, overlay, 0.2, 0)
        return result

def main(args=None):
    rclpy.init(args=args)
    node = AprilTagDetector()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down AprilTag detector')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

### Isaac ROS Stereo DNN

The Isaac ROS Stereo DNN package performs inference on stereo image pairs, producing synchronized and rectified outputs that are essential for 3D perception tasks.

```cpp
// Isaac ROS Stereo DNN Example (C++)
#include <rclcpp/rclcpp.hpp>
#include <sensor_msgs/msg/image.hpp>
#include <stereo_msgs/msg/disparity_image.hpp>
#include <vision_msgs/msg/detection2_d_array.hpp>
#include <cv_bridge/cv_bridge.h>
#include <opencv2/opencv.hpp>
#include <opencv2/cudaimgproc.hpp>
#include <opencv2/cudaarithm.hpp>
#include <iostream>

namespace isaac_ros_stereo_dnn
{

class StereoDNNNode : public rclcpp::Node
{
public:
    explicit StereoDNNNode(const rclcpp::NodeOptions & options)
    : Node("stereo_dnn_node", options)
    {
        // Create synchronized subscriptions for left and right images
        left_sub_ = this->create_subscription<sensor_msgs::msg::Image>(
            "left/image_rect", 10,
            std::bind(&StereoDNNNode::leftImageCallback, this, std::placeholders::_1));
            
        right_sub_ = this->create_subscription<sensor_msgs::msg::Image>(
            "right/image_rect", 10,
            std::bind(&StereoDNNNode::rightImageCallback, this, std::placeholders::_1));
            
        // Publisher for disparity map
        disparity_pub_ = this->create_publisher<stereo_msgs::msg::DisparityImage>(
            "disparity_map", 10);
        
        // Publisher for object detections
        detection_pub_ = this->create_publisher<vision_msgs::msg::Detection2DArray>(
            "detections", 10);
        
        // Initialize CUDA-based processing
        initializeCUDA();
        
        RCLCPP_INFO(this->get_logger(), "Isaac ROS Stereo DNN node initialized");
    }

private:
    void leftImageCallback(const sensor_msgs::msg::Image::SharedPtr msg)
    {
        // Store left image and trigger processing if right image is also available
        left_image_ = cv_bridge::toCvShare(msg, "rgb8");
        processIfBothAvailable();
    }
    
    void rightImageCallback(const sensor_msgs::msg::Image::SharedPtr msg)
    {
        // Store right image and trigger processing if left image is also available
        right_image_ = cv_bridge::toCvShare(msg, "rgb8");
        processIfBothAvailable();
    }
    
    void processIfBothAvailable()
    {
        if (!left_image_ || !right_image_) {
            return;  // Wait until both images are available
        }
        
        // Upload images to GPU
        left_gpu_.upload(left_image_->image);
        right_gpu_.upload(right_image_->image);
        
        // Perform stereo DNN processing on GPU
        processStereoDNN();
        
        // Publish results
        publishResults();
        
        // Clear images to wait for next pair
        left_image_.reset();
        right_image_.reset();
    }
    
    void processStereoDNN()
    {
        // Convert to format needed for inference
        cv::cuda::cvtColor(left_gpu_, left_processed_gpu_, cv::COLOR_RGB2BGR);
        cv::cuda::cvtColor(right_gpu_, right_processed_gpu_, cv::COLOR_RGB2BGR);
        
        // Perform stereo processing using GPU
        // This is a simplified example - actual implementation would use
        // TensorRT models for depth estimation
        cv::cuda::subtract(left_processed_gpu_, right_processed_gpu_, disparity_gpu_);
        
        // Perform object detection using DNN
        detectObjects();
    }
    
    void detectObjects()
    {
        // Upload image to GPU
        cv::cuda::GpuMat input_gpu;
        left_gpu_.upload(left_image_->image);
        
        // Run inference on GPU
        // This would involve:
        // 1. Preprocessing image for the DNN
        // 2. Running inference using TensorRT
        // 3. Post-processing results
        // For this example, we'll just mock the process
    }
    
    void publishResults()
    {
        // Download disparity map from GPU
        cv::Mat disparity_cpu;
        disparity_gpu_.download(disparity_cpu);
        
        // Create and publish disparity message
        auto disparity_msg = std::make_unique<stereo_msgs::msg::DisparityImage>();
        // Fill in disparity message details...
        // Publish with appropriate timestamp and frame info
        disparity_pub_->publish(std::move(disparity_msg));
    }
    
    void initializeCUDA()
    {
        // Initialize GPU memory matrices
        left_gpu_.create(cv::Size(640, 480), CV_8UC3);
        right_gpu_.create(cv::Size(640, 480), CV_8UC3);
        disparity_gpu_.create(cv::Size(640, 480), CV_32FC1);
        left_processed_gpu_.create(cv::Size(640, 480), CV_8UC3);
        right_processed_gpu_.create(cv::Size(640, 480), CV_8UC3);
        
        RCLCPP_INFO(this->get_logger(), "CUDA processing initialized");
    }
    
    rclcpp::Subscription<sensor_msgs::msg::Image>::SharedPtr left_sub_;
    rclcpp::Subscription<sensor_msgs::msg::Image>::SharedPtr right_sub_;
    rclcpp::Publisher<stereo_msgs::msg::DisparityImage>::SharedPtr disparity_pub_;
    rclcpp::Publisher<vision_msgs::msg::Detection2DArray>::SharedPtr detection_pub_;
    
    cv_bridge::CvImagePtr left_image_;
    cv_bridge::CvImagePtr right_image_;
    
    // GPU memory matrices
    cv::cuda::GpuMat left_gpu_;
    cv::cuda::GpuMat right_gpu_;
    cv::cuda::GpuMat left_processed_gpu_;
    cv::cuda::GpuMat right_processed_gpu_;
    cv::cuda::GpuMat disparity_gpu_;
};

}  // namespace isaac_ros_stereo_dnn

#include "rclcpp_components/register_node_macro.hpp"

RCLCPP_COMPONENTS_REGISTER_NODE(isaac_ros_stereo_dnn::StereoDNNNode)
```

## Setting up Isaac ROS GEMs

Setting up Isaac ROS packages involves several steps that ensure proper hardware acceleration:

```bash
# Install Isaac ROS packages
sudo apt update
sudo apt install nvidia-isaac-ros-perception

# Set up environment variables for GPU access
export CUDA_VISIBLE_DEVICES=0
export NVIDIA_VISIBLE_DEVICES=all

# Verify Isaac ROS is available
ros2 run isaac_ros_apriltag isaac_ros_apriltag_node
```

## GPU Memory Management Best Practices

When working with Isaac ROS GEMs, efficient memory management is crucial:

```python
# Isaac ROS Memory Management Example
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image
from std_msgs.msg import Int32
import cv2
from cv_bridge import CvBridge
import numpy as np

class MemoryAwarePerceptor(Node):
    def __init__(self):
        super().__init__('memory_aware_perceptor')
        
        # Subscription to high-bandwidth sensor data
        self.subscription = self.create_subscription(
            Image,
            '/camera/image_raw',
            self.image_callback,
            10)
        
        # Publisher for detection results
        self.result_publisher = self.create_publisher(Int32, '/detection_count', 10)
        
        self.cv_bridge = CvBridge()
        
        # Memory management variables
        self.gpu_memory_pool = {}  # Simulated GPU memory management
        self.max_memory_usage = 1024 * 1024 * 500  # 500 MB limit
        
        # Timer for periodic memory management
        self.memory_timer = self.create_timer(1.0, self.manage_gpu_memory)
        
        self.get_logger().info('Memory-aware perceptor initialized')

    def image_callback(self, msg):
        # Simulate GPU processing with memory management
        try:
            cv_image = self.cv_bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')
            
            # Check GPU memory before processing
            if self.would_exceed_memory(len(cv_image.data)):
                self.get_logger().warn('GPU memory would exceed limit, skipping frame')
                return
            
            # Process image on GPU (simulated)
            detection_count = self.gpu_process_image(cv_image)
            
            # Publish detection count
            count_msg = Int32()
            count_msg.data = detection_count
            self.result_publisher.publish(count_msg)
            
            self.get_logger().info(f'Processed frame with {detection_count} detections')
            
        except Exception as e:
            self.get_logger().error(f'Error processing image: {e}')

    def gpu_process_image(self, image):
        # Simulate GPU-accelerated processing
        # In reality, this would use CUDA kernels or TensorRT
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        
        # Simulate object detection with threshold
        _, thresh = cv2.threshold(blurred, 127, 255, cv2.THRESH_BINARY)
        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        # Return number of detected contours
        return len(contours)

    def would_exceed_memory(self, new_data_size):
        # Simulate memory usage calculation
        # In a real implementation, this would query actual GPU memory
        current_usage = sum(self.gpu_memory_pool.values()) if self.gpu_memory_pool else 0
        return (current_usage + new_data_size) > self.max_memory_usage

    def manage_gpu_memory(self):
        # Periodically clean up GPU memory
        # This would release unused GPU buffers in a real implementation
        self.get_logger().debug('Managing GPU memory')
        
        # In a real implementation:
        # - Check GPU memory usage
        # - Release unused buffers
        # - Log memory statistics

def main(args=None):
    rclpy.init(args=args)
    node = MemoryAwarePerceptor()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down memory-aware perceptor')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Performance Optimization with TensorRT

TensorRT is NVIDIA's inference optimization library that can dramatically increase performance:

```python
# TensorRT Optimization Example
import rclpy
from rclpy.node import Node
import tensorrt as trt
import pycuda.driver as cuda
import pycuda.autoinit
import numpy as np
import cv2
from sensor_msgs.msg import Image
from cv_bridge import CvBridge
from std_msgs.msg import Float32

class TensorRTAccelerator(Node):
    def __init__(self):
        super().__init__('tensorrt_accelerator')
        
        self.subscription = self.create_subscription(
            Image,
            '/camera/image_raw',
            self.tensorrt_inference,
            10)
        
        self.result_publisher = self.create_publisher(Float32, '/inference_time', 10)
        self.cv_bridge = CvBridge()
        
        # Initialize TensorRT engine
        self.trt_engine = self.load_tensorrt_engine()
        
        # Initialize CUDA streams for asynchronous processing
        self.cuda_stream = cuda.Stream()
        
        self.get_logger().info('TensorRT accelerator initialized')

    def load_tensorrt_engine(self):
        """
        Load a pre-built TensorRT engine
        In practice, you would build the engine from an ONNX model first
        """
        # TRT_LOGGER is required to load the engine
        trt_logger = trt.Logger(trt.Logger.WARNING)
        
        try:
            # Load engine from file (would be pre-built)
            with open('model.plan', 'rb') as f:
                engine_data = f.read()
            runtime = trt.Runtime(trt_logger)
            engine = runtime.deserialize_cuda_engine(engine_data)
            self.get_logger().info('TensorRT engine loaded successfully')
            return engine
        except FileNotFoundError:
            self.get_logger().warn('TensorRT engine file not found. Using simulation.')
            return None

    def tensorrt_inference(self, msg):
        if self.trt_engine is None:
            # Simulate inference if engine not available
            self.get_logger().warn('Running in simulation mode (no engine)')
            result = 0.05  # Simulated inference time (50ms)
        else:
            # Convert ROS image to suitable format
            cv_image = self.cv_bridge.imgmsg_to_cv2(msg, desired_encoding='rgb8')
            
            # Resize image to model input dimensions
            input_height, input_width = 224, 224  # Example model input size
            resized_image = cv2.resize(cv_image, (input_width, input_height))
            
            # Normalize image (example normalization)
            normalized_image = (resized_image.astype(np.float32) / 255.0 - 0.5) / 0.5
            input_tensor = np.transpose(normalized_image, (2, 0, 1))  # CHW format
            input_tensor = np.expand_dims(input_tensor, axis=0)  # Add batch dimension
            
            # Perform inference
            start_time = self.get_clock().now()
            result = self.perform_tensorrt_inference(input_tensor)
            end_time = self.get_clock().now()
            
            inference_time = (end_time.nanoseconds - start_time.nanoseconds) / 1e9
            
        # Publish inference time
        time_msg = Float32()
        time_msg.data = inference_time
        self.result_publisher.publish(time_msg)

    def perform_tensorrt_inference(self, input_tensor):
        # Allocate device memory
        inputs, outputs, bindings, stream = [], [], [], self.cuda_stream
        
        for idx in range(self.trt_engine.num_bindings):
            binding_name = self.trt_engine.get_binding_name(idx)
            dtype = trt.nptype(self.trt_engine.get_binding_dtype(idx))
            shape = tuple(self.trt_engine.get_binding_shape(idx))
            size = np.prod(shape) * dtype.itemsize  # in bytes
            
            host_mem = cuda.pagelocked_empty(size, dtype)
            device_mem = cuda.mem_alloc(size)
            
            bindings.append(int(device_mem))
            
            if self.trt_engine.binding_is_input(idx):
                inputs.append({'host': host_mem, 'device': device_mem})
            else:
                outputs.append({'host': host_mem, 'device': device_mem})
        
        # Copy input data to device
        np.copyto(inputs[0]['host'], input_tensor.ravel())
        cuda.memcpy_htod_async(inputs[0]['device'], inputs[0]['host'], stream)
        
        # Run inference
        context = self.trt_engine.create_execution_context()
        context.execute_async_v2(bindings=bindings, stream_handle=stream.handle)
        
        # Copy output data back to host
        cuda.memcpy_dtoh_async(outputs[0]['host'], outputs[0]['device'], stream)
        stream.synchronize()
        
        # Process outputs
        output_data = outputs[0]['host'].reshape(output_shape)  # Define output_shape as needed
        
        return output_data

def main(args=None):
    rclpy.init(args=args)
    node = TensorRTAccelerator()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down TensorRT accelerator')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Quality of Service (QoS) Settings for Perception

When dealing with perception data in real-time applications, appropriate QoS settings are crucial:

```python
# Perception QoS Configuration
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, CameraInfo
from rclpy.qos import QoSProfile, QoSReliabilityPolicy, QoSHistoryPolicy, QoSDurabilityPolicy
from cv_bridge import CvBridge
import cv2

class PerceptualNode(Node):
    def __init__(self):
        super().__init__('perceptual_node')
        
        # Define QoS profiles for different types of data
        # Sensor data: Best effort with small history (can drop frames if overloaded)
        sensor_qos = QoSProfile(
            depth=5,
            reliability=QoSReliabilityPolicy.BEST_EFFORT,
            history=QoSHistoryPolicy.KEEP_LAST,
        )
        
        # Processed results: Reliable with medium history
        results_qos = QoSProfile(
            depth=10,
            reliability=QoSReliabilityPolicy.RELIABLE,
            history=QoSHistoryPolicy.KEEP_LAST,
        )
        
        # Camera image subscription with appropriate QoS
        self.image_sub = self.create_subscription(
            Image, 
            '/camera/image_raw', 
            self.image_callback, 
            sensor_qos)
        
        # Camera info subscription (needed for rectification)
        self.info_sub = self.create_subscription(
            CameraInfo,
            '/camera/camera_info',
            self.camera_info_callback,
            sensor_qos)
        
        # Results publisher
        self.results_pub = self.create_publisher(
            DetectionArray,
            '/processed_detections',
            results_qos)
        
        self.cv_bridge = CvBridge()
        self.camera_info = None
        
        self.get_logger().info('Perceptual node initialized with optimized QoS settings')

    def image_callback(self, msg):
        if self.camera_info is None:
            self.get_logger().debug('Waiting for camera info...')
            return
            
        # Process image using camera info for rectification
        cv_image = self.cv_bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')
        
        # Perform perception task
        results = self.perform_perception(cv_image, self.camera_info)
        
        # Publish results with reliable QoS
        self.results_pub.publish(results)

    def camera_info_callback(self, msg):
        self.camera_info = msg

    def perform_perception(self, image, camera_info):
        # Implementation of perception algorithm
        # Using camera info for accurate 3D reconstruction
        pass

def main(args=None):
    rclpy.init(args=args)
    node = PerceptualNode()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down perceptual node')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Troubleshooting Common Perception Issues

### GPU Memory Issues

One common issue is running out of GPU memory when processing high-resolution images:

```python
# GPU Memory Monitoring Node
import rclpy
from rclpy.node import Node
import pynvml
import time
from std_msgs.msg import Float32

class GPUMonitor(Node):
    def __init__(self):
        super().__init__('gpu_monitor')
        
        # Initialize NVML for GPU monitoring
        try:
            pynvml.nvmlInit()
            self.gpu_handle = pynvml.nvmlDeviceGetHandleByIndex(0)  # GPU 0
            self.get_logger().info('NVML initialized successfully')
        except pynvml.NVMLError:
            self.get_logger().error('Failed to initialize NVML. GPU monitoring unavailable.')
            self.gpu_handle = None
        
        # Publisher for GPU memory usage
        self.memory_pub = self.create_publisher(Float32, '/gpu_memory_percent', 10)
        
        # Timer to periodically check GPU memory
        self.timer = self.create_timer(1.0, self.check_gpu_memory)
    
    def check_gpu_memory(self):
        if self.gpu_handle is None:
            return
            
        try:
            # Get GPU memory info
            mem_info = pynvml.nvmlDeviceGetMemoryInfo(self.gpu_handle)
            memory_percent = (mem_info.used / mem_info.total) * 100
            
            # Publish memory percentage
            msg = Float32()
            msg.data = memory_percent
            self.memory_pub.publish(msg)
            
            # Warn if memory usage is high
            if memory_percent > 85.0:
                self.get_logger().warn(f'GPU memory usage is high: {memory_percent:.1f}%')
            elif memory_percent > 95.0:
                self.get_logger().error(f'CRITICAL GPU memory usage: {memory_percent:.1f}%')
                
        except pynvml.NVMLError as e:
            self.get_logger().error(f'Error getting GPU memory info: {e}')

def main(args=None):
    rclpy.init(args=args)
    node = GPUMonitor()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down GPU monitor')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Practice Exercise

Create a GPU-accelerated perception pipeline that:

1. Subscribes to camera data with appropriate QoS settings
2. Performs object detection using a TensorRT-optimized model
3. Filters detections based on confidence threshold
4. Publishes annotated images with detection bounding boxes
5. Monitors GPU memory usage

Try implementing this exercise by adapting the code examples provided in this chapter. Remember to consider:
- Memory management for real-time applications
- Efficient CUDA memory transfers
- Appropriate QoS policies for sensor data vs. processed results
- Error handling for GPU-unavailable scenarios

## Summary

This chapter covered Isaac ROS GEMs (GPU Embedded Modules) which provide hardware-accelerated perception capabilities. We explored specific packages for tasks like AprilTag detection, stereo processing, and general DNN inference. We also discussed memory management, QoS settings, and troubleshooting techniques essential for effective deployment of perception pipelines. In the next chapter, we'll explore how to integrate foundation models (large language models, vision-language models) for high-level robot control and reasoning.