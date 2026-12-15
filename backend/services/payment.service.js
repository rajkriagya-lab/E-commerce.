import { createHmac } from "node:crypto";
import prisma from "../db.js";

const safeOrigin = process.env.FRONTEND_URL || "http://localhost:5173";
const esewaOrigin = process.env.ESEWA_ENV === "production" ? "https://esewa.com.np" : "https://rc-epay.esewa.com.np";
const khaltiOrigin = process.env.KHALTI_ENV === "production" ? "https://khalti.com" : "https://dev.khalti.com";
const backendOrigin = (process.env.BACKEND_URL || "http://localhost:5000").endsWith("/") ? (process.env.BACKEND_URL || "http://localhost:5000").slice(0, -1) : (process.env.BACKEND_URL || "http://localhost:5000");
const amountPaisa = (value) => Math.round(Number(value) * 100);

export const initiateProviderPayment = async (payment, order) => {
  if (payment.provider === "ESEWA") {
    const productCode = process.env.ESEWA_MERCHANT_CODE;
    const secret = process.env.ESEWA_SECRET_KEY;
    if (!productCode || !secret) throw Object.assign(new Error("eSewa payment is not configured."), { status: 503 });
    const fields = { amount: Number(payment.amount).toFixed(2), tax_amount: "0", total_amount: Number(payment.amount).toFixed(2), transaction_uuid: order.id, product_code: productCode, product_service_charge: "0", product_delivery_charge: "0" };
    const signedFieldNames = "total_amount,transaction_uuid,product_code";
    const message = signedFieldNames.split(",").map((key) => `${key}=${fields[key]}`).join(",");
    const signature = createHmac("sha256", secret).update(message).digest("base64");
    await prisma.payment.update({ where: { id: payment.id }, data: { providerReference: order.id } });
    return { provider: "ESEWA", url: `${esewaOrigin}/api/epay/main/v2/form`, fields: { ...fields, signed_field_names: signedFieldNames, signature, success_url: `${backendOrigin}/api/payments/callback?orderId=${encodeURIComponent(order.id)}`, failure_url: `${safeOrigin}/orders/success?orderId=${encodeURIComponent(order.id)}&payment=failed` } };
  }
  if (payment.provider === "KHALTI") {
    const secret = process.env.KHALTI_SECRET_KEY;
    if (!secret) throw Object.assign(new Error("Khalti payment is not configured."), { status: 503 });
    if (amountPaisa(payment.amount) < 1000) throw Object.assign(new Error("Khalti requires a minimum payment of NPR 10."), { status: 400 });
    const response = await fetch(`${khaltiOrigin}/api/v2/epayment/initiate/`, { method: "POST", headers: { Authorization: `Key ${secret}`, "Content-Type": "application/json" }, body: JSON.stringify({ return_url: `${backendOrigin}/api/payments/callback`, website_url: safeOrigin, amount: amountPaisa(payment.amount), purchase_order_id: order.id, purchase_order_name: `Order ${order.id}` }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.pidx || !data.payment_url) throw Object.assign(new Error(data.detail || "Khalti could not start this payment."), { status: 502 });
    const { default: prisma } = await import("../db.js");
    await prisma.payment.update({ where: { id: payment.id }, data: { providerReference: data.pidx } });
    return { provider: "KHALTI", url: data.payment_url, pidx: data.pidx };
  }
  throw Object.assign(new Error("This order does not use an online payment provider."), { status: 400 });
};

export const verifyProviderPayment = async (payment, order, suppliedReference) => {
  if (payment.provider === "ESEWA") {
    const productCode = process.env.ESEWA_MERCHANT_CODE;
    if (!productCode) throw Object.assign(new Error("eSewa payment is not configured."), { status: 503 });
    const url = new URL(`${esewaOrigin}/api/epay/transaction/status/`);
    url.search = new URLSearchParams({ product_code: productCode, total_amount: Number(payment.amount).toFixed(2), transaction_uuid: order.id }).toString();
    const response = await fetch(url);
    const data = await response.json().catch(() => ({}));
    const confirmed = response.ok && data.status === "COMPLETE" && Math.round(Number(data.total_amount) * 100) === amountPaisa(payment.amount) && data.transaction_uuid === order.id && data.product_code === productCode;
    return { confirmed, reference: data.transaction_code || order.id, data };
  }
  if (payment.provider === "KHALTI") {
    const secret = process.env.KHALTI_SECRET_KEY;
    const pidx = suppliedReference || payment.providerReference;
    if (!secret || !pidx) throw Object.assign(new Error("Khalti payment reference or configuration is missing."), { status: 400 });
    const response = await fetch(`${khaltiOrigin}/api/v2/epayment/lookup/`, { method: "POST", headers: { Authorization: `Key ${secret}`, "Content-Type": "application/json" }, body: JSON.stringify({ pidx }) });
    const data = await response.json().catch(() => ({}));
    const confirmed = response.ok && data.status === "Completed" && Number(data.total_amount) === amountPaisa(payment.amount) && data.purchase_order_id === order.id;
    return { confirmed, reference: data.transaction_id || pidx, data };
  }
  return { confirmed: false, reference: null, data: { status: "COD" } };
};
