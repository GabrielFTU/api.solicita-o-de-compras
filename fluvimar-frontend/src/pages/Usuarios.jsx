import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { PERM_LIST } from '../utils/permissions'
import styles from './Usuarios.module.css'

// ── Aba: Funções ─────────────────────────────────────────────────────────────

function FormFuncao({ initial, onSave, onCancel, salvando, erroServidor }) {
  const [nome, setNome] = useState(initial?.name ?? '')
  const [perms, setPerms] = useState(new Set(initial?.permissions ?? []))
  const [erroNome, setErroNome] = useState(null)

  function togglePerm(key) {
    setPerms(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!nome.trim()) { setErroNome('Nome da função é obrigatório.'); return }
    onSave({ name: nome.trim(), permissions: [...perms] })
  }

  return (
    <form className={styles.formCard} onSubmit={handleSubmit} noValidate>
      <p className={styles.formTitle}>{initial ? 'Editar Função' : 'Nova Função'}</p>
      <div className={styles.formField} style={{ maxWidth: 320, marginBottom: '1rem' }}>
        <label className={styles.label}>Nome da função <span className={styles.req}>*</span></label>
        <input
          className={`${styles.input} ${erroNome ? styles.inputError : ''}`}
          value={nome}
          onChange={e => { setNome(e.target.value); setErroNome(null) }}
          maxLength={80}
          autoFocus
          placeholder="Ex: Operador, Comprador, Supervisor..."
        />
        {erroNome && <p className={styles.erroField}>{erroNome}</p>}
      </div>

      <p className={styles.permsTitulo}>Permissões desta função:</p>
      <div className={styles.permsGrid}>
        {PERM_LIST.map(p => (
          <label key={p.key} className={styles.permLabel}>
            <input
              type="checkbox"
              checked={perms.has(p.key)}
              onChange={() => togglePerm(p.key)}
              className={styles.permCheck}
            />
            <span>{p.label}</span>
          </label>
        ))}
      </div>

      {erroServidor && <p className={styles.erroServidor}>{erroServidor}</p>}
      <div className={styles.formActions}>
        <button type="button" className={styles.btnCancel} onClick={onCancel} disabled={salvando}>Cancelar</button>
        <button type="submit" className={styles.btnSave} disabled={salvando}>
          {salvando ? 'Salvando...' : (initial ? 'Salvar alterações' : 'Criar função')}
        </button>
      </div>
    </form>
  )
}

function FuncoesTab() {
  const [roles,    setRoles]    = useState([])
  const [loading,  setLoading]  = useState(true)
  const [erro,     setErro]     = useState(null)
  const [criando,  setCriando]  = useState(false)
  const [editId,   setEditId]   = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [erroOp,   setErroOp]   = useState(null)
  const [delConf,  setDelConf]  = useState(null)

  useEffect(() => { carregar() }, [])

  function carregar() {
    setLoading(true)
    api.get('/api/roles')
      .then(res => setRoles(res.data))
      .catch(() => setErro('Não foi possível carregar as funções.'))
      .finally(() => setLoading(false))
  }

  async function handleCriar(payload) {
    setSalvando(true); setErroOp(null)
    try { await api.post('/api/roles', payload); setCriando(false); carregar() }
    catch (err) { setErroOp(err.response?.data?.message || 'Erro ao criar função.') }
    finally { setSalvando(false) }
  }

  async function handleEditar(id, payload) {
    setSalvando(true); setErroOp(null)
    try { await api.put(`/api/roles/${id}`, payload); setEditId(null); carregar() }
    catch (err) { setErroOp(err.response?.data?.message || 'Erro ao atualizar função.') }
    finally { setSalvando(false) }
  }

  async function handleDeletar(id) {
    setDelConf(null)
    try { await api.delete(`/api/roles/${id}`); carregar() }
    catch (err) { setErroOp(err.response?.data?.message || 'Erro ao excluir. Pode haver usuários vinculados.') }
  }

  const permLabel = key => PERM_LIST.find(p => p.key === key)?.label ?? key

  return (
    <div>
      <div className={styles.subHeader}>
        <div>
          {!loading && <p className={styles.subtitle}>{roles.length} {roles.length === 1 ? 'função cadastrada' : 'funções cadastradas'}</p>}
        </div>
        {!criando && editId === null && (
          <button className={styles.btnNovo} onClick={() => { setCriando(true); setErroOp(null) }}>
            + Nova Função
          </button>
        )}
      </div>

      {criando && (
        <FormFuncao
          onSave={handleCriar}
          onCancel={() => { setCriando(false); setErroOp(null) }}
          salvando={salvando}
          erroServidor={!criando ? null : erroOp}
        />
      )}

      {erroOp && !criando && editId === null && (
        <div className={styles.erroOp}>
          <span>⚠ {erroOp}</span>
          <button onClick={() => setErroOp(null)}>×</button>
        </div>
      )}

      {loading && <p className={styles.info}>Carregando funções...</p>}
      {erro    && <p className={styles.erroMsg}>{erro}</p>}

      {!loading && !erro && roles.length === 0 && !criando && (
        <div className={styles.emptyState}>
          <p>Nenhuma função cadastrada.</p>
          <p className={styles.emptyHint}>Crie funções para atribuir aos usuários.</p>
        </div>
      )}

      <div className={styles.roleCardList}>
        {roles.map(r => (
          editId === r.id ? (
            <div key={r.id} className={styles.roleEditWrap}>
              <FormFuncao
                initial={r}
                onSave={p => handleEditar(r.id, p)}
                onCancel={() => { setEditId(null); setErroOp(null) }}
                salvando={salvando}
                erroServidor={editId === r.id ? erroOp : null}
              />
            </div>
          ) : (
            <div key={r.id} className={styles.roleCard}>
              <div className={styles.roleCardHead}>
                <span className={styles.roleCardName}>{r.name}</span>
                <div className={styles.acoes}>
                  {delConf === r.id ? (
                    <span className={styles.delConfirm}>
                      Excluir?{' '}
                      <button className={styles.delYes} onClick={() => handleDeletar(r.id)}>Sim</button>
                      {' '}
                      <button className={styles.delNo} onClick={() => setDelConf(null)}>Não</button>
                    </span>
                  ) : (
                    <>
                      <button className={styles.btnAcao} onClick={() => { setEditId(r.id); setCriando(false); setErroOp(null) }} title="Editar função">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </button>
                      <button className={`${styles.btnAcao} ${styles.btnAcaoDel}`} onClick={() => setDelConf(r.id)} title="Excluir função">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                          <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                        </svg>
                      </button>
                    </>
                  )}
                </div>
              </div>
              <ul className={styles.permsList}>
                {PERM_LIST.map(p => {
                  const tem = (r.permissions ?? []).includes(p.key)
                  return (
                    <li key={p.key} className={tem ? styles.permOn : styles.permOff}>
                      <span className={styles.permIcon}>{tem ? '✓' : '✗'}</span>
                      {p.label}
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        ))}
      </div>
    </div>
  )
}

// ── Aba: Usuários ────────────────────────────────────────────────────────────

function FormUsuario({ initial, modoEdicao, roles, almoxarifados, onSave, onCancel, salvando, erroServidor }) {
  const [f, setF] = useState(initial ?? {
    name: '', username: '', password: '',
    funcaoId: roles[0]?.id ?? '',
    almoxarifadoIds: []
  })
  const [erros, setErros] = useState({})
  const [alterarSenha, setAlterarSenha] = useState(!modoEdicao)

  useEffect(() => {
    if (!f.funcaoId && roles.length > 0) setF(p => ({ ...p, funcaoId: roles[0].id }))
  }, [roles])

  function set(field) {
    return e => { setF(p => ({ ...p, [field]: e.target.value })); setErros(p => ({ ...p, [field]: null })) }
  }

  function toggleAlmox(id) {
    setF(p => {
      const ids = p.almoxarifadoIds ?? []
      return {
        ...p,
        almoxarifadoIds: ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]
      }
    })
  }

  function validar() {
    const e = {}
    if (!f.name.trim()) e.name = 'Nome é obrigatório.'
    if (!modoEdicao && !f.username.trim()) e.username = 'Login é obrigatório.'
    if (!modoEdicao && !f.password.trim()) e.password = 'Senha é obrigatória.'
    if (alterarSenha && modoEdicao && !f.password.trim()) e.password = 'Digite a nova senha.'
    if (f.password && f.password.length < 6) e.password = 'Mínimo 6 caracteres.'
    return e
  }

  function handleSubmit(e) {
    e.preventDefault()
    const errosV = validar()
    if (Object.keys(errosV).length > 0) { setErros(errosV); return }
    const payload = {
      name: f.name.trim(),
      funcaoId: f.funcaoId || null,
      almoxarifadoIds: f.almoxarifadoIds ?? []
    }
    if (!modoEdicao) { payload.username = f.username.trim(); payload.password = f.password }
    else if (alterarSenha && f.password) payload.password = f.password
    onSave(payload)
  }

  return (
    <form className={styles.formCard} onSubmit={handleSubmit} noValidate>
      <p className={styles.formTitle}>{modoEdicao ? 'Editar Usuário' : 'Novo Usuário'}</p>
      <div className={styles.formGrid}>
        <div className={styles.formField}>
          <label className={styles.label}>Nome completo <span className={styles.req}>*</span></label>
          <input className={`${styles.input} ${erros.name ? styles.inputError : ''}`} value={f.name} onChange={set('name')} maxLength={100} autoFocus={!modoEdicao} />
          {erros.name && <p className={styles.erroField}>{erros.name}</p>}
        </div>
        {!modoEdicao && (
          <div className={styles.formField}>
            <label className={styles.label}>Login <span className={styles.req}>*</span></label>
            <input className={`${styles.input} ${erros.username ? styles.inputError : ''}`} value={f.username} onChange={set('username')} maxLength={50} autoComplete="off" />
            {erros.username && <p className={styles.erroField}>{erros.username}</p>}
          </div>
        )}
        <div className={styles.formField}>
          <label className={styles.label}>Função <span className={styles.req}>*</span></label>
          {roles.length > 0 ? (
            <select className={styles.select} value={f.funcaoId} onChange={set('funcaoId')}>
              {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          ) : (
            <p className={styles.semFuncoes}>Nenhuma função cadastrada. Crie funções primeiro.</p>
          )}
        </div>
        {modoEdicao && (
          <div className={styles.formField}>
            <label className={styles.checkLabel}>
              <input type="checkbox" checked={alterarSenha} onChange={e => { setAlterarSenha(e.target.checked); setF(p => ({ ...p, password: '' })) }} />
              Alterar senha
            </label>
          </div>
        )}
        {(!modoEdicao || alterarSenha) && (
          <div className={styles.formField}>
            <label className={styles.label}>{modoEdicao ? 'Nova senha' : 'Senha'} <span className={styles.req}>*</span></label>
            <input className={`${styles.input} ${erros.password ? styles.inputError : ''}`} type="password" value={f.password} onChange={set('password')} maxLength={100} autoComplete="new-password" />
            {erros.password && <p className={styles.erroField}>{erros.password}</p>}
          </div>
        )}
      </div>

      <div className={styles.almoxSection}>
        <p className={styles.permsTitulo}>Almoxarifados vinculados:</p>
        {almoxarifados.length === 0 ? (
          <p className={styles.semFuncoes}>Nenhum almoxarifado cadastrado.</p>
        ) : (
          <div className={styles.permsGrid}>
            {almoxarifados.map(a => (
              <label key={a.id} className={styles.permLabel}>
                <input
                  type="checkbox"
                  checked={(f.almoxarifadoIds ?? []).includes(a.id)}
                  onChange={() => toggleAlmox(a.id)}
                  className={styles.permCheck}
                />
                <span><strong>{a.code}</strong> — {a.name}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {erroServidor && <p className={styles.erroServidor}>{erroServidor}</p>}
      <div className={styles.formActions}>
        <button type="button" className={styles.btnCancel} onClick={onCancel} disabled={salvando}>Cancelar</button>
        <button type="submit" className={styles.btnSave} disabled={salvando || roles.length === 0}>
          {salvando ? 'Salvando...' : (modoEdicao ? 'Salvar' : 'Criar usuário')}
        </button>
      </div>
    </form>
  )
}

function UsuariosTab({ roles, almoxarifados }) {
  const { user: me }            = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [erro,     setErro]     = useState(null)
  const [criando,  setCriando]  = useState(false)
  const [editId,   setEditId]   = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [erroOp,   setErroOp]   = useState(null)
  const [delConf,  setDelConf]  = useState(null)

  useEffect(() => { carregar() }, [])

  function carregar() {
    setLoading(true)
    api.get('/api/users')
      .then(res => setUsuarios(res.data))
      .catch(() => setErro('Erro ao carregar usuários.'))
      .finally(() => setLoading(false))
  }

  async function handleCriar(payload) {
    setSalvando(true); setErroOp(null)
    try { await api.post('/api/users', payload); setCriando(false); carregar() }
    catch (err) { setErroOp(err.response?.data?.message || 'Erro ao criar usuário.') }
    finally { setSalvando(false) }
  }

  async function handleEditar(id, payload) {
    setSalvando(true); setErroOp(null)
    try { await api.put(`/api/users/${id}`, payload); setEditId(null); carregar() }
    catch (err) { setErroOp(err.response?.data?.message || 'Erro ao atualizar.') }
    finally { setSalvando(false) }
  }

  async function handleDeletar(id) {
    setDelConf(null)
    try { await api.delete(`/api/users/${id}`); carregar() }
    catch (err) { setErroOp(err.response?.data?.message || 'Erro ao excluir usuário.') }
  }

  const roleName = funcaoId => roles.find(r => String(r.id) === String(funcaoId))?.name ?? '—'

  return (
    <div>
      <div className={styles.subHeader}>
        <div>
          {!loading && <p className={styles.subtitle}>{usuarios.length} {usuarios.length === 1 ? 'usuário cadastrado' : 'usuários cadastrados'}</p>}
        </div>
        {!criando && editId === null && (
          <button className={styles.btnNovo} onClick={() => { setCriando(true); setErroOp(null) }} disabled={roles.length === 0} title={roles.length === 0 ? 'Crie funções antes de adicionar usuários' : undefined}>
            + Novo Usuário
          </button>
        )}
      </div>

      {criando && (
        <FormUsuario modoEdicao={false} roles={roles} almoxarifados={almoxarifados} onSave={handleCriar} onCancel={() => { setCriando(false); setErroOp(null) }} salvando={salvando} erroServidor={criando ? erroOp : null} />
      )}

      {erroOp && !criando && editId === null && (
        <div className={styles.erroOp}><span>⚠ {erroOp}</span><button onClick={() => setErroOp(null)}>×</button></div>
      )}

      {loading && <p className={styles.info}>Carregando...</p>}
      {erro    && <p className={styles.erroMsg}>{erro}</p>}

      {!loading && !erro && (
        <div className={styles.tabelaWrap}>
          <table className={styles.tabela}>
            <colgroup>
              <col style={{ width: '30%' }} /><col style={{ width: '20%' }} />
              <col style={{ width: '22%' }} /><col style={{ width: '16%' }} />
              <col style={{ width: '12%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>Nome</th><th>Login</th><th>Função</th>
                <th>Cadastrado em</th><th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map(u => (
                editId === u.id ? (
                  <tr key={u.id} className={styles.editRow}>
                    <td colSpan={5} style={{ padding: 0 }}>
                      <FormUsuario
                        initial={{ name: u.name, username: u.username, password: '', funcaoId: u.funcaoId ?? '', almoxarifadoIds: u.almoxarifadoIds ?? [] }}
                        modoEdicao={true}
                        roles={roles}
                        almoxarifados={almoxarifados}
                        onSave={p => handleEditar(u.id, p)}
                        onCancel={() => { setEditId(null); setErroOp(null) }}
                        salvando={salvando}
                        erroServidor={editId === u.id ? erroOp : null}
                      />
                    </td>
                  </tr>
                ) : (
                  <tr key={u.id} className={u.username === me?.username ? styles.rowSelf : ''}>
                    <td className={styles.nameCell}>
                      <div className={styles.avatar}>{(u.name || '?').charAt(0).toUpperCase()}</div>
                      <span className={styles.nameText}>{u.name}</span>
                      {u.username === me?.username && <span className={styles.voce}>você</span>}
                    </td>
                    <td className={styles.mono}>{u.username}</td>
                    <td>
                      <span className={styles.rolePill}>{u.funcaoName ?? roleName(u.funcaoId)}</span>
                    </td>
                    <td className={styles.muted}>{u.createdAt ? new Date(u.createdAt).toLocaleDateString('pt-BR') : '—'}</td>
                    <td>
                      {delConf === u.id ? (
                        <span className={styles.delConfirm}>
                          Excluir?{' '}
                          <button className={styles.delYes} onClick={() => handleDeletar(u.id)}>Sim</button>{' '}
                          <button className={styles.delNo} onClick={() => setDelConf(null)}>Não</button>
                        </span>
                      ) : (
                        <div className={styles.acoes}>
                          <button className={styles.btnAcao} onClick={() => { setEditId(u.id); setCriando(false); setErroOp(null) }} title="Editar">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                          </button>
                          <button className={`${styles.btnAcao} ${styles.btnAcaoDel}`} onClick={() => setDelConf(u.id)} title="Excluir" disabled={u.username === me?.username}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                              <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                            </svg>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              ))}
              {usuarios.length === 0 && !loading && (
                <tr><td colSpan={5} className={styles.emptyRow}>Nenhum usuário cadastrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Página principal ─────────────────────────────────────────────────────────

export default function Usuarios() {
  const { user }                      = useAuth()
  const navigate                      = useNavigate()
  const [tab, setTab]                 = useState('funcoes')
  const [roles, setRoles]             = useState([])
  const [almoxarifados, setAlmoxarifados] = useState([])

  useEffect(() => { document.title = 'Usuários | Fluvimar' }, [])

  useEffect(() => {
    if (user?.role !== 'Admin') { navigate('/'); return }
    api.get('/api/roles').then(res => setRoles(res.data)).catch(() => setRoles([]))
    api.get('/api/almoxarifados').then(res => setAlmoxarifados(res.data.filter(a => a.isActive))).catch(() => setAlmoxarifados([]))
  }, [tab])

  if (user?.role !== 'Admin') return null

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Usuários e Permissões</h1>
      </div>

      <div className={styles.tabBar}>
        <button className={`${styles.tabBtn} ${tab === 'funcoes' ? styles.tabBtnActive : ''}`} onClick={() => setTab('funcoes')}>
          Funções
        </button>
        <button className={`${styles.tabBtn} ${tab === 'usuarios' ? styles.tabBtnActive : ''}`} onClick={() => setTab('usuarios')}>
          Usuários
        </button>
      </div>

      <div className={styles.tabContent}>
        {tab === 'funcoes'  && <FuncoesTab />}
        {tab === 'usuarios' && <UsuariosTab roles={roles} almoxarifados={almoxarifados} />}
      </div>
    </div>
  )
}
