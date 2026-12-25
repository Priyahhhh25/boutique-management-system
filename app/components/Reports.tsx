
"use client";

import { useEffect, useMemo, useState } from "react";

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

type PaymentRecord = {
  id: number;
  orderId: number;
  amount: number;
  paymentDate: string;
  paymentMode: string;
  note: string;
};

type Props = {
  clients: Client[];
  orders: BoutiqueOrder[];
};

const money = (amount: number) =>
  `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

function parseDate(value: string) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export default function Reports({ clients, orders }: Props) {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("krisha-boutique-payments");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setPayments(parsed);
      }
    } catch {
      console.error("Unable to load payment records.");
    }
    setLoaded(true);
  }, []);

  const extraPaid = (orderId: number) =>
    payments
      .filter((payment) => payment.orderId === orderId)
      .reduce((sum, payment) => sum + payment.amount, 0);

  const totalSales = orders.reduce(
    (sum, order) => sum + order.totalAmount,
    0
  );

  const totalReceived = orders.reduce(
    (sum, order) => sum + order.advanceAmount + extraPaid(order.id),
    0
  );

  const pendingBalance = orders.reduce(
    (sum, order) =>
      sum +
      Math.max(
        0,
        order.totalAmount - order.advanceAmount - extraPaid(order.id)
      ),
    0
  );

  const pendingOrders = orders.filter(
    (order) =>
      !["Completed", "Delivered"].includes(order.status)
  ).length;

  const completedOrders = orders.filter(
    (order) =>
      ["Completed", "Delivered"].includes(order.status)
  ).length;

  const monthlyData = useMemo(() => {
    const now = new Date();
    const months: {
      key: string;
      label: string;
      sales: number;
      received: number;
    }[] = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      months.push({
        key,
        label: date.toLocaleDateString("en-IN", {
          month: "short",
          year: "2-digit",
        }),
        sales: 0,
        received: 0,
      });
    }

    orders.forEach((order) => {
      const date = parseDate(order.orderDate);
      if (!date) return;

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      const month = months.find((item) => item.key === key);
      if (month) month.sales += order.totalAmount;
    });

    orders.forEach((order) => {
      const date = parseDate(order.orderDate);
      if (date) {
        const key = `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}`;
        const month = months.find((item) => item.key === key);
        if (month) month.received += order.advanceAmount;
      }
    });

    payments.forEach((payment) => {
      const date = parseDate(payment.paymentDate);
      if (!date) return;

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      const month = months.find((item) => item.key === key);
      if (month) month.received += payment.amount;
    });

    return months;
  }, [orders, payments]);

  const maxSales = Math.max(
    1,
    ...monthlyData.map((item) => item.sales)
  );

  const garmentData = useMemo(() => {
    const counts: Record<string, number> = {};

    orders.forEach((order) => {
      const name = order.garmentType || "Other";
      counts[name] = (counts[name] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [orders]);

  const maxGarmentCount = Math.max(
    1,
    ...garmentData.map((item) => item.count)
  );

  const recentOrders = [...orders]
    .sort((a, b) => b.id - a.id)
    .slice(0, 6);

  const currentMonth = monthlyData[monthlyData.length - 1];

  if (!loaded) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center text-gray-500">
        Loading reports...
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-5 text-[#30213b] sm:space-y-6">
      {/* PAGE HEADER */}
      <div>
        <h1 className="text-xl font-bold text-[#493765] sm:text-2xl">
          Business Reports
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Track sales, payments, orders and boutique performance.
        </p>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {[
          {
            title: "Total Sales",
            value: money(totalSales),
            detail: `${orders.length} orders`,
          },
          {
            title: "Amount Received",
            value: money(totalReceived),
            detail: "Advance + additional payments",
          },
          {
            title: "Pending Balance",
            value: money(pendingBalance),
            detail: "Amount yet to be collected",
          },
          {
            title: "Total Clients",
            value: clients.length.toString(),
            detail: `${completedOrders} completed / delivered orders`,
          },
        ].map((item) => (
          <div
            key={item.title}
            className="min-w-0 rounded-2xl border border-[#eaddec] bg-white p-4 shadow-sm sm:p-5"
          >
            <p className="text-sm text-gray-500">{item.title}</p>
            <p className="mt-2 break-words text-xl font-bold text-[#704080] sm:text-2xl">
              {item.value}
            </p>
            <p className="mt-2 text-xs text-gray-500">
              {item.detail}
            </p>
          </div>
        ))}
      </div>

      {/* ORDER REPORT */}
      <section className="rounded-2xl border border-[#eaddec] bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-4 text-lg font-bold text-[#493765]">
          Order Overview
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {[
            { label: "Total Orders", value: orders.length },
            { label: "Pending / In Progress", value: pendingOrders },
            { label: "Completed / Delivered", value: completedOrders },
            {
              label: "Paid Orders",
              value: orders.filter(
                (order) =>
                  order.totalAmount -
                    order.advanceAmount -
                    extraPaid(order.id) <=
                  0
              ).length,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="min-w-0 rounded-xl bg-[#f8f5fa] p-3 sm:p-4"
            >
              <p className="text-xs text-gray-500">
                {item.label}
              </p>
              <p className="mt-2 text-2xl font-bold text-[#704080]">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* MONTHLY SALES CHART */}
      <section className="rounded-2xl border border-[#eaddec] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-[#493765]">
            Monthly Sales Performance
          </h2>
          <p className="text-xs text-gray-500">
            Order sales for the last six months
          </p>
        </div>

        <div className="space-y-4">
          {monthlyData.map((month) => (
            <div key={month.key}>
              <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                <span className="shrink-0 font-medium">
                  {month.label}
                </span>
                <span className="break-words text-right font-semibold text-[#704080]">
                  {money(month.sales)}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-[#f0e8f2]">
                <div
                  className="h-full rounded-full bg-[#A855C7]"
                  style={{
                    width: `${(month.sales / maxSales) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-xl bg-[#faf3fc] p-4">
          <p className="text-xs text-gray-500">Current Month Sales</p>
          <p className="mt-1 break-words text-xl font-bold text-[#704080]">
            {money(currentMonth?.sales || 0)}
          </p>
          <p className="mt-1 break-words text-xs text-gray-500">
            Payments received this month:{" "}
            {money(currentMonth?.received || 0)}
          </p>
        </div>
      </section>

      {/* POPULAR GARMENTS */}
      <section className="rounded-2xl border border-[#eaddec] bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-1 text-lg font-bold text-[#493765]">
          Popular Garments
        </h2>
        <p className="mb-5 text-xs text-gray-500">
          Most frequently ordered garment types
        </p>

        {garmentData.length === 0 ? (
          <p className="rounded-xl bg-[#f8f5fa] p-5 text-center text-sm text-gray-500">
            No garment orders available yet.
          </p>
        ) : (
          <div className="space-y-4">
            {garmentData.map((item) => (
              <div key={item.name}>
                <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm">
                  <span className="break-words font-medium">
                    {item.name}
                  </span>
                  <span className="shrink-0 font-semibold text-[#704080]">
                    {item.count} orders
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-[#f0e8f2]">
                  <div
                    className="h-full rounded-full bg-[#E99AB7]"
                    style={{
                      width: `${(item.count / maxGarmentCount) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RECENT ORDERS */}
      <section className="min-w-0 rounded-2xl border border-[#eaddec] bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-4 text-lg font-bold text-[#493765]">
          Recent Orders
        </h2>

        {recentOrders.length === 0 ? (
          <p className="rounded-xl bg-[#f8f5fa] p-5 text-center text-sm text-gray-500">
            No orders available.
          </p>
        ) : (
          <>
            {/* MOBILE ORDER CARDS */}
            <div className="space-y-3 md:hidden">
              {recentOrders.map((order) => {
                const client = clients.find(
                  (item) => item.id === order.clientId
                );

                return (
                  <div
                    key={order.id}
                    className="min-w-0 rounded-xl border border-[#eee4f0] bg-[#FCFAFD] p-4"
                  >
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-gray-500">Order ID</p>
                       <p className="font-bold">{order.orderCode || order.id}</p>
                      </div>
                      <span className="max-w-[55%] rounded-full bg-[#f8f0fa] px-3 py-1 text-center text-xs font-semibold text-[#704080]">
                        {order.status}
                      </span>
                    </div>

                    <div className="space-y-2 text-sm">
                      <p className="break-words">
                        <span className="text-gray-500">Client: </span>
                        {client?.name || "Unknown"}
                      </p>
                      <p className="break-words">
                        <span className="text-gray-500">Garment: </span>
                        {order.garmentType}
                      </p>
                      <p>
                        <span className="text-gray-500">Order Date: </span>
                        {order.orderDate}
                      </p>
                      <p className="font-semibold text-[#704080]">
                        Amount: {money(order.totalAmount)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* DESKTOP TABLE */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[550px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#eee4f0] text-gray-500">
                    <th className="px-3 py-3">Order ID</th>
                    <th className="px-3 py-3">Client</th>
                    <th className="px-3 py-3">Garment</th>
                    <th className="px-3 py-3">Amount</th>
                    <th className="px-3 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => {
                    const client = clients.find(
                      (item) => item.id === order.clientId
                    );

                    return (
                      <tr
                        key={order.id}
                        className="border-b border-[#f1eaf2]"
                      >
                        <td className="px-3 py-4 font-semibold">
                         {order.orderCode || order.id}
                        </td>
                        <td className="px-3 py-4">
                          {client?.name || "Unknown"}
                        </td>
                        <td className="px-3 py-4">
                          {order.garmentType}
                        </td>
                        <td className="px-3 py-4 font-semibold">
                          {money(order.totalAmount)}
                        </td>
                        <td className="px-3 py-4">
                          <span className="rounded-full bg-[#f8f0fa] px-3 py-1 text-xs font-semibold text-[#704080]">
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
