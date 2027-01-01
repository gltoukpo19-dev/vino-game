"use client";

import { useEffect, useState } from "react";
import { api, ApiErr, btnDanger, btnGhost, btnPrimary, cardCls, inputCls, labelCls, Notice } from "./ui";

type GiftRow = { id: number; name: string; description: string; imageData: string | null; quantity: number };

const SUGGESTIONS = ["Bible", "Carnet de notes bibliques", "Stylo personnalisé VINO-ESVI", "Tee-shirt du ministère", "Mug personnalisé", "Casquette", "Porte-clés", "Sac personnalisé"];

/** Redimensionne une image (JPEG compressé) pour la stocker légèrement en base. */
function compressImage(file: File, max = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Lecture de l'image impossible."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Image non reconnue."));
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas indisponible."));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let q = 0.85;
        let url = canvas.toDataURL("image/jpeg", q);
        while (url.length > 390_000 && q > 0.4) {
          q -= 0.1;
          url = canvas.toDataURL("image/jpeg", q);
        }
        resolve(url);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function GiftCatalog() {
  const [gifts, setGifts] = useState<GiftRow[]>([]);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [imageData, setImageData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const r = await api<{ gifts: GiftRow[] }>("/api/admin/gifts");
      setGifts(r.gifts);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chargement impossible.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const open = (g: GiftRow | null) => {
    setError(null);
    setInfo(null);
    if (!g) {
      setEditing("new");
      setName("");
      setDescription("");
      setQuantity(1);
      setImageData(null);
    } else {
      setEditing(g.id);
      setName(g.name);
      setDescription(g.description);
      setQuantity(g.quantity);
      setImageData(g.imageData);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const body = { name, description, quantity, imageData };
      if (editing === "new") await api("/api/admin/gifts", { json: body });
      else if (typeof editing === "number") await api(`/api/admin/gifts/${editing}`, { method: "PUT", json: body });
      setInfo("Objet enregistré dans le catalogue.");
      setEditing(null);
      void load();
    } catch (e) {
      setError(e instanceof ApiErr ? e.message : "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (g: GiftRow) => {
    if (!window.confirm(`Retirer « ${g.name} » du catalogue ? (Les parties existantes conservent leur copie.)`)) return;
    await api(`/api/admin/gifts/${g.id}`, { method: "DELETE" }).catch(() => undefined);
    void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black">Objets à gagner</h1>
          <p className="text-base text-white/70">
            Catalogue réutilisable : photo, nom, description et quantité disponible. Chaque remise décrémente le stock sans doublon.
          </p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => open(null)}>
          ➕ Ajouter un objet
        </button>
      </div>

      {info ? <Notice kind="ok">{info}</Notice> : null}
      {error ? <Notice kind="error">{error}</Notice> : null}

      {editing !== null ? (
        <div className={`${cardCls} grid gap-6 md:grid-cols-[220px_1fr]`}>
          <div className="space-y-3">
            <div className="grid aspect-square place-items-center overflow-hidden rounded-2xl bg-black/30 ring-1 ring-white/15">
              {imageData ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageData} alt="Aperçu" className="h-full w-full object-cover" />
              ) : (
                <span className="text-6xl">🎁</span>
              )}
            </div>
            <label className={`${btnGhost} block cursor-pointer text-center`}>
              📷 Choisir une photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    setImageData(await compressImage(f));
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Image invalide.");
                  }
                }}
              />
            </label>
            {imageData ? (
              <button type="button" className="w-full text-sm text-white/70 underline" onClick={() => setImageData(null)}>
                Retirer la photo
              </button>
            ) : null}
          </div>
          <div className="space-y-4">
            <div>
              <label className={labelCls} htmlFor="gname">Nom de l&apos;objet</label>
              <input id="gname" className={inputCls} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} list="gift-suggestions" />
              <datalist id="gift-suggestions">
                {SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div>
              <label className={labelCls} htmlFor="gdesc">Description</label>
              <textarea id="gdesc" className={`${inputCls} min-h-[80px]`} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="max-w-xs">
              <label className={labelCls} htmlFor="gqty">Quantité disponible</label>
              <input id="gqty" type="number" min={0} max={999} className={inputCls} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy || name.trim().length < 2} onClick={save} className={btnPrimary}>
                {busy ? "Enregistrement…" : "Enregistrer"}
              </button>
              <button type="button" className={btnGhost} onClick={() => setEditing(null)}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {gifts.map((g) => (
          <article key={g.id} className="card-night flex flex-col overflow-hidden rounded-3xl">
            <div className="grid aspect-[4/3] place-items-center bg-black/30">
              {g.imageData ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={g.imageData} alt={g.name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-6xl">🎁</span>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
              <p className="font-display text-lg font-bold leading-tight">{g.name}</p>
              {g.description ? <p className="line-clamp-2 text-sm text-white/70">{g.description}</p> : null}
              <p className="text-sm font-semibold text-[#86efac]">Stock : {g.quantity}</p>
              <div className="mt-auto flex gap-2 pt-2">
                <button type="button" className={btnGhost} onClick={() => open(g)}>✏️ Modifier</button>
                <button type="button" className={btnDanger} onClick={() => remove(g)}>Supprimer</button>
              </div>
            </div>
          </article>
        ))}
        {gifts.length === 0 ? <p className="text-white/70">Aucun objet. Ajoute les souvenirs du ministère (Bible, stylo, mug…).</p> : null}
      </div>
    </div>
  );
}
