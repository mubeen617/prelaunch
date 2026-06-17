import { useState, useCallback } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useSubmit, useNavigation } from "@remix-run/react";
import {
  Page,
  Card,
  Text,
  BlockStack,
  InlineStack,
  TextField,
  Button,
  Checkbox,
  FormLayout,
  Banner,
  Box,
  Divider,
  Badge,
} from "@shopify/polaris";
import { TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { getOrCreateShop } from "../lib/shop.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);

  return json({
    settings: shop.settings || {
      defaultButtonText: "Pre-Order Now",
      defaultMessage: null,
      defaultMaxQuantity: null,
      emailNotifications: true,
      notificationEmail: null,
      notifyOnPreOrder: true,
      notifyBeforeShipDate: true,
      notifyDaysBefore: 3,
      tagOrders: true,
      tagName: "pre-order",
      addOrderNote: true,
    },
    planName: shop.planName,
    usage: {
      used: shop.preordersThisMonth,
      limit: shop.preordersLimit,
    },
    shopDomain: shop.shopifyDomain,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);
  const formData = await request.formData();

  try {
    await prisma.shopSettings.upsert({
      where: { shopId: shop.id },
      update: {
        defaultButtonText: (formData.get("defaultButtonText") as string) || "Pre-Order Now",
        defaultMessage: (formData.get("defaultMessage") as string) || null,
        defaultMaxQuantity: formData.get("defaultMaxQuantity")
          ? Number(formData.get("defaultMaxQuantity"))
          : null,
        emailNotifications: formData.get("emailNotifications") === "true",
        notificationEmail: (formData.get("notificationEmail") as string) || null,
        notifyOnPreOrder: formData.get("notifyOnPreOrder") === "true",
        notifyBeforeShipDate: formData.get("notifyBeforeShipDate") === "true",
        notifyDaysBefore: Number(formData.get("notifyDaysBefore") || 3),
        tagOrders: formData.get("tagOrders") === "true",
        tagName: (formData.get("tagName") as string) || "pre-order",
        addOrderNote: formData.get("addOrderNote") === "true",
      },
      create: {
        shopId: shop.id,
        defaultButtonText: (formData.get("defaultButtonText") as string) || "Pre-Order Now",
        defaultMessage: (formData.get("defaultMessage") as string) || null,
        defaultMaxQuantity: formData.get("defaultMaxQuantity")
          ? Number(formData.get("defaultMaxQuantity"))
          : null,
        emailNotifications: formData.get("emailNotifications") === "true",
        notificationEmail: (formData.get("notificationEmail") as string) || null,
        notifyOnPreOrder: formData.get("notifyOnPreOrder") === "true",
        notifyBeforeShipDate: formData.get("notifyBeforeShipDate") === "true",
        notifyDaysBefore: Number(formData.get("notifyDaysBefore") || 3),
        tagOrders: formData.get("tagOrders") === "true",
        tagName: (formData.get("tagName") as string) || "pre-order",
        addOrderNote: formData.get("addOrderNote") === "true",
      },
    });

    return json({ success: true });
  } catch (error) {
    console.error("Error saving settings:", error);
    return json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to save settings",
    });
  }
};

export default function SettingsPage() {
  const { settings, planName, usage, shopDomain } =
    useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const shopify = useAppBridge();
  const isLoading = navigation.state !== "idle";

  // Pre-order defaults
  const [defaultButtonText, setDefaultButtonText] = useState(
    settings.defaultButtonText
  );
  const [defaultMessage, setDefaultMessage] = useState(
    settings.defaultMessage || ""
  );
  const [defaultMaxQuantity, setDefaultMaxQuantity] = useState(
    settings.defaultMaxQuantity?.toString() || ""
  );

  // Email settings
  const [emailNotifications, setEmailNotifications] = useState(
    settings.emailNotifications
  );
  const [notificationEmail, setNotificationEmail] = useState(
    settings.notificationEmail || ""
  );
  const [notifyOnPreOrder, setNotifyOnPreOrder] = useState(
    settings.notifyOnPreOrder
  );
  const [notifyBeforeShipDate, setNotifyBeforeShipDate] = useState(
    settings.notifyBeforeShipDate
  );
  const [notifyDaysBefore, setNotifyDaysBefore] = useState(
    settings.notifyDaysBefore.toString()
  );

  // Order settings
  const [tagOrders, setTagOrders] = useState(settings.tagOrders);
  const [tagName, setTagName] = useState(settings.tagName);
  const [addOrderNote, setAddOrderNote] = useState(settings.addOrderNote);

  const [saved, setSaved] = useState(false);

  const handleSave = useCallback(() => {
    const formData = new FormData();
    formData.set("defaultButtonText", defaultButtonText);
    formData.set("defaultMessage", defaultMessage);
    if (defaultMaxQuantity) formData.set("defaultMaxQuantity", defaultMaxQuantity);
    formData.set("emailNotifications", String(emailNotifications));
    formData.set("notificationEmail", notificationEmail);
    formData.set("notifyOnPreOrder", String(notifyOnPreOrder));
    formData.set("notifyBeforeShipDate", String(notifyBeforeShipDate));
    formData.set("notifyDaysBefore", notifyDaysBefore);
    formData.set("tagOrders", String(tagOrders));
    formData.set("tagName", tagName);
    formData.set("addOrderNote", String(addOrderNote));

    submit(formData, { method: "post" });
    setSaved(true);
    shopify.toast.show("Settings saved");
    setTimeout(() => setSaved(false), 3000);
  }, [
    defaultButtonText,
    defaultMessage,
    defaultMaxQuantity,
    emailNotifications,
    notificationEmail,
    notifyOnPreOrder,
    notifyBeforeShipDate,
    notifyDaysBefore,
    tagOrders,
    tagName,
    addOrderNote,
    submit,
    shopify,
  ]);

  return (
    <Page title="Settings">
      <TitleBar title="Settings" />
      <BlockStack gap="400">
        {saved && (
          <Banner tone="success" onDismiss={() => setSaved(false)}>
            Settings saved successfully!
          </Banner>
        )}

        {/* Plan Info */}
        <Card>
          <BlockStack gap="300">
            <InlineStack align="space-between" blockAlign="center">
              <Text as="h2" variant="headingMd">
                Plan & Usage
              </Text>
              <Badge
                tone={planName === "pro" ? "success" : planName === "starter" ? "info" : "new"}
              >
                {planName === "free"
                  ? "Free Plan"
                  : planName === "starter"
                  ? "Starter Plan ($14.99/mo)"
                  : "Pro Plan ($29.99/mo)"}
              </Badge>
            </InlineStack>
            <Text as="p" variant="bodySm" tone="subdued">
              {planName === "pro"
                ? "Unlimited pre-orders"
                : `${usage.used} of ${usage.limit} pre-orders used this month`}
            </Text>
            {planName !== "pro" && (
              <div
                style={{
                  height: 6,
                  borderRadius: 3,
                  background: "var(--p-color-bg-surface-secondary)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min((usage.used / usage.limit) * 100, 100)}%`,
                    borderRadius: 3,
                    background:
                      usage.used >= usage.limit
                        ? "var(--p-color-bg-fill-critical)"
                        : usage.used >= usage.limit * 0.8
                        ? "var(--p-color-bg-fill-warning)"
                        : "var(--p-color-bg-fill-success)",
                    transition: "width 0.3s ease",
                  }}
                />
              </div>
            )}
          </BlockStack>
        </Card>

        {/* Pre-Order Defaults */}
        <Card>
          <BlockStack gap="400">
            <Text as="h2" variant="headingMd">
              Pre-Order Defaults
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              These defaults are applied when enabling pre-orders on new products.
            </Text>
            <FormLayout>
              <TextField
                label="Default Button Text"
                value={defaultButtonText}
                onChange={setDefaultButtonText}
                placeholder="Pre-Order Now"
                maxLength={50}
                showCharacterCount
                autoComplete="off"
              />
              <TextField
                label="Default Message"
                value={defaultMessage}
                onChange={setDefaultMessage}
                placeholder="e.g., Expected to ship in 2-3 weeks"
                multiline={2}
                maxLength={200}
                showCharacterCount
                autoComplete="off"
              />
              <TextField
                label="Default Max Quantity"
                type="number"
                value={defaultMaxQuantity}
                onChange={setDefaultMaxQuantity}
                placeholder="Unlimited"
                helpText="Max pre-orders per product (leave blank for unlimited)"
                autoComplete="off"
              />
            </FormLayout>
          </BlockStack>
        </Card>

        {/* Email Settings */}
        <Card>
          <BlockStack gap="400">
            <Text as="h2" variant="headingMd">
              Email Notifications
            </Text>
            <Checkbox
              label="Enable email notifications"
              checked={emailNotifications}
              onChange={setEmailNotifications}
            />
            {emailNotifications && (
              <FormLayout>
                <TextField
                  label="Notification Email"
                  type="email"
                  value={notificationEmail}
                  onChange={setNotificationEmail}
                  placeholder="Use shop email"
                  helpText="Leave blank to use your shop email"
                  autoComplete="off"
                />
                <Checkbox
                  label="Notify me when a pre-order is placed"
                  checked={notifyOnPreOrder}
                  onChange={setNotifyOnPreOrder}
                />
                <Checkbox
                  label="Notify me before a ship date approaches"
                  checked={notifyBeforeShipDate}
                  onChange={setNotifyBeforeShipDate}
                />
                {notifyBeforeShipDate && (
                  <TextField
                    label="Days before ship date"
                    type="number"
                    value={notifyDaysBefore}
                    onChange={setNotifyDaysBefore}
                    helpText="How many days before the ship date to notify you"
                    autoComplete="off"
                  />
                )}
              </FormLayout>
            )}
          </BlockStack>
        </Card>

        {/* Order Settings */}
        <Card>
          <BlockStack gap="400">
            <Text as="h2" variant="headingMd">
              Order Settings
            </Text>
            <Checkbox
              label="Automatically tag pre-orders"
              checked={tagOrders}
              onChange={setTagOrders}
              helpText="Add a tag to orders that contain pre-order products"
            />
            {tagOrders && (
              <TextField
                label="Tag Name"
                value={tagName}
                onChange={setTagName}
                placeholder="pre-order"
                helpText="This tag will be added to pre-order orders"
                autoComplete="off"
              />
            )}
            <Checkbox
              label="Add order note with ship date"
              checked={addOrderNote}
              onChange={setAddOrderNote}
              helpText="Add the expected ship date as an order note"
            />
          </BlockStack>
        </Card>

        {/* Save Button */}
        <InlineStack align="end">
          <Button
            variant="primary"
            onClick={handleSave}
            loading={isLoading}
            size="large"
          >
            Save Settings
          </Button>
        </InlineStack>

        {/* spacer */}
        <Box padding="400" />
      </BlockStack>
    </Page>
  );
}
