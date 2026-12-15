export default function Contact() {
  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL;
  return <main className="store-container customer-page"><span className="eyebrow">Help and support</span><h1>Contact Nexa Market</h1><p>For help with an order, sign in and open its details so you have the order reference ready.</p>{supportEmail ? <p>Email us at <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.</p> : <p className="muted">A support email has not been configured for this storefront yet.</p>}</main>;
}
