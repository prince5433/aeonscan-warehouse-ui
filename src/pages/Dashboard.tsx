import { useQuery } from "@tanstack/react-query";
import { Activity, CircleHelp, Search } from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api";
import { ErrorMessage } from "../components/Common";
import Stats from "../components/Stats";
import { stamp, titleCase } from "../format";
import type { Dashboard, Floor, Pallet } from "../types";
function PalletTable({ pallets }: { pallets: Pallet[] }) {
  const [search, setSearch] = useState("");
  const filtered = pallets.filter((p) =>
    `${p.number} ${p.barcode} ${p.product_name} ${p.location}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <section className="panel">
      <div className="panel-heading table-heading">
        <div>
          <h2>
            Pallet inventory{" "}
            <span className="count-badge">{pallets.length}</span>
          </h2>
          <p>Inspect current stock and placement.</p>
        </div>
        <label className="search-box">
          <Search size={17} />
          <input
            aria-label="Search pallets"
            placeholder="Search pallets…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Pallet / barcode</th>
              <th>Product</th>
              <th>Location</th>
              <th>Quantity</th>
              <th>Loaded · IST</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.number}</strong>
                  <small className="mono">{p.barcode}</small>
                </td>
                <td>{p.product_name}</td>
                <td>
                  <span className="slot-badge">{p.location}</span>
                </td>
                <td>{p.quantity.toLocaleString()}</td>
                <td>{stamp(p.loaded_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <p className="empty-table">No pallets match this view.</p>
        )}
      </div>
    </section>
  );
}

export default function DashboardView({ floor }: { floor: Floor }) {
  const query = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<Dashboard>("/dashboard/"),
  });
  if (!query.data)
    return (
      <>
        <h1>Audit dashboard</h1>
        <ErrorMessage error={query.error} />
        <p>Loading warehouse insights…</p>
      </>
    );
  const data = query.data;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">INSIGHTS / WAREHOUSE 01</div>
          <h1>Audit dashboard</h1>
          <p>A complete picture of your capacity, inventory and movement.</p>
        </div>
        <span className="period-chip">
          <Activity size={16} /> Last 7 days · IST
        </span>
      </div>
      <ErrorMessage error={query.error} />
      <Stats floor={floor} />
      <section className="panel chart-panel">
        <div className="panel-heading">
          <div>
            <h2>Capacity over time</h2>
            <p>End-of-day storage occupancy. Today reflects live stock.</p>
          </div>
          <div className="legend">
            <span>
              <i className="chart-occupied-key" />
              Occupied
            </span>
            <span>
              <i className="chart-free-key" />
              Free
            </span>
          </div>
        </div>
        <div
          className="chart"
          role="img"
          aria-label={`Seven-day warehouse capacity chart. ${data.history.map((d) => `${d.date}: ${d.occupied} occupied, ${d.free} free`).join("; ")}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.history}
              margin={{ top: 15, right: 16, left: -24, bottom: 0 }}
            >
              <defs>
                <linearGradient id="occupiedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2f725a" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#2f725a" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 5"
                vertical={false}
                stroke="#e5ebe7"
              />
              <XAxis
                dataKey="date"
                tickFormatter={(d) =>
                  new Date(`${d}T00:00:00+05:30`).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    timeZone: "Asia/Kolkata",
                  })
                }
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "#6b7b73" }}
              />
              <YAxis
                domain={[0, 24]}
                ticks={[0, 6, 12, 18, 24]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "#6b7b73" }}
              />
              <Tooltip
                labelFormatter={(label) => `${label} · IST`}
                contentStyle={{ borderRadius: 12, borderColor: "#e2e9e4" }}
              />
              <Area
                isAnimationActive={false}
                type="linear"
                dataKey="occupied"
                name="Occupied"
                stroke="#2f725a"
                fill="url(#occupiedFill)"
                strokeWidth={2.5}
              />
              <Area
                isAnimationActive={false}
                type="linear"
                dataKey="free"
                name="Free"
                stroke="#9aa87a"
                fill="transparent"
                strokeWidth={2}
                strokeDasharray="5 4"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-foot">
          <CircleHelp size={15} />
          <span>
            Seeded historical days are synthetic examples; recorded days use the
            final stock state of that IST day. Missing days carry forward the
            last known count.
          </span>
        </div>
      </section>
      <PalletTable pallets={data.pallets} />
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Recent movements</h2>
            <p>Latest 30 recorded operations.</p>
          </div>
          <Activity size={19} />
        </div>
        {data.operations.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Movement</th>
                  <th>Pallet</th>
                  <th>Location</th>
                  <th>Operator</th>
                  <th>Time · IST</th>
                </tr>
              </thead>
              <tbody>
                {data.operations.map((op) => (
                  <tr key={op.id}>
                    <td>
                      <span
                        className={`badge ${op.kind === "load" ? "green-badge" : "neutral-badge"}`}
                      >
                        {titleCase(op.kind)}
                      </span>
                    </td>
                    <td>{op.pallet_number}</td>
                    <td>{op.location}</td>
                    <td>{op.actor}</td>
                    <td>{stamp(op.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-table">
            No movements yet. New loads and unloads will appear here.
          </div>
        )}
      </section>
    </>
  );
}
