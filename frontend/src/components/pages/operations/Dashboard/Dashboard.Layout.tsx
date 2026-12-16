import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/atoms";
import { loadDashboard } from "./Dashboard.Services";
import type { DashboardMetric } from "./Dashboard.Types";
import styles from "./Dashboard.Styles.module.css";

const metrics: DashboardMetric[] = [
  { key: "totalTrucks", label: "Total trucks", unit: "" },
  { key: "availableTrucks", label: "Available trucks", unit: "" },
  { key: "activeBookings", label: "Active bookings", unit: "" },
  { key: "activeEmergencies", label: "Active emergencies", unit: "" },
  { key: "pendingRescuePlans", label: "Pending rescue plans", unit: "" },
  { key: "totalPalletCapacity", label: "Total pallet capacity", unit: "pallets" },
  { key: "allocatedPallets", label: "Allocated pallets", unit: "pallets" },
  { key: "availablePallets", label: "Available pallets", unit: "pallets" },
];

export function Dashboard() {
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["dashboard", "overview"],
    queryFn: loadDashboard,
    retry: false,
  });

  if (isPending) {
    return (
      <section className={styles.root} aria-busy="true" aria-live="polite">
        <p className={styles.state}>Loading operations overview…</p>
      </section>
    );
  }

  if (isError) {
    return (
      <section className={styles.root}>
        <header className={styles.header}>
          <h1 className={styles.title}>Operations overview</h1>
        </header>
        <div className={styles.error} role="alert">
          <p>{error instanceof Error ? error.message : "Unable to load the dashboard."}</p>
          <Button variant="secondary" disabled={isFetching} onClick={() => void refetch()}>
            {isFetching ? "Retrying…" : "Retry"}
          </Button>
        </div>
      </section>
    );
  }

  if (!data || (data.totalTrucks === 0 && data.totalPalletCapacity === 0)) {
    return (
      <section className={styles.root}>
        <header className={styles.header}>
          <h1 className={styles.title}>Operations overview</h1>
        </header>
        <p className={styles.state}>No fleet data yet. Seed or add trucks to see live capacity.</p>
      </section>
    );
  }

  return (
    <section className={styles.root}>
      <header className={styles.header}>
        <h1 className={styles.title}>Operations overview</h1>
        <p className={styles.subtitle}>Live capacity, bookings and incident summary from the API.</p>
      </header>
      <div className={styles.grid}>
        {metrics.map((metric) => (
          <article key={metric.key} className={styles.card}>
            <p className={styles.label}>{metric.label}</p>
            <p className={styles.value}>
              {data[metric.key]}
              {metric.unit ? <span className={styles.unit}>{metric.unit}</span> : null}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
