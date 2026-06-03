/**
 * ServiceNow API Utility for ResQNet
 * Uses secure OAuth2 backend for authentication
 */

const SNOW = {
  // Backend OAuth2 proxy URL
  API_URL: 'http://localhost:3000/api',

  async request(endpoint, method = 'GET', body = null) {
    const url = `${this.API_URL}/${endpoint}`;
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`ServiceNow API Error: ${response.status} ${errorData.error || response.statusText}`);
      }
      const data = await response.json();
      return Array.isArray(data) ? data : (data.result || data);
    } catch (error) {
      console.error('SNOW Request Failed:', error);
      throw error;
    }
  },

  async createIncident(payload) {
    // Parse GPS into lat / lon
    let lat = '';
    let lon = '';
    const gpsRaw = payload.u_gps_coordinates || payload.gps || '';
    if (typeof gpsRaw === 'string' && gpsRaw.includes(',')) {
      const parts = gpsRaw.split(',');
      if (parts.length === 2) {
        lat = parts[0].trim();
        lon = parts[1].trim();
      }
    }

    const incidentData = {
      // Standard incident fields
      short_description: payload.short_description || ('EMERGENCY: ' + (payload.u_emergency_type || 'Unknown')),
      description: payload.description || '',
      urgency: payload.urgency || '1',
      impact: payload.impact || '1',
      category: payload.category || 'inquiry',
      location: payload.location || '',

      // Emergency custom fields
      u_emergency_type: payload.u_emergency_type || '',
      u_severity: payload.u_severity || 'critical',
      u_gps_coordinates: gpsRaw,
      u_latitude: lat,
      u_longitude: lon,
      u_reporter_phone: payload.u_reporter_phone || payload.caller_phone || '',
      u_reporter_name: payload.u_reporter_name || payload.reporter_name || payload.caller_name || '',
      u_reporter_email: payload.u_reporter_email || payload.caller_email || '',
      u_validation_confidence: payload.u_validation_confidence || 'high',
      location: payload.location || '',

      // Work notes with full emergency details (kept for context)
      work_notes: payload.work_notes || ''
    };

    return await this.request('incident', 'POST', incidentData);
  },

  async getIncident(number) {
    const result = await this.request(`incident?sysparm_query=number=${number}&sysparm_limit=1`);
    if (result && result.length > 0) {
      return result[0];
    }
    throw new Error('Incident not found');
  },

  async getActiveIncidents() {
    const result = await this.request('incident?sysparm_query=active=true^ORDERBYDESCsys_created_on&sysparm_limit=10');
    return result.map(inc => ({
      id: inc.sys_id,
      number: inc.number,
      type: inc.u_emergency_type || inc.category || 'emergency',
      title: inc.short_description,
      desc: inc.description,
      location: inc.location || 'Unknown',
      time: this.getTimeAgo(inc.sys_created_on)
    }));
  },

  getTimeAgo(dateString) {
    const date = new Date(dateString);
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  }
};
