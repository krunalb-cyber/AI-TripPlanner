import React, { useEffect, useMemo, useState } from "react";
import { adminAPI, handleApiError } from "../services/api";

const AdminAnalytics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadStats = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await adminAPI.getStats();

      setStats(response.data);
    } catch (err) {
      const apiError = handleApiError(err);
      setError(apiError.message || "Failed to load analytics");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const data = stats?.stats || stats || {};

  const chartData = useMemo(
    () => [
      {
        label: "Admins",
        value: Number(data.admins || 0),
        icon: "👑",
      },
      {
        label: "Users",
        value: Number(data.totalUsers || 0),
        icon: "👤",
      },
      {
        label: "Trips",
        value: Number(data.totalTrips || 0),
        icon: "✈️",
      },
      {
        label: "Active",
        value: Number(data.activeUsers || 0),
        icon: "🟢",
      },
      {
        label: "Inactive",
        value: Number(data.inactiveUsers || 0),
        icon: "🔴",
      },
    ],
    [data]
  );

  const maxValue = Math.max(
    ...chartData.map((item) => item.value),
    1
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-xl text-gray-900 dark:text-white">
          Loading Analytics...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </div>

          <button
            onClick={() => loadStats()}
            className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">

        {/* =========================
            HEADER
        ========================= */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Analytics
            </h1>

            <p className="mt-1 text-gray-600 dark:text-gray-400">
              Live platform statistics and insights
            </p>
          </div>

          <button
            onClick={() => loadStats(true)}
            disabled={refreshing}
            className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white shadow hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "🔄 Refresh"}
          </button>
        </div>


        {/* =========================
            STAT CARDS
        ========================= */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">

          {/* ADMINS */}
          <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Total Admins
              </p>

              <span className="text-2xl">
                👑
              </span>
            </div>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
              {data.admins ?? 0}
            </h2>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Admin + Superadmin
            </p>
          </div>


          {/* USERS */}
          <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Total Users
              </p>

              <span className="text-2xl">
                👤
              </span>
            </div>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
              {data.totalUsers ?? 0}
            </h2>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Normal users only
            </p>
          </div>


          {/* TRIPS */}
          <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Total Trips
              </p>

              <span className="text-2xl">
                ✈️
              </span>
            </div>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
              {data.totalTrips ?? 0}
            </h2>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              All generated trips
            </p>
          </div>


          {/* ACTIVE USERS */}
          <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Active Users
              </p>

              <span className="text-2xl">
                🟢
              </span>
            </div>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
              {data.activeUsers ?? 0}
            </h2>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Currently active accounts
            </p>
          </div>


          {/* INACTIVE USERS */}
          <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Inactive Users
              </p>

              <span className="text-2xl">
                🔴
              </span>
            </div>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
              {data.inactiveUsers ?? 0}
            </h2>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Inactive accounts
            </p>
          </div>

        </div>


        {/* =========================
            GRAPH
        ========================= */}
        <div className="mt-8 rounded-xl bg-white p-6 shadow-md dark:bg-gray-800">

          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Platform Overview
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Live comparison of admins, users, trips and account status
            </p>
          </div>


          {/* HORIZONTAL BAR GRAPH */}
          <div className="space-y-6">

            {chartData.map((item) => {
              const percentage =
                item.value === 0
                  ? 0
                  : Math.max(
                      (item.value / maxValue) * 100,
                      5
                    );

              return (
                <div key={item.label}>

                  <div className="mb-2 flex items-center justify-between">

                    <div className="flex items-center gap-2">
                      <span className="text-lg">
                        {item.icon}
                      </span>

                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {item.label}
                      </span>
                    </div>

                    <span className="font-bold text-gray-900 dark:text-white">
                      {item.value}
                    </span>

                  </div>


                  <div className="h-4 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">

                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-700"
                      style={{
                        width: `${percentage}%`,
                      }}
                    />

                  </div>

                </div>
              );
            })}

          </div>

        </div>


        {/* =========================
            DATA STATUS
        ========================= */}
        <div className="mt-6 rounded-lg bg-white p-4 text-sm text-gray-600 shadow dark:bg-gray-800 dark:text-gray-400">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span>
              📊 Data is loaded directly from MongoDB.
            </span>

            <span>
              Use <strong>Refresh</strong> after changing users or trips.
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminAnalytics;