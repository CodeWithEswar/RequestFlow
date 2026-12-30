import { BrandLoadingIndicator } from "@/components/brand";

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-6">
      <BrandLoadingIndicator label="Loading RequestFlow..." size={40} />
    </div>
  );
}
