"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

export type DailyPoint = {
  day: string;
  visits: number;
  taps: number;
  enquiries: number;
};

export type RankedItem = {
  label: string;
  count: number;
};

export function DashboardCharts({
  daily,
  topDestinations
}: {
  daily: DailyPoint[];
  topDestinations: RankedItem[];
}) {
  return (
    <div className="admin-charts-grid">
      <section className="admin-panel">
        <h2>Daily activity</h2>
        {daily.length === 0 ? (
          <p className="admin-muted">No events recorded in this date range yet.</p>
        ) : (
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d8e3dc" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#355044" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#355044" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="visits" name="Visits" fill="#1B4535" radius={[3, 3, 0, 0]} />
                <Bar dataKey="taps" name="WhatsApp + Call" fill="#105B61" radius={[3, 3, 0, 0]} />
                <Bar dataKey="enquiries" name="Enquiries" fill="#DD633C" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="admin-panel">
        <h2>Top destinations</h2>
        {topDestinations.length === 0 ? (
          <p className="admin-muted">No destination views recorded yet.</p>
        ) : (
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topDestinations}
                layout="vertical"
                margin={{ top: 8, right: 18, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#d8e3dc" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#355044" }} />
                <YAxis type="category" dataKey="label" width={100} tick={{ fontSize: 12, fill: "#1B4535" }} />
                <Tooltip />
                <Bar dataKey="count" name="Views" fill="#B4471F" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
