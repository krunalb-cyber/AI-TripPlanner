import React, { useEffect, useState } from "react";
import { adminAPI, handleApiError } from "../services/api";

const AdminContent = () => {
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "announcement",
    status: "published",
  });

  const loadContent = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await adminAPI.getContent();

      setContent(
        response.data?.content ||
          response.data?.data ||
          []
      );
    } catch (err) {
      const apiError = handleApiError(err);
      setError(apiError.message || "Could not load content");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, []);

  const resetForm = () => {
    setForm({
      title: "",
      description: "",
      type: "announcement",
      status: "published",
    });
    setEditing(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim()) {
      alert("Please enter a title");
      return;
    }

    try {
      setSaving(true);

      if (editing) {
        const response = await adminAPI.updateContent(
          editing._id,
          form
        );

        const updatedContent =
          response.data?.content;

        setContent((prev) =>
          prev.map((item) =>
            item._id === editing._id
              ? updatedContent || {
                  ...item,
                  ...form,
                }
              : item
          )
        );

        alert("Content updated successfully");
      } else {
        const response = await adminAPI.createContent(form);

        const newContent =
          response.data?.content;

        if (newContent) {
          setContent((prev) => [
            newContent,
            ...prev,
          ]);
        }

        alert("Content created successfully");
      }

      resetForm();
    } catch (err) {
      const apiError = handleApiError(err);
      alert(
        apiError.message ||
          "Content operation failed"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setEditing(item);

    setForm({
      title: item.title || "",
      description: item.description || "",
      type: item.type || "announcement",
      status: item.status || "published",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this content?"
      )
    ) {
      return;
    }

    try {
      await adminAPI.deleteContent(id);

      setContent((prev) =>
        prev.filter((item) => item._id !== id)
      );

      alert("Content deleted successfully");
    } catch (err) {
      const apiError = handleApiError(err);
      alert(
        apiError.message ||
          "Could not delete content"
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">
          Loading Content Management...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Content Management
          </h1>

          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Create, edit and manage website content.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-100 text-red-700">
            {error}
          </div>
        )}

        {/* Content Form */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6 mb-8">

          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {editing
                ? "Edit Content"
                : "Create Content"}
            </h2>

            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Title
              </label>

              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Enter content title"
                required
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-3"
              />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Description
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter content description"
                rows="5"
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-3"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Content Type
                </label>

                <select
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-3"
                >
                  <option value="announcement">
                    Announcement
                  </option>
                  <option value="destination">
                    Destination
                  </option>
                  <option value="travel-tip">
                    Travel Tip
                  </option>
                  <option value="blog">
                    Blog
                  </option>
                  <option value="faq">
                    FAQ
                  </option>
                </select>
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Status
                </label>

                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white px-4 py-3"
                >
                  <option value="published">
                    Published
                  </option>
                  <option value="draft">
                    Draft
                  </option>
                </select>
              </div>

            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editing
                  ? "Update Content"
                  : "Create Content"}
              </button>
            </div>
          </form>
        </div>

        {/* Content List */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-hidden">

          <div className="p-6 border-b dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Website Content
              </h2>

              <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-sm">
                {content.length} Items
              </span>
            </div>
          </div>

          {content.length === 0 ? (
            <div className="p-10 text-center text-gray-500 dark:text-gray-400">
              No content available.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">

                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="text-left p-4">
                      Title
                    </th>
                    <th className="text-left p-4">
                      Type
                    </th>
                    <th className="text-left p-4">
                      Status
                    </th>
                    <th className="text-left p-4">
                      Created
                    </th>
                    <th className="text-left p-4">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {content.map((item) => (
                    <tr
                      key={item._id}
                      className="border-t dark:border-gray-700"
                    >
                      <td className="p-4">
                        <div className="font-medium text-gray-900 dark:text-white">
                          {item.title}
                        </div>

                        <div className="text-sm text-gray-500 mt-1 max-w-md truncate">
                          {item.description || "-"}
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="px-3 py-1 rounded-full text-sm bg-purple-100 text-purple-700">
                          {item.type}
                        </span>
                      </td>

                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-sm ${
                            item.status ===
                            "published"
                              ? "bg-green-100 text-green-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="p-4 text-gray-600 dark:text-gray-300">
                        {item.createdAt
                          ? new Date(
                              item.createdAt
                            ).toLocaleDateString()
                          : "-"}
                      </td>

                      <td className="p-4">
                        <div className="flex gap-2">

                          <button
                            onClick={() =>
                              handleEdit(item)
                            }
                            className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() =>
                              handleDelete(item._id)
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
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default AdminContent;