import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Students from './pages/Students.jsx'
import Payments from './pages/Payments.jsx'
import Messages from './pages/Messages.jsx'

function Layout() {
  const { owner, logout } = useAuth()
  if (!owner) return <Navigate to="/login" replace />
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="logo">🏠</span>
          <div>
            <strong>NestKeeper</strong>
            <small>{owner.propertyName}</small>
          </div>
        </div>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/students">Students</NavLink>
          <NavLink to="/payments">Payments</NavLink>
          <NavLink to="/messages">Messages</NavLink>
        </nav>
        <button className="btn ghost" onClick={logout}>Logout</button>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  )
}

export default function App() {
  const { owner } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={owner ? <Navigate to="/" replace /> : <Login />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/students" element={<Students />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/messages" element={<Messages />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
