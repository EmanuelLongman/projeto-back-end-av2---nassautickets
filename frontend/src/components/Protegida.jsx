import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexto.js';

export default function Protegida({ gestor = false }) {
  const { usuario, carregando } = useAuth();
  if (carregando) return <main className="loading"><p>Verificando sessão...</p></main>;
  if (!usuario) return <Navigate to="/login" replace />;
  if (gestor && !usuario.ehGestor) return <Navigate to="/atendente" replace />;
  return <Outlet />;
}
