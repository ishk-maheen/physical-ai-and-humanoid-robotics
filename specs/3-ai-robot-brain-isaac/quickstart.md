# Quick Start Guide: Module 3 - The AI-Robot Brain (NVIDIA Isaac™)

## Prerequisites

Before starting this module, ensure you have:

- Completed Module 1 (ROS 2 fundamentals) and Module 2 (Simulation)
- A computer with NVIDIA RTX GPU (recommended: RTX 3080 or higher)
- Ubuntu 22.04 LTS installed
- NVIDIA GPU drivers (version 520 or higher)
- CUDA Toolkit 11.8 or higher
- Isaac Sim installed (follow official installation guide)
- Isaac ROS package installed
- Basic understanding of deep learning concepts
- Python 3.8+ and pip environment

## Setup Environment

1. Verify NVIDIA GPU and driver:
   ```bash
   nvidia-smi
   ```

2. Verify CUDA installation:
   ```bash
   nvcc --version
   ```

3. Install Isaac Sim (if not already done):
   - Download Isaac Sim from NVIDIA Developer website
   - Follow installation instructions for your platform

4. Install Isaac ROS packages:
   ```bash
   sudo apt update
   sudo apt install nvidia-isaac-ros-common
   ```

## Hello AI-Robot Example

Create a simple perception pipeline to test your setup:

1. Navigate to Isaac Sim directory:
   ```bash
   cd ~/isaac-sim/kit
   ```

2. Launch Isaac Sim:
   ```bash
   ./isaac-sim.sh
   ```

3. Create a simple scene with a camera and cube:
   - In Isaac Sim viewport, create a new stage
   - Add a cube primitive to the scene
   - Add a camera rig facing the cube
   - Configure the camera with RGB and depth sensors

4. Test perception pipeline:
   ```python
   # example_perception_pipeline.py
   import cv2
   import numpy as np
   import rospy
   from sensor_msgs.msg import Image
   from cv_bridge import CvBridge

   class PerceptionPipeline:
       def __init__(self):
           rospy.init_node('perception_pipeline', anonymous=True)
           self.bridge = CvBridge()
           
           # Subscribe to camera feed
           self.image_sub = rospy.Subscriber('/camera/rgb/image_raw', Image, self.process_image)
           
       def process_image(self, data):
           # Convert ROS image to OpenCV format
           cv_image = self.bridge.imgmsg_to_cv2(data, "bgr8")
           
           # Simple object detection example - detect red objects
           hsv = cv2.cvtColor(cv_image, cv2.COLOR_BGR2HSV)
           lower_red = np.array([0, 50, 50])
           upper_red = np.array([10, 255, 255])
           mask = cv2.inRange(hsv, lower_red, upper_red)
           
           # Find contours
           contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
           
           # Draw bounding boxes around detected objects
           for contour in contours:
               if cv2.contourArea(contour) > 100:  # Filter small contours
                   x, y, w, h = cv2.boundingRect(contour)
                   cv2.rectangle(cv_image, (x, y), (x+w, y+h), (0, 255, 0), 2)
           
           # Display result
           cv2.imshow('Perception Pipeline Result', cv_image)
           cv2.waitKey(1)

       def run(self):
           rospy.spin()

   if __name__ == '__main__':
       pipeline = PerceptionPipeline()
       pipeline.run()
   ```

5. Run the perception pipeline:
   ```bash
   ros2 run your_package example_perception_pipeline.py
   ```

## Isaac ROS GEM Test

Test a basic Isaac ROS GEM:

1. Create a simple Isaac ROS perception node:
   ```bash
   mkdir -p ~/isaac_ros_ws/src
   cd ~/isaac_ros_ws
   colcon build
   source install/setup.bash
   ```

2. Try a sample Isaac ROS GEM (e.g., AprilTag detection):
   ```bash
   ros2 launch isaac_ros_apriltag_detection apriltag_pipeline_launch.py
   ```

## NVIDIA Jetson Deployment Test

For deployment testing, try this simple model:

1. Install TensorRT (if not already installed):
   ```bash
   sudo apt install tensorrt
   ```

2. Create a simple TensorRT optimization test:
   ```python
   import tensorrt as trt
   import numpy as np

   def test_tensorrt_setup():
       # Create logger
       logger = trt.Logger(trt.Logger.WARNING)
       
       # Create builder
       builder = trt.Builder(logger)
       config = builder.create_builder_config()
       
       # Create network
       network = builder.create_network(1 << int(trt.NetworkDefinitionCreationFlag.EXPLICIT_BATCH))
       
       print("TensorRT setup verified successfully")
       return True

   if __name__ == "__main__":
       test_tensorrt_setup()
   ```

## Next Steps

After completing this quick start:
- Review Chapter 1 to understand the NVIDIA Isaac ecosystem fundamentals
- Proceed to Chapter 2 to create your first AI-ready simulation environment
- Practice with the hands-on exercises in each chapter
- Explore Isaac Sim's capabilities for photorealistic environment creation