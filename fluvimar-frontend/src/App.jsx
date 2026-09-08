import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Sidebar from './components/Sidebar'
import Login from './pages/Login'
import SolicitacaoList from './pages/SolicitacaoList'
import SolicitacaoForm from './pages/SolicitacaoForm'
import SolicitacaoDetalhe from './pages/SolicitacaoDetalhe'
import Kanban from './pages/Kanban'
import Usuarios from './pages/Usuarios'
import Recibos from './pages/Recibos'
import ReciboForm from './pages/ReciboForm'
import ReciboDetalhe from './pages/ReciboDetalhe'
import Configuracoes from './pages/Configuracoes'
import NfeRequests from './pages/NfeRequests'
import NfeRequestForm from './pages/NfeRequestForm'
import NfeRequestDetalhe from './pages/NfeRequestDetalhe'
import EtiquetaProduto from './pages/EtiquetaProduto'

function Layout({ children, flush }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, minWidth: 0, ...(flush ? { padding: 0 } : {}) }}>{children}</main>
    </div>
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
          <Route path="/nfe" element={
            <ProtectedRoute>
              <Layout><NfeRequests /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/nfe/novo" element={
            <ProtectedRoute>
              <Layout><NfeRequestForm /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/nfe/:id" element={
            <ProtectedRoute>
              <Layout><NfeRequestDetalhe /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/nfe/:id/editar" element={
            <ProtectedRoute>
              <Layout><NfeRequestForm /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/recibos" element={
            <ProtectedRoute>
              <Layout><Recibos /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/recibos/novo" element={
            <ProtectedRoute>
              <Layout><ReciboForm /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/recibos/:id" element={
            <ProtectedRoute>
              <Layout><ReciboDetalhe /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/recibos/:id/editar" element={
            <ProtectedRoute>
              <Layout><ReciboForm /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/etiquetas" element={
            <ProtectedRoute>
              <Layout><EtiquetaProduto /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/admin/usuarios" element={
            <ProtectedRoute>
              <Layout><Usuarios /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/admin/configuracoes" element={
            <ProtectedRoute>
              <Layout><Configuracoes /></Layout>
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
