import { useState, type FormEvent } from 'react'
import { PackagePlus, RotateCcw } from 'lucide-react'
import { addDemoProducts, firebaseEnabled, resetShop, updateSettings, useShop } from '../shared/store/shopStore'
import type { ShopSettings } from '../shared/types/product'
import { safely } from './adminShared'
import { seedProducts } from '../shared/data/products'

export function SettingsAdmin() {
  const { settings } = useShop()
  const [draft, setDraft] = useState({
    ...settings,
    shippingFee: String(settings.shippingFee),
    freeShippingOver: String(settings.freeShippingOver),
  })
  const [saved, setSaved] = useState(false)
  const [demo, setDemo] = useState<{ working: boolean; message: string; failed: boolean }>({
    working: false,
    message: '',
    failed: false,
  })

  const loadDemo = async () => {
    setDemo({ working: true, message: '', failed: false })
    try {
      const added = await addDemoProducts()
      setDemo({
        working: false,
        failed: false,
        message:
          added === 0
            ? 'All the demo pieces are already in your shop.'
            : `Added ${added} demo pieces${firebaseEnabled ? ' — saved to Firebase and live on the website' : ''}.`,
      })
    } catch (error) {
      const code = (error as { code?: string })?.code ?? ''
      setDemo({
        working: false,
        failed: true,
        message: code.includes('permission-denied')
          ? 'Firebase refused this. Sign in as the shop admin first, then try again.'
          : error instanceof Error
            ? error.message
            : 'The demo pieces could not be added.',
      })
    }
  }
  const [error, setError] = useState('')

  const set = (key: keyof ShopSettings, value: string) => {
    setSaved(false)
    setDraft((current) => ({ ...current, [key]: value }))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const shippingFee = Number(draft.shippingFee.replace(/[,\s]/g, ''))
    const freeShippingOver = Number(draft.freeShippingOver.replace(/[,\s]/g, ''))
    if (!Number.isFinite(shippingFee) || shippingFee < 0) {
      setError('Shipping fee must be 0 or more.')
      return
    }
    if (!Number.isFinite(freeShippingOver) || freeShippingOver < 0) {
      setError('Free-shipping amount must be 0 or more.')
      return
    }
    if (!firebaseEnabled && draft.adminPasscode.trim().length < 4) {
      setError('The admin passcode needs at least 4 characters.')
      return
    }
    setError('')
    const ok = safely(() =>
      updateSettings({
        ...draft,
        adminPasscode: draft.adminPasscode.trim(),
        shippingFee: Math.round(shippingFee),
        freeShippingOver: Math.round(freeShippingOver),
      }),
    )
    setSaved(ok)
  }

  const reset = () => {
    const ok = window.confirm(
      'Reset the shop? This deletes every order, every product change and every setting, and puts back the starting demo products.',
    )
    if (ok && safely(resetShop)) window.location.reload()
  }

  const text = (key: keyof ShopSettings, label: string, placeholder = '') => (
    <label className="admin-field">
      {label}
      <input
        onChange={(event) => set(key, event.target.value)}
        placeholder={placeholder}
        value={String(draft[key])}
      />
    </label>
  )

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <p className="admin-eyebrow">SHOP</p>
          <h1>Settings</h1>
        </div>
      </header>

      <form className="settings-form" onSubmit={submit}>
        <section className="admin-card">
          <h2>Shipping</h2>
          <div className="admin-field-row">
            {text('shippingFee', 'Shipping fee (PKR)')}
            {text('freeShippingOver', 'Free shipping on orders over (PKR)')}
          </div>
        </section>

        <section className="admin-card">
          <h2>Payment details</h2>
          <p className="admin-hint">
            Shown to customers who choose bank transfer, JazzCash or Easypaisa.
            Leave a box empty and customers are told you'll send the details by
            WhatsApp.
          </p>
          <div className="admin-field-row">
            {text('bankName', 'Bank name', 'e.g. Meezan Bank')}
            {text('accountTitle', 'Account title', 'e.g. Mono Studio')}
          </div>
          {text('accountNumber', 'Account number or IBAN', 'PK00 XXXX 0000 0000 0000 0000')}
          <div className="admin-field-row">
            {text('jazzcashNumber', 'JazzCash number', '0300 1234567')}
            {text('easypaisaNumber', 'Easypaisa number', '0345 1234567')}
          </div>
        </section>

        {!firebaseEnabled && (
        <section className="admin-card">
          <h2>Admin passcode</h2>
          {text('adminPasscode', 'Passcode')}
          <p className="admin-hint">
            You'll need this to sign in next time. It only protects this demo in
            this browser; it is not real security.
          </p>
        </section>
        )}

        {error && <p className="admin-error">{error}</p>}
        <div className="form-actions">
          <button className="admin-button primary" type="submit">Save settings</button>
          {saved && <span className="saved-note">Saved ✓</span>}
        </div>
      </form>

      <section className="admin-card demo-card">
        <h2>Demo products</h2>
        <p className="admin-hint">
          Adds {seedProducts.length} demo pieces — ten in each section, with real photos —
          so the shop looks full while you test. Pieces already in your shop are skipped;
          edit or delete any of them later from Products.
        </p>
        <div className="form-actions">
          <button
            className="admin-button primary"
            disabled={demo.working}
            onClick={loadDemo}
            type="button"
          >
            <PackagePlus size={16} />
            {demo.working ? ' Uploading…' : ' Add demo products'}
          </button>
          {demo.message && (
            <span className={demo.failed ? 'admin-error' : 'saved-note'}>{demo.message}</span>
          )}
        </div>
      </section>

      {!firebaseEnabled && (
      <section className="admin-card danger-zone">
        <h2>Start over</h2>
        <p className="admin-hint">
          Put the shop back to its starting demo data. Useful after testing.
        </p>
        <button className="admin-button danger" onClick={reset} type="button">
          <RotateCcw size={16} /> Reset shop data
        </button>
      </section>
      )}
    </div>
  )
}
