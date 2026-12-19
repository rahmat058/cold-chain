The Approve button isn't broken — it's deliberately blocked because this plan
  is complete: false (0 of 4 pallets covered). Here's the exact logic:

  Frontend gate — frontend/src/components/pages/operations/RescuePlanDetail/Parts
  /RescueDecisionPanel.Component.tsx:140

  - Button is rendered only when plan status is PENDING_APPROVAL, and
  disabled={!plan.complete || isBusy}. The yellow note nearby says the same
  thing: "Approval is blocked until every affected pallet is covered." The
  confirmation step after clicking also checks plan.complete.

  Backend gate — backend/src/features/rescue/rescue.service.ts:352-355

  - Even if enabled, approvePlan re-reads explanation.complete and throws
  TRUCK_NOT_ELIGIBLE ("Incomplete rescue plans cannot be approved as complete.").


  How complete is computed — backend/src/features/rescue/rescue.planner.ts

  - A candidate truck survives filtering (:137-176) only if:

  1. Not the affected truck itself
  2. status === 'AVAILABLE' (not MAINTENANCE / OUT_OF_SERVICE / BOOKED)
  3. Its temperature zones cover the affected cargo's required range
  (zonesCoverRange)
  4. availablePallets > 0 (capacity minus active allocations)
  5. Route matches: same normalized origin and destination as the affected truck
  (missing route data counts as neutral/compatible)

  - Eligible trucks are scored and allocate pallets in score order (:237-262).
  Any pallet left uncovered sets complete = false (:265) and adds the limitation
  note. So complete === true means every affected pallet is assigned to at least 
  one eligible truck.

  Why yours has 7 filtered out — In the detail page, open the "Rejected
  candidates" section; it lists each truck's exact rejection reasons. With the
  seed fleet it's typically a mismatch like: TRUCK-003 is AVAILABLE and
  Dhaka→Chattogram but frozen (-25–-15), while TRUCK-004 is AVAILABLE with 2–8
  zone but goes Dhaka→Sylhet — so for a 2–8°C Dhaka→Chattogram cargo neither
  passes both filters. All 19 plans were generated against that same fleet state,
   hence all incomplete.

  To make Approve active and approve it:

  1. Edit/create a truck so one qualifies: status AVAILABLE, temperature zone
  covering the cargo's range (2–8 for that 4-pallet shipment), route same as the
  affected truck (Dhaka→Chattogram), and remaining capacity ≥ 4 pallets (e.g.,
  fix TRUCK-004's destination to Chattogram, or add a suitable truck).
  2. Go back to the emergency and Generate Rescue Plan → the new plan shows
  coverage 4/4 (complete: true).
  3. Approve Plan becomes enabled → click it, review the confirm card, enter
  dispatcher label, Confirm approve.
  4. Note: rejecting/approving is one-shot per plan — only one plan per emergency
   can be approved successfully; the others will return
  RESCUE_PLAN_ALREADY_PROCESSED if attempted later.

  The existing a0d54131 plan can never be approved as-is; it can only be rejected
   with a reason, or superseded by generating a new complete plan.