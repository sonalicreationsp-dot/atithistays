// Backend-Functional Services for StayFinder
// 1. WhatsAppBackendService: Logs inquiries to backend API + localStorage and opens WhatsApp chat
// 2. AdminEnquiryService: Handles the 5-second pop-up enquiry form and routes payloads to Admin Panel storage/API

const POPUP_SEEN = 'stayfinder_popup_seen_session';
const ADMIN_KEY = 'stayfinder_admin_key';

// JSON request helper. Throws an Error with the server's message on failure.
async function api(url, { method = 'GET', body, admin = false, keepalive = false } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (admin) headers.Authorization = `Bearer ${AdminEnquiryService.getKey()}`;
  let res;
  try {
    res = await fetch(url, { method, headers, keepalive, body: body && JSON.stringify(body) });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong. Please try again.');
    err.status = res.status;
    throw err;
  }
  return data;
}

function makeRef(prefix) {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const stamp = Date.now().toString().slice(-4);
  return `${prefix}-${stamp}${rand}`;
}

const WhatsAppBackendService = {
  sendInquiry({ listing = null, roomName = '', cin = '', cout = '', guests = 1, customMessage = '' } = {}) {
    const cfg = window.STAYFINDER_CONFIG;
    const referenceId = makeRef('SF-WA');

    let messageText = customMessage.trim();
    if (!messageText) {
      if (listing) {
        const roomPart = roomName ? ` (${roomName})` : '';
        const datePart = cin && cout ? ` from ${cin} to ${cout}` : '';
        messageText = `Hello ${cfg.brandName}! I'm interested in "${listing.title}" in ${listing.place}${roomPart}${datePart} for ${guests} guest${guests > 1 ? 's' : ''}. Could you share availability and details? [Ref: ${referenceId}]`;
      } else {
        messageText = `Hello ${cfg.brandName} Concierge! I would love assistance finding a peaceful stay${cin && cout ? ` from ${cin} to ${cout}` : ''} for ${guests} guest${guests > 1 ? 's' : ''}. [Ref: ${referenceId}]`;
      }
    } else if (!messageText.includes(referenceId)) {
      messageText += ` [Ref: ${referenceId}]`;
    }

    const record = {
      referenceId,
      channel: 'whatsapp',
      status: 'dispatched',
      listingId: listing ? listing.id : null,
      listingTitle: listing ? listing.title : 'General Concierge',
      location: listing ? listing.place : 'All Destinations',
      roomName: roomName || null,
      checkIn: cin || null,
      checkOut: cout || null,
      guests,
      message: messageText,
      createdAt: new Date().toISOString()
    };

    // keepalive lets the log finish even while WhatsApp opens
    api(cfg.whatsappEndpoint, { method: 'POST', body: record, keepalive: true })
      .catch(e => console.warn('WhatsApp log failed:', e.message));

    const waUrl = `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(messageText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    return record;
  }
};

const AdminEnquiryService = {
  getKey() {
    try { return sessionStorage.getItem(ADMIN_KEY) || ''; } catch { return ''; }
  },

  setKey(key) {
    try { key ? sessionStorage.setItem(ADMIN_KEY, key) : sessionStorage.removeItem(ADMIN_KEY); } catch { /* ignore */ }
  },

  getQueue() {
    return api('/api/admin/queue', { admin: true });
  },

  remove(item) {
    return api('/api/admin/queue', { method: 'DELETE', admin: true, body: item });
  },

  async submitEnquiry(formData) {
    const cfg = window.STAYFINDER_CONFIG;
    const record = {
      source: formData.source || '5s_popup_modal',
      guest: {
        fullName: (formData.fullName || '').trim(),
        phone: (formData.phone || '').trim(),
        email: (formData.email || '').trim()
      },
      trip: {
        destination: (formData.destination || 'Flexible').trim(),
        checkIn: formData.checkIn || null,
        checkOut: formData.checkOut || null,
        guests: Number(formData.guests) || 2,
        budgetRange: formData.budgetRange || 'Any'
      },
      notes: (formData.notes || '').trim()
    };
    const { referenceId } = await api(cfg.adminEnquiryEndpoint, { method: 'POST', body: record });
    this.setPopupState('submitted');
    return { ...record, referenceId };
  },

  setPopupState(value) {
    try { sessionStorage.setItem(POPUP_SEEN, value); } catch { /* ignore */ }
  },

  markPopupDismissed() {
    this.setPopupState('dismissed');
  },

  wasPopupHandled() {
    try {
      return Boolean(sessionStorage.getItem(POPUP_SEEN));
    } catch {
      return false;
    }
  },

  exportJSON(queue) {
    const payload = { exportedAt: new Date().toISOString(), ...queue };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stayfinder-admin-queue-${iso(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
};
