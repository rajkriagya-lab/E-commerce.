import Spinner from "./Spinner"

export default function Loader({ message = "Loading…", fullScreen = false }) {
  return (
    <div className={`loader ${fullScreen ? "loader-fullscreen" : ""}`} role="status">
      <Spinner />
      <span>{message}</span>
    </div>
  );
}
