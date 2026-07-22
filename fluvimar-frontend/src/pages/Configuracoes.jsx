import { useEffect, useState } from 'react'
import api from '../api/api'
import { formatarCpfCnpj } from '../utils/recibos'
import Button from '../components/Button'
import Toast from '../components/Toast'
import styles from './Configuracoes.module.css'

const vazio = {
  companyName:  '',
  cnpj:         '',
  cep:          '',
  address:      '',
  number:       '',
  neighborhood: '',
  city:         '',
  state:        '',
}

export default function Configuracoes() {
  const [form,     setForm]     = useState(vazio)
  const [loading,  setLoading]  = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [ok,       setOk]       = useState(false)
  const [erro,     setErro]     = useState(null)

  useEffect(() => { document.title = 'Configurações | Fluvimar' }, [])

  useEffect(() => {
    api.get('/api/company-settings')
      .then(res => {
        const d = res.data
        setForm({
          companyName:  d.companyName  || '',
          cnpj:         d.cnpj         || '',
          cep:          d.cep          || '',
          address:      d.address      || '',
          number:       d.number       || '',
          neighborhood: d.neighborhood || '',
          city:         d.city         || '',
          state:        d.state        || '',
        })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function handleCnpjInput(e) {
    const raw    = e.target.value.replace(/\D/g, '').slice(0, 14)
    const masked = formatarCpfCnpj(raw, 'CNPJ')
    setForm(prev => ({ ...prev, cnpj: masked }))
  }

  function set(field) {
    return e => setForm(prev => ({ ...prev, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSalvando(true)
    setOk(false)
    try {
      await api.put('/api/company-settings', {
        companyName:  form.companyName.trim(),
        cnpj:         form.cnpj.trim(),
        cep:          form.cep.trim(),
        address:      form.address.trim(),
        number:       form.number.trim(),
        neighborhood: form.neighborhood.trim(),
        city:         form.city.trim(),
        state:        form.state.trim().toUpperCase(),
      })
      setOk(true)
      setTimeout(() => setOk(false), 3000)
    } catch (err) {
      const msg = err.response?.data?.message ?? 'Erro ao salvar.'
      setErro(msg)
    } finally {
      setSalvando(false)
    }
  }

  if (loading) return <div className={styles.page}><p>Carregando...</p></div>

  return (
    <div className={styles.page}>
      <Toast message={erro} tone="error" onClose={() => setErro(null)} />
      <div className={styles.card}>
        <h1 className={styles.titulo}>Configurações da Empresa</h1>
        <p className={styles.sub}>Esses dados aparecem no cabeçalho dos recibos.</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.section}>
            <h2 className={styles.sectionTitulo}>Dados Principais</h2>
            <div className={styles.grid}>
              <div className={`${styles.field} ${styles.fieldWide}`}>
                <label className={styles.label}>Razão Social *</label>
                <input
                  className={styles.input}
                  value={form.companyName}
                  onChange={set('companyName')}
                  placeholder="Nome da empresa"
                  maxLength={200}
                  required
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>CNPJ</label>
                <input
                  className={styles.input}
                  value={form.cnpj}
                  onChange={handleCnpjInput}
                  placeholder="00.000.000/0000-00"
                  inputMode="numeric"
                />
              </div>
            </div>
          </div>

          <div className={styles.section}>
            <h2 className={styles.sectionTitulo}>Endereço</h2>
            <div className={styles.grid}>
              <div className={`${styles.field} ${styles.fieldWide}`}>
                <label className={styles.label}>Logradouro</label>
                <input className={styles.input} value={form.address} onChange={set('address')} placeholder="Rua, Avenida..." maxLength={300} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Número</label>
                <input className={styles.input} value={form.number} onChange={set('number')} placeholder="123" maxLength={20} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Bairro</label>
                <input className={styles.input} value={form.neighborhood} onChange={set('neighborhood')} maxLength={100} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>CEP</label>
                <input className={styles.input} value={form.cep} onChange={set('cep')} placeholder="00000-000" maxLength={9} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Cidade</label>
                <input className={styles.input} value={form.city} onChange={set('city')} maxLength={100} />
              </div>
              <div className={`${styles.field} ${styles.fieldNarrow}`}>
                <label className={styles.label}>UF</label>
                <input className={styles.input} value={form.state} onChange={set('state')} placeholder="PR" maxLength={2} style={{ textTransform: 'uppercase' }} />
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            {ok && <span className={styles.sucessoMsg}>Salvo com sucesso!</span>}
            <Button variant="primary" type="submit" loading={salvando}>
              Salvar Configurações
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
