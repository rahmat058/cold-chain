import { buttonClassName } from './Button.Utils'
import type { ButtonProps } from './Button.Types'

export function Button({ variant = 'primary', size = 'md', type = 'button', className, ...props }: ButtonProps) {
  return <button type={type} className={buttonClassName(variant, size, className)} {...props} />
}
