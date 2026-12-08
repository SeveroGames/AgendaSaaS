import { useState } from "react";
import {
  Building2,
  Lock,
  Mail,
  KeyRound,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Layers,
  CheckCircle2,
} from "lucide-react";
import {
  signInUser,
  signUpTenant,
  confirmSignUp,
  completeNewPassword,
} from "../services/cognitoAuth";

export default function AuthView({ onAuthenticated }) {
  const [mode, setMode] = useState("login"); // 'login' | 'signup' | 'confirm' | 'new_password'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const session = await signInUser(email.trim(), password);
      onAuthenticated(session);
    } catch (err) {
      if (err?.code === "NEW_PASSWORD_REQUIRED") {
        setInfo("Primer acceso detectado: establece tu contraseña definitiva para activar tu cuenta.");
        setMode("new_password");
      } else {
        setError(err.message || "Credenciales incorrectas.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteNewPassword = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const session = await completeNewPassword(newPassword);
      onAuthenticated(session);
    } catch (err) {
      setError(err.message || "No se pudo actualizar la contraseña.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signUpTenant(email.trim(), password);
      setInfo("Hemos enviado un código de verificación de 6 dígitos a tu correo.");
      setMode("confirm");
    } catch (err) {
      setError(err.message || "No se pudo crear la cuenta.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await confirmSignUp(email.trim(), code.trim());
      setInfo("Espacio de trabajo aprovisionado con éxito. Inicia sesión para continuar.");
      setMode("login");
    } catch (err) {
      setError(err.message || "Código de verificación inválido.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16] grid grid-cols-1 lg:grid-cols-2">
      {/* Columna Izquierda: Formulario */}
      <div className="flex flex-col justify-between p-8 sm:p-12 lg:p-16 relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">AgendaSaaS</span>
            <span className="ml-2 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              Cloud
            </span>
          </div>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {mode === "login" && "Bienvenido de nuevo"}
              {mode === "signup" && "Crea tu espacio de trabajo"}
              {mode === "confirm" && "Verifica tu identidad"}
              {mode === "new_password" && "Activa tu cuenta de colaborador"}
            </h1>
            <p className="text-sm text-slate-400 mt-2">
              {mode === "login" && "Ingresa tus credenciales para acceder a tu entorno aislado."}
              {mode === "signup" && "Aprovisionamiento automático multi-tenant en segundos."}
              {mode === "confirm" && `Ingresa el código enviado a ${email}`}
              {mode === "new_password" && `Define una nueva contraseña personal para ${email}`}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs leading-relaxed">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs leading-relaxed">
              {info}
            </div>
          )}

          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Correo corporativo
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                    placeholder="admin@tuempresa.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                    placeholder="••••••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white font-semibold rounded-xl text-sm shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {loading ? "Autenticando sesión..." : "Ingresar al Panel"}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>

              <p className="text-center text-xs text-slate-400 pt-3">
                ¿Aún no tienes una cuenta empresarial?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                    setInfo("");
                  }}
                  className="text-indigo-400 hover:text-indigo-300 font-semibold transition cursor-pointer"
                >
                  Registrar nueva empresa
                </button>
              </p>
            </form>
          )}

          {mode === "new_password" && (
            <form onSubmit={handleCompleteNewPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Nueva contraseña definitiva
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                    placeholder="Mín. 8 caracteres (Mayús, minús y número)"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold rounded-xl text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {loading ? "Activando cuenta..." : "Guardar Contraseña e Ingresar"}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>

              <p className="text-center text-xs text-slate-400 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setInfo("");
                  }}
                  className="text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Cancelar y volver al inicio
                </button>
              </p>
            </form>
          )}

          {mode === "signup" && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Correo del Administrador
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                    placeholder="fundador@negocio.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Contraseña segura
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                    placeholder="Mín. 8 caracteres (Mayús, minús y número)"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold rounded-xl text-sm shadow-lg shadow-indigo-600/25 transition cursor-pointer"
              >
                {loading ? "Creando cuenta..." : "Crear Espacio Multi-Tenant"}
              </button>

              <p className="text-center text-xs text-slate-400 pt-3">
                ¿Ya tienes un tenant activo?{" "}
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="text-indigo-400 hover:text-indigo-300 font-semibold transition cursor-pointer"
                >
                  Iniciar sesión
                </button>
              </p>
            </form>
          )}

          {mode === "confirm" && (
            <form onSubmit={handleConfirm} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Código de 6 dígitos
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-white text-center text-base font-mono tracking-[0.4em] focus:outline-none focus:border-emerald-500 transition"
                    placeholder="000000"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm shadow-lg shadow-emerald-600/20 transition cursor-pointer"
              >
                {loading ? "Aprovisionando en AWS..." : "Verificar y Activar Cuenta"}
              </button>
            </form>
          )}
        </div>

        <p className="text-xs text-slate-500">
          Protegido por Amazon Cognito JWT &amp; DynamoDB Single-Table Isolation.
        </p>
      </div>

      {/* Columna Derecha: Showcase Visual */}
      <div className="hidden lg:flex flex-col justify-center p-16 bg-gradient-to-br from-slate-900 via-[#0d1424] to-indigo-950/40 border-l border-slate-800/80 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-lg mx-auto space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" /> Arquitectura Serverless Orientada a Eventos
          </div>

          <h2 className="text-3xl font-bold text-white leading-tight">
            Gestiona citas, clientes y facturación con aislamiento empresarial real.
          </h2>

          {/* Tarjeta Mockup Flotante */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-700/60 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-semibold text-slate-200">
                  Aislamiento Criptográfico Activo
                </span>
              </div>
              <span className="text-[11px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                PK: TENANT#UUID
              </span>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Validación de horarios en tiempo real:</strong> bloquea automáticamente reservas superpuestas por especialista.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Control de acceso RBAC:</strong> separación estricta de permisos entre Administradores y Staff.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Layers className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Control financiero integrado:</strong> emisión de comprobantes con cálculo automático de impuestos.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}