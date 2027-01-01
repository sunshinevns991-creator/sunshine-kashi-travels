import { useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Menu,
  Phone,
  Quote,
  Settings2,
  ShieldCheck,
  Star,
  Users,
  X,
} from 'lucide-react'
import siteConfig from './siteConfig.json'
import {
  createBooking,
  getBookings,
  isBookingReady,
  sendPhoneOtp,
  signInUser,
  signUpCustomer,
  verifyPhoneOtp,
} from './bookingApi'

const WHATSAPP_NUMBER = siteConfig.whatsappNumber
const packages = siteConfig.packages
const videos = siteConfig.videos

function publicImage(path) {
  if (!path) return ''
  if (/^(https?:|data:|blob:)/i.test(path)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

function youtubeEmbedUrl(value) {
  if (!value || value.startsWith('YOUR_VIDEO_ID')) return ''
  if (/^[\w-]{11}$/.test(value)) return `https://www.youtube-nocookie.com/embed/${value}`
  try {
    const url = new URL(value)
    const host = url.hostname.replace(/^www\./, '')
    const pathParts = url.pathname.split('/').filter(Boolean)
    const videoId =
      (host === 'youtu.be' ? pathParts[0] : url.searchParams.get('v')) ||
      (['embed', 'shorts', 'live'].includes(pathParts[0]) ? pathParts[1] : '')
    return videoId && /^[\w-]{11}$/.test(videoId)
      ? `https://www.youtube-nocookie.com/embed/${videoId}`
      : ''
  } catch {
    return ''
  }
}

function whatsappLink(message = siteConfig.whatsappDefaultMessage) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

function printBooking(booking) {
  const payment = siteConfig.paymentDetails || {}
  const html = `
    <html><head><title>Sunshine Kashi Travels Booking Voucher</title>
    <style>body{font-family:Arial,sans-serif;color:#222;margin:40px}h1{color:#7a2020}.card{border:1px solid #ddd;border-radius:12px;padding:20px}.row{display:flex;justify-content:space-between;border-bottom:1px solid #eee;padding:8px 0}.status{font-weight:bold;color:${booking.status === 'confirmed' ? '#166534' : '#a16207'}}@media print{button{display:none}}</style></head>
    <body><h1>Sunshine Kashi Travels</h1><p>Booking Voucher / Invoice</p><div class="card">
    <div class="row"><span>Booking ID</span><b>${String(booking.id).slice(0, 8).toUpperCase()}</b></div>
    <div class="row"><span>Customer</span><b>${booking.customer_name || ''}</b></div>
    <div class="row"><span>Mobile</span><b>${booking.phone || ''}</b></div>
    <div class="row"><span>Package</span><b>${booking.package_name || ''}</b></div>
    <div class="row"><span>Room Category</span><b>${booking.room_category || '-'}</b></div>
    <div class="row"><span>Check-in / Travel Date</span><b>${booking.travel_date || ''}</b></div>
    <div class="row"><span>Check-out</span><b>${booking.end_date || '-'}</b></div>
    <div class="row"><span>Nights</span><b>${booking.nights || 1}</b></div>
    <div class="row"><span>Rooms / Guests</span><b>${booking.rooms || 1} / ${booking.guests || 1}</b></div>
    <div class="row"><span>Amount</span><b>₹${Number(booking.amount || 0).toLocaleString('en-IN')}</b></div>
    <div class="row"><span>Payment Status</span><b>${booking.payment_status || 'pending'}</b></div>
    <div class="row"><span>Payment Choice</span><b>${booking.payment_choice === 'full' ? 'Full payment' : 'Advance payment'}</b></div>
    <div class="row"><span>Booking Status</span><b class="status">${booking.status}</b></div>
    </div><p>UPI: ${payment.upiId || '-'} · Bank: ${payment.bankName || '-'} · A/C: ${payment.accountNumber || '-'} · IFSC: ${payment.ifsc || '-'}</p>
    <button onclick="window.print()">Print / Save PDF</button></body></html>`
  const printWindow = window.open('', '_blank', 'width=900,height=700')
  if (!printWindow) return
  printWindow.document.write(html)
  printWindow.document.close()
}

function PackageGallery({ item }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const images = item.images?.length ? item.images : item.image ? [item.image] : []
  const activeImage = images[activeIndex] || images[0]

  function move(step) {
    setActiveIndex((index) => (index + step + images.length) % images.length)
  }

  if (!activeImage) return <div className="h-64 bg-cream" />

  return (
    <div className="relative h-64 overflow-hidden bg-stone-100">
      <img
        src={publicImage(activeImage)}
        alt={`${item.name} photo ${activeIndex + 1}`}
        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
      />
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => move(-1)}
            className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-maroon shadow hover:bg-white"
            aria-label="Previous photo"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-maroon shadow hover:bg-white"
            aria-label="Next photo"
          >
            <ChevronRight size={20} />
          </button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/35 px-2.5 py-1.5">
            {images.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={`h-2 w-2 rounded-full ${index === activeIndex ? 'bg-white' : 'bg-white/50'}`}
                aria-label={`Photo ${index + 1}`}
                aria-current={index === activeIndex}
              />
            ))}
          </div>
        </>
      )}
      <div className="absolute left-5 top-5 rounded-full bg-white/95 px-4 py-2 text-xs font-bold text-maroon">
        {item.duration}
      </div>
      {images.length > 1 && (
        <div className="absolute right-4 top-5 rounded-full bg-black/50 px-3 py-1.5 text-xs font-bold text-white">
          {activeIndex + 1}/{images.length}
        </div>
      )}
    </div>
  )
}

function PackageDetails({ item, onClose }) {
  const amenities = item.amenities || []
  const roomCategories = item.roomCategories || []
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [authMode, setAuthMode] = useState('signin')
  const [otpSent, setOtpSent] = useState(false)
  const [paymentChoice, setPaymentChoice] = useState('advance')
  const [authValues, setAuthValues] = useState({ email: '', password: '', phone: '', otp: '' })
  const [bookingValues, setBookingValues] = useState({
    name: '',
    phone: '',
    date: '',
    endDate: '',
    roomCategory: roomCategories[0]?.name || '',
    rooms: '1',
    guests: '1',
    address: '',
    notes: '',
    paymentReference: '',
  })
  const [userSession, setUserSession] = useState(null)
  const [myBookings, setMyBookings] = useState([])
  const [bookingMessage, setBookingMessage] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [bookingBusy, setBookingBusy] = useState(false)
  const bookingsEnabled = isBookingReady(siteConfig)
  const selectedRoom = roomCategories.find((room) => room.name === bookingValues.roomCategory)
  const nightlyRate = Number(String(selectedRoom?.rate || item.price).replace(/[^\d.]/g, '')) || 0
  const nightCount = bookingValues.date && bookingValues.endDate
    ? Math.max(1, Math.round((new Date(`${bookingValues.endDate}T12:00:00`) - new Date(`${bookingValues.date}T12:00:00`)) / 86400000))
    : 1
  const estimatedAmount = nightlyRate * Number(bookingValues.rooms || 1) * nightCount
  const payment = siteConfig.paymentDetails || {}
  const advancePercentage = Math.min(100, Math.max(1, Number(payment.advancePercentage || 20)))
  const payableAmount = paymentChoice === 'advance'
    ? Math.round(estimatedAmount * advancePercentage / 100)
    : estimatedAmount
  const upiPaymentLink = payment.upiId
    ? `upi://pay?pa=${encodeURIComponent(payment.upiId)}&pn=${encodeURIComponent(siteConfig.businessName)}&am=${encodeURIComponent(payableAmount.toFixed(2))}&cu=INR&tn=${encodeURIComponent(`${paymentChoice === 'advance' ? 'Advance' : 'Full'} booking - ${item.name}`)}`
    : ''

  async function loginOrRegister(event) {
    event.preventDefault()
    setBookingBusy(true)
    setBookingError('')
    setBookingMessage('')
    try {
      let result
      if (authMode === 'phone') {
        if (!otpSent) {
          await sendPhoneOtp(siteConfig, authValues.phone)
          setOtpSent(true)
          setBookingMessage('An OTP has been sent to your mobile number.')
          return
        }
        result = await verifyPhoneOtp(siteConfig, authValues.phone, authValues.otp)
      } else {
        result = authMode === 'signup'
          ? await signUpCustomer(siteConfig, authValues.email, authValues.password)
          : await signInUser(siteConfig, authValues.email, authValues.password)
      }
      if (result.access_token) {
        setUserSession(result)
        setBookingMessage('You are signed in. Enter your booking details below.')
        const bookings = await getBookings(siteConfig, result.access_token, result.user.id)
        setMyBookings(bookings)
      } else if (authMode === 'signup') {
        setAuthMode('signin')
        setBookingMessage('Your account has been created. Check your email for the verification link, then sign in.')
      } else {
        setBookingMessage('Email verification is required. Check your inbox, then sign in again.')
      }
    } catch (error) {
      setBookingError(error.message)
    } finally {
      setBookingBusy(false)
    }
  }

  async function submitBooking(event) {
    event.preventDefault()
    if (!userSession) return
    setBookingBusy(true)
    setBookingError('')
    setBookingMessage('')
    try {
      const [created] = await createBooking(siteConfig, userSession.access_token, {
        user_id: userSession.user.id,
        package_name: item.name,
        package_price: selectedRoom?.rate || item.price,
        customer_name: bookingValues.name.trim(),
        phone: bookingValues.phone.trim(),
        travel_date: bookingValues.date,
        end_date: bookingValues.endDate || null,
        room_category: bookingValues.roomCategory,
        rooms: Number(bookingValues.rooms),
        guests: Number(bookingValues.guests),
        customer_address: bookingValues.address || '',
        notes: bookingValues.notes.trim(),
        payment_reference: bookingValues.paymentReference.trim(),
        payment_choice: paymentChoice,
        amount: estimatedAmount,
        nights: nightCount,
        status: 'pending',
      })
      setMyBookings((current) => [created, ...current])
      setBookingMessage(`Your booking request has been received! Request ID: ${created.id.slice(0, 8).toUpperCase()}. Sunshine Kashi Travels will contact you to confirm availability. No payment has been taken.`)
      setBookingValues((current) => ({ ...current, notes: '' }))
    } catch (error) {
      setBookingError(error.message)
    } finally {
      setBookingBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-[#fffaf2] shadow-2xl sm:rounded-3xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="package-details-title"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-[#fffaf2]/95 px-5 py-4 backdrop-blur">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Package details</p>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-maroon shadow-sm"
            aria-label="Close details"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-5 sm:p-7">
          <div className="overflow-hidden rounded-2xl">
            <PackageGallery item={item} />
          </div>
          <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">{item.location}</p>
              <h2 id="package-details-title" className="mt-1 font-serif text-3xl font-bold text-maroon">{item.name}</h2>
              <p className="mt-1 text-sm font-semibold text-stone-500">{item.duration}</p>
            </div>
            <p className="rounded-xl bg-amber-100 px-4 py-2 font-serif text-2xl font-bold text-maroon">{item.price}</p>
          </div>

          {item.description && (
            <div className="mt-6">
              <h3 className="font-serif text-xl font-bold text-maroon">About this package</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-stone-700">{item.description}</p>
            </div>
          )}

          {item.details && (
            <div className="mt-5 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
              <h3 className="font-serif text-xl font-bold text-maroon">Full details</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-stone-700">{item.details}</p>
            </div>
          )}

          {roomCategories.length > 0 && (
            <div className="mt-5">
              <h3 className="font-serif text-xl font-bold text-maroon">Room types and rates</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {roomCategories.map((room, index) => (
                  <article key={`${room.name}-${index}`} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                    {(() => {
                      const roomImages = room.images?.length ? room.images : room.image ? [room.image] : []
                      return roomImages.length > 0
                        ? <img src={publicImage(roomImages[0])} alt={`${room.name} room`} className="h-36 w-full object-cover" />
                        : null
                    })()}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-maroon">{room.name}</h4>
                        <span className="shrink-0 rounded-lg bg-amber-100 px-2 py-1 text-sm font-bold text-maroon">{room.rate}</span>
                      </div>
                      {room.occupancy && <p className="mt-2 text-sm text-stone-600">{room.occupancy}</p>}
                      {room.inventory !== undefined && room.inventory !== '' && <p className="mt-1 text-xs font-bold text-green-700">{room.inventory} rooms available</p>}
                      {room.description && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-stone-600">{room.description}</p>}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {amenities.length > 0 && (
            <div className="mt-5">
              <h3 className="font-serif text-xl font-bold text-maroon">Hotel amenities</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {amenities.map((amenity, index) => (
                  <li key={`${amenity}-${index}`} className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm text-stone-700">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-800">✓</span>
                    {amenity}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <a
            href={whatsappLink(`Hello! I would like to know more about or book the ${item.name} package.`)}
            target="_blank"
            rel="noreferrer"
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-maroon px-5 py-4 text-sm font-bold text-white transition hover:bg-[#742929]"
          >
            <Phone size={17} /> Enquire or book on WhatsApp
          </a>

          <div className="mt-5 rounded-2xl border border-amber-200 bg-white p-4 sm:p-5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Online booking request</p>
            <h3 className="mt-1 font-serif text-2xl font-bold text-maroon">Book this package</h3>
            {!bookingsEnabled ? (
              <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-stone-700">
                Online booking is being set up. For now, contact us on WhatsApp to book. No payment will be taken online.
              </div>
            ) : (
              <>
                {!userSession ? (
                  <form onSubmit={loginOrRegister} className="mt-4 space-y-3">
                    <div className="flex rounded-xl bg-stone-100 p-1">
                      <button type="button" onClick={() => setAuthMode('signin')} className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold ${authMode === 'signin' ? 'bg-white text-maroon shadow-sm' : 'text-stone-600'}`}>Login</button>
                      <button type="button" onClick={() => setAuthMode('signup')} className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold ${authMode === 'signup' ? 'bg-white text-maroon shadow-sm' : 'text-stone-600'}`}>Create account</button>
                      <button type="button" onClick={() => { setAuthMode('phone'); setOtpSent(false) }} className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold ${authMode === 'phone' ? 'bg-white text-maroon shadow-sm' : 'text-stone-600'}`}>OTP</button>
                    </div>
                    {authMode === 'phone' ? (
                      <>
                        <label className="block text-sm font-semibold text-stone-700">
                          Mobile number (include country code)
                          <input required type="tel" autoComplete="tel" value={authValues.phone} onChange={(event) => setAuthValues((current) => ({ ...current, phone: event.target.value }))} placeholder="+919876543210" className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                        </label>
                        {otpSent && (
                          <label className="block text-sm font-semibold text-stone-700">
                            OTP code
                            <input required inputMode="numeric" maxLength="6" value={authValues.otp} onChange={(event) => setAuthValues((current) => ({ ...current, otp: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                          </label>
                        )}
                      </>
                    ) : (
                      <>
                        <label className="block text-sm font-semibold text-stone-700">
                          Email
                          <input required type="email" autoComplete="email" value={authValues.email} onChange={(event) => setAuthValues((current) => ({ ...current, email: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                        </label>
                        <label className="block text-sm font-semibold text-stone-700">
                          Password (at least 6 characters)
                          <input required minLength="6" type="password" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} value={authValues.password} onChange={(event) => setAuthValues((current) => ({ ...current, password: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                        </label>
                      </>
                    )}
                    <button disabled={bookingBusy} className="w-full rounded-xl bg-maroon px-4 py-3 font-bold text-white disabled:opacity-50">
                      {bookingBusy ? 'Please wait…' : authMode === 'phone' ? otpSent ? 'Verify code' : 'Send OTP' : authMode === 'signup' ? 'Create account' : 'Sign in to book'}
                    </button>
                  </form>
                ) : (
                  <div className="mt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-900">
                      <span>Signed in as {userSession.user.email || userSession.user.phone}</span>
                      <button type="button" onClick={() => { setUserSession(null); setMyBookings([]); setBookingMessage('You have signed out.') }} className="font-bold underline">Sign out</button>
                    </div>
                    <form onSubmit={submitBooking} className="mt-4 space-y-3">
                      <label className="block text-sm font-semibold text-stone-700">
                        Your name
                        <input required autoComplete="name" value={bookingValues.name} onChange={(event) => setBookingValues((current) => ({ ...current, name: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                      </label>
                      {roomCategories.length > 0 && (
                        <label className="block text-sm font-semibold text-stone-700">
                          Room category
                          <select required value={bookingValues.roomCategory} onChange={(event) => setBookingValues((current) => ({ ...current, roomCategory: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal">
                            {roomCategories.map((room, index) => (
                              <option key={`${room.name}-${index}`} value={room.name}>{room.name} - {room.rate}</option>
                            ))}
                          </select>
                        </label>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-sm font-semibold text-stone-700">
                          Mobile number
                          <input required type="tel" autoComplete="tel" value={bookingValues.phone} onChange={(event) => setBookingValues((current) => ({ ...current, phone: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                        </label>
                        <label className="block text-sm font-semibold text-stone-700">
                          Check-in date
                          <input required type="date" min={today} value={bookingValues.date} onChange={(event) => setBookingValues((current) => ({ ...current, date: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                        </label>
                      </div>
                      {roomCategories.length > 0 && (
                        <div className="grid gap-3 sm:grid-cols-3">
                          <label className="block text-sm font-semibold text-stone-700">
                            Check-out
                            <input required type="date" min={bookingValues.date || today} value={bookingValues.endDate} onChange={(event) => setBookingValues((current) => ({ ...current, endDate: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                          </label>
                          <label className="block text-sm font-semibold text-stone-700">
                            Number of rooms
                            <input required type="number" min="1" max="20" value={bookingValues.rooms} onChange={(event) => setBookingValues((current) => ({ ...current, rooms: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                          </label>
                          <label className="block text-sm font-semibold text-stone-700">
                            Number of guests
                            <input required type="number" min="1" max="30" value={bookingValues.guests} onChange={(event) => setBookingValues((current) => ({ ...current, guests: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                          </label>
                        </div>
                      )}
                      {roomCategories.length === 0 && (
                        <label className="block text-sm font-semibold text-stone-700">
                          Number of guests
                          <input required type="number" min="1" max="30" value={bookingValues.guests} onChange={(event) => setBookingValues((current) => ({ ...current, guests: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                        </label>
                      )}
                      <label className="block text-sm font-semibold text-stone-700">
                        Customer address
                        <textarea rows="2" value={bookingValues.address} onChange={(event) => setBookingValues((current) => ({ ...current, address: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                      </label>
                      <label className="block text-sm font-semibold text-stone-700">
                        Special requests (optional)
                        <textarea rows="2" value={bookingValues.notes} onChange={(event) => setBookingValues((current) => ({ ...current, notes: event.target.value }))} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal" />
                      </label>
                      {roomCategories.length > 0 && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                          <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Estimated stay bill</p>
                              <p className="mt-1 text-sm text-stone-600">{nightCount} night(s) × {bookingValues.rooms} room(s) × {selectedRoom?.rate || item.price}</p>
                            </div>
                            <p className="font-serif text-2xl font-bold text-maroon">₹{estimatedAmount.toLocaleString('en-IN')}</p>
                          </div>
                        </div>
                      )}
                      {!roomCategories.length && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                          <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Estimated package bill</p>
                              <p className="mt-1 text-sm text-stone-600">{item.duration}</p>
                            </div>
                            <p className="font-serif text-2xl font-bold text-maroon">₹{estimatedAmount.toLocaleString('en-IN')}</p>
                          </div>
                        </div>
                      )}
                      {payment.upiId && (
                        <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                          <p className="text-sm font-bold text-green-900">Choose online payment</p>
                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <button type="button" onClick={() => setPaymentChoice('advance')} className={`rounded-xl border px-3 py-3 text-sm font-bold ${paymentChoice === 'advance' ? 'border-green-700 bg-green-700 text-white' : 'border-green-300 bg-white text-green-900'}`}>
                              Pay {advancePercentage}% advance
                            </button>
                            <button type="button" onClick={() => setPaymentChoice('full')} className={`rounded-xl border px-3 py-3 text-sm font-bold ${paymentChoice === 'full' ? 'border-green-700 bg-green-700 text-white' : 'border-green-300 bg-white text-green-900'}`}>
                              Pay full amount
                            </button>
                          </div>
                          <a
                            href={upiPaymentLink}
                            className="mt-3 flex w-full items-center justify-center rounded-xl bg-green-700 px-4 py-3.5 font-bold text-white"
                          >
                            Pay ₹{payableAmount.toLocaleString('en-IN')} with UPI
                          </a>
                          {payment.qrImage && (
                            <img src={publicImage(payment.qrImage)} alt="UPI payment QR code" className="mx-auto mt-3 h-44 w-44 rounded-xl border border-stone-200 object-contain bg-white p-2" />
                          )}
                        </div>
                      )}
                      {payment.accountName && (
                        <p className="text-xs leading-5 text-stone-500">
                          Bank transfer: {payment.accountName}{payment.bankName ? ` · ${payment.bankName}` : ''}{payment.accountNumber ? ` · A/C ${payment.accountNumber}` : ''}{payment.ifsc ? ` · IFSC ${payment.ifsc}` : ''}
                        </p>
                      )}
                      <label className="block text-sm font-semibold text-stone-700">
                        UPI / bank transaction reference (optional)
                        <input
                          value={bookingValues.paymentReference}
                          onChange={(event) => setBookingValues((current) => ({ ...current, paymentReference: event.target.value }))}
                          placeholder="UTR or payment reference"
                          className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-3 font-normal"
                        />
                      </label>
                      <button disabled={bookingBusy} className="w-full rounded-xl bg-amber-500 px-4 py-3.5 font-extrabold text-maroon disabled:opacity-50">
                        {bookingBusy ? 'Sending booking request…' : 'Submit booking request'}
                      </button>
                    </form>
                    {myBookings.length > 0 && (
                      <div className="mt-5 border-t border-stone-200 pt-4">
                        <h4 className="font-bold text-maroon">Your booking requests</h4>
                        <ul className="mt-2 space-y-2">
                          {myBookings.map((booking) => (
                            <li key={booking.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-stone-50 p-3 text-sm">
                              <div>
                                <span>{booking.package_name} · {booking.travel_date}</span>
                                {booking.room_category && <span className="block text-xs text-stone-500">{booking.room_category} · ₹{Number(booking.amount || 0).toLocaleString('en-IN')}</span>}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`font-bold ${booking.status === 'confirmed' ? 'text-green-700' : booking.status === 'cancelled' ? 'text-red-700' : 'text-amber-700'}`}>{booking.status === 'confirmed' ? 'Confirmed' : booking.status === 'cancelled' ? 'Cancelled' : 'Confirmation pending'}</span>
                                <button type="button" onClick={() => printBooking(booking)} className="rounded-lg border border-maroon px-2 py-1 text-xs font-bold text-maroon">Print</button>
                                {payment.upiId && booking.status !== 'cancelled' && (
                                  <a
                                    href={`upi://pay?pa=${encodeURIComponent(payment.upiId)}&pn=${encodeURIComponent(siteConfig.businessName)}&am=${encodeURIComponent((booking.payment_choice === 'advance'
                                      ? Math.round(Number(booking.amount || 0) * advancePercentage / 100)
                                      : Number(booking.amount || 0)).toFixed(2))}&cu=INR&tn=${encodeURIComponent(`Booking ${booking.id.slice(0, 8).toUpperCase()}`)}`}
                                    className="rounded-lg bg-green-700 px-2 py-1 text-xs font-bold text-white"
                                  >
                                    Pay {booking.payment_choice === 'advance' ? `${advancePercentage}% advance · ₹${Math.round(Number(booking.amount || 0) * advancePercentage / 100).toLocaleString('en-IN')}` : `₹${Number(booking.amount || 0).toLocaleString('en-IN')}`}
                                  </a>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
            {(bookingMessage || bookingError) && (
              <p className={`mt-3 rounded-xl p-3 text-sm leading-6 ${bookingError ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`} role="status">
                {bookingError || bookingMessage}
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-stone-500">Submitting a request does not confirm your booking. Sunshine Kashi Travels will check availability and contact you. No online payment is being collected at this time.</p>
          </div>
        </div>
      </section>
    </div>
  )
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState(null)

  const navLinks = [
    ['Packages', '#packages'],
    ['Why Us', '#why-us'],
    ['Journeys', '#journeys'],
    ['Reviews', '#reviews'],
  ]

  return (
    <div className="overflow-hidden">
      <header className="absolute inset-x-0 top-0 z-50 border-b border-white/20 text-white">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <a href="#" className="flex items-center gap-3" aria-label="Sunshine Kashi Travels home">
            <img
              src={publicImage(siteConfig.brandLogo)}
              alt=""
              className="h-11 w-11 rounded-full border border-saffron bg-saffron/90 object-cover shadow-lg"
            />
            <div>
              <div className="font-serif text-xl font-bold leading-none">{siteConfig.businessName}</div>
              <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.28em] text-saffron">Sacred Journeys</div>
            </div>
          </a>

          <nav className="hidden items-center gap-8 md:flex">
            {navLinks.map(([label, href]) => (
              <a key={label} href={href} className="text-sm font-semibold transition hover:text-saffron">
                {label}
              </a>
            ))}
            <a href={`${import.meta.env.BASE_URL}admin.html`} className="flex items-center gap-2 text-sm font-semibold transition hover:text-saffron">
              <Settings2 size={15} /> Admin
            </a>
          </nav>

          <a
            href={whatsappLink()}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-2 rounded-full bg-saffron px-5 py-3 text-sm font-bold text-maroon transition hover:bg-white md:flex"
          >
            <Phone size={16} /> Plan My Trip
          </a>

          <button
            type="button"
            className="rounded-full border border-white/30 p-2 md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuOpen && (
          <nav className="border-t border-white/15 bg-maroon/95 px-5 py-5 md:hidden">
            {navLinks.map(([label, href]) => (
              <a
                key={label}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="block border-b border-white/10 py-3 text-sm font-semibold"
              >
                {label}
              </a>
            ))}
            <a
              href={`${import.meta.env.BASE_URL}admin.html`}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 border-b border-white/10 py-3 text-sm font-semibold"
            >
              <Settings2 size={16} /> Admin settings
            </a>
          </nav>
        )}
      </header>

      <main>
        <section className="relative flex min-h-[760px] items-center bg-maroon">
          <img
            src={publicImage(siteConfig.heroImage)}
            alt="Boats along the ghats of Varanasi"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#321313]/95 via-[#321313]/75 to-[#321313]/20" />
          <div className="relative mx-auto w-full max-w-7xl px-5 pb-10 pt-28 lg:px-8">
            <div className="max-w-3xl">
              <p className="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.32em] text-saffron">
                <span className="h-px w-10 bg-saffron" /> A journey beyond travel
              </p>
              <h1 className="font-serif text-5xl font-bold leading-[1.05] text-white sm:text-6xl lg:text-[78px]">
                {siteConfig.heroTitleLine1} <br />
                leads to <span className="text-saffron">{siteConfig.heroTitleHighlight}</span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-8 text-white/85">
                {siteConfig.heroSubtitle}
              </p>
              <div className="mt-9 flex flex-wrap gap-4">
                <a
                  href="#packages"
                  className="flex items-center gap-3 rounded-full bg-saffron px-7 py-4 text-sm font-bold text-maroon transition hover:bg-white"
                >
                  Explore Packages <ArrowRight size={17} />
                </a>
                <a
                  href={whatsappLink()}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-full border border-white/50 px-7 py-4 text-sm font-bold text-white transition hover:border-saffron hover:text-saffron"
                >
                  <Phone size={17} /> Talk to a travel expert
                </a>
              </div>
            </div>
          </div>

          <div className="absolute bottom-0 right-0 hidden bg-white px-10 py-7 lg:block">
            <div className="flex items-center gap-8">
              <div>
                <div className="font-serif text-3xl font-bold text-maroon">12+</div>
                <div className="mt-1 text-xs font-bold uppercase tracking-widest text-stone-500">Sacred routes</div>
              </div>
              <div className="h-12 w-px bg-stone-200" />
              <div>
                <div className="font-serif text-3xl font-bold text-maroon">4.9★</div>
                <div className="mt-1 text-xs font-bold uppercase tracking-widest text-stone-500">Traveller rating</div>
              </div>
            </div>
          </div>
        </section>

        <section id="packages" className="bg-[#fffaf2] py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-saffron">Our most loved journeys</p>
                <h2 className="font-serif text-4xl font-bold text-maroon md:text-5xl">Sacred Packages</h2>
              </div>
              <p className="max-w-md text-sm leading-7 text-stone-600">
                Comfortable stays, seamless transport and a local expert to make every moment meaningful.
              </p>
            </div>

            <div className="grid gap-7 md:grid-cols-3">
              {packages.map((item) => (
                <article key={item.name} className="group overflow-hidden rounded-sm bg-white shadow-[0_12px_40px_rgba(90,31,31,0.08)]">
                  <PackageGallery item={item} />
                  <div className="p-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-saffron">{item.location}</p>
                    <h3 className="mt-2 font-serif text-2xl font-bold text-maroon">{item.name}</h3>
                    {item.description && (
                      <p className="mt-3 line-clamp-3 text-sm leading-6 text-stone-600">{item.description}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedPackage(item)}
                      className="mt-3 text-sm font-bold text-maroon underline underline-offset-4 hover:text-amber-700"
                    >
                      View package details
                    </button>
                    <div className="mt-6 flex items-end justify-between border-t border-stone-100 pt-5">
                      <div>
                        <span className="text-xs text-stone-500">Starting from</span>
                        <div className="mt-1 font-serif text-2xl font-bold text-maroon">{item.price}</div>
                      </div>
                      <a
                        href={whatsappLink(`Hello! I am interested in the ${item.name} package.`)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-11 w-11 items-center justify-center rounded-full bg-maroon text-white transition hover:bg-saffron hover:text-maroon"
                        aria-label={`Ask about ${item.name}`}
                      >
                        <ChevronRight size={20} />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="why-us" className="bg-maroon py-24 text-white">
          <div className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-2 lg:px-8">
            <div className="grid grid-cols-2 gap-4">
              <img
                src={publicImage(siteConfig.templeImage)}
                alt="Indian temple architecture"
                className="h-72 w-full object-cover"
              />
              <img
                src={publicImage(siteConfig.journeyImage)}
                alt="Varanasi evening atmosphere"
                className="mt-10 h-72 w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-saffron">Travel with confidence</p>
              <h2 className="font-serif text-4xl font-bold md:text-5xl">More than a tour, a trusted pilgrimage.</h2>
              <p className="mt-6 leading-7 text-white/70">
                Our team of local experts ensures that your journey is spiritually enriching, personally comfortable and completely stress-free.
              </p>
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                {[
                  [ShieldCheck, 'Verified stays', 'Clean, safe and centrally located hotels'],
                  [Users, 'Local guides', 'Warm guides who know every sacred lane'],
                  [Clock3, '24/7 support', 'Help throughout your entire journey'],
                  [CalendarDays, 'Flexible plans', 'Itineraries shaped around your needs'],
                ].map(([Icon, title, text]) => (
                  <div key={title} className="flex gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-saffron/50 text-saffron">
                      <Icon size={20} />
                    </div>
                    <div>
                      <h3 className="font-serif text-lg font-bold">{title}</h3>
                      <p className="mt-1 text-sm leading-6 text-white/60">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="journeys" className="bg-cream py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="mb-10 text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-saffron">From our camera</p>
              <h2 className="font-serif text-4xl font-bold text-maroon md:text-5xl">Stories from the journey</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {videos.map((video) => (
                <div key={video.videoId} className="group">
                  <div className="relative aspect-video overflow-hidden rounded-sm bg-maroon">
                    {!youtubeEmbedUrl(video.videoId) ? (
                      <>
                        <img
                          src={publicImage('/images/varanasi.svg')}
                          alt={video.title}
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-maroon/25">
                          <a
                            href={whatsappLink('Hello! Please share the video journey details.')}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-maroon shadow-lg"
                            aria-label={`Ask for ${video.title}`}
                          >
                            <span className="text-sm font-bold">PLAY</span>
                          </a>
                        </div>
                      </>
                    ) : (
                      <iframe
                        className="h-full w-full"
                        src={youtubeEmbedUrl(video.videoId)}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    )}
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-bold text-maroon">{video.title}</h3>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="reviews" className="bg-white py-24">
          <div className="mx-auto max-w-5xl px-5 text-center lg:px-8">
            <Quote className="mx-auto text-saffron" size={38} />
            <div className="mt-6 flex justify-center gap-1 text-saffron">
              {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={18} fill="currentColor" />)}
            </div>
            <blockquote className="mx-auto mt-6 max-w-3xl font-serif text-3xl leading-snug text-maroon md:text-4xl">
              “The Ganga Aarti felt even more beautiful because every detail was handled for us. We travelled with complete peace of mind.”
            </blockquote>
            <p className="mt-7 text-sm font-bold uppercase tracking-wider text-stone-500">Priya & Amit — Mumbai</p>
          </div>
        </section>

        <section className="bg-saffron py-16">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-7 px-5 text-center md:flex-row md:text-left lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-maroon/70">Your divine journey awaits</p>
              <h2 className="mt-2 font-serif text-3xl font-bold text-maroon md:text-4xl">Ready to visit Kashi?</h2>
            </div>
            <a
              href={whatsappLink('Hello! I would like to plan a trip to Kashi.')}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-full bg-maroon px-7 py-4 text-sm font-bold text-white transition hover:bg-white hover:text-maroon"
            >
              <Phone size={18} /> Plan with us
            </a>
          </div>
        </section>
      </main>

      {selectedPackage && (
        <PackageDetails item={selectedPackage} onClose={() => setSelectedPackage(null)} />
      )}

      <footer className="bg-[#321313] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <div className="font-serif text-2xl font-bold">{siteConfig.businessName}</div>
            <p className="mt-4 max-w-sm text-sm leading-7 text-white/60">
              Creating meaningful journeys across India’s most sacred destinations.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold text-saffron">Explore</h3>
            <div className="mt-4 space-y-3 text-sm text-white/70">
              <a className="block hover:text-saffron" href="#packages">Packages</a>
              <a className="block hover:text-saffron" href="#why-us">Why Us</a>
              <a className="block hover:text-saffron" href="#journeys">Journeys</a>
              <a className="block hover:text-saffron" href={`${import.meta.env.BASE_URL}admin.html`}>Website settings</a>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold text-saffron">Contact</h3>
            <div className="mt-4 space-y-3 text-sm text-white/70">
              <a className="block hover:text-saffron" href={whatsappLink()} target="_blank" rel="noreferrer">WhatsApp</a>
              <a className="block hover:text-saffron" href={siteConfig.instagramUrl || '#'} target="_blank" rel="noreferrer" aria-label="Instagram">Instagram</a>
              <a className="block hover:text-saffron" href={siteConfig.youtubeUrl || '#'} target="_blank" rel="noreferrer" aria-label="YouTube">YouTube</a>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/40">
          © 2027 {siteConfig.businessName}. All rights reserved.
        </div>
      </footer>
    </div>
  )
}

export default App
