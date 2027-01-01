import { useState } from 'react'
import { Settings2 } from 'lucide-react'
import { getBookings, isBookingAdmin, signInUser, updateBooking } from './bookingApi'

const OWNER = 'sunshinevns991-creator'
const REPO = 'sunshine-kashi-travels'
const CONFIG_PATH = 'src/siteConfig.json'
const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents`

function publicImage(path) {
  if (!path || /^(https?:|data:|blob:)/i.test(path)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

function decodeContent(content) {
  const binary = atob(content.replace(/\n/g, ''))
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function encodeContent(content) {
  return encodeBytes(new TextEncoder().encode(content))
}

function encodeBytes(bytes) {
  let binary = ''
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000))
  }
  return btoa(binary)
}

async function githubRequest(path, token, options = {}) {
  const response = await fetch(`${API}/${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.message || `GitHub returned ${response.status}`)
  }
  return result
}

function printBookingBill(booking) {
  const html = `
    <html><head><title>Sunshine Kashi Travels - Booking Invoice</title>
    <style>body{font-family:Arial,sans-serif;margin:40px;color:#222}h1{color:#7a2020}.card{border:1px solid #ddd;border-radius:12px;padding:20px}.row{display:flex;justify-content:space-between;border-bottom:1px solid #eee;padding:8px 0}button{margin-top:20px;padding:10px 16px}@media print{button{display:none}}</style></head>
    <body><h1>Sunshine Kashi Travels</h1><h2>Booking Invoice / Receipt</h2><div class="card">
    <div class="row"><span>Receipt Number</span><b>${booking.receipt_number || '-'}</b></div>
    <div class="row"><span>Booking ID</span><b>${String(booking.id).slice(0, 8).toUpperCase()}</b></div>
    <div class="row"><span>Customer</span><b>${booking.customer_name || ''}</b></div>
    <div class="row"><span>Address</span><b>${booking.customer_address || '-'}</b></div>
    <div class="row"><span>Mobile</span><b>${booking.phone || ''}</b></div>
    <div class="row"><span>Package / Room</span><b>${booking.package_name || ''} / ${booking.room_category || '-'}</b></div>
    <div class="row"><span>Travel / Stay</span><b>${booking.travel_date || ''} to ${booking.end_date || '-'}</b></div>
    <div class="row"><span>Nights</span><b>${booking.nights || 1}</b></div>
    <div class="row"><span>Rooms / Guests</span><b>${booking.rooms || 1} / ${booking.guests || 1}</b></div>
    <div class="row"><span>Total Amount</span><b>₹${Number(booking.amount || 0).toLocaleString('en-IN')}</b></div>
    <div class="row"><span>Received Amount</span><b>₹${Number(booking.paid_amount || 0).toLocaleString('en-IN')}</b></div>
    <div class="row"><span>Payment Status</span><b>${booking.payment_status || 'pending'}</b></div>
    <div class="row"><span>Payment Choice</span><b>${booking.payment_choice === 'full' ? 'Full payment' : 'Advance payment'}</b></div>
    <div class="row"><span>Booking Status</span><b>${booking.status}</b></div>
    </div><button onclick="window.print()">Print / Save PDF</button></body></html>`
  const printWindow = window.open('', '_blank', 'width=900,height=700')
  if (!printWindow) return
  printWindow.document.write(html)
  printWindow.document.close()
}

function TextField({ label, value, onChange, placeholder, type = 'text', help }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-stone-700">{label}</span>
      <input
        type={type}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-3 text-base text-stone-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
      />
      {help && <span className="mt-1 block text-xs text-stone-500">{help}</span>}
    </label>
  )
}

function ImageField({ label, value, onChange, onUpload, preview }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-stone-700">{label}</label>
      {preview && (
        <img src={preview} alt={`${label} preview`} className="mt-2 h-36 w-full rounded-xl object-cover" />
      )}
      <TextField
        label="Photo path"
        value={value}
        onChange={onChange}
        placeholder="/images/photo.jpg"
        help="Choose an image file to fill in its path automatically."
      />
      <label className="mt-2 inline-flex cursor-pointer items-center rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-maroon hover:bg-cream">
        Choose photo from your device
        <input
          className="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onUpload(file)
            event.target.value = ''
          }}
        />
      </label>
    </div>
  )
}

export default function Admin() {
  const [token, setToken] = useState('')
  const [config, setConfig] = useState(null)
  const [sha, setSha] = useState('')
  const [uploads, setUploads] = useState({})
  const [previews, setPreviews] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [bookingEmail, setBookingEmail] = useState('')
  const [bookingPassword, setBookingPassword] = useState('')
  const [bookingSession, setBookingSession] = useState(null)
  const [bookingRows, setBookingRows] = useState([])
  const [bookingMessage, setBookingMessage] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [bookingBusy, setBookingBusy] = useState(false)

  function updateConfig(key, value) {
    setConfig((current) => ({ ...current, [key]: value }))
  }

  function setPhoto(key, value) {
    updateConfig(key, value)
    setPreviews((current) => ({ ...current, [key]: '' }))
  }

  function choosePhoto(key, file) {
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    if (file.size > 1_500_000) {
      setError('Each image must be smaller than 1.5 MB.')
      return
    }
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `public/images/${Date.now()}-${key.replace(/[^a-z0-9]+/gi, '-')}.${extension}`
    setUploads((current) => ({ ...current, [path]: file }))
    setPreviews((current) => ({ ...current, [key]: URL.createObjectURL(file) }))
    updateConfig(key, `/${path.replace(/^public\//, '')}`)
    setError('')
  }

  function choosePackagePhotos(index, files) {
    const currentPackage = config.packages[index]
    const currentImages = currentPackage.images?.length
      ? currentPackage.images
      : currentPackage.image
        ? [currentPackage.image]
        : []
    const selectedFiles = Array.from(files)

    if (selectedFiles.some((file) => !file.type.startsWith('image/') || file.size > 1_500_000)) {
      setError('Each file must be an image smaller than 1.5 MB.')
      return
    }

    const newPaths = selectedFiles.map((file, fileIndex) => {
      const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `public/images/${Date.now()}-${index}-${fileIndex}-${Math.random().toString(36).slice(2, 8)}.${extension}`
      setUploads((current) => ({ ...current, [path]: file }))
      setPreviews((current) => ({ ...current, [path]: URL.createObjectURL(file) }))
      return `/${path.replace(/^public\//, '')}`
    })

    updatePackage(index, 'images', [...currentImages, ...newPaths])
    setError('')
  }

  function removePackagePhoto(index, path) {
    const item = config.packages[index]
    const images = item.images?.length ? item.images : item.image ? [item.image] : []
    updatePackage(index, 'images', images.filter((image) => image !== path))
    setUploads((current) => {
      const remaining = { ...current }
      delete remaining[`public${path}`]
      return remaining
    })
    setPreviews((current) => {
      const remaining = { ...current }
      if (remaining[path]) URL.revokeObjectURL(remaining[path])
      delete remaining[path]
      return remaining
    })
  }

  function chooseRoomPhotos(packageIndex, roomIndex, files) {
    const item = config.packages[packageIndex]
    const room = (item.roomCategories || [])[roomIndex]
    if (!room) return
    const currentImages = room.images?.length ? room.images : room.image ? [room.image] : []
    const selectedFiles = Array.from(files)
    if (selectedFiles.some((file) => !file.type.startsWith('image/') || file.size > 1_500_000)) {
      setError('Each room photo must be an image smaller than 1.5 MB.')
      return
    }
    const newPaths = selectedFiles.map((file, fileIndex) => {
      const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `public/images/${Date.now()}-${packageIndex}-${roomIndex}-${fileIndex}-${Math.random().toString(36).slice(2, 8)}.${extension}`
      setUploads((current) => ({ ...current, [path]: file }))
      setPreviews((current) => ({ ...current, [path]: URL.createObjectURL(file) }))
      return `/${path.replace(/^public\//, '')}`
    })
    updateRoomCategory(packageIndex, roomIndex, 'images', [...currentImages, ...newPaths])
    setError('')
  }

  function removeRoomPhoto(packageIndex, roomIndex, path) {
    const room = (config.packages[packageIndex].roomCategories || [])[roomIndex]
    const images = room.images?.length ? room.images : room.image ? [room.image] : []
    updateRoomCategory(packageIndex, roomIndex, 'images', images.filter((image) => image !== path))
  }

  async function connect(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('Loading website settings from GitHub...')
    try {
      const result = await githubRequest(CONFIG_PATH, token)
      setConfig(JSON.parse(decodeContent(result.content)))
      setSha(result.sha)
      setMessage('Admin sign-in successful. Edit the details and select Publish.')
    } catch (requestError) {
      setError(`Connection failed: ${requestError.message}. The token needs Contents: Read and write access to this repository.`)
      setMessage('')
    } finally {
      setBusy(false)
    }
  }

  async function publish() {
    setBusy(true)
    setError('')
    setMessage('Publishing changes. Please keep this window open…')
    try {
      const pendingUploads = Object.entries(uploads)
      for (const [path, file] of pendingUploads) {
        const fileContent = encodeBytes(new Uint8Array(await file.arrayBuffer()))
        await githubRequest(path, token, {
          method: 'PUT',
          body: JSON.stringify({
            message: `Add website photo ${file.name}`,
            content: fileContent,
            branch: 'main',
          }),
        })
        setUploads((current) => {
          const remaining = { ...current }
          delete remaining[path]
          return remaining
        })
      }
      const result = await githubRequest(CONFIG_PATH, token, {
        method: 'PUT',
        body: JSON.stringify({
          message: 'Update Sunshine Kashi Travels website details',
          content: encodeContent(JSON.stringify(config, null, 2) + '\n'),
          sha,
          branch: 'main',
        }),
      })
      setSha(result.content.sha)
      setUploads({})
      setPreviews({})
      setMessage('Published! The website should update with the new details in a few minutes.')
    } catch (requestError) {
      setError(`Publish failed: ${requestError.message}. Do not reload this page; your edits are still here.`)
      setMessage('')
    } finally {
      setBusy(false)
    }
  }

  function disconnect() {
    setToken('')
    setConfig(null)
    setSha('')
    setUploads({})
    setPreviews({})
    setBookingSession(null)
    setBookingRows([])
    setBookingPassword('')
    setMessage('Disconnected from GitHub. Your token was not saved in the browser.')
    setError('')
  }

  function updatePackage(index, key, value) {
    const packages = config.packages.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [key]: value } : item,
    )
    updateConfig('packages', packages)
  }

  function updateRoomCategory(packageIndex, roomIndex, key, value) {
    const item = config.packages[packageIndex]
    const roomCategories = (item.roomCategories || []).map((room, index) =>
      index === roomIndex ? { ...room, [key]: value } : room,
    )
    updatePackage(packageIndex, 'roomCategories', roomCategories)
  }

  function updateVideo(index, key, value) {
    const videos = config.videos.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [key]: value } : item,
    )
    updateConfig('videos', videos)
  }

  async function loginToBookings(event) {
    event.preventDefault()
    setBookingBusy(true)
    setBookingError('')
    setBookingMessage('')
    try {
      const session = await signInUser(config, bookingEmail, bookingPassword)
      if (!session.access_token) {
        setBookingMessage('Email verification is required. Check your inbox, then sign in again.')
        return
      }
      const isAdmin = await isBookingAdmin(config, session.access_token)
      if (!isAdmin) {
        throw new Error('This account is not authorized as a booking admin. Add the verified admin email to the Supabase booking_admins table.')
      }
      const rows = await getBookings(config, session.access_token)
      setBookingSession(session)
      setBookingRows(rows)
      setBookingPassword('')
      setBookingMessage(rows.length === 0
        ? 'There are no booking requests yet. If you expected requests, allowlist the admin email in Supabase.'
        : `${rows.length} booking request(s) loaded.`)
    } catch (requestError) {
      setBookingError(`Sign-in failed: ${requestError.message}`)
    } finally {
      setBookingBusy(false)
    }
  }

  async function setBookingStatus(id, status) {
    setBookingBusy(true)
    setBookingError('')
    setBookingMessage('')
    try {
      const updated = await updateBooking(config, bookingSession.access_token, id, status)
      if (!updated.length) {
        throw new Error('The booking was not updated. Check that this email is listed in Supabase booking_admins.')
      }
      setBookingRows((current) => current.map((booking) => booking.id === id ? updated[0] : booking))
      setBookingMessage(`Booking ${status === 'confirmed' ? 'confirmed' : 'cancelled'}.`)
    } catch (requestError) {
      setBookingError(requestError.message)
    } finally {
      setBookingBusy(false)
    }
  }

  async function setPaymentStatus(booking, status) {
    setBookingBusy(true)
    setBookingError('')
    setBookingMessage('')
    try {
      const receiptNumber = booking.receipt_number || `SKT-${String(booking.id).slice(0, 8).toUpperCase()}`
      const paymentReference = prompt('Enter UPI/bank UTR or transaction reference', booking.payment_reference || '') || booking.payment_reference || ''
      const paidAmount = status === 'paid'
        ? Number(booking.amount || 0)
        : status === 'part_paid'
          ? Number(prompt('Enter the amount received', booking.paid_amount || '') || 0)
          : 0
      if (status === 'part_paid' && (!paidAmount || paidAmount < 0)) throw new Error('Valid received amount likhein.')
      const updated = await updateBooking(config, bookingSession.access_token, booking.id, {
        payment_status: status,
        paid_amount: paidAmount,
        receipt_number: receiptNumber,
        payment_reference: paymentReference,
      })
      if (!updated.length) throw new Error('Payment status save nahi hua.')
      setBookingRows((current) => current.map((row) => row.id === booking.id ? updated[0] : row))
      setBookingMessage(status === 'paid' ? 'Payment received and receipt number saved.' : 'Payment status updated.')
    } catch (requestError) {
      setBookingError(requestError.message)
    } finally {
      setBookingBusy(false)
    }
  }

  async function refreshBookings() {
    setBookingBusy(true)
    setBookingError('')
    try {
      const rows = await getBookings(config, bookingSession.access_token)
      setBookingRows(rows)
      setBookingMessage(`${rows.length} booking request(s) loaded.`)
    } catch (requestError) {
      setBookingError(`Could not load bookings: ${requestError.message}`)
    } finally {
      setBookingBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#fffaf2] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <a href="./" className="inline-flex items-center rounded-full bg-white px-4 py-2 text-sm font-bold text-maroon shadow-sm">← Back to website</a>
        <header className="py-7">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-600">Sunshine Kashi Travels · Admin</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-maroon sm:text-4xl">Your website, your way</h1>
          <p className="mt-2 max-w-2xl leading-6 text-stone-600">Update rates, packages, photos, videos and contact details without writing code.</p>
        </header>

        {!config ? (
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-maroon">
              <Settings2 size={24} />
            </div>
            <h2 className="font-serif text-2xl font-bold text-maroon">Admin login</h2>
            <p className="mt-3 text-sm leading-6 text-stone-600">
              For a secure connection, your GitHub token stays in this tab's memory only. It is not saved and will be cleared when you sign out or close the tab.
            </p>
            <ol className="my-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-stone-700">
              <li><a className="font-bold text-blue-700 underline" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">Create a fine-grained token on GitHub</a> (sign in to your GitHub account if prompted).</li>
              <li>Name your token, choose an expiry date, and select <b>Only select repositories</b> → <b>sunshine-kashi-travels</b>.</li>
              <li>Under <b>Repository permissions → Contents</b>, select <b>Read and write</b>. Generate and copy the token.</li>
              <li>Paste the token below and select <b>Admin Login</b>. Never share your token.</li>
            </ol>
            <form onSubmit={connect} className="space-y-4">
              <TextField label="GitHub access token" value={token} onChange={setToken} placeholder="github_pat_..." type="password" />
              <button disabled={busy || !token} className="w-full rounded-xl bg-maroon px-5 py-3.5 font-bold text-white transition hover:bg-[#742929] disabled:opacity-50">
                {busy ? 'Signing in…' : 'Admin Login'}
              </button>
            </form>
          </section>
        ) : (
          <div className="space-y-5">
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
              <div>
                <p className="font-bold text-green-900">Admin logged in</p>
                <p className="text-sm text-green-800">A secure session is active in this tab.</p>
              </div>
              <button type="button" onClick={disconnect} disabled={busy} className="rounded-xl border border-green-700 px-4 py-2 text-sm font-bold text-green-900 disabled:opacity-50">Logout</button>
            </section>
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="font-serif text-2xl font-bold text-maroon">Business and contact details</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <TextField label="Business name" value={config.businessName} onChange={(value) => updateConfig('businessName', value)} />
                <TextField label="WhatsApp number (include country code)" value={config.whatsappNumber} onChange={(value) => updateConfig('whatsappNumber', value.replace(/\D/g, ''))} placeholder="918543072031" />
                <TextField label="Instagram link" value={config.instagramUrl} onChange={(value) => updateConfig('instagramUrl', value)} placeholder="https://instagram.com/..." />
                <TextField label="YouTube channel link" value={config.youtubeUrl} onChange={(value) => updateConfig('youtubeUrl', value)} placeholder="https://youtube.com/@..." />
                <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <h3 className="font-bold text-maroon">Online booking connection (Supabase)</h3>
                  <p className="mt-1 text-sm leading-6 text-stone-600">The project URL and anon/publishable key are public website settings. Never enter a service-role key or bank details here. Select Publish below to save.</p>
                </div>
                <div className="sm:col-span-2">
                  <TextField label="Supabase Project URL" value={config.bookingBackendUrl} onChange={(value) => updateConfig('bookingBackendUrl', value)} placeholder="https://your-project.supabase.co" />
                </div>
                <div className="sm:col-span-2">
                  <TextField label="Supabase anon / publishable key" value={config.bookingAnonKey} onChange={(value) => updateConfig('bookingAnonKey', value)} placeholder="sb_publishable_... or anon key" />
                </div>
                <div className="sm:col-span-2 rounded-xl border border-green-200 bg-green-50 p-4">
                  <h3 className="font-bold text-maroon">Payment and bank details</h3>
                  <p className="mt-1 text-sm leading-6 text-stone-600">Bank and UPI details may be shown on the website for manual payments. Do not enter payment gateway secret keys in this editor.</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <TextField label="UPI ID" value={config.paymentDetails?.upiId} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), upiId: value })} placeholder="sunshine@upi" />
                    <TextField label="UPI QR image path" value={config.paymentDetails?.qrImage} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), qrImage: value })} placeholder="/images/upi-qr.jpg" />
                    <TextField label="Advance payment percentage" value={config.paymentDetails?.advancePercentage ?? 20} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), advancePercentage: Math.min(100, Math.max(1, Number(value.replace(/\D/g, '')) || 20)) })} type="number" />
                    <TextField label="Bank account holder name" value={config.paymentDetails?.accountName} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), accountName: value })} />
                    <TextField label="Bank name" value={config.paymentDetails?.bankName} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), bankName: value })} />
                    <TextField label="Account number" value={config.paymentDetails?.accountNumber} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), accountNumber: value })} />
                    <TextField label="IFSC code" value={config.paymentDetails?.ifsc} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), ifsc: value.toUpperCase() })} />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <TextField label="Main website description" value={config.heroSubtitle} onChange={(value) => updateConfig('heroSubtitle', value)} />
                </div>
                <TextField label="Main heading - first line" value={config.heroTitleLine1} onChange={(value) => updateConfig('heroTitleLine1', value)} />
                <TextField label="Main heading - highlighted text" value={config.heroTitleHighlight} onChange={(value) => updateConfig('heroTitleHighlight', value)} />
              </div>
              <div className="mt-5 grid gap-4">
                <ImageField label="Business logo" value={config.brandLogo} onChange={(value) => setPhoto('brandLogo', value)} onUpload={(file) => choosePhoto('brandLogo', file)} preview={previews.brandLogo || publicImage(config.brandLogo)} />
                <ImageField label="Main banner image" value={config.heroImage} onChange={(value) => setPhoto('heroImage', value)} onUpload={(file) => choosePhoto('heroImage', file)} preview={previews.heroImage || publicImage(config.heroImage)} />
                <ImageField label="Temple photo" value={config.templeImage} onChange={(value) => setPhoto('templeImage', value)} onUpload={(file) => choosePhoto('templeImage', file)} preview={previews.templeImage || publicImage(config.templeImage)} />
                <ImageField label="Journey photo" value={config.journeyImage} onChange={(value) => setPhoto('journeyImage', value)} onUpload={(file) => choosePhoto('journeyImage', file)} preview={previews.journeyImage || publicImage(config.journeyImage)} />
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-maroon">Customer booking requests</h2>
                  <p className="mt-1 text-sm leading-6 text-stone-600">Review each customer request before confirming it. Customers can see the status in their account.</p>
                </div>
                {bookingSession && (
                  <button type="button" disabled={bookingBusy} onClick={refreshBookings} className="rounded-xl border border-maroon px-4 py-2 text-sm font-bold text-maroon disabled:opacity-50">Refresh</button>
                )}
              </div>
              {!config.bookingBackendUrl?.trim() || !config.bookingAnonKey?.trim() ? (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-stone-700">Add the Supabase Project URL and anon/publishable key above, then select Publish.</p>
              ) : !bookingSession ? (
                <form onSubmit={loginToBookings} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <TextField label="Admin Supabase email" value={bookingEmail} onChange={setBookingEmail} type="email" placeholder="Your admin email" />
                  <TextField label="Password" value={bookingPassword} onChange={setBookingPassword} type="password" placeholder="Supabase account password" />
                  <button disabled={bookingBusy || !bookingEmail || !bookingPassword} className="rounded-xl bg-maroon px-4 py-3 font-bold text-white disabled:opacity-50 sm:col-span-2">
                    {bookingBusy ? 'Signing in…' : 'Open booking inbox'}
                  </button>
                  <p className="text-xs leading-5 text-stone-500 sm:col-span-2">Verify this email in Supabase Authentication and add it to the `booking_admins` table. Setup: <a href="https://github.com/sunshinevns991-creator/sunshine-kashi-travels/blob/main/supabase-bookings.sql" target="_blank" rel="noreferrer" className="font-bold text-blue-700 underline">booking setup instructions</a>.</p>
                </form>
              ) : (
                <>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-900">
                    <span>Booking inbox: {bookingSession.user.email}</span>
                    <button type="button" onClick={() => { setBookingSession(null); setBookingRows([]); setBookingMessage('You have signed out of the booking inbox.') }} className="font-bold underline">Sign out of inbox</button>
                  </div>
                  {bookingRows.length === 0 ? (
                    <p className="mt-4 rounded-xl bg-stone-50 p-4 text-sm leading-6 text-stone-600">No booking requests are shown. If customers have submitted requests, add your exact verified admin email to `booking_admins` in Supabase.</p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {bookingRows.map((booking) => (
                        <article key={booking.id} className="rounded-xl border border-stone-200 bg-[#fffdfa] p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="font-bold text-maroon">{booking.package_name} · {booking.package_price}</h3>
                              <p className="mt-1 text-sm text-stone-700">{booking.customer_name} · {booking.phone}</p>
                              {booking.customer_address && <p className="text-sm text-stone-600">Address: {booking.customer_address}</p>}
                              <p className="text-sm text-stone-600">Room type: {booking.room_category || '-'} · Rooms: {booking.rooms || 1} · Guests: {booking.guests} · Check-in: {booking.travel_date} · Check-out: {booking.end_date || '-'} · Nights: {booking.nights || 1}</p>
                              <p className="text-sm text-stone-600">Total: ₹{Number(booking.amount || 0).toLocaleString('en-IN')} · Received: ₹{Number(booking.paid_amount || 0).toLocaleString('en-IN')} · Receipt: {booking.receipt_number || '-'}</p>
                              {booking.payment_reference && <p className="text-sm text-stone-600">Payment reference / UTR: {booking.payment_reference}</p>}
                              <p className="text-sm text-stone-600">Payment choice: {booking.payment_choice === 'full' ? 'Full payment' : 'Advance payment'}</p>
                              {booking.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-stone-700">Note: {booking.notes}</p>}
                              <p className={`mt-2 text-sm font-bold ${booking.status === 'confirmed' ? 'text-green-700' : booking.status === 'cancelled' ? 'text-red-700' : 'text-amber-700'}`}>Status: {booking.status === 'confirmed' ? 'Confirmed' : booking.status === 'cancelled' ? 'Cancelled' : 'Pending confirmation'}</p>
                              <p className="mt-1 text-sm font-bold text-blue-800">Payment: {booking.payment_status || 'pending'}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {booking.status === 'pending' && (
                                <>
                                  <button type="button" disabled={bookingBusy} onClick={() => setBookingStatus(booking.id, 'confirmed')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-50">Confirm</button>
                                  <button type="button" disabled={bookingBusy} onClick={() => setBookingStatus(booking.id, 'cancelled')} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-bold text-red-700 disabled:opacity-50">Cancel</button>
                                </>
                              )}
                              {booking.status === 'confirmed' && (
                                <>
                                  <button type="button" disabled={bookingBusy} onClick={() => setPaymentStatus(booking, 'paid')} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-50">Mark Paid</button>
                                  <button type="button" disabled={bookingBusy} onClick={() => setPaymentStatus(booking, 'part_paid')} className="rounded-lg border border-blue-700 px-3 py-2 text-sm font-bold text-blue-800 disabled:opacity-50">Part Payment</button>
                                </>
                              )}
                              <button type="button" onClick={() => printBookingBill(booking)} className="rounded-lg border border-maroon px-3 py-2 text-sm font-bold text-maroon">Print Bill</button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
              {(bookingMessage || bookingError) && (
                <p className={`mt-3 rounded-xl p-3 text-sm leading-6 ${bookingError ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`} role="status">
                  {bookingError || bookingMessage}
                </p>
              )}
              <p className="mt-3 text-xs leading-5 text-stone-500">Online payment is not enabled yet. Contact the customer separately to arrange payment after confirming a booking. Never add bank or UPI secrets to the website.</p>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-bold text-maroon">Tour packages</h2>
                <button
                  type="button"
                  onClick={() => updateConfig('packages', [...config.packages, { name: '', duration: '', location: '', price: '', description: '', details: '', amenities: [], roomCategories: [], images: ['/images/varanasi.svg'] }])}
                  className="rounded-xl border border-maroon px-3 py-2 text-sm font-bold text-maroon"
                >+ Add package</button>
              </div>
              <div className="mt-5 space-y-5">
                {config.packages.map((item, index) => (
                  <article key={`package-${index}`} className="rounded-xl border border-stone-200 bg-[#fffdfa] p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="font-bold text-maroon">Package {index + 1}</h3>
                      <button
                        type="button"
                        onClick={() => updateConfig('packages', config.packages.filter((_, itemIndex) => itemIndex !== index))}
                        className="text-sm font-semibold text-red-700 underline"
                      >Remove package</button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        ['name', 'Package name', 'Kashi Darshan'],
                        ['duration', 'Duration', '2 Nights / 3 Days'],
                        ['location', 'Destination', 'Varanasi'],
                        ['price', 'Price', '₹7,999'],
                      ].map(([key, label, placeholder]) => (
                        <TextField key={key} label={label} value={item[key]} placeholder={placeholder} onChange={(value) => updatePackage(index, key, value)} />
                      ))}
                      <div className="sm:col-span-2">
                        <label className="block">
                          <span className="text-sm font-semibold text-stone-700">Short description</span>
                          <textarea
                            rows="3"
                            value={item.description ?? ''}
                            onChange={(event) => updatePackage(index, 'description', event.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                          />
                        </label>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block">
                          <span className="text-sm font-semibold text-stone-700">Hotel or package amenities</span>
                          <p className="mt-1 text-xs leading-5 text-stone-500">Separate each amenity with a comma or a new line. Example: Free Wi-Fi, TV, Parking, AC, Water heater.</p>
                          <textarea
                            rows="3"
                            value={(item.amenities || []).join(', ')}
                            onChange={(event) => updatePackage(index, 'amenities', event.target.value.split(/[,\n]/).map((amenity) => amenity.trim()).filter(Boolean))}
                            placeholder="Free Wi-Fi, TV, Parking, AC, Geyser..."
                            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                          />
                        </label>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block">
                          <span className="text-sm font-semibold text-stone-700">Full customer-facing description</span>
                          <p className="mt-1 text-xs leading-5 text-stone-500">Add details about rooms, check-in, meals, location, included services or important terms.</p>
                          <textarea
                            rows="5"
                            value={item.details ?? ''}
                            onChange={(event) => updatePackage(index, 'details', event.target.value)}
                            placeholder="Enter full details about the hotel or package..."
                            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                          />
                        </label>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-stone-700">Room types and rates</p>
                            <p className="mt-1 text-xs text-stone-500">Add a separate name, rate, occupancy and description for each room type.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => updatePackage(index, 'roomCategories', [
                              ...(item.roomCategories || []),
                              { name: '', rate: '', occupancy: '', description: '', inventory: '', image: '', images: [] },
                            ])}
                            className="rounded-xl border border-maroon px-3 py-2 text-sm font-bold text-maroon"
                          >+ Room category</button>
                        </div>
                        <div className="mt-3 space-y-3">
                          {(item.roomCategories || []).map((room, roomIndex) => (
                            <div key={`room-${index}-${roomIndex}`} className="rounded-xl border border-stone-200 bg-white p-3">
                              <div className="mb-3 flex items-center justify-between">
                                <h4 className="text-sm font-bold text-maroon">Room {roomIndex + 1}</h4>
                                <button
                                  type="button"
                                  onClick={() => updatePackage(index, 'roomCategories', (item.roomCategories || []).filter((_, filterIndex) => filterIndex !== roomIndex))}
                                  className="text-xs font-semibold text-red-700 underline"
                                >Remove room type</button>
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <TextField label="Room type name" value={room.name} onChange={(value) => updateRoomCategory(index, roomIndex, 'name', value)} placeholder="Deluxe Room" />
                                <TextField label="Rate per room / night" value={room.rate} onChange={(value) => updateRoomCategory(index, roomIndex, 'rate', value)} placeholder="₹2,999" />
                                <TextField label="Occupancy / beds" value={room.occupancy} onChange={(value) => updateRoomCategory(index, roomIndex, 'occupancy', value)} placeholder="2 adults + 1 child" />
                                <TextField label="Number of rooms available" value={room.inventory} onChange={(value) => updateRoomCategory(index, roomIndex, 'inventory', value.replace(/\D/g, ''))} type="number" placeholder="10" />
                                <TextField label="Room photo path" value={room.images?.[0] || room.image} onChange={(value) => updateRoomCategory(index, roomIndex, 'image', value)} placeholder="/images/room.jpg" />
                                <div className="sm:col-span-2">
                                  <label className="block">
                                    <span className="text-sm font-semibold text-stone-700">Full room description</span>
                                    <textarea
                                      rows="3"
                                      value={room.description ?? ''}
                                      onChange={(event) => updateRoomCategory(index, roomIndex, 'description', event.target.value)}
                                      placeholder="AC, double bed, lake view, breakfast..."
                                      className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                                    />
                                  </label>
                                </div>
                                <div className="sm:col-span-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-stone-700">Photos for this room type</p>
                                    <label className="inline-flex cursor-pointer items-center rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-maroon">
                                      + Choose room photos
                                      <input
                                        className="sr-only"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        multiple
                                        onChange={(event) => {
                                          if (event.target.files?.length) chooseRoomPhotos(index, roomIndex, event.target.files)
                                          event.target.value = ''
                                        }}
                                      />
                                    </label>
                                  </div>
                                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    {(room.images?.length ? room.images : room.image ? [room.image] : []).map((path, photoIndex) => (
                                      <div key={`${path}-${photoIndex}`} className="relative overflow-hidden rounded-xl border border-stone-200">
                                        <img src={previews[path] || publicImage(path)} alt={`${room.name} photo ${photoIndex + 1}`} className="h-28 w-full object-cover" />
                                        <button
                                          type="button"
                                          onClick={() => removeRoomPhoto(index, roomIndex, path)}
                                          className="absolute right-1 top-1 rounded-full bg-white/95 px-2 py-1 text-xs font-bold text-red-700 shadow"
                                        >Remove</button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-stone-700">Package photos</p>
                            <p className="mt-1 text-xs text-stone-500">Select as many photos as you need; there is no package photo limit. Each photo must be smaller than 1.5 MB.</p>
                          </div>
                          <label className="inline-flex cursor-pointer items-center rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-maroon hover:bg-cream">
                            + Choose photos
                            <input
                              className="sr-only"
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              multiple
                              onChange={(event) => {
                                if (event.target.files?.length) choosePackagePhotos(index, event.target.files)
                                event.target.value = ''
                              }}
                            />
                          </label>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                          {(item.images?.length ? item.images : item.image ? [item.image] : []).map((path, photoIndex) => (
                            <div key={`${path}-${photoIndex}`} className="relative overflow-hidden rounded-xl border border-stone-200">
                              <img src={previews[path] || publicImage(path)} alt={`${item.name} photo ${photoIndex + 1}`} className="h-28 w-full object-cover" />
                              <span className="absolute bottom-1 left-1 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{photoIndex + 1}</span>
                              <button
                                type="button"
                                onClick={() => removePackagePhoto(index, path)}
                                className="absolute right-1 top-1 rounded-full bg-white/95 px-2 py-1 text-xs font-bold text-red-700 shadow"
                                aria-label={`Remove photo ${photoIndex + 1}`}
                              >Remove</button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-maroon">YouTube videos</h2>
                  <p className="mt-1 text-sm text-stone-600">Paste the full YouTube video link here.</p>
                </div>
                <button
                  type="button"
                  onClick={() => updateConfig('videos', [...config.videos, { title: '', videoId: '' }])}
                  className="shrink-0 rounded-xl border border-maroon px-3 py-2 text-sm font-bold text-maroon"
                >+ Video</button>
              </div>
              <div className="mt-4 space-y-4">
                {config.videos.map((video, index) => (
                  <div key={`video-${index}`} className="rounded-xl border border-stone-200 bg-[#fffdfa] p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-bold text-maroon">Video {index + 1}</h3>
                      <button type="button" onClick={() => updateConfig('videos', config.videos.filter((_, videoIndex) => videoIndex !== index))} className="text-sm font-semibold text-red-700 underline">Remove</button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextField label="Video title" value={video.title} onChange={(value) => updateVideo(index, 'title', value)} />
                      <TextField label="YouTube video URL or ID" value={video.videoId} onChange={(value) => updateVideo(index, 'videoId', value)} placeholder="https://youtu.be/..." />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="sticky bottom-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xl">
              <button onClick={publish} disabled={busy} className="w-full rounded-xl bg-amber-500 px-5 py-4 text-lg font-extrabold text-maroon disabled:opacity-50">
                {busy ? 'Please wait…' : 'Publish changes to website'}
              </button>
            </section>
          </div>
        )}

        {(message || error) && (
          <div className={`mt-4 rounded-xl p-4 text-sm leading-6 ${error ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`} role="status">
            {error || message}
          </div>
        )}
        <p className="py-6 text-center text-xs leading-5 text-stone-500">The website may take 1–2 minutes to update after publishing. Your token stays in this tab; never share it.</p>
      </div>
    </main>
  )
}
