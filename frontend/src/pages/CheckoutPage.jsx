import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";
import { ErrorState, ListSkeleton, SkeletonBlock } from "../components/common/States";

const price = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
export default function CheckoutPage() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [addressId, setAddressId] = useState("");
  const [method, setMethod] = useState("COD");
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState(null);
  const [busy, setBusy] = useState(false);
  const addresses = useQuery({
    queryKey: ["addresses"],
    queryFn: async () => (await api.get("/address")).data.addresses || [],
  });
  const cart = useQuery({
    queryKey: ["cart"],
    queryFn: async () => (await api.get("/cart")).data.cart,
  });
  if (addresses.isPending || cart.isPending)
    return (
      <main className="store-container customer-page">
        <div className="checkout-layout" role="status" aria-label="Preparing checkout"><div><SkeletonBlock className="skeleton-heading"/><ListSkeleton rows={2}/><SkeletonBlock className="skeleton-action"/></div><div className="summary-panel"><SkeletonBlock className="skeleton-heading"/><SkeletonBlock className="skeleton-line"/><SkeletonBlock className="skeleton-line medium"/><SkeletonBlock className="skeleton-action"/></div></div>
      </main>
    );
  if (addresses.isError || cart.isError)
    return (
      <main className="store-container customer-page">
        <ErrorState
          message={getApiError(addresses.error || cart.error)}
          onRetry={() => {
            addresses.refetch();
            cart.refetch();
          }}
        />
      </main>
    );
  const list = addresses.data;
  const submit = async (event) => {
    event.preventDefault();
    if (!addressId) {
      toast.error("Add or select a shipping address.");
      return;
    }
    setBusy(true);
    let orderId;
    try {
      const { data } = await api.post("/orders", {
        addressId,
        paymentMethod: method,
        ...(coupon ? { couponCode: coupon.code } : {}),
      });
      orderId = data.order.id;
      if (method !== "COD") {
        const initiated = await api.post(
          `/payments/orders/${data.order.id}/initiate`,
        );
        const payment = initiated.data.payment;
        if (payment.provider === "ESEWA") {
          const form = document.createElement("form");
          form.method = "POST";
          form.action = payment.url;
          Object.entries(payment.fields || {}).forEach(([name, value]) => {
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = name;
            input.value = value;
            form.appendChild(input);
          });
          document.body.appendChild(form);
          form.submit();
          return;
        }
        if (payment.url) {
          window.location.assign(payment.url);
          return;
        }
        throw new Error("The payment provider did not return a payment link.");
      }
      await client.invalidateQueries({ queryKey: ["cart"] });
      toast.success(data.message || "Order placed");
      navigate(`/orders/success?orderId=${encodeURIComponent(orderId)}`);
    } catch (error) {
      if (orderId && method !== "COD") {
        await client.invalidateQueries({ queryKey: ["cart"] });
        toast.error("Your order was created, but payment did not start. Check the order and retry payment.");
        navigate(`/orders/success?orderId=${encodeURIComponent(orderId)}&payment=pending`);
      } else {
        toast.error(getApiError(error));
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="store-container customer-page">
      <span className="eyebrow">Almost there</span>
      <h1>Checkout</h1>
      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={submit}>
          <section className="checkout-section">
            <h2>Shipping address</h2>
            {list.length ? (
              list.map((address) => (
                <label className="address-option" key={address.id}>
                  <input
                    type="radio"
                    name="address"
                    checked={addressId === address.id}
                    onChange={() => setAddressId(address.id)}
                  />
                  <span>
                    <strong>
                      {address.fullName}
                      {address.isDefault ? " · Default" : ""}
                    </strong>
                    <small>
                      {address.street}, {address.city},{" "}
                      {address.district || address.province}
                    </small>
                    <small>{address.phone}</small>
                  </span>
                </label>
              ))
            ) : (
              <p className="muted">
                Add a shipping address in{" "}
                <Link to="/account">your account</Link> before checking out.
              </p>
            )}
          </section>
          <section className="checkout-section">
            <h2>Payment method</h2>
            {[
              ["COD", "Cash on delivery"],
              ["ESEWA", "eSewa"],
              ["KHALTI", "Khalti"],
            ].map(([value, label]) => (
              <label className="payment-option" key={value}>
                <input
                  type="radio"
                  name="payment"
                  checked={method === value}
                  onChange={() => setMethod(value)}
                />
                {label}
              </label>
            ))}
          </section>
          <button
            className="button button-primary"
            disabled={busy || !list.length || !cart.data?.items?.length}
          >
            {busy ? "Processing…" : "Place order"}
          </button>
        </form>
        <aside className="summary-panel">
          <h2>Order summary</h2>
          <form className="coupon-form" onSubmit={async (event) => {
            event.preventDefault();
            try {
              const { data } = await api.post("/coupons/validate", { code: couponCode, subtotal: cart.data.subtotal });
              setCoupon({ code: data.coupon.code, discount: Number(data.discount) });
              toast.success("Coupon applied");
            } catch (error) {
              setCoupon(null);
              toast.error(getApiError(error));
            }
          }}>
            <label htmlFor="checkout-coupon">Coupon code</label>
            <div><input id="checkout-coupon" value={couponCode} onChange={(event) => setCouponCode(event.target.value)} placeholder="Enter code" /><button className="button button-outline" type="submit" disabled={!couponCode.trim()}>Apply</button></div>
          </form>
          {coupon && <p className="muted">{coupon.code} applied <button className="text-button" type="button" onClick={() => setCoupon(null)}>Remove</button></p>}
          {cart.data.items.map((item) => (
            <div key={item.id}>
              <span>
                {item.product.name} × {item.quantity}
              </span>
              <strong>{price(item.lineTotal)}</strong>
            </div>
          ))}
          <hr />
          <div>
            <span>Subtotal</span>
            <strong>{price(cart.data.subtotal)}</strong>
          </div>
          <div>
            <span>Delivery</span>
            <strong>{price(cart.data.shippingFee)}</strong>
          </div>
          {coupon && <div><span>Discount</span><strong>−{price(coupon.discount)}</strong></div>}
          <div className="summary-total">
            <span>Total</span>
            <strong>{price(Math.max(0, Number(cart.data.subtotal) - (coupon?.discount || 0) + Number(cart.data.shippingFee)))}</strong>
          </div>
        </aside>
      </div>
    </main>
  );
}
