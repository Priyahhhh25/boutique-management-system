
"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { supabase } from "@/lib/supabase";

type GalleryPhoto = {
  id: string;
  user_id: string;
  category: string;
  title: string | null;
  description: string | null;
  storage_path: string;
  created_at: string;
};

type Props = {
  mode: "showcase" | "manage";
};

const BUCKET = "boutique-stitching-gallery";

const categories = [
  "Dress",
  "Pre Pleating Saree",
  "Ready to Wear Saree",
  "Saree Kuchu",
  "Saree Fall",
  "Crop Tops",
  "Pant / Salwar",
  "Blouse",
  "Lehenga",
   "Bow",
  "Scrunchies",
];

export default function StitchingGallery({ mode }: Props) {
  const [selectedCategory, setSelectedCategory] = useState("Blouse");
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  async function loadPhotos() {
    setLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please login again.");
      }

      const { data, error } = await supabase
        .from("stitching_gallery")
        .select("*")
        .eq("user_id", user.id)
        .eq("category", selectedCategory)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setPhotos((data || []) as GalleryPhoto[]);
    } catch (error: any) {
      console.error("Stitching gallery loading failed:", error);
      alert(error?.message || "Unable to load gallery photos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPhotos();
  }, [selectedCategory]);

  async function uploadPhotos(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    setUploading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please login again.");
      }

      for (const file of files) {
        if (!file.type.startsWith("image/")) {
          throw new Error(`${file.name} is not an image.`);
        }

        const extension =
          file.name.split(".").pop()?.toLowerCase() || "jpg";

        const filePath = `${user.id}/${selectedCategory}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { error: insertError } = await supabase
          .from("stitching_gallery")
          .insert({
            user_id: user.id,
            category: selectedCategory,
            title: file.name.replace(/\.[^/.]+$/, ""),
            description: "",
            storage_path: filePath,
          });

        if (insertError) {
          await supabase.storage.from(BUCKET).remove([filePath]);
          throw insertError;
        }
      }

      alert("Photos uploaded successfully!");
      await loadPhotos();
    } catch (error: any) {
      console.error("Gallery upload failed:", error);
      alert(error?.message || "Unable to upload photos.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function deletePhoto(photo: GalleryPhoto) {
    if (!window.confirm("Are you sure you want to delete this photo?")) {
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

      const { error: deleteError } = await supabase
        .from("stitching_gallery")
        .delete()
        .eq("id", photo.id)
        .eq("user_id", user.id);

      if (deleteError) throw deleteError;

      const { error: storageError } = await supabase.storage
        .from(BUCKET)
        .remove([photo.storage_path]);

      if (storageError) {
        console.error("Storage photo deletion failed:", storageError);
        alert("Photo record deleted, but its storage file could not be removed.");
      } else {
        alert("Photo deleted successfully!");
      }

      await loadPhotos();
    } catch (error: any) {
      console.error("Gallery deletion failed:", error);
      alert(error?.message || "Unable to delete photo.");
    }
  }

  function getPhotoUrl(path: string) {
    const { data } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(path);

    return data.publicUrl;
  }

  return (
    <section className="w-full min-w-0 space-y-5 sm:space-y-6">
      <div className="rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-6 lg:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#30203D] sm:text-2xl">
              {mode === "manage"
                ? "Stitching Gallery Management"
                : "Stitching Gallery"}
            </h2>

            <p className="mt-1 text-sm text-[#927E9D]">
              {mode === "manage"
                ? "Manage your boutique stitching sample collections."
                : "Explore our boutique stitching designs and collections."}
            </p>
          </div>

          {mode === "manage" && (
            <label
              className={`inline-flex w-fit cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-[#704080] to-[#A64EAD] px-5 py-3 text-sm font-semibold text-white ${
                uploading ? "pointer-events-none opacity-60" : ""
              }`}
            >
              {uploading ? "Uploading..." : "+ Upload Photos"}

              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploading}
                onChange={uploadPhotos}
                className="hidden"
              />
            </label>
          )}
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                selectedCategory === category
                  ? "bg-gradient-to-r from-[#704080] to-[#A64EAD] text-white shadow-sm"
                  : "border border-[#E9DCEC] bg-[#FBF8FC] text-[#60466D] hover:bg-[#F1E5F4]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#EDE3EF] bg-white p-4 shadow-sm sm:p-6 lg:p-7">
        <div className="mb-5">
          <h3 className="text-lg font-bold text-[#49305A] sm:text-xl">
            {selectedCategory}
          </h3>

          <p className="text-sm text-[#927E9D]">
            {photos.length} sample photo{photos.length === 1 ? "" : "s"}
          </p>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-[#927E9D]">
            Loading gallery photos...
          </p>
        ) : photos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DCCCE2] bg-[#FCFAFD] py-14 text-center">
            <p className="text-4xl">📸</p>

            <p className="mt-3 font-semibold text-[#49305A]">
              No photos in this category yet.
            </p>

            {mode === "manage" && (
              <p className="mt-1 text-sm text-[#927E9D]">
                Upload stitching sample photos using the button above.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="min-w-0 overflow-hidden rounded-xl border border-[#EDE3EF] bg-white shadow-sm"
              >
                <div className="flex w-full items-center justify-center bg-[#FAF8FB]">
                  <img
                    src={getPhotoUrl(photo.storage_path)}
                    alt={`${selectedCategory} stitching sample`}
                    loading="lazy"
                    decoding="async"
                    className="block h-auto max-h-[480px] w-full object-contain"
                  />
                </div>

                {mode === "manage" && (
                  <div className="border-t border-[#EDE3EF] p-3">
                    <button
                      type="button"
                      onClick={() => deletePhoto(photo)}
                      className="w-full rounded-lg bg-[#FCE1E8] px-3 py-2.5 text-sm font-semibold text-[#A13F67] transition hover:bg-[#F8CEDA]"
                    >
                      Delete Photo
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
