// Shows the success or error message passed back in the page URL
// (e.g. /customers?error=... after a form is submitted)
export default function Flash({ params }) {
  if (params?.error) return <div className="flash flash-error">{params.error}</div>;
  if (params?.ok) return <div className="flash flash-ok">{params.ok}</div>;
  return null;
}
