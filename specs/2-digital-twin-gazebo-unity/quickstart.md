# Quick Start Guide: Module 2 - The Digital Twin (Gazebo & Unity)

## Prerequisites

Before starting this module, ensure you have:
- Completed Module 1 (ROS 2 fundamentals)
- ROS 2 Humble Hawksbill installed
- Gazebo (Fortress or Classic) installed
- Unity 2022.3 LTS with Robotics Simulation package
- Basic understanding of 3D modeling concepts
- Ubuntu 22.04 LTS (recommended) or compatible Linux distribution

## Setup Environment

1. Verify ROS 2 installation:
   ```bash
   source /opt/ros/humble/setup.bash
   ros2 topic list
   ```

2. Verify Gazebo installation:
   ```bash
   gazebo --version
   ```

3. Create a new workspace directory:
   ```bash
   mkdir -p ~/ros2_ws/src
   cd ~/ros2_ws
   ```

## Simple Robot Model Example

Create a basic differential drive robot model to verify your setup:

1. Navigate to your workspace source directory:
   ```bash
   cd ~/ros2_ws/src
   ```

2. Create a robot description package:
   ```bash
   ros2 pkg create --build-type ament_cmake robot_sim_description
   ```

3. Create the URDF file `robot_sim_description/robot_sim_description/simple_robot.urdf`:
   ```xml
   <?xml version="1.0"?>
   <robot name="simple_robot">
     <!-- Base link -->
     <link name="base_link">
       <visual>
         <geometry>
           <cylinder radius="0.2" length="0.1"/>
         </geometry>
         <material name="blue">
           <color rgba="0 0 1 1"/>
         </material>
       </visual>
       <collision>
         <geometry>
           <cylinder radius="0.2" length="0.1"/>
         </geometry>
       </collision>
       <inertial>
         <mass value="5.0"/>
         <inertia ixx="0.1" ixy="0" ixz="0" iyy="0.1" iyz="0" izz="0.1"/>
       </inertial>
     </link>

     <!-- Left wheel -->
     <link name="left_wheel">
       <visual>
         <geometry>
           <cylinder radius="0.05" length="0.05"/>
         </geometry>
         <origin xyz="0 0 0" rpy="1.570796 0 0"/>
         <material name="black">
           <color rgba="0 0 0 1"/>
         </material>
       </visual>
       <collision>
         <geometry>
           <cylinder radius="0.05" length="0.05"/>
         </geometry>
         <origin xyz="0 0 0" rpy="1.570796 0 0"/>
       </collision>
       <inertial>
         <mass value="0.5"/>
         <inertia ixx="0.001" ixy="0" ixz="0" iyy="0.001" iyz="0" izz="0.001"/>
       </inertial>
     </link>

     <!-- Right wheel -->
     <link name="right_wheel">
       <visual>
         <geometry>
           <cylinder radius="0.05" length="0.05"/>
         </geometry>
         <origin xyz="0 0 0" rpy="1.570796 0 0"/>
         <material name="black"/>
       </visual>
       <collision>
         <geometry>
           <cylinder radius="0.05" length="0.05"/>
         </geometry>
         <origin xyz="0 0 0" rpy="1.570796 0 0"/>
       </collision>
       <inertial>
         <mass value="0.5"/>
         <inertia ixx="0.001" ixy="0" ixz="0" iyy="0.001" iyz="0" izz="0.001"/>
       </inertial>
     </link>

     <!-- Joints -->
     <joint name="left_wheel_joint" type="continuous">
       <parent link="base_link"/>
       <child link="left_wheel"/>
       <origin xyz="0 0.15 -0.05" rpy="0 0 0"/>
       <axis xyz="0 1 0"/>
     </joint>

     <joint name="right_wheel_joint" type="continuous">
       <parent link="base_link"/>
       <child link="right_wheel"/>
       <origin xyz="0 -0.15 -0.05" rpy="0 0 0"/>
       <axis xyz="0 1 0"/>
     </joint>
   </robot>
   ```

4. Test the robot model in RViz:
   ```bash
   # In one terminal
   ros2 run rviz2 rviz2 -d /opt/ros/humble/share/rviz_default_plugins/launch/display.rviz
   
   # In another terminal
   ros2 run robot_state_publisher robot_state_publisher --param-file [path_to_simple_robot.urdf]
   ```

## Basic Gazebo Simulation

1. Create a simple world file `simple_world.sdf`:
   ```xml
   <?xml version="1.0" ?>
   <sdf version="1.7">
     <world name="simple_world">
       <include>
         <uri>model://ground_plane</uri>
       </include>
       <include>
         <uri>model://sun</uri>
       </include>
       
       <!-- Add your robot -->
       <include>
         <uri>model://simple_robot</uri>
       </include>
       
       <state world_name="simple_world">
         <model name="simple_robot">
           <pose>0 0 0.1 0 0 0</pose>
         </model>
       </state>
     </world>
   </sdf>
   ```

2. Launch Gazebo with your robot:
   ```bash
   gazebo [path_to_simple_world.sdf]
   ```

## Next Steps

After completing this quick start:
- Review Chapter 1 to understand URDF and Xacro fundamentals
- Proceed to Chapter 2 to learn Gazebo simulation
- Practice with the hands-on exercises in each chapter