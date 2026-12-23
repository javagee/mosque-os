import {
  Document, Packer, Paragraph, TextRun, ImageRun, HeadingLevel,
  AlignmentType, PageBreak, BorderStyle, Table, TableRow, TableCell,
  WidthType, ShadingType, convertInchesToTwip, Header, Footer, PageNumber,
  NumberFormat,
} from 'docx'
import { readFileSync, writeFileSync, existsSync } from 'fs'

const SHOTS_DIR = '/private/tmp/claude-501/-Users-javagee-Documents-dev-community/screenshots'
const OUT = '/Users/javagee/Documents/dev/community/mosque-os/IMARA_User_Guide v3.docx'
const GREEN = '1A3D2B'
const GOLD = 'C9A84C'
const LIGHT_GREEN = 'E8F0EC'

function img(filename, widthEmu = 6_000_000, aspect = 900 / 1280) {
  const p = `${SHOTS_DIR}/${filename}`
  if (!existsSync(p)) return null
  const data = readFileSync(p)
  const heightEmu = Math.round(widthEmu * aspect)
  return new ImageRun({ data, transformation: { width: widthEmu / 9525, height: heightEmu / 9525 }, type: 'png' })
}

// Mobile screenshots are 390×844
function imgMobile(filename, widthEmu = 3_200_000) {
  return img(filename, widthEmu, 844 / 390)
}

function heading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 400, after: 160 },
    children: [new TextRun({ text, bold: true, size: 36, color: GREEN, font: 'Calibri' })],
  })
}

function heading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 300, after: 120 },
    children: [new TextRun({ text, bold: true, size: 26, color: GREEN, font: 'Calibri' })],
  })
}

function heading3(text) {
  return new Paragraph({
    spacing: { before: 200, after: 80 },
    children: [new TextRun({ text, bold: true, size: 22, color: '444444', font: 'Calibri' })],
  })
}

function body(text, opts = {}) {
  return new Paragraph({
    spacing: { before: 60, after: 100 },
    children: [new TextRun({ text, size: 20, font: 'Calibri', ...opts })],
  })
}

function bullet(text) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 40, after: 40 },
    children: [new TextRun({ text, size: 20, font: 'Calibri' })],
  })
}

function note(text) {
  return new Paragraph({
    spacing: { before: 100, after: 100 },
    indent: { left: convertInchesToTwip(0.25), right: convertInchesToTwip(0.25) },
    shading: { type: ShadingType.SOLID, color: LIGHT_GREEN },
    children: [new TextRun({ text: `ℹ️  ${text}`, size: 18, italics: true, font: 'Calibri', color: '1A3D2B' })],
  })
}

function screenshotWith(imageOrNull, caption) {
  const nodes = []
  if (imageOrNull) {
    nodes.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 60 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
        bottom: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
        left: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
        right: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
      },
      children: [imageOrNull],
    }))
  }
  nodes.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 40, after: 200 },
    children: [new TextRun({ text: caption, size: 16, italics: true, color: '888888', font: 'Calibri' })],
  }))
  return nodes
}

function screenshot(filename, caption) {
  const image = img(filename)
  const nodes = []
  if (image) {
    nodes.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 60 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
        bottom: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
        left: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
        right: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
      },
      children: [image],
    }))
  }
  nodes.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 40, after: 200 },
    children: [new TextRun({ text: caption, size: 16, italics: true, color: '888888', font: 'Calibri' })],
  }))
  return nodes
}

function divider() {
  return new Paragraph({
    spacing: { before: 200, after: 200 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' } },
    children: [],
  })
}

function pageBreak() {
  return new Paragraph({ children: [new TextRun({ break: 1 })] })
}

function coverPage() {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 1200, after: 200 },
      children: [new TextRun({ text: 'IMARA', bold: true, size: 96, color: GREEN, font: 'Calibri' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 120 },
      children: [new TextRun({ text: 'إِمَارَة', size: 56, color: GOLD, font: 'Times New Roman' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 400 },
      children: [new TextRun({ text: 'Mosque Management Platform', size: 32, color: '555555', font: 'Calibri' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 400, after: 80 },
      children: [new TextRun({ text: 'User Guide', bold: true, size: 48, color: GREEN, font: 'Calibri' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 80 },
      children: [new TextRun({ text: 'Version 3.0 · December 2026', size: 22, color: '888888', font: 'Calibri' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 1200 },
      children: [new TextRun({ text: 'Prepared for Masjid Khalid', size: 22, color: GOLD, font: 'Calibri', bold: true })],
    }),
    pageBreak(),
  ]
}

const sections = [
  // ─── COVER ───────────────────────────────────────────────────────────────
  ...coverPage(),

  // ─── 1. INTRODUCTION ─────────────────────────────────────────────────────
  heading1('1. Introduction'),
  body('IMARA (إِمَارَة — "developing, building and flourishing") is an open-source mosque management platform built for Singapore mosques and the wider Muslim community in Southeast Asia. It consolidates finance, education, events, campaigns, and endowment management into a single platform.'),
  body(''),
  body('This guide covers the full feature set available to Masjid Khalid, including the new modules introduced in this release:'),
  bullet('Al-Lawh LMS — Islamic Learning Management System for Halaqah classes'),
  bullet('Platform Admin — Global multi-country super-admin dashboard'),
  bullet('Jumaat Board — Weekly Friday activity sponsorship slots'),
  divider(),

  // ─── 2. ACCESSING THE PLATFORM ───────────────────────────────────────────
  heading1('2. Accessing the Platform'),
  heading2('2.1 Public Website'),
  body('The public homepage is accessible at the mosque\'s IMARA URL. It displays prayer times, donation options, and an interactive online assistant for mosque enquiries.'),
  ...screenshot('01-homepage.png', 'Figure 1 — IMARA homepage with prayer times and donation widget'),

  heading2('2.2 Admin Login'),
  body('Administrators access the back-office at /admin/login. Enter your admin credentials to proceed.'),
  ...screenshot('02-admin-login.png', 'Figure 2 — Admin login page'),
  note('Admin credentials are configured by your IMARA system administrator. Contact support if you are locked out.'),
  pageBreak(),

  // ─── 3. ADMIN DASHBOARD ──────────────────────────────────────────────────
  heading1('3. Admin Dashboard'),
  body('After login you are taken to the Admin Dashboard. It provides an at-a-glance overview of donation activity, pending PayNow verifications, and quick links to all modules.'),
  ...screenshot('03-admin-dashboard.png', 'Figure 3 — Admin dashboard overview'),
  heading3('Key elements:'),
  bullet('Amber alert panel — appears when PayNow orders are awaiting bank verification'),
  bullet('Finance summary — total donations, campaign progress, settlement status'),
  bullet('Sidebar navigation — access to all modules from any admin page'),
  pageBreak(),

  // ─── 4. PLATFORM ADMIN ───────────────────────────────────────────────────
  heading1('4. Platform Admin (Global Super Admin)'),
  body('The Platform page is accessible to Global Super Admins only. It provides centralised management of all mosque tenant accounts across the IMARA deployment — creating new accounts, configuring modules, resetting credentials, and monitoring plan status.'),
  note('Super admins log in with their own credentials at /admin/login and are routed directly to /admin/platform. Regular mosque admins are routed to /admin.'),
  ...screenshot('04-platform-global-admin.png', 'Figure 4 — Global Super Admin platform view: tenant list with plan badges'),

  heading2('4.1 Tenant Management'),
  body('The platform dashboard shows all registered mosque accounts as cards. Each card displays:'),
  bullet('Mosque name and country'),
  bullet('Subscription plan — Lite, Standard, or Enterprise'),
  bullet('Account status — Active, Pending, or Suspended'),
  bullet('Enabled modules count'),
  body('Use the search bar to filter tenants by name. Use the status and plan filter dropdowns to narrow the list.'),

  heading2('4.2 Creating a New Mosque Account'),
  body('Click the "Add Mosque" button to open the tenant creation drawer. Fill in:'),
  bullet('Mosque Name — full legal name'),
  bullet('Country — select from supported countries (SG, MY, ID, BN, JO, KH)'),
  bullet('Plan — Lite, Standard, or Enterprise'),
  bullet('Status — Active, Pending, or Suspended'),
  bullet('Admin Username and Password — the credentials the mosque admin will use to log into /admin/login'),
  bullet('Address, Phone, Website, PayNow UEN — contact and payment details'),
  bullet('Enabled Modules — tick the modules to activate for this account'),
  body('Click Save to create the account. The mosque admin can now log in at the shared /admin/login page using the credentials you configured.'),
  note('Mosque admin credentials are stored securely. The admin must change their password after first login if required by your security policy.'),

  heading2('4.3 Editing and Managing Accounts'),
  body('Click the edit (pencil) icon on any tenant card to open the edit drawer. All fields including credentials and enabled modules can be updated. Changes take effect immediately.'),
  body('To suspend an account, change the Status to "Suspended". The mosque admin will receive an error on login until the account is reactivated.'),

  heading2('4.4 Deleting a Tenant Account'),
  body('Click the delete (trash) icon on a tenant card. A confirmation dialog will appear. Deletion removes the tenant record from the platform. This does not delete the mosque\'s operational data.'),
  pageBreak(),

  // ─── 5. AL-LAWH LMS ──────────────────────────────────────────────────────
  heading1('5. Al-Lawh LMS — Islamic Learning Management System'),
  body('Al-Lawh (اللوح — "the tablet") is IMARA\'s Islamic Learning Management System. It supports three roles: Institutional Admin, Educator (Ustaz), and Learner.'),

  heading2('5.1 Institutional Admin View (/admin/lawh)'),
  body('The admin view shows all active Halaqah classes, enrolment counts, and allows creation of new classes.'),
  ...screenshot('05-lawh-class-list.png', 'Figure 5 — Al-Lawh admin: class list with enrolment summary'),

  heading3('Creating a New Halaqah:'),
  body('Click the New Halaqah button to open the creation form. Fill in:'),
  bullet('Class Name — e.g. Fiqh Ibadah'),
  bullet('Subject — e.g. Islamic Jurisprudence'),
  bullet('Ustaz / Educator — full name of the assigned teacher'),
  bullet('Schedule — e.g. Every Saturday 9:00am'),
  bullet('Venue — room or location within the mosque'),
  bullet('Level — Halaqah / Foundational / Madrasah / Advanced'),
  ...screenshot('07-lawh-create-form.png', 'Figure 6 — New Halaqah creation form'),

  heading3('Managing a Class Roster:'),
  body('Click on any class card to open the Halaqah detail view. From here you can view all enrolled learners, enrol new learners by entering their name and email, and see class metadata including educator, schedule, venue, and level.'),
  ...screenshot('06-lawh-halaqah-detail.png', 'Figure 7 — Halaqah detail view: learner roster and class metadata'),

  heading2('5.2 Educator Portal (/lawh/educator)'),
  body('The Educator view is a lightweight mobile-friendly interface for Ustaz to manage their classes.'),
  ...screenshot('08-educator-portal.png', 'Figure 8 — Educator portal: class selection and attendance sheet'),

  heading3('Recording Attendance:'),
  body('Select the class from the top list. The attendance sheet shows all enrolled learners with the current date pre-filled. Tick the checkbox next to each present learner, then click Save Attendance.'),
  ...screenshot('09-educator-attendance-marked.png', 'Figure 9 — Attendance marked for two learners, ready to save'),

  heading3('Managing Materials:'),
  body('The Materials section shows all uploaded class materials. Click Add to append a new material title. Material types include Notes, Audio, Video, and Link.'),

  heading2('5.3 Learner Portal (/lawh)'),
  body('Learners access their personal portal to view enrolled classes, check their attendance record, and download class materials.'),
  ...screenshot('10-learner-portal-fiqh.png', 'Figure 10 — Learner portal: Fiqh Ibadah class with attendance history'),
  ...screenshot('11-learner-portal-tajweed.png', 'Figure 11 — Switching to Tajweed Al-Quran class'),

  heading3('Attendance Tracking:'),
  body('The attendance bar shows the learner\'s attendance percentage. Green indicates ≥70% attendance. Amber indicates below the threshold, prompting the learner to attend more regularly.'),
  note('Attendance is recorded per session by the Ustaz. Learners cannot modify their own records.'),
  pageBreak(),

  // ─── 6. FINANCE & DONATIONS ──────────────────────────────────────────────
  heading1('6. Finance & Donations'),
  body('The Finance module provides a complete view of all donation activity, PayNow orders, Waqf, Sadaqah, and settlement tracking.'),
  ...screenshot('12-admin-finance.png', 'Figure 12 — Admin finance overview'),

  heading2('6.1 PayNow Verification Workflow'),
  body('When a donor completes a PayNow transfer, the order enters pending_verification status. The admin will see an amber alert on the dashboard.'),
  bullet('Step 1 — Admin checks the mosque bank app to confirm the transfer'),
  bullet('Step 2 — Click "Verify & Send E-Coupon" to generate and email the coupon token(s)'),
  bullet('Step 3 — Coupon tokens are stored in the system and emailed with QR code links'),
  note('Each coupon includes a unique QR code link at /coupons/{token} for the buyer to show at the merchant.'),
  pageBreak(),

  // ─── 7. CAMPAIGNS ────────────────────────────────────────────────────────
  heading1('7. Campaigns'),
  body('Campaigns allow the mosque to run fundraising drives for specific causes. Each campaign has a fundraising goal, merchant partner, and coupon value. Donors purchase e-coupons redeemable at the partner merchant.'),
  ...screenshot('17-campaigns-public.png', 'Figure 13 — Public campaigns listing page'),
  ...screenshot('13-admin-campaigns.png', 'Figure 14 — Admin campaigns management'),
  pageBreak(),

  // ─── 8. RAMADAN BOARD ────────────────────────────────────────────────────
  heading1('8. Ramadan Board'),
  body('The Ramadan Board is IMARA\'s flagship Ramadan module. It coordinates 29 or 30 nights of sponsorship across three meal types — Iftar (breaking fast), Sahur (pre-dawn meal), and General contribution. Each night has configurable targets, slot denominations, and an independent progress tracker. The board has two faces: an admin configuration panel and a public donor-facing board.'),

  heading2('8.1 How It Works — End-to-End'),
  body('The board follows a clear lifecycle:'),
  bullet('Admin configures nightly targets, slot denominations, and dates before Ramadan begins'),
  bullet('Admin publishes the board; donation slots become visible on the public board'),
  bullet('Donors visit the public board, select a night, choose a slot, and submit payment proof'),
  bullet('Admin verifies payment; the slot is marked SPONSORED and the donor\'s name appears on the wall'),
  bullet('The donor wall aggregates all named sponsors for the entire month'),
  note('The sponsorship workflow: SELECT → RESERVE (15-min hold) → PAY → SUBMIT PROOF → VERIFY → RECEIPT. Expired reservations are automatically released.'),

  heading2('8.2 Public Ramadan Board (/ramadan)'),
  body('The public board displays the full month as a grid of night cards. Each card shows the night number, its sponsorship status, and a progress bar towards the nightly target.'),
  ...screenshot('r04-ramadan-public-board.png', 'Figure 15 — Public Ramadan Board: 30-night grid with status indicators'),

  heading3('Night card colour coding:'),
  bullet('Dark green (fully SPONSORED) — target met, all slots confirmed'),
  bullet('Amber (PARTIAL) — some donations received but target not yet reached'),
  bullet('White (OPEN) — available for sponsorship; click to view slots'),
  body('Clicking any night card navigates to the detailed night view at /ramadan/{night}.'),

  heading2('8.3 Night Detail — Slot Selection (/ramadan/{night})'),
  body('The night detail page shows the nightly target, meal type, and all available donation slots. Donors can browse slot denominations (e.g. S$80, S$160, S$400) and select the amount they wish to contribute.'),
  ...screenshot('r05-ramadan-night1-top.png', 'Figure 16 — Night detail: nightly target, meal type and progress'),
  ...screenshot('r06-ramadan-night1-slots.png', 'Figure 17 — Slot grid showing available, reserved and sponsored slots'),

  heading3('Slot states:'),
  bullet('Available — ready to claim; shown as an active button'),
  bullet('Reserved — held by another donor for up to 15 minutes; shown as locked'),
  bullet('Sponsored — confirmed and paid; shown in green with the donor\'s name or "Anonymous"'),
  body('When a donor clicks an available slot, a sponsorship form slides in asking for name, contact, and payment method. The slot is held exclusively for 15 minutes while the donor completes payment.'),

  heading2('8.4 Admin Configuration (/admin/ramadan)'),
  body('The admin Ramadan configuration panel is accessible to authenticated administrators only. It is the control centre for the entire Ramadan operation.'),
  ...screenshot('r01-admin-ramadan-top.png', 'Figure 18 — Admin Ramadan panel: year settings, nightly targets, and night grid'),

  heading3('Configuration options:'),
  bullet('Hijri month label — displayed on the public board header'),
  bullet('Start date of Ramadan — anchors the calendar grid'),
  bullet('Default nightly target (SGD) — applied to all nights unless overridden per-night'),
  bullet('Per-night target override — set a different target for special nights (e.g. Laylatul Qadr)'),

  heading2('8.5 Slot Creation'),
  body('Admins create donation slots for one or more nights at a time. Slots can be batched across a range of nights using the "Apply to all nights" toggle.'),
  ...screenshot('r02-admin-ramadan-slots.png', 'Figure 19 — Slot creation: denomination, quantity, meal type and date range'),

  heading3('Slot parameters:'),
  bullet('Amount (SGD) — the slot denomination, e.g. S$80 for a partial Iftar, S$400 for a full table'),
  bullet('Quantity — number of slots at this denomination per night'),
  bullet('Meal type — IFTAR, SAHUR, or GENERAL'),
  bullet('Date — the actual calendar date for the night (used for Sahur cut-off enforcement)'),
  bullet('Apply to all nights — creates the same slot set across every configured night at once'),
  note('Multiple denominations can be added per batch. Click the + button to add another denomination row before submitting.'),

  heading2('8.6 Expense Tracking'),
  body('Each night has an expense ledger. Admins record actual expenditure (food, logistics, preparation costs) against the night\'s target to track the operational budget.'),
  ...screenshot('r03-admin-ramadan-expenses.png', 'Figure 20 — Expense tracker: label, SGD amount, per-night ledger'),

  heading3('Expense entry:'),
  bullet('Select the night number from the dropdown'),
  bullet('Enter a label (e.g. "Iftar catering — vendor invoice") and the SGD amount'),
  bullet('Submit to record; expenses are listed in the night\'s audit trail'),

  heading2('8.7 Donor Wall (/ramadan/wall)'),
  body('The public donor wall aggregates all confirmed sponsors for the entire Ramadan month. It is designed to be displayed on a mosque screen or shared on social media to recognise donors.'),
  ...screenshot('r08-ramadan-wall.png', 'Figure 21 — Ramadan donor wall: named sponsors grouped by night'),

  body('Each entry shows the donor\'s name (or "Anonymous" if opted out), the night they sponsored, and the slot amount. The wall is updated in real time as payments are verified by the admin.'),

  heading2('8.8 Verification & Audit'),
  body('Pending slot payments appear in the admin panel for verification. The admin checks the mosque bank statement, then clicks Verify to confirm the slot as SPONSORED. This triggers the receipt and updates the donor wall.'),
  bullet('Audit log — every slot state change (created, reserved, submitted, verified) is time-stamped and stored'),
  bullet('Export — slot and payment data can be exported to CSV for the mosque treasurer'),
  note('The 15-minute reservation window prevents double-booking. Unverified slots that have passed their reservation window are automatically released back to the pool.'),
  pageBreak(),

  // ─── 9. JUMAAT BOARD ─────────────────────────────────────────────────────
  heading1('9. Jumaat Board'),
  body('The Jumaat Board enables the mosque community to sponsor Friday activities throughout the year. It operates on the same slot-based sponsorship model as the Ramadan Board, adapted for weekly cycles. Supported activity types include Jamuan Jumaat (Friday community lunch), Refreshment, Nasi Amal, Kebajikan (Welfare), and General Infaq.'),

  heading2('9.1 Public Friday Grid (/jumaat)'),
  body('The public Jumaat Board lists the next 12 upcoming Fridays as a grid of cards. Each card shows the date, sponsorship status, amount raised, and the number of available slots.'),
  ...screenshotWith(imgMobile('j04-jumaat-public-board.png'), 'Figure 22 — Public Jumaat Board: upcoming Fridays grid (mobile view)'),

  heading3('Card colour coding:'),
  bullet('Dark green (Sponsored) — target met for that Friday'),
  bullet('Amber (Partial) — some donations received but not yet at target'),
  bullet('White (Open) — available; click to browse and sponsor slots'),

  heading2('9.2 Friday Detail — Slot Selection (/jumaat/{date})'),
  body('Clicking a Friday card navigates to the detail page for that specific date. It shows the fundraising target, progress bar, and all configured donation slots. Slots are grouped by activity type (Jamuan, Nasi Amal, Welfare, etc.) and filterable by tab.'),
  ...screenshot('j05-jumaat-friday-slots.png', 'Figure 23 — Friday detail: target progress and slot grid'),

  heading3('Sponsorship flow:'),
  bullet('Select an available slot (shown with the denomination amount)'),
  bullet('Enter name and email; optionally tick "Show as Anonymous"'),
  bullet('The slot is held exclusively for 15 minutes while payment is completed'),
  bullet('Complete PayNow transfer; the slot is submitted for admin verification'),
  bullet('Once verified, the slot is marked SPONSORED and the donor\'s name is recorded'),
  note('Held slots that are not paid within 15 minutes are automatically released back to the pool by a nightly background process.'),

  heading2('9.3 Admin Configuration (/admin/jumaat)'),
  body('The admin Jumaat panel provides full control over Friday slot configuration, pending verifications, and board settings.'),
  ...screenshot('j01-admin-jumaat-top.png', 'Figure 24 — Admin Jumaat panel: board settings and pending verifications'),

  heading3('Board settings:'),
  bullet('Board label — displayed on the public board header (e.g. "Jumaat Board 2027")'),
  bullet('Default target per Friday (SGD) — the fundraising goal for each Friday'),

  heading2('9.4 Creating Donation Slots'),
  body('Select a Friday from the dropdown, choose the activity type, and add denomination rows. Multiple denominations can be added per batch (e.g. S$80 × 10 slots, S$160 × 5 slots for the same Friday and activity).'),
  ...screenshot('j02-admin-jumaat-slots.png', 'Figure 25 — Slot creation: Friday selector, activity type, and denomination rows'),

  heading3('Slot parameters:'),
  bullet('Friday — the specific date for the slot batch'),
  bullet('Activity type — Jamuan Jumaat, Refreshment, Nasi Amal, Kebajikan, or General Infaq'),
  bullet('Amount (SGD) — denomination value per slot'),
  bullet('Quantity — number of slots at this denomination for the selected activity'),
  note('Each activity type appears as a separate tab on the public board, allowing donors to browse by their preferred type of contribution.'),

  heading2('9.5 Upcoming Fridays Overview'),
  body('The admin panel includes a table of upcoming Fridays showing status, raised vs target, and slot availability at a glance.'),
  ...screenshot('j03-admin-jumaat-fridays.png', 'Figure 26 — Admin: Upcoming Fridays table with status badges and slot counts'),
  pageBreak(),

  // ─── 10. FACILITIES BOOKING ──────────────────────────────────────────────
  heading1('10. Facilities Booking'),
  body('The Facilities Booking module allows the mosque community to discover and reserve mosque spaces — prayer halls, classrooms, function rooms, outdoor areas, and more. Members submit booking requests online; the admin reviews and approves or rejects them. All bookings are traceable by email without requiring an account.'),

  heading2('10.1 Public Facilities Listing (/facilities)'),
  body('The public facilities page lists all active mosque spaces. Each card shows the facility name, type badge, location, capacity, and a "Book" link. Visitors can browse all available facilities at a glance.'),
  ...screenshot('f01-facilities-listing.png', 'Figure 27 — Public facilities listing: Nikah Venue, Classroom, Jabal Uhud Hall'),

  heading2('10.2 Facility Detail & Booking Form (/facilities/{id})'),
  body('Clicking a facility opens its detail page, showing the full description, type, building/level/room location, included amenities, capacity, operating hours, and minimum advance notice required.'),
  body('The booking form guides the visitor through the request in a clear flow:'),
  bullet('Purpose — select from 13 activity types (Nikah/Wedding, Funeral Prayers, Seminar, Classes, etc.)'),
  bullet('Date — earliest selectable date enforced by the minimum notice rule'),
  bullet('Start and end time — bounded by the facility\'s operating hours'),
  bullet('Number of pax — optional estimated attendance'),
  bullet('Organizer name, email, and phone'),
  bullet('Special requirements — wheelchair access, extra seating, AV needs, etc.'),
  ...screenshot('f02-facility-detail.png', 'Figure 28 — Facility detail: Nikah Venue with amenities, operating hours, and booking form'),

  heading3('Review step:'),
  body('Before submitting, the form presents a full summary of all details entered. The organiser can go back to edit or confirm and submit. On successful submission, a booking reference (BKG-XXXXXX) is displayed with a link to the tracking page.'),
  note('All submitted bookings start with status Pending Review. The mosque admin approves or rejects them from the admin panel. Confirmation is typically within 24 hours.'),

  heading2('10.3 Track My Booking (/facilities/track)'),
  body('Any member can check their booking status without an account. Enter the email address used when booking (and optionally the booking reference) to view all matching bookings.'),
  ...screenshot('f04-facilities-track.png', 'Figure 29 — Track My Booking: status cards with admin notes and cancel option'),

  heading3('Status indicators:'),
  bullet('Pending Review (amber) — submitted, awaiting mosque admin decision'),
  bullet('Confirmed (green) — approved; proceed with the booking'),
  bullet('Not approved (red) — rejected; check admin notes for the reason'),
  bullet('Cancelled (grey) — cancelled by the organiser'),
  body('For bookings still in Pending Review, a "Cancel this request" link is shown so the organiser can withdraw the booking without contacting the mosque.'),
  note('Admin notes (e.g. reason for rejection or additional instructions) are shown directly on the status card, so the organiser is fully informed.'),

  heading2('10.4 Admin Facilities Panel (/admin/facilities)'),
  body('The admin panel is the control centre for all facility and booking management. It has three sections:'),
  bullet('Add facility — create a new bookable space with all details'),
  bullet('All bookings — a live table of every booking request across all facilities'),
  bullet('Facilities list — manage, edit, or deactivate existing facilities'),
  ...screenshot('f05-admin-facilities.png', 'Figure 30 — Admin Facilities panel: booking table and facility list'),

  heading3('Adding a facility:'),
  body('Fill in the name, type (Prayer Hall, Function Room, Classroom, etc.), building/level/room, capacity, operating hours, minimum notice period, and tick any included amenities. Upload a facility photo or paste a public image URL. Click Add facility to publish it immediately on the public listing.'),

  heading3('Managing bookings:'),
  body('The booking table shows each request with facility name, date, time, purpose, organizer, and current status. Click on a booking to open the review panel where the admin can:'),
  bullet('Confirm — approve the booking (organizer receives confirmation)'),
  bullet('Reject — decline and add a note explaining the reason'),
  bullet('Add admin notes — attach instructions visible to the organizer on the tracking page'),
  note('Cancelled bookings (withdrawn by the organizer) are shown in grey and require no action from the admin.'),
  pageBreak(),

  // ─── 11. WAQF ────────────────────────────────────────────────────────────
  heading1('11. Waqf (Endowment)'),
  body('The Waqf module enables the mosque to receive endowment contributions and manage Waqf asset portfolios. Donors can contribute towards specific Waqf projects.'),
  ...screenshot('15-waqf-public.png', 'Figure 31 — Public Waqf donation page'),
  pageBreak(),

  // ─── 12. QURBANI ─────────────────────────────────────────────────────────
  heading1('12. Qurbani'),
  body('The Qurbani module handles animal sacrifice coordination during Eid al-Adha. It manages partner slaughter houses, campaign setup, donor registration, and meat distribution logistics.'),
  ...screenshot('16-qurbani-public.png', 'Figure 32 — Public Qurbani participation page'),
  pageBreak(),

  // ─── 13. URL QUICK REFERENCE ─────────────────────────────────────────────
  heading1('13. URL Quick Reference'),
  body('All routes assume your IMARA base domain (e.g. mosque-os-ai.vercel.app).'),
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          new TableCell({ shading: { type: ShadingType.SOLID, color: GREEN }, width: { size: 40, type: WidthType.PERCENTAGE }, children: [new Paragraph({ children: [new TextRun({ text: 'URL', bold: true, color: 'FFFFFF', size: 18, font: 'Calibri' })] })] }),
          new TableCell({ shading: { type: ShadingType.SOLID, color: GREEN }, width: { size: 60, type: WidthType.PERCENTAGE }, children: [new Paragraph({ children: [new TextRun({ text: 'Purpose', bold: true, color: 'FFFFFF', size: 18, font: 'Calibri' })] })] }),
        ],
      }),
      ...[
        ['/admin/platform', 'Global Super Admin — country profiles, org accounts, sales access'],
        ['/admin/lawh', 'Al-Lawh LMS admin — manage Halaqah classes and rosters'],
        ['/lawh/educator', 'Educator portal — attendance and materials'],
        ['/lawh', 'Learner portal — enrolled classes, attendance, materials'],
        ['/admin', 'Admin dashboard — donations overview, pending verifications'],
        ['/admin/finance', 'Finance & settlements detail'],
        ['/admin/campaigns', 'Campaign management'],
        ['/admin/ramadan', 'Ramadan Board admin — targets, slots, expenses, audit'],
        ['/ramadan', 'Public Ramadan Board — 30-night grid'],
        ['/ramadan/{night}', 'Night detail — slot selection and sponsorship form'],
        ['/ramadan/wall', 'Donor wall — all confirmed sponsors this Ramadan'],
        ['/ramadan/status/{ref}', 'Sponsorship status — track a specific slot reservation'],
        ['/admin/jumaat', 'Jumaat Board admin — config, create slots, verify donors'],
        ['/jumaat', 'Public Jumaat Board — upcoming Fridays grid'],
        ['/jumaat/{date}', 'Friday detail — slot grid and sponsorship form (e.g. /jumaat/2027-01-10)'],
        ['/facilities', 'Public facilities listing — browse all bookable mosque spaces'],
        ['/facilities/{id}', 'Facility detail — full info and booking request form'],
        ['/facilities/track', 'Track My Booking — check status by email and reference'],
        ['/admin/facilities', 'Admin facilities panel — manage spaces and review bookings'],
        ['/admin/waqf', 'Waqf management'],
        ['/admin/qurbani', 'Qurbani management'],
        ['/campaigns', 'Public campaign listing'],
        ['/waqf', 'Public Waqf donation'],
        ['/qurbani', 'Public Qurbani participation'],
        ['/coupons/{token}', 'Coupon QR code (share with buyer)'],
        ['/merchant/redeem', 'Merchant redemption portal'],
      ].map(([url, desc], i) => new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.SOLID, color: i % 2 === 0 ? 'F5F9F7' : 'FFFFFF' },
            children: [new Paragraph({ children: [new TextRun({ text: url, font: 'Courier New', size: 16, color: '1A3D2B' })] })],
          }),
          new TableCell({
            shading: { type: ShadingType.SOLID, color: i % 2 === 0 ? 'F5F9F7' : 'FFFFFF' },
            children: [new Paragraph({ children: [new TextRun({ text: desc, font: 'Calibri', size: 18 })] })],
          }),
        ],
      })),
    ],
  }),
  divider(),

  // ─── FOOTER NOTE ─────────────────────────────────────────────────────────
  new Paragraph({ spacing: { before: 400 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'IMARA Platform · User Guide v3.0 · December 2026', size: 18, color: '888888', font: 'Calibri', italics: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Prepared for Masjid Khalid · Confidential', size: 18, color: '888888', font: 'Calibri', italics: true })] }),
]

const doc = new Document({
  creator: 'IMARA Platform',
  title: 'IMARA User Guide',
  description: 'User guide for the IMARA Mosque Management Platform',
  styles: {
    default: {
      document: {
        run: { font: 'Calibri', size: 20 },
      },
    },
  },
  sections: [{
    properties: {
      page: {
        margin: {
          top: convertInchesToTwip(1),
          right: convertInchesToTwip(1),
          bottom: convertInchesToTwip(1),
          left: convertInchesToTwip(1),
        },
      },
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          alignment: AlignmentType.RIGHT,
          border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' } },
          children: [
            new TextRun({ text: 'IMARA Platform · User Guide', size: 16, color: '888888', font: 'Calibri' }),
          ],
        })],
      }),
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' } },
          children: [
            new TextRun({ text: 'Page ', size: 16, color: '888888', font: 'Calibri' }),
            new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '888888', font: 'Calibri' }),
          ],
        })],
      }),
    },
    children: sections,
  }],
})

const buffer = await Packer.toBuffer(doc)
writeFileSync(OUT, buffer)
console.log(`✅ Docx written: ${OUT}`)
console.log(`   Size: ${(buffer.length / 1024).toFixed(1)} KB`)
