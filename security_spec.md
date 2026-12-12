# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Owner-Only Profile Isolation**: A document at `/users/{userId}` can only be read, created, updated, or deleted by the verified authenticated user whose `request.auth.uid == userId`. Collection listing on `/users` is strictly denied (`allow list: if false`) to prevent PII scraping.
2. **Master Gate Entry Ownership**: An attendance entry at `/users/{userId}/entries/{entryId}` cannot exist without an existing parent profile `/users/{userId}`, and its `ownerId` must equal both `userId` and `request.auth.uid`.
3. **Immutable Identity & Timestamps**: On update, `uid`, `ownerId`, `id`, and `createdAt` are immutable; `createdAt` and `updatedAt` must equal `request.time`.
4. **Strict Field Boundaries & Types**: All string fields enforce `size()` bounds, IDs match `^[a-zA-Z0-9_\-]+$`, `date` matches `^20[2-3][0-9]-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$`, numeric wage/allowance/advance fields are non-negative numbers within realistic bounds, and unknown/ghost fields are blocked via `hasOnly`.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated Write**: Create `/users/u1/entries/e1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Profile Read**: Read `/users/victimUid` while signed in as `attackerUid` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Entry Spoof**: Create `/users/victimUid/entries/e1` with `ownerId: "victimUid"` as `attackerUid` -> `PERMISSION_DENIED`.
4. **OwnerId Hijack**: Create `/users/attackerUid/entries/e1` with `ownerId: "victimUid"` -> `PERMISSION_DENIED`.
5. **Shadow Ghost Field**: Create `/users/attackerUid` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Unverified Email Write**: Create `/users/u1` with `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Create `/users/u1/entries/bad$id_with_1500_chars...` -> `PERMISSION_DENIED`.
8. **Orphaned Entry Write**: Create `/users/u1/entries/e1` when `/users/u1` parent document does not exist -> `PERMISSION_DENIED`.
9. **Client-Spoofed Timestamp**: Create `/users/u1/entries/e1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Update `/users/u1/entries/e1` changing `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
11. **Negative Wage / Resource Exhaustion**: Create `/users/u1/entries/e1` with `earn: -500` or `site` string of 2,000 characters -> `PERMISSION_DENIED`.
12. **Blanket User/Entry List**: Query `list` on `/users` or `/users/victimUid/entries` as `attackerUid` -> `PERMISSION_DENIED`.
