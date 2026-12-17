# Booking form: patients can book at any time

## Goal

A patient can send the booking form at any hour, day or night, including for the same day. Today the form refuses a same-day booking after 9 AM ("Same-day booking closes at 9 AM…"), although the chamber is open 2:30–9:00 PM.

## Docs read / code inspected

`AGENTS.md`, `data/site.ts` (`booking`), `lib/booking.ts`, `components/sections/BookingCard.tsx`, `lib/chamber-hours.ts`, `data/generated/extras.json` (the "same day" question); in the admin `components/faqs/FaqList.tsx` and `lib/extras-schema.ts` (the note about 9 AM).

## Decisions and assumptions

1. "Any time" = any hour. The 9 AM limit goes away.
2. Still refused, because nobody could be seen then:
   - a date in the past (as now)
   - Sunday, when the chamber is closed (as now)
   - for today only: a time slot that is already over, e.g. 2:30–4:00 PM at 5 PM. After 9 PM no slot is left today, so the patient picks another day.
3. The form stays a request: the chamber confirms on WhatsApp.
4. The form's look doesn't change.

## Files likely to change

- Website: `data/site.ts` (remove `sameDayCutoffHour`, add the end time of each slot), `lib/booking.ts` (date and slot checks)
- Admin: `components/faqs/FaqList.tsx`, `lib/extras-schema.ts` (remove the note about 9 AM, no longer true)

## Implementation requirements

- All checks use the chamber's time zone, never the visitor's.
- Slot message: "This time is over for today, please pick a later one". Date message when every slot today is over: "The chamber is closed for today, please pick another day".
- Changing the date checks an already chosen slot again.

## Content (through the admin, not in code)

The answer to "Can I book for the same day?" says "please book before 9:00 AM". After release it has to be changed in the admin and published. Suggested: "Yes. Send the booking form at any time, or call or message us on WhatsApp. We will confirm your time."

## Accessibility

Same as now: errors are announced, linked to their field, and the first wrong field gets the focus.

## Acceptance criteria

- At 8 AM, 11 AM and 6 PM a booking for today with a later slot goes through.
- At 5 PM the 2:30–4:00 PM slot for today is refused; the same slot tomorrow is accepted.
- At 9:30 PM today is refused, the next open day is accepted.
- Past dates and Sundays are refused.

## Checks

`npx tsc --noEmit`, `npm run lint`, `npm run build` in both projects; the criteria above with a fixed clock in the browser at 375 and 1280.

## Manual test

1. Open the home page after 9 AM on an open day and choose today and a later slot.
2. Press Book on WhatsApp: WhatsApp opens with the message. Don't send it.
