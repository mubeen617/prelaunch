import type { MetaFunction } from "@remix-run/node";

export const meta: MetaFunction = () => {
  return [{ title: "Privacy Policy - PreLaunch" }];
};

export default function PrivacyPolicy() {
  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 20px", fontFamily: "system-ui, sans-serif", lineHeight: 1.7, color: "#333" }}>
      <h1 style={{ fontSize: 32, marginBottom: 8 }}>Privacy Policy</h1>
      <p style={{ color: "#666", marginBottom: 32 }}>Last updated: June 18, 2026</p>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>1. Introduction</h2>
        <p>PreLaunch ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and share information when you use our Shopify application.</p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>2. Information We Collect</h2>
        <p>When you install and use PreLaunch, we collect:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li><strong>Shop Information</strong>: Your Shopify store domain, name, email, and currency settings.</li>
          <li><strong>Product Data</strong>: Product titles, handles, images, and variant information for products you enable pre-orders on.</li>
          <li><strong>Order Data</strong>: Order numbers, customer names, emails, quantities, and prices for pre-order transactions.</li>
          <li><strong>Usage Data</strong>: How you interact with our app, including features used and frequency of use.</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>3. How We Use Information</h2>
        <p>We use the collected information to:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li>Provide and maintain the PreLaunch service</li>
          <li>Process and track pre-orders on your behalf</li>
          <li>Send you notifications about pre-orders (based on your preferences)</li>
          <li>Improve our service and develop new features</li>
          <li>Provide customer support</li>
          <li>Monitor usage for billing purposes</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>4. Data Sharing</h2>
        <p>We do not sell your data. We may share information with:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li><strong>Service Providers</strong>: Hosting (Vercel), database (Supabase), email delivery (Resend), and error monitoring (Sentry) providers who help us operate the service.</li>
          <li><strong>Legal Requirements</strong>: When required by law, subpoena, or similar legal process.</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>5. Data Retention</h2>
        <p>We retain your data for as long as your app is installed. When you uninstall PreLaunch:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li>Your shop is marked as inactive</li>
          <li>Pre-order data is retained for 30 days for potential reinstallation</li>
          <li>After 30 days, all shop data is permanently deleted</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>6. Data Security</h2>
        <p>We implement appropriate security measures including:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li>Encrypted data transmission (HTTPS/TLS)</li>
          <li>Encrypted database storage</li>
          <li>OAuth 2.0 authentication with Shopify</li>
          <li>Webhook signature verification (HMAC)</li>
          <li>Regular security audits</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>7. GDPR Compliance</h2>
        <p>For merchants and customers in the European Economic Area (EEA):</p>
        <ul style={{ paddingLeft: 24 }}>
          <li>You can request access to your data at any time</li>
          <li>You can request deletion of your data</li>
          <li>We process data based on legitimate business interest and your consent</li>
          <li>We respond to all GDPR requests within 30 days</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>8. Your Rights</h2>
        <p>You have the right to:</p>
        <ul style={{ paddingLeft: 24 }}>
          <li>Access your personal data</li>
          <li>Correct inaccurate data</li>
          <li>Delete your data</li>
          <li>Export your data</li>
          <li>Opt out of email notifications</li>
        </ul>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>9. Changes to This Policy</h2>
        <p>We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new policy on this page and updating the "Last updated" date.</p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>10. Contact Us</h2>
        <p>If you have questions about this Privacy Policy or your data, contact us at:</p>
        <p><strong>Email</strong>: support@prelaunch-app.com</p>
      </section>
    </div>
  );
}
