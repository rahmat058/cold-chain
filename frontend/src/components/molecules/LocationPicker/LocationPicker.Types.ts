export interface LocationPickerProps {
  id: string
  value: string
  placeholder: string
  disabled?: boolean
  invalid?: boolean
  onSelect: (districtName: string) => void
}
