import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Plus,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

import {
  fetchOrganizations,
  createOrganization,
  setActiveOrganization,
} from "../organization.slice";

const getOrganization = (record) =>
  record?.organization ??
  (typeof record?.organizationId === "object"
    ? record.organizationId
    : null) ??
  record;

const EMPTY_ARRAY = [];

export default function OrganizationSelectionPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Support either possible reducer key.
  const organizationState = useSelector(
    (state) => state.organizations ?? state.organization,
  );

  const items = organizationState?.items ?? EMPTY_ARRAY;

  const activeOrganizationId =
    organizationState?.activeOrganizationId ?? null;

  const status = organizationState?.status ?? "idle";
  const reduxError = organizationState?.error ?? null;

  const organizations = items
    .map(getOrganization)
    .filter((organization) => organization?._id);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [organizationName, setOrganizationName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    dispatch(fetchOrganizations());
  }, [dispatch]);

  const loading = status === "loading";

  const getErrorMessage = (error) =>
    error?.message ??
    error ??
    "Something went wrong. Please try again.";

  const selectOrganization = (organization) => {
    dispatch(setActiveOrganization(organization._id));

    navigate("/dashboard", {
      replace: true,
    });
  };

  const handleCreateOrganization = async (event) => {
    event.preventDefault();

    const name = organizationName.trim();

    if (name.length < 2) {
      setCreateError(
        "Organization name must contain at least 2 characters.",
      );
      return;
    }

    try {
      setCreating(true);
      setCreateError("");

      // The Redux thunk handles the API request and state update.
      const organization = await dispatch(
        createOrganization({ name }),
      ).unwrap();

      if (!organization?._id) {
        throw new Error(
          "Organization was created, but its details were not returned.",
        );
      }

      setOrganizationName("");
      setShowCreateForm(false);

      // The createOrganization.fulfilled reducer
      // already sets activeOrganizationId.
      navigate("/dashboard", {
        replace: true,
      });
    } catch (error) {
      setCreateError(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const retryLoading = () => {
    dispatch(fetchOrganizations());
  };


  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 dark:bg-slate-950 sm:px-6">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
            <Building2 size={28} />
          </div>

          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Select your organization
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500 dark:text-slate-400">
            Choose an organization to access its products,
            inventory, orders, customers, and business reports.
          </p>
        </div>

        {/* Organization heading */}
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Your organizations
            </h2>

            <p className="text-sm text-slate-500 dark:text-slate-400">
              {organizations.length} organization(s) available
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowCreateForm((current) => !current);
              setCreateError("");
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700"
          >
            <Plus size={17} />
            Create organization
          </button>
        </div>

        {/* Create organization form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateOrganization}
            className="mb-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="mb-4 font-semibold text-slate-900 dark:text-white">
              Create a new organization
            </h3>

            <label
              htmlFor="organizationName"
              className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Organization name
            </label>

            <input
              id="organizationName"
              type="text"
              value={organizationName}
              onChange={(event) =>
                setOrganizationName(event.target.value)
              }
              placeholder="e.g. ABC Trading Company"
              minLength={2}
              maxLength={120}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            {createError && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                {createError}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setCreateError("");
                }}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating}
                className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create organization"}
              </button>
            </div>
          </form>
        )}

        {/* Fetch error */}
        {status === "failed" && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <p>{getErrorMessage(reduxError)}</p>

            <button
              type="button"
              onClick={retryLoading}
              className="mt-2 inline-flex items-center gap-2 font-semibold underline"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white py-16 text-center dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-cyan-600 border-t-transparent" />

            <p className="mt-4 text-sm text-slate-500">
              Loading your organizations...
            </p>
          </div>
        )}

        {/* Empty state */}
        {!loading &&
          status !== "failed" &&
          organizations.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
              <Building2
                size={38}
                className="mx-auto text-slate-400"
              />

              <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
                No organizations found
              </h3>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Create your first organization to start managing
                your business.
              </p>

              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="mt-5 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
              >
                Create your first organization
              </button>
            </div>
          )}

        {/* Organization cards */}
        {!loading && organizations.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {organizations.map((organization) => {
              const isCurrent =
                String(activeOrganizationId) ===
                String(organization._id);

              return (
                <button
                  key={organization._id}
                  type="button"
                  onClick={() =>
                    selectOrganization(organization)
                  }
                  className={`group rounded-xl border bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-cyan-500 hover:shadow-lg dark:bg-slate-900 ${
                    isCurrent
                      ? "border-cyan-500 ring-2 ring-cyan-500/20"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                      {organization.logoUrl ? (
                        <img
                          src={organization.logoUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Building2 size={24} />
                      )}
                    </div>

                    <ArrowRight
                      size={19}
                      className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-cyan-600"
                    />
                  </div>

                  <h3 className="mt-5 truncate text-base font-semibold text-slate-900 dark:text-white">
                    {organization.name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {organization.slug || "StockFlow organization"}
                  </p>

                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {organization.currency || "PKR"}
                    </span>

                    {isCurrent && (
                      <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-semibold text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                        Current
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
