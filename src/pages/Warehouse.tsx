import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Box,
  Check,
  ClipboardList,
  Package,
  Plus,
  Radio,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { api } from "../api";
import { Dialog, ErrorMessage } from "../components/Common";
import Stats from "../components/Stats";
import { stamp } from "../format";
import type { Floor, Pallet } from "../types";
function LoadDialog({
  floor,
  initial,
  onClose,
  onSuccess,
}: {
  floor: Floor;
  initial?: string;
  onClose: () => void;
  onSuccess: (text: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const data = {
      number: String(form.get("number")).trim(),
      barcode: String(form.get("barcode")).trim(),
      product_name: String(form.get("product_name")).trim(),
      quantity: Number(form.get("quantity")),
      location: form.get("location"),
    };
    try {
      await api("/pallets/load/", {
        method: "POST",
        body: JSON.stringify(data),
      });
      onSuccess(`Pallet ${data.number} loaded into ${data.location}.`);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog title="Load a pallet" onClose={() => !busy && onClose()}>
      <p className="dialog-description">
        Enter pallet details. The shuttle will transfer it from A1 to your
        selected storage location.
      </p>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>
            Pallet number
            <input
              name="number"
              required
              maxLength={64}
              placeholder="e.g. PLT-0025"
            />
          </label>
          <label>
            Barcode
            <input
              name="barcode"
              required
              maxLength={128}
              placeholder="Scan or enter barcode"
            />
          </label>
        </div>
        <label>
          Product name
          <input
            name="product_name"
            required
            maxLength={120}
            placeholder="e.g. Sensor assemblies"
          />
        </label>
        <div className="form-grid">
          <label>
            Quantity
            <input
              name="quantity"
              type="number"
              min="1"
              max="1000000"
              step="1"
              required
              placeholder="Number of units"
            />
          </label>
          <label>
            Destination
            <select name="location" defaultValue={initial || ""} required>
              <option value="" disabled>
                Select a free location
              </option>
              {floor.locations
                .filter((x) => !x.is_transfer && !x.pallet)
                .map((x) => (
                  <option key={x.code} value={x.code}>
                    {x.code} · Free
                  </option>
                ))}
            </select>
          </label>
        </div>
        <div className="inline-note">
          <Truck size={18} /> Transfers complete immediately through A1.
        </div>
        <ErrorMessage error={error} />
        <div className="dialog-actions">
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="button primary" disabled={busy}>
            {busy ? "Loading…" : "Confirm load"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export default function FloorView({
  floor,
  canOperate,
  onChange,
  connectionError,
}: {
  floor: Floor;
  canOperate: boolean;
  onChange: (text: string) => void;
  connectionError: boolean;
}) {
  const [selected, setSelected] = useState("B1");
  const [loading, setLoading] = useState<string | null>(null);
  const [unloading, setUnloading] = useState<Pallet | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const location = floor.locations.find((x) => x.code === selected)!;
  const pallet = location.pallet;
  async function unload() {
    if (!unloading) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/locations/${unloading.location}/unload/`, {
        method: "POST",
        body: JSON.stringify({ pallet_id: unloading.id }),
      });
      onChange(`Pallet ${unloading.number} unloaded through A1.`);
      setUnloading(null);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">OPERATIONS / WAREHOUSE 01</div>
          <h1>Warehouse overview</h1>
          <p>
            Your floor, in focus. Monitor every location and manage pallet
            movement.
          </p>
        </div>
        {canOperate && (
          <button
            className="button primary"
            disabled={floor.free === 0 || connectionError}
            onClick={() => setLoading("")}
          >
            <Plus size={18} /> Load pallet
          </button>
        )}
      </div>
      <Stats floor={floor} />
      <div className="floor-layout">
        <section className="panel floor-panel">
          <div className="panel-heading">
            <div>
              <h2>Warehouse map</h2>
              <p>Choose a location to inspect its contents.</p>
            </div>
            <span className={`live-label ${connectionError ? "offline" : ""}`}>
              <Radio size={15} />
              {connectionError ? "Connection lost" : "Live · 2s refresh"}
            </span>
          </div>
          <div className="floor-grid-wrap">
            <div className="column-labels">
              <span />
              {"ABCDE".split("").map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
            <div className="floor-grid">
              {[1, 2, 3, 4, 5].map((row) => (
                <div className="floor-row" key={row}>
                  <span className="row-label">{row}</span>
                  {floor.locations
                    .filter((x) => Number(x.code[1]) === row)
                    .map((loc) => (
                      <button
                        key={loc.code}
                        className={`location ${loc.is_transfer ? "transfer" : loc.pallet ? "occupied" : "free"} ${selected === loc.code ? "selected" : ""}`}
                        onClick={() => setSelected(loc.code)}
                        aria-label={`${loc.code} ${loc.is_transfer ? "Transfer point" : loc.pallet ? "Occupied" : "Free"}`}
                        aria-pressed={selected === loc.code}
                      >
                        <span className="location-label">
                          {loc.code}
                          {selected === loc.code && <Check size={13} />}
                        </span>
                        {loc.is_transfer ? (
                          <ArrowDownToLine size={23} />
                        ) : loc.pallet ? (
                          <Package size={23} strokeWidth={1.5} />
                        ) : (
                          <Plus size={23} strokeWidth={1.3} />
                        )}
                        <span className="location-state">
                          {loc.is_transfer
                            ? "Transfer"
                            : loc.pallet
                              ? "Occupied"
                              : "Free"}
                        </span>
                      </button>
                    ))}
                </div>
              ))}
            </div>
          </div>
          <div className="map-bottom">
            <div className="legend">
              <span>
                <i className="free-key" />
                Free
              </span>
              <span>
                <i className="occupied-key" />
                Occupied
              </span>
              <span>
                <i className="transfer-key" />
                Transfer point
              </span>
            </div>
            <span>24 storage locations</span>
          </div>
        </section>
        <aside className="detail-stack">
          <section className="panel location-detail">
            <div className="panel-heading">
              <h2>Location details</h2>
              <ClipboardList size={18} />
            </div>
            <div
              className={`detail-location ${location.is_transfer ? "transfer-detail" : pallet ? "occupied-detail" : "free-detail"}`}
            >
              <div>
                <span className="eyebrow">SELECTED LOCATION</span>
                <strong>{selected}</strong>
              </div>
              <span className="badge">
                {location.is_transfer
                  ? "Transfer point"
                  : pallet
                    ? "Occupied"
                    : "Available"}
              </span>
            </div>
            {pallet ? (
              <>
                <div className="product-heading">
                  <span className="product-icon">
                    <Package size={22} />
                  </span>
                  <div>
                    <h3>{pallet.product_name}</h3>
                    <span>{pallet.number}</span>
                  </div>
                </div>
                <dl className="detail-list">
                  <div>
                    <dt>Barcode</dt>
                    <dd className="mono">{pallet.barcode}</dd>
                  </div>
                  <div>
                    <dt>Quantity</dt>
                    <dd>{pallet.quantity.toLocaleString()} units</dd>
                  </div>
                  <div>
                    <dt>Loaded at · IST</dt>
                    <dd>{stamp(pallet.loaded_at)}</dd>
                  </div>
                </dl>
                {canOperate && (
                  <button
                    className="button secondary full"
                    disabled={connectionError}
                    onClick={() => {
                      setError(null);
                      setUnloading({ ...pallet });
                    }}
                  >
                    <ArrowUpFromLine size={17} /> Unload pallet
                  </button>
                )}
              </>
            ) : (
              <div className="empty-detail">
                {location.is_transfer ? <Truck size={35} /> : <Box size={35} />}
                <h3>
                  {location.is_transfer
                    ? "The gateway to your floor"
                    : "Ready for the next pallet"}
                </h3>
                <p>
                  {location.is_transfer
                    ? "Pallets enter and leave through A1. This transfer point is never used for storage."
                    : "This location is empty and available for storage."}
                </p>
                {canOperate && !location.is_transfer && (
                  <button
                    className="button secondary full"
                    disabled={connectionError}
                    onClick={() => setLoading(selected)}
                  >
                    <Plus size={17} /> Load here
                  </button>
                )}
              </div>
            )}
          </section>
          <section className="tip-card">
            <ShieldCheck size={21} />
            <div>
              <strong>One location, one pallet</strong>
              <p>
                All movements are recorded. Stock updates are shared across
                active sessions.
              </p>
            </div>
          </section>
        </aside>
      </div>
      {loading !== null && (
        <LoadDialog
          floor={floor}
          initial={loading}
          onClose={() => setLoading(null)}
          onSuccess={onChange}
        />
      )}
      {unloading && (
        <Dialog
          title="Unload this pallet?"
          onClose={() => !busy && setUnloading(null)}
        >
          <p className="dialog-description">
            <strong>{unloading.number}</strong> ({unloading.product_name}) will
            leave <strong>{unloading.location}</strong> through A1 and be
            removed from warehouse stock.
          </p>
          <div className="inline-note">
            This action takes effect immediately. Its history is preserved.
          </div>
          <ErrorMessage error={error} />
          <div className="dialog-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setUnloading(null)}
            >
              Cancel
            </button>
            <button className="button danger" disabled={busy} onClick={unload}>
              {busy ? "Unloading…" : "Confirm unload"}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
