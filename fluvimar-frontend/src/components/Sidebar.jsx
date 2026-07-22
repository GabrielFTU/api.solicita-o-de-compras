import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import styles from './Sidebar.module.css'

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const podeNovaSolic   = hasPerm(user, PERMS.CRIAR_SOLIC)
  const podeVerKanban   = hasPerm(user, PERMS.ALTERAR_STATUS) || hasPerm(user, PERMS.EDITAR_COMPRAS)
  const podeVerRecibos  = hasPerm(user, PERMS.GERENCIAR_RECIBOS)
  const podeVerNfe      = hasPerm(user, PERMS.CRIAR_NFE) || hasPerm(user, PERMS.LANCAR_NFE) || hasPerm(user, PERMS.VISUALIZAR_NFE_FINANCEIRO)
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
          Solicitações
        </NavLink>
        {podeVerKanban && (
          <NavLink to="/kanban" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
            Kanban
          </NavLink>
        )}
        {podeNovaSolic && (
          <NavLink to="/nova" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
            Nova Solicitação
          </NavLink>
        )}
        {podeVerNfe && (
          <NavLink to="/nfe" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
            Lançamento de NFE
          </NavLink>
        )}
        {podeVerRecibos && (
          <NavLink to="/recibos" className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
            Recibos
          </NavLink>
        )}
        {isAdmin && (
          <>
            <span className={styles.separator} />
            <NavLink to="/admin/usuarios" className={({ isActive }) => `${styles.navLink} ${styles.navLinkAdmin} ${isActive ? styles.navLinkActive : ''}`}>
              Usuários
            </NavLink>
            <NavLink to="/admin/configuracoes" className={({ isActive }) => `${styles.navLink} ${styles.navLinkAdmin} ${isActive ? styles.navLinkActive : ''}`}>
              Configurações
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
          <button onClick={handleLogout} className={styles.btnLogout}>Sair</button>
        </div>
      )}
    </aside>
  )
}
