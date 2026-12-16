import type { MainLayoutProps, OperationsSection } from "./MainLayout.Types";
import styles from "./MainLayout.Styles.module.css";

const navItems: Array<{ key: OperationsSection; label: string; icon: string }> = [
  { key: "overview", label: "Overview", icon: "dashboard" },
  { key: "trucks", label: "Trucks", icon: "truck" },
  { key: "bookings", label: "Bookings", icon: "bookings" },
  { key: "emergencies", label: "Emergencies", icon: "alerts" },
  { key: "rescue", label: "Rescue plans", icon: "rescue-planner" },
  { key: "audit", label: "Audit log", icon: "reports" },
];

export function MainLayout({ active, onNavigate, children }: MainLayoutProps) {
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <img className={styles.brandMark} src="/brand/coldchain-mark.svg" alt="" aria-hidden="true" />
          <span className={styles.brandName}>ColdChain Pro</span>
        </div>
        <nav className={styles.nav} aria-label="Operations sections">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={[styles.navItem, active === item.key ? styles.navItemActive : ""]
                .filter(Boolean)
                .join(" ")}
              aria-current={active === item.key ? "page" : undefined}
              onClick={() => onNavigate(item.key)}
            >
              <img className={styles.navIcon} src={`/icons/${item.icon}.svg`} alt="" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <div className={styles.body}>
        <header className={styles.topbar}>
          <span className={styles.topbarTitle}>Operations console</span>
          <span className={styles.actor}>Dispatcher: dispatcher-demo</span>
        </header>
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
