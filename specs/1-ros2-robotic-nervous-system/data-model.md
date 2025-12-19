# Data Models: Module 1 - The Robotic Nervous System (ROS 2)

## Key Entities for ROS 2 Communication

### 1. ROS 2 Node
- **Description**: A process that performs computation in ROS 2
- **Attributes**: 
  - node_name: string (unique identifier for the node)
  - namespace: string (optional namespace for the node)
  - parameters: map<string, any> (node-specific parameters)
- **Relationships**: Communicates with other nodes via topics, services, and actions
- **State transitions**: Not applicable (nodes are computational processes)

### 2. Topic
- **Description**: A data stream for one-to-many communication
- **Attributes**:
  - topic_name: string (unique identifier for the topic)
  - message_type: string (type definition of messages on this topic)
  - qos_profile: object (quality of service settings)
- **Relationships**: Publishers publish to topics, subscribers subscribe to topics
- **State transitions**: Not applicable (topics are communication channels)

### 3. Service
- **Description**: A request-response communication pattern for one-to-one synchronous communication
- **Attributes**:
  - service_name: string (unique identifier for the service)
  - request_type: string (type definition for request messages)
  - response_type: string (type definition for response messages)
  - qos_profile: object (quality of service settings)
- **Relationships**: Service clients make requests, service servers provide responses
- **State transitions**: Not applicable (services are communication patterns)

### 4. Action
- **Description**: A communication pattern for long-running tasks with feedback
- **Attributes**:
  - action_name: string (unique identifier for the action)
  - goal_type: string (type definition for goal messages)
  - result_type: string (type definition for result messages)
  - feedback_type: string (type definition for feedback messages)
- **Relationships**: Action clients send goals and receive feedback/results, action servers process goals
- **State transitions**: Not applicable (actions are communication patterns)

### 5. Message
- **Description**: Data structure used for communication between nodes
- **Attributes**:
  - message_type: string (type definition of the message)
  - fields: array<field> (list of fields in the message)
  - timestamp: datetime (time when the message was created)
- **Relationships**: Used by topics, services, and actions for data exchange
- **State transitions**: Not applicable (messages are data containers)

### 6. Hardware Interface
- **Description**: Abstraction layer between ROS 2 and physical hardware
- **Attributes**:
  - interface_name: string (unique identifier for the interface)
  - hardware_type: string (type of hardware being interfaced)
  - communication_protocol: string (e.g., serial, USB, Ethernet)
  - parameters: map<string, any> (interface-specific configuration)
- **Relationships**: Connects ROS 2 nodes to physical sensors and actuators
- **State transitions**: Not applicable (interfaces are connection abstractions)

## Validation Rules

1. All node names must be unique within a ROS 2 domain
2. Topic names must follow ROS naming conventions (alphanumeric, underscores, starting with letter)
3. Message types must be properly defined in ROS 2 package structure
4. Service names must be unique within a ROS 2 domain
5. Action names must be unique within a ROS 2 domain
6. Hardware interfaces must properly validate connection to physical devices