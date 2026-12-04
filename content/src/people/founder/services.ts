import type { Service } from "./types";

const services: Service[] = [
  {
    color: "green",
    sticker: "camera",
    title: "AI / ML",
    services: [
      "PyTorch",
      "TensorFlow",
      "Deep Learning",
      "Computer Vision",
      "Dataset Creation",
      "Model Training",
      "AI Inference",
    ],
  },
  {
    color: "darkblue",
    sticker: "phone",
    title: "Backend",
    services: [
      "FastAPI",
      "Rust",
      "Nest.js",
      "APIs",
      "System Architecture",
      "WebSockets",
      "WebRTC",
    ],
  },
  {
    color: "orange",
    sticker: "smiley",
    title: "Frontend / Mobile",
    services: [
      "Next.js",
      "Svelte",
      "React Native",
      "Vite",
      "Three.js",
      "Real-time Interfaces",
    ],
  },
  {
    color: "maroon",
    sticker: "hand",
    title: "Data & Infrastructure",
    services: [
      "PostgreSQL",
      "Redis",
      "Docker",
      "Kubernetes",
      "Linux",
      "Nginx",
      "CI/CD",
    ],
  },
  {
    color: "pink",
    sticker: "heart",
    title: "Products",
    services: [
      "Authen",
      "Pharsy",
      "Safar",
      "PainFX",
      "Technical Leadership",
      "Product Building",
    ],
  },
];

export default services;
