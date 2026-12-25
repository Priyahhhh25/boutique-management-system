
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Client = {
  id: number;
  dbId?: string;
  name: string;
  phone: string;
  email: string;
  address: string;
};

  type BoutiqueOrder = {
  id: number;
  dbId?: string;
  orderCode?: string;
  clientId: number;
  orderDate: string;
  garmentType: string;
  totalAmount: number;
  advanceAmount: number;
  balanceAmount: number;
  paymentMode: string;
  status: string;
};

type PaymentRecord = {
  id: number;
  dbId?: string;
  orderId: number;
  amount: number;
  date: string;
  mode: string;
  note: string;
};

type Props = {
  clients: Client[];
  orders: BoutiqueOrder[];
};

const STORAGE_KEY = "krisha-boutique-payments";

function formatMoney(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function today() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

export default function Payments({ clients, orders }: Props) {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [mode, setMode] = useState("Cash");
  const [note, setNote] = useState("");

  useEffect(() => {
  let active = true;

  const loadPayments = async () => {
    try {
      const savedPayments = localStorage.getItem(STORAGE_KEY);
      const localPayments: PaymentRecord[] = savedPayments
        ? JSON.parse(savedPayments)
        : [];

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        if (active) {
          setPayments(localPayments);
          setLoaded(true);
        }
        return;
      }

      const orderDbIds = orders
        .filter((order) => order.dbId)
        .map((order) => order.dbId as string);

      if (orderDbIds.length === 0) {
        if (active) {
          setPayments(localPayments);
          setLoaded(true);
        }
        return;
      }

      const { data, error } = await supabase
        .from("payments")
        .select("*")
        .eq("user_id", user.id)
        .in("order_id", orderDbIds)
        .order("payment_date", { ascending: false });

      if (error) throw error;

      const loadedPayments: PaymentRecord[] = (data || [])
        .map((row) => {
          const order = orders.find(
            (item) => item.dbId === row.order_id
          );

          if (!order) return null;

          return {
            id: Date.parse(row.created_at || row.payment_date) || Date.now(),
            dbId: row.id,
            orderId: order.id,
            amount: Number(row.amount),
            date: row.payment_date,
            mode: row.payment_mode,
            note: row.notes || "",
          };
        })
        .filter((payment) => payment !== null) as PaymentRecord[];

      if (active) {
        setPayments(
          loadedPayments.length > 0 ? loadedPayments : localPayments
        );
        setLoaded(true);
      }
    } catch (error) {
      console.error("Payments loading failed:", error);

      const savedPayments = localStorage.getItem(STORAGE_KEY);

      if (active) {
        setPayments(savedPayments ? JSON.parse(savedPayments) : []);
        setLoaded(true);
      }
    }
  };

  loadPayments();

  return () => {
    active = false;
  };
}, [orders]);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payments));
    }
  }, [payments, loaded]);

  const selectedOrder = orders.find(
    (order) => order.id === selectedOrderId
  );

  function getClientName(clientId: number) {
    return clients.find((client) => client.id === clientId)?.name
      ?? "Unknown Client";
  }

function getAdditionalPaid(orderId: number) {
  return payments
    .filter(
      (payment) =>
        payment.orderId === orderId &&
        payment.note?.trim().toLowerCase() !== "initial advance"
    )
    .reduce((sum, payment) => sum + payment.amount, 0);
}
  function getPaid(order: BoutiqueOrder) {
    return Number(order.advanceAmount || 0) + getAdditionalPaid(order.id);
  }

  function getBalance(order: BoutiqueOrder) {
    return Math.max(0, Number(order.totalAmount) - getPaid(order));
  }

  function getPaymentStatus(order: BoutiqueOrder) {
    const paid = getPaid(order);

    if (paid >= order.totalAmount) return "Paid";
    if (paid > 0) return "Partial";
    return "Pending";
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const clientName = getClientName(order.clientId);
      const searchText =
        `${order.id} ${clientName} ${order.garmentType}`.toLowerCase();

      return searchText.includes(search.toLowerCase());
    });
  }, [orders, clients, search]);

  const totalAmount = orders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  const totalPaid = orders.reduce(
    (sum, order) => sum + getPaid(order),
    0
  );

  const totalBalance = orders.reduce(
    (sum, order) => sum + getBalance(order),
    0
  );

async function addPayment() {
  if (!selectedOrder) {
    alert("Please select an order.");
    return;
  }

  if (!selectedOrder.dbId) {
    alert("This order is not linked to Supabase. Please refresh and try again.");
    return;
  }

  const paymentAmount = Number(amount);
  const balance = getBalance(selectedOrder);

  if (!amount || !Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    alert("Please enter a valid payment amount.");
    return;
  }

  if (paymentAmount > balance) {
    alert(`Payment cannot exceed the pending balance of ${formatMoney(balance)}.`);
    return;
  }

  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      alert("Please login again.");
      return;
    }

    const { data, error } = await supabase
      .from("payments")
      .insert({
        user_id: user.id,
        order_id: selectedOrder.dbId,
        amount: paymentAmount,
        payment_mode: mode,
        payment_date: date,
        notes: note.trim() || null,
      })
      .select()
      .single();

    if (error) throw error;

    const newPayment: PaymentRecord = {
      id: Date.now(),
      dbId: data.id,
      orderId: selectedOrder.id,
      amount: paymentAmount,
      date,
      mode,
      note: note.trim(),
    };

    setPayments((current) => [...current, newPayment]);
    setAmount("");
    setDate(today());
    setMode("Cash");
    setNote("");

    alert("Payment saved successfully!");
  } catch (error: any) {
    console.error("Payment save failed:", error);
    alert(error?.message || "Payment could not be saved.");
  }
}
const selectedPayments: PaymentRecord[] = selectedOrder
  ? payments.filter(
      (payment) =>
        payment.orderId === selectedOrder.id &&
        payment.note?.trim().toLowerCase() !== "initial advance"
    )
  : [];

  function getStatusStyle(status: string) {
    if (status === "Paid") return "bg-green-100 text-green-700";
    if (status === "Partial") return "bg-yellow-100 text-yellow-700";
    return "bg-red-100 text-red-700";
  }

  return (
    <div className="w-full min-w-0 space-y-5 sm:space-y-6">

      {/* PAGE HEADER */}
      <div>
        <h2 className="text-xl font-bold sm:text-2xl">
          Payment Management
        </h2>
        <p className="mt-1 text-sm text-[#927E9D]">
          Track client payments, advances and pending balances.
        </p>
      </div>

      {/* PAYMENT SUMMARY */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
        <div className="min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5">
          <p className="text-sm text-[#927E9D]">Total Order Amount</p>
          <h3 className="mt-3 break-words text-xl font-bold sm:text-2xl">
            {formatMoney(totalAmount)}
          </h3>
        </div>

        <div className="min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5">
          <p className="text-sm text-[#927E9D]">Total Received</p>
          <h3 className="mt-3 break-words text-xl font-bold text-green-700 sm:text-2xl">
            {formatMoney(totalPaid)}
          </h3>
        </div>

        <div className="min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:col-span-2 sm:p-5 lg:col-span-1">
          <p className="text-sm text-[#927E9D]">Pending Balance</p>
          <h3 className="mt-3 break-words text-xl font-bold text-red-600 sm:text-2xl">
            {formatMoney(totalBalance)}
          </h3>
        </div>
      </section>

      {/* SEARCH */}
      <section className="rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5">
        <h3 className="mb-3 font-bold">Search Orders</h3>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by Order ID, client name or garment..."
          className="w-full min-w-0 rounded-xl border border-[#E7DCEB] px-4 py-3 text-sm outline-none focus:border-[#9850A5]"
        />
      </section>

      {/* ORDER PAYMENT LIST */}
      <section className="min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5">
        <h3 className="mb-4 text-lg font-bold">Order Payment Details</h3>

        {filteredOrders.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#927E9D]">
            No orders found.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            {filteredOrders.map((order) => {
              const paid = getPaid(order);
              const balance = getBalance(order);
              const status = getPaymentStatus(order);

              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedOrderId(order.id)}
                  className={`w-full min-w-0 rounded-xl border p-4 text-left transition ${
                    selectedOrderId === order.id
                      ? "border-purple-500 bg-purple-50"
                      : "border-[#EDE3EF] hover:bg-[#FAF5FC]"
                  }`}
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-bold">
                        {getClientName(order.clientId)}
                      </p>
                      <p className="mt-1 break-words text-xs text-[#927E9D]">
                      Order ID: {order.orderCode || order.id} · {order.garmentType}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(status)}`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#EDE3EF] pt-3 text-sm">
                    <div className="min-w-0">
                      <p className="text-xs text-[#927E9D]">Total</p>
                      <p className="mt-1 break-words font-semibold">
                        {formatMoney(order.totalAmount)}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs text-[#927E9D]">Received</p>
                      <p className="mt-1 break-words font-semibold text-green-700">
                        {formatMoney(paid)}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs text-[#927E9D]">Balance</p>
                      <p className="mt-1 break-words font-semibold text-red-600">
                        {formatMoney(balance)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs font-semibold text-[#704080]">
                    {selectedOrderId === order.id
                      ? "Selected order"
                      : "Tap to view payment details →"}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* SELECTED ORDER PAYMENT */}
      {selectedOrder && (
        <section className="min-w-0 space-y-5 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5">
          <div>
            <h3 className="text-lg font-bold">Payment Details</h3>
            <p className="mt-1 break-words text-sm text-[#927E9D]">
{getClientName(selectedOrder.clientId)} · Order ID: {selectedOrder.orderCode || selectedOrder.id}            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <div className="rounded-xl bg-purple-50 p-4">
              <p className="text-xs text-[#927E9D]">Order Total</p>
              <p className="mt-2 break-words text-xl font-bold">
                {formatMoney(selectedOrder.totalAmount)}
              </p>
            </div>

            <div className="rounded-xl bg-green-50 p-4">
              <p className="text-xs text-[#927E9D]">Amount Received</p>
              <p className="mt-2 break-words text-xl font-bold text-green-700">
                {formatMoney(getPaid(selectedOrder))}
              </p>
            </div>

            <div className="rounded-xl bg-red-50 p-4">
              <p className="text-xs text-[#927E9D]">Balance Due</p>
              <p className="mt-2 break-words text-xl font-bold text-red-600">
                {formatMoney(getBalance(selectedOrder))}
              </p>
            </div>
          </div>

          {/* ADD PAYMENT FORM */}
          {getBalance(selectedOrder) > 0 && (
            <div className="rounded-xl border border-purple-100 bg-[#FBF7FC] p-4 sm:p-5">
              <h4 className="mb-4 font-bold">Record New Payment</h4>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium">
                    Payment Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={getBalance(selectedOrder)}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full min-w-0 rounded-lg border border-purple-200 bg-white p-3"
                  />
                </div>

                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-w-0 rounded-lg border border-purple-200 bg-white p-3"
                  />
                </div>

                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium">
                    Payment Mode
                  </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                    className="w-full min-w-0 rounded-lg border border-purple-200 bg-white p-3"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="GPay">GPay</option>
                    <option value="PhonePe">PhonePe</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium">
                    Note (Optional)
                  </label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Payment note"
                    className="w-full min-w-0 rounded-lg border border-purple-200 bg-white p-3"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={addPayment}
                className="mt-5 w-full rounded-xl bg-gradient-to-r from-[#704080] to-[#A64EAD] px-6 py-3 text-sm font-semibold text-white sm:w-auto"
              >
                + Save Payment
              </button>
            </div>
          )}

          {/* PAYMENT HISTORY */}
          <div>
            <h4 className="mb-3 font-bold">Payment History</h4>

            <div className="space-y-3">
              {selectedOrder.advanceAmount > 0 && (
                <div className="flex min-w-0 flex-col gap-2 rounded-xl bg-purple-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">
                      Initial Advance Payment
                    </p>
                    <p className="mt-1 text-xs text-[#927E9D]">
                      {selectedOrder.orderDate} · {selectedOrder.paymentMode || "Not specified"}
                    </p>
                  </div>
                  <p className="shrink-0 font-bold text-green-700">
                    + {formatMoney(selectedOrder.advanceAmount)}
                  </p>
                </div>
              )}

              {selectedPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex min-w-0 flex-col gap-2 rounded-xl border border-[#EDE3EF] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{payment.mode}</p>
                    <p className="mt-1 text-xs text-[#927E9D]">
                      {payment.date}
                    </p>
                    {payment.note && (
                      <p className="mt-1 break-words text-sm text-[#927E9D]">
                        {payment.note}
                      </p>
                    )}
                  </div>
                  <p className="shrink-0 font-bold text-green-700">
                    + {formatMoney(payment.amount)}
                  </p>
                </div>
              ))}

              {selectedOrder.advanceAmount <= 0 && selectedPayments.length === 0 && (
                <p className="rounded-xl bg-gray-50 p-4 text-sm text-[#927E9D]">
                  No payments recorded for this order yet.
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
