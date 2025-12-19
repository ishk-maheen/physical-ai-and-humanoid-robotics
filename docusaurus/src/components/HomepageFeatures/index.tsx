import type {ReactNode} from 'react';
import clsx from 'clsx';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

// Type ko update kiya gaya hai takay ye image path (string) accept kare
type FeatureItem = {
  title: string;
  imgSrc: string; 
  description: ReactNode;
};

const FeatureList: FeatureItem[] = [
  {
    title: 'Module 1: The Robotic Nervous System (ROS 2)',
    imgSrc: '/img/module1.png',
    description: (
      <>
        Mastering the communication layer, nodes, and middleware that power humanoid movement.
      </>
    ),
  },
  {
    title: 'Module 2: The Digital Twin (Gazebo & Unity)',
    imgSrc: '/img/module2.png',
    description: (
      <>
        Building high-fidelity simulations to test AI models in a safe, virtual environment before deployment.
      </>
    ),
  },
  {
    title: 'Module 3: The AI-Robot Brain (NVIDIA Isaac™)',
    imgSrc: '/img/module3.png',
    description: (
      <>
        Leveraging GPU acceleration and NVIDIA Isaac ROS for real-time perception and world modeling.
      </>
    ),
  },
  {
    title: 'Module 4: Vision-Language-Action (VLA)',
    imgSrc: '/img/module4.png',
    description: (
      <>
        Integrating multimodal foundation models and completing the autonomous humanoid capstone project.
      </>
    ),
  },
];

function Feature({title, imgSrc, description}: FeatureItem) {
  return (
    <div className={clsx('col col--3')}>
      <div className="text--center">
        {/* Yahan Svg ki jagah img tag use kiya hai */}
        <img src={imgSrc} className={styles.featureImg} alt={title} />
      </div>
      <div className="text--center padding-horiz--md">
        <Heading as="h3">{title}</Heading>
        <p>{description}</p>
      </div>
    </div>
  );
}

export default function HomepageFeatures(): ReactNode {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}