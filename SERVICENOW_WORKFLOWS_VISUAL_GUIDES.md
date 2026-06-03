# ResQNet ServiceNow Workflows - Visual Guides
## Complete Workflow Diagrams for Each Emergency Type

---

## WORKFLOW 1: MEDICAL EMERGENCY RESPONSE

```
┌─────────────────────────────────────────────────────────────────┐
│                  MEDICAL EMERGENCY FLOW                          │
└─────────────────────────────────────────────────────────────────┘

    ┌──────────────────────┐
    │   Incident Created   │
    │  (Medical Emergency) │
    └──────────────┬───────┘
                   │
                   ▼
    ┌──────────────────────────────────────┐
    │  Check: Valid Emergency Type?        │
    │  - Has description?                  │
    │  - Has location?                     │
    │  - Has contact number?               │
    └──────────────┬───────────────────────┘
                   │
        ┌──────────┴──────────┐
        │                     │
      YES                     NO
        │                     │
        ▼                     ▼
    ┌────────┐        ┌─────────────────┐
    │Continue│        │Send Error Email │
    └───┬────┘        │Request Info     │
        │             └────────┬────────┘
        │                      │
        ▼                      ▼
    ┌──────────────────┐  ┌──────────────┐
    │Query GPS Data    │  │Wait for Info │
    │Get Coordinates   │  │(Escalate)    │
    └───┬──────────────┘  └──────────────┘
        │
        ▼
    ┌──────────────────────────────┐
    │Find Nearest Hospital (5km)   │
    │Query Hospital Database       │
    │Filter by Specialty           │
    └───┬──────────────────────────┘
        │
        ▼
    ┌──────────────────────────────┐
    │Assign to Medical Team        │
    │- Set Urgency: 1 (Critical)   │
    │- Set Impact: 1               │
    │- Set SLA: 5 minutes          │
    │- Assign Group: Med Team      │
    └───┬──────────────────────────┘
        │
        ▼
    ┌──────────────────────────────┐
    │Create Dispatch Incident      │
    │Link: Ambulance Dispatch      │
    │Status: Open                  │
    │Notify: Fire Brigade          │
    └───┬──────────────────────────┘
        │
        ▼
    ┌──────────────────────────────┐
    │Send Notifications            │
    ├──────────────────────────────┤
    │To: Medical Response Team     │
    │CC: Hospital (if available)   │
    │SMS: Reporter (ETA)           │
    │Contains: All incident data   │
    └───┬──────────────────────────┘
        │
        ▼
    ┌──────────────────────────────┐
    │Log GPS + Timestamp           │
    │- Coordinates recorded        │
    │- Postal code saved           │
    │- Confidence score logged     │
    └───┬──────────────────────────┘
        │
        ▼
    ┌──────────────────────────────┐
    │Update Incident Status        │
    │- Status: In Progress         │
    │- Response Team: Medical      │
    │- Next Review: 5 minutes      │
    └───┬──────────────────────────┘
        │
        ▼
    ┌──────────────────────────────┐
    │READY FOR RESPONDER ACTION    │
    │Ambulance Team to Dispatch    │
    └──────────────────────────────┘
```

---

## WORKFLOW 2: FIRE EMERGENCY RESPONSE

```
┌─────────────────────────────────────────────────────────────────┐
│                   FIRE EMERGENCY FLOW                            │
└─────────────────────────────────────────────────────────────────┘

    ┌──────────────────────┐
    │   Incident Created   │
    │   (Fire/Explosion)   │
    └──────────────┬───────┘
                   │
                   ▼
    ┌──────────────────────────────┐
    │Set CRITICAL Priority         │
    │- Urgency: 1 (HIGHEST)        │
    │- Impact: 1                   │
    │- SLA: 3 MINUTES (fastest)    │
    └───┬────────────────────────┬─┘
        │                        │
        ▼                        ▼
    ┌────────────────┐    ┌────────────────┐
    │Verify Location │    │Create Alert    │
    │Check GPS       │    │Evacuation      │
    │Validate Area   │    │Broadcast       │
    └───┬────────────┘    └────────────────┘
        │
        ▼
    ┌──────────────────────────────┐
    │Dispatch Fire Trucks          │
    │- Assign to: Fire Department  │
    │- Team Lead: Fire Chief       │
    │- Urgency: CRITICAL           │
    └───┬────────────────────────┬─┘
        │                        │
        ▼                        ▼
    ┌─────────────────┐   ┌──────────────────┐
    │Alert Police     │   │Alert Ambulance   │
    │Crime & Fire Mgmt│   │Standby at Scene  │
    └─────────────────┘   └──────────────────┘
        │                        │
        └───────────┬────────────┘
                    │
                    ▼
    ┌──────────────────────────────┐
    │Broadcast Evacuation Alert    │
    │- SMS to residents (5km)      │
    │- Email to nearby buildings   │
    │- Warning sirens activation   │
    └───┬────────────────────────┬─┘
        │                        │
        ▼                        ▼
    ┌──────────────────┐  ┌──────────────────┐
    │Send Incident     │  │Log Fire Details  │
    │Notification      │  │- GPS location    │
    │to Fire Team      │  │- Coordinates     │
    │with GPS          │  │- Time recorded   │
    └────────┬─────────┘  └──────────────────┘
             │
             ▼
    ┌──────────────────────────────┐
    │Create Tracking Record        │
    │- Monitor Response Progress   │
    │- Track Dispatch Status       │
    │- Live Updates Channel        │
    └───┬────────────────────────┬─┘
        │                        │
        ▼                        ▼
    ┌─────────────────┐   ┌──────────────────┐
    │Emergency Ops    │   │Notify Media      │
    │Room Informed    │   │Alert issued      │
    └─────────────────┘   └──────────────────┘
        │                        │
        └───────────┬────────────┘
                    │
                    ▼
    ┌──────────────────────────────┐
    │FIRE EMERGENCY ACTIVATED      │
    │Full Incident Response Mode   │
    └──────────────────────────────┘
```

---

## WORKFLOW 3: FLOOD EMERGENCY RESPONSE

```
┌─────────────────────────────────────────────────────────────────┐
│                  FLOOD EMERGENCY FLOW                            │
└─────────────────────────────────────────────────────────────────┘

    ┌──────────────────────┐
    │   Incident Created   │
    │   (Flood/Water)      │
    └──────────────┬───────┘
                   │
                   ▼
    ┌──────────────────────────────┐
    │Extract GPS Coordinates       │
    │- Latitude: ${u_latitude}     │
    │- Longitude: ${u_longitude}   │
    │- Postal Code: ${u_postal}    │
    └───┬────────────────────────┬─┘
        │                        │
        ▼                        ▼
    ┌──────────────────┐  ┌────────────────────┐
    │Check Severity    │  │Query Flood Zone    │
    │- High            │  │Database            │
    │- Medium          │  │Match GPS to Zone   │
    │- Low             │  │Check Historical    │
    └───┬──────────────┘  └────────┬───────────┘
        │                          │
        └──────────────┬───────────┘
                       │
                       ▼
            ┌──────────────────────┐
            │Is Location in        │
            │Flood-Prone Zone?     │
            └──────┬────────────┬──┘
                   │            │
                 YES            NO
                   │            │
                   ▼            ▼
    ┌────────────────────┐  ┌──────────────┐
    │ACTIVATE DISASTER   │  │Monitor only  │
    │PROTOCOLS           │  │Provide info  │
    └────────┬───────┬───┘  │if needed     │
             │       │      └──────────────┘
             ▼       ▼
    ┌──────────────────────┐
    │Notify Disaster Mgmt  │
    │- Set Urgency: 1      │
    │- Set SLA: 10 min     │
    │- Assign: Disaster Tm │
    └────────┬─────┬───────┘
             │     │
             ▼     ▼
    ┌──────────────────────┐
    │Coordinate Resources  │
    ├──────────────────────┤
    │1. Alert Rescue Teams │
    │2. Prepare Shelters   │
    │3. Position Boats     │
    │4. Prep Supplies      │
    └────────┬─────┬───────┘
             │     │
             ▼     ▼
    ┌──────────────────────────────┐
    │SMS Blast to Residents        │
    │- Alert message               │
    │- Evacuation instructions     │
    │- Safe zone locations         │
    │- Helpline numbers            │
    └────────┬──────────────┬───────┘
             │              │
             ▼              ▼
    ┌────────────────────┐  ┌──────────────────┐
    │Deploy Rescue Teams │  │Activate Relief   │
    │- Search & Rescue   │  │Centers           │
    │- Coast Guard       │  │Medical Standby   │
    │- Local Volunteers  │  │Food & Water      │
    └────────┬───────────┘  └──────────────────┘
             │
             ▼
    ┌──────────────────────────────┐
    │Real-Time Monitoring          │
    │- Track response progress     │
    │- Update incident status      │
    │- Log GPS coordinates         │
    │- Record validation data      │
    └────────┬─────────┬───────────┘
             │         │
             ▼         ▼
    ┌──────────────────────────────┐
    │FLOOD RESPONSE ACTIVATED      │
    │Disaster Management Mode      │
    └──────────────────────────────┘
```

---

## WORKFLOW 4: ROAD ACCIDENT RESPONSE

```
┌─────────────────────────────────────────────────────────────────┐
│                 ROAD ACCIDENT FLOW                               │
└─────────────────────────────────────────────────────────────────┘

    ┌──────────────────────┐
    │   Incident Created   │
    │   (Road Accident)    │
    └──────────────┬───────┘
                   │
                   ▼
    ┌──────────────────────────────┐
    │Analyze Incident Details      │
    │- Get Description             │
    │- Severity Level              │
    │- Number of vehicles          │
    │- Injuries reported           │
    └───┬────────────────────────┬─┘
        │                        │
        ▼                        ▼
    ┌───────────────┐    ┌────────────────────┐
    │Check Severity │    │Get Location & GPS  │
    │- Critical     │    │- Road Name         │
    │- Serious      │    │- Coordinates       │
    │- Minor        │    │- Nearby hospitals  │
    └───┬───────────┘    └────────┬───────────┘
        │                         │
        └──────────────┬──────────┘
                       │
                       ▼
            ┌──────────────────────┐
            │Assess Injury Status  │
            └──────┬────────────┬──┘
                   │            │
            Injuries?          No
                   │            │
                   ▼            ▼
    ┌────────────────────┐  ┌──────────────┐
    │Dispatch Ambulance  │  │Traffic Mgmt  │
    │- Notify Hospital   │  │Only          │
    │- Prepare ER        │  │              │
    │- Alert Police      │  │              │
    └────────┬───────────┘  └──────────────┘
             │
             ▼
    ┌──────────────────────────────┐
    │CORE DISPATCH ACTIONS         │
    ├──────────────────────────────┤
    │1. Assign: Traffic Police     │
    │2. Set Urgency: 2 (High)      │
    │3. Set SLA: 7 minutes         │
    │4. Alert: Nearby Police Units │
    └────────┬─────────┬───────────┘
             │         │
             ▼         ▼
    ┌──────────────────┐  ┌─────────────────────┐
    │Traffic Control   │  │Notify Fire Brigade  │
    │- Close lanes     │  │- Standby at scene   │
    │- Divert traffic  │  │- Equipment ready    │
    │- Manage congestion│ │- Rescue ready       │
    └──────────────────┘  └─────────────────────┘
             │
             ▼
    ┌──────────────────────────────┐
    │Send Notifications            │
    │- Police (immediate response) │
    │- Ambulance (if injuries)     │
    │- Fire (backup)               │
    │- Reporter confirmation       │
    └────────┬──────────┬──────────┘
             │          │
             ▼          ▼
    ┌──────────────────┐  ┌────────────────────┐
    │Log Accident Info │  │Monitor Response    │
    │- Coordinates     │  │- Track police unit │
    │- Time recorded   │  │- Update ETA        │
    │- Photos link     │  │- Status updates    │
    └──────────────────┘  └────────────────────┘
             │
             ▼
    ┌──────────────────────────────┐
    │ACCIDENT RESPONSE ACTIVATED   │
    │Traffic & Emergency Mode      │
    └──────────────────────────────┘
```

---

## WORKFLOW 5: WOMEN SAFETY EMERGENCY RESPONSE

```
┌─────────────────────────────────────────────────────────────────┐
│              WOMEN SAFETY EMERGENCY FLOW                         │
└─────────────────────────────────────────────────────────────────┘

    ┌──────────────────────┐
    │   Incident Created   │
    │  (Women Safety)      │
    └──────────────┬───────┘
                   │
                   ▼
    ┌──────────────────────────────┐
    │SET PRIORITY: CRITICAL        │
    │- Urgency: 1 (HIGHEST)        │
    │- Impact: 1                   │
    │- SLA: 5 MINUTES              │
    │- Confidentiality: STRICT     │
    └───┬────────────────────────┬─┘
        │                        │
        ▼                        ▼
    ┌──────────────────┐  ┌────────────────────┐
    │Verify Reporter   │  │Secure GPS Data     │
    │- Confirm Safe    │  │- Encrypt location  │
    │- Check Threats   │  │- Limited access    │
    │- Emotional State │  │- Audit trail       │
    └───┬──────────────┘  └────────┬───────────┘
        │                          │
        └──────────────┬───────────┘
                       │
                       ▼
    ┌──────────────────────────────┐
    │IMMEDIATE ACTIONS             │
    ├──────────────────────────────┤
    │1. Assign: Women Safety Team  │
    │2. Alert: Police Crime Unit   │
    │3. Connect: Female Responder  │
    │4. Prepare: Safe Location     │
    └────────┬──────────┬──────────┘
             │          │
             ▼          ▼
    ┌──────────────────┐  ┌─────────────────────┐
    │Women Safety Team │  │Police Alert         │
    │Response Actions  │  │- Create FIR         │
    │- Send trained    │  │- Assign investigator│
    │  female responder│  │- Resource dispatch  │
    │- ETA to caller   │  │- Legal support info │
    └────────┬─────────┘  └──────────────────────┘
             │
             ▼
    ┌──────────────────────────────┐
    │Coordinate Multi-Team         │
    │Response:                      │
    │├─ Women Safety Team lead      │
    │├─ Police officer (female)     │
    │├─ Legal counselor availability│
    │├─ Medical support (if needed) │
    │└─ Social worker contact       │
    └────────┬──────────┬──────────┘
             │          │
             ▼          ▼
    ┌──────────────────┐  ┌─────────────────────┐
    │Send Secure Notif.│  │Create Secure Log    │
    │- Only to team    │  │- Encrypted records  │
    │- No public list  │  │- Limited access     │
    │- Secure channel  │  │- Audit logging      │
    └────────┬─────────┘  └────────┬────────────┘
             │                     │
             ▼                     ▼
    ┌──────────────────────────────┐
    │SUPPORT SERVICES CONNECT      │
    ├──────────────────────────────┤
    │- Legal Aid Information       │
    │- Counseling Services         │
    │- Safe House Info (if needed) │
    │- 24/7 Helpline Number        │
    └────────┬──────────┬──────────┘
             │          │
             ▼          ▼
    ┌──────────────────┐  ┌─────────────────────┐
    │Responder En Route│  │Create Medical Req   │
    │- ETA to location │  │If injuries reported │
    │- Status updates  │  │Hospital on standby  │
    │- Safety protocol │  │Exam prep available  │
    └──────────────────┘  └─────────────────────┘
             │
             ▼
    ┌──────────────────────────────┐
    │WOMEN SAFETY ACTIVATED        │
    │Specialized Response Mode     │
    │Multi-Agency Support          │
    └──────────────────────────────┘
```

---

## WORKFLOW 6: EARTHQUAKE DETECTION & RESPONSE

```
┌─────────────────────────────────────────────────────────────────┐
│              EARTHQUAKE EMERGENCY FLOW                           │
└─────────────────────────────────────────────────────────────────┘

    ┌──────────────────────┐
    │   Incident Created   │
    │  (Earthquake/Disaster)│
    └──────────────┬───────┘
                   │
                   ▼
    ┌──────────────────────────────┐
    │Validate Earthquake Data      │
    │- Check USGS Database         │
    │- Confirm Magnitude           │
    │- Get Epicenter Location      │
    │- Estimate Affected Area      │
    └───┬────────────────────────┬─┘
        │                        │
        ▼                        ▼
    ┌──────────────────┐  ┌────────────────────┐
    │Analyze Magnitude │  │Determine Impact    │
    │- < 4.0: Low      │  │- Building damage   │
    │- 4.0-5.5: Med    │  │- Roads/Infrastructure
    │- 5.5-6.5: High   │  │- Population count  │
    │- > 6.5: Critical │  │- Hospital capacity │
    └───┬──────────────┘  └────────┬───────────┘
        │                          │
        └──────────────┬───────────┘
                       │
                       ▼
            ┌──────────────────────┐
            │Severity Assessment   │
            └──────┬────────────┬──┘
                   │            │
            Critical        Moderate
                   │            │
                   ▼            ▼
    ┌────────────────────┐  ┌──────────────┐
    │ACTIVATE DISASTER   │  │Standard Resp │
    │MANAGEMENT MODE     │  │Protocol      │
    │- Level 1 Alert     │  │              │
    └────────┬───────┬───┘  └──────────────┘
             │       │
             ▼       ▼
    ┌──────────────────────────────┐
    │Immediate Response Deployment │
    ├──────────────────────────────┤
    │1. Disaster Management Dept   │
    │2. Search & Rescue Teams      │
    │3. National Disaster Response │
    │4. Military (if needed)       │
    │5. Red Cross / NGOs           │
    │6. Medical Triage Centers     │
    │7. Relief Coordination        │
    └────────┬─────────┬───────────┘
             │         │
             ▼         ▼
    ┌──────────────────┐  ┌────────────────────┐
    │Mass SMS Alert    │  │TV/Radio Broadcast  │
    │- Earthquake info │  │- Emergency Info    │
    │- Safety tips     │  │- Shelter Locations │
    │- Assembly points │  │- Relief Centers    │
    │- Helpline        │  │- Water/Food Info   │
    └────────┬─────────┘  └────────┬───────────┘
             │                     │
             ▼                     ▼
    ┌──────────────────────────────┐
    │Field Coordination            │
    │├─ Send Survey teams          │
    │├─ Damage Assessment          │
    │├─ Missing persons tracking   │
    │├─ Injury Triage              │
    │├─ Medical Camps Setup        │
    │├─ Food/Water Distribution    │
    │├─ Shelter Management         │
    │└─ Communication Lines        │
    └────────┬──────────┬──────────┘
             │          │
             ▼          ▼
    ┌──────────────────┐  ┌──────────────────────┐
    │Monitor Aftershocks│ │Track Affected        │
    │- Alert updates   │  │Individuals           │
    │- Safety warnings │  │- Missing persons     │
    │- Structural chk. │  │- Injured locations   │
    └──────────────────┘  └──────────────────────┘
             │
             ▼
    ┌──────────────────────────────┐
    │DISASTER RESPONSE ACTIVATED   │
    │Full National Emergency Mode  │
    │Multi-Agency Coordination     │
    └──────────────────────────────┘
```

---

## WORKFLOW ACTIVATION CHECKLIST

For each emergency type workflow, ensure:

- [ ] Workflow is created in ServiceNow Studio
- [ ] Trigger condition matches emergency type
- [ ] All decision points test correctly
- [ ] Notifications configured and tested
- [ ] Team assignments verified
- [ ] SLA times set appropriately
- [ ] GPS/location logging enabled
- [ ] Escalation paths defined
- [ ] Error handling in place
- [ ] Audit logging enabled

---

## TESTING WORKFLOWS

### Test Case Template

**Test Emergency Type:** Medical

**Test Steps:**
1. Open ResQNet UI
2. Fill medical emergency form
3. Submit incident
4. Verify incident created in ServiceNow
5. Check workflow triggered
6. Verify medical team assigned
7. Confirm notification sent
8. Check SLA set to 5 minutes
9. Verify GPS logged
10. Document results

**Expected Results:**
- [ ] Incident number appears in ResQNet
- [ ] Incident visible in ServiceNow
- [ ] Medical team assigned
- [ ] Email notification received
- [ ] Workflow shows "Completed" status
- [ ] SLA target shows 5 minutes ahead
- [ ] GPS coordinates recorded
- [ ] All comments populated

**Actual Results:**
(Fill in during testing)

---

## MONITORING & ALERTS

**Key Metrics to Monitor:**

1. **Response Time:**
   - Medical: < 5 min
   - Fire: < 3 min
   - Flood: < 10 min

2. **Assignment Success:**
   - % incidents correctly assigned
   - % notifications delivered
   - % workflows completed

3. **System Health:**
   - Workflow execution time
   - Error rates
   - Failed notifications

4. **User Adoption:**
   - Incidents created per day
   - Response team compliance
   - SLA achievement rate

