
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
};

export default function Orders({ clients, orders }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const client = clients.find(
        (item) => item.id === order.clientId
      );

      const searchText =
        `${order.orderCode || order.id} ${order.id} ${order.garmentType} ${client?.name || ""} ${client?.phone || ""}`.toLowerCase();
      const matchesSearch = searchText.includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === "All" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, clients, search, statusFilter]);

  const money = (amount: number) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;
  const formatDate = (date: string) => {
  if (!date) return "-";

  return date.slice(0, 10).split("-").reverse().join("-");
};
  const statusStyle = (status: string) => {
    switch (status) {
      case "Completed":
      case "Delivered":
        return "bg-green-100 text-green-700";
      case "Stitching":
      case "Trial":
        return "bg-blue-100 text-blue-700";
      case "Cutting":
        return "bg-orange-100 text-orange-700";
      default:
        return "bg-[#F5D5E4] text-[#78418C]";
    }
  };

  return (
    <div className="w-full min-w-0 space-y-5 sm:space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#30203D] sm:text-2xl">
          All Orders
        </h2>
        <p className="mt-1 text-xs text-[#927E9D] sm:text-sm">
          View and manage all boutique orders.
        </p>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-2xl border border-[#EDE3EF] bg-white p-4 sm:p-5">
          <p className="text-xs text-[#927E9D] sm:text-sm">Total Orders</p>
          <h3 className="mt-2 text-2xl font-bold">{orders.length}</h3>
        </div>

        <div className="rounded-2xl border border-[#EDE3EF] bg-white p-4 sm:p-5">
          <p className="text-xs text-[#927E9D] sm:text-sm">Pending Orders</p>
          <h3 className="mt-2 text-2xl font-bold">
            {orders.filter(
              (order) => !["Completed", "Delivered"].includes(order.status)
            ).length}
          </h3>
        </div>

        <div className="rounded-2xl border border-[#EDE3EF] bg-white p-4 sm:p-5">
          <p className="text-xs text-[#927E9D] sm:text-sm">Completed Orders</p>
          <h3 className="mt-2 text-2xl font-bold">
            {orders.filter(
              (order) => ["Completed", "Delivered"].includes(order.status)
            ).length}
          </h3>
        </div>
      </div>

      {/* SEARCH AND FILTER */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Order ID, client name or phone..."
          className="w-full min-w-0 rounded-xl border border-[#EDE3EF] bg-white px-4 py-3 text-sm outline-none focus:border-[#A34FAD]"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full rounded-xl border border-[#EDE3EF] bg-white px-4 py-3 text-sm outline-none sm:w-48"
        >
          <option value="All">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Cutting">Cutting</option>
          <option value="Stitching">Stitching</option>
          <option value="Trial">Trial</option>
          <option value="Completed">Completed</option>
          <option value="Delivered">Delivered</option>
        </select>
      </div>

      <p className="text-xs text-[#927E9D]">
        Showing {filteredOrders.length} of {orders.length} orders
      </p>

      {/* DESKTOP TABLE */}
      <div className="hidden overflow-x-auto rounded-2xl border border-[#EDE3EF] bg-white md:block">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-[#FAF5FC] text-xs uppercase text-[#927E9D]">
            <tr>
              <th className="px-4 py-4">Order ID</th>
              <th className="px-4 py-4">Client</th>
              <th className="px-4 py-4">Garment</th>
              <th className="px-4 py-4">Order Date</th>
              <th className="px-4 py-4">Delivery</th>
              <th className="px-4 py-4">Total</th>
              <th className="px-4 py-4">Advance</th>
              <th className="px-4 py-4">Balance</th>
              <th className="px-4 py-4">Status</th>
            </tr>
          </thead>

          <tbody>
            {filteredOrders.map((order) => {
              const client = clients.find(
                (item) => item.id === order.clientId
              );

              return (
                <tr key={order.id} className="border-t border-[#F2EAF3]">
            <td className="px-4 py-4 font-semibold">#{order.orderCode || order.id}</td>
                  <td className="px-4 py-4">
                    <p className="font-medium">{client?.name || "Unknown"}</p>
                    <p className="text-xs text-[#927E9D]">
                      {client?.phone || "-"}
                    </p>
                  </td>
                  <td className="px-4 py-4">{order.garmentType}</td>
                  <td className="px-4 py-4">{formatDate(order.orderDate)}</td>
                  <td className="px-4 py-4">{formatDate(order.deliveryDate)}</td>
                  <td className="px-4 py-4">{money(order.totalAmount)}</td>
                  <td className="px-4 py-4">{money(order.advanceAmount)}</td>
                  <td className="px-4 py-4">{money(order.balanceAmount)}</td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                </tr>
              );
            })}

            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-[#927E9D]">
                  No orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* MOBILE ORDER CARDS */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredOrders.map((order) => {
          const client = clients.find(
            (item) => item.id === order.clientId
          );

          return (
            <div
              key={order.id}
              className="min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-[#927E9D]">Order ID</p>
                <h3 className="font-bold text-[#49305A]">
  #{order.orderCode || order.id}
</h3>
                </div>

                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(order.status)}`}>
                  {order.status}
                </span>
              </div>

              <div className="mt-4 border-t border-[#F2EAF3] pt-3">
                <p className="font-semibold text-[#30203D]">
                  {client?.name || "Unknown"}
                </p>
                <p className="mt-1 text-xs text-[#927E9D]">
                  {client?.phone || "-"}
                </p>
                <p className="mt-2 text-sm font-medium">
                  {order.garmentType}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-[#927E9D]">Order Date</p>
                  <p className="mt-1 font-medium">{formatDate(order.orderDate)}</p>
                </div>
                <div>
                  <p className="text-[#927E9D]">Delivery Date</p>
                  <p className="mt-1 font-medium">{formatDate(order.deliveryDate)}</p>
                </div>
                <div>
                  <p className="text-[#927E9D]">Total Amount</p>
                  <p className="mt-1 font-semibold">{money(order.totalAmount)}</p>
                </div>
                <div>
                  <p className="text-[#927E9D]">Advance</p>
                  <p className="mt-1 font-medium">{money(order.advanceAmount)}</p>
                </div>
                <div className="col-span-2 rounded-xl bg-[#FAF5FC] p-3">
                  <p className="text-[#927E9D]">Balance Amount</p>
                  <p className="mt-1 font-bold text-[#704080]">
                    {money(order.balanceAmount)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {filteredOrders.length === 0 && (
          <div className="rounded-2xl border border-[#EDE3EF] bg-white p-8 text-center text-sm text-[#927E9D]">
            No orders found.
          </div>
        )}
      </div>
    </div>
  );
}
