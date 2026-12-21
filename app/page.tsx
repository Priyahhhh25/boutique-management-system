"use client";

import { useEffect, useState, type FormEvent } from "react";
import DesignGallery, { deletePhotosForClient } from "./components/DesignGallery";
import TasksStitching from "./components/TasksStitching";
import Payments from "./components/Payments";
import Invoice from "./components/Invoice";
import Reports from "./components/Reports";
import DashboardOverview from "./components/DashboardOverview";
import Orders from "./components/Orders";
import AuthGate from "./components/AuthGate";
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

type MeasurementField = {
  label: string;
  options?: string[];
};

const initialClients: Client[] = [
  { id: 1, name: "Priya", phone: "9876543210", email: "priya@gmail.com", address: "Trichy" },
  { id: 2, name: "Anitha", phone: "9876543211", email: "anitha@gmail.com", address: "Trichy" },
  { id: 3, name: "Divya", phone: "9876543212", email: "divya@gmail.com", address: "Chennai" },
];

const menu = [
  ["▦", "Dashboard"],
  ["♙", "Clients"],
  ["▤", "Orders"],
  ["▧", "Design Gallery"],
  ["◷", "Tasks & Stitching"],
  ["₹", "Payments"],
  ["▣", "Invoices"],
  ["▥", "Reports"],
];

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
};

const emptyOrderForm = {
  garmentType: "",
  unit: "Inches",
  totalAmount: "",
  advanceAmount: "",
  deliveryDate: "",
  trialDate: "",
  paymentMode: "Cash",
  measurements: {} as Record<string, string>,
  specialNotes: "",
};

const garmentFields: Record<string, MeasurementField[]> = {
  Dress: [
    { label: "Dress Type", options: ["Saree to dress", "A-Line", "Straight cut", "Umbrella dress", "Kali dress", "Angaraka dress", "Other"] },
    { label: "Top length" },
    { label: "Shoulder" },
    { label: "Arm Round" },
    { label: "Neck Round" },
    { label: "Head Round" },
    { label: "Sleeves length", options: ["5", "7", "9", "11", "13", "16", "20", "22"] },
    { label: "Sleeves Round" },
    { label: "Upper chest" },
    { label: "Main chest" },
    { label: "Lower chest" },
    { label: "Waist length (from shoulder)" },
    { label: "Waist Round" },
    { label: "Hip length (from shoulder)" },
    { label: "Hip Round" },
    { label: "Slit length (from shoulder)" },
    { label: "Front neck deep" },
    { label: "Front neck shape" },
    { label: "Back neck deep" },
    { label: "Back neck shape" },
    { label: "Back zip", options: ["Yes", "No"] },
    { label: "Back dori", options: ["Yes", "No"] },
  ],

  "Pre Pleating Saree": [
    { label: "Shoulder to floor length" },
    { label: "Pallu length" },
    { label: "Chest Round" },
    { label: "Hip Round" },
    { label: "Shoulder to Navel (around waist)" },
    { label: "Waist pleats start point" },
    { label: "Waist pleats end point" },
  ],

  "Ready to Wear Saree": [
    { label: "Pleat Style", options: ["Only waist pleats", "Both waist and shoulder pleats"] },
    { label: "Shoulder to floor length" },
    { label: "Shoulder to Navel (around waist)" },
    { label: "Chest" },
    { label: "Waist" },
    { label: "Waist Round" },
    { label: "Waist to floor length" },
    { label: "Pallu length (from shoulder)" },
    { label: "Chest (additional)" },
    { label: "Hip Round" },
    { label: "Saree cut as per length", options: ["Yes", "No"] },
    { label: "Waist belt", options: ["Elastic", "Belt", "Dori"] },
  ],

  "Saree Kuchu": [
    { label: "Kuchu Type", options: ["Ready made kuchu", "Hand made kuchu", "Crochet kuchu"] },
  ],

  "Saree Fall": [
    { label: "Fall Type", options: ["One side hemming", "2 sides hemming", "2 sides machine stitch"] },
    { label: "Additional fabric" },
  ],

  "Crop Tops": [
    { label: "Top model", options: ["Princess cut", "Normal top"] },
    { label: "Full top length" },
    { label: "Front length" },
    { label: "Back length" },
    { label: "Shoulder" },
    { label: "Arm down" },
    { label: "Sleeves", options: ["5", "7", "9", "10", "11", "13", "15", "18", "20"] },
    { label: "Sleeves Round" },
    { label: "Neck Round" },
    { label: "Head Round" },
    { label: "Upper chest" },
    { label: "Main chest" },
    { label: "Chest lower" },
    { label: "Waist length" },
    { label: "Waist Round" },
    { label: "Hip length" },
    { label: "Hip Round" },
    { label: "Shoulder to apex" },
    { label: "Apex to apex" },
    { label: "Peplum length" },
    { label: "Front neck deep" },
    { label: "Front neck model" },
    { label: "Back neck deep" },
    { label: "Back neck model" },
    { label: "Back open", options: ["Yes", "No"] },
    { label: "Front open", options: ["Yes", "No"] },
    { label: "Zip", options: ["Yes", "No"] },
    { label: "Buttons", options: ["Yes", "No"] },
    { label: "Dori", options: ["Yes", "No"] },
    { label: "Cups", options: ["Yes", "No"] },
    { label: "Gap need to write" },
  ],

  "Pant / Salwar": [
    { label: "Pant type", options: ["Parallel pant", "Straight cut", "Palazzo", "Patiyala", "Semi patiyala", "Chudi", "Cigar pant", "Other"] },
    { label: "Pant length" },
    { label: "Waist" },
    { label: "Hip" },
    { label: "Crotch" },
    { label: "Thigh length (from waist)" },
    { label: "Thigh Round" },
    { label: "Knee length" },
    { label: "Knee Round" },
    { label: "Calf length" },
    { label: "Calf Round" },
    { label: "Ankle Round" },
    { label: "Pocket", options: ["Yes", "No"] },
    { label: "Waist belt type", options: ["Belt", "Elastic", "Back elastic, front belt"] },
    { label: "Both sides belt", options: ["Yes", "No"] },
    { label: "Both sides elastic", options: ["Yes", "No"] },
    { label: "Front belt & back elastic", options: ["Yes", "No"] },
    { label: "Zip", options: ["Yes", "No"] },
  ],

  Blouse: [
    { label: "Blouse type", options: ["Princess cut", "Katori", "Single dart", "3 dart", "Shoulder dart", "Round collar", "Peterpan collar", "Shirt collar", "Coat collar", "Other"] },
    { label: "Back length" },
    { label: "Front length" },
    { label: "Chest lower length" },
    { label: "Shoulder" },
    { label: "Ready shoulder" },
    { label: "Neck Round" },
    { label: "Head Round" },
    { label: "Sleeves length", options: ["5", "7", "9", "10", "11", "13", "15", "17", "20", "22"] },
    { label: "Sleeves Round" },
    { label: "Arm Round" },
    { label: "Upper chest" },
    { label: "Main chest" },
    { label: "Shoulder to apex" },
    { label: "Apex to apex" },
    { label: "Chest lower" },
    { label: "Waist" },
    { label: "Front neck deep" },
    { label: "Front neck shape" },
    { label: "Back neck deep" },
    { label: "Back neck shape" },
    { label: "Dori / Button", options: ["Yes", "No"] },
    { label: "Dori / Button Type" },
    { label: "Cups", options: ["Yes", "No"] },
    { label: "Cups Type" },
    { label: "Front open", options: ["Yes", "No"] },
    { label: "Front open Type" },
    { label: "Back open", options: ["Yes", "No"] },
    { label: "Back open Type" },
    { label: "Sleeves model" },
    { label: "Photo by client" },
  ],

  Lehenga: [
    { label: "Type", options: ["Umbrella", "Pleats", "Iron pleats", "Gathered", "Fish cut"] },
    { label: "Shoulder to floor length" },
    { label: "Waist to floor length" },
    { label: "Waist Round" },
    { label: "Hip Round" },
    { label: "Belt type", options: ["Elastic", "Belt", "Front belt, back elastic", "Dori"] },
    { label: "Tassels", options: ["Fabric", "Ready made tassels"] },
    { label: "Side open", options: ["Zip", "Hook"] },
    { label: "Lining type", options: ["Satin", "Cotton", "Crape", "Other"] },
    { label: "Can can", options: ["Yes", "No"] },
    { label: "Fall" },
  ],
};

export default function Home() {
  const [activePage, setActivePage] = useState<string>("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [clientsLoaded, setClientsLoaded] = useState(false);
  const [orders, setOrders] = useState<BoutiqueOrder[]>([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [orderForm, setOrderForm] = useState(emptyOrderForm);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const balanceAmount =
    Number(orderForm.totalAmount || 0) - Number(orderForm.advanceAmount || 0);

  // Load clients
  useEffect(() => {
    try {
      const savedClients = localStorage.getItem("krisha-boutique-clients");
      setClients(savedClients ? JSON.parse(savedClients) : initialClients);
    } catch {
      setClients(initialClients);
    } finally {
      setClientsLoaded(true);
    }
  }, []);

  // Save clients
  useEffect(() => {
    if (clientsLoaded) {
      localStorage.setItem("krisha-boutique-clients", JSON.stringify(clients));
    }
  }, [clients, clientsLoaded]);

  // Load orders
  useEffect(() => {
    try {
      const savedOrders = localStorage.getItem("krisha-boutique-orders");
      if (savedOrders) setOrders(JSON.parse(savedOrders));
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoaded(true);
    }
  }, []);

  // Save orders
  useEffect(() => {
    if (ordersLoaded) {
      localStorage.setItem("krisha-boutique-orders", JSON.stringify(orders));
    }
  }, [orders, ordersLoaded]);

  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(client: Client) {
    setForm({
      name: client.name,
      phone: client.phone,
      email: client.email,
      address: client.address,
    });
    setEditingId(client.id);
    setShowForm(true);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (editingId !== null) {
      setClients((current) =>
        current.map((client) =>
          client.id === editingId ? { ...client, ...form } : client
        )
      );
    } else {
      setClients((current) => [...current, { id: Date.now(), ...form }]);
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
  }
// Remove orders that no longer have a matching client
useEffect(() => {
  if (!clientsLoaded || !ordersLoaded) return;

  const validClientIds = new Set(
    clients.map((client) => String(client.id))
  );

  const orphanedOrders = orders.filter(
    (order) => !validClientIds.has(String(order.clientId))
  );

  if (orphanedOrders.length === 0) return;

  const orphanedOrderIds = new Set(
    orphanedOrders.map((order) => String(order.id))
  );

  const orphanedClientIds = [
    ...new Set(orphanedOrders.map((order) => Number(order.clientId)))
  ];

  // Remove orphaned orders
  setOrders((current) =>
    current.filter((order) =>
      validClientIds.has(String(order.clientId))
    )
  );

  // Remove related payments
  const savedPayments = localStorage.getItem(
    "krisha-boutique-payments"
  );

  if (savedPayments) {
    const payments = JSON.parse(savedPayments);

    localStorage.setItem(
      "krisha-boutique-payments",
      JSON.stringify(
        payments.filter(
          (payment: { orderId: number | string }) =>
            !orphanedOrderIds.has(String(payment.orderId))
        )
      )
    );
  }

  // Remove related design photos
  Promise.all(
    orphanedClientIds.map((clientId) =>
      deletePhotosForClient(clientId)
    )
  ).catch(console.error);

}, [clientsLoaded, ordersLoaded, clients, orders]);
async function deleteClient(id: number) {
  if (!window.confirm(
    "Delete this client and all related orders, payments and design photos?"
  )) {
    return;
  }

  try {
    // Find related orders (handles number and string IDs)
    const clientOrderIds = orders
      .filter(
        (order) => String(order.clientId) === String(id)
      )
      .map((order) => String(order.id));

    // Delete related design photos
    await deletePhotosForClient(id);

    // Delete related payments
    const savedPayments = localStorage.getItem(
      "krisha-boutique-payments"
    );

    if (savedPayments) {
      const payments = JSON.parse(savedPayments);

      const remainingPayments = payments.filter(
        (payment: { orderId: number | string }) =>
          !clientOrderIds.includes(String(payment.orderId))
      );

      localStorage.setItem(
        "krisha-boutique-payments",
        JSON.stringify(remainingPayments)
      );
    }

    // Delete related orders
    const remainingOrders = orders.filter(
      (order) => String(order.clientId) !== String(id)
    );

    setOrders(remainingOrders);

    // Delete client
    setClients((current) =>
      current.filter(
        (client) => String(client.id) !== String(id)
      )
    );

    if (selectedClient?.id === id) {
      setSelectedClient(null);
      setActivePage("Clients");
    }

    alert("Client and related records deleted successfully!");

  } catch (error) {
    console.error("Client deletion failed:", error);
    alert("Unable to delete all client records. Please try again.");
  }
}
  function openClientDetails(client: Client) {
    setSelectedClient(client);
    setOrderForm(emptyOrderForm);
    setActivePage("Client Details");
    setShowForm(false);
  }

  function saveOrder() {
    if (!selectedClient) return;

    if (!orderForm.garmentType) {
      alert("Please select a garment type.");
      return;
    }

    if (!orderForm.totalAmount || Number(orderForm.totalAmount) < 0) {
      alert("Please enter a valid total amount.");
      return;
    }

    if (Number(orderForm.advanceAmount || 0) > Number(orderForm.totalAmount)) {
      alert("Advance amount cannot exceed total amount.");
      return;
    }

    const newOrder: BoutiqueOrder = {
      id: Date.now(),
      clientId: selectedClient.id,
      orderDate: new Date().toISOString().slice(0, 10),
      garmentType: orderForm.garmentType,
      unit: orderForm.unit,
      paymentMode: orderForm.paymentMode,
      measurements: { ...orderForm.measurements },
      specialNotes: orderForm.specialNotes,
      totalAmount: Number(orderForm.totalAmount),
      advanceAmount: Number(orderForm.advanceAmount || 0),
      balanceAmount,
      deliveryDate: orderForm.deliveryDate,
      trialDate: orderForm.trialDate,
      status: "Pending",
    };

    setOrders((current) => [...current, newOrder]);
    setOrderForm(emptyOrderForm);
    alert("Order saved successfully!");
  }

  const filteredClients = clients.filter((client) =>
    `${client.id} ${client.name} ${client.phone} ${client.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const clientOrders = selectedClient
    ? orders.filter((order) => order.clientId === selectedClient.id)
    : [];

  const totalClients = clients.length;

  const pendingOrders = orders.filter(
    (order) => order.status !== "Completed" && order.status !== "Delivered"
  ).length;

  const totalRevenue = orders.reduce(
    (sum, order) => sum + order.totalAmount,
    0
  );
return (
  <AuthGate>
    <div className="min-h-screen bg-[#F7F2F8] text-[#30203D] sm:flex">

{/* MOBILE SIDEBAR OVERLAY */}
{sidebarOpen && (
  <button
    type="button"
    aria-label="Close sidebar"
    onClick={() => setSidebarOpen(false)}
    className="fixed inset-0 z-40 bg-black/50 sm:hidden"
  />
)}

{/* SIDEBAR */}
<aside
  className={`fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto bg-[#24152F] p-4 text-white transition-transform duration-300 sm:z-20 sm:w-56 sm:translate-x-0 ${
    sidebarOpen ? "translate-x-0" : "-translate-x-full sm:translate-x-0"
  }`}
>
  <div className="mb-4 flex items-center justify-between sm:block">
    <div className="krisha-logo-wrap mb-0 sm:mb-8">
      <div className="krisha-logo-glow" />
      <img
        src="/krisha-logo.webp"
        alt="KRISHA Designer Boutique by Pavani"
        className="krisha-logo-image relative z-10 h-auto w-full max-w-[190px] rounded-xl object-contain"
      />
    </div>

    <button
      type="button"
      onClick={() => setSidebarOpen(false)}
      className="rounded-lg px-3 py-2 text-2xl text-white hover:bg-white/10 sm:hidden"
    >
      ×
    </button>
  </div>

  <p className="mb-4 text-xs uppercase tracking-widest text-purple-200">
    Main Menu
  </p>

  <nav className="flex flex-col gap-2">
    {menu.map(([icon, label]) => (
      <button
        key={label}
        onClick={() => {
          setActivePage(label);
          setShowForm(false);
          setSidebarOpen(false);
        }}
        className={`flex min-w-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
          activePage === label
            ? "bg-gradient-to-r from-[#704080] to-[#A64EAD] font-semibold text-white"
            : "text-purple-100 hover:bg-white/10"
        }`}
      >
        <span className="text-lg">{icon}</span>
        {label}
      </button>
    ))}
  </nav>

  <div className="mt-10 border-t border-white/15 pt-6">
    <button className="block w-full rounded-xl px-4 py-3 text-left text-sm text-purple-100 hover:bg-white/10">
      ⚙ Settings
    </button>
  </div>
</aside>


  <main className="w-full min-w-0 flex-1 p-3 sm:ml-56 sm:p-5 md:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
  <button
    type="button"
    onClick={() => setSidebarOpen(true)}
    className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E9DCEB] bg-white text-2xl text-[#49305A] shadow-sm sm:hidden"
    aria-label="Open menu"
  >
    ☰
  </button>

  <div>
    <p className="text-sm text-[#927E9D]">
      {new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })}
    </p>

    <h2 className="mt-1 text-xl font-bold sm:text-2xl md:text-3xl">
      {activePage === "Dashboard" ? "Dashboard Overview" : activePage}
    </h2>

    <p className="mt-1 text-sm text-[#927E9D]">
      Welcome to Krisha Designer Boutique.
    </p>
  </div>
</div>

          <div className="flex items-center gap-3 rounded-xl border border-[#E9DCEB] bg-white px-4 py-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F4C6D8] font-bold text-[#49305A]">
              P
            </div>

            <div>
              <p className="text-sm font-semibold">Pavani</p>
              <p className="text-xs text-[#927E9D]">Boutique Owner</p>
            </div>
          </div>
        </header>

        {/* CLIENT DETAILS */}
        {activePage === "Client Details" && selectedClient && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-3xl font-bold text-purple-950">
                  Client Details
                </h1>
                <p className="text-gray-500">
                  Client ID: {selectedClient.id}
                </p>
              </div>

              <button
                onClick={() => setActivePage("Clients")}
                className="rounded-lg bg-purple-100 px-4 py-2 text-purple-800"
              >
                Back to Clients
              </button>
            </div>

            {/* PERSONAL INFORMATION */}
            <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-semibold text-purple-900">
                Personal Information
              </h2>

              <p><strong>Name:</strong> {selectedClient.name}</p>
              <p><strong>Phone:</strong> {selectedClient.phone}</p>
              <p><strong>Email:</strong> {selectedClient.email || "—"}</p>
              <p><strong>Address:</strong> {selectedClient.address || "—"}</p>
            </div>

            {/* GARMENTS AND MEASUREMENTS */}
            <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-purple-900">
                Garments & Measurements
              </h2>

              {/* GARMENT SELECTION */}
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-medium">
                    Garment Type
                  </label>

                  <select
                    value={orderForm.garmentType}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        garmentType: e.target.value,
                        measurements: {},
                      })
                    }
                    className="w-full rounded-lg border border-purple-200 p-3"
                  >
                    <option value="">Select Garment</option>

                    {Object.keys(garmentFields).map((garment) => (
                      <option key={garment} value={garment}>
                        {garment}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Measurement Unit
                  </label>

                  <select
                    value={orderForm.unit}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        unit: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-purple-200 p-3"
                  >
                    <option value="Inches">Inches</option>
                    <option value="CM">CM</option>
                  </select>
                </div>
              </div>

              {/* DYNAMIC MEASUREMENT FIELDS */}
              {orderForm.garmentType && (
                <div className="mt-7 border-t border-purple-100 pt-6">
                  <h3 className="mb-4 text-lg font-semibold text-purple-900">
                    {orderForm.garmentType} Measurements ({orderForm.unit})
                  </h3>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {garmentFields[orderForm.garmentType]?.map((field) => (
                      <div key={field.label}>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          {field.label}
                        </label>

                        {field.options ? (
                          <select
                            value={orderForm.measurements[field.label] || ""}
                            onChange={(e) =>
                              setOrderForm({
                                ...orderForm,
                                measurements: {
                                  ...orderForm.measurements,
                                  [field.label]: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-purple-200 p-3"
                          >
                            <option value="">Select {field.label}</option>

                            {field.options.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={orderForm.measurements[field.label] || ""}
                            onChange={(e) =>
                              setOrderForm({
                                ...orderForm,
                                measurements: {
                                  ...orderForm.measurements,
                                  [field.label]: e.target.value,
                                },
                              })
                            }
                            placeholder={`Enter ${field.label}`}
                            className="w-full rounded-lg border border-purple-200 p-3"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ORDER PAYMENT AND DELIVERY DETAILS */}
              <div className="mt-7 grid grid-cols-1 gap-5 border-t border-purple-100 pt-6 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-medium">
                    Total Amount Charged (₹)
                  </label>

                  <input
                    type="number"
                    min="0"
                    value={orderForm.totalAmount}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        totalAmount: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-purple-200 p-3"
                    placeholder="Enter total amount"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Advance Amount (₹)
                  </label>

                  <input
                    type="number"
                    min="0"
                    value={orderForm.advanceAmount}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        advanceAmount: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-purple-200 p-3"
                    placeholder="Enter advance"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Balance Amount (₹)
                  </label>

                  <input
                    type="number"
                    value={balanceAmount}
                    readOnly
                    className="w-full rounded-lg border border-purple-200 bg-purple-50 p-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Payment Mode
                  </label>

                  <select
                    value={orderForm.paymentMode}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        paymentMode: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-purple-200 p-3"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="GPay">GPay</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Delivery Date
                  </label>

                  <input
                    type="date"
                    value={orderForm.deliveryDate}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        deliveryDate: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-purple-200 p-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Trial Date
                  </label>

                  <input
                    type="date"
                    value={orderForm.trialDate}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        trialDate: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-purple-200 p-3"
                  />
                </div>
              </div>

              {/* SPECIAL NOTES */}
              <div className="mt-5">
                <label className="mb-2 block font-medium">
                  Special Notes / Stitching Instructions
                </label>

                <textarea
                  value={orderForm.specialNotes}
                  onChange={(e) =>
                    setOrderForm({
                      ...orderForm,
                      specialNotes: e.target.value,
                    })
                  }
                  rows={3}
                  placeholder="Enter extra instructions..."
                  className="w-full rounded-lg border border-purple-200 p-3"
                />
              </div>

              {/* SAVE ORDER BUTTON */}
              <div className="mt-8 flex justify-end border-t border-purple-100 pt-6">
                <button
                  type="button"
                  onClick={saveOrder}
                  className="rounded-lg bg-purple-700 px-8 py-3 font-semibold text-white hover:bg-purple-800"
                >
                  Save Order
                </button>
              </div>
            </div>

            {/* PREVIOUS ORDERS */}
            <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-purple-900">
                Previous Orders
              </h2>

              {clientOrders.length === 0 ? (
                <p className="mt-3 text-gray-500">
                  No previous orders found.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {clientOrders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-lg bg-purple-50 p-4"
                    >
                      <p><strong>Order ID:</strong> {order.id}</p>
                      <p><strong>Garment:</strong> {order.garmentType}</p>
                      <p><strong>Date:</strong> {order.orderDate}</p>
                      <p><strong>Amount:</strong> ₹{order.totalAmount}</p>
                      <p><strong>Advance:</strong> ₹{order.advanceAmount}</p>
                      <p><strong>Balance:</strong> ₹{order.balanceAmount}</p>
                      <p><strong>Delivery:</strong> {order.deliveryDate || "Not set"}</p>
                      <p><strong>Trial:</strong> {order.trialDate || "Not set"}</p>
                      <p><strong>Status:</strong> {order.status}</p>
                      <p><strong>Notes:</strong> {order.specialNotes || "—"}</p>

                      <div className="mt-2">
                        <strong>Measurements:</strong>

                        <div className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
                          {Object.entries(order.measurements)
                            .filter(([, value]) => value)
                            .map(([label, value]) => (
                              <p
                                key={label}
                                className="text-sm text-gray-700"
                              >
                                {label}: {value} {order.unit}
                              </p>
                            ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
{/* DASHBOARD */}
{activePage === "Dashboard" && (
  <DashboardOverview
    clients={clients}
    orders={orders}
    onNavigate={(page) => {
      setActivePage(page);
      setShowForm(false);
      setSidebarOpen(false);
    }}
  />
)}
       

        {/* CLIENTS */}
        {activePage === "Clients" && (
          <section className="w-full min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5 md:p-7">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-xl font-bold">Clients Management</h3>
                <p className="mt-1 text-sm text-[#927E9D]">
                  Manage your boutique customers.
                </p>
              </div>

              <button
                onClick={openAddForm}
                className="w-full rounded-xl bg-gradient-to-r from-[#704080] to-[#A64EAD] px-5 py-3 text-sm font-semibold text-white sm:w-auto"
              >
                + Add New Client
              </button>
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Client ID, name, phone or email..."
              className="mb-6 w-full min-w-0 rounded-xl border border-[#E7DCEB] px-4 py-3 text-sm outline-none focus:border-[#9850A5]"
            />

            {/* ADD / EDIT CLIENT FORM */}
            {showForm && (
              <form
                onSubmit={handleSubmit}
                className="mb-7 rounded-2xl border border-[#E8D8EC] bg-[#FBF7FC] p-4 sm:p-5"
              >
                <h4 className="mb-4 font-bold">
                  {editingId !== null ? "Edit Client" : "Add New Client"}
                </h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Client Name"
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    className="w-full min-w-0 rounded-xl border border-[#E7DCEB] bg-white px-4 py-3 text-sm outline-none focus:border-[#9850A5]"
                  />

                  <input
                    required
                    type="tel"
                    placeholder="Phone Number"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className="w-full min-w-0 rounded-xl border border-[#E7DCEB] bg-white px-4 py-3 text-sm outline-none focus:border-[#9850A5]"
                  />

                  <input
                    type="email"
                    placeholder="Email Address"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className="w-full min-w-0 rounded-xl border border-[#E7DCEB] bg-white px-4 py-3 text-sm outline-none focus:border-[#9850A5]"
                  />

                  <input
                    placeholder="Address"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    className="w-full min-w-0 rounded-xl border border-[#E7DCEB] bg-white px-4 py-3 text-sm outline-none focus:border-[#9850A5]"
                  />
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#704080] px-5 py-3 text-sm font-semibold text-white sm:w-auto"
                  >
                    {editingId !== null ? "Update Client" : "Save Client"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="w-full rounded-xl border border-[#E7DCEB] px-5 py-3 text-sm font-semibold sm:w-auto"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="mb-4 text-sm text-[#927E9D]">
              Total Clients:{" "}
              <strong className="text-[#30203D]">{clients.length}</strong>
            </div>

            {/* MOBILE CLIENT CARDS */}
            <div className="space-y-3 md:hidden">
              {filteredClients.map((client) => (
                <div
                  key={client.id}
                  className="rounded-xl border border-[#EDE3EF] bg-[#FCFAFD] p-4"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#927E9D]">
                        Client ID: {client.id}
                      </p>
                      <button
                        onClick={() => openClientDetails(client)}
                        className="mt-1 break-words text-left font-semibold text-purple-700 hover:underline"
                      >
                        {client.name}
                      </button>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#F1D8F4] px-2 py-1 text-xs font-semibold text-[#704080]">
                      Client
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <p className="break-words">
                      <span className="text-[#927E9D]">Phone: </span>
                      {client.phone}
                    </p>
                    <p className="break-all">
                      <span className="text-[#927E9D]">Email: </span>
                      {client.email || "—"}
                    </p>
                    <p className="break-words">
                      <span className="text-[#927E9D]">Address: </span>
                      {client.address || "—"}
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-[#EDE3EF] pt-3">
                    <button
                      onClick={() => openEditForm(client)}
                      className="flex-1 rounded-lg bg-[#F1D8F4] px-3 py-2 text-xs font-semibold text-[#704080]"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => deleteClient(client.id)}
                      className="flex-1 rounded-lg bg-[#FCE1E8] px-3 py-2 text-xs font-semibold text-[#A13F67]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              {filteredClients.length === 0 && (
                <p className="py-8 text-center text-sm text-[#927E9D]">
                  No clients found.
                </p>
              )}
            </div>

            {/* DESKTOP CLIENT TABLE */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EDE3EF] text-xs uppercase tracking-wider text-[#927E9D]">
                    <th className="px-3 py-4">Client ID</th>
                    <th className="px-3 py-4">Client Name</th>
                    <th className="px-3 py-4">Phone</th>
                    <th className="px-3 py-4">Email</th>
                    <th className="px-3 py-4">Address</th>
                    <th className="px-3 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredClients.map((client) => (
                    <tr
                      key={client.id}
                      className="border-b border-[#F2EAF3] last:border-0"
                    >
                      <td className="px-3 py-4 text-xs">{client.id}</td>

                      <td className="px-3 py-4 font-semibold">
                        <button
                          onClick={() => openClientDetails(client)}
                          className="font-semibold text-purple-700 hover:underline"
                        >
                          {client.name}
                        </button>
                      </td>

                      <td className="px-3 py-4">{client.phone}</td>
                      <td className="px-3 py-4">{client.email || "—"}</td>
                      <td className="px-3 py-4">{client.address || "—"}</td>

                      <td className="px-3 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEditForm(client)}
                            className="rounded-lg bg-[#F1D8F4] px-3 py-2 text-xs font-semibold text-[#704080]"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => deleteClient(client.id)}
                            className="rounded-lg bg-[#FCE1E8] px-3 py-2 text-xs font-semibold text-[#A13F67]"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredClients.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-[#927E9D]"
                      >
                        No clients found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        
        {/* TASKS & STITCHING */}
{activePage === "Tasks & Stitching" && (
  <TasksStitching
    clients={clients}
    orders={orders}
    onUpdateStatus={(orderId, status) => {
      setOrders((current) =>
        current.map((order) =>
          order.id === orderId ? { ...order, status } : order
        )
      );
    }}
  />
)}
{/* PAYMENTS */}
{activePage === "Payments" && (
  <Payments
    clients={clients}
    orders={orders}
  />
)}
{/* DESIGN GALLERY */}
{activePage === "Design Gallery" && (
  <DesignGallery clients={clients} orders={orders} />
)}
{/* INVOICE */}
{activePage === "Invoices" && (
  <Invoice clients={clients} orders={orders} />
)}
{activePage === "Orders" && (
  <Orders clients={clients} orders={orders} />
)}
 {/* REPORTS */}
{activePage === "Reports" && (
  <Reports clients={clients} orders={orders} />
)}   
{/* OTHER MODULES */}
{activePage !== "Dashboard" &&
  activePage !== "Clients" &&
  activePage !== "Client Details" &&
  activePage !== "Orders" &&
  activePage !== "Design Gallery" &&
  activePage !== "Tasks & Stitching" && 
  activePage !== "Payments" && 
  activePage !== "Invoices" &&
  activePage !== "Reports" && (
    <section className="rounded-2xl border border-[#EDE3EF] bg-white p-8 shadow-sm">
      <h3 className="text-xl font-bold">{activePage}</h3>

      <p className="mt-2 text-sm text-[#927E9D]">
        This module will be developed next.
      </p>
    </section>
  )}
        <footer className="py-8 text-center text-xs text-[#927E9D]">
          © 2026 KRISHA Designer Boutique by Pavani. All rights reserved.
        </footer>
           </main>
    </div>
  </AuthGate>
  );
}