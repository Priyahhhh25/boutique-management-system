
"use client";

import { useMemo, useState } from "react";

type Client = {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
};

type BoutiqueOrder = {
  id: number;
  orderCode?: string;
  clientId: number;
  orderDate: string;
  garmentType: string;
  measurements: Record<string, string>;
  specialNotes: string;
  totalAmount: number;
  advanceAmount: number;
  balanceAmount: number;
  deliveryDate: string;
  trialDate: string;
  status: string;
  unit: string;
  paymentMode: string;
};

type Props = {
  clients: Client[];
  orders: BoutiqueOrder[];
  onUpdateStatus: (orderId: number, status: string) => void;
};
function formatDate(value: string) {
  if (!value) return "—";

  const parts = value.slice(0, 10).split("-");

  if (parts.length !== 3) return value;

  const [year, month, day] = parts;

  return `${day}/${month}/${year}`;
}
const statuses = [
  "Pending",
  "Cutting",
  "Stitching",
  "Trial",
  "Completed",
  "Delivered",
];

export default function TasksStitching({
  clients,
  orders,
  onUpdateStatus,
}: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [expandedOrder, setExpandedOrder] = useState<number | null>(null);

  const filteredOrders = useMemo(() => {
    return [...orders]

      .filter((order) => {
        const client = clients.find((c) => c.id === order.clientId);

        const searchText =
          `${order.id} ${order.garmentType} ${client?.name ?? ""} ${client?.phone ?? ""}`
            .toLowerCase();

        const matchesSearch = searchText.includes(search.toLowerCase());

        const matchesFilter =
          filter === "All" ||
          (filter === "Pending Tasks" &&
            order.status !== "Completed" &&
            order.status !== "Delivered") ||
          (filter === "Completed Orders" &&
            (order.status === "Completed" || order.status === "Delivered")) ||
          order.status === filter;

        return matchesSearch && matchesFilter;
      });
  }, [orders, clients, search, filter]);

  const pendingCount = orders.filter(
    (order) => order.status !== "Completed" && order.status !== "Delivered"
  ).length;

  const completedCount = orders.filter(
    (order) => order.status === "Completed" || order.status === "Delivered"
  ).length;

  return (
    <section className="w-full min-w-0 space-y-5 sm:space-y-6">
      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-2xl border border-purple-100 bg-white p-4 shadow-sm sm:p-5">
          <p className="text-sm text-gray-500">Total Orders</p>
          <h3 className="mt-2 text-2xl font-bold text-purple-900 sm:text-3xl">
            {orders.length}
          </h3>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-4 shadow-sm sm:p-5">
          <p className="text-sm text-gray-500">Pending Tasks</p>
          <h3 className="mt-2 text-2xl font-bold text-orange-600 sm:text-3xl">
            {pendingCount}
          </h3>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-4 shadow-sm sm:p-5">
          <p className="text-sm text-gray-500">Completed Orders</p>
          <h3 className="mt-2 text-2xl font-bold text-green-600 sm:text-3xl">
            {completedCount}
          </h3>
        </div>
      </div>

      {/* TASK MANAGEMENT */}
      <div className="min-w-0 rounded-2xl border border-purple-100 bg-white p-4 shadow-sm sm:p-5 md:p-7">
        <div className="mb-5">
          <h3 className="text-lg font-bold text-purple-950 sm:text-xl">
            Tasks & Stitching Management
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Track each order from cutting to delivery.
          </p>
        </div>

        {/* SEARCH */}
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by Order ID, client name or phone..."
          className="mb-4 w-full min-w-0 rounded-xl border border-purple-200 p-3 text-sm outline-none focus:border-purple-500"
        />

        {/* FILTERS */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          {[
            "All",
            "Pending Tasks",
            "Completed Orders",
            ...statuses,
          ].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition sm:text-sm ${
                filter === item
                  ? "bg-purple-700 text-white"
                  : "bg-purple-50 text-purple-800 hover:bg-purple-100"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* ORDER LIST */}
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const client = clients.find((c) => c.id === order.clientId);
            const isExpanded = expandedOrder === order.id;

            return (
              <div
                key={order.id}
                className="min-w-0 rounded-xl border border-purple-100 p-3 sm:p-4"
              >
                {/* ORDER HEADER */}
                <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">
                      Order ID: {order.orderCode || order.id}
                    </p>

                    <h4 className="mt-1 break-words text-base font-bold text-purple-950 sm:text-lg">
                      {client?.name ?? "Unknown Client"}
                    </h4>

                    <p className="break-words text-sm text-gray-600">
                      {order.garmentType}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      Phone: {client?.phone ?? "—"}
                    </p>
                  </div>

                  {/* STATUS UPDATE */}
                  <div className="w-full min-w-0 lg:w-56 lg:shrink-0">
                    <label className="mb-2 block text-xs font-semibold text-gray-500">
                      UPDATE STITCHING STATUS
                    </label>

                    <select
                      value={
                        statuses.includes(order.status)
                          ? order.status
                          : "Pending"
                      }
                      onChange={(e) =>
                        onUpdateStatus(order.id, e.target.value)
                      }
                      className="w-full rounded-lg border border-purple-200 bg-white p-3 text-sm font-semibold text-purple-800 outline-none focus:border-purple-500"
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* ORDER INFORMATION */}
                <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-purple-50 p-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <p>
                   <strong>Order Date:</strong> {formatDate(order.orderDate)}
                  </p>

                  <p>
                    <strong>Trial Date:</strong>{" "}
                    {order.trialDate ? formatDate(order.trialDate) : "Not set"}
                  </p>

                  <p>
                    <strong>Delivery Date:</strong>{" "}
                   {order.deliveryDate ? formatDate(order.deliveryDate) : "Not set"}
                  </p>

                  <p>
                    <strong>Total:</strong> ₹{order.totalAmount}
                  </p>

                  <p>
                    <strong>Advance:</strong> ₹{order.advanceAmount}
                  </p>

                  <p>
                    <strong>Balance:</strong> ₹{order.balanceAmount}
                  </p>
                </div>

                {/* DETAILS BUTTON */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedOrder(isExpanded ? null : order.id)
                  }
                  className="mt-4 w-full rounded-lg border border-purple-200 px-4 py-3 text-sm font-semibold text-purple-800 transition hover:bg-purple-50 sm:w-auto"
                >
                  {isExpanded
                    ? "Hide Order Details"
                    : "View Measurements & Notes"}
                </button>

                {/* EXPANDED DETAILS */}
                {isExpanded && (
                  <div className="mt-4 min-w-0 rounded-lg border border-purple-100 p-3 sm:p-4">
                    <h5 className="font-bold text-purple-900">
                      Measurements ({order.unit})
                    </h5>

                    {Object.entries(order.measurements || {}).filter(
                      ([, value]) => value
                    ).length === 0 ? (
                      <p className="mt-2 text-sm text-gray-500">
                        No measurements recorded.
                      </p>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {Object.entries(order.measurements || {})
                          .filter(([, value]) => value)
                          .map(([label, value]) => (
                            <p
                              key={label}
                              className="break-words text-sm text-gray-700"
                            >
                              <strong>{label}:</strong> {value} {order.unit}
                            </p>
                          ))}
                      </div>
                    )}

                    <div className="mt-4 border-t border-purple-100 pt-3">
                      <h5 className="font-bold text-purple-900">
                        Stitching Instructions / Special Notes
                      </h5>

                      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-600">
                        {order.specialNotes || "No special instructions."}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {filteredOrders.length === 0 && (
            <div className="rounded-xl bg-purple-50 p-6 text-center text-sm text-gray-500 sm:p-8">
              No orders found.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
