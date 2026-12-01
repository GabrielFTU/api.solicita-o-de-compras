import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Sidebar from './components/Sidebar'
import Login from './pages/Login'

const SolicitacaoList = lazy(() => import('./pages/SolicitacaoList'))
const SolicitacaoForm = lazy(() => import('./pages/SolicitacaoForm'))
const SolicitacaoDetalhe = lazy(() => import('./pages/SolicitacaoDetalhe'))
const Kanban = lazy(() => import('./pages/Kanban'))
const Usuarios = lazy(() => import('./pages/Usuarios'))
const Recibos = lazy(() => import('./pages/Recibos'))
const ReciboForm = lazy(() => import('./pages/ReciboForm'))
const ReciboDetalhe = lazy(() => import('./pages/ReciboDetalhe'))
const Configuracoes = lazy(() => import('./pages/Configuracoes'))
const NfeRequests = lazy(() => import('./pages/NfeRequests'))
const NfeRequestForm = lazy(() => import('./pages/NfeRequestForm'))
const NfeRequestDetalhe = lazy(() => import('./pages/NfeRequestDetalhe'))
const EtiquetaProduto = lazy(() => import('./pages/EtiquetaProduto'))

function Layout({ children, flush }) {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className={flush ? 'app-main app-main--flush' : 'app-main'}>
        <Suspense fallback={<p className="app-carregando" role="status">Carregando…</p>}>{children}</Suspense>
      </main>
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
