
"use client";

import { useEffect, useState } from "react";

type Client = {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
};

type BoutiqueOrder = {
  id: number;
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
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function Invoice({ clients, orders }: Props) {
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [search, setSearch] = useState("");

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
  }, []);

  const selectedOrder = orders.find(
    (order) => String(order.id) === selectedOrderId
  );

  const selectedClient = selectedOrder
    ? clients.find((client) => client.id === selectedOrder.clientId)
    : undefined;

  const additionalPayments = selectedOrder
    ? payments.filter((payment) => payment.orderId === selectedOrder.id)
    : [];

  const additionalPaid = additionalPayments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  );

  const totalPaid = selectedOrder
    ? selectedOrder.advanceAmount + additionalPaid
    : 0;

  const balance = selectedOrder
    ? Math.max(0, selectedOrder.totalAmount - totalPaid)
    : 0;

  const filteredOrders = orders.filter((order) => {
    const client = clients.find((item) => item.id === order.clientId);
    const value = search.toLowerCase().trim();

    return (
      !value ||
      String(order.id).includes(value) ||
      (client?.name || "").toLowerCase().includes(value) ||
      (client?.phone || "").includes(value)
    );
  });

  function printInvoice() {
    window.print();
  }

  return (
    <div className="w-full min-w-0 space-y-5 text-[#30213b] sm:space-y-6">
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 12mm;
          }

          html,
          body {
            background: white !important;
            overflow: visible !important;
          }

          body * {
            visibility: hidden;
          }

          #boutique-invoice,
          #boutique-invoice * {
            visibility: visible;
          }

          #boutique-invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            max-width: none !important;
            margin: 0;
            padding: 0;
            border: none !important;
            box-shadow: none !important;
            color: #30213b !important;
          }

          #boutique-invoice table {
            width: 100%;
            min-width: 0 !important;
          }

          #boutique-invoice tr {
            break-inside: avoid;
          }

          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* PAGE HEADER */}
      <div className="no-print">
        <h1 className="text-xl font-bold text-[#493765] sm:text-2xl">
          Invoice Generation
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Select an order to generate and print its invoice.
        </p>
      </div>

      {/* ORDER SELECTION */}
      <section className="no-print rounded-2xl border border-[#eaddec] bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-3 text-base font-bold text-[#493765] sm:text-lg">
          Select Customer Order
        </h2>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Order ID, client name or phone..."
          className="mb-4 w-full min-w-0 rounded-xl border border-[#e5d6e9] px-3 py-3 text-sm outline-none focus:border-[#A855C7] sm:px-4"
        />

        {filteredOrders.length === 0 ? (
          <p className="rounded-xl bg-[#f8f5fa] p-5 text-center text-sm text-gray-500">
            No orders found.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredOrders.map((order) => {
              const client = clients.find(
                (item) => item.id === order.clientId
              );

              return (
                <button
                  type="button"
                  key={order.id}
                  onClick={() => setSelectedOrderId(String(order.id))}
                  className={`min-w-0 rounded-xl border p-4 text-left transition ${
                    selectedOrderId === String(order.id)
                      ? "border-[#704080] bg-[#faf3fc]"
                      : "border-[#eaddec] hover:border-[#A855C7]"
                  }`}
                >
                  <p className="font-bold text-[#493765]">
                    Order #{order.id}
                  </p>
                  <p className="mt-1 break-words text-sm">
                    {client?.name || "Unknown Client"}
                  </p>
                  <p className="text-xs text-gray-500">
                    {order.garmentType}
                  </p>
                  <p className="mt-2 text-sm font-semibold">
                    {money(order.totalAmount)}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {!selectedOrder ? (
        <div className="no-print rounded-2xl border border-dashed border-[#d9c5e0] bg-white p-7 text-center sm:p-10">
          <p className="font-semibold text-[#704080]">
            Select an order to preview its invoice.
          </p>
          <p className="mt-1 text-sm text-gray-500">
            The invoice will appear here.
          </p>
        </div>
      ) : (
        <>
          {/* PRINT BUTTON */}
          <div className="no-print flex justify-end">
            <button
              type="button"
              onClick={printInvoice}
              className="w-full rounded-xl bg-[#704080] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#493765] sm:w-auto"
            >
              Print / Save as PDF
            </button>
          </div>

          {/* INVOICE */}
          <div
            id="boutique-invoice"
            className="mx-auto w-full max-w-4xl min-w-0 rounded-xl border border-[#eaddec] bg-white p-4 shadow-sm sm:p-6 md:p-8 lg:p-10"
          >
            {/* HEADER */}
            <div className="flex flex-col justify-between gap-5 border-b-2 border-[#704080] pb-5 sm:flex-row sm:gap-4 sm:pb-6">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-wide text-[#493765] sm:text-3xl">
                  KRISHA
                </h1>
                <h2 className="text-base font-semibold text-[#704080] sm:text-lg">
                  DESIGNER BOUTIQUE
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  By Pavani
                </p>
                <p className="mt-3 text-sm text-gray-500">
                  Boutique Tailoring & Designer Wear
                </p>
              </div>

              <div className="sm:text-right">
                <h2 className="text-2xl font-bold text-[#704080] sm:text-3xl">
                  INVOICE
                </h2>
                <p className="mt-2 text-sm">
                  <strong>Invoice No:</strong> INV-{selectedOrder.id}
                </p>
                <p className="mt-1 text-sm">
                  <strong>Order ID:</strong> #{selectedOrder.id}
                </p>
                <p className="mt-1 text-sm">
                  <strong>Order Date:</strong>{" "}
                  {selectedOrder.orderDate || "-"}
                </p>
              </div>
            </div>

            {/* CLIENT AND ORDER DETAILS */}
            <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2 sm:gap-6 sm:py-6">
              <div className="min-w-0">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#704080] sm:text-sm">
                  Bill To
                </h3>
                <p className="break-words font-semibold">
                  {selectedClient?.name || "Unknown Client"}
                </p>
                <p className="mt-1 break-words text-sm text-gray-600">
                  {selectedClient?.phone || "-"}
                </p>
                <p className="mt-1 break-all text-sm text-gray-600">
                  {selectedClient?.email || ""}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-600">
                  {selectedClient?.address || ""}
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  Client ID: #{selectedOrder.clientId}
                </p>
              </div>

              <div className="min-w-0">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#704080] sm:text-sm">
                  Order Details
                </h3>
                <p className="break-words text-sm">
                  <strong>Garment:</strong> {selectedOrder.garmentType}
                </p>
                <p className="mt-2 text-sm">
                  <strong>Trial Date:</strong>{" "}
                  {selectedOrder.trialDate || "-"}
                </p>
                <p className="mt-2 text-sm">
                  <strong>Delivery Date:</strong>{" "}
                  {selectedOrder.deliveryDate || "-"}
                </p>
                <p className="mt-2 text-sm">
                  <strong>Order Status:</strong> {selectedOrder.status}
                </p>
              </div>
            </div>

            {/* GARMENT TABLE */}
            <div className="w-full min-w-0">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#704080] text-white">
                    <th className="p-2 sm:p-3">Description</th>
                    <th className="p-2 text-right sm:p-3">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-[#eaddec]">
                    <td className="p-2 sm:p-3">
                      <p className="font-semibold">
                        {selectedOrder.garmentType}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Tailoring / Stitching Service
                      </p>
                    </td>
                    <td className="whitespace-nowrap p-2 text-right font-semibold sm:p-3">
                      {money(selectedOrder.totalAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* MEASUREMENTS */}
            {Object.keys(selectedOrder.measurements || {}).length > 0 && (
              <div className="mt-5 sm:mt-6">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-[#704080] sm:text-sm">
                  Measurements
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {Object.entries(selectedOrder.measurements).map(
                    ([key, value]) => (
                      <div
                        key={key}
                        className="min-w-0 rounded-lg bg-[#f8f5fa] p-2 sm:p-3"
                      >
                        <p className="break-words text-xs capitalize text-gray-500">
                          {key.replace(/([A-Z])/g, " $1")}
                        </p>
                        <p className="mt-1 break-words text-sm font-semibold">
                          {value || "-"}
                        </p>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {/* NOTES */}
            {selectedOrder.specialNotes && (
              <div className="mt-5 sm:mt-6">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#704080] sm:text-sm">
                  Special Instructions
                </h3>
                <p className="whitespace-pre-wrap break-words text-sm text-gray-700">
                  {selectedOrder.specialNotes}
                </p>
              </div>
            )}

            {/* PAYMENT SUMMARY */}
            <div className="mt-6 flex justify-end sm:mt-8">
              <div className="w-full space-y-3 sm:max-w-sm">
                <div className="flex justify-between gap-3 text-sm">
                  <span>Total Amount</span>
                  <strong className="whitespace-nowrap">
                    {money(selectedOrder.totalAmount)}
                  </strong>
                </div>

                <div className="flex justify-between gap-3 text-sm text-green-700">
                  <span>Initial Advance</span>
                  <strong className="whitespace-nowrap">
                    {money(selectedOrder.advanceAmount)}
                  </strong>
                </div>

                <div className="flex justify-between gap-3 text-sm text-green-700">
                  <span>Additional Payments</span>
                  <strong className="whitespace-nowrap">
                    {money(additionalPaid)}
                  </strong>
                </div>

                <div className="flex justify-between gap-3 border-t border-[#eaddec] pt-3 text-sm font-bold sm:text-base">
                  <span>Total Received</span>
                  <span className="whitespace-nowrap text-green-700">
                    {money(totalPaid)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 rounded-lg bg-[#f8f0fa] p-3 text-base font-bold text-[#704080] sm:text-lg">
                  <span>Balance Due</span>
                  <span className="whitespace-nowrap">
                    {money(balance)}
                  </span>
                </div>
              </div>
            </div>

            {/* PAYMENT HISTORY */}
            {(selectedOrder.advanceAmount > 0 ||
              additionalPayments.length > 0) && (
              <div className="mt-6 sm:mt-8">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-[#704080] sm:text-sm">
                  Payment History
                </h3>

                <div className="w-full min-w-0">
                  <table className="w-full border-collapse text-left text-[10px] sm:text-xs">
                    <thead>
                      <tr className="bg-[#f8f5fa]">
                        <th className="p-2">Date</th>
                        <th className="p-2">Description</th>
                        <th className="p-2">Mode</th>
                        <th className="p-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.advanceAmount > 0 && (
                        <tr className="border-b border-[#eaddec]">
                          <td className="p-2">
                            {selectedOrder.orderDate || "-"}
                          </td>
                          <td className="p-2">Initial Advance</td>
                          <td className="p-2">
                            {selectedOrder.paymentMode || "-"}
                          </td>
                          <td className="whitespace-nowrap p-2 text-right">
                            {money(selectedOrder.advanceAmount)}
                          </td>
                        </tr>
                      )}

                      {additionalPayments.map((payment) => (
                        <tr
                          key={payment.id}
                          className="border-b border-[#eaddec]"
                        >
                          <td className="p-2">{payment.paymentDate}</td>
                          <td className="break-words p-2">
                            {payment.note || "Additional Payment"}
                          </td>
                          <td className="p-2">{payment.paymentMode}</td>
                          <td className="whitespace-nowrap p-2 text-right">
                            {money(payment.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* FOOTER */}
            <div className="mt-8 border-t border-[#eaddec] pt-5 text-center sm:mt-10 sm:pt-6">
              <p className="text-sm font-semibold text-[#704080]">
                Thank you for choosing KRISHA DESIGNER BOUTIQUE!
              </p>
              <p className="mt-2 text-xs text-gray-500">
                We appreciate your trust and support.
              </p>
              <p className="mt-5 text-xs text-gray-400">
                This is a computer-generated invoice.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
