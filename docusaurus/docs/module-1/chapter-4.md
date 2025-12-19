---
sidebar_position: 4
---

# Practical Node Development - Implementing Complete Node Examples

## Introduction to Practical Node Development

In this chapter, we'll move beyond the basics and develop complete, functional ROS 2 nodes for real-world robotic applications. We'll focus on creating nodes that handle sensor data and control actuators, implementing best practices for parameter management, logging, and debugging.

## Best Practices for Node Development

### Node Lifecycle Management

ROS 2 nodes should follow proper lifecycle management to ensure robust behavior in complex systems:

```cpp
// good_node_practices.cpp
#include <rclcpp/rclcpp.hpp>
#include <sensor_msgs/msg/laser_scan.hpp>
#include <geometry_msgs/msg/twist.hpp>

class RobotController : public rclcpp::Node
{
public:
    RobotController() : Node("robot_controller")
    {
        // Initialize parameters with default values
        this->declare_parameter("linear_speed", 0.5);
        this->declare_parameter("angular_speed", 1.0);
        this->declare_parameter("safety_distance", 0.5);
        
        // Initialize publishers and subscribers
        cmd_vel_publisher_ = this->create_publisher<geometry_msgs::msg::Twist>("cmd_vel", 10);
        laser_subscriber_ = this->create_subscription<sensor_msgs::msg::LaserScan>(
            "scan", 10,
            std::bind(&RobotController::laser_callback, this, std::placeholders::_1)
        );
        
        // Initialize timers
        control_timer_ = this->create_wall_timer(
            std::chrono::milliseconds(100),
            std::bind(&RobotController::control_loop, this)
        );
        
        RCLCPP_INFO(this->get_logger(), "Robot controller initialized");
    }

private:
    void laser_callback(const sensor_msgs::msg::LaserScan::SharedPtr msg)
    {
        // Process laser scan data
        if (!msg->ranges.empty()) {
            min_distance_ = *std::min_element(msg->ranges.begin(), msg->ranges.end());
        }
    }
    
    void control_loop()
    {
        // Get current parameters (values can be changed at runtime)
        double linear_speed = this->get_parameter("linear_speed").as_double();
        double angular_speed = this->get_parameter("angular_speed").as_double();
        double safety_distance = this->get_parameter("safety_distance").as_double();
        
        auto cmd_msg = geometry_msgs::msg::Twist();
        
        // Simple obstacle avoidance
        if (min_distance_ > safety_distance) {
            cmd_msg.linear.x = linear_speed;
            cmd_msg.angular.z = 0.0;
        } else {
            cmd_msg.linear.x = 0.0;
            cmd_msg.angular.z = angular_speed;
        }
        
        cmd_vel_publisher_->publish(cmd_msg);
    }
    
    rclcpp::Publisher<geometry_msgs::msg::Twist>::SharedPtr cmd_vel_publisher_;
    rclcpp::Subscription<sensor_msgs::msg::LaserScan>::SharedPtr laser_subscriber_;
    rclcpp::TimerBase::SharedPtr control_timer_;
    
    float min_distance_{std::numeric_limits<float>::infinity()};
};
```

### Parameter Management

Parameters allow nodes to be configured without recompilation:

```python
# parameter_example.py
import rclpy
from rclpy.node import Node
from rclpy.parameter import Parameter

class ParameterExampleNode(Node):
    def __init__(self):
        super().__init__('parameter_example_node')
        
        # Declare parameters with default values and descriptions
        self.declare_parameter('robot_name', 'turtlebot4')
        self.declare_parameter('max_velocity', 0.5)
        self.declare_parameter('control_frequency', 50)
        self.declare_parameter('sensors', ['imu', 'lidar', 'camera'])
        
        # Parameters can be set from launch files, command line, or parameter server
        self.robot_name = self.get_parameter('robot_name').value
        self.max_velocity = self.get_parameter('max_velocity').value
        self.control_frequency = self.get_parameter('control_frequency').value
        self.sensors = self.get_parameter('sensors').value
        
        self.get_logger().info(f'Node initialized for robot: {self.robot_name}')
        self.get_logger().info(f'Sensors: {", ".join(self.sensors)}')
        
        # Set up callback for parameter changes
        self.add_on_set_parameters_callback(self.parameter_callback)
        
        # Create timer with dynamic frequency
        self.timer = self.create_timer(1.0/self.control_frequency, self.timer_callback)
    
    def parameter_callback(self, params):
        """Callback for parameter changes"""
        for param in params:
            if param.name == 'control_frequency' and param.type_ == Parameter.Type.INTEGER:
                # Update timer with new frequency
                self.control_frequency = param.value
                self.timer = self.create_timer(1.0/self.control_frequency, self.timer_callback)
                self.get_logger().info(f'Updated control frequency to {self.control_frequency}Hz')
        return SetParametersResult(successful=True)
    
    def timer_callback(self):
        self.get_logger().info(f'Active at {self.control_frequency}Hz')

def main(args=None):
    rclpy.init(args=args)
    node = ParameterExampleNode()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down parameter example node...')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Sensor Node Implementation

Here's a complete example of a sensor node that processes data from a temperature and humidity sensor:

```python
# sensor_node.py
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Temperature, RelativeHumidity
from std_msgs.msg import Float32
import random
import time

class EnvironmentSensorNode(Node):
    def __init__(self):
        super().__init__('environment_sensor_node')
        
        # Declare parameters
        self.declare_parameter('sensor_name', 'env_sensor_1')
        self.declare_parameter('publish_rate', 1.0)
        self.declare_parameter('temperature_offset', 0.0)
        self.declare_parameter('humidity_offset', 0.0)
        
        # Get parameters
        self.sensor_name = self.get_parameter('sensor_name').value
        self.publish_rate = self.get_parameter('publish_rate').value
        self.temp_offset = self.get_parameter('temperature_offset').value
        self.humidity_offset = self.get_parameter('humidity_offset').value
        
        # Publishers
        self.temp_publisher = self.create_publisher(Temperature, 'temperature', 10)
        self.humidity_publisher = self.create_publisher(RelativeHumidity, 'humidity', 10)
        self.heat_index_publisher = self.create_publisher(Float32, 'heat_index', 10)
        
        # Create timer
        self.timer = self.create_timer(1.0/self.publish_rate, self.publish_sensor_data)
        
        # Initialize sensor simulation
        self.base_temp = 25.0  # Base temperature in Celsius
        self.base_humidity = 50.0  # Base humidity percentage
        
        self.get_logger().info(f'Environment sensor {self.sensor_name} initialized')
    
    def calculate_heat_index(self, temp_celsius, humidity_percent):
        """Calculate heat index from temperature and humidity"""
        # Convert to F for calculation (formula uses Fahrenheit)
        temp_f = (temp_celsius * 9/5) + 32
        
        # Rothfusz regression to calculate heat index
        hi = -42.379 + 2.04901523 * temp_f + 10.14333127 * humidity_percent - 0.22475541 * temp_f * humidity_percent
        hi += -0.00683783 * temp_f * temp_f - 0.05481717 * humidity_percent * humidity_percent
        hi += 0.00122874 * temp_f * temp_f * humidity_percent + 0.00085282 * temp_f * humidity_percent * humidity_percent
        hi += -0.00000199 * temp_f * temp_f * humidity_percent * humidity_percent
        
        # Convert back to Celsius
        return (hi - 32) * 5/9
    
    def publish_sensor_data(self):
        # Simulate sensor readings with noise
        current_temp = self.base_temp + self.temp_offset + random.uniform(-1.0, 1.0)
        current_humidity = max(0.0, min(100.0, self.base_humidity + self.humidity_offset + random.uniform(-5.0, 5.0)))
        
        # Create and publish temperature message
        temp_msg = Temperature()
        temp_msg.header.stamp = self.get_clock().now().to_msg()
        temp_msg.header.frame_id = self.sensor_name
        temp_msg.temperature = current_temp
        temp_msg.variance = 0.1  # Assume small variance
        self.temp_publisher.publish(temp_msg)
        
        # Create and publish humidity message
        humidity_msg = RelativeHumidity()
        humidity_msg.header.stamp = self.get_clock().now().to_msg()
        humidity_msg.header.frame_id = self.sensor_name
        humidity_msg.relative_humidity = current_humidity / 100.0  # Convert to fraction
        humidity_msg.variance = 0.01  # Assume small variance
        self.humidity_publisher.publish(humidity_msg)
        
        # Calculate and publish heat index
        heat_index = self.calculate_heat_index(current_temp, current_humidity)
        heat_index_msg = Float32()
        heat_index_msg.data = heat_index
        self.heat_index_publisher.publish(heat_index_msg)
        
        self.get_logger().debug(f'Temp: {current_temp:.2f}°C, Humidity: {current_humidity:.2f}%, Heat Index: {heat_index:.2f}°C')

def main(args=None):
    rclpy.init(args=args)
    node = EnvironmentSensorNode()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down environment sensor...')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Actuator Node Implementation

Here's a complete example of an actuator node that controls a motor:

```cpp
// motor_control_node.cpp
#include <rclcpp/rclcpp.hpp>
#include <std_msgs/msg/float64.hpp>
#include <geometry_msgs/msg/twist.hpp>
#include <std_srvs/srv/trigger.hpp>
#include <chrono>
#include <memory>

class MotorControlNode : public rclcpp::Node
{
public:
    MotorControlNode() : Node("motor_control_node")
    {
        // Declare parameters
        this->declare_parameter("motor_name", "main_motor");
        this->declare_parameter("max_speed", 100.0);  // RPM
        this->declare_parameter("control_rate", 50);  // Hz
        this->declare_parameter("enable_safety", true);
        
        // Get parameters
        this->get_parameter("motor_name", motor_name_);
        this->get_parameter("max_speed", max_speed_);
        this->get_parameter("control_rate", control_rate_);
        this->get_parameter("enable_safety", enable_safety_);
        
        // Publishers
        motor_feedback_pub_ = this->create_publisher<std_msgs::msg::Float64>("motor_speed_feedback", 10);
        motor_status_pub_ = this->create_publisher<std_msgs::msg::Float64>("motor_status", 10);
        
        // Subscribers
        cmd_sub_ = this->create_subscription<std_msgs::msg::Float64>(
            "motor_speed_cmd", 10,
            std::bind(&MotorControlNode::cmd_callback, this, std::placeholders::_1)
        );
        
        // Service servers
        enable_service_ = this->create_service<std_srvs::srv::Trigger>(
            "enable_motor",
            std::bind(&MotorControlNode::enable_callback, this, std::placeholders::_1, std::placeholders::_2)
        );
        
        disable_service_ = this->create_service<std_srvs::srv::Trigger>(
            "disable_motor", 
            std::bind(&MotorControlNode::disable_callback, this, std::placeholders::_1, std::placeholders::_2)
        );
        
        // Timer for control loop
        control_timer_ = this->create_wall_timer(
            std::chrono::milliseconds(1000 / control_rate_),
            std::bind(&MotorControlNode::control_loop, this)
        );
        
        // Initialize motor state
        current_speed_ = 0.0;
        is_enabled_ = false;
        
        RCLCPP_INFO(this->get_logger(), "Motor control node initialized for %s", motor_name_.c_str());
    }

private:
    void cmd_callback(const std_msgs::msg::Float64::SharedPtr msg)
    {
        if (is_enabled_) {
            // Apply safety limits
            double new_speed = msg->data;
            if (new_speed > max_speed_) {
                new_speed = max_speed_;
            } else if (new_speed < -max_speed_) {
                new_speed = -max_speed_;
            }
            
            // Gradually change speed to avoid sudden jumps
            double speed_diff = new_speed - current_speed_;
            double max_change = max_speed_ * 0.1; // Max 10% change per control cycle
            if (std::abs(speed_diff) > max_change) {
                current_speed_ += (speed_diff > 0) ? max_change : -max_change;
            } else {
                current_speed_ = new_speed;
            }
            
            RCLCPP_DEBUG(this->get_logger(), "Command: %.2f -> Current: %.2f", msg->data, current_speed_);
        }
    }
    
    void enable_callback(
        const std::shared_ptr<std_srvs::srv::Trigger::Request> request,
        std::shared_ptr<std_srvs::srv::Trigger::Response> response)
    {
        (void)request; // Unused parameter
        is_enabled_ = true;
        response->success = true;
        response->message = "Motor enabled";
        RCLCPP_INFO(this->get_logger(), "Motor enabled");
    }
    
    void disable_callback(
        const std::shared_ptr<std_srvs::srv::Trigger::Request> request,
        std::shared_ptr<std_srvs::srv::Trigger::Response> response)
    {
        (void)request; // Unused parameter
        is_enabled_ = false;
        current_speed_ = 0.0; // Stop motor when disabled
        response->success = true;
        response->message = "Motor disabled";
        RCLCPP_INFO(this->get_logger(), "Motor disabled");
    }
    
    void control_loop()
    {
        // Simulate motor feedback
        std_msgs::msg::Float64 feedback_msg;
        feedback_msg.data = current_speed_;
        motor_feedback_pub_->publish(feedback_msg);
        
        // Publish motor status (0=disabled, 1=enabled)
        std_msgs::msg::Float64 status_msg;
        status_msg.data = is_enabled_ ? 1.0 : 0.0;
        motor_status_pub_->publish(status_msg);
        
        // Simulate hardware communication
        if (is_enabled_) {
            RCLCPP_DEBUG_THROTTLE(this->get_logger(), *this->get_clock(), 1000, 
                                 "Motor running at %.2f RPM", current_speed_);
        }
    }
    
    rclcpp::Publisher<std_msgs::msg::Float64>::SharedPtr motor_feedback_pub_;
    rclcpp::Publisher<std_msgs::msg::Float64>::SharedPtr motor_status_pub_;
    rclcpp::Subscription<std_msgs::msg::Float64>::SharedPtr cmd_sub_;
    rclcpp::Service<std_srvs::srv::Trigger>::SharedPtr enable_service_;
    rclcpp::Service<std_srvs::srv::Trigger>::SharedPtr disable_service_;
    rclcpp::TimerBase::SharedPtr control_timer_;
    
    std::string motor_name_;
    double max_speed_;
    int control_rate_;
    bool enable_safety_;
    
    double current_speed_;
    bool is_enabled_;
};

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::spin(std::make_shared<MotorControlNode>());
    rclcpp::shutdown();
    return 0;
}
```

## Complete Robot Node Example

Here's a more comprehensive example that combines sensor and actuator concepts:

```python
# complete_robot_node.py
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist
from nav_msgs.msg import Odometry
from std_msgs.msg import Bool, Float32
import math
import numpy as np

class CompleteRobotNode(Node):
    def __init__(self):
        super().__init__('complete_robot_node')
        
        # Declare parameters
        self.declare_parameter('robot_name', 'turtlebot4')
        self.declare_parameter('linear_speed', 0.3)  # m/s
        self.declare_parameter('angular_speed', 0.5)  # rad/s
        self.declare_parameter('safety_distance', 0.5)  # meters
        self.declare_parameter('max_scan_range', 10.0)  # meters
        self.declare_parameter('robot_radius', 0.2)  # meters
        
        # Get parameters
        self.robot_name = self.get_parameter('robot_name').value
        self.linear_speed = self.get_parameter('linear_speed').value
        self.angular_speed = self.get_parameter('angular_speed').value
        self.safety_distance = self.get_parameter('safety_distance').value
        self.max_scan_range = self.get_parameter('max_scan_range').value
        self.robot_radius = self.get_parameter('robot_radius').value
        
        # Publishers
        self.cmd_vel_pub = self.create_publisher(Twist, 'cmd_vel', 10)
        self.emergency_stop_pub = self.create_publisher(Bool, 'emergency_stop', 10)
        self.battery_pub = self.create_publisher(Float32, 'battery_level', 10)
        
        # Subscribers
        self.scan_sub = self.create_subscription(
            LaserScan, 'scan', self.scan_callback, 10)
        self.odom_sub = self.create_subscription(
            Odometry, 'odom', self.odom_callback, 10)
        
        # Timer for control loop
        self.control_timer = self.create_timer(0.1, self.control_loop)  # 10Hz
        
        # Initialize robot state
        self.laser_ranges = []
        self.odom_pose = None
        self.odom_twist = None
        self.battery_level = 100.0  # Start with full battery
        self.emergency_stop = False
        self.last_battery_update = self.get_clock().now()
        
        self.get_logger().info(f'Complete robot node initialized for {self.robot_name}')
    
    def scan_callback(self, msg):
        """Process laser scan data"""
        # Store laser ranges, filtering out invalid values
        self.laser_ranges = [
            r if r >= msg.range_min and r <= msg.range_max else float('inf')
            for r in msg.ranges
        ]
    
    def odom_callback(self, msg):
        """Process odometry data"""
        self.odom_pose = msg.pose.pose
        self.odom_twist = msg.twist.twist
    
    def calculate_obstacle_distances(self):
        """Calculate minimum distances in different directions"""
        if not self.laser_ranges:
            return None, None, None  # front, left, right distances
        
        # Calculate angles for different directions
        total_angles = len(self.laser_ranges)
        front_idx = total_angles // 2
        left_idx = total_angles * 3 // 4
        right_idx = total_angles // 4
        
        # Get minimum distance in front (within 45 degrees)
        front_start = max(0, front_idx - 22)
        front_end = min(total_angles, front_idx + 23)
        front_distances = self.laser_ranges[front_start:front_end]
        front_distance = min(front_distances) if front_distances else float('inf')
        
        # Get minimum distance on left (within 45 degrees)
        left_start = max(0, left_idx - 22)
        left_end = min(total_angles, left_idx + 23)
        left_distances = self.laser_ranges[left_start:left_end]
        left_distance = min(left_distances) if left_distances else float('inf')
        
        # Get minimum distance on right (within 45 degrees)
        right_start = max(0, right_idx - 22)
        right_end = min(total_angles, right_idx + 23)
        right_distances = self.laser_ranges[right_start:right_end]
        right_distance = min(right_distances) if right_distances else float('inf')
        
        return front_distance, left_distance, right_distance
    
    def control_loop(self):
        """Main control loop"""
        # Update battery level (decreases over time)
        current_time = self.get_clock().now()
        time_diff = (current_time - self.last_battery_update).nanoseconds / 1e9
        if time_diff > 1.0:  # Update every second
            self.battery_level = max(0.0, self.battery_level - 0.01)  # Decrease 1% per 100 seconds
            self.last_battery_update = current_time
            
            # Publish battery level
            battery_msg = Float32()
            battery_msg.data = self.battery_level
            self.battery_pub.publish(battery_msg)
        
        # Check for emergency stop condition
        if self.battery_level <= 5.0:  # Emergency stop if battery too low
            self.emergency_stop = True
            self.get_logger().warn('Battery level critical! Emergency stop activated.')
        
        # If emergency stop is active, stop the robot
        if self.emergency_stop:
            self.publish_cmd_vel(0.0, 0.0)
            return
        
        # Calculate obstacle distances
        front_dist, left_dist, right_dist = self.calculate_obstacle_distances()
        
        if front_dist is None:  # No laser data yet
            self.publish_cmd_vel(0.0, 0.0)
            return
        
        # Simple obstacle avoidance logic
        twist = Twist()
        
        if front_dist < self.safety_distance:
            # Too close to obstacle in front, turn away
            if left_dist > right_dist:
                twist.angular.z = self.angular_speed
            else:
                twist.angular.z = -self.angular_speed
        else:
            # No obstacles ahead, move forward
            twist.linear.x = self.linear_speed
        
        self.publish_cmd_vel(twist.linear.x, twist.angular.z)
    
    def publish_cmd_vel(self, linear_x, angular_z):
        """Publish velocity command with safety check"""
        twist = Twist()
        twist.linear.x = linear_x
        twist.angular.z = angular_z
        
        # Safety check: don't send commands if emergency stop is active
        if not self.emergency_stop:
            self.cmd_vel_pub.publish(twist)
        else:
            # Still publish zero velocity to ensure robot stops
            zero_twist = Twist()
            self.cmd_vel_pub.publish(zero_twist)
    
    def enable_robot(self):
        """Enable the robot (called externally)"""
        self.emergency_stop = False
        self.get_logger().info('Robot enabled')
    
    def disable_robot(self):
        """Disable the robot (called externally)"""
        self.emergency_stop = True
        # Publish zero velocity to stop the robot immediately
        zero_twist = Twist()
        self.cmd_vel_pub.publish(zero_twist)
        self.get_logger().info('Robot disabled')

def main(args=None):
    rclpy.init(args=args)
    node = CompleteRobotNode()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down complete robot node...')
        node.disable_robot()  # Ensure robot stops
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Logging and Debugging Techniques

Proper logging is crucial for debugging and monitoring ROS 2 nodes:

```python
# logging_example.py
import rclpy
from rclpy.node import Node
from rclpy.qos import QoSProfile
from std_msgs.msg import String
from rclpy.logging import LoggingSeverity
import traceback

class LoggingExampleNode(Node):
    def __init__(self):
        super().__init__('logging_example_node')
        
        # Different logging levels
        self.get_logger().set_level(LoggingSeverity.INFO)
        
        # Publisher for test messages
        qos_profile = QoSProfile(depth=10)
        self.publisher = self.create_publisher(String, 'log_test', qos_profile)
        
        # Timer to publish messages
        self.timer = self.create_timer(2.0, self.timer_callback)
        
        # Counters for demonstration
        self.msg_count = 0
        self.error_count = 0
        
        self.get_logger().info('Logging example node initialized')
    
    def timer_callback(self):
        self.msg_count += 1
        
        # Demonstrate different logging levels
        self.get_logger().debug(f'Debug message {self.msg_count}')
        
        if self.msg_count % 5 == 0:
            self.get_logger().warn(f'Warning at message {self.msg_count}')
        
        # Simulate occasional error
        if self.msg_count % 10 == 0:
            self.error_count += 1
            self.get_logger().error(f'Error occurred, count: {self.error_count}')
            
            # Log exception with traceback
            try:
                result = 10 / 0  # Division by zero error
            except Exception as e:
                self.get_logger().error(f'Exception: {str(e)}')
                self.get_logger().error(f'Traceback: {traceback.format_exc()}')
        
        # Publish a message
        msg = String()
        msg.data = f'Log test message {self.msg_count}'
        self.publisher.publish(msg)
        
        self.get_logger().info(f'Published: {msg.data}')

def main(args=None):
    rclpy.init(args=args)
    node = LoggingExampleNode()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down logging example node...')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Practice Exercises

1. **Temperature Monitor Node**: Create a node that subscribes to temperature data, compares it to a threshold, and publishes an alert if it exceeds the limit.

2. **Motor Safety Node**: Create a node that subscribes to motor command and feedback topics, implements safety checks, and stops the motor if certain conditions are met.

3. **Sensor Fusion Node**: Create a node that subscribes to multiple sensor topics (IMU, GPS, odometry) and publishes a combined state estimate.

## Summary

This chapter covered practical node development in ROS 2 with complete examples for sensor and actuator nodes. We discussed best practices for:

- Node lifecycle management
- Parameter management
- Sensor and actuator interfaces
- Logging and debugging techniques
- Safety considerations

The examples provided demonstrate real-world patterns that can be adapted for specific robotic applications. In the next chapter, we'll explore DDS configuration and optimization for performance and reliability.