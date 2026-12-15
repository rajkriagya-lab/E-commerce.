import { Link } from "react-router-dom";

export default function About() {
  return <main className="store-container customer-page"><span className="eyebrow">Our marketplace</span><h1>Discover more with Nexa</h1><p>Nexa Market brings independent sellers and customers across Nepal together in one place.</p><p>Browse approved products, manage your orders, and contact sellers through the order information available in your account.</p><Link className="button button-primary" to="/products">Explore products</Link></main>;
}
