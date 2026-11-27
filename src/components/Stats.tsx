import { Box, Boxes, Grid2X2 } from "lucide-react";
import type { Floor } from "../types";
export default function Stats({ floor }: { floor: Floor }) {
  const items = [
    {
      label: "Storage capacity",
      value: 24,
      unit: "locations",
      icon: <Grid2X2 />,
      note: "5 × 5 floor · A1 excluded",
      cls: "",
    },
    {
      label: "Occupied locations",
      value: floor.occupied,
      unit: "pallets stored",
      icon: <Boxes />,
      note: `${Math.round((floor.occupied / 24) * 100)}% of total capacity`,
      cls: "occupied-stat",
    },
    {
      label: "Available locations",
      value: floor.free,
      unit: "ready to load",
      icon: <Box />,
      note: "One pallet per storage location",
      cls: "free-stat",
    },
  ];
  return (
    <div className="stats">
      {items.map((item) => (
        <section className={`stat-card ${item.cls}`} key={item.label}>
          <div className="stat-top">
            <span>{item.label}</span>
            <span className="stat-icon">{item.icon}</span>
          </div>
          <div className="stat-number">
            {item.value}
            <span>{item.unit}</span>
          </div>
          <div className="stat-note">{item.note}</div>
        </section>
      ))}
    </div>
  );
}
