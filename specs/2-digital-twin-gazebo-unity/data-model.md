# Data Models: Module 2 - The Digital Twin (Gazebo & Unity)

## Key Entities for Digital Twin Simulation

### 1. URDF Model
- **Description**: XML-based representation of a robot's physical structure and properties
- **Attributes**:
  - model_name: string (unique identifier for the robot model)
  - links: array<Link> (list of rigid bodies that make up the robot)
  - joints: array<Joint> (list of connections between links)
  - materials: array<Material> (visual materials for rendering)
  - gazebo_extensions: object (Gazebo-specific properties and plugins)
- **Relationships**: Links are connected via joints to form the robot kinematic structure
- **State transitions**: Not applicable (URDF describes static structure)

### 2. Link
- **Description**: A rigid body element of the robot structure
- **Attributes**:
  - name: string (unique name within the robot)
  - visual: Geometry (visual representation for rendering)
  - collision: Geometry (collision detection properties)
  - inertial: Inertial (mass, center of mass, and inertia properties)
  - material: Material (visual appearance properties)
- **Relationships**: Connected to other links via joints
- **State transitions**: Not applicable (describes static properties)

### 3. Joint
- **Description**: Connection between two links allowing relative motion
- **Attributes**:
  - name: string (unique name within the robot)
  - type: string (revolute, continuous, prismatic, fixed, etc.)
  - parent_link: string (name of parent link)
  - child_link: string (name of child link)
  - origin: Pose (position and orientation relative to parent)
  - axis: Vector3 (axis of motion for revolute/prismatic joints)
  - limits: JointLimits (range of motion constraints)
- **Relationships**: Connects parent and child links
- **State transitions**: Not applicable (defines kinematic relationship)

### 4. Geometry
- **Description**: Shape definition for visual or collision properties
- **Attributes**:
  - type: string (box, cylinder, sphere, mesh)
  - dimensions: object (size parameters based on type)
  - mesh_file: string (path to mesh file if using mesh geometry)
  - scale: Vector3 (scaling factors for mesh)
- **Relationships**: Used by links for visual and collision properties
- **State transitions**: Not applicable (defines static shape)

### 5. Gazebo Model
- **Description**: Simulation-specific properties and plugins for robot in Gazebo
- **Attributes**:
  - robot_namespace: string (ROS namespace for topics/services)
  - plugins: array<GazeboPlugin> (list of plugins for sensors, controllers, etc.)
  - colors: object (visual appearance in simulation)
  - friction: object (surface friction properties)
  - damping: object (motion damping coefficients)
- **Relationships**: Extends URDF Model with simulation-specific properties
- **State transitions**: Not applicable (describes simulation properties)

### 6. Unity Robot Component
- **Description**: Robot representation optimized for Unity's rendering and physics
- **Attributes**:
  - visual_meshes: array<Mesh> (high-fidelity visual meshes)
  - collision_meshes: array<Mesh> (collision detection meshes)
  - materials: array<UnityMaterial> (Unity-specific materials)
  - joints_config: object (Unity-specific joint configuration)
  - sensors: array<UnitySensor> (Unity simulation of physical sensors)
- **Relationships**: Maps to URDF Model for consistent structure
- **State transitions**: Not applicable (defines Unity representation)

### 7. Sim-to-Real Mapping
- **Description**: Parameters and transformations that enable transfer from simulation to real hardware
- **Attributes**:
  - domain_randomization: object (range of parameters to randomize in sim)
  - physics_mapping: object (correspondence between sim and real physics)
  - sensor_noise: object (noise models to add in simulation)
  - actuator_delay: object (delays to simulate in simulation)
  - camera_distortion: object (distortion parameters for sim cameras)
- **Relationships**: Connects simulation parameters to real-world characteristics
- **State transitions**: Not applicable (defines mapping relationships)

## Validation Rules

1. All URDF joints must connect exactly two links
2. URDF model must form a valid kinematic tree (or tree with loop closures)
3. Joint limits must be within physically possible ranges
4. Inertial properties must be physically consistent (positive mass, valid inertia matrix)
5. Link names must be unique within a robot model
6. All referenced materials must be defined in the model
7. Gazebo plugins must be compatible with the target ROS 2 version