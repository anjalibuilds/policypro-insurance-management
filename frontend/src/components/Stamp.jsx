export default function Stamp({ status }) {
  if (!status) return null
  return <span className={`stamp stamp-${status.toLowerCase()}`}>{status}</span>
}
