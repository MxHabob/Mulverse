"use client";
import React  from "react";

import { MotionProps, motion, useMotionValue, useSpring } from "framer-motion";
import styles from "./styles.module.scss";

import Image from "next/image";

const content = [
  {
    title: "creative direction",
    image: "/assets/asset 19.png",
  },
  {
    title: "visual identity",
    image: "/assets/asset 20.jpeg",
  },
  {
    title: "branding",
    image: "/assets/asset 21.jpeg",
  },
  {
    title: "website",
    image: "/assets/asset 22.gif",
  },
  {
    title: "digital design",
    image: "/assets/asset 23.png",
  },
  {
    title: "packing",
    image: "/assets/asset 24.jpeg",
  },
  {
    title: "community",
    image: "/assets/asset 25.png",
  },
];

const Featured2 = () => {
 
  const hover: MotionProps = {
    variants : {
      initial : { y : 0 },
      hover : { y : '-75%' }
    },
    whileHover : 'hover',
    transition : {
      duration : 0.5,
      ease : [0.6,0.05,-0.01,0.9]
    }
  }

  const spring = {
    stiffness : 150 , 
    damping : 15,
    mass : 0.2
  }

  const mousePosition = {
    x : useSpring(0 , spring),
    y : useSpring(0 , spring)
  }


  const mouseMove = (e : any) => {
    const { clientX , clientY } = e;
    const targetX = clientX - (window.innerWidth * 0.125);
    const targetY = clientY - (window.innerHeight * 0.40);
    mousePosition.x.set(targetX);
    mousePosition.y.set(targetY);
  }

  const show : MotionProps = {
    variants : {
      initial : { opacity : 0  },
      show : { opacity : 1 }
    },
    initial : 'initial',
    whileHover : 'show',
    transition : {
      duration : 0.5,
      ease : [0.6,0.05,0.01,0.9],
    }
  }

  return (
    <main className={styles.main}>
      <div className="h-full w-screen">
        {content.map((item, index) => (
          <div key={index}>
            <hr className="w-[90%] mx-auto opacity-40" />
            <div className="w-[90%] h-[40vh] mx-auto flex items-center justify-center relative" onMouseMove={mouseMove}>
              <div className="h-1/2 overflow-hidden">
                <motion.div {...hover}>
                  <motion.p>{item.title}</motion.p>
                  <motion.p className="translate-y-1/2 hidden md:flex">{item.title}</motion.p>
                </motion.div>  
              </div>

             

             <motion.div className="absolute w-full" {...show}>
              <motion.div className="bg-sky-400 lg:w-[250px] lg:h-[350px] rotate-12" style={{
                  x : mousePosition.x,
                  y : mousePosition.y,
                }}>
                  <Image 
                    src={item.image}
                    alt="image"
                    width={250}
                    height={350}
                    className="object-cover object-center lg:h-[350px] lg:w-[250px]"
                  />
                </motion.div>
             </motion.div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
};

export default Featured2;
