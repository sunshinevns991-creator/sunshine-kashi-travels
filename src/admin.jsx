import { useState } from 'react'
import { Settings2 } from 'lucide-react'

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

    if (currentImages.length + selectedFiles.length > 3) {
      setError('Har package mein zyada se zyada 3 photos laga sakte hain. Pehle koi photo hataayein.')
      return
    }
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
    setMessage('GitHub se disconnect ho gaya. Token browser mein save nahi kiya gaya tha.')
    setError('')
  }

  function updatePackage(index, key, value) {
    const packages = config.packages.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [key]: value } : item,
    )
    updateConfig('packages', packages)
  }

  function updateVideo(index, key, value) {
    const videos = config.videos.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [key]: value } : item,
    )
    updateConfig('videos', videos)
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
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-bold text-maroon">Tour packages</h2>
                <button
                  type="button"
                  onClick={() => updateConfig('packages', [...config.packages, { name: '', duration: '', location: '', price: '', description: '', images: ['/images/varanasi.svg'] }])}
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
                          <span className="text-sm font-semibold text-stone-700">Package ki poori jaankari</span>
                          <textarea
                            rows="3"
                            value={item.description ?? ''}
                            onChange={(event) => updatePackage(index, 'description', event.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                          />
                        </label>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-stone-700">Package ki photos</p>
                            <p className="mt-1 text-xs text-stone-500">Ek baar mein kai photos chunein; har package mein zyada se zyada 3.</p>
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
