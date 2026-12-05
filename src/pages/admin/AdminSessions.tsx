import { Navigate } from 'react-router-dom';

/** Les séances se gèrent dans le planning (création, récurrence, appel, statistiques). */
export default function AdminSessions() {
  return <Navigate to="/planning" replace />;
}
