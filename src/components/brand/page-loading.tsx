import { BrandLoadingIndicator } from "@/components/brand";
import { Card, CardContent } from "@/components/ui/card";

export default function PageLoading() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh items-center justify-center bg-background p-4 sm:p-6"
    >
      <Card className="w-full max-w-xs border-dashed bg-card/60 py-0">
        <CardContent className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <BrandLoadingIndicator label="Loading RequestFlow..." size={40} />
          <p className="mt-3 text-xs text-muted-foreground">
            Preparing your workspace…
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
