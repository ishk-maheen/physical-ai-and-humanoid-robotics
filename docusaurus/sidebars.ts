import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */
const sidebars: SidebarsConfig = {
  // By default, Docusaurus generates a sidebar from the docs folder structure
  tutorialSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Tutorial Basics',
      items: ['tutorial-basics/create-a-document'],
    },
    {
      type: 'category',
      label: 'Tutorial Extras',
      items: ['tutorial-extras/manage-docs-versions'],
    },
    {
      type: 'category',
      label: 'Module 1: The Robotic Nervous System (ROS 2)',
      items: [
        'module-1/introduction',
        'module-1/chapter-1',
        'module-1/chapter-2',
        'module-1/chapter-3',
        'module-1/chapter-4',
        'module-1/chapter-5',
        'module-1/summary',
        'module-1/assessment'
      ],
    },
    {
      type: 'category',
      label: 'Module 2: The Digital Twin (Gazebo & Unity)',
      items: [
        'module-2/introduction',
        'module-2/chapter-1',
        'module-2/chapter-2',
        'module-2/chapter-3',
        'module-2/chapter-4',
        'module-2/chapter-5',
        'module-2/summary',
        'module-2/assessment'
      ],
    },
    {
      type: 'category',
      label: 'Module 3: The AI-Robot Brain (NVIDIA Isaac™)',
      items: [
        'module-3/introduction',
        'module-3/chapter-1',
        'module-3/chapter-2',
        'module-3/chapter-3',
        'module-3/chapter-4',
        'module-3/chapter-5',
        'module-3/summary',
        'module-3/assessment'
      ],
    },
    {
      type: 'category',
      label: 'Module 4: Vision-Language-Action (VLA) & Capstone Project',
      items: [
        'module-4/introduction',
        'module-4/chapter-1',
        'module-4/chapter-2',
        'module-4/chapter-3',
        'module-4/chapter-4',
        'module-4/chapter-5',
        'module-4/summary',
        'module-4/assessment'
      ],
    }
  ],

  // But you can create a sidebar manually
  /*
  tutorialSidebar: [
    'intro',
    'hello',
    {
      type: 'category',
      label: 'Tutorial',
      items: ['tutorial-basics/create-a-document'],
    },
  ],
   */
};

export default sidebars;
