
"use client";

type Client = {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
};

type BoutiqueOrder = {
  id: number;
    orderCode?: string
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
  onNavigate: (page: string) => void;
};
function formatDate(value: string) {
  if (!value) return "-";

  const parts = value.slice(0, 10).split("-");

  if (parts.length !== 3) return value;

  const [year, month, day] = parts;

  return `${day}/${month}/${year}`;
}
export default function DashboardOverview({
  clients,
  orders,
  onNavigate,
}: Props) {
  const totalRevenue = orders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  const pendingOrders = orders.filter(
    (order) => !["Completed", "Delivered"].includes(order.status)
  ).length;

  const completedOrders = orders.filter(
    (order) => order.status === "Completed"
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "Delivered"
  ).length;

  const stitchingOrders = orders.filter(
    (order) => order.status === "Stitching"
  ).length;

  const today = new Date().toISOString().slice(0, 10);

  const upcomingDeliveries = orders
    .filter(
      (order) =>
        order.deliveryDate &&
        order.deliveryDate >= today &&
        order.status !== "Delivered"
    )
    .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate))
    .slice(0, 5);

  const garmentCounts = Object.entries(
    orders.reduce<Record<string, number>>((counts, order) => {
      counts[order.garmentType] =
        (counts[order.garmentType] || 0) + 1;
      return counts;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const recentOrders = [...orders]
    .sort((a, b) => b.id - a.id)
    .slice(0, 6);

  const stats = [
    {
      label: "Total Clients",
      value: clients.length,
      icon: "♙",
      note: "Registered clients",
    },
    {
      label: "Total Orders",
      value: orders.length,
      icon: "✂",
      note: "Saved orders",
    },
    {
      label: "Pending Orders",
      value: pendingOrders,
      icon: "◷",
      note: "Needs attention",
    },
    {
      label: "Total Order Value",
      value: `₹${totalRevenue.toLocaleString("en-IN")}`,
      icon: "₹",
      note: "Value of all orders",
    },
  ];

  const getClientName = (clientId: number) =>
    clients.find((client) => client.id === clientId)?.name ||
    "Unknown Client";

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "Delivered":
        return "bg-green-100 text-green-700";
      case "Completed":
        return "bg-blue-100 text-blue-700";
      case "Stitching":
        return "bg-purple-100 text-purple-700";
      case "Trial":
        return "bg-pink-100 text-pink-700";
      case "Cutting":
        return "bg-orange-100 text-orange-700";
      default:
        return "bg-[#F5D5E4] text-[#78418C]";
    }
  };

  return (
    <div className="w-full min-w-0 space-y-5 sm:space-y-7">

      {/* SUMMARY CARDS */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-[#927E9D]">{stat.label}</p>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5D5E4] text-xl text-[#78418C]">
                {stat.icon}
              </span>
            </div>

            <h3 className="mt-4 break-words text-2xl font-bold">
              {stat.value}
            </h3>

            <p className="mt-2 text-xs text-[#A34FAD]">
              {stat.note}
            </p>
          </div>
        ))}
      </section>

      {/* ORDER STATUS */}
      <section className="rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5 md:p-6">
        <h3 className="text-lg font-bold">Order Status Overview</h3>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            ["Pending", pendingOrders],
            ["Stitching", stitchingOrders],
            ["Completed", completedOrders],
            ["Delivered", deliveredOrders],
          ].map(([label, value]) => (
            <div
              key={label}
              className="min-w-0 rounded-xl bg-[#FAF5FC] p-3 sm:p-4"
            >
              <p className="text-xs text-[#927E9D] sm:text-sm">
                {label}
              </p>
              <p className="mt-2 text-2xl font-bold text-[#704080]">
                {value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* UPCOMING DELIVERIES */}
      <section className="rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5 md:p-6">
        <h3 className="text-lg font-bold">Upcoming Deliveries</h3>
        <p className="mt-1 text-sm text-[#927E9D]">
          Orders with upcoming delivery dates
        </p>

        {upcomingDeliveries.length === 0 ? (
          <p className="mt-5 text-sm text-[#927E9D]">
            No upcoming deliveries.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {upcomingDeliveries.map((order) => (
              <div
                key={order.id}
                className="flex min-w-0 flex-col gap-2 rounded-xl bg-[#FAF5FC] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="break-words font-semibold">
                    {getClientName(order.clientId)}
                  </p>
                  <p className="break-words text-sm text-[#927E9D]">
                    {order.garmentType} · Order #{order.orderCode || order.id}
                  </p>
                </div>

                <p className="text-sm font-semibold text-[#704080]">
                  Delivery: {formatDate(order.deliveryDate)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* POPULAR GARMENTS */}
      <section className="rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5 md:p-6">
        <h3 className="text-lg font-bold">Popular Garments</h3>

        {garmentCounts.length === 0 ? (
          <p className="mt-4 text-sm text-[#927E9D]">
            No garment orders available yet.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {garmentCounts.slice(0, 5).map(([garment, count]) => (
              <div key={garment}>
                <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                  <span className="break-words font-medium">
                    {garment}
                  </span>
                  <span className="shrink-0 text-[#927E9D]">
                    {count} orders
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[#F1E8F3]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#704080] to-[#C879B5]"
                    style={{
                      width: `${
                        orders.length
                          ? (count / orders.length) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RECENT ORDERS */}
      <section className="min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5 md:p-6">
        <h3 className="text-lg font-bold">Recent Orders</h3>
        <p className="mt-1 text-sm text-[#927E9D]">
          Latest saved boutique orders
        </p>

        {/* MOBILE ORDER CARDS */}
        <div className="mt-5 space-y-3 md:hidden">
          {recentOrders.map((order) => (
            <div
              key={order.id}
              className="min-w-0 rounded-xl border border-[#EDE3EF] bg-[#FCFAFD] p-4"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#927E9D]">Order ID</p>
                  <p className="font-bold">#{order.orderCode || order.id}</p>
                </div>

                <span
                  className={`max-w-[55%] rounded-full px-3 py-1 text-center text-xs font-semibold ${getStatusStyle(
                    order.status
                  )}`}
                >
                  {order.status}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <p className="break-words">
                  <span className="text-[#927E9D]">Client: </span>
                  {getClientName(order.clientId)}
                </p>

                <p className="break-words">
                  <span className="text-[#927E9D]">Garment: </span>
                  {order.garmentType}
                </p>

                <p>
                  <span className="text-[#927E9D]">Order Date: </span>
                {formatDate(order.orderDate)}
                </p>

                <p className="font-semibold text-[#704080]">
                  Amount: ₹
                  {Number(order.totalAmount || 0).toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          ))}

          {orders.length === 0 && (
            <p className="py-8 text-center text-sm text-[#927E9D]">
              No orders saved yet.
            </p>
          )}
        </div>

        {/* DESKTOP ORDER TABLE */}
        <div className="mt-5 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#EDE3EF] text-xs uppercase tracking-wider text-[#927E9D]">
                <th className="px-3 py-4">Order ID</th>
                <th className="px-3 py-4">Client</th>
                <th className="px-3 py-4">Garment</th>
                <th className="px-3 py-4">Order Date</th>
                <th className="px-3 py-4">Amount</th>
                <th className="px-3 py-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {recentOrders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-[#F2EAF3] last:border-0"
                >
               <td className="px-3 py-4 font-semibold">
  {order.orderCode || order.id}
</td>

                  <td className="px-3 py-4">
                    {getClientName(order.clientId)}
                  </td>

                  <td className="px-3 py-4">{order.garmentType}</td>
                  <td className="px-3 py-4">{formatDate(order.orderDate)}</td>
                  <td className="px-3 py-4 font-semibold">
                    ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                  </td>

                  <td className="px-3 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}

              {orders.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-[#927E9D]"
                  >
                    No orders saved yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
