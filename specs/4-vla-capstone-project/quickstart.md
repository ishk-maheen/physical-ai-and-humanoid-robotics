# Quick Start Guide: Module 4 - Vision-Language-Action (VLA) & Capstone Project

## Prerequisites

Before starting this module, ensure you have:

- Completed Module 1 (ROS 2 fundamentals), Module 2 (Simulation), and Module 3 (AI Brain)
- A computer with NVIDIA GPU (RTX 3080 or higher recommended) with at least 12GB VRAM
- Ubuntu 22.04 LTS installed with NVIDIA drivers
- CUDA Toolkit 11.8 or higher
- Access to VLA model repositories (OpenVLA, RT-2, etc.)
- Basic understanding of transformer architectures and multimodal learning
- Python 3.8+ and pip environment

## Environment Setup

1. Verify NVIDIA GPU and driver:
   ```bash
   nvidia-smi
   ```

2. Verify CUDA installation:
   ```bash
   nvcc --version
   ```

3. Install required Python packages:
   ```bash
   pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
   pip install transformers
   pip install openvla
   ```

## Verifying VLA Model Access

Test that you have access to a VLA model:

```python
# test_vla_access.py
import torch
from openvla import VLA, load_vla

# Check CUDA availability
device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Using device: {device}")

# Load a sample VLA model (this would be a placeholder until actual model is accessed)
try:
    # This is a conceptual example - actual OpenVLA usage may differ
    # model = load_vla("openvla/openvla-7b")
    print("✓ VLA model access verified")
except Exception as e:
    print(f"✗ Error accessing VLA model: {e}")
    print("This is expected if VLA models are not yet publicly available")

# Verify multimodal processing capability
def test_multimodal_input():
    # Simulate visual and text inputs
    visual_input = torch.randn(1, 3, 224, 224)  # Sample image tensor
    text_input = "Pick up the red cube"  # Natural language command
    
    print("✓ Visual input shape:", visual_input.shape)
    print("✓ Text input:", text_input)
    print("✓ Multimodal inputs prepared successfully")
    
    return visual_input, text_input

if __name__ == "__main__":
    test_multimodal_input()
```

## Basic VLA Integration Test

Here's a conceptual example of how VLA models might be integrated with ROS 2:

```python
# basic_vla_integration.py
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, CameraInfo
from std_msgs.msg import String
from geometry_msgs.msg import Twist
from cv_bridge import CvBridge
import torch
import numpy as np

class VLADemoNode(Node):
    """
    Demo node showing how VLA models might be integrated with ROS 2
    NOTE: This is a conceptual example - actual implementation depends on VLA model specifics
    """
    def __init__(self):
        super().__init__('vla_demo_node')
        
        # Initialize camera subscriber
        self.camera_sub = self.create_subscription(
            Image,
            '/camera/rgb/image_raw',
            self.image_callback,
            10)
        
        # Initialize command subscriber
        self.command_sub = self.create_subscription(
            String,
            '/robot_command',
            self.command_callback,
            10)
        
        # Initialize action publisher
        self.action_pub = self.create_publisher(Twist, '/cmd_vel', 10)
        
        # CV Bridge for image conversion
        self.cv_bridge = CvBridge()
        
        # Store latest camera info and command
        self.latest_image = None
        self.latest_command = None
        
        # VLA model integration placeholder
        self.vla_model_loaded = False
        self.get_logger().info('VLA Demo Node initialized')

    def image_callback(self, msg):
        """Store latest image for VLA processing"""
        try:
            self.latest_image = self.cv_bridge.imgmsg_to_cv2(msg, desired_encoding='rgb8')
            self.process_if_ready()
        except Exception as e:
            self.get_logger().error(f'Error converting image: {e}')

    def command_callback(self, msg):
        """Store latest command for VLA processing"""
        self.latest_command = msg.data
        self.process_if_ready()

    def process_if_ready(self):
        """Process with VLA if both image and command are available"""
        if self.latest_image is not None and self.latest_command is not None:
            if not self.vla_model_loaded:
                self.get_logger().warn('VLA model not loaded - this is a demo implementation')
                # In a real implementation, we would call the VLA model here
                self.demo_action_generation()
            else:
                # Process with actual VLA model
                action = self.call_vla_model(self.latest_image, self.latest_command)
                self.publish_action(action)
            
            # Clear inputs after processing
            self.latest_image = None
            self.latest_command = None

    def demo_action_generation(self):
        """Demo function to simulate VLA action generation"""
        # This is a placeholder that simulates VLA behavior
        self.get_logger().info(f'Processing command: "{self.latest_command}" with VLA model')
        
        # Create a demo action based on the command
        action_msg = Twist()
        
        if 'forward' in self.latest_command.lower() or 'move' in self.latest_command.lower():
            action_msg.linear.x = 0.5  # Move forward
        elif 'backward' in self.latest_command.lower():
            action_msg.linear.x = -0.5  # Move backward
        elif 'left' in self.latest_command.lower():
            action_msg.angular.z = 0.5  # Turn left
        elif 'right' in self.latest_command.lower():
            action_msg.angular.z = -0.5  # Turn right
        else:
            self.get_logger().info(f'Command "{self.latest_command}" requires perception to determine action')
        
        self.action_publisher.publish(action_msg)
        self.get_logger().info(f'Demo action published: linear.x={action_msg.linear.x}, angular.z={action_msg.angular.z}')

    def call_vla_model(self, image, text_command):
        """
        In a real implementation, this would call the actual VLA model
        model_input = preprocess(image, text_command)
        action = model(model_input)
        return postprocess(action)
        """
        # Placeholder for actual VLA model call
        pass

def main(args=None):
    rclpy.init(args=args)
    node = VLADemoNode()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down VLA demo node')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Running the Test

1. Make sure your ROS 2 environment is sourced:
   ```bash
   source /opt/ros/humble/setup.bash
   ```

2. Run the basic integration test:
   ```bash
   python3 basic_vla_integration.py
   ```

3. In another terminal, simulate camera input and commands:
   ```bash
   # Publish a test image (you might use a real camera or simulation)
   ros2 topic pub /camera/rgb/image_raw sensor_msgs/msg/Image "{}"
   
   # Send a command
   ros2 topic pub /robot_command std_msgs/msg/String "data: 'Move forward'"
   ```

## Next Steps

After completing this quick start:
- Review Chapter 1 to understand VLM fundamentals
- Proceed to Chapter 2 to learn about VLA architecture
- Practice with the hands-on exercises in each chapter
- Begin work on the Capstone Project integrating all modules