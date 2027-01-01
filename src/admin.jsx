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
    <div class="row"><span>Rooms / Guests</span><b>${booking.rooms || 1} / ${booking.guests || 1}</b></div>
    <div class="row"><span>Total Amount</span><b>₹${Number(booking.amount || 0).toLocaleString('en-IN')}</b></div>
    <div class="row"><span>Received Amount</span><b>₹${Number(booking.paid_amount || 0).toLocaleString('en-IN')}</b></div>
    <div class="row"><span>Payment Status</span><b>${booking.payment_status || 'pending'}</b></div>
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
        help="Aap photo file chunenge to path khud set ho jayega."
      />
      <label className="mt-2 inline-flex cursor-pointer items-center rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-maroon hover:bg-cream">
        Phone se photo chunein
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
      setError('Kripya photo file chunein.')
      return
    }
    if (file.size > 1_500_000) {
      setError('Photo 1.5 MB se chhoti honi chahiye.')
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
      setError('Har photo image honi chahiye aur 1.5 MB se chhoti honi chahiye.')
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

  async function connect(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('GitHub se website settings load ho rahi hain...')
    try {
      const result = await githubRequest(CONFIG_PATH, token)
      setConfig(JSON.parse(decodeContent(result.content)))
      setSha(result.sha)
      setMessage('Admin login successful. Ab details edit karke Publish dabayein.')
    } catch (requestError) {
      setError(`Connect nahi hua: ${requestError.message}. Token mein is repository ka Contents: Read and write access zaroori hai.`)
      setMessage('')
    } finally {
      setBusy(false)
    }
  }

  async function publish() {
    setBusy(true)
    setError('')
    setMessage('Changes publish ho rahe hain. Is window ko band na karein...')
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
      setMessage('Publish ho gaya! Website kuch minute mein naye details ke saath update ho jayegi.')
    } catch (requestError) {
      setError(`Publish nahi hua: ${requestError.message}. Page ko reload na karein; details abhi yahin hain.`)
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
    setMessage('GitHub se disconnect ho gaya. Token browser mein save nahi kiya gaya tha.')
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
        setBookingMessage('Email verification zaroori hai. Inbox check karke dobara login karein.')
        return
      }
      const isAdmin = await isBookingAdmin(config, session.access_token)
      if (!isAdmin) {
        throw new Error('Yeh login booking admin ke roop mein allow nahi hai. Supabase booking_admins mein verified admin email add karein.')
      }
      const rows = await getBookings(config, session.access_token)
      setBookingSession(session)
      setBookingRows(rows)
      setBookingPassword('')
      setBookingMessage(rows.length === 0
        ? 'Abhi booking request nahi hai. Agar booking honi chahiye, Supabase mein admin email allowlist karein.'
        : `${rows.length} booking request mil gayi.`)
    } catch (requestError) {
      setBookingError(`Login nahi hua: ${requestError.message}`)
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
        throw new Error('Booking update nahi hui. Confirm karein ki yeh email Supabase booking_admins mein hai.')
      }
      setBookingRows((current) => current.map((booking) => booking.id === id ? updated[0] : booking))
      setBookingMessage(`Booking ${status === 'confirmed' ? 'confirm' : 'cancel'} ho gayi.`)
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
      const paidAmount = status === 'paid'
        ? Number(booking.amount || 0)
        : status === 'part_paid'
          ? Number(prompt('Paid / receive ki hui amount likhein', booking.paid_amount || '') || 0)
          : 0
      if (status === 'part_paid' && (!paidAmount || paidAmount < 0)) throw new Error('Valid received amount likhein.')
      const updated = await updateBooking(config, bookingSession.access_token, booking.id, {
        payment_status: status,
        paid_amount: paidAmount,
        receipt_number: receiptNumber,
      })
      if (!updated.length) throw new Error('Payment status save nahi hua.')
      setBookingRows((current) => current.map((row) => row.id === booking.id ? updated[0] : row))
      setBookingMessage(status === 'paid' ? 'Payment received aur receipt number save ho gaya.' : 'Payment status update ho gaya.')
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
      setBookingMessage(`${rows.length} booking request mil gayi.`)
    } catch (requestError) {
      setBookingError(`Bookings load nahi hui: ${requestError.message}`)
    } finally {
      setBookingBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#fffaf2] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <a href="./" className="inline-flex items-center rounded-full bg-white px-4 py-2 text-sm font-bold text-maroon shadow-sm">← Website par wapas jaayein</a>
        <header className="py-7">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-600">Sunshine Kashi Travels · Admin</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-maroon sm:text-4xl">Aapki website, aapke control mein</h1>
          <p className="mt-2 max-w-2xl leading-6 text-stone-600">Rate, package, photo, video aur contact details bina code likhe badlein.</p>
        </header>

        {!config ? (
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-maroon">
              <Settings2 size={24} />
            </div>
            <h2 className="font-serif text-2xl font-bold text-maroon">Admin login</h2>
            <p className="mt-3 text-sm leading-6 text-stone-600">
              Secure connection ke liye aapka GitHub token sirf is tab ke memory mein rahega. Login info save nahi hoti; logout ya tab band karne par clear ho jayegi.
            </p>
            <ol className="my-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-stone-700">
              <li><a className="font-bold text-blue-700 underline" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">GitHub par fine-grained token banayein</a> (sign in maange to apne GitHub account mein sign in karein).</li>
              <li>Token ka naam rakhein; expiry chunein aur <b>Only select repositories</b> mein <b>sunshine-kashi-travels</b> select karein.</li>
              <li><b>Repository permissions → Contents</b> ko <b>Read and write</b> karein, phir token generate karke copy karein.</li>
              <li>Token neeche paste karke <b>Admin Login</b> dabayein. Ise kisi ke saath share na karein.</li>
            </ol>
            <form onSubmit={connect} className="space-y-4">
              <TextField label="GitHub access token" value={token} onChange={setToken} placeholder="github_pat_..." type="password" />
              <button disabled={busy || !token} className="w-full rounded-xl bg-maroon px-5 py-3.5 font-bold text-white transition hover:bg-[#742929] disabled:opacity-50">
                {busy ? 'Login ho raha hai…' : 'Admin Login'}
              </button>
            </form>
          </section>
        ) : (
          <div className="space-y-5">
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
              <div>
                <p className="font-bold text-green-900">Admin logged in</p>
                <p className="text-sm text-green-800">Is tab mein secure session active hai.</p>
              </div>
              <button type="button" onClick={disconnect} disabled={busy} className="rounded-xl border border-green-700 px-4 py-2 text-sm font-bold text-green-900 disabled:opacity-50">Logout</button>
            </section>
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="font-serif text-2xl font-bold text-maroon">Business aur contact</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <TextField label="Business ka naam" value={config.businessName} onChange={(value) => updateConfig('businessName', value)} />
                <TextField label="WhatsApp number (country code ke saath)" value={config.whatsappNumber} onChange={(value) => updateConfig('whatsappNumber', value.replace(/\D/g, ''))} placeholder="918543072031" />
                <TextField label="Instagram link" value={config.instagramUrl} onChange={(value) => updateConfig('instagramUrl', value)} placeholder="https://instagram.com/..." />
                <TextField label="YouTube channel link" value={config.youtubeUrl} onChange={(value) => updateConfig('youtubeUrl', value)} placeholder="https://youtube.com/@..." />
                <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <h3 className="font-bold text-maroon">Online booking connection (Supabase)</h3>
                  <p className="mt-1 text-sm leading-6 text-stone-600">Yeh public project URL aur anon/publishable key website par dikhte hain; yahan kabhi service-role key ya bank details na daalein. Save karne ke liye neeche Publish dabayein.</p>
                </div>
                <div className="sm:col-span-2">
                  <TextField label="Supabase Project URL" value={config.bookingBackendUrl} onChange={(value) => updateConfig('bookingBackendUrl', value)} placeholder="https://your-project.supabase.co" />
                </div>
                <div className="sm:col-span-2">
                  <TextField label="Supabase anon / publishable key" value={config.bookingAnonKey} onChange={(value) => updateConfig('bookingAnonKey', value)} placeholder="sb_publishable_... ya anon key" />
                </div>
                <div className="sm:col-span-2 rounded-xl border border-green-200 bg-green-50 p-4">
                  <h3 className="font-bold text-maroon">Payment / booking receive settings</h3>
                  <p className="mt-1 text-sm leading-6 text-stone-600">Bank aur UPI details website par manually payment ke liye dikh sakti hain. Payment gateway ke liye secret keys is editor mein nahi daalein.</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <TextField label="UPI ID" value={config.paymentDetails?.upiId} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), upiId: value })} placeholder="sunshine@upi" />
                    <TextField label="UPI QR image path" value={config.paymentDetails?.qrImage} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), qrImage: value })} placeholder="/images/upi-qr.jpg" />
                    <TextField label="Bank account holder naam" value={config.paymentDetails?.accountName} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), accountName: value })} />
                    <TextField label="Bank name" value={config.paymentDetails?.bankName} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), bankName: value })} />
                    <TextField label="Account number" value={config.paymentDetails?.accountNumber} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), accountNumber: value })} />
                    <TextField label="IFSC code" value={config.paymentDetails?.ifsc} onChange={(value) => updateConfig('paymentDetails', { ...(config.paymentDetails || {}), ifsc: value.toUpperCase() })} />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <TextField label="Website ka main description" value={config.heroSubtitle} onChange={(value) => updateConfig('heroSubtitle', value)} />
                </div>
                <TextField label="Main heading - pehli line" value={config.heroTitleLine1} onChange={(value) => updateConfig('heroTitleLine1', value)} />
                <TextField label="Main heading - highlight" value={config.heroTitleHighlight} onChange={(value) => updateConfig('heroTitleHighlight', value)} />
              </div>
              <div className="mt-5 grid gap-4">
                <ImageField label="Business logo / DP" value={config.brandLogo} onChange={(value) => setPhoto('brandLogo', value)} onUpload={(file) => choosePhoto('brandLogo', file)} preview={previews.brandLogo || publicImage(config.brandLogo)} />
                <ImageField label="Main banner photo" value={config.heroImage} onChange={(value) => setPhoto('heroImage', value)} onUpload={(file) => choosePhoto('heroImage', file)} preview={previews.heroImage || publicImage(config.heroImage)} />
                <ImageField label="Temple photo" value={config.templeImage} onChange={(value) => setPhoto('templeImage', value)} onUpload={(file) => choosePhoto('templeImage', file)} preview={previews.templeImage || publicImage(config.templeImage)} />
                <ImageField label="Journey photo" value={config.journeyImage} onChange={(value) => setPhoto('journeyImage', value)} onUpload={(file) => choosePhoto('journeyImage', file)} preview={previews.journeyImage || publicImage(config.journeyImage)} />
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-maroon">Customer booking requests</h2>
                  <p className="mt-1 text-sm leading-6 text-stone-600">Customer ki request review karke hi confirm karein. Confirm karne par customer ko apne account mein status dikhega.</p>
                </div>
                {bookingSession && (
                  <button type="button" disabled={bookingBusy} onClick={refreshBookings} className="rounded-xl border border-maroon px-4 py-2 text-sm font-bold text-maroon disabled:opacity-50">Refresh</button>
                )}
              </div>
              {!config.bookingBackendUrl?.trim() || !config.bookingAnonKey?.trim() ? (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-stone-700">Pehle Supabase Project URL aur anon/publishable key upar add karke Publish karein.</p>
              ) : !bookingSession ? (
                <form onSubmit={loginToBookings} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <TextField label="Admin ka Supabase email" value={bookingEmail} onChange={setBookingEmail} type="email" placeholder="Aapka admin email" />
                  <TextField label="Password" value={bookingPassword} onChange={setBookingPassword} type="password" placeholder="Supabase account password" />
                  <button disabled={bookingBusy || !bookingEmail || !bookingPassword} className="rounded-xl bg-maroon px-4 py-3 font-bold text-white disabled:opacity-50 sm:col-span-2">
                    {bookingBusy ? 'Login ho raha hai…' : 'Booking inbox kholein'}
                  </button>
                  <p className="text-xs leading-5 text-stone-500 sm:col-span-2">Is email ko pehle Supabase Authentication mein verify karke `booking_admins` table mein allowlist karna zaroori hai. Setup: <a href="https://github.com/sunshinevns991-creator/sunshine-kashi-travels/blob/main/supabase-bookings.sql" target="_blank" rel="noreferrer" className="font-bold text-blue-700 underline">booking setup instructions</a>.</p>
                </form>
              ) : (
                <>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-900">
                    <span>Booking inbox: {bookingSession.user.email}</span>
                    <button type="button" onClick={() => { setBookingSession(null); setBookingRows([]); setBookingMessage('Booking inbox se logout ho gaye.') }} className="font-bold underline">Logout inbox</button>
                  </div>
                  {bookingRows.length === 0 ? (
                    <p className="mt-4 rounded-xl bg-stone-50 p-4 text-sm leading-6 text-stone-600">Koi booking request nahi dikh rahi. Agar customer requests hain, SQL setup mein aapka exact verified admin email `booking_admins` mein add karein.</p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {bookingRows.map((booking) => (
                        <article key={booking.id} className="rounded-xl border border-stone-200 bg-[#fffdfa] p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="font-bold text-maroon">{booking.package_name} · {booking.package_price}</h3>
                              <p className="mt-1 text-sm text-stone-700">{booking.customer_name} · {booking.phone}</p>
                              {booking.customer_address && <p className="text-sm text-stone-600">Address: {booking.customer_address}</p>}
                              <p className="text-sm text-stone-600">Room: {booking.room_category || '-'} · Rooms: {booking.rooms || 1} · Yatri: {booking.guests} · Check-in: {booking.travel_date} · Check-out: {booking.end_date || '-'}</p>
                              <p className="text-sm text-stone-600">Total: ₹{Number(booking.amount || 0).toLocaleString('en-IN')} · Received: ₹{Number(booking.paid_amount || 0).toLocaleString('en-IN')} · Receipt: {booking.receipt_number || '-'}</p>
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
              <p className="mt-3 text-xs leading-5 text-stone-500">Abhi online payment band hai. Booking confirm karne ke baad customer se payment ka alag se sampark karein; bank/UPI secrets website par na daalein.</p>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-bold text-maroon">Tour packages</h2>
                <button
                  type="button"
                  onClick={() => updateConfig('packages', [...config.packages, { name: '', duration: '', location: '', price: '', description: '', details: '', amenities: [], roomCategories: [], images: ['/images/varanasi.svg'] }])}
                  className="rounded-xl border border-maroon px-3 py-2 text-sm font-bold text-maroon"
                >+ Naya package</button>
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
                      >Hataayein</button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        ['name', 'Package ka naam', 'Kashi Darshan'],
                        ['duration', 'Kitne din/raat', '2 Nights / 3 Days'],
                        ['location', 'Ghoomne ki jagah', 'Varanasi'],
                        ['price', 'Rate', '₹7,999'],
                      ].map(([key, label, placeholder]) => (
                        <TextField key={key} label={label} value={item[key]} placeholder={placeholder} onChange={(value) => updatePackage(index, key, value)} />
                      ))}
                      <div className="sm:col-span-2">
                        <label className="block">
                          <span className="text-sm font-semibold text-stone-700">Chhota vivaran</span>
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
                          <span className="text-sm font-semibold text-stone-700">Hotel/package ki sabhi suvidhaen</span>
                          <p className="mt-1 text-xs leading-5 text-stone-500">Har suvidha comma ya nayi line se alag karein. Misal: Free Wi-Fi, TV, Parking, AC, Geyser.</p>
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
                          <span className="text-sm font-semibold text-stone-700">Customer ke liye poora vivaran</span>
                          <p className="mt-1 text-xs leading-5 text-stone-500">Hotel ke room, check-in, khana, location, included services ya zaroori shartein yahan likhein.</p>
                          <textarea
                            rows="5"
                            value={item.details ?? ''}
                            onChange={(event) => updatePackage(index, 'details', event.target.value)}
                            placeholder="Hotel aur package ke baare mein poori jaankari..."
                            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                          />
                        </label>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-stone-700">Room categories aur rates</p>
                            <p className="mt-1 text-xs text-stone-500">Har room type ke liye alag naam, rate, occupancy aur vivaran.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => updatePackage(index, 'roomCategories', [
                              ...(item.roomCategories || []),
                              { name: '', rate: '', occupancy: '', description: '', image: '' },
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
                                >Hataayein</button>
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <TextField label="Room ka naam" value={room.name} onChange={(value) => updateRoomCategory(index, roomIndex, 'name', value)} placeholder="Deluxe Room" />
                                <TextField label="Per room / night rate" value={room.rate} onChange={(value) => updateRoomCategory(index, roomIndex, 'rate', value)} placeholder="₹2,999" />
                                <TextField label="Occupancy / bed" value={room.occupancy} onChange={(value) => updateRoomCategory(index, roomIndex, 'occupancy', value)} placeholder="2 adults + 1 child" />
                                <TextField label="Room photo path" value={room.image} onChange={(value) => updateRoomCategory(index, roomIndex, 'image', value)} placeholder="/images/room.jpg" />
                                <div className="sm:col-span-2">
                                  <label className="block">
                                    <span className="text-sm font-semibold text-stone-700">Room ka poora vivaran</span>
                                    <textarea
                                      rows="3"
                                      value={room.description ?? ''}
                                      onChange={(event) => updateRoomCategory(index, roomIndex, 'description', event.target.value)}
                                      placeholder="AC, double bed, lake view, breakfast..."
                                      className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                                    />
                                  </label>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-stone-700">Package ki photos</p>
                            <p className="mt-1 text-xs text-stone-500">Ek baar mein jitni photos chahiye utni chunein; koi package-photo limit nahi hai. Har photo 1.5 MB se chhoti honi chahiye.</p>
                          </div>
                          <label className="inline-flex cursor-pointer items-center rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-maroon hover:bg-cream">
                            + Photos chunein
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
                                aria-label={`Photo ${photoIndex + 1} hataayein`}
                              >Hataayein</button>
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
                  <p className="mt-1 text-sm text-stone-600">YouTube ka poora video link yahan paste karein.</p>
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
                      <button type="button" onClick={() => updateConfig('videos', config.videos.filter((_, videoIndex) => videoIndex !== index))} className="text-sm font-semibold text-red-700 underline">Hataayein</button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextField label="Video ka naam" value={video.title} onChange={(value) => updateVideo(index, 'title', value)} />
                      <TextField label="YouTube video URL ya ID" value={video.videoId} onChange={(value) => updateVideo(index, 'videoId', value)} placeholder="https://youtu.be/..." />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="sticky bottom-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xl">
              <button onClick={publish} disabled={busy} className="w-full rounded-xl bg-amber-500 px-5 py-4 text-lg font-extrabold text-maroon disabled:opacity-50">
                {busy ? 'Rukiye…' : 'Badlav website par Publish karein'}
              </button>
            </section>
          </div>
        )}

        {(message || error) && (
          <div className={`mt-4 rounded-xl p-4 text-sm leading-6 ${error ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`} role="status">
            {error || message}
          </div>
        )}
        <p className="py-6 text-center text-xs leading-5 text-stone-500">Publish ke baad website update hone mein 1–2 minute lag sakte hain. Token isi tab mein rehta hai; kisi ke saath share na karein.</p>
      </div>
    </main>
  )
}
