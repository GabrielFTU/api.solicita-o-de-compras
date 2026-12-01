import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import styles from './Sidebar.module.css'

const svgProps = {
  width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
}

function IconList() {
  return (
    <svg {...svgProps}>
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  )
}
function IconKanban() {
  return (
    <svg {...svgProps}>
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><rect x="7" y="7" width="3" height="9"/><rect x="14" y="7" width="3" height="5"/>
    </svg>
  )
}
function IconFileText() {
  return (
    <svg {...svgProps}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  )
}
function IconReceipt() {
  return (
    <svg {...svgProps}>
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/>
      <path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/>
    </svg>
  )
}
function IconTag() {
  return (
    <svg {...svgProps}>
      <path d="M20.59 13.41 11 3.83A2 2 0 0 0 9.59 3.24L4 3a1 1 0 0 0-1 1l.24 5.59a2 2 0 0 0 .59 1.41l9.58 9.59a2 2 0 0 0 2.83 0l4.35-4.35a2 2 0 0 0 0-2.83Z"/>
      <line x1="7.5" y1="7.5" x2="7.51" y2="7.5"/>
    </svg>
  )
}
function IconUsers() {
  return (
    <svg {...svgProps}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  )
}
function IconSettings() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  )
}
function IconPlus() {
  return (
    <svg {...svgProps} width={16} height={16} strokeWidth={2.4}>
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  )
}
function IconLogout() {
  return (
    <svg {...svgProps} width={17} height={17}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  )
}
function IconMenu({ open }) {
  return (
    <svg {...svgProps} width={22} height={22}>
      {open
        ? <><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></>
        : <><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></>}
    </svg>
  )
}

function IconCollapse({ collapsed }) {
  return (
    <svg {...svgProps} width={18} height={18}>
      <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>
      {collapsed ? <polyline points="13 9 16 12 13 15"/> : <polyline points="16 9 13 12 16 15"/>}
    </svg>
  )
}

function Item({ to, end, icon, recolhida, children }) {
  return (
    <li>
      <NavLink
        to={to}
        end={end}
        title={recolhida ? children : undefined}
        className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
      >
        {icon}<span className={styles.text}>{children}</span>
      </NavLink>
    </li>
  )
}

const CHAVE_RECOLHIDA = 'fluvimar_sidebar_recolhida'

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [recolhida, setRecolhida] = useState(() => localStorage.getItem(CHAVE_RECOLHIDA) === '1')

  function alternarRecolhida() {
    const prox = !recolhida
    setRecolhida(prox)
    localStorage.setItem(CHAVE_RECOLHIDA, prox ? '1' : '0')
  }

  const podeNovaSolic   = hasPerm(user, PERMS.CRIAR_SOLIC)
  const podeVerKanban   = hasPerm(user, PERMS.ALTERAR_STATUS) || hasPerm(user, PERMS.EDITAR_COMPRAS)
  const podeVerRecibos  = hasPerm(user, PERMS.GERENCIAR_RECIBOS)
  const podeVerNfe      = hasPerm(user, PERMS.CRIAR_NFE) || hasPerm(user, PERMS.LANCAR_NFE) || hasPerm(user, PERMS.VISUALIZAR_NFE_FINANCEIRO)
  const podeImprimirEtiqueta = hasPerm(user, PERMS.IMPRIMIR_ETIQUETA)
  const isAdmin         = hasPerm(user, PERMS.GERENCIAR_USR)

  const userName = user?.name || user?.usuario || ''

  const dica = texto => (recolhida ? texto : undefined)

  function handleLogout() {
    logout()
    navigate('/login')
  }

  function handleNavClick(e) {
    if (e.target.closest('a')) setMenuOpen(false)
  }

  return (
    <aside className={`${styles.sidebar} ${recolhida ? styles.collapsed : ''}`}>
      <div className={styles.brand}>
        <Link to="/" className={styles.brandLink} aria-label="Fluvimar: ir para Solicitações">
          <img src="/fluvimar_frase.png" alt="" width="1600" height="218" className={styles.logo} />
          <span className={styles.mark} aria-hidden="true">
            <img src="/fluvimar_frase.png" alt="" width="1600" height="218" />
          </span>
          <span className={styles.brandApp}>Compras e almoxarifado</span>
        </Link>
        <button
          type="button"
          className={styles.menuBtn}
          aria-expanded={menuOpen}
          aria-controls="sidebar-panel"
          onClick={() => setMenuOpen(o => !o)}
        >
          <IconMenu open={menuOpen} />
          <span className="sr-only">{menuOpen ? 'Fechar menu' : 'Abrir menu'}</span>
        </button>
      </div>

      <div id="sidebar-panel" className={`${styles.panel} ${menuOpen ? styles.panelOpen : ''}`}>
        <nav className={styles.nav} aria-label="Principal" onClick={handleNavClick}>
          {podeNovaSolic && (
            <NavLink
              to="/nova"
              title={dica('Nova solicitação')}
              className={({ isActive }) => `${styles.newLink} ${isActive ? styles.newLinkActive : ''}`}
            >
              <IconPlus /><span className={styles.text}>Nova solicitação</span>
            </NavLink>
          )}

          <ul className={styles.navList}>
            <Item to="/" end recolhida={recolhida} icon={<IconList />}>Solicitações</Item>
            {podeVerKanban && <Item to="/kanban" recolhida={recolhida} icon={<IconKanban />}>Kanban</Item>}
            {podeVerNfe && <Item to="/nfe" recolhida={recolhida} icon={<IconFileText />}>Lançamento de NF-e</Item>}
            {podeVerRecibos && <Item to="/recibos" recolhida={recolhida} icon={<IconReceipt />}>Recibos</Item>}
            {podeImprimirEtiqueta && <Item to="/etiquetas" recolhida={recolhida} icon={<IconTag />}>Etiquetas</Item>}
          </ul>

          {isAdmin && (
            <div className={styles.navGroup}>
              <span className={styles.navGroupTitle} id="nav-admin">Administração</span>
              <ul className={styles.navList} aria-labelledby="nav-admin">
                <Item to="/admin/usuarios" recolhida={recolhida} icon={<IconUsers />}>Usuários</Item>
                <Item to="/admin/configuracoes" recolhida={recolhida} icon={<IconSettings />}>Configurações</Item>
              </ul>
            </div>
          )}
        </nav>

        <button
          type="button"
          className={styles.collapseBtn}
          onClick={alternarRecolhida}
          title={recolhida ? 'Expandir menu' : 'Recolher menu'}
        >
          <IconCollapse collapsed={recolhida} />
          <span className={styles.text}>{recolhida ? 'Expandir menu' : 'Recolher menu'}</span>
        </button>

        {user && (
          <div className={styles.footer}>
            <span className={styles.userAvatar} aria-hidden="true" title={dica(userName)}>{(userName || '?').charAt(0)}</span>
            <span className={styles.userInfo}>
              <span className={styles.userName} title={userName}>{userName}</span>
              <span className={styles.userRole}>{user.role}</span>
            </span>
            <button type="button" className={styles.logoutBtn} onClick={handleLogout} title="Sair">
              <IconLogout />
              <span className="sr-only">Sair da conta</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
