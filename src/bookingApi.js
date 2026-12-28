function apiBase(config) {
  return (config.bookingBackendUrl || '').trim().replace(/\/+$/, '')
}

function apiHeaders(config, accessToken) {
  return {
    apikey: config.bookingAnonKey,
    Authorization: `Bearer ${accessToken || config.bookingAnonKey}`,
    'Content-Type': 'application/json',
  }
}

async function readResponse(response) {
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.msg || result.message || result.error_description || result.error || `Request failed (${response.status})`)
  }
  return result
}

export function isBookingReady(config) {
  return Boolean(config.bookingBackendUrl?.trim() && config.bookingAnonKey?.trim())
}

export async function signUpCustomer(config, email, password) {
  const redirect = `${window.location.origin}${window.location.pathname}`
  const response = await fetch(`${apiBase(config)}/auth/v1/signup?redirect_to=${encodeURIComponent(redirect)}`, {
    method: 'POST',
    headers: apiHeaders(config),
    body: JSON.stringify({ email, password }),
  })
  return readResponse(response)
}

export async function signInUser(config, email, password) {
  const response = await fetch(`${apiBase(config)}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: apiHeaders(config),
    body: JSON.stringify({ email, password }),
  })
  return readResponse(response)
}

export async function createBooking(config, accessToken, booking) {
  const response = await fetch(`${apiBase(config)}/rest/v1/bookings`, {
    method: 'POST',
    headers: {
      ...apiHeaders(config, accessToken),
      Prefer: 'return=representation',
    },
    body: JSON.stringify(booking),
  })
  return readResponse(response)
}

export async function getBookings(config, accessToken, ownUserId) {
  const query = new URLSearchParams({
    select: '*',
    order: 'created_at.desc',
  })
  if (ownUserId) query.set('user_id', `eq.${ownUserId}`)
  const response = await fetch(`${apiBase(config)}/rest/v1/bookings?${query}`, {
    headers: apiHeaders(config, accessToken),
  })
  return readResponse(response)
}

export async function updateBooking(config, accessToken, bookingId, status) {
  const response = await fetch(
    `${apiBase(config)}/rest/v1/bookings?id=eq.${encodeURIComponent(bookingId)}`,
    {
      method: 'PATCH',
      headers: {
        ...apiHeaders(config, accessToken),
        Prefer: 'return=representation',
      },
      body: JSON.stringify({ status }),
    },
  )
  return readResponse(response)
}

export async function isBookingAdmin(config, accessToken) {
  const response = await fetch(`${apiBase(config)}/rest/v1/rpc/is_booking_admin`, {
    method: 'POST',
    headers: apiHeaders(config, accessToken),
    body: '{}',
  })
  return readResponse(response)
}
