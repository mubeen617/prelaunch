import { Page, Card, BlockStack, Text, Button, Banner } from "@shopify/polaris";
import { useNavigate } from "@remix-run/react";

interface ErrorBoundaryCardProps {
  title?: string;
  message?: string;
  error?: Error | unknown;
}

export function ErrorBoundaryCard({
  title = "Something went wrong",
  message = "We encountered an unexpected error. Please try again.",
  error,
}: ErrorBoundaryCardProps) {
  const navigate = useNavigate();

  return (
    <Page title={title}>
      <BlockStack gap="400">
        <Banner tone="critical">
          <p>{message}</p>
        </Banner>
        {error instanceof Error && process.env.NODE_ENV === "development" && (
          <Card>
            <BlockStack gap="200">
              <Text as="h3" variant="headingSm">
                Debug Info
              </Text>
              <Text as="p" variant="bodyMd" tone="subdued">
                {error.message}
              </Text>
              {error.stack && (
                <pre style={{ fontSize: "12px", overflow: "auto", maxHeight: "200px" }}>
                  {error.stack}
                </pre>
              )}
            </BlockStack>
          </Card>
        )}
        <Card>
          <BlockStack gap="200">
            <Button onClick={() => navigate("/app")}>Back to Dashboard</Button>
          </BlockStack>
        </Card>
      </BlockStack>
    </Page>
  );
}
