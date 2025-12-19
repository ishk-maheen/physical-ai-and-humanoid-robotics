---
sidebar_position: 1
---

# ROS 2 Architecture and Fundamentals

## Introduction to ROS 2

Robot Operating System 2 (ROS 2) is a flexible framework for writing robot software. It's a collection of tools, libraries, and conventions that aim to simplify the task of creating complex and robust robot behavior across a wide variety of robot platforms.

ROS 2 is designed to be the successor to ROS 1, addressing many of the limitations of the original system, particularly in areas of:

- Real-time support
- Multi-robot systems
- Commercial product support
- Deterministic behavior
- Security

## Core Architecture Components

ROS 2 uses a distributed architecture where multiple processes (potentially on different machines) can communicate with each other. The main architectural components include:

### Nodes

A node is an executable that uses ROS 2 to communicate with other nodes. Nodes are fundamental units of computation in ROS 2, and they provide a way to organize your robot's functionality into separate processes. 

Key characteristics of nodes:
- Each node runs in its own process
- Nodes can be written in different programming languages (C++, Python, etc.)
- Nodes communicate with each other through topics, services, and actions
- Each node must have a unique name within a ROS 2 domain

Here's a simple example of a ROS 2 node in Python:

```python
import rclpy
from rclpy.node import Node

class MinimalNode(Node):
    def __init__(self):
        super().__init__('minimal_node')
        self.get_logger().info('Minimal node created')

def main(args=None):
    rclpy.init(args=args)
    node = MinimalNode()
    
    # Do something useful here
    node.get_logger().info('Node is running...')
    
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

And the equivalent in C++:

```cpp
#include <rclcpp/rclcpp.hpp>

class MinimalNode : public rclcpp::Node
{
public:
    MinimalNode() : Node("minimal_node")
    {
        RCLCPP_INFO(this->get_logger(), "Minimal node created");
    }
};

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);
    auto node = std::make_shared<MinimalNode>();
    
    RCLCPP_INFO(node->get_logger(), "Node is running...");
    
    rclcpp::spin(node);
    rclcpp::shutdown();
    return 0;
}
```

### Packages

Packages are the fundamental unit for organizing software in ROS 2. A package contains:

- Source code (libraries, executables)
- Configuration files
- Launch files
- Documentation
- Dependencies

A package can contain multiple nodes, libraries, and other resources. The package manifest file (package.xml) defines information about the package and its dependencies.

### Topic Communication

ROS 2 uses a publish-subscribe messaging model called topics for asynchronous communication between nodes. Key aspects of topic communication include:

- **Publishers**: Nodes that send data to a topic
- **Subscribers**: Nodes that receive data from a topic
- **Messages**: The data structure exchanged between nodes

### Services

Services provide synchronous request-response communication between nodes. Key aspects of services include:

- **Service Server**: Node that provides the service
- **Service Client**: Node that uses the service
- **Requests/Responses**: Synchronous communication pattern

### Actions

Actions provide a way for ROS 2 nodes to communicate long-running tasks with status, feedback, and result. Key aspects of actions include:

- **Action Server**: Node that executes long-running tasks
- **Action Client**: Node that requests long-running tasks
- **Goals**: Requests sent from client to server
- **Feedback**: Intermediate results sent during execution
- **Result**: Final outcome of the action

## Execution Model

ROS 2 uses a client library implementation where nodes link against a client library implementation. The most common implementations are:

- **rclcpp**: For C++ nodes
- **rclpy**: For Python nodes

Both implementations provide the same API, abstracting the underlying middleware.

The execution model in ROS 2 is designed to be flexible, allowing nodes to be:

- Single-threaded or multi-threaded
- Running on the same machine or distributed across multiple machines
- Communicating through various middleware implementations (DDS)

## Quality of Service (QoS) Settings

QoS settings define how data is delivered between publishers and subscribers. These settings include:

- **Reliability**: Whether data is guaranteed to be delivered
- **Durability**: Whether late-joining subscribers get old data
- **History**: How much data to keep for late-joining subscribers
- **Deadline**: The maximum time between data samples
- **Liveliness**: How to ensure publishers are alive

## Practical Exercise

Create your first ROS 2 node by following these steps:

1. Create a new package for your exercises:
   ```bash
   ros2 pkg create --build-type ament_python my_first_ros2_package
   ```

2. Create a Python file in `my_first_ros2_package/my_first_ros2_package/simple_node.py`:
   ```python
   import rclpy
   from rclpy.node import Node
   
   class SimpleNode(Node):
       def __init__(self):
           super().__init__('simple_node')
           self.get_logger().info('Simple node initialized')
           self.counter = 0
           self.timer = self.create_timer(1.0, self.timer_callback)
           
       def timer_callback(self):
           self.get_logger().info(f'Counter: {self.counter}')
           self.counter += 1
   
   def main(args=None):
       rclpy.init(args=args)
       node = SimpleNode()
       rclpy.spin(node)
       node.destroy_node()
       rclpy.shutdown()
   
   if __name__ == '__main__':
       main()
   ```

3. Update the package's setup.py file to include the executable

4. Build and run your node:
   ```bash
   colcon build
   source install/setup.bash
   ros2 run my_first_ros2_package simple_node
   ```

## Summary

In this chapter, we've covered the fundamental architecture of ROS 2, including nodes, packages, and the execution model. Understanding these concepts is crucial for developing more complex ROS 2 applications. In the next chapter, we'll explore the different communication patterns in detail.