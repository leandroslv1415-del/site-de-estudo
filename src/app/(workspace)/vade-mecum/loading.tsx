import { Skeleton } from "@/components/ui/controls";

export default function VadeMecumLoading() {
  return (
    <div className="space-y-6">
      <div className="panel p-6 sm:p-8 space-y-4">
        <Skeleton />
        <div className="w-64">
          <Skeleton />
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_13rem_13rem_6rem] pt-2">
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      </div>
      <div className="grid gap-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="panel p-5 space-y-3">
            <Skeleton />
            <Skeleton />
          </div>
        ))}
      </div>
    </div>
  );
}
