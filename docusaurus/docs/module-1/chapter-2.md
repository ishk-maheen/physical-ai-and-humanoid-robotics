---
sidebar_position: 2
---

# Communication Patterns - Topics, Services, and Actions

## Introduction to ROS 2 Communication

In ROS 2, nodes communicate with each other through a variety of mechanisms. Understanding these communication patterns is crucial for designing effective robotic systems. This chapter covers the three primary communication patterns: Topics, Services, and Actions.

## Topics - Publisher/Subscriber Pattern

Topics in ROS 2 implement a publish-subscribe communication pattern that allows for asynchronous, one-way communication between nodes.

### Key Concepts

- **Publishers**: Nodes that send data to a topic
- **Subscribers**: Nodes that receive data from a topic
- **Messages**: Data structures sent between nodes
- **Asynchronous**: Publishers and subscribers don't need to be active at the same time

### Quality of Service (QoS) Settings

Topics in ROS 2 support Quality of Service (QoS) settings that define how messages are delivered:

- **Reliability**: `RELIABLE` (guaranteed delivery) or `BEST_EFFORT` (no guarantee)
- **Durability**: `TRANSIENT_LOCAL` (new subscribers get old data) or `VOLATILE` (new subscribers don't get old data)
- **History**: `KEEP_ALL` (keep all messages) or `KEEP_LAST` (keep only the last N messages)

### Publisher Example (Python)

```python
import rclpy
from rclpy.node import Node
from std_msgs.msg import String

class Talker(Node):
    def __init__(self):
        super().__init__('talker')
        self.publisher = self.create_publisher(String, 'topic', 10)
        timer_period = 0.5  # seconds
        self.timer = self.create_timer(timer_period, self.timer_callback)
        self.i = 0

    def timer_callback(self):
        msg = String()
        msg.data = f'Hello World: {self.i}'
        self.publisher.publish(msg)
        self.get_logger().info(f'Publishing: "{msg.data}"')
        self.i += 1

def main(args=None):
    rclpy.init(args=args)
    talker = Talker()
    rclpy.spin(talker)
    talker.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

### Subscriber Example (Python)

```python
import rclpy
from rclpy.node import Node
from std_msgs.msg import String

class Listener(Node):
    def __init__(self):
        super().__init__('listener')
        self.subscription = self.create_subscription(
            String,
            'topic',
            self.listener_callback,
            10)
        self.subscription  # prevent unused variable warning

    def listener_callback(self, msg):
        self.get_logger().info(f'I heard: "{msg.data}"')

def main(args=None):
    rclpy.init(args=args)
    listener = Listener()
    rclpy.spin(listener)
    listener.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

### Publisher Example (C++)

```cpp
#include <rclcpp/rclcpp.hpp>
#include <std_msgs/msg/string.hpp>

using namespace std::chrono_literals;

class MinimalPublisher : public rclcpp::Node
{
public:
    MinimalPublisher()
    : Node("minimal_publisher"), count_(0)
    {
        publisher_ = this->create_publisher<std_msgs::msg::String>("topic", 10);
        timer_ = this->create_wall_timer(
            500ms, std::bind(&MinimalPublisher::timer_callback, this));
    }

private:
    void timer_callback()
    {
        auto message = std_msgs::msg::String();
        message.data = "Hello World: " + std::to_string(count_++);
        RCLCPP_INFO(this->get_logger(), "Publishing: '%s'", message.data.c_str());
        publisher_->publish(message);
    }
    rclcpp::TimerBase::SharedPtr timer_;
    rclcpp::Publisher<std_msgs::msg::String>::SharedPtr publisher_;
    size_t count_;
};

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::spin(std::make_shared<MinimalPublisher>());
    rclcpp::shutdown();
    return 0;
}
```

### Subscriber Example (C++)

```cpp
#include <rclcpp/rclcpp.hpp>
#include <std_msgs/msg/string.hpp>

class MinimalSubscriber : public rclcpp::Node
{
public:
    MinimalSubscriber()
    : Node("minimal_subscriber")
    {
        subscription_ = this->create_subscription<std_msgs::msg::String>(
            "topic", 10,
            [this](const std_msgs::msg::String::SharedPtr msg) {
                RCLCPP_INFO(this->get_logger(), "I heard: '%s'", msg->data.c_str());
            });
    }

private:
    rclcpp::Subscription<std_msgs::msg::String>::SharedPtr subscription_;
};

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::spin(std::make_shared<MinimalSubscriber>());
    rclcpp::shutdown();
    return 0;
}
```

## Services - Request/Response Pattern

Services implement a request-response communication pattern that allows for synchronous, two-way communication between nodes.

### Key Concepts

- **Service Server**: Node that provides a service
- **Service Client**: Node that requests a service
- **Synchronous**: Client waits for server response
- **Request/Response**: Specific message types defined for each service

### Creating a Custom Service

First, define a service file (example_interfaces/srv/AddTwoInts.srv):

```
int64 a
int64 b
---
int64 sum
```

### Service Server Example (Python)

```python
from example_interfaces.srv import AddTwoInts
import rclpy
from rclpy.node import Node

class MinimalService(Node):
    def __init__(self):
        super().__init__('minimal_service')
        self.srv = self.create_service(AddTwoInts, 'add_two_ints', self.add_two_ints_callback)

    def add_two_ints_callback(self, request, response):
        response.sum = request.a + request.b
        self.get_logger().info(f'Returning {request.a} + {request.b} = {response.sum}')
        return response

def main(args=None):
    rclpy.init(args=args)
    minimal_service = MinimalService()
    rclpy.spin(minimal_service)
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

### Service Client Example (Python)

```python
from example_interfaces.srv import AddTwoInts
import rclpy
from rclpy.node import Node

class MinimalClientAsync(Node):
    def __init__(self):
        super().__init__('minimal_client_async')
        self.cli = self.create_client(AddTwoInts, 'add_two_ints')
        while not self.cli.wait_for_service(timeout_sec=1.0):
            self.get_logger().info('Service not available, waiting again...')
        self.req = AddTwoInts.Request()

    def send_request(self, a, b):
        self.req.a = a
        self.req.b = b
        self.future = self.cli.call_async(self.req)
        rclpy.spin_until_future_complete(self, self.future)
        return self.future.result()

def main():
    rclpy.init()
    minimal_client = MinimalClientAsync()
    response = minimal_client.send_request(1, 2)
    minimal_client.get_logger().info(f'Result of add_two_ints: {response.sum}')
    minimal_client.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Actions - Long-Running Tasks with Feedback

Actions provide a communication pattern for long-running tasks that require feedback during execution and a final result.

### Key Concepts

- **Goal**: Request sent to start an action
- **Feedback**: Information sent during action execution
- **Result**: Final outcome of the action
- **Cancel**: Mechanism to cancel running actions

### Action Example (Python)

```python
import rclpy
from rclpy.action import ActionServer
from rclpy.node import Node
from example_interfaces.action import Fibonacci  # Standard action example

class FibonacciActionServer(Node):
    def __init__(self):
        super().__init__('fibonacci_action_server')
        self._action_server = ActionServer(
            self,
            Fibonacci,
            'fibonacci',
            self.execute_callback)

    def execute_callback(self, goal_handle):
        self.get_logger().info('Executing goal...')
        
        feedback_msg = Fibonacci.Feedback()
        feedback_msg.sequence = [0, 1]
        
        for i in range(1, goal_handle.request.order):
            if goal_handle.is_cancel_requested:
                goal_handle.canceled()
                self.get_logger().info('Goal canceled')
                return Fibonacci.Result()

            feedback_msg.sequence.append(
                feedback_msg.sequence[i] + feedback_msg.sequence[i-1])
            
            goal_handle.publish_feedback(feedback_msg)
            self.get_logger().info(f'Feedback: {feedback_msg.sequence}')
        
        goal_handle.succeed()
        result = Fibonacci.Result()
        result.sequence = feedback_msg.sequence
        self.get_logger().info(f'Result: {result.sequence}')
        
        return result

def main(args=None):
    rclpy.init(args=args)
    fibonacci_action_server = FibonacciActionServer()
    rclpy.spin(fibonacci_action_server)
    fibonacci_action_server.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Comparing Communication Patterns

| Pattern | Use Case | Synchronization | Data Direction | QoS Support |
|---------|----------|-----------------|----------------|-------------|
| Topics | Sensors, status updates | Asynchronous | One-way | Yes |
| Services | Computations, queries | Synchronous | Request/Response | No |
| Actions | Long-running tasks | Asynchronous | Goal/Feedback/Result | No |

## Practical Exercise

Create a simple publisher/subscriber pair:

1. Write a node that publishes messages containing the current time at 1 Hz
2. Write a subscriber that listens to this topic and prints how much time has passed since the last message
3. Use appropriate QoS settings for real-time applications

```python
# Publisher: time_publisher.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String
from datetime import datetime

class TimePublisher(Node):
    def __init__(self):
        super().__init__('time_publisher')
        self.publisher = self.create_publisher(String, 'time_topic', 10)
        timer_period = 1.0  # seconds
        self.timer = self.create_timer(timer_period, self.timer_callback)

    def timer_callback(self):
        msg = String()
        msg.data = datetime.now().isoformat()
        self.publisher.publish(msg)
        self.get_logger().info(f'Published time: {msg.data}')

# Subscriber: time_subscriber.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String
from datetime import datetime

class TimeSubscriber(Node):
    def __init__(self):
        super().__init__('time_subscriber')
        self.subscription = self.create_subscription(
            String,
            'time_topic',
            self.listener_callback,
            10)
        self.last_time = None
        self.subscription  # prevent unused variable warning

    def listener_callback(self, msg):
        current_time = datetime.fromisoformat(msg.data)
        if self.last_time is not None:
            time_diff = current_time - self.last_time
            self.get_logger().info(f'Time difference: {time_diff.total_seconds()} seconds')
        self.last_time = current_time

def main(args=None):
    rclpy.init(args=args)
    
    # Create both nodes
    publisher_node = TimePublisher()
    subscriber_node = TimeSubscriber()
    
    # Use MultiThreadedExecutor to run both nodes
    executor = rclpy.executors.MultiThreadedExecutor()
    executor.add_node(publisher_node)
    executor.add_node(subscriber_node)
    
    try:
        executor.spin()
    finally:
        publisher_node.destroy_node()
        subscriber_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Summary

This chapter covered the three main communication patterns in ROS 2: Topics for asynchronous communication, Services for request-response patterns, and Actions for long-running tasks with feedback. Understanding when to use each pattern is key to designing effective robotic systems. In the next chapter, we'll explore hardware abstraction layers.