# ResQNet ServiceNow Configuration Guide
## Complete Step-by-Step Setup for Emergency Management System

---

## PART 1: CREATE CUSTOM TABLES

### TABLE 1: Emergency Type Master (`u_emergency_type`)

**Purpose:** Stores all emergency types with response team assignments

**Steps:**
1. Go to **System Definition → Tables & Columns → Tables**
2. Click **New**
3. Fill in:
   - **Label:** Emergency Type Master
   - **Name:** u_emergency_type
   - **Extends:** (leave empty)

4. Click **Create**
5. Add the following columns:

| Column Label | Column Name | Type | Mandatory | Default |
|---|---|---|---|---|
| Type Name | u_type_name | String | Yes | |
| Category | u_category | Choice | Yes | medical |
| Response Team | u_response_team | Table Reference | Yes | Assign team |
| SLA (minutes) | u_sla_minutes | Integer | Yes | 15 |
| Severity Default | u_severity_default | Choice | Yes | high |
| Description | u_description | String | No | |
| Active | active | Boolean | Yes | true |

**Choice Options for Category:**
- medical
- fire
- flood
- accident
- safety
- chemical
- earthquake
- missing_person
- cybercrime
- wildlife
- other

6. In the **Response Team** column:
   - Click the **Reference** button
   - Select **System User** table (or create a Teams table)

7. Click **Save**

---

### TABLE 2: Response Team Routing (`u_response_routing`)

**Purpose:** Maps incidents to response teams based on location and emergency type

**Steps:**
1. Go to **System Definition → Tables & Columns → Tables**
2. Click **New**
3. Fill in:
   - **Label:** Response Team Routing
   - **Name:** u_response_routing
   - **Extends:** (leave empty)

4. Click **Create**
5. Add columns:

| Column Label | Column Name | Type | Mandatory |
|---|---|---|---|
| Emergency Type | u_emergency_type | Table Reference | Yes |
| City/Region | u_city | String | Yes |
| Assigned Team | u_assigned_team | Table Reference | Yes |
| Team Lead | u_team_lead | Table Reference | No |
| Team Email | u_team_email | String | No |
| Team Phone | u_team_phone | String | No |
| Status | u_status | Choice | Yes |

**Choice Options for Status:**
- active
- inactive
- on_leave
- training

6. Click **Save**

---

### TABLE 3: GPS Incident Log (`u_gps_incidents`)

**Purpose:** Stores GPS coordinates for mapping and resource dispatch

**Steps:**
1. Go to **System Definition → Tables & Columns → Tables**
2. Click **New**
3. Fill in:
   - **Label:** GPS Incident Log
   - **Name:** u_gps_incidents
   - **Extends:** (leave empty)

4. Click **Create**
5. Add columns:

| Column Label | Column Name | Type | Mandatory |
|---|---|---|---|
| Incident Reference | u_incident_ref | Table Reference | Yes |
| Latitude | u_latitude | Decimal | Yes |
| Longitude | u_longitude | Decimal | Yes |
| Postal Code | u_postal_code | String | Yes |
| Address | u_address | String | Yes |
| Accuracy (meters) | u_accuracy | Integer | No |
| Timestamp | u_timestamp | Date/Time | Yes |
| Nearest Hospital | u_nearest_hospital | String | No |
| Distance (km) | u_distance_km | Decimal | No |

6. Click **Save**

---

### TABLE 4: Validation Score Log (`u_validation_scores`)

**Purpose:** Tracks anti-fraud validation confidence for incidents

**Steps:**
1. Go to **System Definition → Tables & Columns → Tables**
2. Click **New**
3. Fill in:
   - **Label:** Validation Score Log
   - **Name:** u_validation_scores
   - **Extends:** (leave empty)

4. Click **Create**
5. Add columns:

| Column Label | Column Name | Type | Mandatory |
|---|---|---|---|
| Incident Reference | u_incident_ref | Table Reference | Yes |
| Confidence Score | u_confidence_score | Decimal | Yes |
| Validation Type | u_validation_type | Choice | Yes |
| Validation Result | u_validation_result | Choice | Yes |
| Validator Details | u_validator_details | String | No |
| Timestamp | u_timestamp | Date/Time | Yes |

**Validation Type Options:**
- earthquake_check
- weather_check
- air_quality_check
- geo_location_check

**Validation Result Options:**
- passed
- warning
- failed

6. Click **Save**

---

### TABLE 5: Responder On-Duty (`u_responder_onduty`)

**Purpose:** Tracks which responders are on duty

**Steps:**
1. Go to **System Definition → Tables & Columns → Tables**
2. Click **New**
3. Fill in:
   - **Label:** Responder On-Duty
   - **Name:** u_responder_onduty
   - **Extends:** (leave empty)

4. Click **Create**
5. Add columns:

| Column Label | Column Name | Type | Mandatory |
|---|---|---|---|
| Responder Name | u_responder | Table Reference | Yes |
| Team | u_team | Table Reference | Yes |
| Shift Start | u_shift_start | Date/Time | Yes |
| Shift End | u_shift_end | Date/Time | Yes |
| Status | u_status | Choice | Yes |
| Current Location | u_location | String | No |
| Contact Number | u_contact | String | No |

**Status Options:**
- available
- responding
- busy
- on_break
- offline

6. Click **Save**

---

## PART 2: ADD FIELDS TO INCIDENT TABLE

Add these fields to the standard **Incident** table to capture ResQNet data:

1. Go to **System Definition → Tables & Columns → Incident**
2. Click **Insert a new row**
3. Add these fields:

| Label | Name | Type | Mandatory |
|---|---|---|---|
| Emergency Type | u_emergency_type | Choice | No |
| GPS Latitude | u_gps_latitude | Decimal | No |
| GPS Longitude | u_gps_longitude | Decimal | No |
| Postal Code | u_postal_code | String | No |
| Reporter Phone | u_reporter_phone | String | No |
| Reporter Email | u_reporter_email | String | No |
| Validation Confidence | u_validation_confidence | Choice | No |
| Response Team | u_response_team | Table Reference | No |
| Estimated Distance | u_estimated_distance | String | No |
| Nearest Resource | u_nearest_resource | String | No |

**Validation Confidence Options:**
- high
- medium
- low
- unverified

---

## PART 3: CREATE BUSINESS RULES

### BUSINESS RULE 1: Medical Emergency Auto-Assignment

**Purpose:** Automatically assign medical emergencies to hospital teams

**Steps:**
1. Go to **System Definition → Business Rules**
2. Click **New**
3. Fill in:
   - **Name:** Medical Emergency Auto Assignment
   - **Table:** Incident
   - **When to run:** Before
   - **Trigger:** Insert or Update

4. In the **Conditions** section:
   ```
   Emergency Type is 🏥 Medical Emergency
   AND
   State is not Resolved
   ```

5. In the **Advanced** tab, in the **Script** section, add:

```javascript
(function executeRule(current, previous) {
    if (current.u_emergency_type == '🏥 Medical Emergency') {
        // Set to Critical
        current.urgency = '1';
        current.impact = '1';
        
        // Find nearest hospital team
        var teamGR = new GlideRecord('u_response_routing');
        teamGR.addQuery('u_emergency_type', '🏥 Medical Emergency');
        teamGR.addQuery('u_city', 'LIKE', '%Hyderabad%');
        teamGR.setLimit(1);
        teamGR.query();
        
        if (teamGR.next()) {
            current.assignment_group = teamGR.u_assigned_team;
            current.assigned_to = teamGR.u_team_lead;
        }
        
        // Set SLA
        current.sla_target = gs.getDate() + 5 * 60 * 1000; // 5 minutes
    }
})(current, previous);
```

6. Click **Insert**
7. In **Permissions**, select **Insert, Update**
8. Click **Submit**

---

### BUSINESS RULE 2: Fire Emergency Auto-Assignment

**Purpose:** Route fire emergencies to fire department

**Steps:**
1. Go to **System Definition → Business Rules**
2. Click **New**
3. Fill in:
   - **Name:** Fire Emergency Auto Assignment
   - **Table:** Incident
   - **When to run:** Before
   - **Trigger:** Insert or Update

4. **Conditions:**
   ```
   Emergency Type is 🔥 Fire / Explosion
   AND
   State is not Resolved
   ```

5. **Script:**

```javascript
(function executeRule(current, previous) {
    if (current.u_emergency_type == '🔥 Fire / Explosion') {
        // Set to Critical
        current.urgency = '1';
        current.impact = '1';
        
        // Assign to Fire Department
        var teamGR = new GlideRecord('u_response_routing');
        teamGR.addQuery('u_emergency_type', '🔥 Fire / Explosion');
        teamGR.setLimit(1);
        teamGR.query();
        
        if (teamGR.next()) {
            current.assignment_group = teamGR.u_assigned_team;
            current.assigned_to = teamGR.u_team_lead;
        }
        
        // Create evacuation alert
        current.comments = '[FIRE EMERGENCY] Evacuation alert issued for area: ' + current.location;
        
        // Set SLA to 3 minutes
        current.sla_target = gs.getDate() + 3 * 60 * 1000;
    }
})(current, previous);
```

6. Click **Insert**

---

### BUSINESS RULE 3: Flood Emergency Auto-Assignment

**Purpose:** Route flood emergencies to disaster management

**Steps:**
1. Go to **System Definition → Business Rules**
2. Click **New**
3. Fill in:
   - **Name:** Flood Emergency Auto Assignment
   - **Table:** Incident
   - **When to run:** Before
   - **Trigger:** Insert or Update

4. **Conditions:**
   ```
   Emergency Type is 🌊 Flood / Water Emergency
   AND
   State is not Resolved
   ```

5. **Script:**

```javascript
(function executeRule(current, previous) {
    if (current.u_emergency_type == '🌊 Flood / Water Emergency') {
        // Set urgency based on severity
        var severity = current.u_validation_confidence;
        
        if (severity == 'critical') {
            current.urgency = '1';
            current.impact = '1';
        } else if (severity == 'high') {
            current.urgency = '2';
            current.impact = '2';
        } else {
            current.urgency = '3';
            current.impact = '2';
        }
        
        // Assign to Disaster Management team
        var teamGR = new GlideRecord('u_response_routing');
        teamGR.addQuery('u_emergency_type', '🌊 Flood / Water Emergency');
        teamGR.setLimit(1);
        teamGR.query();
        
        if (teamGR.next()) {
            current.assignment_group = teamGR.u_assigned_team;
            current.assigned_to = teamGR.u_team_lead;
        }
        
        // Add flood zone alert
        current.comments = '[FLOOD ALERT] Location: ' + current.location + 
                          ' Coordinates: ' + current.u_gps_latitude + ',' + current.u_gps_longitude;
        
        // Set SLA to 10 minutes
        current.sla_target = gs.getDate() + 10 * 60 * 1000;
    }
})(current, previous);
```

6. Click **Insert**

---

### BUSINESS RULE 4: Road Accident Auto-Assignment

**Purpose:** Route accidents to traffic police

**Steps:**
1. Go to **System Definition → Business Rules**
2. Click **New**
3. Fill in:
   - **Name:** Road Accident Auto Assignment
   - **Table:** Incident
   - **When to run:** Before
   - **Trigger:** Insert or Update

4. **Conditions:**
   ```
   Emergency Type is 🚗 Road Accident
   AND
   State is not Resolved
   ```

5. **Script:**

```javascript
(function executeRule(current, previous) {
    if (current.u_emergency_type == '🚗 Road Accident') {
        // Set urgency
        current.urgency = '2';
        current.impact = '1';
        
        // Assign to Traffic Police
        var teamGR = new GlideRecord('u_response_routing');
        teamGR.addQuery('u_emergency_type', '🚗 Road Accident');
        teamGR.setLimit(1);
        teamGR.query();
        
        if (teamGR.next()) {
            current.assignment_group = teamGR.u_assigned_team;
            current.assigned_to = teamGR.u_team_lead;
        }
        
        // Notify nearby hospitals
        current.comments = '[ACCIDENT ALERT] Location: ' + current.location + 
                          ' - Notify nearby hospitals for standby';
        
        // Set SLA to 7 minutes
        current.sla_target = gs.getDate() + 7 * 60 * 1000;
    }
})(current, previous);
```

6. Click **Insert**

---

### BUSINESS RULE 5: Women Safety Auto-Assignment

**Purpose:** Route women safety incidents to specialized team

**Steps:**
1. Go to **System Definition → Business Rules**
2. Click **New**
3. Fill in:
   - **Name:** Women Safety Auto Assignment
   - **Table:** Incident
   - **When to run:** Before
   - **Trigger:** Insert or Update

4. **Conditions:**
   ```
   Emergency Type is 🛡️ Women / Personal Safety
   AND
   State is not Resolved
   ```

5. **Script:**

```javascript
(function executeRule(current, previous) {
    if (current.u_emergency_type == '🛡️ Women / Personal Safety') {
        // Set to Critical
        current.urgency = '1';
        current.impact = '1';
        
        // Assign to Women Safety team
        var teamGR = new GlideRecord('u_response_routing');
        teamGR.addQuery('u_emergency_type', '🛡️ Women / Personal Safety');
        teamGR.setLimit(1);
        teamGR.query();
        
        if (teamGR.next()) {
            current.assignment_group = teamGR.u_assigned_team;
            current.assigned_to = teamGR.u_team_lead;
        }
        
        // Log GPS securely
        current.comments = '[SAFETY ALERT - CONFIDENTIAL] GPS logged securely. ' +
                          'Location coordinates: ' + current.u_gps_latitude + ',' + current.u_gps_longitude;
        
        // Alert police
        var incidentLog = new GlideRecord('incident');
        incidentLog.short_description = 'POLICE ALERT - Women Safety Incident';
        incidentLog.description = 'Related to incident: ' + current.number;
        incidentLog.assignment_group = 'Police Department'; // Change to actual group ID
        incidentLog.insert();
        
        // Set SLA to 5 minutes
        current.sla_target = gs.getDate() + 5 * 60 * 1000;
    }
})(current, previous);
```

6. Click **Insert**

---

### BUSINESS RULE 6: Chemical/Gas Leak Auto-Assignment

**Purpose:** Route hazmat incidents to specialized team

**Steps:**
1. Go to **System Definition → Business Rules**
2. Click **New**
3. Fill in:
   - **Name:** Chemical Leak Auto Assignment
   - **Table:** Incident
   - **When to run:** Before
   - **Trigger:** Insert or Update

4. **Conditions:**
   ```
   Emergency Type is ☣️ Chemical / Gas Leak
   AND
   State is not Resolved
   ```

5. **Script:**

```javascript
(function executeRule(current, previous) {
    if (current.u_emergency_type == '☣️ Chemical / Gas Leak') {
        // Set to Critical
        current.urgency = '1';
        current.impact = '1';
        
        // Assign to Hazmat team
        var teamGR = new GlideRecord('u_response_routing');
        teamGR.addQuery('u_emergency_type', '☣️ Chemical / Gas Leak');
        teamGR.setLimit(1);
        teamGR.query();
        
        if (teamGR.next()) {
            current.assignment_group = teamGR.u_assigned_team;
            current.assigned_to = teamGR.u_team_lead;
        }
        
        // Alert nearby residents
        current.comments = '[HAZMAT ALERT] Chemical leak reported at: ' + current.location +
                          '. Evacuation recommended within 500m radius.';
        
        // Set SLA to 5 minutes
        current.sla_target = gs.getDate() + 5 * 60 * 1000;
    }
})(current, previous);
```

6. Click **Insert**

---

### BUSINESS RULE 7: Missing Person Auto-Assignment

**Purpose:** Route missing person alerts to search teams

**Steps:**
1. Go to **System Definition → Business Rules**
2. Click **New**
3. Fill in:
   - **Name:** Missing Person Auto Assignment
   - **Table:** Incident
   - **When to run:** Before
   - **Trigger:** Insert or Update

4. **Conditions:**
   ```
   Emergency Type is 🔍 Missing Person
   AND
   State is not Resolved
   ```

5. **Script:**

```javascript
(function executeRule(current, previous) {
    if (current.u_emergency_type == '🔍 Missing Person') {
        // Set to High priority
        current.urgency = '2';
        current.impact = '1';
        
        // Assign to Search & Rescue team
        var teamGR = new GlideRecord('u_response_routing');
        teamGR.addQuery('u_emergency_type', '🔍 Missing Person');
        teamGR.setLimit(1);
        teamGR.query();
        
        if (teamGR.next()) {
            current.assignment_group = teamGR.u_assigned_team;
            current.assigned_to = teamGR.u_team_lead;
        }
        
        // Log search coordinates
        current.comments = '[MISSING PERSON ALERT] Last seen at: ' + current.location +
                          ' GPS: ' + current.u_gps_latitude + ',' + current.u_gps_longitude +
                          '. Initiate search from this location.';
        
        // Set SLA to 15 minutes
        current.sla_target = gs.getDate() + 15 * 60 * 1000;
    }
})(current, previous);
```

6. Click **Insert**

---

## PART 4: CREATE AUTOMATED NOTIFICATIONS

### NOTIFICATION 1: Medical Emergency Alert

**Steps:**
1. Go to **System Notification → Email → Notification**
2. Click **New**
3. Fill in:
   - **Name:** Medical Emergency Team Alert
   - **Table:** Incident
   - **Send when:** Insert or Update
   - **Conditions:**
     ```
     Emergency Type is 🏥 Medical Emergency
     AND
     State is New or In Progress
     ```

4. Under **Recipients** → **Send to:** 
   - Add assignment_group users
   - Add assigned_to user

5. **Email Body:**
```
🚨 MEDICAL EMERGENCY ALERT 🚨

Incident: ${number}
Location: ${location}
Address: ${u_gps_latitude}, ${u_gps_longitude}

Patient Status: ${description}
Severity: ${u_validation_confidence}
Reporter: ${caller_id}
Contact: ${u_reporter_phone}

SLA: ${sla_target}

RESPOND IMMEDIATELY
```

6. Click **Insert**

---

### NOTIFICATION 2: Fire Emergency Alert

**Steps:**
1. Go to **System Notification → Email → Notification**
2. Click **New**
3. Fill in:
   - **Name:** Fire Emergency Dispatch Alert
   - **Table:** Incident
   - **Send when:** Insert or Update
   - **Conditions:**
     ```
     Emergency Type is 🔥 Fire / Explosion
     AND
     State is New
     ```

4. **Recipients:** Fire Department Assignment Group

5. **Email Body:**
```
🔥 FIRE EMERGENCY - IMMEDIATE DISPATCH 🔥

Incident: ${number}
Location: ${location}
Coordinates: ${u_gps_latitude}, ${u_gps_longitude}

Description: ${description}
Severity: CRITICAL

Reporter: ${caller_id}
Contact: ${u_reporter_phone}

DISPATCH FIRE TRUCKS NOW
```

6. Click **Insert**

---

### NOTIFICATION 3: Flood Emergency Alert

**Steps:**
1. Go to **System Notification → Email → Notification**
2. Click **New**
3. Fill in:
   - **Name:** Flood Emergency Disaster Alert
   - **Table:** Incident
   - **Send when:** Insert or Update
   - **Conditions:**
     ```
     Emergency Type is 🌊 Flood / Water Emergency
     AND
     State is New
     ```

4. **Recipients:** Disaster Management Department

5. **Email Body:**
```
🌊 FLOOD EMERGENCY ALERT 🌊

Incident: ${number}
Location: ${location}
Postal Code: ${u_postal_code}

Flood Level: ${u_validation_confidence}
Description: ${description}

Immediate Actions:
1. Activate disaster protocols
2. Alert nearby residents
3. Deploy rescue teams
4. Coordinate relief services

Reporter Contact: ${u_reporter_phone}
```

6. Click **Insert**

---

## PART 5: CREATE STUDIO WORKFLOWS

### WORKFLOW 1: Medical Emergency Response Flow

**Steps:**
1. Go to **Process Automation → Studio**
2. Click **Create New**
3. Fill in:
   - **Name:** Medical Emergency Response Flow
   - **Trigger:** Table Insert or Update (Incident)
   - **Condition:** 
     ```
     Emergency Type is 🏥 Medical Emergency
     ```

4. **Flow Diagram:**

```
[Start] 
  ↓
[Validate Patient Info]
  ↓ (Decision: Valid?)
  ├─ YES → [Find Nearest Hospital]
  │         ↓
  │        [Dispatch Ambulance]
  │         ↓
  │        [Send Notification to Caller]
  │         ↓
  │        [Log GPS + Timestamp]
  │         ↓
  │        [End - Escalate to Hospital]
  │
  └─ NO → [Request Additional Info]
           ↓
          [End - Awaiting Info]
```

**Core Actions:**
- **Step 1 - Validation:** Check if patient info is complete
- **Step 2 - Hospital Finder:** Query nearby hospitals using GPS
- **Step 3 - Ambulance Dispatch:** Create dispatch record and notify ambulance team
- **Step 4 - Caller Notification:** Send SMS/Email with ambulance ETA
- **Step 5 - Log Data:** Record GPS, timestamp, hospital info

---

### WORKFLOW 2: Fire Emergency Response Flow

**Steps:**
1. Go to **Process Automation → Studio**
2. Click **Create New**
3. **Name:** Fire Emergency Response Flow
4. **Trigger:** Table Insert or Update (Incident)
5. **Condition:** Emergency Type is 🔥 Fire / Explosion

**Flow:**
```
[Start]
  ↓
[Verify Fire Location]
  ↓
[Activate Fire Alert]
  ├→ Dispatch Fire Trucks
  ├→ Evacuation Alert to Nearby Buildings
  ├→ Police Notification
  └→ Ambulance Standby
  ↓
[Log Incident Details]
  ↓
[Monitor Response Progress]
  ↓
[End]
```

---

### WORKFLOW 3: Flood Emergency Response Flow

**Steps:**
1. Go to **Process Automation → Studio**
2. Click **Create New**
3. **Name:** Flood Emergency Response Flow
4. **Trigger:** Table Insert or Update (Incident)
5. **Condition:** Emergency Type is 🌊 Flood / Water Emergency

**Flow:**
```
[Start]
  ↓
[Check Flood Zone Database]
  ↓ (Decision: In Flood Zone?)
  ├─ YES → [Activate Disaster Protocols]
  │         ├→ Alert Disaster Management
  │         ├→ Notify Residents (SMS Blast)
  │         ├→ Coordinate Relief Services
  │         └→ Deploy Rescue Teams
  │
  └─ NO → [Monitor Situation]
           └→ Provide Support as Needed
  ↓
[Log Flood Metrics]
  ↓
[End]
```

---

## PART 6: SETUP RESPONSE TEAMS

**Create these user groups in your instance:**

1. **Medical Response Team**
   - Path: System Security → Groups → New
   - Name: Medical Response Team
   - Members: Add hospital staff, ambulance drivers

2. **Fire Department**
   - Name: Fire Department
   - Members: Add fire dept staff

3. **Disaster Management**
   - Name: Disaster Management Team
   - Members: Add disaster mgmt staff

4. **Traffic Police**
   - Name: Traffic Police
   - Members: Add traffic police

5. **Women Safety Team**
   - Name: Women Safety Response
   - Members: Add female responders + police liaison

6. **Hazmat Team**
   - Name: HAZMAT Response
   - Members: Add specialized hazmat personnel

---

## PART 7: POPULATE MASTER DATA

### Add Response Routing Records

1. Go to **u_response_routing table**
2. Add records:

```
Emergency Type: 🏥 Medical Emergency
City: Hyderabad
Assigned Team: Medical Response Team
Team Lead: [Select ambulance coordinator]
Team Email: medical@resqnet.com
Team Phone: +91-XXXX-XXXX
Status: Active
```

```
Emergency Type: 🔥 Fire / Explosion
City: Hyderabad
Assigned Team: Fire Department
Team Lead: [Select fire chief]
Team Email: fire@resqnet.com
Team Phone: +91-XXXX-XXXX
Status: Active
```

```
Emergency Type: 🌊 Flood / Water Emergency
City: Hyderabad
Assigned Team: Disaster Management
Team Lead: [Select disaster manager]
Team Email: disaster@resqnet.com
Team Phone: +91-XXXX-XXXX
Status: Active
```

*(Continue for all emergency types)*

---

## PART 8: TEST WORKFLOWS

**Test Case 1: Medical Emergency**
1. Submit a medical emergency via ResQNet UI
2. Verify incident is created with correct fields
3. Check if Medical Response Team is assigned
4. Confirm notification email received
5. Check incident SLA is set to 5 minutes

**Test Case 2: Fire Emergency**
1. Submit fire emergency
2. Verify Fire Department is assigned
3. Confirm urgency is 1 (Critical)
4. Check evacuation alert in comments
5. Verify SLA is 3 minutes

**Test Case 3: Flood Emergency**
1. Submit flood emergency with GPS coordinates
2. Check if Disaster Management team assigned
3. Verify location-based routing
4. Confirm resident notification system triggered
5. Check GPS data logged in u_gps_incidents table

---

## PART 9: INTEGRATION CHECKLIST

- [ ] All 5 custom tables created
- [ ] All incident fields added
- [ ] 7 Business rules activated
- [ ] 3+ Notifications configured
- [ ] Response teams created in ServiceNow
- [ ] Master data populated in u_response_routing
- [ ] Studio workflows created and tested
- [ ] Admin users assigned to each workflow
- [ ] Notifications tested (emails received)
- [ ] End-to-end incident creation tested

---

## PART 10: TROUBLESHOOTING

**Issue:** Incidents not assigning to teams

**Solution:**
- Verify response routing records exist
- Check team email is valid
- Clear browser cache and retry

**Issue:** Notifications not sending

**Solution:**
- Go to System Settings → Email
- Verify SMTP is configured
- Check notification rules are active
- Look at System Logs for errors

**Issue:** Workflows not triggering

**Solution:**
- Go to Studio flow and check "Active" checkbox
- Verify trigger conditions match exactly
- Test manually by inserting incident

---

## NEXT STEPS

1. Follow this guide step-by-step
2. Create custom tables
3. Add incident fields
4. Set up business rules
5. Create workflows in Studio
6. Configure notifications
7. Populate master data
8. Test each emergency type
9. Monitor incident flow
10. Optimize based on feedback

For questions, refer to [ServiceNow Admin Docs](https://docs.servicenow.com)
