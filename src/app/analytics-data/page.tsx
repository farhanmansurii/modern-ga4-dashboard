"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PropertyAnalyticsDashboard } from "~/components/PropertyAnalyticsDashboard";
import type { AnalyticsProperty } from "~/types/analytics";

export default function AnalyticsDataPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [properties, setProperties] = useState<AnalyticsProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === "loading") return; // Still loading
    if (!session) {
      router.push("/");
      return;
    }
  }, [session, status, router]);

  // Fetch properties data
  useEffect(() => {
    if (!session) return;

    const fetchProperties = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/analytics/properties");

        if (!response.ok) {
          throw new Error(`Failed to fetch properties: ${response.statusText}`);
        }

        const data = (await response.json()) as {
          properties: AnalyticsProperty[];
        };
        setProperties(data.properties ?? []);
      } catch (err) {
        console.error("Error fetching properties:", err);
        setError(
          err instanceof Error ? err.message : "Failed to fetch properties",
        );
      } finally {
        setLoading(false);
      }
    };

    void fetchProperties();
  }, [session]);

  // Show loading state while checking authentication or fetching data
  if (status === "loading" || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">
            {status === "loading" ? "Loading..." : "Fetching properties..."}
          </p>
        </div>
      </div>
    );
  }

  // Don't render anything if not authenticated (will redirect)
  if (!session) {
    return null;
  }

  // Show error state
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mb-4 text-xl text-red-600">Error</div>
          <p className="mb-4 text-gray-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return <PropertyAnalyticsDashboard properties={properties} />;
}
