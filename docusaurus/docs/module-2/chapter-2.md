---
sidebar_position: 2
---

# Robot Modeling with URDF & Xacro

## Introduction to Robot Modeling

Robot modeling is the process of creating a digital representation of a robot's physical structure, kinematic properties, and dynamic characteristics. In ROS 2, the Unified Robot Description Format (URDF) serves as the standard for robot modeling, providing a comprehensive XML-based description of robot properties.

The accuracy of your robot model directly impacts the effectiveness of your simulation and the success of any Sim-to-Real transfer. A well-crafted model captures all relevant physical properties of the real robot, enabling faithful simulation of its behavior.

## Understanding URDF Structure

URDF models describe robots as a collection of rigid bodies (links) connected by joints. The fundamental components of a URDF model include:

- **Links**: Represent rigid bodies in the robot structure
- **Joints**: Define connections and degrees of freedom between links
- **Materials**: Define visual appearance properties
- **Gazebo Extensions**: Specify simulation-specific properties

Here's a basic URDF structure for a simple humanoid robot:

```xml
<?xml version="1.0"?>
<robot name="simple_humanoid">
  <!-- Base link - the root of the kinematic tree -->
  <link name="base_link">
    <visual>
      <geometry>
        <cylinder radius="0.15" length="0.1"/>
      </geometry>
      <material name="blue">
        <color rgba="0 0 1 0.8"/>
      </material>
    </visual>
    <collision>
      <geometry>
        <cylinder radius="0.15" length="0.1"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="5.0"/>
      <inertia ixx="0.1" ixy="0" ixz="0" iyy="0.1" iyz="0" izz="0.1"/>
    </inertial>
  </link>

  <!-- Head link -->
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
  </link>

  <!-- Joint connecting base to head -->
  <joint name="neck_joint" type="revolute">
    <parent link="base_link"/>
    <child link="head"/>
    <origin xyz="0 0 0.15" rpy="0 0 0"/>
    <axis xyz="0 1 0"/>
    <limit lower="-0.5" upper="0.5" effort="100" velocity="1"/>
  </joint>

  <!-- Left leg link -->
  <link name="left_leg">
    <visual>
      <geometry>
        <box size="0.05 0.05 0.3"/>
      </geometry>
      <material name="gray">
        <color rgba="0.5 0.5 0.5 0.8"/>
      </material>
    </visual>
    <collision>
      <geometry>
        <box size="0.05 0.05 0.3"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="2.0"/>
      <inertia ixx="0.01" ixy="0" ixz="0" iyy="0.01" iyz="0" izz="0.001"/>
    </inertial>
  </link>

  <!-- Joint connecting base to left leg -->
  <joint name="left_leg_joint" type="fixed">
    <parent link="base_link"/>
    <child link="left_leg"/>
    <origin xyz="0.05 0 -0.2" rpy="0 0 0"/>
  </joint>

  <!-- Right leg link -->
  <link name="right_leg">
    <visual>
      <geometry>
        <box size="0.05 0.05 0.3"/>
      </geometry>
      <material name="gray">
        <color rgba="0.5 0.5 0.5 0.8"/>
      </material>
    </visual>
    <collision>
      <geometry>
        <box size="0.05 0.05 0.3"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="2.0"/>
      <inertia ixx="0.01" ixy="0" ixz="0" iyy="0.01" iyz="0" izz="0.001"/>
    </inertial>
  </link>

  <!-- Joint connecting base to right leg -->
  <joint name="right_leg_joint" type="fixed">
    <parent link="base_link"/>
    <child link="right_leg"/>
    <origin xyz="-0.05 0 -0.2" rpy="0 0 0"/>
  </joint>
</robot>
```

## Link Elements Explained

A link element in URDF contains three main sub-elements:

### Visual Element
Defines how the link appears in visualization tools like RViz and simulators. This includes the shape, size, and material properties.

### Collision Element
Defines the shape used for collision detection in simulation. This can be different from the visual shape to optimize performance or accuracy.

### Inertial Element
Defines the mass and inertia properties of the link, critical for accurate physics simulation. The inertia tensor is defined as `ixx`, `ixy`, `ixz`, `iyy`, `iyz`, `izz`.

## Joint Types in URDF

URDF supports several joint types to model different degrees of freedom:

1. **Fixed**: No movement between links
2. **Revolute**: Rotational motion around an axis
3. **Continuous**: Continuous rotation around an axis (like a wheel)
4. **Prismatic**: Linear motion along an axis
5. **Floating**: Six degrees of freedom (rarely used)
6. **Planar**: Motion in a plane (rarely used)

## Using Xacro for Complex Models

Xacro (XML Macros) extends URDF by providing features like variables, macros, and mathematical expressions. This is essential for complex robots where you need to avoid repetition and perform calculations.

Here's the same humanoid robot using Xacro with macros:

```xml
<?xml version="1.0"?>
<robot xmlns:xacro="http://www.ros.org/wiki/xacro" name="xacro_humanoid">
  <!-- Properties -->
  <xacro:property name="M_PI" value="3.1415926535897931" />
  <xacro:property name="base_radius" value="0.15" />
  <xacro:property name="base_length" value="0.1" />
  <xacro:property name="head_radius" value="0.1" />
  <xacro:property name="leg_size" value="0.05 0.05 0.3" />
  <xacro:property name="leg_offset" value="0.05" />

  <!-- Materials -->
  <material name="blue">
    <color rgba="0 0 1 0.8"/>
  </material>
  <material name="white">
    <color rgba="1 1 1 0.8"/>
  </material>
  <material name="gray">
    <color rgba="0.5 0.5 0.5 0.8"/>
  </material>

  <!-- Macro for leg links -->
  <xacro:macro name="leg" params="prefix side_offset">
    <link name="${prefix}_leg">
      <visual>
        <geometry>
          <box size="${leg_size}"/>
        </geometry>
        <material name="gray"/>
      </visual>
      <collision>
        <geometry>
          <box size="${leg_size}"/>
        </geometry>
      </collision>
      <inertial>
        <mass value="2.0"/>
        <inertia ixx="0.01" ixy="0" ixz="0" iyy="0.01" iyz="0" izz="0.001"/>
      </inertial>
    </link>

    <joint name="${prefix}_leg_joint" type="fixed">
      <parent link="base_link"/>
      <child link="${prefix}_leg"/>
      <origin xyz="${side_offset} 0 -0.2" rpy="0 0 0"/>
    </joint>
  </xacro:macro>

  <!-- Base link -->
  <link name="base_link">
    <visual>
      <geometry>
        <cylinder radius="${base_radius}" length="${base_length}"/>
      </geometry>
      <material name="blue"/>
    </visual>
    <collision>
      <geometry>
        <cylinder radius="${base_radius}" length="${base_length}"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="5.0"/>
      <inertia ixx="0.1" ixy="0" ixz="0" iyy="0.1" iyz="0" izz="0.1"/>
    </inertial>
  </link>

  <!-- Head link -->
  <link name="head">
    <visual>
      <geometry>
        <sphere radius="${head_radius}"/>
      </geometry>
      <material name="white"/>
    </visual>
    <collision>
      <geometry>
        <sphere radius="${head_radius}"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="1.0"/>
      <inertia ixx="0.004" ixy="0" ixz="0" iyy="0.004" iyz="0" izz="0.004"/>
    </inertial>
  </link>

  <!-- Joint connecting base to head -->
  <joint name="neck_joint" type="revolute">
    <parent link="base_link"/>
    <child link="head"/>
    <origin xyz="0 0 0.15" rpy="0 0 0"/>
    <axis xyz="0 1 0"/>
    <limit lower="-0.5" upper="0.5" effort="100" velocity="1"/>
  </joint>

  <!-- Instantiate legs using macro -->
  <xacro:leg prefix="left" side_offset="${leg_offset}"/>
  <xacro:leg prefix="right" side_offset="-${leg_offset}"/>
</robot>
```

## Best Practices for Robot Modeling

### 1. Proper Inertial Parameters
Accurate inertial parameters are crucial for realistic physics simulation. When possible, measure these values from the real robot rather than estimating them.

### 2. Collision vs Visual Geometry
Use simplified collision geometry to improve simulation performance without sacrificing visual quality. For example, use boxes or cylinders for collision detection instead of complex meshes.

### 3. Joint Limits
Always specify appropriate joint limits based on the physical constraints of your real robot to prevent unrealistic poses.

### 4. Consistent Units
Use consistent units throughout your URDF (typically meters for distances, kilograms for mass, radians for angles).

## Troubleshooting Common Modeling Issues

### Invalid Kinematic Tree
URDF models must form a valid kinematic tree. Ensure every link (except the base) has exactly one parent joint.

### Mass-less Links
Every link must have a mass specified in its inertial properties. Zero mass can cause physics simulation errors.

### Invalid Inertia Values
The diagonal elements of the inertia tensor must be positive, and the values must satisfy triangle inequalities for physical validity.

## Integrating with ROS 2

Once your URDF model is created, you can visualize it in ROS 2 using the robot_state_publisher and RViz:

```bash
# Launch robot state publisher with your URDF
ros2 run robot_state_publisher robot_state_publisher --ros-args -p robot_description:='$(cat your_robot.urdf)'

# Visualize in RViz
ros2 run rviz2 rviz2
```

## Summary

Robot modeling with URDF and Xacro forms the foundation of any digital twin system. By accurately representing the physical properties, kinematic structure, and dynamic characteristics of your real robot, you enable effective simulation and testing. The use of Xacro macros helps manage complexity and maintain consistency in more sophisticated robot models.

In the next chapter, we'll explore how to simulate these models with physics engines in Gazebo, adding the dynamic behaviors that make simulations truly valuable for robotics development.