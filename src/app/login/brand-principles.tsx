"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./auth-layout.module.css";

const principles = [
  {
    label: "Care",
    title: "People come first.",
    description: "Thoughtful support makes space for everyone to do their best work.",
  },
  {
    label: "Clarity",
    title: "The next step feels clear.",
    description: "Useful tools and shared context help good work move forward.",
  },
  {
    label: "Growth",
    title: "Progress adds up.",
    description: "Small wins create the confidence to take on what comes next.",
  },
];

export function BrandPrinciples() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = principles[activeIndex];

  return (
    <section aria-label="What SHL values" className={styles.principleCard}>
      <div className={styles.principleTopline}>
        <span className={styles.principleEyebrow}>
          <i aria-hidden="true" /> A people-first practice
        </span>
        <span aria-label={`Principle ${activeIndex + 1} of ${principles.length}`} className={styles.principlePosition}>
          0{activeIndex + 1} <i aria-hidden="true">/</i> 0{principles.length}
        </span>
      </div>

      <h3 aria-live="polite" className={styles.principleTitle}>{active.title}</h3>
      <p className={styles.principleDescription}>{active.description}</p>

      <div aria-label="Choose a principle" className={styles.principleTabs} role="group">
        {principles.map((principle, index) => (
          <button
            aria-pressed={activeIndex === index}
            className={styles.principleTab}
            key={principle.label}
            onClick={() => setActiveIndex(index)}
            type="button"
          >
            {principle.label}
            {activeIndex === index && <ArrowUpRight aria-hidden="true" size={13} strokeWidth={2} />}
          </button>
        ))}
      </div>
    </section>
  );
}
