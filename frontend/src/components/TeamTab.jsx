import { useState } from "react";
import { ShieldCheck, Send, UserCheck, Lock } from "lucide-react";
import { api } from "../services/apiClient";

export default function TeamTab({ tenantId, notify }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleInvite = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.inviteStaff({ email, name });
      notify(`Invitación enviada a ${res.staff.email} con rol STAFF.`, "success");
      setEmail("");
      setName("");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-slate-900/70 backdrop-blur border border-slate-800/80 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Invitar Colaborador</h2>
            <p className="text-xs text-slate-400">Aprovisionamiento automático vía Cognito Admin API</p>
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-5 leading-relaxed">
          El usuario invitado recibirá una contraseña temporal por correo y quedará vinculado exclusivamente al identificador de tu organización:{" "}
          <code className="px-1.5 py-0.5 rounded bg-slate-950 text-indigo-300 border border-slate-800">
            {tenantId}
          </code>
        </p>

        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Nombre completo</label>
            <input
              type="text"
              required
              placeholder="Ej. Carlos Andrade"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Correo electrónico</label>
            <input
              type="email"
              required
              placeholder="colaborador@empresa.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-600/20 flex items-center gap-2 transition cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {loading ? "Enviando acceso..." : "Enviar Invitación"}
          </button>
        </form>
      </div>

      {/* Matriz de Permisos RBAC */}
      <div className="bg-slate-900/70 backdrop-blur border border-slate-800/80 rounded-2xl p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white">Matriz de Control de Acceso (RBAC)</h3>
        <p className="text-xs text-slate-400">
          Los permisos se validan criptográficamente en el backend mediante los claims del token JWT.
        </p>

        <div className="space-y-3 pt-2">
          <div className="p-4 rounded-xl bg-slate-950/80 border border-indigo-500/30">
            <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1.5">
              <UserCheck className="w-4 h-4" /> Rol ADMIN (Propietario)
            </div>
            <p className="text-xs text-slate-300">
              Acceso total a agenda, clientes, facturación, métricas financieras e invitación de nuevos miembros al equipo.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider mb-1.5">
              <Lock className="w-4 h-4" /> Rol STAFF (Operativo)
            </div>
            <p className="text-xs text-slate-300">
              Puede gestionar clientes, agendar citas y emitir comprobantes dentro de su empresa, pero tiene bloqueada la gestión de usuarios.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}