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
import { supabase } from "@/lib/supabase";
import StitchingGallery from "./components/StitchingGallery";
type Client = {
  id: number;
  dbId?: string;
  clientCode?: string;
  name: string;
  phone: string;
  email: string;
  address: string;
};
type OrderItem = {
  id?: string;
  garmentType: string;
  quantity: number;
  unitPrice: number;
  liningCharge?: number;
  additionalItemsCharge?: number;
  measurements: Record<string, string>;
  specialNotes: string;
};
type OrderFormItem = {
  id?: string;
  garmentType: string;
  quantity: number;
  unitPrice: string;
  liningCharge?: string;
  additionalItemsCharge?: string;
  measurements: Record<string, string>;
  specialNotes: string;
};
type BoutiqueOrder = {
  id: number;
  orderCode: string;
  items?: OrderItem[];
  dbId?: string;
  orderItemDbId?: string;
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
  ["✂", "Stitching Gallery"],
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

const emptyOrderForm: {
  garmentType: string;
  unit: string;
  totalAmount: string;
  advanceAmount: string;
  deliveryDate: string;
  trialDate: string;
  paymentMode: string;
  measurements: Record<string, string>;
  specialNotes: string;
  items: OrderFormItem[];
} = {
  garmentType: "",
  unit: "Inches",
  totalAmount: "",
  advanceAmount: "",
  deliveryDate: "",
  trialDate: "",
  paymentMode: "Cash",
  measurements: {} as Record<string, string>,
  specialNotes: "",
  items: [
  {
    garmentType: "",
    quantity: 1,
    unitPrice: "",
    liningCharge: "0",
    additionalItemsCharge: "0",
    measurements: {} as Record<string, string>,
    specialNotes: "",
  },
],
};

const garmentFields: Record<string, MeasurementField[]> = {
  Dress: [
    { label: "Dress Type", options: ["Saree to dress", "A-Line", "Straight cut", "Umbrella dress", "Kali dress", "Angaraka dress", "Other"] },
    { label: "Top length" },
    { label: "Shoulder" },
    { label: "Arm Round" },
    { label: "Neck Round" },
    { label: "Head Round" },
    { label: "Sleeves length"}, 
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
    { label: "Sleeves Length" },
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
function displayDate(dateValue?: string) {
  if (!dateValue) return "Not set";

  const datePart = String(dateValue).slice(0, 10);
  const [year, month, day] = datePart.split("-");

  if (!year || !month || !day) return datePart;

  return `${day}/${month}/${year}`;
}
export default function Home() {
  const [activePage, setActivePage] = useState<string>(() => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("krisha-active-page") || "Dashboard";
  }
  return "Dashboard";
});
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
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const balanceAmount =
    Number(orderForm.totalAmount || 0) - Number(orderForm.advanceAmount || 0);

  useEffect(() => {
  localStorage.setItem("krisha-active-page", activePage);
}, [activePage]);
  // Load clients from Supabase
  useEffect(() => {
    let active = true;

    async function loadClients() {
      const savedClients = localStorage.getItem(
        "krisha-boutique-clients"
      );

      let localClients: Client[] = initialClients;

      try {
        if (savedClients) {
          localClients = JSON.parse(savedClients);
        }
      } catch {
        localClients = initialClients;
      }

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          if (active) setClients(localClients);
          return;
        }

        const { data, error } = await supabase
          .from("clients")
          .select("*")
          .order("created_at", { ascending: true });

        if (error) throw error;

        // First-time migration of existing local clients
        if (!data || data.length === 0) {
          const records = localClients.map((client) => ({
            user_id: user.id,
            client_code: String(client.id),
            name: client.name,
            phone: client.phone,
            email: client.email || "",
            address: client.address || "",
          }));

          if (records.length > 0) {
            const { error: insertError } = await supabase
              .from("clients")
              .insert(records);

            if (insertError) throw insertError;
          }
        }

        const { data: clientsData, error: fetchError } =
          await supabase
            .from("clients")
            .select("*")
            .order("created_at", { ascending: true });

        if (fetchError) throw fetchError;
const formattedClients: Client[] = (clientsData || []).map(
  (client, index) => ({
    id: Number(client.client_code) || index + 1,
    dbId: client.id,
    clientCode: client.client_code || "",
    name: client.name,
    phone: client.phone,
    email: client.email || "",
    address: client.address || "",
  })
);

        if (active) setClients(formattedClients);
      } catch (error) {
        console.error("Supabase client loading failed:", error);

        if (active) setClients(localClients);
      } finally {
        if (active) setClientsLoaded(true);
      }
    }

    loadClients();

    return () => {
      active = false;
    };
  }, []);

// Load orders
useEffect(() => {
  if (!clientsLoaded) return;

  let active = true;

  async function loadOrders() {
    let localOrders: BoutiqueOrder[] = [];

    // Read localStorage backup
    try {
      const savedOrders = localStorage.getItem("krisha-boutique-orders");

      if (savedOrders) {
        localOrders = JSON.parse(savedOrders);
      }
    } catch {
      localOrders = [];
    }

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        if (active) setOrders(localOrders);
        return;
      }

      // Load orders from Supabase
      const { data: orderRows, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (error) throw error;

      // Keep local backup when database has no orders
      if (!orderRows || orderRows.length === 0) {
        if (active) setOrders(localOrders);
        return;
      }

      const orderIds = orderRows.map((order) => order.id);

      // Load order items
      const { data: itemRows, error: itemError } = await supabase
        .from("order_items")
        .select("*")
        .eq("user_id", user.id)
        .in("order_id", orderIds);

      if (itemError) throw itemError;

      const items = itemRows || [];
      const itemIds = items.map((item) => item.id);

      // Load measurements
      let measurementRows: any[] = [];

      if (itemIds.length > 0) {
        const { data, error: measurementError } = await supabase
          .from("measurements")
          .select("*")
          .eq("user_id", user.id)
          .in("order_item_id", itemIds);

        if (measurementError) throw measurementError;

        measurementRows = data || [];
      }

const loadedOrders = orderRows
  .map((order, index) => {
    const client = clients.find(
      (item) => item.dbId === order.client_id
    );

    if (!client) return null;

    const orderItems = items.filter(
      (item) => item.order_id === order.id
    );

    const loadedItems: OrderItem[] = orderItems.map((item) => {
      const measurement = measurementRows.find(
        (measurement) => measurement.order_item_id === item.id
      );

      return {
        id: item.id,
        garmentType: item.garment_type || "",
        quantity: Number(item.quantity || 1),
        unitPrice: Number(item.unit_price || 0),
        liningCharge: Number(item.lining_charge || 0),
        additionalItemsCharge: Number(item.additional_items_charge || 0),
        measurements: measurement?.measurement_data || {},
        specialNotes: item.instructions || "",
      };
    }); 

    const firstItem = orderItems[0];
    const firstLoadedItem = loadedItems[0];

    const numericId = Number(order.order_code);

    return {
      id:
        Number.isFinite(numericId) && numericId > 0
          ? numericId
          : Date.parse(order.created_at || "") || index + 1,

      orderCode: order.order_code || "",
      dbId: order.id,
      orderItemDbId: firstItem?.id,

      items: loadedItems,

      clientId: client.id,
      orderDate: order.order_date || "",
      garmentType: firstLoadedItem?.garmentType || order.garment_type || "",
      measurements: firstLoadedItem?.measurements || {},
      specialNotes:
        order.special_notes || firstLoadedItem?.specialNotes || "",
      totalAmount: Number(order.total_amount || 0),
      advanceAmount: Number(order.advance_amount || 0),
      balanceAmount: Number(order.balance_amount || 0),
      deliveryDate: order.delivery_date || "",
      trialDate: order.trial_date || "",
      status: order.status || "Pending",
      unit: "Inches",
      paymentMode: order.payment_mode || "Cash",
    };
  })
  .filter((order) => order !== null) as BoutiqueOrder[];
      if (active) setOrders(loadedOrders);
    } catch (error) {
      console.error("Orders loading failed:", error);

      // Use local backup if Supabase loading fails
      if (active) setOrders(localOrders);
    } finally {
      if (active) setOrdersLoaded(true);
    }
  }

  loadOrders();

  return () => {
    active = false;
  };
}, [clientsLoaded, clients]);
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

 
async function handleSubmit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      alert("Please login again.");
      return;
    }

    if (editingId !== null) {
      const existingClient = clients.find(
        (client) => client.id === editingId
      );

      if (!existingClient?.dbId) {
        alert("Client database ID not found. Please reload the page.");
        return;
      }

      const { data, error } = await supabase
        .from("clients")
        .update({
          name: form.name,
          phone: form.phone,
          email: form.email,
          address: form.address,
        })
        .eq("id", existingClient.dbId)
        .select()
        .single();

      if (error) throw error;

      setClients((current) =>
        current.map((client) =>
          client.id === editingId
            ? {
                ...client,
                name: data.name,
                phone: data.phone,
                email: data.email || "",
                address: data.address || "",
                dbId: data.id,
              }
            : client
        )
      );

      alert("Client updated successfully!");
    } else {
      const newId = Date.now();
const {
  data: generatedClientCode,
  error: codeError,
} = await supabase.rpc("generate_krisha_client_code");

if (codeError) throw codeError;

const { data, error } = await supabase
  .from("clients")
  .insert({
    user_id: user.id,
    client_code: generatedClientCode,
    name: form.name,
    phone: form.phone,
    email: form.email,
    address: form.address,
  })
  .select()
  .single();

      if (error) throw error;
setClients((current) => [
  ...current,
  {
    id: newId,
    dbId: data.id,
    clientCode: data.client_code,
    name: data.name,
    phone: data.phone,
    email: data.email || "",
    address: data.address || "",
  },
]);

alert("Client saved successfully!");
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);

  } catch (error) {
    console.error("Client save failed:", error);
    alert("Unable to save client. Please check your connection and try again.");
  }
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
  if (
    !window.confirm(
      "Delete this client and all related orders, measurements, payments and design photos?"
    )
  ) {
    return;
  }

  try {
    const client = clients.find((item) => item.id === id);

    if (!client?.dbId) {
      alert("Client database ID not found. Please reload the page.");
      return;
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      alert("Please login again.");
      return;
    }

    // Find related database orders
    const { data: dbOrders, error: ordersError } = await supabase
      .from("orders")
      .select("id")
      .eq("client_id", client.dbId)
      .eq("user_id", user.id);

    if (ordersError) throw ordersError;

    const dbOrderIds = (dbOrders || []).map((order) => order.id);

    let dbOrderItemIds: string[] = [];

    if (dbOrderIds.length > 0) {
      const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("id")
        .in("order_id", dbOrderIds)
        .eq("user_id", user.id);

      if (itemsError) throw itemsError;

      dbOrderItemIds = (items || []).map((item) => item.id);
    }

    // Find design photo storage paths
    let storagePaths: string[] = [];

    if (dbOrderItemIds.length > 0) {
      const { data: photos, error: photosError } = await supabase
        .from("design_photos")
        .select("storage_path")
        .in("order_item_id", dbOrderItemIds)
        .eq("user_id", user.id);

      if (photosError) throw photosError;

      storagePaths = (photos || [])
        .map((photo) => photo.storage_path)
        .filter(Boolean);
    }

    // Delete files from Supabase Storage
    if (storagePaths.length > 0) {
      const { error } = await supabase.storage
        .from("boutique-design-photos")
        .remove(storagePaths);

      if (error) throw error;
    }

    // Delete related database records
    if (dbOrderItemIds.length > 0) {
      const { error } = await supabase
        .from("design_photos")
        .delete()
        .in("order_item_id", dbOrderItemIds)
        .eq("user_id", user.id);

      if (error) throw error;

      const { error: measurementError } = await supabase
        .from("measurements")
        .delete()
        .in("order_item_id", dbOrderItemIds)
        .eq("user_id", user.id);

      if (measurementError) throw measurementError;
    }

    const { error: clientMeasurementsError } = await supabase
      .from("measurements")
      .delete()
      .eq("client_id", client.dbId)
      .eq("user_id", user.id);

    if (clientMeasurementsError) throw clientMeasurementsError;

    if (dbOrderIds.length > 0) {
      const { error: paymentsError } = await supabase
        .from("payments")
        .delete()
        .in("order_id", dbOrderIds)
        .eq("user_id", user.id);

      if (paymentsError) throw paymentsError;
    }

    if (dbOrderItemIds.length > 0) {
      const { error: itemsDeleteError } = await supabase
        .from("order_items")
        .delete()
        .in("id", dbOrderItemIds)
        .eq("user_id", user.id);

      if (itemsDeleteError) throw itemsDeleteError;
    }

    if (dbOrderIds.length > 0) {
      const { error: ordersDeleteError } = await supabase
        .from("orders")
        .delete()
        .in("id", dbOrderIds)
        .eq("user_id", user.id);

      if (ordersDeleteError) throw ordersDeleteError;
    }

    // Delete client from Supabase
    const { error: clientDeleteError } = await supabase
      .from("clients")
      .delete()
      .eq("id", client.dbId)
      .eq("user_id", user.id);

    if (clientDeleteError) throw clientDeleteError;

    // Remove existing local related data
    const clientOrderIds = orders
      .filter((order) => String(order.clientId) === String(id))
      .map((order) => String(order.id));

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
              !clientOrderIds.includes(String(payment.orderId))
          )
        )
      );
    }

    await deletePhotosForClient(id);

    setOrders((current) =>
      current.filter(
        (order) => String(order.clientId) !== String(id)
      )
    );

    setClients((current) =>
      current.filter((item) => item.id !== id)
    );

    if (selectedClient?.id === id) {
      setSelectedClient(null);
      setActivePage("Clients");
    }

    alert("Client and related database records deleted successfully!");

  } catch (error: any) {
  console.error("Client deletion failed:", {
    message: error?.message,
    details: error?.details,
    hint: error?.hint,
    code: error?.code,
    error: JSON.stringify(error),
  });

  alert(
    error?.message || "Client deletion failed. Check browser console."
  );
}
}
  function openClientDetails(client: Client) {
    setSelectedClient(client);
    setOrderForm(emptyOrderForm);
    setActivePage("Client Details");
    setShowForm(false);
  }
function editExistingOrder(order: BoutiqueOrder) {
  setEditingOrderId(order.id);

  setOrderForm({
    garmentType: order.garmentType,
    unit: order.unit || "Inches",
    totalAmount: String(order.totalAmount),
    advanceAmount: String(order.advanceAmount),
    deliveryDate: order.deliveryDate || "",
    trialDate: order.trialDate || "",
    paymentMode: order.paymentMode || "Cash",
    measurements: { ...order.measurements },
    specialNotes: order.specialNotes || "",

    items:
      order.items && order.items.length > 0
        ? order.items.map((item) => ({
            id: item.id,
            garmentType: item.garmentType,
            quantity: item.quantity || 1,
            unitPrice: String(item.unitPrice || 0),
            liningCharge: String(item.liningCharge || 0),
additionalItemsCharge: String(item.additionalItemsCharge || 0),
            measurements: { ...item.measurements },
            specialNotes: item.specialNotes || "",
          }))
        : [
            {
              garmentType: order.garmentType,
              quantity: 1,
              unitPrice: String(order.totalAmount),
              liningCharge: "0",
              additionalItemsCharge: "0", 
              measurements: { ...order.measurements },
              specialNotes: order.specialNotes || "",
            },
          ],
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelOrderEdit() {
  setEditingOrderId(null);
  setOrderForm(emptyOrderForm);
}
async function saveOrder() {
  if (!selectedClient) return;

  if (!selectedClient.dbId) {
    alert("Client database ID not found. Please refresh and try again.");
    return;
  }

  const formItems = orderForm.items || [];

  if (formItems.length === 0) {
    alert("Please add at least one garment.");
    return;
  }

  if (formItems.some((item) => !item.garmentType)) {
    alert("Please select garment type for all items.");
    return;
  }

  if (
    formItems.some(
      (item) =>
        Number(item.quantity) < 1 ||
        Number(item.unitPrice) < 0 ||
        item.unitPrice === ""
    )
  ) {
    alert("Please enter valid quantity and rate for all garments.");
    return;
  }
const calculatedTotal = formItems.reduce(
  (sum: number, item: OrderFormItem) => {
    const garmentAmount =
      Number(item.quantity) * Number(item.unitPrice);

    const liningCharge = Number(item.liningCharge || 0);
    const additionalItemsCharge = Number(
      item.additionalItemsCharge || 0
    );

    return sum + garmentAmount + liningCharge + additionalItemsCharge;
  },
  0
);

  const initialAdvance = Number(orderForm.advanceAmount || 0);
  const calculatedBalance = calculatedTotal - initialAdvance;

  if (initialAdvance > calculatedTotal) {
    alert("Advance amount cannot exceed total amount.");
    return;
  }

  let createdOrderId: string | null = null;

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("Please login again.");
    }

  const { data: generatedOrderCode, error: codeError } =
  await supabase.rpc("generate_krisha_order_code");

if (codeError) throw codeError;

const orderId = generatedOrderCode;
    const firstItem = formItems[0];

    // 1. Save main order
    const { data: savedOrder, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        client_id: selectedClient.dbId,
        order_code: String(orderId),
        order_date: new Date().toISOString().slice(0, 10),
        garment_type: formItems
          .map((item) => item.garmentType)
          .join(", "),
        special_notes: orderForm.specialNotes,
        total_amount: calculatedTotal,
        advance_amount: initialAdvance,
        balance_amount: calculatedBalance,
        delivery_date: orderForm.deliveryDate || null,
        trial_date: orderForm.trialDate || null,
        status: "Pending",
        payment_mode: orderForm.paymentMode,
      })
      .select()
      .single();

    if (orderError) throw orderError;

    createdOrderId = savedOrder.id;

    // 2. Save initial advance payment
    if (initialAdvance > 0) {
      const { error: paymentError } = await supabase
        .from("payments")
        .insert({
          user_id: user.id,
          order_id: savedOrder.id,
          amount: initialAdvance,
          payment_mode: orderForm.paymentMode,
          payment_date: savedOrder.order_date,
          notes: "Initial advance",
        });

      if (paymentError) throw paymentError;
    }

    // 3. Save every garment and its measurements
    const savedItems: OrderItem[] = [];

    for (const item of formItems) {
      const itemNotes = item.specialNotes || orderForm.specialNotes;

      const { data: savedItem, error: itemError } = await supabase
        .from("order_items")
        .insert({
          user_id: user.id,
          order_id: savedOrder.id,
          item_name: item.garmentType,
          garment_type: item.garmentType,
          quantity: Number(item.quantity),
          instructions: itemNotes,
          unit_price: Number(item.unitPrice),
          lining_charge: Number(item.liningCharge || 0),
          additional_items_charge: Number(item.additionalItemsCharge || 0),
          delivery_date: orderForm.deliveryDate || null,
          trial_date: orderForm.trialDate || null,
          status: "Pending",
        })
        .select()
        .single();

      if (itemError) throw itemError;

      const measurementData = Object.fromEntries(
        Object.entries(item.measurements).filter(
          ([, value]) => value.trim() !== ""
        )
      );

      if (Object.keys(measurementData).length > 0) {
        const { error: measurementError } = await supabase
          .from("measurements")
          .insert({
            user_id: user.id,
            client_id: selectedClient.dbId,
            order_item_id: savedItem.id,
            measurement_data: measurementData,
            notes: itemNotes,
          });

        if (measurementError) throw measurementError;
      }

      savedItems.push({
        id: savedItem.id,
        garmentType: item.garmentType,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        liningCharge: Number(item.liningCharge || 0),
        additionalItemsCharge: Number(item.additionalItemsCharge || 0),
        measurements: { ...item.measurements },
        specialNotes: itemNotes,
      });
    }

    // 4. Update website state
    const newOrder: BoutiqueOrder = {
      id: orderId,
       orderCode: generatedOrderCode,
      dbId: savedOrder.id,
      orderItemDbId: savedItems[0]?.id,
      items: savedItems,
      clientId: selectedClient.id,
      orderDate: savedOrder.order_date,
      garmentType: firstItem.garmentType,
      unit: orderForm.unit,
      paymentMode: orderForm.paymentMode,
      measurements: { ...firstItem.measurements },
      specialNotes: orderForm.specialNotes,
      totalAmount: calculatedTotal,
      advanceAmount: initialAdvance,
      balanceAmount: calculatedBalance,
      deliveryDate: orderForm.deliveryDate,
      trialDate: orderForm.trialDate,
      status: "Pending",
    };

    setOrders((current) => [...current, newOrder]);
    setOrderForm(emptyOrderForm);

    alert("Order and all garments saved successfully!");
  } catch (error: any) {
    console.error("Order save failed:", error);

    // Roll back the main order if a later step failed
    if (createdOrderId) {
      const { error: rollbackError } = await supabase
        .from("orders")
        .delete()
        .eq("id", createdOrderId);

      if (rollbackError) {
        console.error("Order rollback failed:", rollbackError);
      }
    }

    alert(error?.message || "Order could not be saved.");
  }
}
const filteredClients = clients.filter((client) =>
  `${client.id} ${client.clientCode || ""} ${client.name} ${client.phone} ${client.email}`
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

async function saveEditedOrder() {
  if (!selectedClient || editingOrderId === null) return;

  const existingOrder = orders.find(
    (order) => order.id === editingOrderId
  );

  if (!existingOrder?.dbId) {
    alert("Order database details not found. Please reload and try again.");
    return;
  }

  const formItems = orderForm.items || [];

  if (
    formItems.length === 0 ||
    formItems.some((item) => !item.garmentType)
  ) {
    alert("Please add at least one garment and select its type.");
    return;
  }

  if (
    formItems.some(
      (item) =>
        Number(item.quantity) < 1 ||
        item.unitPrice === "" ||
        !Number.isFinite(Number(item.unitPrice)) ||
        Number(item.unitPrice) < 0
    )
  ) {
    alert("Please enter valid quantity and rate for all garments.");
    return;
  }

const total = formItems.reduce(
  (sum, item) =>
    sum +
    Number(item.quantity || 1) * Number(item.unitPrice || 0) +
    Number(item.liningCharge || 0) +
    Number(item.additionalItemsCharge || 0),
  0
);

const advance =
  orderForm.advanceAmount.trim() === ""
    ? 0
    : Number(orderForm.advanceAmount);

if (
  !Number.isFinite(advance) ||
  advance < 0 ||
  advance > total
) {
  alert("Please enter a valid advance amount.");
  return;
}


  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("Please login again.");
    }

    // 1. Get existing payment records
    const { data: paymentRows, error: paymentFetchError } =
      await supabase
        .from("payments")
        .select("id, amount, notes")
        .eq("order_id", existingOrder.dbId)
        .eq("user_id", user.id);

    if (paymentFetchError) throw paymentFetchError;

    const initialPayments = (paymentRows || []).filter(
      (payment) =>
        payment.notes?.toLowerCase() === "initial advance"
    );

    const additionalPaid = (paymentRows || [])
      .filter(
        (payment) =>
          payment.notes?.toLowerCase() !== "initial advance"
      )
      .reduce(
        (sum, payment) => sum + Number(payment.amount || 0),
        0
      );

    if (total < advance + additionalPaid) {
      alert(
        "Total amount cannot be less than the advance and additional payments already received."
      );
      return;
    }

    // 2. Get existing garment items from database
    const { data: existingItems, error: existingItemsError } =
      await supabase
        .from("order_items")
        .select("id")
        .eq("order_id", existingOrder.dbId)
        .eq("user_id", user.id);

    if (existingItemsError) throw existingItemsError;

    const existingItemIds = (existingItems || []).map(
      (item) => item.id
    );

    const savedItems: OrderItem[] = [];

    // 3. Update order details
    const { error: orderError } = await supabase
      .from("orders")
      .update({
        garment_type: formItems
          .map((item) => item.garmentType)
          .join(", "),
        special_notes: orderForm.specialNotes,
        total_amount: total,
        advance_amount: advance,
        balance_amount: total - advance,
        delivery_date: orderForm.deliveryDate || null,
        trial_date: orderForm.trialDate || null,
        payment_mode: orderForm.paymentMode,
      })
      .eq("id", existingOrder.dbId)
      .eq("user_id", user.id);

    if (orderError) throw orderError;

    // 4. Save each garment and its measurements
    for (const item of formItems) {
      const itemNotes = item.specialNotes || "";

      let savedItemId: string;

      const itemData = {
  item_name: item.garmentType,
  garment_type: item.garmentType,
  quantity: Number(item.quantity),
  instructions: itemNotes,
  unit_price: Number(item.unitPrice),
  lining_charge: Number(item.liningCharge || 0),
  additional_items_charge: Number(item.additionalItemsCharge || 0),
  delivery_date: orderForm.deliveryDate || null,
  trial_date: orderForm.trialDate || null,
};

      if (item.id && existingItemIds.includes(item.id)) {
        // Update existing garment
        const { error: updateItemError } = await supabase
          .from("order_items")
          .update(itemData)
          .eq("id", item.id)
          .eq("order_id", existingOrder.dbId)
          .eq("user_id", user.id);

        if (updateItemError) throw updateItemError;

        savedItemId = item.id;
      } else {
        // Insert new garment
        const { data: newItem, error: insertItemError } =
          await supabase
            .from("order_items")
            .insert({
              ...itemData,
              user_id: user.id,
              order_id: existingOrder.dbId,
              status: "Pending",
            })
            .select()
            .single();

        if (insertItemError) throw insertItemError;

        savedItemId = newItem.id;
      }

      // Save measurements for this garment
      const measurementData = Object.fromEntries(
        Object.entries(item.measurements || {}).filter(
          ([, value]) => value.trim() !== ""
        )
      );

      const { data: measurementRows, error: measurementFetchError } =
        await supabase
          .from("measurements")
          .select("id")
          .eq("order_item_id", savedItemId)
          .eq("user_id", user.id);

      if (measurementFetchError) throw measurementFetchError;

      if (measurementRows && measurementRows.length > 0) {
        const { error: measurementUpdateError } = await supabase
          .from("measurements")
          .update({
            measurement_data: measurementData,
            notes: itemNotes,
          })
          .eq("id", measurementRows[0].id)
          .eq("user_id", user.id);

        if (measurementUpdateError) throw measurementUpdateError;
      } else if (Object.keys(measurementData).length > 0) {
        const { error: measurementInsertError } = await supabase
          .from("measurements")
          .insert({
            user_id: user.id,
            client_id: selectedClient.dbId,
            order_item_id: savedItemId,
            measurement_data: measurementData,
            notes: itemNotes,
          });

        if (measurementInsertError) throw measurementInsertError;
      }

      savedItems.push({
  id: savedItemId,
  garmentType: item.garmentType,
  quantity: Number(item.quantity),
  unitPrice: Number(item.unitPrice),
  liningCharge: Number(item.liningCharge || 0),
  additionalItemsCharge: Number(item.additionalItemsCharge || 0),
  measurements: { ...item.measurements },
  specialNotes: itemNotes,
});
    }

    // 5. Delete removed garments and their measurements
    const submittedIds = savedItems
      .map((item) => item.id)
      .filter((id): id is string => Boolean(id));

    const removedIds = existingItemIds.filter(
      (id) => !submittedIds.includes(id)
    );

    for (const removedId of removedIds) {
      const { error: deleteMeasurementError } = await supabase
        .from("measurements")
        .delete()
        .eq("order_item_id", removedId)
        .eq("user_id", user.id);

      if (deleteMeasurementError) throw deleteMeasurementError;

      const { error: deleteItemError } = await supabase
        .from("order_items")
        .delete()
        .eq("id", removedId)
        .eq("order_id", existingOrder.dbId)
        .eq("user_id", user.id);

      if (deleteItemError) throw deleteItemError;
    }

    // 6. Update initial advance payment only
    if (initialPayments.length > 0) {
      const initialPayment = initialPayments[0];

      if (advance > 0) {
        const { error: paymentError } = await supabase
          .from("payments")
          .update({
            amount: advance,
            payment_mode: orderForm.paymentMode,
          })
          .eq("id", initialPayment.id)
          .eq("user_id", user.id);

        if (paymentError) throw paymentError;
      } else {
        const { error: paymentError } = await supabase
          .from("payments")
          .delete()
          .eq("id", initialPayment.id)
          .eq("user_id", user.id);

        if (paymentError) throw paymentError;
      }
    } else if (advance > 0) {
      const { error: paymentError } = await supabase
        .from("payments")
        .insert({
          user_id: user.id,
          order_id: existingOrder.dbId,
          amount: advance,
          payment_mode: orderForm.paymentMode,
          payment_date: existingOrder.orderDate,
          notes: "Initial advance",
        });

      if (paymentError) throw paymentError;
    }

    // 7. Update website state
    setOrders((current) =>
      current.map((order) =>
        order.id === editingOrderId
          ? {
              ...order,
              items: savedItems,
              orderItemDbId: savedItems[0]?.id,
              garmentType: savedItems[0]?.garmentType || "",
              measurements: savedItems[0]?.measurements || {},
              specialNotes: orderForm.specialNotes,
              totalAmount: total,
              advanceAmount: advance,
              balanceAmount: total - advance,
              deliveryDate: orderForm.deliveryDate,
              trialDate: orderForm.trialDate,
              paymentMode: orderForm.paymentMode,
              unit: orderForm.unit,
            }
          : order
      )
    );

    setEditingOrderId(null);
    setOrderForm(emptyOrderForm);

    alert("Order and all garment details updated successfully!");
  } catch (error: any) {
    console.error("Order update failed:", error);
    alert(
      error?.message || "Unable to update order. Please try again."
    );
  }
}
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
  <button
  type="button"
  onClick={() => {
    setActivePage("Settings");
    setShowForm(false);
    setSidebarOpen(false);
  }}
  className={`block w-full rounded-xl px-4 py-3 text-left text-sm ${
    activePage === "Settings"
      ? "bg-white/10 font-semibold text-white"
      : "text-purple-100 hover:bg-white/10"
  }`}
>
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
          
<div className="flex items-center gap-3 rounded-xl border border-[#E9DCEB] bg-white px-4 py-3">
  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E9DCEB] bg-white p-1">
    <img
      src="/krisha-logo.webp"
      alt="Krisha Boutique Logo"
      className="h-full w-full object-contain"
    />
  </div>

  <div>
    <p className="text-sm font-semibold">Pavani</p>
    <p className="text-xs text-[#927E9D]">Boutique Owner</p>
  </div>
</div>
          </div>
        </header>
         {/* DASHBOARD */}
{activePage === "Dashboard" && (
  <DashboardOverview
    clients={clients}
    orders={orders}
    onNavigate={setActivePage}
  />
)}
        {/* CLIENT DETAILS */}
        {activePage === "Client Details" && selectedClient && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-3xl font-bold text-purple-950">
                  Client Details
                </h1>
                <p className="text-gray-500">
        Client ID: {selectedClient.clientCode || "-"}
                </p>
              </div>

              <button
                onClick={() => setActivePage("Dashboard")}
                className="rounded-lg bg-purple-100 px-4 py-2 text-purple-800"
              >
                  Back to Dashboard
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

  <div className="mt-5">
    <label className="mb-2 block font-medium">Measurement Unit</label>
    <select
      value={orderForm.unit}
      onChange={(e) =>
        setOrderForm({ ...orderForm, unit: e.target.value })
      }
      className="w-full rounded-lg border border-purple-200 p-3 md:w-1/2"
    >
      <option value="Inches">Inches</option>
      <option value="CM">CM</option>
    </select>
  </div>

  {orderForm.items.map((item, index) => (
    <div
      key={item.id || index}
      className="mt-6 rounded-xl border border-purple-200 bg-purple-50/40 p-5"
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-purple-900">
          Item {index + 1}
        </h3>

        {orderForm.items.length > 1 && (
          <button
            type="button"
            onClick={() => {
              const updatedItems = orderForm.items.filter(
                (_, i) => i !== index
              );

              const total = updatedItems.reduce(
  (sum, current) =>
    sum +
    Number(current.quantity || 1) *
      Number(current.unitPrice || 0) +
    Number(current.liningCharge || 0) +
    Number(current.additionalItemsCharge || 0),
  0
);

              setOrderForm({
                ...orderForm,
                items: updatedItems,
                garmentType: updatedItems[0]?.garmentType || "",
                measurements: updatedItems[0]?.measurements || {},
                totalAmount: String(total),
              });
            }}
            className="rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-700"
          >
            Remove Item
          </button>
        )}
      </div>

      <label className="mb-2 block font-medium">Garment Type</label>
      <select
        value={item.garmentType}
        onChange={(e) => {
          const updatedItems = orderForm.items.map((current, i) =>
            i === index
              ? {
                  ...current,
                  garmentType: e.target.value,
                  measurements: {},
                }
              : current
          );

          setOrderForm({
            ...orderForm,
            items: updatedItems,
            garmentType: updatedItems[0]?.garmentType || "",
            measurements: updatedItems[0]?.measurements || {},
          });
        }}
        className="w-full rounded-lg border border-purple-200 p-3"
      >
        <option value="">Select Garment</option>
        {Object.keys(garmentFields).map((garment) => (
          <option key={garment} value={garment}>
            {garment}
          </option>
        ))}
      </select>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block font-medium">Quantity</label>
          <input
            type="number"
            min="1"
            value={item.quantity}
            onChange={(e) => {
              const updatedItems = orderForm.items.map((current, i) =>
                i === index
                  ? { ...current, quantity: Number(e.target.value) }
                  : current
              );

              const total = updatedItems.reduce(
                (sum, current) =>
                  sum +
                  Number(current.quantity || 1) *
                    Number(current.unitPrice || 0),
                0
              );

              setOrderForm({
                ...orderForm,
                items: updatedItems,
                totalAmount: String(total),
              });
            }}
            className="w-full rounded-lg border border-purple-200 p-3"
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">Rate (₹)</label>
          <input
            type="number"
            min="0"
            value={item.unitPrice}
            onChange={(e) => {
              const updatedItems = orderForm.items.map((current, i) =>
                i === index
                  ? { ...current, unitPrice: e.target.value }
                  : current
              );
const total = updatedItems.reduce(
  (sum, current) =>
    sum +
    Number(current.quantity || 1) *
      Number(current.unitPrice || 0) +
    Number(current.liningCharge || 0) +
    Number(current.additionalItemsCharge || 0),
  0
);
              setOrderForm({
                ...orderForm,
                items: updatedItems,
                totalAmount: String(total),
              });
            }}
            placeholder="Enter rate"
            className="w-full rounded-lg border border-purple-200 p-3"
          />
        </div>
      </div>

      <p className="mt-3 text-right font-semibold text-purple-900">
  Item Total: ₹
  {(
    Number(item.quantity || 1) *
      Number(item.unitPrice || 0) +
    Number(item.liningCharge || 0) +
    Number(item.additionalItemsCharge || 0)
  ).toFixed(2)}
</p>

      {item.garmentType && (
        <div className="mt-6 border-t border-purple-200 pt-5">
          <h4 className="mb-4 font-semibold text-purple-900">
            {item.garmentType} Measurements ({orderForm.unit})
          </h4>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {garmentFields[item.garmentType]?.map((field) => (
              <div key={field.label}>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {field.label}
                </label>

                {field.options && field.label !== "Sleeves length" ? (
                  <select
                    value={item.measurements[field.label] || ""}
                    onChange={(e) => {
                      const updatedItems = orderForm.items.map(
                        (current, i) =>
                          i === index
                            ? {
                                ...current,
                                measurements: {
                                  ...current.measurements,
                                  [field.label]: e.target.value,
                                },
                              }
                            : current
                      );

                      setOrderForm({
                        ...orderForm,
                        items: updatedItems,
                        measurements:
                          index === 0
                            ? updatedItems[0].measurements
                            : orderForm.measurements,
                      });
                    }}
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
                    value={item.measurements[field.label] || ""}
                    onChange={(e) => {
                      const updatedItems = orderForm.items.map(
                        (current, i) =>
                          i === index
                            ? {
                                ...current,
                                measurements: {
                                  ...current.measurements,
                                  [field.label]: e.target.value,
                                },
                              }
                            : current
                      );

                      setOrderForm({
                        ...orderForm,
                        items: updatedItems,
                        measurements:
                          index === 0
                            ? updatedItems[0].measurements
                            : orderForm.measurements,
                      });
                    }}
                    placeholder={`Enter ${field.label}`}
                    className="w-full rounded-lg border border-purple-200 p-3"
                  />
                )}
              </div>
            ))}
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
  {["Dress", "Crop Tops", "Pant / Salwar", "Blouse", "Lehenga"].includes(
    item.garmentType
  ) && (
    <div>
      <label className="mb-2 block font-medium">Lining Charge (₹)</label>
      <input
        type="number"
        min="0"
        value={item.liningCharge ?? "0"}
     onChange={(e) => {
  const updatedItems = orderForm.items.map((current, i) =>
    i === index
      ? { ...current, liningCharge: e.target.value }
      : current
  );

  const total = updatedItems.reduce(
    (sum, current) =>
      sum +
      Number(current.quantity || 1) *
        Number(current.unitPrice || 0) +
      Number(current.liningCharge || 0) +
      Number(current.additionalItemsCharge || 0),
    0
  );

  setOrderForm({
    ...orderForm,
    items: updatedItems,
    totalAmount: String(total),
  });
}}
        placeholder="Enter Lining Charge"
        className="w-full rounded-lg border border-purple-200 p-3"
      />
    </div>
  )}

  <div>
    <label className="mb-2 block font-medium">
      Additional Items Charge (₹)
    </label>
    <input
      type="number"
      min="0"
      value={item.additionalItemsCharge ?? "0"}
    onChange={(e) => {
  const updatedItems = orderForm.items.map((current, i) =>
    i === index
      ? { ...current, additionalItemsCharge: e.target.value }
      : current
  );

  const total = updatedItems.reduce(
    (sum, current) =>
      sum +
      Number(current.quantity || 1) *
        Number(current.unitPrice || 0) +
      Number(current.liningCharge || 0) +
      Number(current.additionalItemsCharge || 0),
    0
  );

  setOrderForm({
    ...orderForm,
    items: updatedItems,
    totalAmount: String(total),
  });
}}
      placeholder="Enter Additional Items Charge"
      className="w-full rounded-lg border border-purple-200 p-3"
    />
  </div>
</div>
          </div>
        </div>
      )}

      <div className="mt-5">
        <label className="mb-2 block font-medium">
          Item Stitching Instructions
        </label>
        <textarea
          value={item.specialNotes}
          onChange={(e) => {
            const updatedItems = orderForm.items.map((current, i) =>
              i === index
                ? { ...current, specialNotes: e.target.value }
                : current
            );

            setOrderForm({
              ...orderForm,
              items: updatedItems,
            });
          }}
          rows={2}
          className="w-full rounded-lg border border-purple-200 p-3"
          placeholder="Instructions for this garment..."
        />
      </div>
    </div>
  ))}

<button
  type="button"
  onClick={() =>
    setOrderForm({
      ...orderForm,
      items: [
        ...orderForm.items,
        {
          garmentType: "",
          quantity: 1,
          unitPrice: "",
          liningCharge: "0",
          additionalItemsCharge: "0",
          measurements: {},
          specialNotes: "",
        },
      ],
    })
  }
  className="mt-5 rounded-lg border border-purple-600 px-5 py-3 font-semibold text-purple-700 hover:bg-purple-50"
>
  + Add Another Item
</button>

  {/* ORDER PAYMENT AND DELIVERY DETAILS */}
  <div className="mt-7 grid grid-cols-1 gap-5 border-t border-purple-100 pt-6 md:grid-cols-2">
    <div>
      <label className="mb-2 block font-medium">Total Amount (₹)</label>
      <input
        type="number"
        value={orderForm.totalAmount}
        readOnly
        className="w-full rounded-lg border border-purple-200 bg-purple-50 p-3"
      />
    </div>

    <div>
      <label className="mb-2 block font-medium">Advance Amount (₹)</label>
      <input
        type="number"
        min="0"
        value={orderForm.advanceAmount}
        onChange={(e) =>
          setOrderForm({ ...orderForm, advanceAmount: e.target.value })
        }
        className="w-full rounded-lg border border-purple-200 p-3"
        placeholder="Enter advance"
      />
    </div>

    <div>
      <label className="mb-2 block font-medium">Balance Amount (₹)</label>
      <input
        type="number"
        value={balanceAmount}
        readOnly
        className="w-full rounded-lg border border-purple-200 bg-purple-50 p-3"
      />
    </div>

    <div>
      <label className="mb-2 block font-medium">Payment Mode</label>
      <select
        value={orderForm.paymentMode}
        onChange={(e) =>
          setOrderForm({ ...orderForm, paymentMode: e.target.value })
        }
        className="w-full rounded-lg border border-purple-200 p-3"
      >
        <option value="Cash">Cash</option>
        <option value="UPI">UPI</option>
        <option value="GPay">GPay</option>
      </select>
    </div>

    <div>
      <label className="mb-2 block font-medium">Delivery Date</label>
      <input
        type="date"
        value={orderForm.deliveryDate}
        onChange={(e) =>
          setOrderForm({ ...orderForm, deliveryDate: e.target.value })
        }
        className="w-full rounded-lg border border-purple-200 p-3"
      />
    </div>

    <div>
      <label className="mb-2 block font-medium">Trial Date</label>
      <input
        type="date"
        value={orderForm.trialDate}
        onChange={(e) =>
          setOrderForm({ ...orderForm, trialDate: e.target.value })
        }
        className="w-full rounded-lg border border-purple-200 p-3"
      />
    </div>
  </div>

  <div className="mt-5">
    <label className="mb-2 block font-medium">
      Order Special Notes
    </label>
    <textarea
      value={orderForm.specialNotes}
      onChange={(e) =>
        setOrderForm({ ...orderForm, specialNotes: e.target.value })
      }
      rows={3}
      placeholder="Enter order-level instructions..."
      className="w-full rounded-lg border border-purple-200 p-3"
    />
  </div>

  {/* SAVE / UPDATE ORDER BUTTON */}
  <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-purple-100 pt-6">
    {editingOrderId !== null && (
      <button
        type="button"
        onClick={cancelOrderEdit}
        className="rounded-lg border border-gray-300 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-100"
      >
        Cancel Edit
      </button>
    )}

    <button
      type="button"
      onClick={editingOrderId !== null ? saveEditedOrder : saveOrder}
      className="rounded-lg bg-purple-700 px-8 py-3 font-semibold text-white hover:bg-purple-800"
    >
      {editingOrderId !== null ? "Save Changes" : "Save Order"}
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
    <div className="mt-3 space-y-4">
      {clientOrders.map((order) => {
        const orderItems =
          order.items && order.items.length > 0
            ? order.items
            : [
                {
                  garmentType: order.garmentType,
                  quantity: 1,
                  unitPrice: order.totalAmount,
                  measurements: order.measurements || {},
                  specialNotes: order.specialNotes || "",
                },
              ];

        return (
          <div
            key={order.id}
            className="rounded-lg bg-purple-50 p-4"
          >
            <p><strong>Order ID:</strong> {order.orderCode}</p>
            <p>
  <strong>Date:</strong>{" "}
  {order.orderDate
    ? String(order.orderDate).slice(0, 10).split("-").reverse().join("-")
    : ""}
</p>
            <p><strong>Amount:</strong> ₹{order.totalAmount}</p>
            <p><strong>Advance:</strong> ₹{order.advanceAmount}</p>
            <p><strong>Balance:</strong> ₹{order.balanceAmount}</p>
           <p>
  <strong>Delivery:</strong> {displayDate(order.deliveryDate)}
</p>
<p>
  <strong>Trial:</strong> {displayDate(order.trialDate)}
</p>
            <p><strong>Status:</strong> {order.status}</p>

            <div className="mt-4 space-y-3">
              <h3 className="font-semibold text-purple-900">
                Garment Details
              </h3>

              {orderItems.map((item, index) => (
                <div
                  key={item.id || index}
                  className="rounded-lg border border-purple-200 bg-white p-3"
                >
                  <p className="font-semibold text-purple-900">
                    {index + 1}. {item.garmentType}
                  </p>

                  <p className="text-sm text-gray-700">
                    Quantity: {item.quantity}
                  </p>

                  <p className="text-sm text-gray-700">
                    Rate: ₹{item.unitPrice}
                  </p>

                  <p className="text-sm font-semibold text-gray-800">
                    Item Total: ₹{item.quantity * item.unitPrice}
                  </p>

                  {item.specialNotes && (
                    <p className="mt-2 text-sm text-gray-700">
                      <strong>Stitching Notes:</strong> {item.specialNotes}
                    </p>
                  )}

                  <div className="mt-2">
                    <strong className="text-sm">Measurements:</strong>

                    <div className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {Object.entries(item.measurements || {})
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

            {order.specialNotes && (
              <p className="mt-3 text-sm text-gray-700">
                <strong>Order Notes:</strong> {order.specialNotes}
              </p>
            )}

            {/* EDIT BUTTON */}
            <div className="mt-4 border-t border-purple-200 pt-3">
              <button
                type="button"
                onClick={() => editExistingOrder(order)}
                className="rounded-lg bg-purple-700 px-5 py-2 text-sm font-semibold text-white hover:bg-purple-800"
              >
                ✎ Edit Garment & Measurements
              </button>
            </div>
          </div>
        );
      })}
    </div>
  )}
</div>
</div>
)}

       

        {/* CLIENTS */}
        {activePage === "Clients" && (
          <section className="w-full min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-5 md:p-7">
<div className="mb-6 flex flex-col gap-4">
  <button
  onClick={() => setActivePage("Dashboard")}
  className="mb-5 rounded-lg bg-purple-100 px-4 py-2 text-purple-800 hover:bg-purple-200"
>
  ← Back to Dashboard
</button>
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
  Client ID: {client.clientCode || "-"}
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
                     <td className="px-3 py-4 text-xs font-medium">
  {client.clientCode || "-"}
</td>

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
  <div>
    <div className="mb-5">
      <button
        onClick={() => setActivePage("Dashboard")}
        className="rounded-lg bg-purple-100 px-4 py-2 text-purple-800 transition hover:bg-purple-200"
      >
        ← Back to Dashboard
      </button>
    </div>

    <TasksStitching
      clients={clients}
      orders={orders}
      onUpdateStatus={async (orderId, status) => {
        const existingOrder = orders.find(
          (order) => order.id === orderId
        );

        if (!existingOrder?.dbId) {
          alert("Order database details not found.");
          return;
        }

        try {
          const {
            data: { user },
            error: authError,
          } = await supabase.auth.getUser();

          if (authError || !user) {
            throw new Error("Please login again.");
          }

          const { error } = await supabase
            .from("orders")
            .update({ status })
            .eq("id", existingOrder.dbId)
            .eq("user_id", user.id);

          if (error) throw error;

          setOrders((current) =>
            current.map((order) =>
              order.id === orderId
                ? { ...order, status }
                : order
            )
          );

          alert("Order status updated successfully!");
        } catch (error: any) {
          console.error("Status update failed:", error);
          alert(error?.message || "Unable to update status.");
        }
      }}
    />
  </div>
)}
{/* PAYMENTS */}
{activePage === "Payments" && (
  <div>
    <div className="mb-5">
      <button
        onClick={() => setActivePage("Dashboard")}
        className="rounded-lg bg-purple-100 px-4 py-2 text-purple-800 transition hover:bg-purple-200"
      >
        ← Back to Dashboard
      </button>
    </div>

    <Payments
      clients={clients}
      orders={orders}
    />
  </div>
)}
{/* DESIGN GALLERY */}
{activePage === "Design Gallery" && (
  <div>
    <div className="mb-5 flex justify-start">
      <button
        onClick={() => setActivePage("Dashboard")}
        className="rounded-lg bg-purple-100 px-4 py-2 text-purple-800 transition hover:bg-purple-200"
      >
        ← Back to Dashboard
      </button>
    </div>

    <DesignGallery clients={clients} orders={orders} />
  </div>
)}
{/* STITCHING GALLERY - CUSTOMER SHOWCASE */}
{activePage === "Stitching Gallery" && (
  <div>
    <div className="mb-5">
      <button
        onClick={() => setActivePage("Dashboard")}
        className="rounded-lg bg-purple-100 px-4 py-2 text-purple-800 transition hover:bg-purple-200"
      >
        ← Back to Dashboard
      </button>
    </div>

    <StitchingGallery mode="showcase" />
  </div>
)}

{/* SETTINGS - STITCHING GALLERY MANAGEMENT */}
{activePage === "Settings" && (
  <StitchingGallery mode="manage" />
)}
{/* INVOICE */}
{activePage === "Invoices" && (
  <div>
    <div className="mb-5">
      <button
        onClick={() => setActivePage("Dashboard")}
        className="rounded-lg bg-purple-100 px-4 py-2 text-purple-800 transition hover:bg-purple-200"
      >
        ← Back to Dashboard
      </button>
    </div>

    <Invoice clients={clients} orders={orders} />
  </div>
)}
{activePage === "Orders" && (
  <div>
    <div className="mb-5">
      <button
        onClick={() => setActivePage("Dashboard")}
        className="rounded-lg bg-purple-100 px-4 py-2 text-purple-800 transition hover:bg-purple-200"
      >
        ← Back to Dashboard
      </button>
    </div>

    <Orders clients={clients} orders={orders} />
  </div>
)}
{/* REPORTS */}
{activePage === "Reports" && (
  <div>
    <div className="mb-5">
      <button
        onClick={() => setActivePage("Dashboard")}
        className="rounded-lg bg-purple-100 px-4 py-2 text-purple-800 transition hover:bg-purple-200"
      >
        ← Back to Dashboard
      </button>
    </div>

    <Reports clients={clients} orders={orders} />
  </div>
)}   
{/* OTHER MODULES */}
{activePage !== "Dashboard" &&
  activePage !== "Clients" &&
  activePage !== "Client Details" &&
  activePage !== "Orders" &&
  activePage !== "Design Gallery" &&
  activePage !== "Stitching Gallery" &&
  activePage !== "Settings" &&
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