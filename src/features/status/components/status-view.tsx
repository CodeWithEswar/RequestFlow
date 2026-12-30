"use client";

import { useQuery } from "@tanstack/react-query";
import { CACHE_POLICIES } from "@/config/cache.config";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { StatusSummary } from "@/components/status/status-summary";
import { ServiceStatusList } from "@/components/status/service-status-list";
import { InfrastructureMetrics } from "@/components/status/infrastructure-metrics";
import { AvailabilityHistory } from "@/components/status/availability-history";
import { IncidentHistory } from "@/components/status/incident-history";
import { ScheduledMonitoring } from "@/components/status/scheduled-monitoring";
import type { ApiResponse } from "@/types/api";
import type { PublicStatusResponse } from "@/types/status";

function StatusSkeleton() {
  return (
    <div className="space-y-6 sm:space-y-8" aria-busy="true" aria-label="Loading system status">
      <Skeleton className="h-[104px] w-full rounded-xl motion-reduce:animate-none" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-36 motion-reduce:animate-none" />
        <Skeleton className="h-[260px] w-full rounded-xl motion-reduce:animate-none" />
      </div>
      <Skeleton className="h-[88px] w-full rounded-xl motion-reduce:animate-none" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-40 motion-reduce:animate-none" />
        <Skeleton className="h-[240px] w-full rounded-xl motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function StatusView() {
  const {
    data,
    isPending,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery<PublicStatusResponse>({
    queryKey: ["public-system-status"],
    staleTime: CACHE_POLICIES.publicStatus.staleTime,
    gcTime: CACHE_POLICIES.publicStatus.gcTime,
    placeholderData: (previousData) => previousData,
    refetchOnWindowFocus: false,
    retry: 1,
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/status", {
        method: "GET",
        signal,
      });
      const payload = (await response.json()) as ApiResponse<PublicStatusResponse>;
      if (!response.ok || !payload.success) {
        throw new Error(
          !payload.success
            ? payload.error.message
            : "Unable to load system status."
        );
      }
      return payload.data;
    },
  });

  if (isPending && !data) {
    return <StatusSkeleton />;
  }

  if (!data) {
    return (
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <ErrorState
          title="Status unavailable"
          description={
            error instanceof Error
              ? error.message
              : "Unable to retrieve the latest operational snapshot."
          }
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <StatusSummary
        overall={data.overall}
        title={data.overallTitle}
        message={data.overallMessage}
        healthyCount={data.healthyCount}
        activeCount={data.activeCount}
        checkedAt={data.checkedAt}
        isFetching={isFetching}
        isStaleError={isError}
        onRefresh={() => void refetch()}
      />

      <ServiceStatusList
        services={data.services}
        localWorkspace={data.localWorkspace}
      />

      <InfrastructureMetrics
        healthyCount={data.healthyCount}
        activeCount={data.activeCount}
        averageLatencyMs={data.averageLatencyMs}
        lastPingAt={data.heartbeat.lastPingAt}
        pingCount={data.heartbeat.pingCount}
        nextCronUtc={data.nextCronUtc}
      />

      <AvailabilityHistory
        services={data.services}
        serviceBuckets={data.serviceBuckets}
      />

      <ScheduledMonitoring
        cronSchedule={data.cronSchedule}
        scheduleLabel={data.scheduleLabel}
        lastExecutionAt={data.heartbeat.lastPingAt}
        lastSuccessfulAt={data.heartbeat.lastSuccessfulAt}
        nextCronUtc={data.nextCronUtc}
        maintenance={data.maintenance}
      />

      <IncidentHistory
        incidents={data.incidents}
        trackingEnabled={data.incidentTrackingEnabled}
      />
    </div>
  );
}
