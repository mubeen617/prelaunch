export const PLANS = {
  free: {
    name: "Free",
    price: 0,
    preordersLimit: 10,
    features: [
      "10 pre-orders/month",
      "Basic analytics",
      "Email notifications",
      "Standard support",
    ],
  },
  starter: {
    name: "Starter",
    price: 14.99,
    preordersLimit: 100,
    features: [
      "100 pre-orders/month",
      "Advanced analytics",
      "Priority email notifications",
      "Custom button text",
      "Priority support",
    ],
  },
  pro: {
    name: "Pro",
    price: 29.99,
    preordersLimit: -1,
    features: [
      "Unlimited pre-orders",
      "Full analytics suite",
      "Priority notifications",
      "Custom button text & messaging",
      "Bulk pre-order management",
      "Dedicated support",
    ],
  },
} as const;

export type PlanName = keyof typeof PLANS;
