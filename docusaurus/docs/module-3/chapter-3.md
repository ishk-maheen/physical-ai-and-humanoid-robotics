---
sidebar_position: 3
---

# Foundation Models for Robot Control

## Introduction to Foundation Models in Robotics

Foundation models, particularly large language models (LLMs) and vision-language models (VLMs), are revolutionizing robotics by enabling natural interaction with robotic systems and high-level task planning. Unlike traditional robotics approaches that require manual programming for each task, foundation models can interpret natural language commands and generate executable robot behaviors.

In the context of robotics, foundation models serve as the "cognitive layer" that translates high-level human instructions into low-level robot actions. This chapter explores how to integrate these models with robot control systems using the Isaac ecosystem.

## Understanding Vision-Language Models (VLMs)

Vision-Language Models form the bridge between perception and reasoning in modern AI-robotics systems. These models can simultaneously process visual information and language, enabling:

- Natural language instruction following
- Visual question answering
- Task planning from visual context
- Multi-modal decision making

### Example Integration Architecture

```mermaid
graph TB
    A[Natural Language Command] --> B(Foundation Model)
    C[Robot Perception System] --> B
    B --> D(Task Planning)
    D --> E(Motion Planning)
    E --> F[Robot Controller]
    
    style B fill:#4CAF50,stroke:#388E3C,stroke-width:2px,color:#fff
```

## Connecting Foundation Models to ROS 2

Connecting foundation models to ROS 2 systems requires careful consideration of data flow, timing constraints, and safety mechanisms. Here's a basic architecture for the connection:

```python
# Foundation Model Interface Node
import rclpy
from rclpy.node import Node
from std_msgs.msg import String
from sensor_msgs.msg import Image
from geometry_msgs.msg import Pose
from cv_bridge import CvBridge
import numpy as np
import requests
import json
from threading import Thread
import time

class FoundationModelInterfaceNode(Node):
    def __init__(self):
        super().__init__('foundation_model_interface')
        
        # Subscription to user commands (natural language)
        self.command_sub = self.create_subscription(
            String,
            '/user_command',
            self.command_callback,
            1)
        
        # Subscription to robot state information
        self.state_sub = self.create_subscription(
            String,
            '/robot_state',
            self.state_callback,
            10)
        
        # Publishers for planned actions and robot commands
        self.action_pub = self.create_publisher(String, '/planned_actions', 10)
        self.cmd_pub = self.create_publisher(String, '/robot_command', 10)
        
        # Subscription for camera data for vision-language tasks
        self.camera_sub = self.create_subscription(
            Image,
            '/camera/rgb/image_raw',
            self.camera_callback,
            1)
        
        # Internal state
        self.current_state = {}
        self.cv_bridge = CvBridge()
        self.pending_command = None
        self.model_thread = None
        
        # Configuration for the foundation model
        self.model_endpoint = self.declare_parameter(
            'model_endpoint', 
            'http://localhost:8000/v1/chat/completions'
        ).value
        self.model_name = self.declare_parameter('model_name', 'llava').value
        
        self.get_logger().info('Foundation Model Interface initialized')

    def command_callback(self, msg):
        """Handle incoming natural language commands"""
        self.pending_command = msg.data
        self.get_logger().info(f'Received command: {msg.data}')
        
        # Process the command in a separate thread to avoid blocking
        if self.model_thread is None or not self.model_thread.is_alive():
            self.model_thread = Thread(target=self.process_command_with_model)
            self.model_thread.start()

    def state_callback(self, msg):
        """Handle robot state updates"""
        try:
            self.current_state = json.loads(msg.data)
        except json.JSONDecodeError:
            self.get_logger().error('Invalid robot state JSON received')

    def camera_callback(self, msg):
        """Handle incoming camera data for vision-language processing"""
        self.current_camera_image = msg

    def process_command_with_model(self):
        """Process command using the foundation model"""
        if not self.pending_command:
            return
            
        command = self.pending_command
        self.pending_command = None
        
        try:
            # Prepare context for the model
            context = self.build_context(command)
            
            # Call the foundation model
            response = self.call_foundation_model(context)
            
            # Parse the model response
            actions = self.parse_model_response(response)
            
            # Publish planned actions
            if actions:
                actions_msg = String()
                actions_msg.data = json.dumps(actions)
                self.action_publisher.publish(actions_msg)
                
                # Convert to robot commands
                for action in actions:
                    cmd_msg = String()
                    cmd_msg.data = json.dumps(action)
                    self.cmd_pub.publish(cmd_msg)
                    
        except Exception as e:
            self.get_logger().error(f'Error processing command with foundation model: {e}')
    
    def build_context(self, command):
        """Build context combining user command, robot state, and visual input"""
        context = {
            'command': command,
            'robot_state': self.current_state,
            'timestamp': time.time(),
            'instruction': (
                'You are a robot commander. Interpret the human command and return '
                'a sequence of robot actions in JSON format. Each action should have '
                'a type (e.g., "navigate", "grasp", "inspect") and parameters. '
                'Only return valid JSON, nothing else.'
            )
        }
        
        # Add visual context if available
        if hasattr(self, 'current_camera_image'):
            # Convert image to base64 for API call (simplified)
            # In practice, you'd encode the image appropriately
            context['visual_context'] = 'image_data_placeholder'
        
        return context

    def call_foundation_model(self, context):
        """Call the foundation model API with the provided context"""
        headers = {
            'Content-Type': 'application/json'
        }
        
        # Prepare the model request
        model_request = {
            'model': self.model_name,
            'messages': [
                {'role': 'system', 'content': context['instruction']},
                {'role': 'user', 'content': f"Command: {context['command']}\n\nRobot state: {context['robot_state']}"},
            ],
            'temperature': 0.1,
            'max_tokens': 500
        }
        
        try:
            response = requests.post(
                self.model_endpoint,
                headers=headers,
                json=model_request,
                timeout=30
            )
            
            if response.status_code == 200:
                result = response.json()
                return result['choices'][0]['message']['content']
            else:
                self.get_logger().error(f'Foundation model API returned {response.status_code}: {response.text}')
                return None
        except requests.exceptions.RequestException as e:
            self.get_logger().error(f'Error calling foundation model: {e}')
            return None

    def parse_model_response(self, response_text):
        """Parse the foundation model response into executable actions"""
        if not response_text:
            return []
            
        try:
            # Attempt to extract JSON from response (model might include extra text)
            start_idx = response_text.find('{')
            end_idx = response_text.rfind('}') + 1
            
            if start_idx != -1 and end_idx != -1:
                json_str = response_text[start_idx:end_idx]
                actions = json.loads(json_str)
                
                # Ensure it's a list of actions
                if isinstance(actions, dict) and 'actions' in actions:
                    return actions['actions']
                elif isinstance(actions, list):
                    return actions
                else:
                    # If it's a single action, wrap in a list
                    return [actions]
            else:
                self.get_logger().error(f'Could not extract JSON from model response: {response_text}')
                return []
        except json.JSONDecodeError as e:
            self.get_logger().error(f'Could not parse model response as JSON: {e}')
            self.get_logger().debug(f'Response text: {response_text}')
            return []

def main(args=None):
    rclpy.init(args=args)
    node = FoundationModelInterfaceNode()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down foundation model interface')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Safety Considerations for Foundation Model Control

Because foundation models can generate unpredictable outputs, safety considerations are paramount:

```python
# Safe Foundation Model Interface
import rclpy
from rclpy.node import Node
from std_msgs.msg import String
from builtin_interfaces.msg import Duration
import json
import re
from enum import Enum

class SafetyLevel(Enum):
    LOW = 1
    MEDIUM = 2
    HIGH = 3
    CRITICAL = 4

class SafeFoundationNode(Node):
    def __init__(self):
        super().__init__('safe_foundation_interface')
        
        self.command_sub = self.create_subscription(
            String,
            '/unsafe_user_command',
            self.unsafe_command_callback,
            10)
        
        self.safe_cmd_pub = self.create_publisher(String, '/safe_robot_command', 10)
        
        # Define safety constraints
        self.safety_constraints = {
            'forbidden_actions': [
                'shutdown', 'kill', 'terminate', 'power_off', 
                'emergency_stop', 'panic', 'crash', 'destroy'
            ],
            'allowed_movement': {
                'max_linear_velocity': 0.5,  # m/s
                'max_angular_velocity': 0.5,  # rad/s
                'work_area_bounds': {
                    'x': (-5.0, 5.0),
                    'y': (-5.0, 5.0),
                    'z': (0.0, 3.0)
                }
            }
        }
        
        self.get_logger().info('Safe foundation model interface initialized')

    def unsafe_command_callback(self, msg):
        """Handle incoming commands with safety filtering"""
        raw_command = msg.data
        
        # Filter through safety mechanisms
        safe_actions = self.filter_command(raw_command)
        
        if safe_actions:
            for action in safe_actions:
                cmd_msg = String()
                cmd_msg.data = json.dumps(action)
                self.safe_cmd_publisher.publish(cmd_msg)
        else:
            self.get_logger().warn('Command contained no safe actions after filtering')

    def filter_command(self, raw_command):
        """Apply safety filters to the model-generated command"""
        try:
            # Parse the command
            if raw_command.startswith('{') or raw_command.startswith('['):
                parsed_command = json.loads(raw_command)
            else:
                # If it's not JSON, try to extract action from natural language
                parsed_command = self.extract_action_from_text(raw_command)
        except json.JSONDecodeError:
            self.get_logger().error(f'Invalid JSON command: {raw_command}')
            return []
        
        # Ensure parsed_command is a list of actions
        if isinstance(parsed_command, dict):
            parsed_command = [parsed_command]
        elif not isinstance(parsed_command, list):
            self.get_logger().error(f'Invalid command format: {parsed_command}')
            return []
        
        safe_actions = []
        for action in parsed_command:
            if self.is_action_safe(action):
                validated_action = self.validate_and_normalize_action(action)
                if validated_action:
                    safe_actions.append(validated_action)
            else:
                self.get_logger().warn(f'Unsafe action filtered: {action}')
        
        return safe_actions

    def is_action_safe(self, action):
        """Check if an action meets safety criteria"""
        action_type = action.get('type', '').lower()
        
        # Check for forbidden actions
        if any(forbidden in action_type for forbidden in self.safety_constraints['forbidden_actions']):
            return False
            
        # Check movement constraints
        if action_type in ['move', 'navigate', 'go_to', 'travel']:
            target = action.get('target', {})
            if 'position' in target:
                pos = target['position']
                bounds = self.safety_constraints['allowed_movement']['work_area_bounds']
                
                if (not (bounds['x'][0] <= pos.get('x', 0) <= bounds['x'][1]) or
                    not (bounds['y'][0] <= pos.get('y', 0) <= bounds['y'][1]) or
                    not (bounds['z'][0] <= pos.get('z', 0) <= bounds['z'][1])):
                    return False
                    
        # Check velocity constraints
        if action_type in ['move', 'navigate']:
            velocity = action.get('velocity', {})
            max_lin_vel = self.safety_constraints['allowed_movement']['max_linear_velocity']
            max_ang_vel = self.safety_constraints['allowed_movement']['max_angular_velocity']
            
            if velocity.get('linear', 0) > max_lin_vel or velocity.get('angular', 0) > max_ang_vel:
                return False
        
        return True

    def validate_and_normalize_action(self, action):
        """Validate and normalize action parameters"""
        validated_action = action.copy()
        
        # Normalize action type
        action_type = validated_action.get('type', '').lower()
        normalized_type = self.normalize_action_type(action_type)
        validated_action['type'] = normalized_type
        
        # Validate parameters based on action type
        if normalized_type == 'navigate':
            target = validated_action.get('target', {})
            if 'position' in target:
                pos = target['position']
                # Ensure position is valid numeric values
                if not all(isinstance(pos.get(key, 0), (int, float)) for key in ['x', 'y', 'z']):
                    self.get_logger().error(f'Invalid position coordinates: {pos}')
                    return None
        
        return validated_action

    def normalize_action_type(self, action_type):
        """Normalize action type to standard values"""
        mapping = {
            'move_to': 'navigate',
            'go_to': 'navigate',
            'travel_to': 'navigate',
            'pick_up': 'grasp',
            'take': 'grasp',
            'grab': 'grasp',
            'look_at': 'orient',
            'face': 'orient',
            'turn_to': 'orient'
        }
        
        return mapping.get(action_type, action_type)

def main(args=None):
    rclpy.init(args=args)
    node = SafeFoundationNode()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down safe foundation interface')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Large Language Model Integration Patterns

Different approaches to integrating LLMs with robotic systems:

### 1. Prompt Engineering for Robotics

Creating effective prompts that result in robot-appropriate outputs:

```python
class RobotPromptEngineer:
    """Utility class for engineering effective prompts for robotic tasks"""
    
    def __init__(self):
        self.role_context = (
            "You are an expert roboticist commanding a mobile manipulator robot. "
            "The robot has a mobile base, a 7-DOF manipulator arm, RGB-D camera, "
            "and 2-finger gripper. Respond only with valid JSON actions."
        )
    
    def create_task_prompt(self, natural_language, robot_state, environment_context):
        """Create a structured prompt for a specific robotic task"""
        
        # Example for a pick-and-place task
        if 'pick' in natural_language.lower() and 'place' in natural_language.lower():
            return self._create_pick_place_prompt(natural_language, robot_state, environment_context)
        
        # Example for navigation task
        elif any(word in natural_language.lower() for word in ['go to', 'navigate', 'move to', 'reach']):
            return self._create_navigation_prompt(natural_language, robot_state, environment_context)
        
        # Default generic prompt
        else:
            return self._create_generic_prompt(natural_language, robot_state, environment_context)
    
    def _create_pick_place_prompt(self, command, robot_state, env_context):
        """Create prompt specific to pick-and-place operations"""
        prompt = f"""{self.role_context}

Task: {command}

Current Robot State:
- Position: {robot_state.get('position', 'Unknown')}
- Battery Level: {robot_state.get('battery_level', 'N/A')}%
- Gripper Status: {robot_state.get('gripper_status', 'Unknown')}
- Arm Position: {robot_state.get('arm_position', 'Unknown')}

Environment Context:
- Objects nearby: {env_context.get('objects', 'None detected')}
- Obstacles: {env_context.get('obstacles', 'None reported')}
- Workspace map: {env_context.get('workspace_map', 'Not available')}

INSTRUCTIONS:
1. Respond ONLY with valid JSON describing robot actions
2. Break complex tasks into simple sequential steps
3. Each action must have a "type" field (navigate, detect_object, approach_object, grasp, retract, navigate, place)
4. Include safety checks between major movements
5. Use position and orientation values relative to robot's coordinate frame

EXAMPLE OUTPUT FORMAT:
{{
  "actions": [
    {{
      "type": "navigate",
      "target": {{
        "position": {{ "x": 1.5, "y": 0.0, "z": 0.0 }},
        "orientation": {{ "w": 1.0, "x": 0.0, "y": 0.0, "z": 0.0 }}
      }},
      "description": "Move to object pickup location"
    }},
    {{
      "type": "detect_object",
      "target_object": "red_cube",
      "timeout": 5.0,
      "description": "Locate the red cube"
    }}
  ]
}}

BEGIN YOUR RESPONSE WITH THE JSON FOR THE REQUESTED ACTION:"""
        return prompt

    def _create_navigation_prompt(self, command, robot_state, env_context):
        """Create prompt specific to navigation tasks"""
        prompt = f"""{self.role_context}

Navigation Task: {command}

Current Position: {robot_state.get('position', 'Unknown')}
Battery Level: {robot_state.get('battery_level', 'N/A')}%
Known Obstacles: {env_context.get('obstacles', 'None reported')}
Available Routes: {env_context.get('routes', 'Unknown')}

INSTRUCTIONS:
1. Respond ONLY with valid JSON describing navigation sequence
2. Include path planning with obstacle avoidance
3. Each navigation action must have position coordinates
4. Add safety checks at waypoints

RESPOND ONLY WITH VALID JSON FOR NAVIGATION ACTIONS:"""
        return prompt

    def _create_generic_prompt(self, command, robot_state, env_context):
        """Create general-purpose prompt"""
        prompt = f"""{self.role_context}

User Command: {command}

Robot State:
- Position: {robot_state.get('position', 'Unknown')}
- Available Actions: {robot_state.get('capabilities', 'Unknown')}

Environment:
- Objects: {env_context.get('objects', 'None detected')}
- Constraints: {env_context.get('constraints', 'None specified')}

INSTRUCTIONS:
1. Respond ONLY with valid JSON describing robot actions
2. Break task into step-by-step sequence
3. Each action must have "type" and appropriate parameters

RETURN ONLY THE JSON FOR THE ROBOT ACTIONS:"""
        return prompt
```

### 2. Chain-of-Thought Reasoning for Complex Tasks

Implementing multi-step reasoning for complex robotic tasks:

```python
# Chain of Thought Reasoning Node
import rclpy
from rclpy.node import Node
from std_msgs.msg import String
from geometry_msgs.msg import Pose
import json

class ChainOfThoughtNode(Node):
    def __init__(self):
        super().__init__('chain_of_thought_node')
        
        self.command_sub = self.create_subscription(
            String,
            '/cot_command',
            self.command_callback,
            1)
        
        self.action_pub = self.create_publisher(String, '/cot_actions', 10)
        
        self.reasoning_history = []
        self.max_history = 10
        self.get_logger().info('Chain of Thought reasoning node initialized')

    def command_callback(self, msg):
        """Process command with chain-of-thought reasoning"""
        command = msg.data
        
        # Add current command to history
        self.reasoning_history.append({
            'timestamp': self.get_clock().now().nanoseconds / 1e9,
            'command': command,
            'step': 'received'
        })
        
        if len(self.reasoning_history) > self.max_history:
            self.reasoning_history.pop(0)
        
        # Perform chain of thought reasoning
        actions = self.perform_chain_of_thought_reasoning(command)
        
        # Publish actions
        if actions:
            actions_msg = String()
            actions_msg.data = json.dumps({
                'actions': actions,
                'reasoning_trace': self.reasoning_history[-1]
            })
            self.action_publisher.publish(actions_msg)

    def perform_chain_of_thought_reasoning(self, command):
        """Perform step-by-step reasoning for complex tasks"""
        
        # Step 1: Task decomposition
        self.reasoning_history.append({
            'timestamp': self.get_clock().now().nanoseconds / 1e9,
            'step': 'decomposition',
            'details': f'Decomposing command: {command}'
        })
        
        subtasks = self.decompose_task(command)
        
        # Step 2: Context analysis for each subtask
        self.reasoning_history.append({
            'timestamp': self.get_clock().now().nanoseconds / 1e9,
            'step': 'context_analysis',
            'details': f'Analyzing context for {len(subtasks)} subtasks'
        })
        
        # Step 3: Action generation for each subtask
        actions = []
        for idx, subtask in enumerate(subtasks):
            self.reasoning_history.append({
                'timestamp': self.get_clock().now().nanoseconds / 1e9,
                'subtask': idx + 1,
                'step': 'action_generation',
                'details': f'Generating actions for: {subtask}'
            })
            
            task_actions = self.generate_actions_for_subtask(subtask)
            actions.extend(task_actions)
        
        # Step 4: Action validation and sequencing
        self.reasoning_history.append({
            'timestamp': self.get_clock().now().nanoseconds / 1e9,
            'step': 'validation',
            'details': f'Validating sequence of {len(actions)} actions'
        })
        
        validated_actions = self.validate_action_sequence(actions)
        
        return validated_actions

    def decompose_task(self, command):
        """Decompose a complex command into simple subtasks"""
        # In a real implementation, this would use an LLM to decompose the task
        # For this example, we'll use simple heuristics
        command_lower = command.lower()
        
        if 'clean' in command_lower or 'tidy' in command_lower:
            return [
                "Survey the area to identify objects requiring action",
                "Approach the first target object", 
                "Manipulate the object as needed",
                "Move to next target object",
                "Repeat until area is clean"
            ]
        elif 'assemble' in command_lower or 'build' in command_lower:
            return [
                "Retrieve required components",
                "Position components for assembly",
                "Perform assembly sequence",
                "Verify assembly quality"
            ]
        elif 'inspect' in command_lower or 'check' in command_lower:
            return [
                "Navigate to inspection location",
                "Acquire sensor data",
                "Analyze sensor data",
                "Report findings"
            ]
        else:
            # Default: simple navigation and manipulation
            return [
                "Determine required action for: " + command,
                "Plan path to relevant location",
                "Execute action sequence",
                "Verify completion"
            ]

    def generate_actions_for_subtask(self, subtask):
        """Generate specific robot actions for a subtask"""
        # In a real implementation, this would use an LLM to generate actions
        # For this example, we'll map subtask descriptions to action sequences
        actions = []
        
        if 'approach' in subtask.lower() or 'navigate' in subtask.lower():
            actions.append({
                'type': 'navigate',
                'target': {'position': {'x': 1.0, 'y': 0.0, 'z': 0.0}},
                'description': f'Moving to target for: {subtask}'
            })
        elif 'manipulate' in subtask.lower() or 'grasp' in subtask.lower():
            actions.append({
                'type': 'grasp',
                'target_object': 'target_item',
                'description': f'Grasping as instructed: {subtask}'
            })
        elif 'analyze' in subtask.lower() or 'sensor' in subtask.lower():
            actions.append({
                'type': 'capture_sensor_data',
                'sensor_types': ['rgb', 'depth', 'thermal'],
                'description': f'Capturing sensor data for: {subtask}'
            })
        elif 'retrieve' in subtask.lower() or 'get' in subtask.lower():
            actions.append({
                'type': 'navigate',
                'target': {'position': {'x': 2.0, 'y': 1.0, 'z': 0.0}},
                'description': f'Navigating to retrieve components'
            })
            actions.append({
                'type': 'grasp',
                'target_object': 'component_part',
                'description': f'Retrieving component'
            })
        else:
            # Default action for unrecognized subtasks
            actions.append({
                'type': 'idle',
                'description': f'Awaiting clarification for subtask: {subtask}',
                'requires_user_input': True
            })
        
        return actions

    def validate_action_sequence(self, actions):
        """Validate that the action sequence is safe and executable"""
        validated_actions = []
        
        for action in actions:
            # Basic safety validation
            if action['type'] in ['navigate', 'move_to']:
                # Verify target position is within safe bounds
                target = action.get('target', {})
                if 'position' in target:
                    pos = target['position']
                    # Basic check for reasonable coordinates
                    if abs(pos.get('x', 0)) > 20 or abs(pos.get('y', 0)) > 20:
                        self.get_logger().warn(f'Skipping action with unsafe position: {pos}')
                        continue  # Skip unsafe action
                        
            validated_actions.append(action)
        
        return validated_actions

def main(args=None):
    rclpy.init(args=args)
    node = ChainOfThoughtNode()
    
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        node.get_logger().info('Shutting down chain of thought node')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Practical Exercise: Natural Language Command Processing

Create a simple system that accepts natural language commands and converts them to robot actions:

1. Listen for commands on `/human_command` topic
2. Process the command with a foundation model
3. Output robot-appropriate actions to `/robot_tasks` topic
4. Include safety filtering to prevent dangerous commands

Try implementing this exercise by extending the examples in this chapter. Consider:

- How to handle ambiguous commands
- How to ask for clarification when needed
- How to validate that generated actions are safe
- How to handle errors in foundation model responses

## Summary

This chapter explored the integration of foundation models with robotic systems, focusing on large language models and vision-language models for high-level robot control. We covered:

- Architecture for connecting foundation models to ROS 2 systems
- Safety considerations when using AI models for robot control
- Prompt engineering techniques for robotics applications
- Chain-of-thought reasoning for complex tasks
- Practical implementation patterns for natural language command processing

Foundation models provide a powerful interface between human operators and robotic systems, enabling natural language interaction and high-level task planning. However, they require careful safety considerations to prevent unintended behaviors.

In the next chapter, we'll explore reinforcement learning techniques specifically tailored for robotic manipulation and navigation tasks.