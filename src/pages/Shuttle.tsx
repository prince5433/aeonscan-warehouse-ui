import { useQuery } from "@tanstack/react-query";
import {
  BatteryFull,
  Boxes,
  CheckCircle2,
  CircleHelp,
  Radio,
} from "lucide-react";
import { api } from "../api";
import { ErrorMessage } from "../components/Common";
import type { Shuttle } from "../types";
export default function ShuttleView() {
  const query = useQuery({
    queryKey: ["shuttle"],
    queryFn: () => api<Shuttle>("/shuttle/"),
  });
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">EQUIPMENT / WAREHOUSE 01</div>
          <h1>Shuttle status</h1>
          <p>Your warehouse transfer shuttle, at a glance.</p>
        </div>
        <span className="period-chip">
          <Radio size={16} /> Database status
        </span>
      </div>
      <ErrorMessage error={query.error} />
      {query.data ? (
        <section className="panel shuttle-panel">
          <div className="shuttle-illustration">
            <div className="shuttle-track" />
            <div className="shuttle-machine">
              <Boxes size={64} strokeWidth={1} />
              <div className="shuttle-wheels">
                <i />
                <i />
              </div>
            </div>
            <span>WAREHOUSE SHUTTLE</span>
          </div>
          <div className="shuttle-info">
            <span className="eyebrow">CONNECTED EQUIPMENT</span>
            <h2>{query.data.identifier}</h2>
            <p>Transfers pallets between A1 and the 24 storage locations.</p>
            <div className="shuttle-metrics">
              <div>
                <span>Current status</span>
                <strong>
                  <CheckCircle2 size={19} />
                  {query.data.status}
                </strong>
              </div>
              <div>
                <span>Battery level</span>
                <strong>
                  <BatteryFull size={22} />
                  {query.data.battery}%
                </strong>
              </div>
            </div>
            <progress
              aria-label="Shuttle battery"
              value={query.data.battery}
              max={100}
            />
            <div className="inline-note">
              <CircleHelp size={17} /> Status and battery are stored values.
              Hardware telemetry and battery simulation are outside this
              assessment.
            </div>
          </div>
        </section>
      ) : (
        <p>Loading shuttle status…</p>
      )}
    </>
  );
}
