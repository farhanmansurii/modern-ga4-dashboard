"use client";

import { useMemo } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { AnalyticsData } from "~/types/analytics";

interface AnalyticsChartsProps {
  data: unknown;
  propertyName: string;
  onRefresh?: () => void;
}

interface TimeSeriesEntry {
  date: string;
  activeUsers: number;
  newUsers: number;
  sessions: number;
  pageviews: number;
  bounceRate: number;
  sessionDuration: number;
  count: number;
  formattedDate: string;
}

interface DeviceEntry {
  name: string;
  activeUsers: number;
  sessions: number;
}

interface CountryEntry {
  name: string;
  activeUsers: number;
  sessions: number;
}

const COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884D8",
  "#82CA9D",
];

// Type guard to check if data is AnalyticsData
function isAnalyticsData(data: unknown): data is AnalyticsData {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const obj = data as Record<string, unknown>;
  return (
    "rows" in obj &&
    Array.isArray(obj.rows) &&
    "dimensionHeaders" in obj &&
    "metricHeaders" in obj
  );
}

export function AnalyticsCharts({
  data,
  propertyName,
  onRefresh,
}: AnalyticsChartsProps) {
  // Process data for different chart types
  const chartData = useMemo(() => {
    if (!isAnalyticsData(data) || !data.rows || data.rows.length === 0) {
      return {
        timeSeriesData: [],
        deviceData: [],
        countryData: [],
        metricsOverview: [],
        totals: {
          activeUsers: 0,
          newUsers: 0,
          sessions: 0,
          pageviews: 0,
          bounceRate: 0,
          sessionDuration: 0,
        },
      };
    }

    // Group data by date for time series
    const timeSeriesMap = new Map<string, TimeSeriesEntry>();
    const deviceMap = new Map<string, DeviceEntry>();
    const countryMap = new Map<string, CountryEntry>();

    data.rows.forEach((row) => {
      const date = row.dimensionValues[0]?.value ?? "";
      const country = row.dimensionValues[1]?.value ?? "";
      const device = row.dimensionValues[2]?.value ?? "";

      const activeUsers = parseInt(row.metricValues[0]?.value ?? "0");
      const newUsers = parseInt(row.metricValues[1]?.value ?? "0");
      const sessions = parseInt(row.metricValues[2]?.value ?? "0");
      const screenPageViews = parseInt(row.metricValues[3]?.value ?? "0");
      const bounceRate = parseFloat(row.metricValues[4]?.value ?? "0");
      const averageSessionDuration = parseFloat(
        row.metricValues[5]?.value ?? "0",
      );

      // Time series data
      if (!timeSeriesMap.has(date)) {
        timeSeriesMap.set(date, {
          date,
          activeUsers: 0,
          newUsers: 0,
          sessions: 0,
          pageviews: 0,
          bounceRate: 0,
          sessionDuration: 0,
          count: 0,
          formattedDate: "",
        });
      }
      const timeEntry = timeSeriesMap.get(date);
      if (timeEntry) {
        timeEntry.activeUsers += activeUsers;
        timeEntry.newUsers += newUsers;
        timeEntry.sessions += sessions;
        timeEntry.pageviews += screenPageViews;
        timeEntry.bounceRate += bounceRate;
        timeEntry.sessionDuration += averageSessionDuration;
        timeEntry.count += 1;
      }

      // Device data
      if (!deviceMap.has(device)) {
        deviceMap.set(device, { name: device, activeUsers: 0, sessions: 0 });
      }
      const deviceEntry = deviceMap.get(device);
      if (deviceEntry) {
        deviceEntry.activeUsers += activeUsers;
        deviceEntry.sessions += sessions;
      }

      // Country data
      if (!countryMap.has(country)) {
        countryMap.set(country, { name: country, activeUsers: 0, sessions: 0 });
      }
      const countryEntry = countryMap.get(country);
      if (countryEntry) {
        countryEntry.activeUsers += activeUsers;
        countryEntry.sessions += sessions;
      }
    });

    // Convert maps to arrays and calculate averages for time series
    const timeSeriesData = Array.from(timeSeriesMap.values())
      .map((entry) => ({
        ...entry,
        bounceRate: entry.count > 0 ? entry.bounceRate / entry.count : 0,
        sessionDuration:
          entry.count > 0 ? entry.sessionDuration / entry.count : 0,
        // Format date properly - GA4 returns dates in YYYYMMDD format
        formattedDate:
          entry.date.length === 8
            ? `${entry.date.slice(0, 4)}-${entry.date.slice(4, 6)}-${entry.date.slice(6, 8)}`
            : entry.date,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const deviceData = Array.from(deviceMap.values())
      .sort((a, b) => b.activeUsers - a.activeUsers)
      .slice(0, 10);

    const countryData = Array.from(countryMap.values())
      .sort((a, b) => b.activeUsers - a.activeUsers)
      .slice(0, 10);

    // Calculate totals from the actual data rows
    let totalActiveUsers = 0;
    let totalNewUsers = 0;
    let totalSessions = 0;
    let totalPageviews = 0;
    let totalBounceRate = 0;
    let totalSessionDuration = 0;
    let rowCount = 0;

    data.rows.forEach((row) => {
      const activeUsers = parseInt(row.metricValues[0]?.value ?? "0");
      const newUsers = parseInt(row.metricValues[1]?.value ?? "0");
      const sessions = parseInt(row.metricValues[2]?.value ?? "0");
      const pageviews = parseInt(row.metricValues[3]?.value ?? "0");
      const bounceRate = parseFloat(row.metricValues[4]?.value ?? "0");
      const sessionDuration = parseFloat(row.metricValues[5]?.value ?? "0");

      totalActiveUsers += activeUsers;
      totalNewUsers += newUsers;
      totalSessions += sessions;
      totalPageviews += pageviews;
      totalBounceRate += bounceRate;
      totalSessionDuration += sessionDuration;
      rowCount++;
    });

    const avgBounceRate = rowCount > 0 ? totalBounceRate / rowCount : 0;
    const avgSessionDuration =
      rowCount > 0 ? totalSessionDuration / rowCount : 0;

    const metricsOverview = [
      { name: "Active Users", value: totalActiveUsers },
      { name: "New Users", value: totalNewUsers },
      { name: "Sessions", value: totalSessions },
      { name: "Screen Page Views", value: totalPageviews },
    ];

    return {
      timeSeriesData,
      deviceData,
      countryData,
      metricsOverview,
      totals: {
        activeUsers: totalActiveUsers,
        newUsers: totalNewUsers,
        sessions: totalSessions,
        pageviews: totalPageviews,
        bounceRate: avgBounceRate,
        sessionDuration: avgSessionDuration,
      },
    };
  }, [data, propertyName]);

  // This component should not render if there's no data (handled by parent)
  if (!isAnalyticsData(data) || !data.rows || data.rows.length === 0) {
    return (
      <div className="space-y-8 rounded-lg bg-white p-6 shadow">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">
              {propertyName}
            </h3>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 rounded-lg bg-white p-6 shadow">
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">{propertyName}</h3>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-sm leading-4 font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none"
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
              Refresh
            </button>
          )}
        </div>

        {/* Overview Cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-6">
          <div className="rounded-lg bg-blue-50 p-4">
            <div className="text-2xl font-bold text-blue-600">
              {chartData.totals.activeUsers.toLocaleString()}
            </div>
            <div className="text-sm text-blue-800">Active Users</div>
          </div>
          <div className="rounded-lg bg-green-50 p-4">
            <div className="text-2xl font-bold text-green-600">
              {chartData.totals.newUsers.toLocaleString()}
            </div>
            <div className="text-sm text-green-800">New Users</div>
          </div>
          <div className="rounded-lg bg-purple-50 p-4">
            <div className="text-2xl font-bold text-purple-600">
              {chartData.totals.sessions.toLocaleString()}
            </div>
            <div className="text-sm text-purple-800">Sessions</div>
          </div>
          <div className="rounded-lg bg-yellow-50 p-4">
            <div className="text-2xl font-bold text-yellow-600">
              {chartData.totals.pageviews.toLocaleString()}
            </div>
            <div className="text-sm text-yellow-800">Screen Page Views</div>
          </div>
          <div className="rounded-lg bg-orange-50 p-4">
            <div className="text-2xl font-bold text-orange-600">
              {chartData.totals.bounceRate.toFixed(1)}%
            </div>
            <div className="text-sm text-orange-800">Bounce Rate</div>
          </div>
          <div className="rounded-lg bg-indigo-50 p-4">
            <div className="text-2xl font-bold text-indigo-600">
              {Math.round(chartData.totals.sessionDuration)}s
            </div>
            <div className="text-sm text-indigo-800">Avg Session Duration</div>
          </div>
        </div>
      </div>

      {/* Time Series Chart */}
      {chartData.timeSeriesData.length > 0 && (
        <div>
          <h4 className="text-md mb-4 font-medium text-gray-900">
            Users & Sessions Over Time
          </h4>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData.timeSeriesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="formattedDate"
                tick={{ fontSize: 12 }}
                tickFormatter={(value) => {
                  try {
                    return new Date(String(value)).toLocaleDateString();
                  } catch {
                    return String(value);
                  }
                }}
              />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                labelFormatter={(value) => {
                  try {
                    return new Date(String(value)).toLocaleDateString();
                  } catch {
                    return String(value);
                  }
                }}
                formatter={(value: number, name: string) => [
                  typeof value === "number"
                    ? value.toLocaleString()
                    : String(value),
                  name,
                ]}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="activeUsers"
                stroke="#0088FE"
                strokeWidth={2}
                name="Active Users"
              />
              <Line
                type="monotone"
                dataKey="newUsers"
                stroke="#00C49F"
                strokeWidth={2}
                name="New Users"
              />
              <Line
                type="monotone"
                dataKey="sessions"
                stroke="#FFBB28"
                strokeWidth={2}
                name="Sessions"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Device Breakdown */}
      {chartData.deviceData.length > 0 && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div>
            <h4 className="text-md mb-4 font-medium text-gray-900">
              Active Users by Device
            </h4>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={chartData.deviceData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="activeUsers"
                >
                  {chartData.deviceData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => value.toLocaleString()}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Top Countries */}
          <div>
            <h4 className="text-md mb-4 font-medium text-gray-900">
              Top Countries by Active Users
            </h4>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData.countryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number) => value.toLocaleString()}
                />
                <Bar dataKey="activeUsers" fill="#0088FE" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
