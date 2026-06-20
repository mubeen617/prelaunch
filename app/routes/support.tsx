import { useState } from "react";
import type { MetaFunction } from "@remix-run/node";

export const meta: MetaFunction = () => {
  return [{ title: "Support & FAQ - PreLaunch" }];
};

const faqs = [
  {
    question: "How do I enable pre-orders on a product?",
    answer: "Go to the Products tab in your PreLaunch dashboard, find the product you want, and click 'Enable Pre-Order'. You can customize the button text, set an expected ship date, and limit the number of pre-orders.",
  },
  {
    question: "Will this work with my Shopify theme?",
    answer: "PreLaunch uses Shopify's Theme App Extension system, which is compatible with all Online Store 2.0 themes (including Dawn, Refresh, and most modern themes). You can add the pre-order button block through your theme editor under Theme > Customize.",
  },
  {
    question: "How do I change the pre-order button text?",
    answer: "You can set the button text per product when enabling pre-orders, or set a default button text in Settings that applies to all new pre-orders.",
  },
  {
    question: "Can I set different ship dates for different products?",
    answer: "Yes! Each product can have its own expected ship date. Set it when enabling pre-orders on that specific product.",
  },
  {
    question: "What happens when the product is back in stock?",
    answer: "You can manually disable pre-orders on a product at any time from the Products tab. The product will then use your normal Add to Cart button. In a future update, we'll add automatic disabling when inventory is restocked.",
  },
  {
    question: "How do I upgrade my plan?",
    answer: "Go to the Billing tab in your PreLaunch dashboard. You'll see your current plan and usage. Click 'Upgrade' on the plan you'd like. Billing is handled through Shopify, so charges appear on your regular Shopify invoice.",
  },
  {
    question: "Can I export my pre-orders?",
    answer: "Yes! Go to the Pre-Orders tab and click the 'Export CSV' button. This downloads all your pre-orders with order details, customer info, and status.",
  },
  {
    question: "Does this work with product variants (size, color)?",
    answer: "Yes, pre-orders work with all product variants. When a customer selects a variant and places a pre-order, the specific variant information is tracked in your pre-order dashboard.",
  },
  {
    question: "How are pre-orders tagged?",
    answer: "When a customer places an order containing a pre-order product, the order is automatically tagged with 'pre-order' (customizable in Settings). You can filter orders by this tag in your Shopify admin.",
  },
  {
    question: "What happens if I reach my pre-order limit?",
    answer: "On the Free plan (10/month) or Starter plan (100/month), new pre-orders won't be tracked once you hit your limit. The button will still show on your store, but orders won't appear in your PreLaunch dashboard. Upgrade to continue tracking.",
  },
  {
    question: "Can I get a refund?",
    answer: "Since billing goes through Shopify, refunds are handled per Shopify's policies. You can cancel your subscription at any time and won't be charged for the next billing period.",
  },
  {
    question: "How do I uninstall PreLaunch?",
    answer: "Go to your Shopify Admin > Settings > Apps and sales channels > PreLaunch > Remove app. Note that pre-order buttons will stop showing on your store, but existing orders with the 'pre-order' tag will remain.",
  },
];

export default function SupportPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 20px", fontFamily: "system-ui, sans-serif", color: "#333" }}>
      <h1 style={{ fontSize: 32, marginBottom: 8 }}>Support & FAQ</h1>
      <p style={{ color: "#666", marginBottom: 40, lineHeight: 1.6 }}>
        Find answers to common questions below. Can't find what you need? Email us at{" "}
        <a href="mailto:support@prelaunch-app.com" style={{ color: "#2563eb" }}>support@prelaunch-app.com</a> and we'll respond within 24 hours.
      </p>

      <section style={{ marginBottom: 48 }}>
        <h2 style={{ fontSize: 24, marginBottom: 20 }}>Frequently Asked Questions</h2>
        <div style={{ borderTop: "1px solid #e5e7eb" }}>
          {faqs.map((faq, index) => (
            <div key={index} style={{ borderBottom: "1px solid #e5e7eb" }}>
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                style={{
                  width: "100%",
                  padding: "16px 0",
                  border: "none",
                  background: "none",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  textAlign: "left",
                  fontSize: 16,
                  fontWeight: 500,
                  color: "#111",
                }}
              >
                {faq.question}
                <span style={{ fontSize: 20, color: "#666", marginLeft: 16, flexShrink: 0 }}>
                  {openIndex === index ? "−" : "+"}
                </span>
              </button>
              {openIndex === index && (
                <p style={{ padding: "0 0 16px 0", margin: 0, lineHeight: 1.7, color: "#555" }}>
                  {faq.answer}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 48 }}>
        <h2 style={{ fontSize: 24, marginBottom: 20 }}>Getting Started</h2>
        <div style={{ background: "#f9fafb", borderRadius: 12, padding: 24 }}>
          <ol style={{ paddingLeft: 24, lineHeight: 2 }}>
            <li>Install PreLaunch from the Shopify App Store</li>
            <li>Open the app from your Shopify admin</li>
            <li>Go to the <strong>Products</strong> tab</li>
            <li>Click <strong>Enable Pre-Order</strong> on any product</li>
            <li>Customize button text, ship date, and quantity limit</li>
            <li>Go to your theme editor and add the PreLaunch block to product pages</li>
            <li>Your customers can now place pre-orders!</li>
          </ol>
        </div>
      </section>

      <section style={{ marginBottom: 48 }}>
        <h2 style={{ fontSize: 24, marginBottom: 20 }}>Contact Support</h2>
        <div style={{ background: "#f9fafb", borderRadius: 12, padding: 24 }}>
          <p style={{ margin: "0 0 12px", lineHeight: 1.6 }}>
            <strong>Email</strong>: <a href="mailto:support@prelaunch-app.com" style={{ color: "#2563eb" }}>support@prelaunch-app.com</a>
          </p>
          <p style={{ margin: "0 0 12px", lineHeight: 1.6 }}>
            <strong>Response Time</strong>: Within 24 hours (usually much faster)
          </p>
          <p style={{ margin: 0, lineHeight: 1.6 }}>
            <strong>Include</strong>: Your store URL, a description of the issue, and any screenshots that help illustrate the problem.
          </p>
        </div>
      </section>
    </div>
  );
}
