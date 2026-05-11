# Guest Author Workflow Guide

This document outlines the end-to-end lifecycle of a Guest Author on Amitendu's Log, from initial registration to publishing their first article.

---

## 1. Registration Phase
**Route:** `/author/register`

1.  **Account Creation**: The user signs up with their Name, Email, and Password.
2.  **Appwrite Auth**: A standard Appwrite Account is created.
3.  **Automatic Mirroring**: The system automatically adds a record to the `registered_accounts` collection.
    *   **Why?** This allows Administrators to see a list of all potential authors without needing access to the Appwrite Auth console.
    *   **Data Stored**: `userId`, `name`, and `email`.

## 2. Administrative Approval Phase
**Route:** `/dashboard` (Authors Tab)

1.  **Account Selection**: The Admin clicks "+ Add Author".
2.  **Dynamic Lookup**: Instead of manual entry, the Admin selects the user from a dropdown populated by the `registered_accounts` collection.
3.  **Permission Toggles**:
    *   **Verified**: Marks the author as an "Official Contributor" (shows a badge in the UI).
    *   **Can Post**: The master switch that enables the "Save" and "Publish" buttons for that author.
4.  **Author Profile**: Upon saving, a document is created in the `authors` collection, which is the source of truth for the public blog.

## 3. Email Verification Phase
**Route:** `/guest-dashboard` (Security Tab)

1.  **Unverified Status**: Initially, Appwrite marks the account as `unverified` (Email Verification).
2.  **Triggering Link**: The Author can click **"Send Verification Link"** from their dashboard.
3.  **Redirection**: The link in their email points to `/author/verify`.
4.  **Confirmation**: The `VerifyEmail` component takes the `userId` and `secret` from the URL and confirms the verification with Appwrite.

## 4. Content Creation & Publishing
**Route:** `/guest-dashboard/post/new`

1.  **Permission Check**: Every time the Post Editor loads, it fetches the latest data from the `authors` collection.
2.  **Gating Logic**:
    *   If `canPost` is **False**: The "Save" and "Publish" buttons are disabled, and a warning banner is shown.
    *   If `isVerified` is **True**: A "Verified Author Account" badge appears at the top of the editor.
3.  **Auto-Attribution**: The `authorName` is automatically locked to the logged-in user's name to prevent identity spoofing.

---

## Technical Infrastructure

| Component | Collection / Service | Purpose |
| :--- | :--- | :--- |
| **Auth Registry** | `registered_accounts` | Mirror of Auth Users for Admin visibility. |
| **Author Profiles** | `authors` | Verified metadata and publishing permissions. |
| **Auth Service** | `AuthService` | Handles MFA, Email Verification, and Session management. |
| **Author Facade** | `AuthorFacade` | Central service for managing permissions and avatars. |

---

> [!TIP]
> **Admin Control**: Even if an account is email-verified, they **cannot post** until the Admin toggles the **"Can Post"** switch in the Authors tab. This ensures total editorial control.
