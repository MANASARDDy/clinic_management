import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, ShieldCheck, X } from "lucide-react";
import { api } from "./api";

function futureDate(offset = 1) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function formattedDate(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatPrice(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function BookingDialog({ doctor, onClose, onBooked }) {
  const [date, setDate] = useState(futureDate());
  const [schedule, setSchedule] = useState({ status: "available", breaks: [], slots: [] });
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setTime("");
    setError("");
    setLoadingSlots(true);
    api.slots(doctor.id, date)
      .then((result) => {
        if (active) setSchedule(result);
      })
      .catch((reason) => {
        if (!active) return;
        setSchedule({ status: "available", breaks: [], slots: [] });
        setError(reason instanceof Error ? reason.message : "Could not load appointment times.");
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => { active = false; };
  }, [doctor.id, date]);

  async function submit(event) {
    event.preventDefault();
    if (!time) return;
    setBusy(true);
    setError("");
    try {
      const result = await api.book(doctor.id, date, time);
      await onBooked(result.appointment);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not book this appointment.");
      try {
        setSchedule(await api.slots(doctor.id, date));
      } catch {
        setSchedule({ status: "available", breaks: [], slots: [] });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="modal booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <button className="modal-close" aria-label="Close dialog" onClick={onClose}><X size={19} /></button>
        <div className="booking-doctor">
          <img src={doctor.photo} alt="" />
          <span>
            <span className="doctor-specialty">{doctor.specialty}</span>
            <strong>{doctor.name}</strong>
            <small>{doctor.qualifications}</small>
          </span>
        </div>
        <div className="eyebrow"><span className="eyebrow-dot" /> MAKE IT YOURS</div>
        <h2 id="booking-title">Choose your visit.</h2>
        <p className="modal-lead">Pick a day and time that works for you.</p>
        <form onSubmit={submit}>
          <label className="date-label">
            Appointment date
            <input
              type="date"
              min={futureDate(0)}
              max={futureDate(60)}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </label>
          {schedule.status === "leave" && (
            <p className="schedule-note schedule-note-leave">This doctor is on leave for the selected date.</p>
          )}
          {schedule.breaks.length > 0 && (
            <p className="schedule-note">
              Breaks: {schedule.breaks.map(({ start, end }) => `${start}–${end}`).join(", ")}
            </p>
          )}
          <div className="slot-label">
            Available times
            <span>{loadingSlots ? "Checking…" : schedule.slots.length ? `${schedule.slots.length} open` : ""}</span>
          </div>
          {schedule.slots.length ? (
            <div className="slot-grid">
              {schedule.slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={time === slot ? "slot-button chosen" : "slot-button"}
                  onClick={() => setTime(slot)}
                >
                  {slot}
                </button>
              ))}
            </div>
          ) : !loadingSlots && (
            <div className="no-slots">
              {schedule.status === "leave"
                ? "No appointments are available while the doctor is on leave."
                : "No times available for this day. Please choose another."}
            </div>
          )}
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <div className="booking-summary">
            <span><CalendarDays size={16} />{formattedDate(date)}{time ? ` · ${time}` : ""}</span>
            <strong>{formatPrice(doctor.fee)} <small>/ visit</small></strong>
          </div>
          <button className="button button-primary button-full" disabled={!time || busy} type="submit">
            {busy ? "Confirming…" : "Confirm appointment"} <ArrowRight size={16} />
          </button>
        </form>
        <p className="secure-note"><ShieldCheck size={14} /> Your appointment is reserved securely.</p>
      </section>
    </div>
  );
}
