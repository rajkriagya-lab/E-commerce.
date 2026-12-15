import { Link } from "react-router-dom";

const questions = [
  ["How do I track an order?", "Open My orders and select an order to see its current status and delivery details."],
  ["Which payment methods can I use?", "Checkout supports cash on delivery, eSewa, and Khalti when those payment providers are configured."],
  ["Can I cancel an order?", "Orders can be cancelled while they are pending or confirmed. Open the order details to request a cancellation."],
  ["How do returns work?", "A return can be requested for a delivered order within seven days. The request is reviewed by marketplace administration."],
];
export default function FAQ() {
  return <main className="store-container customer-page"><span className="eyebrow">Help center</span><h1>Frequently asked questions</h1><div className="faq-list">{questions.map(([question, answer]) => <details className="chart-panel" key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div><p>Need help with a purchase? <Link to="/orders">View your orders</Link>.</p></main>;
}
