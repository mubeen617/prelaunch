import { vi } from "vitest";

const prisma = {
  shop: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  shopSettings: {
    create: vi.fn(),
  },
  preOrderProduct: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  preOrderOrder: {
    findMany: vi.fn(),
    count: vi.fn(),
    groupBy: vi.fn(),
    aggregate: vi.fn(),
    create: vi.fn(),
  },
  billingEvent: {
    create: vi.fn(),
    updateMany: vi.fn(),
  },
};

export default prisma;
