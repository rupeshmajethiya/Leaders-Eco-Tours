"use client";
import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  saveDestinationAction,
  saveItineraryAction,
  softDeleteDestinationAction,
  type ActionState
} from "@/app/admin/actions";

export type MediaOption = { id: string; alt: string; path: string; consent_confirmed: boolean };
export type DestEditModel = {
  id?: string;
  name: string;
  slug: string;
  state: string;
  region: string;
  summary: string;
  duration: string;
  best_season: string;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  seo_title: string;
  seo_description: string;
  cover_media_id: string | null;
  sort_order: number;
  status: "draft" | "published" | "archived";
};

export type DayModel = {
  day_number: number;
  title: string;
  summary: string;
  activitiesText: string;
  photo_media_id: string | null;
};

const initialState: ActionState = { ok: false, message: "" };

export function DestinationEditor({
  destination,
  itineraryTitle: initialItTitle,
  itineraryStatus: initialItStatus,
  days: initialDays,
  media
}: {
  destination: DestEditModel;
  itineraryTitle: string;
  itineraryStatus: "draft" | "published" | "archived";
  days: DayModel[];
  media: MediaOption[];
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(saveDestinationAction, initialState);
  const [coverMediaId, setCoverMediaId] = useState(destination.cover_media_id ?? "");
  const [itTitle, setItTitle] = useState(initialItTitle);
  const [itStatus, setItStatus] = useState<"draft" | "published" | "archived">(initialItStatus);
  const [days, setDays] = useState<DayModel[]>(initialDays);
  const [itMessage, setItMessage] = useState<ActionState | null>(null);
  const [itPending, startItTransition] = useTransition();
  const [delPending, startDelTransition] = useTransition();

  const updateDay = (idx: number, patch: Partial<DayModel>) => {
    setDays((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  };

  const moveDay = (idx: number, dir: -1 | 1) => {
    setDays((prev) => {
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next.map((d, i) => ({ ...d, day_number: i + 1 }));
    });
  };

  const handleSaveItinerary = () => {
    if (!destination.id) return;
    startItTransition(async () => {
      const res = await saveItineraryAction({
        destination_id: destination.id,
        title: itTitle || `${destination.name} itinerary`,
        status: itStatus,
        days: days.map((d, i) => ({
          day_number: i + 1,
          title: d.title,
          summary: d.summary,
          activities: d.activitiesText
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean),
          photo_media_id: d.photo_media_id || null
        }))
      });
      setItMessage(res);
      if (res.ok) router.refresh();
    });
  };

  const handleArchive = () => {
    if (!destination.id) return;
    if (!window.confirm(`Archive "${destination.name}"? It will be hidden from the public site.`)) return;
    startDelTransition(async () => {
      const res = await softDeleteDestinationAction(destination.id!);
      if (res.ok) router.push("/admin/destinations");
      else setItMessage(res);
    });
  };

  return (
    <div className="admin-stack">
      <div className="admin-sticky-bar">
        <div className="admin-sticky-info">
          <Link href="/admin/destinations" className="admin-link-btn">
            ← All destinations
          </Link>
          {destination.id && (
            <Link
              href={`/admin/preview/destinations/${destination.id}`}
              className="admin-link-btn"
              target="_blank"
            >
              Preview ↗
            </Link>
          )}
          {destination.id && destination.status === "published" && (
            <Link
              href={`/destinations/${destination.slug}`}
              className="admin-link-btn"
              target="_blank"
            >
              View live ↗
            </Link>
          )}
        </div>
        <div className="admin-toolbar-actions">
          <button type="submit" form="dest-details-form" className="button" disabled={pending}>
            {pending ? "Saving…" : "Save destination"}
          </button>
          {destination.id && (
            <button
              type="button"
              className="admin-danger-btn"
              onClick={handleArchive}
              disabled={delPending}
            >
              {delPending ? "Archiving…" : "Archive"}
            </button>
          )}
        </div>
      </div>

      <form id="dest-details-form" action={async (fd) => { await formAction(fd); router.refresh(); }} className="admin-panel" noValidate>
        <div className="admin-panel-head">
          <h2>{destination.id ? `Edit ${destination.name}` : "New destination camp"}</h2>
          <button type="submit" className="admin-mini-btn is-primary" disabled={pending}>
            {pending ? "Saving…" : "Save details"}
          </button>
        </div>
        {destination.id && <input type="hidden" name="id" value={destination.id} />}

        <div className="admin-form-grid">
          <label>
            Place name
            <input name="name" defaultValue={destination.name} required maxLength={120} />
          </label>
          <label>
            URL slug
            <input name="slug" defaultValue={destination.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="e.g. manali" />
          </label>
          <label>
            State
            <input name="state" defaultValue={destination.state} required maxLength={80} />
          </label>
          <label>
            Region
            <input name="region" defaultValue={destination.region} required maxLength={80} placeholder="Himalaya / Aravalli / Western Ghats" />
          </label>
          <label>
            Duration (optional)
            <input name="duration" defaultValue={destination.duration} maxLength={120} placeholder="Leave blank if not set" />
          </label>
          <label>
            Best season (optional)
            <input name="best_season" defaultValue={destination.best_season} maxLength={120} placeholder="Leave blank if not set" />
          </label>
          <label>
            Display order
            <input name="sort_order" type="number" min={0} defaultValue={destination.sort_order} />
          </label>
          <label>
            Status
            <select name="status" defaultValue={destination.status}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          <label className="admin-full">
            Cover photo
            <select
              name="cover_media_id"
              value={coverMediaId}
              onChange={(event) => setCoverMediaId(event.target.value)}
            >
              <option value="">No photo (show terrain placeholder)</option>
              {media.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.alt} {!m.consent_confirmed ? "(consent pending)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="admin-full">
            Camp overview
            <textarea name="summary" rows={4} defaultValue={destination.summary} placeholder="Plain text introduction for parents and schools." />
          </label>
          <label className="admin-full">
            Highlights (one per line)
            <textarea name="highlights" rows={3} defaultValue={destination.highlights.join("\n")} />
          </label>
          <label>
            What is included (one per line)
            <textarea name="inclusions" rows={3} defaultValue={destination.inclusions.join("\n")} />
          </label>
          <label>
            What is not included (one per line)
            <textarea name="exclusions" rows={3} defaultValue={destination.exclusions.join("\n")} />
          </label>
          <label>
            SEO title (optional)
            <input name="seo_title" defaultValue={destination.seo_title} maxLength={160} />
          </label>
          <label>
            SEO description (optional)
            <input name="seo_description" defaultValue={destination.seo_description} maxLength={320} />
          </label>
        </div>

        {state.message && (
          <p className={state.ok ? "admin-success" : "admin-error"} role="status">
            {state.message}
          </p>
        )}

        <div className="admin-form-actions">
          <button type="submit" className="button" disabled={pending}>
            {pending ? "Saving…" : "Save destination"}
          </button>
        </div>
      </form>

      {destination.id ? (
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Day-by-day itinerary</h2>
            <div className="admin-toolbar-actions">
              <button
                type="button"
                className="admin-link-btn"
                onClick={() =>
                  setDays((prev) => [
                    ...prev,
                    {
                      day_number: prev.length + 1,
                      title: "",
                      summary: "",
                      activitiesText: "",
                      photo_media_id: null
                    }
                  ])
                }
              >
                + Add day
              </button>
              <button
                type="button"
                className="admin-mini-btn is-primary"
                onClick={handleSaveItinerary}
                disabled={itPending}
              >
                {itPending ? "Saving…" : "Save itinerary"}
              </button>
            </div>
          </div>

          <div className="admin-form-grid">
            <label>
              Itinerary title
              <input
                value={itTitle}
                onChange={(e) => setItTitle(e.target.value)}
                placeholder={`${destination.name} camp itinerary`}
              />
            </label>
            <label>
              Itinerary status
              <select
                value={itStatus}
                onChange={(e) => setItStatus(e.target.value as "draft" | "published" | "archived")}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </div>

          {days.length === 0 ? (
            <p className="admin-muted">No days added yet. Public page shows “Detailed itinerary shared on enquiry”.</p>
          ) : (
            <div className="admin-days-list">
              {days.map((day, idx) => (
                <div key={idx} className="admin-day-card">
                  <div className="admin-day-head">
                    <strong>Day {idx + 1}</strong>
                    <div className="admin-day-btns">
                      <button type="button" className="admin-mini-btn" onClick={() => moveDay(idx, -1)} disabled={idx === 0}>
                        ↑
                      </button>
                      <button type="button" className="admin-mini-btn" onClick={() => moveDay(idx, 1)} disabled={idx === days.length - 1}>
                        ↓
                      </button>
                      <button
                        type="button"
                        className="admin-mini-btn is-danger"
                        onClick={() => setDays((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="admin-form-grid">
                    <label className="admin-full">
                      Day title
                      <input
                        value={day.title}
                        onChange={(e) => updateDay(idx, { title: e.target.value })}
                        placeholder="Day title"
                      />
                    </label>
                    <label className="admin-full">
                      Summary
                      <textarea
                        rows={2}
                        value={day.summary}
                        onChange={(e) => updateDay(idx, { summary: e.target.value })}
                      />
                    </label>
                    <label className="admin-full">
                      Activities (one per line)
                      <textarea
                        rows={3}
                        value={day.activitiesText}
                        onChange={(e) => updateDay(idx, { activitiesText: e.target.value })}
                      />
                    </label>
                    <label className="admin-full">
                      Day photo (optional)
                      <select
                        value={day.photo_media_id ?? ""}
                        onChange={(e) => updateDay(idx, { photo_media_id: e.target.value || null })}
                      >
                        <option value="">None</option>
                        {media.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.alt}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {itMessage && (
            <p className={itMessage.ok ? "admin-success" : "admin-error"} role="status">
              {itMessage.message}
            </p>
          )}

          <div className="admin-form-actions">
            <button
              type="button"
              className="button"
              onClick={handleSaveItinerary}
              disabled={itPending}
            >
              {itPending ? "Saving itinerary…" : "Save itinerary"}
            </button>
          </div>
        </section>
      ) : (
        <p className="admin-muted">Save this destination first to add its day-by-day itinerary.</p>
      )}
    </div>
  );
}
