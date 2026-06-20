import type { MetaFunction } from "@remix-run/node";

export const meta: MetaFunction = () => {
  return [{ title: "Terms of Service - PreLaunch" }];
};

export default function TermsOfService() {
  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 20px", fontFamily: "system-ui, sans-serif", lineHeight: 1.7, color: "#333" }}>
      <h1 style={{ fontSize: 32, marginBottom: 8 }}>Terms of Service</h1>
      <p style={{ color: "#666", marginBottom: 32 }}>Last updated: June 18, 2026</p>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>1. Acceptance of Terms</h2>
        <p>By installing and using PreLaunch ("the App"), you agree to these Terms of Service. If you do not agree, please uninstall the App immediately.</p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>2. Description of Service</h2>
        <p>PreLaunch is a Shopify application that enables merchants to accept pre-orders on products. The App allows you to:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li>Enable/disable pre-orders on specific products</li>
          <li>Customize pre-order button text and messaging</li>
          <li>Set expected ship dates</li>
          <li>Limit pre-order quantities</li>
          <li>Automatically tag pre-order orders</li>
          <li>Track and manage pre-orders</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>3. Plans and Pricing</h2>
        <p>PreLaunch offers the following subscription plans:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li><strong>Free</strong>: 10 pre-orders per month, core features</li>
          <li><strong>Starter ($14.99/month)</strong>: 100 pre-orders per month, all features</li>
          <li><strong>Pro ($29.99/month)</strong>: Unlimited pre-orders, priority support</li>
        </ul>
        <p>Billing is handled through Shopify's billing system. Charges appear on your Shopify invoice. You may cancel your subscription at any time.</p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>4. Merchant Responsibilities</h2>
        <p>As a merchant using PreLaunch, you are responsible for:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li>Fulfilling pre-orders placed by your customers</li>
          <li>Providing accurate expected ship dates</li>
          <li>Communicating with customers about pre-order status</li>
          <li>Complying with consumer protection laws in your jurisdiction</li>
          <li>Handling refunds and cancellations per your store policies</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>5. Limitations</h2>
        <p>PreLaunch is provided "as is" without warranties of any kind. We do not guarantee:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li>100% uptime or uninterrupted service</li>
          <li>That the App will work with every Shopify theme</li>
          <li>Specific revenue outcomes</li>
          <li>Compatibility with all third-party apps</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>6. Limitation of Liability</h2>
        <p>To the maximum extent permitted by law, PreLaunch shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, or business opportunities.</p>
        <p>Our total liability shall not exceed the amount paid by you in the 12 months preceding the claim.</p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>7. Intellectual Property</h2>
        <p>PreLaunch and its original content, features, and functionality are owned by us and are protected by international copyright, trademark, and other intellectual property laws.</p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>8. Termination</h2>
        <p>We may terminate or suspend your access to the App immediately, without prior notice, if you breach these Terms. Upon termination:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li>Your subscription will be cancelled</li>
          <li>Pre-order functionality will be disabled on your store</li>
          <li>Your data will be retained for 30 days then deleted</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>9. Changes to Terms</h2>
        <p>We reserve the right to modify these terms at any time. We will provide notice of material changes through the App or via email. Continued use after changes constitutes acceptance.</p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>10. Contact</h2>
        <p>For questions about these Terms, contact us at:</p>
        <p><strong>Email</strong>: support@prelaunch-app.com</p>
      </section>
    </div>
  );
}
