"use client";

import { useState } from "react";
import { Dashboard } from "@/components/pages";
import { MainLayout, type OperationsSection } from "@/components/templates";
import styles from "./Console.Styles.module.css";

const sectionTitles: Record<OperationsSection, string> = {
  overview: "Operations overview",
  trucks: "Trucks",
  bookings: "Bookings",
  emergencies: "Emergencies",
  rescue: "Rescue plans",
  audit: "Audit log",
};

export default function OperationsConsolePage() {
  const [active, setActive] = useState<OperationsSection>("overview");

  return (
    <MainLayout active={active} onNavigate={setActive}>
      {active === "overview" ? (
        <Dashboard />
      ) : (
        <section className={styles.placeholder} aria-labelledby="placeholder-title">
          <h1 id="placeholder-title">{sectionTitles[active]}</h1>
          <p>This screen is scaffolded from the PRD and will be wired in the frontend phase.</p>
        </section>
      )}
    </MainLayout>
  );
}
