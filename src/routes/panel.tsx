import { createFileRoute } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { faTriangleExclamation, faHouseCircleCheck, faHandHoldingHeart, faUsers } from "@fortawesome/free-solid-svg-icons";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";

export const Route = createFileRoute("/panel")({
  head: () => ({
    meta: [
      { title: "Panel — PawFinds" },
      { name: "description", content: "Resumen de alertas, reencuentros y actividad de rescate." },
      { property: "og:title", content: "Panel — PawFinds" },
      { property: "og:description", content: "Actividad de rescate de la comunidad." },
    ],
  }),
  component: Dashboard,
});

const KPIS = [
  { label: "Alertas activas", value: "4", delta: "+12%", icon: faTriangleExclamation, tone: "bg-coral/15 text-coral" },
  { label: "Mascotas reunidas", value: "1", delta: "+8%", icon: faHouseCircleCheck, tone: "bg-mint/15 text-mint" },
  { label: "Donaciones", value: "$48.2 mil", delta: "+21%", icon: faHandHoldingHeart, tone: "bg-violet/15 text-violet" },
  { label: "Comunidad", value: "3", delta: "+5%", icon: faUsers, tone: "bg-amber/20 text-amber" },
];
const days = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const activity = days.map((d, i) => ({ d, alertas: 40 + ((i * 17) % 30), reencuentros: 20 + ((i * 11) % 25) }));
const donations = days.map((d, i) => ({ d, v: 3 + ((i * 7) % 9) }));
const species = [
  { name: "Perros", v: 58, c: "var(--coral)" },
  { name: "Gatos", v: 32, c: "var(--violet)" },
  { name: "Otros", v: 10, c: "var(--mint)" },
];

function Panel({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl border bg-card p-5 shadow-soft ${className}`}>
      <h3 className="text-sm font-bold">{title}</h3>
      <div className="mt-4 h-56">{children}</div>
    </div>
  );
}

function Dashboard() {
  return (
    <AppShell>
      <h1 className="text-3xl font-extrabold tracking-tight">Buenas noches, Yonatan</h1>
      <p className="text-muted-foreground">Así va la actividad de rescate de tu comunidad.</p>
      <div className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {KPIS.map((k) => (
          <div key={k.label} className="lift rounded-3xl border bg-card p-5 shadow-soft">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${k.tone}`}><Icon icon={k.icon} /></span>
            <div className="mt-4 text-3xl font-extrabold tracking-tight">{k.value}</div>
            <div className="mt-1 flex justify-between text-sm text-muted-foreground"><span>{k.label}</span><span className="font-semibold text-mint">{k.delta}</span></div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Actividad en el mapa — esta semana" className="lg:col-span-2">
          <ResponsiveContainer>
            <AreaChart data={activity}>
              <defs>
                <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--coral)" stopOpacity={0.4} /><stop offset="1" stopColor="var(--coral)" stopOpacity={0} /></linearGradient>
                <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--violet)" stopOpacity={0.4} /><stop offset="1" stopColor="var(--violet)" stopOpacity={0} /></linearGradient>
              </defs>
              <XAxis dataKey="d" axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} />
              <Area type="monotone" dataKey="alertas" stroke="var(--coral)" strokeWidth={2.5} fill="url(#ga)" />
              <Area type="monotone" dataKey="reencuentros" stroke="var(--violet)" strokeWidth={2.5} fill="url(#gb)" />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Alertas por especie">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={species} dataKey="v" innerRadius={60} outerRadius={88} paddingAngle={4} stroke="none">
                {species.map((s) => <Cell key={s.name} fill={s.c} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Donaciones (miles de pesos)" className="lg:col-span-3">
          <ResponsiveContainer>
            <BarChart data={donations}>
              <XAxis dataKey="d" axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} />
              <Bar dataKey="v" radius={[10, 10, 10, 10]} fill="var(--mint)" />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </AppShell>
  );
}
