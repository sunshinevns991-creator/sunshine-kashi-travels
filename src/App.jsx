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
            aria-label="Pichhli photo"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-maroon shadow hover:bg-white"
            aria-label="Agli photo"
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

function App() {
  const [menuOpen, setMenuOpen] = useState(false)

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
                      <p className="mt-3 text-sm leading-6 text-stone-600">{item.description}</p>
                    )}
                    <div className="mt-6 flex items-end justify-between border-t border-stone-100 pt-5">
                      <div>
                        <span className="text-xs text-stone-500">Starting from</span>
                        <div className="mt-1 font-serif text-2xl font-bold text-maroon">{item.price}</div>
                      </div>
                      <a
                        href={whatsappLink(`Namaste! I am interested in the ${item.name} package.`)}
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
                            href={whatsappLink('Namaste! Please share the video journey details.')}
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
              href={whatsappLink('Namaste! I would like to plan a Kashi trip.')}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-full bg-maroon px-7 py-4 text-sm font-bold text-white transition hover:bg-white hover:text-maroon"
            >
              <Phone size={18} /> Plan with us
            </a>
          </div>
        </section>
      </main>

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
          © {new Date().getFullYear()} {siteConfig.businessName}. All rights reserved.
        </div>
      </footer>
    </div>
  )
}

export default App
