/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */

"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { AnalyticsCharts } from "./AnalyticsCharts";
import type { AnalyticsProperty } from "~/types/analytics";

// SWR fetcher function
const fetcher = async (url: string): Promise<unknown> => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message ?? errorMessage;
      } catch {
        // If JSON parsing fails, use the HTTP status message
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("An unexpected error occurred while fetching data");
  }
};

/**
 * Loading Skeleton Component
 */
function LoadingSkeleton() {
  return (
    <div className="animate-pulse rounded-lg bg-white p-6 shadow">
      <div className="mb-4 h-6 w-1/3 rounded bg-gray-200"></div>
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-5">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="rounded-lg bg-gray-100 p-4">
            <div className="mb-2 h-8 rounded bg-gray-200"></div>
            <div className="h-4 w-2/3 rounded bg-gray-200"></div>
          </div>
        ))}
      </div>
      <div className="mb-6 h-64 rounded bg-gray-200"></div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="h-64 rounded bg-gray-200"></div>
        <div className="h-64 rounded bg-gray-200"></div>
      </div>
    </div>
  );
}

/**
 * Error Display Component
 */
function ErrorDisplay({
  error,
  onRetry,
  propertyName,
}: {
  error: string | Error;
  onRetry?: () => void;
  propertyName: string;
}) {
  const errorMessage =
    typeof error === "string"
      ? error
      : error.message || "An unknown error occurred";

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h3 className="mb-4 text-lg font-medium text-gray-900">{propertyName}</h3>
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <div className="flex items-center">
          <svg
            className="mr-2 h-5 w-5 text-red-400"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <h4 className="text-sm font-medium text-red-800">
            Error Loading Analytics Data
          </h4>
        </div>
        <div className="mt-2 text-sm text-red-700">{errorMessage}</div>
        {onRetry && (
          <div className="mt-3">
            <button
              onClick={onRetry}
              className="inline-flex items-center rounded-md border border-transparent bg-red-100 px-3 py-2 text-sm leading-4 font-medium text-red-700 hover:bg-red-200 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:outline-none"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface PropertyAnalyticsProps {
  property: AnalyticsProperty;
  startDate?: string;
  endDate?: string;
  onRefresh?: () => void;
  hideFailedDashboards?: boolean;
}

function PropertyAnalytics({
  property,
  startDate = "7daysAgo",
  endDate = "today",
  onRefresh,
  hideFailedDashboards = false,
}: PropertyAnalyticsProps) {
  const { data, error, mutate, isLoading } = useSWR(
    `/api/analytics/properties/${property.propertyId}/data?startDate=${startDate}&endDate=${endDate}`,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
      errorRetryCount: 0,
    },
  );
  const handleRefresh = () => {
    void mutate();
    onRefresh?.();
  };

  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    if (hideFailedDashboards) {
      return null;
    }
    return (
      <ErrorDisplay
        error={error as Error}
        onRetry={handleRefresh}
        propertyName={property.displayName}
      />
    );
  }

  // Hide the entire card if there's no data or no rows
  if (
    !data ||
    typeof data !== "object" ||
    !("data" in data) ||
    !data.data ||
    typeof data.data !== "object" ||
    !("rows" in data.data) ||
    !Array.isArray(data.data.rows) ||
    data.data.rows.length === 0
  ) {
    if (hideFailedDashboards) {
      return null;
    }
    return (
      <div className="rounded-lg bg-white p-6 shadow">
        <h3 className="mb-4 text-lg font-medium text-gray-900">
          {property.displayName} ({property.propertyId})
        </h3>
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
          <div className="flex items-center">
            <svg
              className="mr-2 h-5 w-5 text-yellow-400"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <h4 className="text-sm font-medium text-yellow-800">
              No Data Available
            </h4>
          </div>
          <div className="mt-2 text-sm text-yellow-700">
            No analytics data found for the selected date range.
          </div>
        </div>
      </div>
    );
  }

  return (
    <AnalyticsCharts
      data={(data as { data: unknown }).data}
      propertyName={`${property.displayName} (${property.propertyId})`}
      onRefresh={handleRefresh}
    />
  );
}

interface PropertyAnalyticsDashboardProps {
  properties: AnalyticsProperty[];
}

export function PropertyAnalyticsDashboard({
  properties,
}: PropertyAnalyticsDashboardProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [dateRange, setDateRange] = useState({
    startDate: "7daysAgo",
    endDate: "today",
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [hideFailedDashboards, setHideFailedDashboards] = useState(true);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === "loading") return; // Still loading
    if (!session) {
      router.push("/");
      return;
    }
  }, [session, status, router]);

  // Show loading state while checking authentication
  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render anything if not authenticated (will redirect)
  if (!session) {
    return null;
  }

  if (!properties || properties.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-600">
            No properties available to display analytics data.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="px-4 py-6 sm:px-0">
          <div className="border-b border-gray-200 pb-4">
            <h1 className="text-3xl leading-tight font-bold text-gray-900">
              Analytics Data & Metrics
            </h1>
          </div>
        </div>

        {/* Controls */}
        <div className="mb-8 px-4 sm:px-0">
          <div className="rounded-lg bg-white p-4 shadow">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="mb-4 text-lg font-medium text-gray-900">
                    Date Range & Controls
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        setDateRange({
                          startDate: "1daysAgo",
                          endDate: "today",
                        })
                      }
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        dateRange.startDate === "1daysAgo"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      Yesterday
                    </button>
                    <button
                      onClick={() =>
                        setDateRange({
                          startDate: "7daysAgo",
                          endDate: "today",
                        })
                      }
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        dateRange.startDate === "7daysAgo"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      Last 7 Days
                    </button>
                    <button
                      onClick={() =>
                        setDateRange({
                          startDate: "14daysAgo",
                          endDate: "today",
                        })
                      }
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        dateRange.startDate === "14daysAgo"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      Last 14 Days
                    </button>
                    <button
                      onClick={() =>
                        setDateRange({
                          startDate: "30daysAgo",
                          endDate: "today",
                        })
                      }
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        dateRange.startDate === "30daysAgo"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      Last 30 Days
                    </button>
                    <button
                      onClick={() =>
                        setDateRange({
                          startDate: "90daysAgo",
                          endDate: "today",
                        })
                      }
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        dateRange.startDate === "90daysAgo"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      Last 90 Days
                    </button>
                    <button
                      onClick={() =>
                        setDateRange({
                          startDate: "180daysAgo",
                          endDate: "today",
                        })
                      }
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        dateRange.startDate === "180daysAgo"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      Last 6 Months
                    </button>
                    <button
                      onClick={() =>
                        setDateRange({
                          startDate: "365daysAgo",
                          endDate: "today",
                        })
                      }
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        dateRange.startDate === "365daysAgo"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      Last Year
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      // Force refresh all data by incrementing refresh key
                      setRefreshKey((prev: number) => prev + 1);
                    }}
                    className="inline-flex items-center rounded-md border border-transparent bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:outline-none"
                  >
                    <svg
                      className="mr-2 h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    Refresh All Data
                  </button>
                </div>
              </div>

              {/* Hide Failed Dashboards Toggle */}
              <div className="flex items-center justify-between border-t border-gray-200 pt-4">
                <div className="flex items-center">
                  <input
                    id="hide-failed-dashboards"
                    type="checkbox"
                    checked={hideFailedDashboards}
                    onChange={(e) => setHideFailedDashboards(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label
                    htmlFor="hide-failed-dashboards"
                    className="ml-2 text-sm text-gray-700"
                  >
                    Hide failed or empty dashboards
                  </label>
                </div>
                <div className="text-xs text-gray-500">
                  {hideFailedDashboards
                    ? "Only showing dashboards with data"
                    : "Showing all dashboards"}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Analytics Charts for Each Property */}
        <div className="space-y-8 px-4 sm:px-0">
          {properties.map((property: AnalyticsProperty) => (
            <PropertyAnalytics
              key={`${property.propertyId}-${refreshKey}`}
              property={property}
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
              hideFailedDashboards={hideFailedDashboards}
              onRefresh={() => {
                // Individual property refresh callback if needed
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
