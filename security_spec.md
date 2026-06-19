# Security Specification - Educational Data and Reports Management

## 1. Data Invariants
- **School Invariance**: A school document cannot be created without a unique ID conforming to '^[a-zA-Z0-9_\-]+$', and a name with length constraints (between 3 and 150 characters).
- **Staffing Force Ownership**: Only the school that owns the respective `schoolId` or an authenticated Office Administrator can create, read, or modify a `StaffingReport`.
- **Locked Monthly Reports**: Monthly reports marked as `isLocked == true` cannot be updated, ensuring historical records remain immune to modification once finalized.
- **Operator Scope Limit**: A logged-in school cannot query or view other schools' confidential teacher data or monthly movement metrics.

---

## 2. The "Dirty Dozen" Exploit Payloads
The following payloads constitute rogue exploitation requests trying to subvert the auth rules:

1. **Self-Elevating Admin Role (Spoofing Admin)**
   `{ "id": "user-self", "name": "Fake Admin", "email": "kaam7746@gmail.com", "role": "مكتب التربية" }`
   *Objective:* Bypass registration to self-assign the executive office administrator role.

2. **Junk Characters ID Poisoning (Denial of Wallet)**
   Document ID: `sch-verylargejunkstring1024bytes...`
   *Objective:* Populate the Firestore reference tables with over-limit, recursive indices.

3. **Orphaned Staffing Record (Referencing Unknown School)**
   `{ "id": "rep-999", "schoolId": "sch-nonexistent", "academicYear": "2025/2026", "updatedAt": "request.time", "employeeProfile": { "qualification": "any" } }`
   *Objective:* Generate dead, unreferenced, or dangling report records.

4. **Shadow Field Injection on Registration**
   `{ "id": "sch-1", "name": "Basic School", "type": "basic", "district": "الحد", "isVerified": true }`
   *Objective:* Inject unvalidated, shadow system-level boolean properties.

5. **Temporal Timestamp Hijacking**
   `{ "id": "sch-1", "createdAt": "2010-01-01T00:00:00Z" }`
   *Objective:* Lie about the real server creation timestamps.

6. **Cross-School Infiltration**
   `{ "id": "rep-sch-2", "schoolId": "sch-2", "academicYear": "2025/2026" }` sent by a user authenticated under school `sch-1`.
   *Objective:* Modify a sibling school's educational/staffing structures.

7. **Bypassing Mandatory Field Presence**
   `{ "id": "sch-1", "name": "Dangling School" }` (omitting `type` and `district`).
   *Objective:* Bypass database structural constraints.

8. **Overriding Sealed History (Modifying Locked Archive)**
   `{ "id": "stud-rep-1", "isLocked": false }`
   *Objective:* Re-open closed student report summaries to commit fraud.

9. **Injecting Malicious HTML/Script inside SMS**
   `{ "content": "<script>alert('compromised')</script>" }`
   *Objective:* Inject active payload vectors to trigger XSS upon administrative viewing.

10. **Spoofing Original Owner/Creator Link**
    `{ "schoolId": "sch-99" }` (modifying immutable ownership values on update).
    *Objective:* Relocate records to third-party accounts.

11. **Malicious Empty List Spoofing**
    `{ "currentMale": -50, "currentFemale": 1000000 }`
    *Objective:* Cause integer overflow/underflow or mathematical statistics disruption.

12. **Bypassing Email Verification Check**
    Sign-in with an unverified email address and requesting full administrative read/write access.
    *Objective:* Impersonate the official email using disposable alias handlers.

---

## 3. Fortress Test Suite (Conceptual - firestore.rules.test.ts)
A test layout to prevent permission leaks or invalid writes for all 12 exploit vectors:

```typescript
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';

describe('AlHadd Education System Security Rules', () => {
  it('rejects self-elevated admin roles', async () => {
    // Expected behavior: assertFails(usrWrite);
  });

  it('rejects junk ID poisoning strings', async () => {
    // Expected behavior: assertFails(writeWithLongKey);
  });
});
```
