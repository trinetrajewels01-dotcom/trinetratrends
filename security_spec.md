# Trinetra Trends — Security Specification (Phase 0)

## 1. Data Invariants
1. **Admin Authority**: Only verified users matching the bootstrapped admin email (`bhageshsharma0228@gmail.com`) or having an existing `/admins/{uid}` document can create/update/delete catalog products, promotions, CMS settings, purchase orders, vendors, or reply to any review/enquiry.
2. **PII Isolation**: Private account details (`email`, `phone`, `postalCode`, `savedAddresses`, `notifyContactPhone`) live strictly in `/users/{userId}` and `/orders/{orderId}`, readable only by the resource owner or admin. Public `/reviews/{reviewId}` documents never store email or phone numbers.
3. **Immutable Ownership & Timestamps**: `uid`/`userId` and `createdAt` cannot be modified after creation. All creates enforce `createdAt == request.time`, and updates enforce `updatedAt == request.time`.
4. **No Self-Assigned Roles**: Customers registering in `/users/{userId}` must pass `role == 'customer'` and cannot modify `role` on update.
5. **Catalog Visibility**: Non-admin reads and list queries on `/products` only return documents where `status == 'active'`.
6. **Review Integrity**: Customers can create reviews only under their own `uid` with `adminReply == ''`. Only admin can populate `adminReply` or remove another customer's review.
7. **Order State Integrity**: Orders are always created with `status == 'pending'`. Owners can only cancel a `pending` order or request a return on a `delivered` order; admins manage all fulfillment states.

## 2. Adversarial Test Matrix ("Dirty Dozen")
1. **Self-assigned admin**: Customer writes `/users/{uid}` with `role: "admin"` -> DENIED.
2. **Unverified email admin spoof**: User with `email: "bhageshsharma0228@gmail.com"` and `email_verified: false` attempts product write -> DENIED.
3. **Cross-user profile read**: User A calls `get('/users/userB')` -> DENIED.
4. **Cross-user order listing**: User A lists `/orders` without `userId == A` filter -> DENIED.
5. **Shadow field injection on review**: User creates review with extra `isVerified: true` field -> DENIED.
6. **Review impersonation**: User A creates review with `userId: "userB"` -> DENIED.
7. **Customer forging admin reply**: User A creates review with `adminReply: "Official response"` -> DENIED.
8. **Product tampering**: Non-admin updates `/products/{id}` price to `1` -> DENIED.
9. **ID poisoning**: Client writes `/orders/` with 200-char ID or invalid characters -> DENIED.
10. **Order status shortcut**: Customer creates order with `status: "delivered"` -> DENIED.
11. **Backdated timestamp**: Client creates order with client-spoofed `createdAt` -> DENIED.
12. **Hidden product scraping**: Guest queries `/products` where `status == 'draft'` -> DENIED.
