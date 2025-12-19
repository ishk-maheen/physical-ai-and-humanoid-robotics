---
sidebar_position: 3
---

# Gazebo Physics & Sensors

## Introduction to Gazebo Simulation

Gazebo is a powerful, open-source robotics simulator that provides accurate physics simulation, high-quality rendering, and convenient programmatic interfaces. As a key component in the ROS 2 ecosystem, Gazebo enables developers to test algorithms, robot designs, and scenarios in a realistic virtual environment before deploying them on physical robots.

The physics engine in Gazebo accurately simulates the interactions between robots and their environments, including collision detection, friction, and dynamics. This accuracy is crucial for validating controllers, testing perception algorithms, and training AI models that will eventually be deployed on real robots.

## Physics Engines in Gazebo

Gazebo supports multiple physics engines, each optimized for different use cases:

### ODE (Open Dynamics Engine)
- **Pros**: Fast, stable, good for most robotics applications
- **Cons**: Less accurate for complex contacts and friction
- **Best for**: Ground robots, manipulators, general-purpose simulation

### Bullet Physics
- **Pros**: Good collision detection, widely used in games
- **Cons**: Can be less stable for complex multi-body systems
- **Best for**: Applications requiring accurate collision detection

### Simbody
- **Pros**: High accuracy for complex articulated systems
- **Cons**: More computationally expensive
- **Best for**: Biomechanics, complex multi-body systems

### DART (Dynamic Animation and Robotics Toolkit)
- **Pros**: Advanced contact modeling, robust for complex interactions
- **Cons**: Less mature than other options
- **Best for**: Applications requiring advanced contact physics

## Configuring Physical Properties

Physical properties in Gazebo are defined through Gazebo-specific extensions in your URDF model. These extensions provide additional information beyond what URDF can express.

Here's an example of adding Gazebo extensions to our humanoid robot:

```xml
<link name="head">
  <visual>
    <geometry>
      <sphere radius="0.1"/>
    </geometry>
    <material name="white">
      <color rgba="1 1 1 0.8"/>
    </material>
  </visual>
  <collision>
    <geometry>
      <sphere radius="0.1"/>
    </geometry>
  </collision>
  <inertial>
    <mass value="1.0"/>
    <inertia ixx="0.004" ixy="0" ixz="0" iyy="0.004" iyz="0" izz="0.004"/>
  </inertial>

  <!-- Gazebo-specific properties -->
  <gazebo reference="head">
    <material>Gazebo/Blue</material>
    <mu1>0.2</mu1>  <!-- Coefficient of friction -->
    <mu2>0.2</mu2>  <!-- Coefficient of friction (orthogonal) -->
    <kp>1000000.0</kp>  <!-- ODE contact stiffness -->
    <kd>100.0</kd>      <!-- ODE contact damping -->
    <self_collide>false</self_collide>
    <gravity>true</gravity>
  </gazebo>
</link>
```

## Sensor Simulation in Gazebo

Gazebo provides realistic simulations of various sensors commonly used in robotics. These simulations include appropriate noise models and physical effects to closely match real-world sensor behavior.

### Camera Simulation

Adding a camera sensor to your robot:

```xml
<gazebo reference="head">
  <sensor type="camera" name="head_camera">
    <update_rate>30.0</update_rate>
    <camera name="head_camera">
      <horizontal_fov>1.3962634</horizontal_fov> <!-- 80 degrees in radians -->
      <image>
        <width>640</width>
        <height>480</height>
        <format>R8G8B8</format>
      </image>
      <clip>
        <near>0.05</near>
        <far>3.0</far>
      </clip>
    </camera>
    <plugin name="camera_controller" filename="libgazebo_ros_camera.so">
      <frame_name>head_camera_optical_frame</frame_name>
      <min_depth>0.1</min_depth>
      <max_depth>10.0</max_depth>
    </plugin>
  </sensor>
</gazebo>
```

### LiDAR Simulation

Adding a LiDAR sensor to your robot:

```xml
<gazebo reference="base_link">
  <sensor type="ray" name="laser_scanner">
    <update_rate>20</update_rate>
    <ray>
      <scan>
        <horizontal>
          <samples>720</samples>
          <resolution>1</resolution>
          <min_angle>-1.570796</min_angle>  <!-- -90 degrees -->
          <max_angle>1.570796</max_angle>    <!-- 90 degrees -->
        </horizontal>
      </scan>
      <range>
        <min>0.10</min>
        <max>30.0</max>
        <resolution>0.01</resolution>
      </range>
    </ray>
    <plugin name="laser_controller" filename="libgazebo_ros_ray_sensor.so">
      <ros>
        <namespace>/robot1</namespace>
        <remapping>~/out:=scan</remapping>
      </ros>
      <output_type>sensor_msgs/LaserScan</output_type>
      <frame_name>laser_frame</frame_name>
    </plugin>
  </sensor>
</gazebo>
```

### IMU Simulation

Adding an IMU sensor to your robot:

```xml
<gazebo reference="head">
  <sensor name="imu_sensor" type="imu">
    <always_on>true</always_on>
    <update_rate>50</update_rate>
    <visualize>true</visualize>
    <imu>
      <angular_velocity>
        <x>
          <noise type="gaussian">
            <mean>0.0</mean>
            <stddev>2e-4</stddev>
          </noise>
        </x>
        <y>
          <noise type="gaussian">
            <mean>0.0</mean>
            <stddev>2e-4</stddev>
          </noise>
        </y>
        <z>
          <noise type="gaussian">
            <mean>0.0</mean>
            <stddev>2e-4</stddev>
          </noise>
        </z>
      </angular_velocity>
      <linear_acceleration>
        <x>
          <noise type="gaussian">
            <mean>0.0</mean>
            <stddev>1.7e-2</stddev>
          </noise>
        </x>
        <y>
          <noise type="gaussian">
            <mean>0.0</mean>
            <stddev>1.7e-2</stddev>
          </noise>
        </y>
        <z>
          <noise type="gaussian">
            <mean>0.0</mean>
            <stddev>1.7e-2</stddev>
          </noise>
        </z>
      </linear_acceleration>
    </imu>
    <plugin name="imu_plugin" filename="libgazebo_ros_imu.so">
      <ros>
        <namespace>/robot1</namespace>
        <remapping>~/out:=imu</remapping>
      </ros>
      <frame_name>imu_frame</frame_name>
      <initial_orientation_as_reference>false</initial_orientation_as_reference>
    </plugin>
  </sensor>
</gazebo>
```

## Controlling Robots in Gazebo

Gazebo provides several ways to control robots through ROS 2 interfaces. The most common approach is using the Gazebo ROS control plugin, which allows you to use the same controllers in simulation and on real hardware.

### Setting Up Gazebo ROS Control

First, add the Gazebo ROS control plugin to your robot:

```xml
<gazebo>
  <plugin name="gazebo_ros_control" filename="libgazebo_ros_control.so">
    <robotNamespace>/robot1</robotNamespace>
    <robotSimType>gazebo_ros_control/DefaultRobotHWSim</robotSimType>
  </plugin>
</gazebo>
```

Then define your hardware interfaces in a separate controller configuration file (YAML format):

```yaml
# controller_config.yaml
controller_manager:
  ros__parameters:
    update_rate: 100  # Hz

    joint_state_broadcaster:
      type: joint_state_broadcaster/JointStateBroadcaster

    velocity_controller:
      type: velocity_controllers/JointGroupVelocityController

velocity_controller:
  ros__parameters:
    joints:
      - neck_joint
```

## Physics Parameters and Tuning

Accurate physics simulation requires careful tuning of physical parameters. Here are key parameters to consider:

### Friction Parameters
- `mu1` and `mu2`: Coefficients of friction for primary and secondary contact directions
- Higher values result in more realistic contact behavior but can reduce simulation stability

### Contact Parameters
- `kp`: Contact stiffness (spring constant)
- `kd`: Contact damping coefficient
- Higher stiffness values provide more realistic contacts but can cause simulation instability

### Solver Parameters
- `solver_type`: Type of physics solver to use (ODE, Bullet, etc.)
- `iters`: Number of iterations for constraint solving (more iterations = more accurate but slower)

## World Definition and Environment Setup

Gazebo worlds are defined using SDF (Simulation Description Format) files that specify the environment, lighting, physics parameters, and initial conditions.

Here's a simple world file example:

```xml
<?xml version="1.0" ?>
<sdf version="1.7">
  <world name="simple_world">
    <!-- Include ground plane -->
    <include>
      <uri>model://ground_plane</uri>
    </include>

    <!-- Include sun for lighting -->
    <include>
      <uri>model://sun</uri>
    </include>

    <!-- Define a simple box obstacle -->
    <model name="box">
      <pose>2 0 0.2 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box>
              <size>0.4 0.4 0.4</size>
            </box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box>
              <size>0.4 0.4 0.4</size>
            </box>
          </geometry>
          <material>
            <ambient>0.5 0 0 1</ambient>
            <diffuse>1 0 0 1</diffuse>
            <specular>0.2 0.2 0.2 1</specular>
          </material>
        </visual>
        <inertial>
          <mass>1.0</mass>
          <inertia>
            <ixx>0.0167</ixx>
            <ixy>0</ixy>
            <ixz>0</ixz>
            <iyy>0.0167</iyy>
            <iyz>0</iyz>
            <izz>0.0167</izz>
          </inertia>
        </inertial>
      </link>
    </model>

    <!-- Physics parameters -->
    <physics name="1ms" type="ode">
      <max_step_size>0.001</max_step_size>
      <real_time_factor>1</real_time_factor>
      <real_time_update_rate>1000</real_time_update_rate>
      <gravity>0 0 -9.8</gravity>
    </physics>
  </world>
</sdf>
```

## Launching and Using Gazebo

To launch a robot in Gazebo, you typically create a launch file that starts both the robot state publisher and Gazebo:

```python
# Launch file example
from launch import LaunchDescription
from launch.actions import IncludeLaunchDescription
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.substitutions import FindPackageShare

def generate_launch_description():
    ld = LaunchDescription()

    # Start Gazebo with a world file
    gazebo = IncludeLaunchDescription(
        PythonLaunchDescriptionSource([
            PathJoinSubstitution([
                FindPackageShare('gazebo_ros'),
                'launch',
                'gazebo.launch.py'
            ])
        ]),
        launch_arguments={
            'world': PathJoinSubstitution([
                FindPackageShare('your_package'),
                'worlds',
                'simple_world.sdf'
            ])
        }.items()
    )
    ld.add_action(gazebo)

    # Spawn the robot in Gazebo
    spawn_entity = Node(
        package='gazebo_ros',
        executable='spawn_entity.py',
        arguments=[
            '-topic', 'robot_description',
            '-entity', 'my_robot'
        ],
        output='screen'
    )
    ld.add_action(spawn_entity)

    return ld
```

## Troubleshooting Common Issues

### Simulation Instability
- **Cause**: High stiffness values or low damping in contact parameters
- **Solution**: Reduce `kp` values and increase `kd` values

### Robot Falling Through Ground
- **Cause**: Incorrect collision properties or missing ground plane
- **Solution**: Verify collision geometry and ensure ground plane is included

### Joint Limits Not Respected
- **Cause**: Joint limits only enforced by controllers, not physics
- **Solution**: Implement position/effort controllers with joint limits

### Slow Simulation Performance
- **Cause**: Complex collision meshes or high update rates
- **Solution**: Use simpler collision meshes, adjust physics parameters

## Advanced Features

### Dynamic Obstacles
Gazebo supports dynamic obstacles that can move independently of your robot, useful for testing navigation and obstacle avoidance algorithms.

### Multi-robot Simulation
Multiple robots can be simulated simultaneously in the same environment, each with its own namespace and controllers.

### Custom Sensors
Beyond standard sensors, you can implement custom sensors with specific characteristics for your application.

## Connecting to ROS 2

Sensors and actuators in Gazebo communicate with ROS 2 through the Gazebo ROS packages. These packages provide ROS 2 interfaces for:

- Publishing sensor data (LaserScan, Image, PointCloud2, etc.)
- Subscribing to actuator commands (JointGroupVelocityController, etc.)
- TF transforms for robot parts

## Summary

Gazebo provides a powerful platform for physics-based simulation of robotics systems. By carefully configuring physical properties, sensors, and controllers, you can create realistic simulations that closely mirror real-world behavior. The integration with ROS 2 allows you to use the same code in simulation and on real hardware, making Gazebo an invaluable tool for robotics development.

In the next chapter, we'll explore Unity as an alternative simulation environment, focusing on high-fidelity visualization and AI training environments.