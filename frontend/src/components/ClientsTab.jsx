import { useState } from "react";
import { UserPlus, Phone, CreditCard, Search, Mail, Users } from "lucide-react";
import { api } from "../services/apiClient";

function getInitials(name) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

export default function ClientsTab({ clients, onRefresh, notify }) {
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    identification: "",
    email: "",
    notes: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.createClient(form);
      setForm({ fullName: "", phone: "", identification: "", email: "", notes: "" });
      notify("Cliente añadido al directorio del negocio.", "success");
      await onRefresh();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const filteredClients = clients.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.fullName?.toLowerCase().includes(q) ||
      c.phone?.toLowerCase().includes(q) ||
      c.identification?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Formulario de Alta */}
      <div className="xl:col-span-4 bg-slate-900/70 backdrop-blur border border-slate-800/80 rounded-2xl p-6 h-fit shadow-xl">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-400">
            <UserPlus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Registrar Cliente</h2>
            <p className="text-xs text-slate-400">Ficha aislada en tu base de datos</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Nombre completo *</label>
            <input
              type="text"
              required
              placeholder="Ej. María Fernanda López"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Teléfono *</label>
              <input
                type="text"
                required
                placeholder="0991234567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Cédula / RUC</label>
              <input
                type="text"
                placeholder="1804567890"
                value={form.identification}
                onChange={(e) => setForm({ ...form, identification: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Correo electrónico</label>
            <input
              type="email"
              placeholder="cliente@correo.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Observaciones</label>
            <textarea
              placeholder="Preferencias, alergias o notas internas..."
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20 transition cursor-pointer"
          >
            {loading ? "Guardando ficha..." : "Guardar Cliente"}
          </button>
        </form>
      </div>

      {/* Tabla con Buscador */}
      <div className="xl:col-span-8 bg-slate-900/70 backdrop-blur border border-slate-800/80 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold text-white">Directorio de Clientes</h2>
            <p className="text-xs text-slate-400">{clients.length} clientes activos en tu empresa</p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar por nombre o cédula..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-[11px] uppercase tracking-wider bg-slate-950/70 text-slate-400 border-y border-slate-800">
              <tr>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Contacto</th>
                <th className="px-4 py-3">Identificación</th>
                <th className="px-4 py-3">Notas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredClients.map((c) => (
                <tr key={c.clientId} className="hover:bg-slate-800/30 transition">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500/25 to-violet-500/25 border border-indigo-500/30 flex items-center justify-center text-xs font-bold text-indigo-300 shrink-0">
                        {getInitials(c.fullName || "CL")}
                      </div>
                      <div>
                        <div className="font-semibold text-white">{c.fullName}</div>
                        {c.email && (
                          <div className="text-xs text-slate-400 flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {c.email}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-xs bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                      <Phone className="w-3 h-3 text-indigo-400" /> {c.phone}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-mono text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-slate-500" /> {c.identification || "N/A"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-400 max-w-xs truncate">
                    {c.notes || "—"}
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center">
                    <Users className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">No se encontraron clientes</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}