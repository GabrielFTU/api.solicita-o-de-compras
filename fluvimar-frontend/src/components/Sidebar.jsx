import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import Button from './Button'
import styles from './Sidebar.module.css'

function IconList() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  )
}
function IconKanban() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><rect x="7" y="7" width="3" height="9"/><rect x="14" y="7" width="3" height="5"/>
    </svg>
  )
}
function IconFilePlus() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>
    </svg>
  )
}
function IconFileText() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  )
}
function IconReceipt() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/>
      <path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/>
    </svg>
  )
}
function IconTag() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.59 13.41 11 3.83A2 2 0 0 0 9.59 3.24L4 3a1 1 0 0 0-1 1l.24 5.59a2 2 0 0 0 .59 1.41l9.58 9.59a2 2 0 0 0 2.83 0l4.35-4.35a2 2 0 0 0 0-2.83Z"/>
      <line x1="7.5" y1="7.5" x2="7.51" y2="7.5"/>
    </svg>
  )
}
function IconUsers() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  )
}
function IconSettings() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  )
}

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const podeNovaSolic   = hasPerm(user, PERMS.CRIAR_SOLIC)
  const podeVerKanban   = hasPerm(user, PERMS.ALTERAR_STATUS) || hasPerm(user, PERMS.EDITAR_COMPRAS)
  const podeVerRecibos  = hasPerm(user, PERMS.GERENCIAR_RECIBOS)
  const podeVerNfe      = hasPerm(user, PERMS.CRIAR_NFE) || hasPerm(user, PERMS.LANCAR_NFE) || hasPerm(user, PERMS.VISUALIZAR_NFE_FINANCEIRO)
  const podeImprimirEtiqueta = hasPerm(user, PERMS.IMPRIMIR_ETIQUETA)
  const isAdmin         = hasPerm(user, PERMS.GERENCIAR_USR)

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <aside className={styles.sidebar}>
      <Link to="/" className={styles.brand}>
        <img src="/fluvimar_frase.png" alt="Fluvimar" className={styles.logo} />
      </Link>

      <nav className={styles.nav}>
        <NavLink to="/" end className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
          <IconList /> Solicitações
        </NavLink>
        {podeVerKanban && (
          <NavLink to="/kanban" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
            <IconKanban /> Kanban
          </NavLink>
        )}
        {podeNovaSolic && (
          <NavLink to="/nova" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
            <IconFilePlus /> Nova Solicitação
          </NavLink>
        )}
        {podeVerNfe && (
          <NavLink to="/nfe" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
            <IconFileText /> Lançamento de NFE
          </NavLink>
        )}
        {podeVerRecibos && (
          <NavLink to="/recibos" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
            <IconReceipt /> Recibos
          </NavLink>
        )}
        {podeImprimirEtiqueta && (
          <NavLink to="/etiquetas" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
            <IconTag /> Imprimir Etiqueta
          </NavLink>
        )}
        {isAdmin && (
          <>
            <span className={styles.separator} />
            <NavLink to="/admin/usuarios" className={({ isActive }) => `${styles.navLink} ${styles.navLinkAdmin} ${isActive ? styles.navLinkActive : ''}`}>
              <IconUsers /> Usuários
            </NavLink>
            <NavLink to="/admin/configuracoes" className={({ isActive }) => `${styles.navLink} ${styles.navLinkAdmin} ${isActive ? styles.navLinkActive : ''}`}>
              <IconSettings /> Configurações
            </NavLink>
          </>
        )}
      </nav>

      {user && (
        <div className={styles.footer}>
          <div className={styles.userBadge}>
            <div className={styles.userAvatar}>
              {(user.name || user.usuario || '?').charAt(0)}
            </div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{user.name || user.usuario}</span>
              <span className={styles.userRole}>{user.role}</span>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={handleLogout} className={styles.btnLogout}>Sair</Button>
        </div>
      )}
    </aside>
  )
}
