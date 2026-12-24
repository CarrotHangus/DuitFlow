# Security Specification — ClearLedger Firestore Rules

## 1. Data Invariants

1. **Strict Private Ownership**: Every document under `/users/{userId}` and its subcollections (`commitments`, `expenses`, `monthlySnapshots`) belongs exclusively to `userId` (`request.auth.uid`). No cross-user reads, lists, or writes are permitted.
2. **Verified Identity**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `ownerId` must equal `userId` and `request.auth.uid` on create and remain identical on update. `createdAt` must equal `request.time` on create and remain unchanged on update. `updatedAt` must equal `request.time` on both create and update.
4. **Zero Shadow Fields**: Create operations validate exact allowed keys (`hasAll` + `hasOnly`). Update operations use action-based `affectedKeys().hasOnly(...)` gates AND invoke the entity validator (`isValid[Entity]`).
5. **Bounded Numeric & String Values**: Every string enforces `.size()` limits; every numeric field enforces min/max bounds and type checks; every enum field checks exact allowlist membership.
6. **Path ID Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) validate path variables via `isValidId(id)`. `list` operations validate `resource.data.ownerId == request.auth.uid` without applying `isValidId()` to the missing document ID.
7. **No PII Storage**: User profiles do not store email addresses, phone numbers, or street addresses in Firestore.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)

1. **Cross-Tenant Read**: User B attempts `get /users/userA`.
2. **Cross-Tenant Subcollection List**: User B attempts `list /users/userA/expenses`.
3. **Owner Spoofing on Create**: User A attempts `create /users/userA/commitments/c1` with `ownerId: "userB"`.
4. **Unverified Email Write**: User A with `email_verified: false` attempts `create /users/userA`.
5. **Shadow Field Injection**: User A attempts `create /users/userA` with extra field `isAdmin: true`.
6. **Negative Income Poisoning**: User A attempts `update /users/userA` with `monthlyIncome: -5000`.
7. **Invalid Currency Enum**: User A attempts `update /users/userA` with `currency: "BTC"`.
8. **Oversized String Injection**: User A attempts `create /users/userA/expenses/e1` with a 500-character `description`.
9. **Path ID Poisoning**: User A attempts `create /users/userA/commitments/bad..id..with..spaces` (invalid regex/length).
10. **Timestamp Tampering**: User A attempts `create /users/userA/expenses/e2` with client-forged `createdAt` instead of `request.time`.
11. **Immutable Owner Rewrite**: User A attempts `update /users/userA/commitments/c1` changing `ownerId` from `"userA"` to `"userC"`.
12. **Blanket Collection Query Without Owner Match**: Unauthenticated client attempts `list /users/userA/monthlySnapshots`.

## 3. Red Team Audit Summary

- **Shadow Update Test**: Blocked by `hasOnly` allowlists in both `isValid*` helpers and `affectedKeys().hasOnly(...)` in every `allow update` branch.
- **Email Spoofing Test**: Rules never trust `request.auth.token.email` without `email_verified == true` (and no admin email bypass exists).
- **PII Blanket Test**: No PII fields exist in the schema; all `get` and `list` rules strictly enforce `isOwner(userId)` and `resource.data.ownerId == request.auth.uid`.
- **Query Trust Test**: Every `allow list` explicitly evaluates `isOwner(userId) && resource.data.ownerId == request.auth.uid`.
- **Value Poisoning Test**: Every `allow update` block begins by invoking `isValidBudgetProfile`, `isValidCommitment`, `isValidExpense`, or `isValidMonthlySnapshot`.
- **Temporal Integrity Test**: `createdAt == request.time` on create, `createdAt == existing().createdAt` on update, `updatedAt == request.time` on both.
