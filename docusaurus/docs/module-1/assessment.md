---
sidebar_position: 7
---

# Module 1 Assessment Quiz

## Test Your Knowledge

Complete this assessment to verify your understanding of ROS 2 fundamentals.

### Question 1
What is the primary purpose of Quality of Service (QoS) policies in ROS 2?

A) To define the programming language used for nodes
B) To determine how data is delivered between publishers and subscribers
C) To specify the physical hardware requirements
D) To set the licensing terms for the code

### Question 2
Which of the following is NOT a communication pattern in ROS 2?

A) Topics
B) Services
C) Actions
D) Functions

### Question 3
What does the "reliable" QoS reliability policy guarantee?

A) Messages are delivered in order only
B) Messages are delivered within a specific time
C) Messages are guaranteed to be delivered, with retransmissions if needed
D) Messages are compressed before transmission

### Question 4
Which DDS implementation is the reference implementation for ROS 2?

A) Cyclone DDS
B) RTI Connext DDS
C) Fast DDS (formerly Fast RTPS)
D) eProsima DDS

### Question 5
What is the role of the hardware_interface::SystemInterface in ROS 2 Control?

A) To publish sensor data to ROS topics
B) To serve as the abstraction layer that communicates with physical hardware
C) To manage the lifecycle of ROS nodes
D) To handle inter-process communication

### Question 6
Which command would you use to run a ROS 2 node called "my_node" in a package called "my_package"?

A) ros2 run my_node my_package
B) ros2 run my_package my_node
C) ros2 execute my_package my_node
D) ros2 launch my_package my_node

### Question 7
What is the purpose of the "latching" or "transient_local" durability policy?

A) To ensure the publisher keeps running
B) To make late-joining subscribers receive the last published value
C) To prevent memory leaks
D) To encrypt the communication

### Question 8
Which of these is a valid QoS history policy?

A) KEEP_FIRST and KEEP_LAST
B) KEEP_ALL and KEEP_LAST
C) KEEP_ONE and KEEP_NONE
D) KEEP_LATEST and KEEP_OLDEST

### Question 9
In ROS 2 Control, what does a "controller" do?

A) Manages the hardware interfaces
B) Implements specific control behaviors (position, velocity, effort, etc.)
C) Handles inter-node communication
D) Monitors system resources

### Question 10
What is the purpose of parameters in ROS 2 nodes?

A) To permanently store data
B) To allow configuration without recompilation
C) To define communication protocols
D) To manage memory allocation

---

## Answer Key

1. B) To determine how data is delivered between publishers and subscribers
2. D) Functions
3. C) Messages are guaranteed to be delivered, with retransmissions if needed
4. C) Fast DDS (formerly Fast RTPS)
5. B) To serve as the abstraction layer that communicates with physical hardware
6. B) ros2 run my_package my_node
7. B) To make late-joining subscribers receive the last published value
8. B) KEEP_ALL and KEEP_LAST
9. B) Implements specific control behaviors (position, velocity, effort, etc.)
10. B) To allow configuration without recompilation