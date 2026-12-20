import { Skeleton } from "@/components/ui/controls";

export default function VadeMecumNormLoading() {
  return (
    <div className="space-y-6">
      <div className="w-44">
        <Skeleton />
      </div>
      <div className="panel p-6 sm:p-8 space-y-4">
        <Skeleton />
        <Skeleton />
        <div className="w-2/3">
          <Skeleton />
        </div>
      </div>
      <div className="panel p-6 sm:p-10 space-y-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} />
        ))}
      </div>
    </div>
  );
}
