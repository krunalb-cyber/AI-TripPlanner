import React, { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { adminAPI, handleApiError } from "../services/api";

const AdminDashboard = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Trip edit states
  const [editingTrip, setEditingTrip] = useState(null);
  const [savingTrip, setSavingTrip] = useState(false);

  const [tripForm, setTripForm] = useState({
    title: "",
    description: "",
    city: "",
    country: "",
    budgetMin: "",
    budgetMax: "",
    currency: "USD",
    duration: "",
    travelStyle: "budget",
    groupSize: 1,
    accommodation: "hotel",
    status: "draft",
    startDate: "",
    endDate: "",
    notes: "",
    isPublic: false,
  });

  const loadAdminData = async () => {
    try {
      setLoading(true);
      setError("");

      const [statsRes, usersRes, tripsRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers(),
        adminAPI.getTrips(),
      ]);

      setStats(statsRes.data?.stats || statsRes.data?.data || {});
      setUsers(usersRes.data?.users || []);
      setTrips(tripsRes.data?.trips || []);
    } catch (err) {
      const apiError = handleApiError(err);
      setError(apiError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  // =========================
  // USER ACTIONS
  // =========================

  const handleUserStatus = async (id, isActive) => {
    try {
      await adminAPI.updateUser(id, {
        isActive: !isActive,
      });

      setUsers((prev) =>
        prev.map((u) =>
          u._id === id
            ? { ...u, isActive: !isActive }
            : u
        )
      );
    } catch (err) {
      alert(handleApiError(err).message);
    }
  };

  const handleDeleteUser = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this user?"
      )
    ) {
      return;
    }

    try {
      await adminAPI.deleteUser(id);

      setUsers((prev) =>
        prev.filter((u) => u._id !== id)
      );
    } catch (err) {
      alert(handleApiError(err).message);
    }
  };

  // =========================
  // TRIP ACTIONS
  // =========================

  const handleDeleteTrip = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this trip?"
      )
    ) {
      return;
    }

    try {
      await adminAPI.deleteTrip(id);

      setTrips((prev) =>
        prev.filter((trip) => trip._id !== id)
      );
    } catch (err) {
      alert(handleApiError(err).message);
    }
  };

  // =========================
  // OPEN TRIP EDIT
  // =========================

  const handleEditTrip = (trip) => {
    setEditingTrip(trip);

    setTripForm({
      title: trip.title || "",
      description: trip.description || "",

      city:
        trip.destination?.city || "",

      country:
        trip.destination?.country || "",

      budgetMin:
        trip.preferences?.budget?.min ?? "",

      budgetMax:
        trip.preferences?.budget?.max ?? "",

      currency:
        trip.preferences?.budget?.currency || "USD",

      duration:
        trip.preferences?.duration ?? "",

      travelStyle:
        trip.preferences?.travelStyle || "budget",

      groupSize:
        trip.preferences?.groupSize ?? 1,

      accommodation:
        trip.preferences?.accommodation || "hotel",

      status:
        trip.status || "draft",

      startDate: trip.startDate
        ? new Date(trip.startDate)
            .toISOString()
            .split("T")[0]
        : "",

      endDate: trip.endDate
        ? new Date(trip.endDate)
            .toISOString()
            .split("T")[0]
        : "",

      notes:
        trip.notes || "",

      isPublic:
        trip.isPublic === true,
    });
  };

  // =========================
  // CLOSE TRIP EDIT
  // =========================

  const handleCloseTripEdit = () => {
    setEditingTrip(null);

    setTripForm({
      title: "",
      description: "",
      city: "",
      country: "",
      budgetMin: "",
      budgetMax: "",
      currency: "USD",
      duration: "",
      travelStyle: "budget",
      groupSize: 1,
      accommodation: "hotel",
      status: "draft",
      startDate: "",
      endDate: "",
      notes: "",
      isPublic: false,
    });
  };

  // =========================
  // TRIP FORM CHANGE
  // =========================

  const handleTripFormChange = (e) => {
    const { name, value, type, checked } = e.target;

    setTripForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));
  };

  // =========================
  // SAVE TRIP
  // =========================

  const handleSaveTrip = async (e) => {
    e.preventDefault();

    if (!editingTrip) {
      return;
    }

    try {
      setSavingTrip(true);

      const updateData = {
        title: tripForm.title,
        description: tripForm.description,

        destination: {
          city: tripForm.city,
          country: tripForm.country,
        },

        preferences: {
          budget: {
            min:
              tripForm.budgetMin === ""
                ? undefined
                : Number(tripForm.budgetMin),

            max:
              tripForm.budgetMax === ""
                ? undefined
                : Number(tripForm.budgetMax),

            currency: tripForm.currency,
          },

          duration: Number(tripForm.duration),

          travelStyle:
            tripForm.travelStyle,

          groupSize:
            Number(tripForm.groupSize),

          accommodation:
            tripForm.accommodation,
        },

        status: tripForm.status,

        startDate:
          tripForm.startDate || undefined,

        endDate:
          tripForm.endDate || undefined,

        notes: tripForm.notes,

        isPublic: tripForm.isPublic,
      };

      const response = await adminAPI.updateTrip(
        editingTrip._id,
        updateData
      );

      const updatedTrip =
        response.data?.trip;

      setTrips((prev) =>
        prev.map((trip) =>
          trip._id === editingTrip._id
            ? updatedTrip || {
                ...trip,
                ...updateData,
              }
            : trip
        )
      );

      handleCloseTripEdit();

      alert("Trip updated successfully");

    } catch (err) {
      const apiError = handleApiError(err);

      alert(
        apiError.message ||
          "Failed to update trip"
      );
    } finally {
      setSavingTrip(false);
    }
  };

  // =========================
  // LOADING
  // =========================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">
          Loading Admin Dashboard...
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

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Admin Dashboard
          </h1>

          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Welcome, {user?.name || "Admin"}
          </p>
        </div>

        {/* =========================
            ERROR
        ========================= */}

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-100 text-red-700">
            {error}
          </div>
        )}

        {/* =========================
            STATS
        ========================= */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6">
            <p className="text-gray-500 dark:text-gray-400">
              Total Users
            </p>

            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
              {stats?.users ??
                stats?.totalUsers ??
                users.length}
            </h2>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6">
            <p className="text-gray-500 dark:text-gray-400">
              Total Trips
            </p>

            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
              {stats?.trips ??
                stats?.totalTrips ??
                trips.length}
            </h2>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6">
            <p className="text-gray-500 dark:text-gray-400">
              Active Users
            </p>

            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
              {stats?.activeUsers ??
                users.filter(
                  (u) => u.isActive
                ).length}
            </h2>
          </div>

        </div>

        {/* =========================
            USERS
        ========================= */}

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow mb-8 overflow-hidden">

          <div className="p-6 border-b dark:border-gray-700">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              User Management
            </h2>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full">

              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="text-left p-4">
                    Name
                  </th>

                  <th className="text-left p-4">
                    Email
                  </th>

                  <th className="text-left p-4">
                    Role
                  </th>

                  <th className="text-left p-4">
                    Status
                  </th>

                  <th className="text-left p-4">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>

                {users.map((u) => (
                  <tr
                    key={u._id}
                    className="border-t dark:border-gray-700"
                  >

                    <td className="p-4 text-gray-900 dark:text-white">
                      {u.name}
                    </td>

                    <td className="p-4 text-gray-600 dark:text-gray-300">
                      {u.email}
                    </td>

                    <td className="p-4">
                      <span className="px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-700">
                        {u.role}
                      </span>
                    </td>

                    <td className="p-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm ${
                          u.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {u.isActive
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td className="p-4">

                      <div className="flex gap-2">

                        {u._id !== user?._id && (
                          <button
                            onClick={() =>
                              handleUserStatus(
                                u._id,
                                u.isActive
                              )
                            }
                            className={`px-3 py-2 rounded-lg text-white ${
                              u.isActive
                                ? "bg-orange-500 hover:bg-orange-600"
                                : "bg-green-600 hover:bg-green-700"
                            }`}
                          >
                            {u.isActive
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        )}

                        {u._id !== user?._id && (
                          <button
                            onClick={() =>
                              handleDeleteUser(
                                u._id
                              )
                            }
                            className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white"
                          >
                            Delete
                          </button>
                        )}

                      </div>

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

            {users.length === 0 && (
              <div className="p-8 text-center text-gray-500">
                No users found.
              </div>
            )}

          </div>
        </div>

        {/* =========================
            TRIPS
        ========================= */}

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-hidden">

          <div className="p-6 border-b dark:border-gray-700">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Trip Management
            </h2>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full">

              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>

                  <th className="text-left p-4">
                    Title
                  </th>

                  <th className="text-left p-4">
                    Destination
                  </th>

                  <th className="text-left p-4">
                    User
                  </th>

                  <th className="text-left p-4">
                    Status
                  </th>

                  <th className="text-left p-4">
                    Created
                  </th>

                  <th className="text-left p-4">
                    Action
                  </th>

                </tr>
              </thead>

              <tbody>

                {trips.map((trip) => (
                  <tr
                    key={trip._id}
                    className="border-t dark:border-gray-700"
                  >

                    <td className="p-4 text-gray-900 dark:text-white">
                      {trip.title ||
                        "Untitled Trip"}
                    </td>

                    <td className="p-4 text-gray-900 dark:text-white">
                      {typeof trip.destination ===
                      "object"
                        ? `${trip.destination?.city || ""}${
                            trip.destination?.city &&
                            trip.destination?.country
                              ? ", "
                              : ""
                          }${
                            trip.destination
                              ?.country || ""
                          }`
                        : trip.destination ||
                          trip.input
                            ?.destination ||
                          "Unknown"}
                    </td>

                    <td className="p-4 text-gray-600 dark:text-gray-300">
                      {trip.user?.name ||
                        trip.user?.email ||
                        "Unknown"}
                    </td>

                    <td className="p-4">
                      <span className="px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-700">
                        {trip.status ||
                          "draft"}
                      </span>
                    </td>

                    <td className="p-4 text-gray-600 dark:text-gray-300">
                      {trip.createdAt
                        ? new Date(
                            trip.createdAt
                          ).toLocaleDateString()
                        : "-"}
                    </td>

                    <td className="p-4">

                      <div className="flex gap-2">

                        {/* EDIT */}
                        <button
                          onClick={() =>
                            handleEditTrip(
                              trip
                            )
                          }
                          className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          Edit
                        </button>

                        {/* DELETE */}
                        <button
                          onClick={() =>
                            handleDeleteTrip(
                              trip._id
                            )
                          }
                          className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white"
                        >
                          Delete
                        </button>

                      </div>

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

            {trips.length === 0 && (
              <div className="p-8 text-center text-gray-500">
                No trips found.
              </div>
            )}

          </div>
        </div>

      </div>

      {/* =====================================================
          EDIT TRIP MODAL
      ===================================================== */}

      {editingTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">

          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-gray-800 shadow-2xl">

            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white dark:bg-gray-800 dark:border-gray-700 p-6">

              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Edit Trip
                </h2>

                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Update trip information
                </p>
              </div>

              <button
                type="button"
                onClick={
                  handleCloseTripEdit
                }
                className="text-3xl text-gray-500 hover:text-gray-900 dark:hover:text-white"
              >
                ×
              </button>

            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleSaveTrip}
              className="p-6 space-y-5"
            >

              {/* Title */}
              <div>
                <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Trip Title
                </label>

                <input
                  type="text"
                  name="title"
                  value={tripForm.title}
                  onChange={
                    handleTripFormChange
                  }
                  required
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Description
                </label>

                <textarea
                  name="description"
                  value={
                    tripForm.description
                  }
                  onChange={
                    handleTripFormChange
                  }
                  rows="3"
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                />
              </div>

              {/* Destination */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                  Destination
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      City
                    </label>

                    <input
                      type="text"
                      name="city"
                      value={tripForm.city}
                      onChange={
                        handleTripFormChange
                      }
                      required
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    />
                  </div>

                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Country
                    </label>

                    <input
                      type="text"
                      name="country"
                      value={
                        tripForm.country
                      }
                      onChange={
                        handleTripFormChange
                      }
                      required
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    />
                  </div>

                </div>
              </div>

              {/* Preferences */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                  Trip Preferences
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  {/* Budget Min */}
                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Minimum Budget
                    </label>

                    <input
                      type="number"
                      name="budgetMin"
                      value={
                        tripForm.budgetMin
                      }
                      onChange={
                        handleTripFormChange
                      }
                      min="0"
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    />
                  </div>

                  {/* Budget Max */}
                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Maximum Budget
                    </label>

                    <input
                      type="number"
                      name="budgetMax"
                      value={
                        tripForm.budgetMax
                      }
                      onChange={
                        handleTripFormChange
                      }
                      min="0"
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    />
                  </div>

                  {/* Currency */}
                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Currency
                    </label>

                    <select
                      name="currency"
                      value={
                        tripForm.currency
                      }
                      onChange={
                        handleTripFormChange
                      }
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    >
                      <option value="USD">
                        USD
                      </option>
                      <option value="INR">
                        INR
                      </option>
                      <option value="EUR">
                        EUR
                      </option>
                      <option value="GBP">
                        GBP
                      </option>
                    </select>
                  </div>

                  {/* Duration */}
                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Duration (Days)
                    </label>

                    <input
                      type="number"
                      name="duration"
                      value={
                        tripForm.duration
                      }
                      onChange={
                        handleTripFormChange
                      }
                      min="1"
                      required
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    />
                  </div>

                  {/* Travel Style */}
                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Travel Style
                    </label>

                    <select
                      name="travelStyle"
                      value={
                        tripForm.travelStyle
                      }
                      onChange={
                        handleTripFormChange
                      }
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    >
                      <option value="budget">
                        Budget
                      </option>

                      <option value="mid-range">
                        Mid-range
                      </option>

                      <option value="luxury">
                        Luxury
                      </option>

                      <option value="adventure">
                        Adventure
                      </option>

                      <option value="relaxation">
                        Relaxation
                      </option>

                      <option value="cultural">
                        Cultural
                      </option>
                    </select>
                  </div>

                  {/* Group Size */}
                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Group Size
                    </label>

                    <input
                      type="number"
                      name="groupSize"
                      value={
                        tripForm.groupSize
                      }
                      onChange={
                        handleTripFormChange
                      }
                      min="1"
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    />
                  </div>

                  {/* Accommodation */}
                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Accommodation
                    </label>

                    <select
                      name="accommodation"
                      value={
                        tripForm.accommodation
                      }
                      onChange={
                        handleTripFormChange
                      }
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    >
                      <option value="hotel">
                        Hotel
                      </option>

                      <option value="hostel">
                        Hostel
                      </option>

                      <option value="apartment">
                        Apartment
                      </option>

                      <option value="resort">
                        Resort
                      </option>
                    </select>
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Status
                    </label>

                    <select
                      name="status"
                      value={
                        tripForm.status
                      }
                      onChange={
                        handleTripFormChange
                      }
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    >
                      <option value="draft">
                        Draft
                      </option>

                      <option value="upcoming">
                        Upcoming
                      </option>

                      <option value="ongoing">
                        Ongoing
                      </option>

                      <option value="completed">
                        Completed
                      </option>

                      <option value="cancelled">
                        Cancelled
                      </option>
                    </select>
                  </div>

                </div>
              </div>

              {/* Dates */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                  Trip Dates
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Start Date
                    </label>

                    <input
                      type="date"
                      name="startDate"
                      value={
                        tripForm.startDate
                      }
                      onChange={
                        handleTripFormChange
                      }
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    />
                  </div>

                  <div>
                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                      End Date
                    </label>

                    <input
                      type="date"
                      name="endDate"
                      value={
                        tripForm.endDate
                      }
                      onChange={
                        handleTripFormChange
                      }
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                    />
                  </div>

                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Notes
                </label>

                <textarea
                  name="notes"
                  value={tripForm.notes}
                  onChange={
                    handleTripFormChange
                  }
                  rows="3"
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-2"
                />
              </div>

              {/* Public */}
              <div className="flex items-center gap-3">

                <input
                  type="checkbox"
                  name="isPublic"
                  checked={
                    tripForm.isPublic
                  }
                  onChange={
                    handleTripFormChange
                  }
                  className="h-5 w-5"
                />

                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Make this trip public
                </label>

              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-700">

                <button
                  type="button"
                  onClick={
                    handleCloseTripEdit
                  }
                  className="px-5 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingTrip}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingTrip
                    ? "Saving..."
                    : "Save Changes"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;