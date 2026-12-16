import type { ButtonProps } from "./Button.Types";
import styles from "./Button.Styles.module.css";

export function Button({
  variant = "primary",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  const classes = [styles.root, styles[variant], className].filter(Boolean).join(" ");
  return <button type={type} className={classes} {...props} />;
}
