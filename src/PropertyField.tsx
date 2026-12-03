export function PropertyField({
  label,
  value = '',
  multiline = false,
}: {
  label: string
  value?: string
  multiline?: boolean
}) {
  return (
    <label className="q-property">
      <span>{label}</span>
      {multiline ? <textarea readOnly rows={2} value={value} /> : <input readOnly value={value} />}
    </label>
  )
}
