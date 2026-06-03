/**
 * ResQNet Secure Backend - Auth Proxy
 * Handles ServiceNow API calls with credentials from .env
 */

const express = require('express');
const axios   = require('axios');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname)));

// ── ServiceNow Config ─────────────────────────────────────────────────────────
const INSTANCE_URL = `https://${process.env.SN_INSTANCE}.service-now.com`;
const SN_USER      = process.env.SN_USERNAME;
const SN_PASS      = process.env.SN_PASSWORD;
const SN_AUTH      = { username: SN_USER, password: SN_PASS };
const JSON_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

// ── Field Mapping (config/servicenow_field_mapping.json) ──────────────────────
const MAPPING_PATH = path.join(__dirname, 'config', 'servicenow_field_mapping.json');
let fieldMapping = {};
try {
  fieldMapping = JSON.parse(fs.readFileSync(MAPPING_PATH, 'utf8'));
  console.log('🔁 Loaded ServiceNow field mapping');
} catch {
  console.warn('⚠️  Field mapping not found; using defaults:', MAPPING_PATH);
}


/** Apply fieldMapping: rename any key that has a known alias */
function applyMapping(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    out[fieldMapping[k] ?? k] = v;
  }
  return out;
}

/** Parse "lat,lon" string → { latitude, longitude } numbers or empty strings */
function parseGPS(raw = '') {
  if (typeof raw === 'string' && raw.includes(',')) {
    const [a, b] = raw.split(',').map(s => s.trim());
    const lat = parseFloat(a), lon = parseFloat(b);
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) return { latitude: lat, longitude: lon };
  }
  return { latitude: '', longitude: '' };
}

/** Try to resolve a ServiceNow user sys_id from phone or email */
async function resolveCallerSysId(phone, email) {
  const get = async (query) => {
    const r = await axios.get(
      `${INSTANCE_URL}/api/now/table/sys_user?${query}&sysparm_limit=1&sysparm_fields=sys_id`,
      { auth: SN_AUTH, headers: JSON_HEADERS }
    );
    return r.data?.result?.[0]?.sys_id ?? null;
  };
  if (phone) {
    const id = await get(`sysparm_query=phoneLIKE${encodeURIComponent(phone)}`);
    if (id) return id;
  }
  if (email) {
    return await get(`sysparm_query=email=${encodeURIComponent(email)}`);
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/incident  – Create Incident
// ─────────────────────────────────────────────────────────────────────────────
app.post('/api/incident', async (req, res) => {
  try {
    const b = req.body;
    console.log('📋 Creating incident | keys:', Object.keys(b));

    const gpsRaw = b.u_gps_coordinates || b.gps || '';
    const { latitude, longitude } = parseGPS(gpsRaw);

    // Severity score: explicit numeric > named map > fallback null
    const SEVERITY_MAP = { critical: 10, high: 8, medium: 5, low: 2 };
    const severityStr  = (b.u_severity || '').toLowerCase();
    const severityScore = b.severity_score
      ?? SEVERITY_MAP[severityStr]
      ?? (b.u_severity ? Number(b.u_severity) || null : null);

    // Canonical incident payload (one value per field – no redundant twins)
    const incident = {
      // ── Standard ServiceNow fields ──────────────────────────────────────
      short_description : b.short_description || 'Emergency Report',
      description       : b.description || '',
      category          : b.category || 'inquiry',
      urgency           : b.urgency  || '1',
      impact            : b.impact   || '1',
      state             : b.state    || '1',          // 1=New
      location          : b.location || '',
      assignment_group  : b.assignment_group || b.u_assigned_department || '',
      work_notes        : buildWorkNotes(b),

      // ── Custom emergency fields ─────────────────────────────────────────
      u_incident_type         : b.u_incident_type || b.u_emergency_type || b.category || '',
      u_severity              : b.u_severity || '',
      u_severity_score        : severityScore,
      u_gps_coordinates       : gpsRaw,
      u_latitude              : latitude,
      u_longitude             : longitude,
      u_assigned_department   : b.u_assigned_department || b.assignment_group || '',
      u_status                : b.u_status || 'New',
      u_ai_summary            : b.u_ai_summary || b.description || '',
      u_reporter_name         : b.u_reporter_name || b.reporter_name || b.caller_name || '',
      u_reporter_phone        : b.u_reporter_phone || b.reporter_phone || '',
      u_reporter_email        : b.u_reporter_email || b.reporter_email || '',
      u_incident_media        : b.u_incident_media || [],
      u_response_eta          : b.u_response_eta || '',
      u_acknowledgement_status: b.u_acknowledgement_status || 'Pending',
      u_citizen_notified      : b.u_citizen_notified === true || false,
      u_postal_code           : b.u_postal_code || '',
      u_validation_confidence : b.u_validation_confidence || '',
    };

    // Apply field-name aliases from mapping file
    let payload = applyMapping(incident);

    // Pass through any explicit x_<scope>_ fields from the client untouched
    for (const [k, v] of Object.entries(b)) {
      if (k.startsWith('x_')) payload[k] = v;
    }

    // Attempt caller_id resolution
    try {
      const sysId = await resolveCallerSysId(
        payload.u_reporter_phone,
        payload.u_reporter_email
      );
      if (sysId) payload.caller_id = sysId;
    } catch (e) {
      console.warn('⚠️  Caller lookup failed:', e.message);
    }

    console.log('📤 Sending to ServiceNow:', payload);

    const snRes = await axios.post(
      `${INSTANCE_URL}/api/now/table/incident`,
      payload,
      { auth: SN_AUTH, headers: JSON_HEADERS }
    );

    const result = snRes.data.result || snRes.data;
    console.log('✅ Incident created:', result.number);
    return res.json(result);

  } catch (err) {
    console.error('❌ Incident creation error:', err.response?.data || err.message);
    return res.status(err.response?.status || 500).json({
      error  : err.response?.data?.error?.message || err.message,
      details: err.response?.data
    });
  }
});

/** Build a structured work_notes string from form data */
function buildWorkNotes(b) {
  return [
    '🚨 EMERGENCY REPORT — ResQNet',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `📍 Location       : ${b.location           || 'Not provided'}`,
    `🆘 Emergency Type : ${b.u_emergency_type || b.category || 'Unknown'}`,
    `⚠️  Severity       : ${b.u_severity         || 'Unknown'}`,
    `👤 Reporter       : ${b.u_reporter_name || b.caller_name || 'Unknown'}`,
    `📞 Phone          : ${b.u_reporter_phone || 'Not provided'}`,
    `✉️  Email          : ${b.u_reporter_email  || 'Not provided'}`,
    `🗺️  GPS            : ${b.u_gps_coordinates  || 'Not provided'}`,
    `📮 Postal Code    : ${b.u_postal_code       || 'Not provided'}`,
    `✅ Confidence     : ${b.u_validation_confidence || 'Unknown'}`,
  ].join('\n');
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/admin/login  – Validate admin against ServiceNow
// ─────────────────────────────────────────────────────────────────────────────
app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  try {
    const r = await axios.get(
      `${INSTANCE_URL}/api/now/table/sys_user` +
      `?sysparm_query=user_name=${encodeURIComponent(username)}` +
      `&sysparm_limit=1&sysparm_fields=sys_id,user_name,first_name,last_name,email`,
      { auth: { username, password }, headers: JSON_HEADERS }
    );

    const user = r.data?.result?.[0];
    if (!user) {
      return res.status(401).json({ error: 'User not found in ServiceNow' });
    }

    console.log('✅ Admin login:', user.user_name);
    return res.json({
      success: true,
      user: {
        username : user.user_name,
        firstName: user.first_name,
        lastName : user.last_name,
        email    : user.email,
        sys_id   : user.sys_id,
      },
    });

  } catch (err) {
    console.error('❌ Auth error:', err.response?.status, err.response?.data?.error?.message);
    return res.status(401).json({
      error: err.response?.status === 401 ? 'Invalid credentials' : 'Authentication failed',
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/incidents  – List incidents (requires Basic Auth header)
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/incidents', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Basic ')) {
    return res.status(401).json({ error: 'Unauthorized — missing Basic auth header' });
  }

  // Decode and verify credentials against ServiceNow
  const [username, password] = Buffer.from(authHeader.slice(6), 'base64')
    .toString('ascii').split(':');

  try {
    await axios.get(
      `${INSTANCE_URL}/api/now/table/sys_user?sysparm_query=user_name=${encodeURIComponent(username)}&sysparm_limit=1`,
      { auth: { username, password }, headers: JSON_HEADERS }
    );
  } catch {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Credentials valid — fetch incidents using service account
  try {
    const limit = parseInt(req.query.limit) || 50;
    const query = `active=true^ORDERBYDESCsys_created_on&sysparm_limit=${limit}`;

    const r = await axios.get(
      `${INSTANCE_URL}/api/now/table/incident?sysparm_query=${query}`,
      { auth: SN_AUTH, headers: JSON_HEADERS }
    );

    return res.json({ success: true, incidents: r.data.result || [] });

  } catch (err) {
    console.error('❌ Incident fetch error:', err.response?.data || err.message);
    return res.status(err.response?.status || 500).json({
      error: err.response?.data || err.message
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/incident  – Fetch single or recent incidents (service-account only)
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/incident', async (req, res) => {
  try {
    const query = req.query.number
      ? `sysparm_query=number=${req.query.number}&sysparm_limit=1`
      : 'sysparm_query=active=true^ORDERBYDESCsys_created_on&sysparm_limit=10';

    const r = await axios.get(
      `${INSTANCE_URL}/api/now/table/incident?${query}`,
      { auth: SN_AUTH, headers: JSON_HEADERS }
    );
    return res.json(r.data.result || []);

  } catch (err) {
    console.error('❌ Incident fetch error:', err.response?.data || err.message);
    return res.status(err.response?.status || 500).json({
      error: err.response?.data || err.message
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Health Check
// ─────────────────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status    : 'OK',
    serviceNow: INSTANCE_URL,
    message   : 'Backend proxy is running — credentials are server-side only',
  });
});

// ── Static routes ─────────────────────────────────────────────────────────────
app.get('/',      (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/admin', (_req, res) => res.sendFile(path.join(__dirname, 'admin.html')));

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 ResQNet backend running on http://localhost:${PORT}`);
  console.log(`📡 ServiceNow: ${INSTANCE_URL}`);
  console.log(`🔒 Credentials secured on backend\n`);
});

