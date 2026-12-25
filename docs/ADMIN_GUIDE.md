# Leaders Eco Tours — Owner Admin Guide

A plain-language guide to managing your website from your phone or computer. No coding needed.

## 1. Signing in
1. Open your website address followed by `/admin` (for example, `https://yourdomain.com/admin`).
2. Enter your verified admin email address and password.
3. Only active, verified emails added by the owner appear inside `/admin`. Other accounts are signed out automatically.
4. Always tap **Sign out** when using a shared computer.

**Roles:**
- **Owner** can manage everything, including camp prices, departures, bookings, revenue, and site settings.
- **Editor** can manage destinations, itineraries, programmes, photos, pages, and enquiries, but cannot change prices, bookings, or site settings.

## 2. Editing destinations & itineraries
1. Open **Destinations** to see all camps in north-to-south order.
2. Tap **↑ / ↓** to change the order shown on the home carousel and `/destinations`.
3. Tap **Edit** on any camp (or **+ New destination** to add one):
   - Keep **Status** as **Draft** while writing.
   - Tap **Preview draft** to see exactly how the page will look without publishing it.
   - Change **Status** to **Published** and tap **Save destination** when ready — the live site updates within seconds without a redeploy.
4. Scroll to **Day-by-day itinerary**, tap **+ Add day**, fill in the title and activities (one per line), choose **Published**, and tap **Save itinerary**. If no days are added, the website politely tells parents that the schedule is shared on enquiry.
5. **Archive** hides a camp from the website without permanently erasing its record.

## 3. Programmes
Open **Programmes** to add, edit, reorder, or archive camps such as Summer camps or School educational trips.

## 4. Uploading photos & child consent
1. Open **Media** and drag several image files into the upload area, or tap it to choose files from your phone or computer.
2. Add or remove images from the queue. Write a separate **Alt text** description for each image (helps visitors using screen readers and Google search).
3. Credit, photographer and licence details apply to the whole upload batch. Group photos with the same credit details together.
4. Your browser processes and uploads each image one at a time, converting it to WebP (max 2000 px, aiming under 400 KB) and stripping hidden GPS/location details before upload.
5. **Important:** Clear each image separately for public use only if no identifiable children appear or written parental consent is on file. Unconfirmed images stay hidden from the public website.
6. Uploaded images are stored in the site's Supabase Storage bucket; the free plan includes 1 GB file storage and 5 GB egress. Keep images compressed and remove unused items. You can only delete a photo if no destination, programme, or itinerary day is using it.

## 5. Custom pages (terms, refunds, FAQs, campaigns)
Open **Pages → + New page**. Choose a short URL slug (like `refund-policy`), then add blocks (Heading, Text, Photo, Gallery, Itinerary, FAQ, or Call to action). Use **Preview draft** before switching to **Published**.

## 6. Enquiries inbox
Open **Enquiries** to view messages submitted through the website form (when API mode is active). Filter by status (**New**, **Contacted**, **Closed**, **Archived**), save private notes, or tap **Export CSV** to download a spreadsheet.

## 7. Departures & bookings (Owner only)
1. Open **Departures** to set camp dates, **price per seat (₹)**, total **capacity**, and tick **Booking open** when ready to accept payments.
2. Share the **Booking link** (`/book/...`) directly with parents or schools.
3. Open **Bookings** to check status:
   - **paid**: confirmed and seat counted.
   - **held**: waiting for a parent inside the 15-minute checkout window.
   - **refund_review**: **Action needed!** A payment arrived after the hold expired or with a mismatched amount. Review it in your **Razorpay Dashboard**, issue a refund there if needed, and the website will update automatically.
   - **expired / failed**: payment did not complete; seats are released automatically.

## 8. Dashboard & Site Settings
- **Dashboard** shows 7, 30, or 90 days of visits, WhatsApp/call taps, enquiries, and top pages. (Only Owners see Paid bookings and Revenue.) No cookies or visitor IP addresses are collected.
- **Settings (Owner only)** updates your business phone number, WhatsApp link, email, address, social links, and the safety points shown on the website. Leave email or address blank to hide them.
- **Footer Background Image (Owner only)** uploads a nature or landscape photo for the lower footer. Choose the image from your computer, review the preview, set the position, overlay darkness, and height, then tap **Save Changes**. Use **Replace Image** for a new photo or **Remove Image** to return to the dark-green fallback. The live footer keeps the previous image until saving succeeds.

## 9. Backups
Every Sunday, GitHub Actions saves an encrypted backup of your database (stored privately for 30 days). Keep your `BACKUP_ENCRYPTION_KEY` safely in a password manager — without it, a backup cannot be decrypted. To decrypt one locally:
```sh
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in backup-YYYY-MM-DD_HHMM.sql.gz.enc -out backup.sql.gz
gunzip backup.sql.gz
```
