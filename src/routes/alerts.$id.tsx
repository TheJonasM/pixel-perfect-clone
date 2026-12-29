import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { faArrowLeft, faLocationDot, faClock, faPaw } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/Icon";
import { ALERTS, PIN_META, STATUS_STYLE, URGENCY_STYLE, type Status, type Urgency } from "@/lib/data";

const STATUS_LABEL: Record<Status, string> = {
  pending: "Pendiente",
  active: "Activa",
  reunited: "Reunida",
};
const URGENCY_LABEL: Record<Urgency, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  critical: "Crítica",
};

export const Route = createFileRoute("/alerts/$id")({
  loader: ({ params }) => {
    const pin = ALERTS.find((item) => item.id === params.id);
    if (!pin) throw notFound();
    return { pin };
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.pin.title ?? "Alerta"} — PawFinds` }],
  }),
  component: AlertDetails,
});

function AlertDetails() {
  const { pin } = Route.useLoaderData();
  return (
    <div>
      <Link to="/alerts" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <Icon icon={faArrowLeft} /> Volver a las alertas
      </Link>
      <article className="mx-auto mt-5 grid max-w-5xl overflow-hidden rounded-3xl border bg-card shadow-soft md:grid-cols-2">
        <div className="grid min-h-64 place-items-center bg-muted">
          {pin.photo ? (
            <img src={pin.photo} alt={pin.title} className="h-full max-h-[34rem] w-full object-cover" />
          ) : (
            <Icon icon={faPaw} className="text-5xl text-muted-foreground" />
          )}
        </div>
        <div className="p-6 lg:p-8">
          <div className="flex flex-wrap gap-2">
            <span className="glass rounded-full px-3 py-1 text-xs font-bold" style={{ color: PIN_META[pin.type].color }}>
              {PIN_META[pin.type].label}
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[pin.status]}`}>
              {STATUS_LABEL[pin.status]}
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight">{pin.title}</h1>
            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold uppercase ${URGENCY_STYLE[pin.urgency]}`}>
              {URGENCY_LABEL[pin.urgency]}
            </span>
          </div>
          <p className="mt-2 text-muted-foreground">{pin.description}</p>
          <div className="mt-5 space-y-2 text-sm text-muted-foreground">
            <p><Icon icon={faLocationDot} className="mr-2 text-coral" />{pin.subtitle} · {pin.distanceKm} km</p>
            <p><Icon icon={faClock} className="mr-2" />{pin.date}</p>
            <p>Publicado por {pin.authorName}</p>
          </div>
          <div id="contact" className="mt-7 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
            La coordinación de contactos estará disponible próximamente.
          </div>
          <Link to="/radar" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
            Ver en el radar
          </Link>
        </div>
      </article>
    </div>
  );
}
