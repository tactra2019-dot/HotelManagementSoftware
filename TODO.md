# TODO - Admin Settings Fix

- [ ] Update `backend/src/controllers/settingsController.js`
  - [ ] Clean up exports to only expose `getMySettings` and `updateMySettings`
  - [ ] Ensure both handlers read `req.user.userId`/`req.user.UserID` consistently
  - [ ] Implement GET /me: get or create user-specific Settings; if missing create defaults (template/global)
  - [ ] Implement PUT /me: update ONLY current user's settings
  - [ ] Return exactly `{ success: true, settings }`
  - [ ] Add try/catch error handling and never return HTML errors

- [ ] Update `frontend/src/components/modals/SettingsModal.tsx`
  - [ ] Load settings from `GET /api/settings/me`
  - [ ] On success, keep modal open and update UI state from returned `settings`
  - [ ] On failure, show clear error and do not fake success
  - [ ] Ensure Save buttons call `PUT /api/settings/me`
  - [ ] Update payload keys to match backend fields

- [ ] Update `frontend/src/services/api.ts` if needed to ensure it calls the same endpoints/methods.

- [ ] Run critical-path checks:
  - [ ] `curl -i -X GET http://localhost:5000/api/settings/me` (with valid token)
  - [ ] `curl -i -X PUT http://localhost:5000/api/settings/me` (with valid token)

- [ ] Open Settings modal and verify:
  - [ ] change Base Currency and Default Base Rate
  - [ ] Save Operations
  - [ ] refresh page => values persist per admin
  - [ ] another admin => values do not match
