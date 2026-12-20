import { Skeleton } from "@/components/ui/controls";

export default function VadeMecumLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-8">
      <div className="panel p-6 sm:p-8 space-y-4">
        <Skeleton />
        <div className="w-64">
          <Skeleton />
        </div>
        <div className="pt-2">
          <Skeleton />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="panel p-4 space-y-3">
            <Skeleton />
            <Skeleton />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="panel p-4">
            <Skeleton />
          </div>
        ))}
      </div>
    </div>
  );
}
