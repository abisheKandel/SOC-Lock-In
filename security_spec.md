# SOC Lock-In Firestore Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation**: All documents live under `/users/{userId}/...`. Only the authenticated, email-verified user matching `userId` may read or write their own documents. `ownerId` inside every document must equal `userId` and `request.auth.uid`, and is immutable after creation.
2. **Default-Deny Catch-All**: Any path outside the four declared user subcollections is denied unconditionally.
3. **Immutable Audit History**: `reviewLogs` documents cannot be updated or deleted from client SDKs. `sessionLogs` documents cannot be updated after creation (owner may delete an accidental entry).
4. **Strict Temporal Integrity**: `createdAt`, `updatedAt`, `reviewedAt`, and `completedAt` must equal `request.time`. On card updates, `createdAt` is immutable.
5. **Bounded Payloads & Key Allowlists**: Every document enforces exact `hasAll` + `hasOnly` keys on create, action-scoped `affectedKeys().hasOnly(...)` on update, strict types, regex IDs, enum allowlists, and character length caps matching `firebase-blueprint.json`.
6. **Card Review Atomicity**: When creating a `reviewLogs` document, the parent card must exist and belong to the user (`existsAfter` / `getAfter` confirms the batch updates the card's `reviewCount` synchronously).
7. **Zero Client Query Trust**: Every `allow list` verifies `request.auth != null && request.auth.uid == userId && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-user read**: Authenticated user `alice` reads `/users/bob/cards/card-1`.
2. **Unverified email write**: Authenticated user with `email_verified: false` creates `/users/alice/cards/card-1`.
3. **Owner ID spoofing**: `alice` creates `/users/alice/cards/card-1` with `ownerId: "bob"`.
4. **Shadow field injection**: `alice` creates a card with an extra field `isAdmin: true`.
5. **ID poisoning**: `alice` creates a card at ID `a$bad!id` or length > 128 chars.
6. **Tier manipulation**: `alice` creates a card with `tier: 99`.
7. **Value poisoning on update**: `alice` updates `scenarioFront` to a 5,000-character string or non-string number.
8. **Immutable field tampering**: `alice` modifies `createdAt` or `ownerId` during a card update.
9. **Client timestamp forgery**: `alice` creates a `sessionLogs` entry with `completedAt` backdated 30 days.
10. **Invalid confidence / rating**: `alice` writes a `reviewLogs` entry with `rating: 4` (not in `[1, 3, 5]`).
11. **Orphan review log**: `alice` creates a `reviewLogs` entry referencing a non-existent `cardId`.
12. **Tampering with review history**: `alice` attempts to `update` or `delete` an existing `reviewLogs` document.
