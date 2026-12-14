import { Truck } from "lucide-react";
import { Link } from "react-router-dom";

export default function AnnouncementBar() {
  return (
    <div className="announcement-bar">
      <div className="store-container">
        <span>
          <Truck size={14} /> Delivery fees are calculated at checkout
        </span>
        <Link className="announcement-extra" to="/seller/register">
          Grow your business with Nexa
        </Link>
      </div>
    </div>
  );
}
