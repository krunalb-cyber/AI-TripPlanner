import React, { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { adminAPI, handleApiError } from "../services/api";

const AdminUsers = () => {
  const { user } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
    isActive: true,
  });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await adminAPI.getUsers();

      setUsers(response.data?.users || []);
    } catch (err) {
      const apiError = handleApiError(err);
      setError(apiError.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // OPEN EDIT FORM
  // =========================
  const openEditUser = (item) => {
    setEditingUser(item);

    setFormData({
      name: item.name || "",
      email: item.email || "",
      password: "",
      role: item.role || "user",
      isActive: item.isActive !== false,
    });
  };

  // =========================
  // CLOSE EDIT FORM
  // =========================
  const closeEditUser = () => {
    setEditingUser(null);

    setFormData({
      name: "",
      email: "",
      password: "",
      role: "user",
      isActive: true,
    });
  };

  // =========================
  // FORM CHANGE
  // =========================
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((oldData) => ({
      ...oldData,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // =========================
  // SAVE USER
  // =========================
  const saveUser = async (e) => {
    e.preventDefault();

    if (!editingUser) return;

    try {
      setSaving(true);

      const updateData = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
        isActive: formData.isActive,
      };

      // Password only send if admin entered a new password
      if (formData.password.trim()) {
        updateData.password = formData.password.trim();
      }

      const response = await adminAPI.updateUser(
        editingUser._id,
        updateData
      );

      const updatedUser = response.data?.user;

      setUsers((oldUsers) =>
        oldUsers.map((item) =>
          item._id === editingUser._id
            ? {
                ...item,
                ...(updatedUser || updateData),
              }
            : item
        )
      );

      closeEditUser();

      alert("User updated successfully");
    } catch (err) {
      const apiError = handleApiError(err);

      alert(
        apiError.message || "Failed to update user"
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================
  // ACTIVE / INACTIVE
  // =========================
  const toggleStatus = async (id, currentStatus) => {
    try {
      await adminAPI.updateUser(id, {
        isActive: !currentStatus,
      });

      setUsers((oldUsers) =>
        oldUsers.map((item) =>
          item._id === id
            ? {
                ...item,
                isActive: !currentStatus,
              }
            : item
        )
      );
    } catch (err) {
      const apiError = handleApiError(err);

      alert(
        apiError.message || "Failed to update user"
      );
    }
  };

  // =========================
  // DELETE USER
  // =========================
  const removeUser = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this user?"
      )
    ) {
      return;
    }

    try {
      await adminAPI.deleteUser(id);

      setUsers((oldUsers) =>
        oldUsers.filter((item) => item._id !== id)
      );
    } catch (err) {
      const apiError = handleApiError(err);

      alert(
        apiError.message || "Failed to delete user"
      );
    }
  };

  // =========================
  // LOADING
  // =========================
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-xl text-gray-900 dark:text-white">
          Loading Users...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">

        {/* =========================
            PAGE HEADER
        ========================= */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            User Management
          </h1>

          <p className="mt-1 text-gray-600 dark:text-gray-400">
            Manage registered users
          </p>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* =========================
            USER TABLE
        ========================= */}
        <div className="overflow-hidden rounded-xl bg-white shadow dark:bg-gray-800">

          <div className="border-b p-6 dark:border-gray-700">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              All Users
            </h2>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full">

              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="p-4 text-left">
                    Name
                  </th>

                  <th className="p-4 text-left">
                    Email
                  </th>

                  <th className="p-4 text-left">
                    Role
                  </th>

                  <th className="p-4 text-left">
                    Status
                  </th>

                  <th className="p-4 text-left">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>

                {users.map((item) => (

                  <tr
                    key={item._id}
                    className="border-t dark:border-gray-700"
                  >

                    {/* NAME */}
                    <td className="p-4 text-gray-900 dark:text-white">
                      {item.name || "Unknown"}
                    </td>

                    {/* EMAIL */}
                    <td className="p-4 text-gray-600 dark:text-gray-300">
                      {item.email || "-"}
                    </td>

                    {/* ROLE */}
                    <td className="p-4">
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-700">
                        {item.role || "user"}
                      </span>
                    </td>

                    {/* STATUS */}
                    <td className="p-4">
                      <span
                        className={
                          item.isActive
                            ? "rounded-full bg-green-100 px-3 py-1 text-sm text-green-700"
                            : "rounded-full bg-red-100 px-3 py-1 text-sm text-red-700"
                        }
                      >
                        {item.isActive
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    {/* ACTIONS */}
                    <td className="p-4">

                      {item._id !== user?._id ? (

                        <div className="flex flex-wrap gap-2">

                          {/* EDIT */}
                          <button
                            type="button"
                            onClick={() =>
                              openEditUser(item)
                            }
                            className="rounded-lg bg-blue-600 px-3 py-2 text-white hover:bg-blue-700"
                          >
                            Edit
                          </button>

                          {/* ACTIVE / INACTIVE */}
                          <button
                            type="button"
                            onClick={() =>
                              toggleStatus(
                                item._id,
                                item.isActive
                              )
                            }
                            className={
                              item.isActive
                                ? "rounded-lg bg-orange-500 px-3 py-2 text-white hover:bg-orange-600"
                                : "rounded-lg bg-green-600 px-3 py-2 text-white hover:bg-green-700"
                            }
                          >
                            {item.isActive
                              ? "Deactivate"
                              : "Activate"}
                          </button>

                          {/* DELETE */}
                          <button
                            type="button"
                            onClick={() =>
                              removeUser(item._id)
                            }
                            className="rounded-lg bg-red-600 px-3 py-2 text-white hover:bg-red-700"
                          >
                            Delete
                          </button>

                        </div>

                      ) : (

                        <span className="text-sm text-gray-500">
                          Current Admin
                        </span>

                      )}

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

      </div>


      {/* =================================================
          EDIT USER MODAL
      ================================================= */}
      {editingUser && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-800">

            {/* MODAL HEADER */}
            <div className="mb-6 flex items-center justify-between">

              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Edit User
                </h2>

                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Update user account details
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditUser}
                className="text-2xl text-gray-500 hover:text-gray-800 dark:hover:text-white"
              >
                ×
              </button>

            </div>


            {/* FORM */}
            <form
              onSubmit={saveUser}
              className="space-y-4"
            >

              {/* NAME */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>


              {/* EMAIL */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Email
                </label>

                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>


              {/* PASSWORD */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  New Password
                </label>

                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Leave empty to keep current password"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>


              {/* ROLE */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Role
                </label>

                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  disabled={
                    editingUser._id === user?._id
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="user">
                    User
                  </option>

                  <option value="admin">
                    Admin
                  </option>

                  <option value="superadmin">
                    Super Admin
                  </option>
                </select>
              </div>


              {/* STATUS */}
              <div className="flex items-center gap-3">

                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  className="h-5 w-5"
                />

                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Account Active
                </label>

              </div>


              {/* BUTTONS */}
              <div className="flex justify-end gap-3 pt-4">

                <button
                  type="button"
                  onClick={closeEditUser}
                  className="rounded-lg bg-gray-200 px-5 py-2 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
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

export default AdminUsers;