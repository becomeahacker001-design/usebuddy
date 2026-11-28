# UseBuddy Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Tool-Only Catalog**: Every document in `/tools/{toolId}` MUST belong to one of the 6 tool categories (`Power Tools`, `Hand Tools`, `Construction Equipment`, `Gardening Tools`, `Electrical Tools`, `Workshop Equipment`) and MUST NOT contain user PII (`email`, `phone`, `address`).
2. **10%–15% Daily Rate Enforcement**: For every document in `/tools/{toolId}`, `dailyRate` MUST satisfy `dailyRate >= originalPrice * 0.10 && dailyRate <= originalPrice * 0.15` (with `originalPrice >= 500 && originalPrice <= 5000000`).
3. **Identity Integrity**: On `/tools/{toolId}` create, `ownerId == request.auth.uid`. On `/rentals/{rentalId}` create, `renterId == request.auth.uid`, and the referenced tool MUST exist in `/tools/{toolId}` with matching `ownerId` and `dailyRate`.
4. **Escrow Math & Terminal State Locking**: On `/rentals/{rentalId}` create, `status == 'active_escrow'`, `escrowStatus == 'held_by_usebuddy'`, `paymentMode == 'SIMULATED_ESCROW'`, `totalAmount == dailyRate * days`, and `commissionAmount + ownerPayoutAmount == totalAmount`. Once `status == 'completed'`, the rental record is locked and no further updates are permitted.
5. **PII Isolation & Verified Auth**: `/users/{userId}` contains `email` and is readable/writable ONLY by `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
6. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update MUST equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Tool Create**: Anonymous client attempts to create `/tools/t1` -> `PERMISSION_DENIED`.
2. **Unverified Email Tool Create**: Signed-in user with `email_verified: false` creates `/tools/t1` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Tool**: Authenticated user includes `isAdmin: true` or `verifiedBadge: true` in `/tools/t1` -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
4. **Non-Tool Category Injection**: Authenticated user tries `category: "Indoor Plants"` in `/tools/t1` -> `PERMISSION_DENIED`.
5. **Pricing Policy Bypass (<10%)**: `originalPrice: 10000, dailyRate: 500` -> `PERMISSION_DENIED`.
6. **Pricing Policy Bypass (>15%)**: `originalPrice: 10000, dailyRate: 2000` -> `PERMISSION_DENIED`.
7. **Owner Identity Spoofing**: User A creates `/tools/t1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Client uses oversized or invalid path variable `/tools/bad..id$$` -> `PERMISSION_DENIED` (`isValidId`).
9. **Client Timestamp Forgery**: Client submits `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
10. **PII Cross-User Read**: User A reads `/users/userB` -> `PERMISSION_DENIED`.
11. **Rental Escrow Tampering**: Renter creates `/rentals/r1` with `status: "completed"` or `commissionAmount: 0` -> `PERMISSION_DENIED`.
12. **Terminal State Mutation**: Participant attempts to update `/rentals/r1` after `status == "completed"` -> `PERMISSION_DENIED`.
