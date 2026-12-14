import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="store-container footer-inner">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <span>nexa</span>
            <small>MARKET</small>
          </Link>
          <p>Thoughtful finds, fair prices and delivery across Nepal.</p>
        </div>
        <div>
          <h3>SHOP</h3>
          <Link to="/products">All products</Link>
          <Link to="/categories">Categories</Link>
          <Link to="/search?q=new">Search products</Link>
        </div>
        <div>
          <h3>YOUR NEXA</h3>
          <Link to="/account">My account</Link>
          <Link to="/orders">My orders</Link>
          <Link to="/seller/register">Become a seller</Link>
        </div>
      </div>
      <div className="store-container footer-bottom">
        © {new Date().getFullYear()} Nexa Market · Nepal
      </div>
    </footer>
  );
}
