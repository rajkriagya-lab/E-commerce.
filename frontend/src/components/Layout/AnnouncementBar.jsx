
import { X, Truck, Store } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";

export default function AnnouncementBar() {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <div className="bg-gray-950 text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2">
          <Truck size={16} className="text-orange-400" />
          <span>
            Free delivery on selected orders across Nepal
          </span>
        </div>

        <div className="hidden items-center gap-5 sm:flex">
          <Link to="/seller/register" className="flex items-center gap-1 hover:text-orange-400">
            <Store size={15} />
            Become a Seller
          </Link>
          <Link to="/track-order" className="hover:text-orange-400">
            Track Order
          </Link>
        </div>

        <button
          onClick={() => setVisible(false)}
          aria-label="Close announcement"
          className="rounded p-1 hover:bg-white/10"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
