import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import styles from './Navbar.module.css'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const podeNovaSolic   = hasPerm(user, PERMS.CRIAR_SOLIC)
  const podeVerKanban   = hasPerm(user, PERMS.ALTERAR_STATUS) || hasPerm(user, PERMS.EDITAR_COMPRAS)
  const podeVerRecibos  = hasPerm(user, PERMS.GERENCIAR_RECIBOS)
  const isAdmin         = hasPerm(user, PERMS.GERENCIAR_USR)

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className={styles.header}>
      <nav className={styles.nav}>
        <Link to="/" className={styles.brand}>
          <img src="/fluvimar_frase.png" alt="Fluvimar" className={styles.logo} />
        </Link>

        <div className={styles.center}>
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
        </div>

        <div className={styles.right}>
          {user && (
            <>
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
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
