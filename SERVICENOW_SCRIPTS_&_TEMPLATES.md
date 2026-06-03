# ResQNet Database Setup & SQL Scripts
## ServiceNow Configuration Scripts

---

## EMERGENCY TYPE MASTER DATA - SQL INSERTS

Use these to pre-populate the **u_emergency_type** table:

```sql
INSERT INTO u_emergency_type 
(u_type_name, u_category, u_response_team, u_sla_minutes, u_severity_default, u_description, active)
VALUES 
('Medical Emergency', 'medical', 'Medical Response Team', 5, 'critical', 'Patient health crisis requiring immediate medical intervention', TRUE),
('Fire Emergency', 'fire', 'Fire Department', 3, 'critical', 'Active fire or explosion hazard', TRUE),
('Flood Emergency', 'flood', 'Disaster Management', 10, 'high', 'Water-related emergency in area', TRUE),
('Road Accident', 'accident', 'Traffic Police', 7, 'high', 'Vehicle collision or traffic incident', TRUE),
('Women Safety', 'safety', 'Women Safety Team', 5, 'critical', 'Women security or personal safety threat', TRUE),
('Chemical Leak', 'chemical', 'HAZMAT Team', 5, 'critical', 'Chemical or gas leak hazard', TRUE),
('Earthquake Alert', 'earthquake', 'Disaster Management', 10, 'critical', 'Seismic activity detected', TRUE),
('Missing Person', 'missing_person', 'Search & Rescue', 15, 'high', 'Person reported missing', TRUE),
('Cybercrime Report', 'cybercrime', 'Cyber Police', 20, 'medium', 'Online fraud or cybercrime', TRUE),
('Wildlife Incident', 'wildlife', 'Wildlife Authority', 30, 'medium', 'Animal or wildlife encounter', TRUE);
```

---

## RESPONSE ROUTING MASTER DATA

Sample data to populate **u_response_routing** table:

```sql
INSERT INTO u_response_routing 
(u_emergency_type, u_city, u_assigned_team, u_team_lead, u_team_email, u_team_phone, u_status)
VALUES 
('Medical Emergency', 'Hyderabad', 'Medical Response Team', 'Dr. Ramesh Kumar', 'medical@resqnet.com', '+91-40-12345678', 'active'),
('Medical Emergency', 'Secundrabad', 'Medical Response Team', 'Dr. Ramesh Kumar', 'medical@resqnet.com', '+91-40-12345678', 'active'),
('Fire Emergency', 'Hyderabad', 'Fire Department', 'Fire Chief Vikram', 'fire@resqnet.com', '+91-40-87654321', 'active'),
('Fire Emergency', 'Secundrabad', 'Fire Department', 'Fire Chief Vikram', 'fire@resqnet.com', '+91-40-87654321', 'active'),
('Flood Emergency', 'Hyderabad', 'Disaster Management', 'Disaster Chief Ravi', 'disaster@resqnet.com', '+91-40-11223344', 'active'),
('Road Accident', 'Hyderabad', 'Traffic Police', 'Traffic Officer Singh', 'traffic@resqnet.com', '+91-40-55667788', 'active'),
('Women Safety', 'Hyderabad', 'Women Safety Team', 'Inspector Priya', 'womensafety@resqnet.com', '+91-40-99887766', 'active'),
('Chemical Leak', 'Hyderabad', 'HAZMAT Team', 'HAZMAT Chief Arjun', 'hazmat@resqnet.com', '+91-40-44332211', 'active');
```

---

## BUSINESS RULE TEMPLATE: GENERIC AUTO-ASSIGNMENT

Copy this template and customize for each emergency type:

```javascript
(function executeRule(current, previous) {
    
    // Configuration for this emergency type
    var emergencyConfig = {
        'typeField': '🏥 Medical Emergency',  // Change this
        'urgency': '1',                        // 1=Critical, 2=High, 3=Medium, 4=Low
        'impact': '1',
        'slaMinutes': 5,                       // Change based on type
        'teamName': 'Medical Response Team',  // Change based on type
        'category': 'medical'
    };
    
    // Check if this incident matches the emergency type
    if (current.u_emergency_type == emergencyConfig.typeField) {
        
        // Set priority
        current.urgency = emergencyConfig.urgency;
        current.impact = emergencyConfig.impact;
        
        // Find and assign response team
        var teamGR = new GlideRecord('sys_user_group');
        teamGR.addQuery('name', emergencyConfig.teamName);
        teamGR.setLimit(1);
        teamGR.query();
        
        if (teamGR.next()) {
            current.assignment_group = teamGR.sys_id;
            
            // Find team lead
            var memberGR = new GlideRecord('sys_user_grmember');
            memberGR.addQuery('group', teamGR.sys_id);
            memberGR.addQuery('user.manager', '!=', '');
            memberGR.setLimit(1);
            memberGR.query();
            
            if (memberGR.next()) {
                current.assigned_to = memberGR.user;
            }
        }
        
        // Set SLA
        var slaTime = gs.getDate() + (emergencyConfig.slaMinutes * 60 * 1000);
        current.sla_target = slaTime;
        
        // Log in work notes
        current.work_notes += '\n[AUTO-ASSIGNED] Emergency type: ' + emergencyConfig.typeField + 
                            ' | SLA Target: ' + emergencyConfig.slaMinutes + ' minutes';
    }
    
})(current, previous);
```

---

## WORKFLOW STEP-BY-STEP: Medical Emergency

**Manual Setup in ServiceNow Studio:**

1. **Create the Flow**
   - Name: Medical Emergency Response Flow
   - Trigger: Record - Insert, Update
   - Condition: Emergency Type = Medical Emergency

2. **Add Input**
   - Input Type: Incident
   - Variable: incidentRecord

3. **Step 1: Validate Patient Info**
   - Tool: Decision
   - Condition: incidentRecord.u_emergency_type is set AND incidentRecord.description is not empty
   - True Path: Continue to Step 2
   - False Path: Send Notification "Incomplete Info"

4. **Step 2: Find Nearest Hospital**
   - Tool: Query Records
   - Table: u_gps_incidents
   - Filter: Incident Reference = incidentRecord
   - Output: gpsData
   - Code:
     ```
     // Calculate nearest hospital using GPS
     var lat = gpsData.u_latitude;
     var lon = gpsData.u_longitude;
     // Query hospitals within 5km radius
     ```

5. **Step 3: Create Dispatch Record**
   - Tool: Create Record
   - Table: Incident (new dispatch incident)
   - Fields:
     - short_description: "AMBULANCE DISPATCH - " + original incident number
     - assignment_group: Medical Response Team
     - location: incidentRecord.location
     - u_gps_latitude: gpsData.u_latitude
     - u_gps_longitude: gpsData.u_longitude

6. **Step 4: Send Notification**
   - Tool: Send Email
   - Recipients: Medical Response Team
   - Subject: "🏥 MEDICAL EMERGENCY - Incident " + incidentRecord.number
   - Body: Include all incident details, GPS, reporter contact

7. **Step 5: Update Incident Status**
   - Tool: Update Record
   - Record: incidentRecord
   - Fields:
     - state: "In Progress"
     - u_response_team: "Medical Response Team"

---

## NOTIFICATION EMAIL TEMPLATES

### Medical Emergency Email Template

```html
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; }
        .alert { background: #ff4444; color: white; padding: 10px; border-radius: 5px; }
        .details { margin-top: 15px; border: 1px solid #ddd; padding: 10px; }
        .gps { background: #f0f0f0; padding: 10px; margin: 10px 0; }
    </style>
</head>
<body>
    <div class="alert">
        <h2>🚨 MEDICAL EMERGENCY ALERT 🚨</h2>
    </div>
    
    <div class="details">
        <h3>Incident Details</h3>
        <p><strong>Incident Number:</strong> ${number}</p>
        <p><strong>Priority:</strong> CRITICAL (SLA: 5 minutes)</p>
        
        <h3>Location Information</h3>
        <p><strong>Address:</strong> ${location}</p>
        <div class="gps">
            <strong>GPS Coordinates:</strong><br>
            Latitude: ${u_gps_latitude}<br>
            Longitude: ${u_gps_longitude}<br>
            Postal Code: ${u_postal_code}
        </div>
        
        <h3>Patient Information</h3>
        <p><strong>Description:</strong> ${description}</p>
        <p><strong>Severity:</strong> ${u_validation_confidence}</p>
        
        <h3>Reporter Contact</h3>
        <p><strong>Name:</strong> ${caller_id}</p>
        <p><strong>Phone:</strong> ${u_reporter_phone}</p>
        <p><strong>Email:</strong> ${u_reporter_email}</p>
        
        <h3>Actions Required</h3>
        <ol>
            <li>Acknowledge receipt immediately</li>
            <li>Dispatch ambulance to GPS location</li>
            <li>Update incident status in ServiceNow</li>
            <li>Contact reporter with ETA</li>
        </ol>
    </div>
    
    <p style="margin-top: 20px; color: #666; font-size: 12px;">
        This is an automated alert from ResQNet Emergency Response Platform
    </p>
</body>
</html>
```

---

## FIELD MAPPINGS: ResQNet → ServiceNow

| ResQNet Field | ServiceNow Field | Type | Notes |
|---|---|---|---|
| Emergency Type | u_emergency_type | Choice | Auto-mapped from form |
| Description | description | String | Detailed emergency info |
| Location | location | String | Address or landmark |
| GPS Latitude | u_gps_latitude | Decimal | From geolocation API |
| GPS Longitude | u_gps_longitude | Decimal | From geolocation API |
| Postal Code | u_postal_code | String | From reverse geocoding |
| Caller Name | caller_id | String | Reporter identity |
| Caller Phone | u_reporter_phone | String | Contact number |
| Caller Email | u_reporter_email | String | Email address |
| Severity | u_validation_confidence | Choice | From validation engine |
| Incident Type | category | String | Maps to category field |

---

## QUALITY ASSURANCE CHECKLIST

### Functionality Tests

- [ ] Medical emergency creates incident and assigns to medical team
- [ ] Fire emergency sets urgency to 1 (Critical)
- [ ] Flood emergency checks disaster zone and escalates
- [ ] Accident incident routes to traffic police
- [ ] Women safety incident triggers police alert
- [ ] Each incident type has correct SLA
- [ ] GPS coordinates are properly logged
- [ ] Email notifications sent to correct teams
- [ ] Incident comments include all emergency details

### Data Integrity Tests

- [ ] Custom tables have correct fields
- [ ] Business rules fire on incident insert/update
- [ ] Master data populated in routing table
- [ ] Response teams linked correctly
- [ ] No duplicate incidents created
- [ ] All required fields mandatory

### Performance Tests

- [ ] Incidents created within 2 seconds
- [ ] Team assignment within 1 second
- [ ] Notifications sent within 5 seconds
- [ ] Workflows start automatically
- [ ] No system timeouts

---

## MONITORING & LOGGING

**Check System Logs:**
```
System Logs → Filter:
- Table: Incident
- Operation: Insert
- Filter by date range
- View all incidents created from ResQNet
```

**Monitor Business Rule Execution:**
```
System Logs → Business Rules:
- Go to each rule
- Check "Execution Log" 
- Review successes/failures
```

**View Workflow Progress:**
```
Process Automation → Studio:
- Open workflow
- Go to "Executions"
- Monitor real-time flow execution
```

---

## TROUBLESHOOTING GUIDE

### Issue: Incidents not auto-assigning

**Diagnosis:**
1. Check if business rule is active
2. Verify condition matches incident data
3. Check assignment group exists

**Fix:**
```javascript
// Test code in browser console
var incident = new GlideRecord('incident');
incident.get('number', 'INC0010008');
gs.print('Emergency Type: ' + incident.u_emergency_type);
gs.print('Assignment Group: ' + incident.assignment_group);
```

### Issue: SLA not triggering

**Diagnosis:**
1. Check SLA definition exists
2. Verify SLA target time is set
3. Check if contract is assigned

**Fix:**
- Go to **Service Levels → SLA Definition**
- Create SLA for each incident type
- Assign to Incident table

### Issue: Notifications not sending

**Diagnosis:**
1. Check SMTP configuration
2. Verify recipient email is valid
3. Check notification is active

**Fix:**
- Go to **System Settings → Email**
- Test email configuration
- Review **System Notification → Email → Notifications**

---

## PRODUCTION DEPLOYMENT

**Pre-Deployment Checklist:**

- [ ] All tables created and tested
- [ ] Business rules tested with sample data
- [ ] Workflows validated end-to-end
- [ ] Notifications sending to correct recipients
- [ ] Response teams trained on new system
- [ ] Documentation shared with team
- [ ] Backup created of configuration
- [ ] Staging environment tested
- [ ] Production rollback plan in place
- [ ] Support team briefed on new features

---

## APPENDIX: ADDITIONAL RESOURCES

- [ServiceNow Business Rules](https://docs.servicenow.com/en-US/bundle/tokyo-platform-administration/page/administer/business-rules/concept/business-rules.html)
- [ServiceNow Workflows](https://docs.servicenow.com/en-US/bundle/tokyo-platform-administration/page/administer/workflows/concept/workflow-engine.html)
- [Studio Flows](https://docs.servicenow.com/en-US/bundle/tokyo-platform-administration/page/administer/flows/concept/flow-overview.html)
- [Notifications & Events](https://docs.servicenow.com/en-US/bundle/tokyo-platform-administration/page/administer/notification/concept/notification-guide.html)

