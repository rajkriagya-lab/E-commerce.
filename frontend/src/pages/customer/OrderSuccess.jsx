import { Link, useSearchParams } from "react-router-dom";

export default function OrderSuccess() {
  const [params] = useSearchParams();
  const orderId = params.get("orderId");
  const payment = params.get("payment");
  const title = payment === "verified" ? "Payment confirmed" : payment === "failed" ? "Payment not confirmed" : "Order received";
  const message = payment === "verified" ? "Your payment was verified by the provider." : payment === "failed" ? "The provider did not confirm payment. Check your order details for its current status." : payment === "pending" ? "Your order was created, but payment still needs attention. Open the order details to check its status." : "Your order is in your account. You can check its latest status there.";
  return <main className="store-container customer-page"><div className="account-signin"><span className="eyebrow">Nexa Market</span><h1>{title}</h1><p>{message}</p>{orderId && <Link className="button button-primary" to={`/orders/${orderId}`}>View order details</Link>}<Link className="text-button" to="/orders">Go to my orders</Link></div></main>;
}
