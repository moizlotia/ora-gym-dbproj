// Coloured label for a status such as Active, Overdue or Booked
export default function Badge({ value }) {
  if (!value) return null;
  return <span className={`badge badge-${String(value).replace(/\s/g, '')}`}>{value}</span>;
}
