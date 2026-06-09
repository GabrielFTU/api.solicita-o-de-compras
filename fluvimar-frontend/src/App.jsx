import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import SolicitacaoList from './pages/SolicitacaoList'
import SolicitacaoForm from './pages/SolicitacaoForm'
import SolicitacaoDetalhe from './pages/SolicitacaoDetalhe'
import Kanban from './pages/Kanban'
import Usuarios from './pages/Usuarios'

function Layout({ children, flush }) {
  return (
    <>
      <Navbar />
      <main style={flush ? { padding: 0 } : undefined}>{children}</main>
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={
            <ProtectedRoute>
              <Layout><SolicitacaoList /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/nova" element={
            <ProtectedRoute>
              <Layout><SolicitacaoForm /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/solicitacao/:id" element={
            <ProtectedRoute>
              <Layout><SolicitacaoDetalhe /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/kanban" element={
            <ProtectedRoute>
              <Layout flush><Kanban /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/admin/usuarios" element={
            <ProtectedRoute>
              <Layout><Usuarios /></Layout>
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
