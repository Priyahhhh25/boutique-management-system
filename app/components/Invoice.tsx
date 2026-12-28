
"use client";

import { useEffect, useState, useRef } from "react";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

type Client = {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
};

type InvoiceItem = {
  id?: string;
  garmentType: string;
  quantity: number;
  unitPrice: number;
  liningCharge?: number;
  additionalItemsCharge?: number;
  measurements: Record<string, string>;
  specialNotes: string;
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
  items?: InvoiceItem[];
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

function formatDate(value: string) {
  if (!value) return "-";

  const parts = value.slice(0, 10).split("-");

  if (parts.length !== 3) return value;

  const [year, month, day] = parts;

  return `${day}/${month}/${year}`;
}

function getWhatsAppNumber(phone: string) {
  let digits = phone.replace(/\D/g, "");

  if (digits.length === 10) {
    digits = "91" + digits;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = "91" + digits.slice(1);
  }

  if (digits.length !== 12 || !digits.startsWith("91")) {
    return null;
  }

  return digits;
}

export default function Invoice({ clients, orders }: Props) {
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [search, setSearch] = useState("");
  const [sharing, setSharing] = useState(false);

  const invoiceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("krisha-boutique-payments");

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setPayments(parsed);
        }
      }
    } catch {
      console.error("Unable to load payment records.");
    }
  }, []);

  const selectedOrder = orders.find(
    (order) => String(order.id) === selectedOrderId
  );

  useEffect(() => {
    if (selectedOrderId && selectedOrder) {
      invoiceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [selectedOrderId, selectedOrder]);

  const selectedClient = selectedOrder
    ? clients.find((client) => client.id === selectedOrder.clientId)
    : undefined;

  const invoiceItems: InvoiceItem[] = selectedOrder
    ? selectedOrder.items && selectedOrder.items.length > 0
      ? selectedOrder.items
      : [
          {
            garmentType: selectedOrder.garmentType,
            quantity: 1,
            unitPrice: selectedOrder.totalAmount,
            measurements: selectedOrder.measurements || {},
            specialNotes: selectedOrder.specialNotes || "",
          },
        ]
    : [];

  const invoiceGrandTotal = invoiceItems.reduce(
    (sum, item) =>
      sum +
      Number(item.quantity || 1) * Number(item.unitPrice || 0) +
      Number(item.liningCharge || 0) +
      Number(item.additionalItemsCharge || 0),
    0
  );

  const additionalPayments = selectedOrder
    ? payments.filter(
        (payment) =>
          payment.orderId === selectedOrder.id &&
          payment.note?.trim().toLowerCase() !== "initial advance"
      )
    : [];

  const additionalPaid = additionalPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const totalPaid = selectedOrder
    ? Number(selectedOrder.advanceAmount || 0) + additionalPaid
    : 0;

  const balance = selectedOrder
    ? Math.max(0, invoiceGrandTotal - totalPaid)
    : 0;

  const filteredOrders = orders.filter((order) => {
    const client = clients.find((item) => item.id === order.clientId);
    const value = search.toLowerCase().trim();

    return (
      !value ||
      String(order.id).includes(value) ||
      (order.orderCode || "").toLowerCase().includes(value) ||
      (client?.name || "").toLowerCase().includes(value) ||
      (client?.phone || "").includes(value)
    );
  });

  function printInvoice() {
    window.print();
  }
function whatsappMoney(amount: number) {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}
function safeEmoji(hex: string) {
  const bytes = new Uint8Array(
    hex.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16))
  );

  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}
function createWhatsAppMessage() {
  if (!selectedOrder) return "";

  const check = safeEmoji("E29C85");
const calendar = safeEmoji("F09F9385");
const moneyBag = safeEmoji("F09F92B0");
const card = safeEmoji("F09F92B3");
const cash = safeEmoji("F09F92B5");
const sparkle = safeEmoji("E29CA8");
  const itemLines = invoiceItems
    .map((item) => {
      const amount =
        Number(item.quantity || 1) * Number(item.unitPrice || 0) +
        Number(item.liningCharge || 0) +
        Number(item.additionalItemsCharge || 0);

      return `• ${item.garmentType} – ${whatsappMoney(amount)}${
        item.specialNotes ? `\n  Note: ${item.specialNotes}` : ""
      }`;
    })
    .join("\n\n");

  return `Krisha Designer Boutique

${check} Your order has been received!

Order Details:

${itemLines}

${calendar} Delivery by: ${formatDate(selectedOrder.deliveryDate)}

${moneyBag} Total: ${whatsappMoney(invoiceGrandTotal)}

${card} Advance Paid: ${whatsappMoney(selectedOrder.advanceAmount || 0)}

${cash} Balance Due: ${whatsappMoney(balance)}

${sparkle} We'll notify you when your order is ready. Thank you for choosing Krisha Designer Boutique!`;
}
  async function generateInvoicePDF() {
    if (!invoiceRef.current) {
      throw new Error("Invoice preview is not available.");
    }

    const canvas = await html2canvas(invoiceRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });

    const imageData = canvas.toDataURL("image/jpeg", 0.95);

    const pdf = new jsPDF("p", "mm", "a4");

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imageHeight = (canvas.height * pageWidth) / canvas.width;

    let heightLeft = imageHeight;
    let position = 0;

    pdf.addImage(
      imageData,
      "JPEG",
      0,
      position,
      pageWidth,
      imageHeight
    );

    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imageHeight;

      pdf.addPage();

      pdf.addImage(
        imageData,
        "JPEG",
        0,
        position,
        pageWidth,
        imageHeight
      );

      heightLeft -= pageHeight;
    }

    const orderCode =
      selectedOrder?.orderCode || String(selectedOrder?.id || "Invoice");

    const fileName = `Krisha-Invoice-${orderCode.replace(
      /[^a-zA-Z0-9-_]/g,
      "-"
    )}.pdf`;

    const pdfBlob = pdf.output("blob");

    return {
      file: new File([pdfBlob], fileName, {
        type: "application/pdf",
      }),
      fileName,
    };
  }


  async function sendInvoiceOnWhatsApp() {
    if (!selectedOrder || !selectedClient) {
      alert("Customer details not found.");
      return;
    }

    const phone = getWhatsAppNumber(selectedClient.phone || "");

    if (!phone) {
      alert(
        "Invalid customer phone number. Please check the client's 10-digit mobile number."
      );
      return;
    }

    // Open a blank tab immediately to avoid popup blocking.
    const whatsappWindow = window.open("about:blank", "_blank");

    if (!whatsappWindow) {
      alert("Please allow pop-ups for this website and try again.");
      return;
    }

    setSharing(true);

    try {
      // 1. Prepare the plain WhatsApp confirmation message.
    const message = createWhatsAppMessage();

console.log("WHATSAPP MESSAGE:", message);
console.log("ENCODED MESSAGE:", encodeURIComponent(message));

const whatsappUrl = `https://web.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(
  message
)}`;

      // 2. Generate PDF from the invoice billing section only.
      const { file, fileName } = await generateInvoicePDF();

      // 3. Download the invoice PDF separately.
      const downloadUrl = URL.createObjectURL(file);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = fileName;

      document.body.appendChild(link);
      link.click();
      link.remove();

      // Keep the URL alive briefly so the browser can start downloading.
      window.setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 60000);

      // 4. Open the selected customer's WhatsApp with the message.
      whatsappWindow.location.href = whatsappUrl;

      // 5. Ask the admin to attach the downloaded invoice PDF.
      alert(
        `Invoice PDF downloaded: ${fileName}\n\nWhatsApp opened for ${selectedClient.name}.\n\nAttach the downloaded invoice PDF in that chat and send the message.`
      );
    } catch (error) {
      console.error("Unable to prepare WhatsApp invoice:", error);

      whatsappWindow.close();

      alert("Unable to generate invoice PDF. Please try again.");
    } finally {
      setSharing(false);
    }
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
            border-radius: 0 !important;
            box-shadow: none !important;
            color: #30213b !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          #boutique-invoice table {
            width: 100%;
            min-width: 0 !important;
          }

          #boutique-invoice tr,
          #boutique-invoice section,
          #boutique-invoice .payment-summary {
            break-inside: avoid;
            page-break-inside: avoid;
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
          Select an order to generate, print or share its invoice.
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

              const garmentNames =
                order.items && order.items.length > 0
                  ? order.items.map((item) => item.garmentType).join(", ")
                  : order.garmentType;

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
                    Order #{order.orderCode || order.id}
                  </p>

                  <p className="mt-1 break-words text-sm">
                    {client?.name || "Unknown Client"}
                  </p>

                  <p className="mt-1 break-words text-xs text-gray-500">
                    {garmentNames}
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
          {/* ACTION BUTTONS */}
          <div className="no-print flex flex-col justify-end gap-3 sm:flex-row">
            <button
              type="button"
              onClick={printInvoice}
              className="w-full rounded-xl border border-[#704080] bg-white px-5 py-3 text-sm font-semibold text-[#704080] shadow-sm transition hover:bg-[#faf3fc] sm:w-auto"
            >
              Print / Save as PDF
            </button>

            <button
              type="button"
              onClick={sendInvoiceOnWhatsApp}
              disabled={sharing}
              className="w-full rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1eae54] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {sharing
                ? "Preparing Invoice..."
                : "Send Invoice on WhatsApp"}
            </button>
          </div>

          {/* PREMIUM INVOICE */}
          <div
            ref={invoiceRef}
            id="boutique-invoice"
            className="mx-auto w-full max-w-4xl min-w-0 overflow-hidden rounded-2xl border border-[#eaddec] bg-white shadow-md"
          >
            {/* BRAND HEADER */}
            <div className="border-b border-[#e8d9e9] bg-gradient-to-r from-[#fffafd] to-[#f8f0fa] px-5 py-6 sm:px-8 sm:py-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28">
                    <img
                      src="/krisha-logo.webp"
                      alt="Krisha Boutique Logo"
                      crossOrigin="anonymous"
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold tracking-wide text-[#704080] sm:text-base">
                      By Pavani
                    </p>

                    <p className="mt-1 max-w-xs text-xs leading-5 text-gray-600 sm:text-sm">
                      Fashion Designer
                    </p>

                    <div className="mt-3 h-1 w-14 rounded-full bg-[#b68ac4]" />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm font-semibold text-[#493765] sm:text-base">
                  <span className="text-lg text-[#704080]">☎</span>
                  <span>Cell: +91 9666826222</span>
                </div>
              </div>
            </div>

            <div className="px-5 py-6 sm:px-8 sm:py-8">
              {/* BILL TO + ORDER DETAILS */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-8">
                <section className="rounded-xl border border-[#eee3ef] bg-[#fdfafd] p-4 sm:p-5">
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-[#704080]">
                    Bill To
                  </p>

                  <h2 className="break-words text-lg font-bold text-[#493765]">
                    {selectedClient?.name || "Unknown Client"}
                  </h2>

                  <p className="mt-2 break-words text-sm text-gray-600">
                    {selectedClient?.phone || "-"}
                  </p>

                  {selectedClient?.email && (
                    <p className="mt-1 break-all text-sm text-gray-600">
                      {selectedClient.email}
                    </p>
                  )}

                  {selectedClient?.address && (
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-600">
                      {selectedClient.address}
                    </p>
                  )}
                </section>

                <section className="rounded-xl border border-[#eee3ef] bg-[#fdfafd] p-4 sm:p-5">
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-[#704080]">
                    Order Details
                  </p>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="shrink-0 text-gray-500">
                        Order ID
                      </span>

                      <strong className="text-right text-[#493765]">
                        {selectedOrder.orderCode || selectedOrder.id}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="shrink-0 text-gray-500">
                        Trial Date
                      </span>

                      <strong className="text-right">
                        {formatDate(selectedOrder.trialDate)}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="shrink-0 text-gray-500">
                        Delivery Date
                      </span>

                      <strong className="text-right">
                        {formatDate(selectedOrder.deliveryDate)}
                      </strong>
                    </div>
                  </div>
                </section>
              </div>

              {/* MULTIPLE GARMENT ITEMS */}
              <section className="mt-7 sm:mt-9">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-[#704080]">
                  Order Summary
                </h3>

                <div className="overflow-x-auto rounded-xl border border-[#eaddec]">
                  <table className="w-full min-w-[700px] border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#493765] text-white">
                        <th className="p-3 font-semibold sm:p-4">
                          Description
                        </th>

                        <th className="p-3 text-center font-semibold sm:p-4">
                          Qty
                        </th>

                        <th className="p-3 text-right font-semibold sm:p-4">
                          Rate
                        </th>

                        <th className="p-3 text-right font-semibold sm:p-4">
                          Lining Charge
                        </th>

                        <th className="p-3 text-right font-semibold sm:p-4">
                          Additional Items
                        </th>

                        <th className="p-3 text-right font-semibold sm:p-4">
                          Item Total
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {invoiceItems.map((item, index) => {
                        const garmentAmount =
                          Number(item.quantity || 1) *
                          Number(item.unitPrice || 0);

                        const liningCharge = Number(
                          item.liningCharge || 0
                        );

                        const additionalItemsCharge = Number(
                          item.additionalItemsCharge || 0
                        );

                        const itemAmount =
                          garmentAmount +
                          liningCharge +
                          additionalItemsCharge;

                        return (
                          <tr
                            key={item.id || index}
                            className="border-t border-[#eaddec] bg-white"
                          >
                            <td className="p-3 sm:p-4">
                              <p className="font-semibold text-[#493765]">
                                {item.garmentType}
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                Tailoring / Stitching Service
                              </p>

                              {item.specialNotes && (
                                <p className="mt-1 whitespace-pre-wrap break-words text-xs text-gray-500">
                                  Note: {item.specialNotes}
                                </p>
                              )}
                            </td>

                            <td className="p-3 text-center text-gray-700 sm:p-4">
                              {item.quantity || 1}
                            </td>

                            <td className="whitespace-nowrap p-3 text-right text-gray-700 sm:p-4">
                              {money(Number(item.unitPrice || 0))}
                            </td>

                            <td className="whitespace-nowrap p-3 text-right text-gray-700 sm:p-4">
                              {money(liningCharge)}
                            </td>

                            <td className="whitespace-nowrap p-3 text-right text-gray-700 sm:p-4">
                              {money(additionalItemsCharge)}
                            </td>

                            <td className="whitespace-nowrap p-3 text-right font-semibold text-[#493765] sm:p-4">
                              {money(itemAmount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>

                    <tfoot>
                      <tr className="border-t-2 border-[#eaddec] bg-[#f8f0fa]">
                        <td
                          colSpan={5}
                          className="p-3 text-right font-bold text-[#493765] sm:p-4"
                        >
                          Grand Total
                        </td>

                        <td className="whitespace-nowrap p-3 text-right font-bold text-[#493765] sm:p-4">
                          {money(invoiceGrandTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>

              {/* PAYMENT SUMMARY */}
              <section className="payment-summary mt-7 flex justify-end sm:mt-9">
                <div className="w-full overflow-hidden rounded-xl border border-[#eaddec] sm:max-w-md">
                  <div className="space-y-3 p-4 sm:p-5">
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-gray-600">
                        Total Amount
                      </span>

                      <strong className="whitespace-nowrap text-[#493765]">
                        {money(invoiceGrandTotal)}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-gray-600">
                        Initial Advance
                      </span>

                      <strong className="whitespace-nowrap text-green-700">
                        {money(selectedOrder.advanceAmount || 0)}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-gray-600">
                        Additional Payments
                      </span>

                      <strong className="whitespace-nowrap text-green-700">
                        {money(additionalPaid)}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3 border-t border-[#eaddec] pt-3 text-sm font-bold">
                      <span className="text-[#493765]">
                        Total Received
                      </span>

                      <span className="whitespace-nowrap text-green-700">
                        {money(totalPaid)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 bg-[#493765] px-4 py-4 text-white sm:px-5">
                    <span className="text-sm font-semibold sm:text-base">
                      Balance Due
                    </span>

                    <span className="whitespace-nowrap text-lg font-bold sm:text-xl">
                      {money(balance)}
                    </span>
                  </div>
                </div>
              </section>

              {/* PAYMENT HISTORY */}
              {(selectedOrder.advanceAmount > 0 ||
                additionalPayments.length > 0) && (
                <section className="mt-7 sm:mt-9">
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-[#704080]">
                    Payment History
                  </h3>

                  <div className="overflow-hidden rounded-xl border border-[#eaddec]">
                    <table className="w-full border-collapse text-left text-[10px] sm:text-xs">
                      <thead>
                        <tr className="bg-[#f8f0fa] text-[#493765]">
                          <th className="p-2 sm:p-3">Date</th>
                          <th className="p-2 sm:p-3">Description</th>
                          <th className="p-2 sm:p-3">Mode</th>
                          <th className="p-2 text-right sm:p-3">
                            Amount
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {selectedOrder.advanceAmount > 0 && (
                          <tr className="border-t border-[#eaddec]">
                            <td className="p-2 sm:p-3">
                              {formatDate(selectedOrder.orderDate)}
                            </td>

                            <td className="p-2 sm:p-3">
                              Initial Advance
                            </td>

                            <td className="p-2 sm:p-3">
                              {selectedOrder.paymentMode || "-"}
                            </td>

                            <td className="whitespace-nowrap p-2 text-right sm:p-3">
                              {money(selectedOrder.advanceAmount)}
                            </td>
                          </tr>
                        )}

                        {additionalPayments.map((payment) => (
                          <tr
                            key={payment.id}
                            className="border-t border-[#eaddec]"
                          >
                            <td className="p-2 sm:p-3">
                              {formatDate(payment.paymentDate)}
                            </td>

                            <td className="break-words p-2 sm:p-3">
                              {payment.note || "Additional Payment"}
                            </td>

                            <td className="p-2 sm:p-3">
                              {payment.paymentMode}
                            </td>

                            <td className="whitespace-nowrap p-2 text-right sm:p-3">
                              {money(payment.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* FOOTER */}
              <footer className="mt-9 border-t border-[#eaddec] pt-6 text-center sm:mt-11">
                <p className="text-sm font-semibold text-[#704080]">
                  Thank you for choosing us!
                </p>

                <p className="mt-2 text-xs text-gray-500">
                  We appreciate your trust and support.
                </p>

                <div className="mx-auto my-4 h-px w-16 bg-[#d9c3df]" />

                <p className="text-[10px] text-gray-400">
                  This is a computer-generated invoice.
                </p>
              </footer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
