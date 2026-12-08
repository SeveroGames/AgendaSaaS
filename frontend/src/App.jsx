import { useEffect, useState } from "react";
import {
  Building2,
  Calendar,
  Users,
  Receipt,
  Shield,
  LogOut,
  RefreshCw,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Menu,
  X,
} from "lucide-react";
import { getCurrentSession, signOutUser } from "./services/cognitoAuth";
import { api } from "./services/apiClient";
import AuthView from "./components/AuthView";
import AppointmentsTab from "./components/AppointmentsTab";
import ClientsTab from "./components/ClientsTab";
import InvoicesTab from "./components/InvoicesTab";
import TeamTab from "./components/TeamTab";

export default function App() {
  const [session, setSession] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState("appointments");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [clients, setClients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadWorkspaceData = async () => {
    setLoadingData(true);
    try {
      const [clientsRes, apptsRes, invRes] = await Promise.all([
        api.getClients(),
        api.getAppointments(),
        api.getInvoices(),
      ]);
      setClients(clientsRes.clients || []);
      setAppointments(apptsRes.appointments || []);
      setInvoices(invRes.invoices || []);
    } catch (err) {
      notify(err.message || "Error sincronizando con AWS.", "error");
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    getCurrentSession().then((sess) => {
      setSession(sess);
      setCheckingAuth(false);
      if (sess) loadWorkspaceData();
    });
  }, []);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#090d16] flex flex-col items-center justify-center gap-3 text-slate-400">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-medium">Verificando identidad JWT...</span>
      </div>
    );
  }

  if (!session) {
    return (
      <AuthView
        onAuthenticated={(sess) => {
          setSession(sess);
          loadWorkspaceData();
        }}
      />
    );
  }

  const totalPaid = invoices
    .filter((i) => i.status === "PAGADO")
    .reduce((acc, i) => acc + Number(i.total || 0), 0);

  const pendingAmount = invoices
    .filter((i) => i.status === "PENDIENTE")
    .reduce((acc, i) => acc + Number(i.total || 0), 0);

  const activeAppts = appointments.filter((a) => a.status === "PROGRAMADA").length;

  const navItems = [
    { id: "appointments", label: "Agenda de Citas", icon: Calendar, badge: activeAppts },
    { id: "clients", label: "Clientes", icon: Users, badge: clients.length },
    { id: "invoices", label: "Facturación", icon: Receipt, badge: invoices.length },
    ...(session.role === "ADMIN"
      ? [{ id: "team", label: "Equipo y Roles", icon: Shield }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-200 flex">
      {/* Notificación Toast Flotante */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-xl text-xs font-medium transition-all ${
            toast.type === "error"
              ? "bg-red-950/90 border-red-500/40 text-red-200"
              : "bg-emerald-950/90 border-emerald-500/40 text-emerald-200"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-900/60 border-r border-slate-800/80 p-5 justify-between shrink-0">
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-white text-base tracking-tight">AgendaSaaS</h1>
              <span className="text-[11px] text-indigo-400 font-medium">Enterprise Cloud</span>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-indigo-600/20 to-violet-600/10 text-white border border-indigo-500/30 shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? "text-indigo-400" : "text-slate-500"}`} />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full ${
                        active
                          ? "bg-indigo-500/20 text-indigo-300"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tarjeta de Perfil y Tenant */}
        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {session.role}
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                ID: {session.tenantId?.slice(0, 8)}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-300 truncate mt-2">{session.email}</p>
          </div>

          <button
            onClick={() => {
              signOutUser();
              setSession(null);
            }}
            className="w-full py-2 px-3 bg-slate-900 hover:bg-red-500/15 hover:text-red-400 border border-slate-800 hover:border-red-500/30 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Menú Móvil Desplegable */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/95 p-6 flex flex-col justify-between lg:hidden">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white text-lg">AgendaSaaS Cloud</span>
              <button onClick={() => setMobileMenuOpen(false)} className="p-2 text-slate-400">
                <X className="w-6 h-6" />
              </button>
            </div>
            <nav className="space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${
                      activeTab === item.id
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-900 text-slate-300"
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
          <button
            onClick={() => {
              signOutUser();
              setSession(null);
            }}
            className="w-full py-3 bg-red-500/20 text-red-300 rounded-xl text-sm font-semibold"
          >
            Cerrar Sesión
          </button>
        </div>
      )}

      {/* Contenido Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/40 backdrop-blur px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-slate-800 text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-sm sm:text-base font-bold text-white">
              {navItems.find((i) => i.id === activeTab)?.label}
            </h2>
          </div>

          <button
            onClick={loadWorkspaceData}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${loadingData ? "animate-spin" : ""}`} />
            <span>Sincronizar</span>
          </button>
        </header>

        <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* Tarjetas KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/70 border border-slate-800/80 p-5 rounded-2xl relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Citas Pendientes</span>
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-white mt-2">{activeAppts}</p>
              <p className="text-[11px] text-slate-500 mt-1">En agenda activa</p>
            </div>

            <div className="bg-slate-900/70 border border-slate-800/80 p-5 rounded-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Clientes Totales</span>
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-white mt-2">{clients.length}</p>
              <p className="text-[11px] text-slate-500 mt-1">Directorio verificado</p>
            </div>

            <div className="bg-slate-900/70 border border-slate-800/80 p-5 rounded-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Ingresos Cobrados</span>
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-emerald-400 mt-2">
                ${totalPaid.toFixed(2)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Comprobantes liquidados</p>
            </div>

            <div className="bg-slate-900/70 border border-slate-800/80 p-5 rounded-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Por Cobrar</span>
                <div className="p-2 rounded-lg bg-violet-500/10 text-violet-400">
                  <Receipt className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-white mt-2">
                ${pendingAmount.toFixed(2)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Saldo pendiente</p>
            </div>
          </div>

          {/* Vista Activa */}
          {activeTab === "appointments" && (
            <AppointmentsTab
              appointments={appointments}
              clients={clients}
              onRefresh={loadWorkspaceData}
              notify={notify}
            />
          )}
          {activeTab === "clients" && (
            <ClientsTab clients={clients} onRefresh={loadWorkspaceData} notify={notify} />
          )}
          {activeTab === "invoices" && (
            <InvoicesTab
              invoices={invoices}
              clients={clients}
              onRefresh={loadWorkspaceData}
              notify={notify}
            />
          )}
          {activeTab === "team" && session.role === "ADMIN" && (
            <TeamTab tenantId={session.tenantId} notify={notify} />
          )}
        </main>
      </div>
    </div>
  );
}