
"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { supabase } from "@/lib/supabase";

type Client = {
  id: number;
  dbId?: string;
  clientCode?: string;
  name: string;
  phone: string;
  email: string;
  address: string;
};

type BoutiqueOrder = {
  id: number;
  dbId?: string;
  orderItemDbId?: string;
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

type PhotoRecord = {
  id: string;
  clientId: number;
  orderId: number;
  dbOrderId?: string;
  type: "Reference" | "Final";
  name: string;
  dataUrl?: string;
  imageUrl?: string;
  storagePath?: string;
  note: string;
  createdAt: string;
};

const DB_NAME = "krisha-design-gallery";
const STORE_NAME = "photos";
const BUCKET_NAME = "boutique-design-photos";

function openPhotoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAllPhotos(): Promise<PhotoRecord[]> {
  const db = await openPhotoDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => {
      resolve(request.result as PhotoRecord[]);
      db.close();
    };

    request.onerror = () => {
      reject(request.error);
      db.close();
    };
  });
}

async function savePhoto(photo: PhotoRecord): Promise<void> {
  const db = await openPhotoDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(photo);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

async function removePhoto(id: string): Promise<void> {
  const db = await openPhotoDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function deletePhotosForClient(clientId: number): Promise<void> {
  const db = await openPhotoDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.openCursor();

    request.onsuccess = () => {
      const cursor = request.result;

      if (cursor) {
        const photo = cursor.value as PhotoRecord;

        if (photo.clientId === clientId) {
          cursor.delete();
        }

        cursor.continue();
      }
    };

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

function formatDate(value: string) {
  if (!value) return "-";

  const parts = value.slice(0, 10).split("-");

  if (parts.length !== 3) return value;

  const [year, month, day] = parts;

  return `${day}/${month}/${year}`;
}

export default function DesignGallery({
  clients,
  orders,
}: {
  clients: Client[];
  orders: BoutiqueOrder[];
}) {
  const [photos, setPhotos] = useState<PhotoRecord[]>([]);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!selectedClientId && clients.length > 0) {
      setSelectedClientId(String(clients[0].id));
    }
  }, [clients, selectedClientId]);

  const clientOrders = useMemo(
    () =>
      orders.filter(
        (order) => String(order.clientId) === selectedClientId
      ),
    [orders, selectedClientId]
  );

  useEffect(() => {
    if (clientOrders.length === 0) {
      setSelectedOrderId("");
      return;
    }

    const currentExists = clientOrders.some(
      (order) => String(order.id) === selectedOrderId
    );

    if (!currentExists) {
      setSelectedOrderId(String(clientOrders[0].id));
    }
  }, [clientOrders, selectedOrderId]);

  const selectedOrder = clientOrders.find(
    (order) => String(order.id) === selectedOrderId
  );

  const selectedClient = clients.find(
    (client) => String(client.id) === selectedClientId
  );

  // Load photos for the selected order from Supabase.
  // Also retain older IndexedDB photos so existing uploads are not lost.
  useEffect(() => {
    let active = true;

    async function loadPhotos() {
      if (!selectedOrder || !selectedOrder.dbId) {
        setPhotos([]);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("Please login again.");

        const { data, error } = await supabase
          .from("design_photos")
          .select("*")
          .eq("user_id", user.id)
          .eq("order_id", selectedOrder.dbId)
          .order("uploaded_at", { ascending: false });

        if (error) throw error;

        const supabasePhotos: PhotoRecord[] = (data || []).map((photo) => {
          const { data: publicData } = supabase.storage
            .from(BUCKET_NAME)
            .getPublicUrl(photo.storage_path);

          return {
            id: photo.id,
            clientId: Number(selectedClientId),
            orderId: selectedOrder.id,
            dbOrderId: selectedOrder.dbId,
            type: photo.photo_type as "Reference" | "Final",
            name: photo.file_name,
            imageUrl: publicData.publicUrl,
            storagePath: photo.storage_path,
            note: photo.note || "",
            createdAt: photo.uploaded_at,
          };
        });

        const legacyPhotos = await getAllPhotos();

        const oldOrderPhotos = legacyPhotos.filter(
          (photo) =>
            String(photo.clientId) === selectedClientId &&
            String(photo.orderId) === selectedOrderId
        );

        if (active) {
          setPhotos([...supabasePhotos, ...oldOrderPhotos]);
        }
      } catch (error: any) {
        console.error("Design Gallery loading failed:", error);

        if (active) {
          try {
            const legacyPhotos = await getAllPhotos();

            setPhotos(
              legacyPhotos.filter(
                (photo) =>
                  String(photo.clientId) === selectedClientId &&
                  String(photo.orderId) === selectedOrderId
              )
            );
          } catch {
            setPhotos([]);
          }

          alert(
            error?.message || "Unable to load saved photos."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPhotos();

    return () => {
      active = false;
    };
  }, [selectedOrder?.dbId, selectedOrderId, selectedClientId]);

  const orderPhotos = photos.filter(
    (photo) =>
      String(photo.clientId) === selectedClientId &&
      String(photo.orderId) === selectedOrderId
  );

  const referencePhotos = orderPhotos.filter(
    (photo) => photo.type === "Reference"
  );

  const finalPhotos = orderPhotos.filter(
    (photo) => photo.type === "Final"
  );

  async function handleUpload(
    event: ChangeEvent<HTMLInputElement>,
    type: "Reference" | "Final"
  ) {
    const files = Array.from(event.target.files || []);

    if (!selectedClientId || !selectedOrderId || !selectedOrder) {
      alert("Please select a client and order first.");
      event.target.value = "";
      return;
    }

    if (!selectedOrder.dbId) {
      alert(
        "This order's Supabase database ID is missing. Please reload the page and select the order again."
      );
      event.target.value = "";
      return;
    }

    if (files.length === 0) return;

    const invalidFile = files.find(
      (file) =>
        !file.type.startsWith("image/") ||
        file.size > 8 * 1024 * 1024
    );

    if (invalidFile) {
      alert("Choose image files only. Maximum size is 8 MB per photo.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    const uploadedPaths: string[] = [];

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please login again.");

      const newPhotos: PhotoRecord[] = [];

      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

        const filePath =
          `${user.id}/${selectedOrder.dbId}/${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}-${safeName}`;

        // Upload actual image to Supabase Storage.
        const { error: uploadError } = await supabase.storage
          .from(BUCKET_NAME)
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type,
          });

        if (uploadError) throw uploadError;

        uploadedPaths.push(filePath);

        // Save image details in the design_photos table.
        const { data: savedPhoto, error: insertError } = await supabase
          .from("design_photos")
          .insert({
            user_id: user.id,
            order_id: selectedOrder.dbId,
            order_item_id: selectedOrder.orderItemDbId || null,
            photo_type: type,
            file_name: file.name,
            storage_path: filePath,
            note: "",
          })
          .select()
          .single();

        if (insertError) throw insertError;

        const { data: publicData } = supabase.storage
          .from(BUCKET_NAME)
          .getPublicUrl(filePath);

        newPhotos.push({
          id: savedPhoto.id,
          clientId: Number(selectedClientId),
          orderId: selectedOrder.id,
          dbOrderId: selectedOrder.dbId,
          type,
          name: savedPhoto.file_name,
          imageUrl: publicData.publicUrl,
          storagePath: savedPhoto.storage_path,
          note: savedPhoto.note || "",
          createdAt: savedPhoto.uploaded_at,
        });
      }

      setPhotos((current) => [...newPhotos, ...current]);

      alert(`${newPhotos.length} photo(s) uploaded successfully.`);
    } catch (error: any) {
      console.error("Photo upload failed:", error);

      // Remove uploaded files if saving their database records failed.
      if (uploadedPaths.length > 0) {
        await supabase.storage
          .from(BUCKET_NAME)
          .remove(uploadedPaths);
      }

      alert(
        error?.message ||
          "Photo upload failed. Please check Storage and database permissions."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function updateNote(id: string, note: string) {
    const photo = photos.find((item) => item.id === id);
    if (!photo) return;

    try {
      if (photo.storagePath) {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("Please login again.");

        const { error } = await supabase
          .from("design_photos")
          .update({ note })
          .eq("id", id)
          .eq("user_id", user.id);

        if (error) throw error;
      } else {
        // Keep support for older IndexedDB photos.
        await savePhoto({ ...photo, note });
      }

      setPhotos((current) =>
        current.map((item) =>
          item.id === id ? { ...item, note } : item
        )
      );
    } catch (error: any) {
      console.error("Photo note update failed:", error);
      alert(error?.message || "Unable to save photo notes.");
    }
  }

  async function deletePhoto(id: string) {
    if (!window.confirm("Delete this photo permanently?")) return;

    const photo = photos.find((item) => item.id === id);
    if (!photo) return;

    try {
      if (photo.storagePath) {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("Please login again.");

        const { error: deleteError } = await supabase
          .from("design_photos")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);

        if (deleteError) throw deleteError;

        const { error: storageError } = await supabase.storage
          .from(BUCKET_NAME)
          .remove([photo.storagePath]);

        if (storageError) {
          console.error("Storage file deletion failed:", storageError);
        }
      } else {
        await removePhoto(id);
      }

      setPhotos((current) =>
        current.filter((item) => item.id !== id)
      );
    } catch (error: any) {
      console.error("Photo deletion failed:", error);
      alert(error?.message || "Unable to delete photo.");
    }
  }

  function renderPhotoCard(photo: PhotoRecord) {
    return (
      <div
        key={photo.id}
        className="min-w-0 overflow-hidden rounded-xl border border-purple-100 bg-white shadow-sm"
      >
        <img
          src={photo.imageUrl || photo.dataUrl || ""}
          alt={photo.name}
          className="h-44 w-full bg-purple-50 object-cover sm:h-52"
        />

        <div className="space-y-3 p-3 sm:p-4">
          <p className="break-all text-sm font-semibold text-purple-950">
            {photo.name}
          </p>

          <textarea
            value={photo.note}
            onChange={(event) =>
              updateNote(photo.id, event.target.value)
            }
            rows={2}
            placeholder="Add photo description / notes..."
            className="w-full min-w-0 rounded-lg border border-purple-200 p-3 text-sm outline-none focus:border-purple-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-gray-500">
              {new Date(photo.createdAt).toLocaleDateString("en-IN")}
            </span>

            <button
              type="button"
              onClick={() => deletePhoto(photo.id)}
              className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="w-full min-w-0 space-y-5 sm:space-y-6">
      <div className="min-w-0 rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold text-purple-950 sm:text-2xl">
          Design Gallery
        </h2>

        <p className="mt-1 text-sm text-[#927E9D]">
          Manage client reference designs and final stitched photos.
        </p>

        <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold">
              Select Client
            </label>

            <select
              value={selectedClientId}
              onChange={(event) =>
                setSelectedClientId(event.target.value)
              }
              className="w-full min-w-0 rounded-lg border border-purple-200 p-3 text-sm"
            >
              <option value="">Select Client</option>

              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name} — ID: {client.clientCode || client.id}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold">
              Select Order
            </label>

            <select
              value={selectedOrderId}
              onChange={(event) =>
                setSelectedOrderId(event.target.value)
              }
              className="w-full min-w-0 rounded-lg border border-purple-200 p-3 text-sm"
              disabled={!selectedClientId || clientOrders.length === 0}
            >
              <option value="">Select Order</option>

              {clientOrders.map((order) => (
                <option key={order.id} value={order.id}>
                  Order #{order.orderCode || order.id} — {order.garmentType} — {formatDate(order.orderDate)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedOrder && (
          <div className="mt-5 grid grid-cols-1 gap-2 rounded-xl bg-purple-50 p-4 text-sm sm:grid-cols-2">
            <p>
              <strong>Client ID:</strong> {selectedClient?.clientCode || "-"}
            </p>
            <p>
              <strong>Order ID:</strong> {selectedOrder.orderCode || "-"}
            </p>
            <p>
              <strong>Garment:</strong> {selectedOrder.garmentType}
            </p>
            <p>
              <strong>Order Date:</strong> {formatDate(selectedOrder.orderDate)}
            </p>
          </div>
        )}
      </div>

      {!loading && clients.length === 0 && (
        <div className="rounded-xl bg-white p-5 text-center text-sm text-gray-500 sm:p-6">
          Add a client before using Design Gallery.
        </div>
      )}

      {selectedClientId && clientOrders.length === 0 && (
        <div className="rounded-xl bg-white p-5 text-center text-sm text-gray-500 sm:p-6">
          No orders found for this client. Create an order first.
        </div>
      )}

      {selectedOrder && (
        <>
          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2 xl:gap-6">
            <div className="min-w-0 rounded-2xl border border-purple-100 bg-white p-4 shadow-sm sm:p-5">
              <h3 className="text-lg font-bold text-purple-900">
                Client Reference Photos
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Upload the designs shared by the client.
              </p>

              <label className="mt-4 block cursor-pointer rounded-xl border-2 border-dashed border-purple-300 bg-purple-50 p-4 text-center transition hover:bg-purple-100 sm:p-5">
                <span className="break-words text-sm font-semibold text-purple-800 sm:text-base">
                  {uploading ? "Uploading..." : "+ Upload Reference Photos"}
                </span>

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  onChange={(event) => handleUpload(event, "Reference")}
                  className="hidden"
                />
              </label>

              <p className="mt-2 text-xs text-gray-500">
                Multiple images allowed. Maximum 8 MB per image.
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-purple-100 bg-white p-4 shadow-sm sm:p-5">
              <h3 className="text-lg font-bold text-purple-900">
                Final Stitched Photos
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Upload photos of the completed garment.
              </p>

              <label className="mt-4 block cursor-pointer rounded-xl border-2 border-dashed border-pink-300 bg-pink-50 p-4 text-center transition hover:bg-pink-100 sm:p-5">
                <span className="break-words text-sm font-semibold text-pink-800 sm:text-base">
                  {uploading ? "Uploading..." : "+ Upload Final Photos"}
                </span>

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  onChange={(event) => handleUpload(event, "Final")}
                  className="hidden"
                />
              </label>

              <p className="mt-2 text-xs text-gray-500">
                Multiple images allowed. Maximum 8 MB per image.
              </p>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-purple-100 bg-white p-4 shadow-sm sm:p-5">
            <h3 className="text-lg font-bold text-purple-950 sm:text-xl">
              Reference vs Final Comparison
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              View client designs and completed garments side by side.
            </p>

            <div className="mt-5 grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="min-w-0">
                <h4 className="mb-3 font-semibold text-purple-800">
                  Reference Photos ({referencePhotos.length})
                </h4>

                {referencePhotos.length === 0 ? (
                  <p className="rounded-lg bg-purple-50 p-4 text-sm text-gray-500">
                    No reference photos uploaded.
                  </p>
                ) : (
                  <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                    {referencePhotos.map(renderPhotoCard)}
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <h4 className="mb-3 font-semibold text-pink-800">
                  Final Photos ({finalPhotos.length})
                </h4>

                {finalPhotos.length === 0 ? (
                  <p className="rounded-lg bg-pink-50 p-4 text-sm text-gray-500">
                    No final photos uploaded.
                  </p>
                ) : (
                  <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                    {finalPhotos.map(renderPhotoCard)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {loading && (
        <p className="py-5 text-center text-sm text-gray-500">
          Loading saved photos...
        </p>
      )}
    </section>
  );
}
