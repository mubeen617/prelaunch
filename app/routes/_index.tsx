import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { login } from "../shopify.server";

export const meta: MetaFunction = () => {
  return [
    { title: "PreLaunch - Shopify Pre-Order Manager" },
    { name: "description", content: "Accept pre-orders on out-of-stock products in 3 clicks. Increase revenue with zero setup complexity." },
  ];
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  return null;
};

export default function LandingPage() {
  return (
    <div style={{ fontFamily: "system-ui, -apple-system, sans-serif", color: "#111" }}>
      {/* Header */}
      <header style={{ padding: "20px 40px", display: "flex", justifyContent: "space-between", alignItems: "center", maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ fontSize: 24, fontWeight: 700 }}>PreLaunch</div>
        <nav style={{ display: "flex", gap: 24, alignItems: "center" }}>
          <a href="/support" style={{ color: "#555", textDecoration: "none" }}>Support</a>
          <a href="/privacy" style={{ color: "#555", textDecoration: "none" }}>Privacy</a>
          <a href="/terms" style={{ color: "#555", textDecoration: "none" }}>Terms</a>
        </nav>
      </header>

      {/* Hero */}
      <section style={{ textAlign: "center", padding: "80px 20px 60px", maxWidth: 800, margin: "0 auto" }}>
        <h1 style={{ fontSize: 48, fontWeight: 800, lineHeight: 1.2, marginBottom: 20 }}>
          Sell Before You Stock
        </h1>
        <p style={{ fontSize: 20, color: "#555", lineHeight: 1.6, marginBottom: 40 }}>
          Accept pre-orders on out-of-stock or upcoming products in 3 clicks.
          Increase revenue. Zero setup complexity.
        </p>
        <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
          <a
            href="https://apps.shopify.com/prelaunch"
            style={{
              display: "inline-block",
              padding: "14px 32px",
              background: "#111",
              color: "#fff",
              borderRadius: 8,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: 16,
            }}
          >
            Install on Shopify
          </a>
          <a
            href="/support"
            style={{
              display: "inline-block",
              padding: "14px 32px",
              background: "#f3f4f6",
              color: "#111",
              borderRadius: 8,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: 16,
            }}
          >
            Learn More
          </a>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: "60px 20px", maxWidth: 1000, margin: "0 auto" }}>
        <h2 style={{ textAlign: "center", fontSize: 32, fontWeight: 700, marginBottom: 48 }}>
          Everything you need for pre-orders
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 32 }}>
          {[
            { title: "3-Click Setup", desc: "Enable pre-orders on any product instantly. No code needed, no theme editing required." },
            { title: "Custom Buttons", desc: "Match your brand with custom button text, messages, and ship dates on every product." },
            { title: "Auto Order Tagging", desc: "Pre-orders are tagged automatically so you can filter and manage them in Shopify." },
            { title: "Quantity Limits", desc: "Set maximum pre-order limits per product to manage production capacity." },
            { title: "Analytics Dashboard", desc: "Track pre-order revenue, top products, and trends from one unified dashboard." },
            { title: "Email Notifications", desc: "Get notified on every pre-order and reminders before ship dates arrive." },
          ].map((feature) => (
            <div key={feature.title} style={{ padding: 24, borderRadius: 12, border: "1px solid #e5e7eb" }}>
              <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>{feature.title}</h3>
              <p style={{ color: "#555", lineHeight: 1.6, margin: 0 }}>{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section style={{ padding: "60px 20px", background: "#f9fafb" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <h2 style={{ textAlign: "center", fontSize: 32, fontWeight: 700, marginBottom: 48 }}>
            Simple, transparent pricing
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
            {[
              { name: "Free", price: "$0", period: "/month", features: ["10 pre-orders/month", "Custom button text", "Ship dates", "Order tagging", "Email notifications"] },
              { name: "Starter", price: "$14.99", period: "/month", features: ["100 pre-orders/month", "Everything in Free", "Priority support", "Bulk actions", "CSV export"], highlighted: true },
              { name: "Pro", price: "$29.99", period: "/month", features: ["Unlimited pre-orders", "Everything in Starter", "Advanced analytics", "Priority support", "Custom integrations"] },
            ].map((plan) => (
              <div
                key={plan.name}
                style={{
                  padding: 32,
                  borderRadius: 12,
                  border: plan.highlighted ? "2px solid #111" : "1px solid #e5e7eb",
                  background: "#fff",
                }}
              >
                <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 4 }}>{plan.name}</h3>
                <div style={{ marginBottom: 20 }}>
                  <span style={{ fontSize: 36, fontWeight: 700 }}>{plan.price}</span>
                  <span style={{ color: "#555" }}>{plan.period}</span>
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {plan.features.map((f) => (
                    <li key={f} style={{ padding: "6px 0", color: "#333", display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ color: "#22c55e" }}>&#10003;</span> {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: "40px 20px", textAlign: "center", borderTop: "1px solid #e5e7eb" }}>
        <p style={{ color: "#888", fontSize: 14 }}>
          PreLaunch &copy; 2026. Built for Shopify merchants.
        </p>
        <div style={{ display: "flex", gap: 20, justifyContent: "center", marginTop: 12 }}>
          <a href="/privacy" style={{ color: "#888", fontSize: 14, textDecoration: "none" }}>Privacy</a>
          <a href="/terms" style={{ color: "#888", fontSize: 14, textDecoration: "none" }}>Terms</a>
          <a href="/support" style={{ color: "#888", fontSize: 14, textDecoration: "none" }}>Support</a>
          <a href="mailto:support@prelaunch-app.com" style={{ color: "#888", fontSize: 14, textDecoration: "none" }}>Contact</a>
        </div>
      </footer>
    </div>
  );
}
