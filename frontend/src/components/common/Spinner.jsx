export default function Spinner({ label = "Loading" }) {
  return <span className="spinner" role="img" aria-label={label} />;
}
