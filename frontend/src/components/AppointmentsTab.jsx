import { useState } from "react";
import {
  CalendarPlus,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar as CalendarIcon,
  Sparkles,
} from "lucide-react";
import { api } from "../services/apiClient";

export default function AppointmentsTab({ appointments, clients, onRefresh, notify }) {
  const today = new Date().toISOString().slice(0, 10);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [form, setForm] = useState({
    clientId: "",
    service: "",
    date: today,
    startTime: "09:00",
    endTime: "10:00",
    price: "25.00",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const selectedClient = clients.find((c) => c.clientId === form.clientId);
    if (!selectedClient) {
      notify("Selecciona un cliente válido antes de agendar.", "error");
      return;
    }

    setLoading(true);
    try {
      await api.createAppointment({
        ...form,
        clientName: selectedClient.fullName,
        price: parseFloat(form.price || 0),
      });
      setForm({ ...form, service: "" });
      notify("Cita agendada y verificada sin conflictos de horario.", "success");
      await onRefresh();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleStatus = async (sk, status) => {
    try {
      await api.updateAppointmentStatus(sk, status);
      notify(`Cita marcada como ${status.toLowerCase()}.`, "success");
      await onRefresh();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const filtered = appointments.filter((a) =>
    filterStatus === "ALL" ? true : a.status === filterStatus
  );

  const statusBadge = (status) => {
    if (status === "COMPLETADA") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Completada
        </span>
      );
    }
    if (status === "CANCELADA") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/25">
          <span className="w-1.5 h-1.5 rounded-full bg-red-400" /> Cancelada
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> Programada
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Formulario Lateral */}
      <div className="xl:col-span-4 bg-slate-900/70 backdrop-blur border border-slate-800/80 rounded-2xl p-6 h-fit shadow-xl">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-400">
            <CalendarPlus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Nueva Reserva</h2>
            <p className="text-xs text-slate-400">Control automático de disponibilidad</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Cliente *</label>
            <select
              required
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">Selecciona un cliente...</option>
              {clients.map((c) => (
                <option key={c.clientId} value={c.clientId}>
                  {c.fullName} · {c.phone}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Servicio / Motivo *</label>
            <input
              type="text"
              required
              placeholder="Ej. Consulta Especializada"
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Fecha *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Tarifa ($ USD)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Hora Inicio</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Hora Fin</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20 transition cursor-pointer"
          >
            {loading ? "Validando disponibilidad..." : "Confirmar Reserva"}
          </button>
        </form>
      </div>

      {/* Lista de Citas */}
      <div className="xl:col-span-8 bg-slate-900/70 backdrop-blur border border-slate-800/80 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold text-white">Cronograma de Citas</h2>
            <p className="text-xs text-slate-400">{filtered.length} registros mostrados</p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
            {[
              { id: "ALL", label: "Todas" },
              { id: "PROGRAMADA", label: "Programadas" },
              { id: "COMPLETADA", label: "Completadas" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  filterStatus === tab.id
                    ? "bg-indigo-600 text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filtered.map((appt) => (
            <div
              key={appt.appointmentId}
              className="group p-4 bg-slate-950/60 hover:bg-slate-900 border border-slate-800/90 hover:border-indigo-500/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition"
            >
              <div className="flex items-start gap-4">
                <div className="hidden sm:flex flex-col items-center justify-center w-14 h-14 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 shrink-0">
                  <span className="text-[10px] uppercase font-bold">
                    {appt.date?.slice(5)}
                  </span>
                  <span className="text-sm font-extrabold text-white">{appt.startTime}</span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-bold text-white text-sm">{appt.clientName}</span>
                    {statusBadge(appt.status)}
                  </div>
                  <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> {appt.service}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-slate-400 mt-1.5">
                    <span className="flex items-center gap-1">
                      <CalendarIcon className="w-3.5 h-3.5 text-slate-500" /> {appt.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-500" /> {appt.startTime} – {appt.endTime}
                    </span>
                    <span className="font-semibold text-emerald-400">
                      ${Number(appt.price).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {appt.status === "PROGRAMADA" && (
                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={() => handleStatus(appt.sk, "COMPLETADA")}
                    className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completar
                  </button>
                  <button
                    onClick={() => handleStatus(appt.sk, "CANCELADA")}
                    className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancelar
                  </button>
                </div>
              )}
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="text-center py-12 border border-dashed border-slate-800 rounded-xl">
              <CalendarIcon className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-400">Sin citas en esta vista</p>
              <p className="text-xs text-slate-500 mt-1">
                Registra una nueva reserva desde el formulario lateral.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}