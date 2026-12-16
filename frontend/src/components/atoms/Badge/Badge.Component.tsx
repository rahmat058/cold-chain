import type { BadgeProps } from "./Badge.Types";
import styles from "./Badge.Styles.module.css";

export function Badge({ label, tone = "neutral" }: BadgeProps) {
  const classes = [styles.root, styles[tone]].filter(Boolean).join(" ");
  return <span className={classes}>{label}</span>;
}
