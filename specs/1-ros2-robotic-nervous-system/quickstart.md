# Quick Start Guide: Module 1 - The Robotic Nervous System (ROS 2)

## Prerequisites

Before starting this module, ensure you have:
- A computer running Ubuntu 22.04 LTS
- ROS 2 Humble Hawksbill installed
- Basic knowledge of either Python or C++
- Familiarity with the Linux command line

## Setup Environment

1. Install ROS 2 Humble Hawksbill following the official installation guide
2. Source the ROS 2 environment:
   ```bash
   source /opt/ros/humble/setup.bash
   ```
3. Create a new workspace directory:
   ```bash
   mkdir -p ~/ros2_workspace/src
   cd ~/ros2_workspace
   ```
4. Create the colcon workspace:
   ```bash
   colcon build
   source install/setup.bash
   ```

## Hello World Node

Create a simple publisher node to test your setup:

1. Navigate to your workspace source directory:
   ```bash
   cd ~/ros2_workspace/src
   ```

2. Create a new package:
   ```bash
   ros2 pkg create --build-type ament_python hello_world_py
   ```

3. Create a publisher node in `hello_world_py/hello_world_py/publisher_member_function.py`:
   ```python
   import rclpy
   from rclpy.node import Node
   from std_msgs.msg import String

   class MinimalPublisher(Node):
       def __init__(self):
           super().__init__('minimal_publisher')
           self.publisher_ = self.create_publisher(String, 'topic', 10)
           timer_period = 0.5  # seconds
           self.timer = self.create_timer(timer_period, self.timer_callback)
           self.i = 0

       def timer_callback(self):
           msg = String()
           msg.data = f'Hello World: {self.i}'
           self.publisher_.publish(msg)
           self.get_logger().info(f'Publishing: "{msg.data}"')
           self.i += 1

   def main(args=None):
       rclpy.init(args=args)
       minimal_publisher = MinimalPublisher()
       rclpy.spin(minimal_publisher)
       minimal_publisher.destroy_node()
       rclpy.shutdown()

   if __name__ == '__main__':
       main()
   ```

4. Run the publisher:
   ```bash
   ros2 run hello_world_py publisher_member_function
   ```

5. In another terminal, listen to the topic:
   ```bash
   ros2 topic echo /topic std_msgs/msg/String
   ```

## Next Steps

After completing this quick start:
- Review Chapter 1 to understand ROS 2 architecture fundamentals
- Proceed to Chapter 2 to explore communication patterns
- Practice with the hands-on exercises in each chapter