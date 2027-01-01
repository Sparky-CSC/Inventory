// The text of the Inventory app's built-in guide (Guide in the sidebar) and of
// public/Inventory-Guide.pdf. After changing it, run `npm run guide` and commit the new PDF.
export default {
  app: 'Theatre Inventory',
  title: 'Theatre Inventory: setup and how to use it',
  lead: 'One shared inventory for the department: costumes, props, scenery, storage locations and containers, QR labels, rentals, borrowed items and counts. Everyone who signs in sees the same records, on any computer, phone or tablet.',
  pdf: 'Inventory-Guide.pdf',
  storageKey: 'inventory.guideSeen',
  accent: '#0D6EFD',
  onAccent: '#fff',
  hint: 'Open this again any time from **Guide** in the sidebar (the **?** at the top on a phone).',
  footer: 'Theatre Inventory: https://sparky-csc.github.io/Inventory/ · Open the guide in the app with **Guide** in the sidebar.',
  sections: [
    {
      key: 'setup',
      tab: 'Get started',
      title: 'Get started',
      lead: 'Do this once. Accounts are by invitation only.',
      steps: [
        ['Get your invitation', 'An administrator invites your email address and sends you a link. Ask one if you don\'t have it; invitations expire.'],
        ['Create your account', 'Open the link (or tap **I have an invitation** on the sign-in screen), then fill in your name and a password using **the same email the invitation was sent to**, and tap **Create account**.'],
        ['Sign in on any device', 'Go to `sparky-csc.github.io/Inventory` and sign in with your email and password. Forgot it? **Reset your password** emails you a link; if it doesn\'t arrive, ask an administrator.'],
        ['Install it', 'On a phone or tablet use **Add to Home Screen** in the browser\'s menu; on a computer, the install icon in the address bar. It then opens like an app.'],
        ['Find your way around', 'Every page is in the sidebar (tap **☰** on a phone). **Settings → My Preferences** sets the page you land on and the order of the sidebar.'],
        ['No signal backstage?', 'Once opened, the app starts without a connection and shows what you\'ve already loaded. Items added offline are sent when you\'re back online; other changes need a connection. **Offline Access** downloads more for offline use.'],
      ],
    },
    {
      key: 'add',
      tab: 'Adding items',
      title: 'Adding items and labelling them',
      steps: [
        ['Set up storage first', '**Manage Locations → Add Location** for each room or area, then **Add Container** for each box, rack or bin. Items are filed by location and container, and both get their own QR labels.'],
        ['Add an item', '**Add Item** (on the Dashboard or the Inventory page). Give it a name and category, then open **Details**: it asks for what suits that category, such as wattage and lens for lighting or garment type and measurements for costumes. Set its location or container, add photos from the camera or files, then **Create Item**.'],
        ['Categories and their details', 'Pick **New category** while adding an item, or go to **Settings → Manage Categories**. A new category asks which details to record: take the suggestions, pick from the full list or add your own. Tap any category there to see its subcategories, add more, or change what it asks for.'],
        ['Every item gets a unique ID', 'The UID is made for you and never reused, so a label always points at one item.'],
        ['Print its label', '**Print Hang Tag** on the item, or **Print Labels** in the sidebar for many at once: hang tags, Avery sheets, label printers or receipt rolls, with a QR code, barcode, name, UID and location.'],
        ['Printing tips', 'Print at **Scale 100%**, no margins, headers and footers off. **Start at label** reuses a part-used sheet; **Nudge** fixes alignment. Label and receipt printers need their maker\'s driver installed.'],
      ],
    },
    {
      key: 'find',
      tab: 'Finding & counting',
      title: 'Finding, updating and counting',
      steps: [
        ['Scan a label', 'Point any phone camera at a QR label to open that item, container or location. Inside the app, scanning works with the camera or a USB or Bluetooth handheld scanner.'],
        ['Search', '**Search** finds items as you type (3 or more letters), with filters. **Print Tags** prints labels for everything found. **Inventory** and **Inventory List** show everything as cards or a table.'],
        ['Update an item', 'Open it and tap **Edit Item** to move it, change its condition or status, or add photos. Its **History** tab shows every change, who made it and when.'],
        ['Count a location', '**Inventory Count → Start a count**: pick a location or container and scan everything there. The page lists what\'s missing, what\'s in the wrong place (you can move it here when you finish) and codes it doesn\'t know. Finished counts are saved with a report.'],
        ['See what happened', '**Activity Log** lists every add, edit, move, check-in, return, rental and count, with filters and CSV export.'],
      ],
    },
    {
      key: 'rentals',
      tab: 'Rentals & loans',
      title: 'Rentals and borrowed items',
      steps: [
        ['Make a quote or order', '**Rentals → New Quote / Order**: pick the renter, the dates and the items. It warns you if an item is booked on another order for the same days. Quotes and invoices print from the order.'],
        ['Send it out', 'On a confirmed order, **Check out now** marks its items Rented.'],
        ['Take it back', '**Check in returned items** one by one with their condition. Anything in poor condition or needing repair goes to Maintenance.'],
        ['Borrowing from someone else', '**Borrowed Items → Check in item** walks through six steps: the lender and loan terms, the item and every piece, photos (mark any damage), its condition, and where it\'s stored. It gets a tag number like `LN-26-0007`; print its **BORROWED** tag from the last screen.'],
        ['Returning a loan', '**Return to lender**: tick off every piece, compare it with the check-in photos, take return photos and record who received it. Missing pieces or new damage must be explained.'],
        ['Reminders', 'Open **Reminders** now and then: every rental or loan that has reached its reminder date has a reminder ready. Sending one opens your email with everything filled in.'],
      ],
    },
    {
      key: 'admin',
      tab: 'Admins',
      title: 'Running it (administrators)',
      steps: [
        ['Invite people', '**Administration → Users**: enter their email, pick a role and how long the invitation lasts, tap **Create Invitation**, then **Email the invitation** (it opens your own email with the link filled in) or copy the link and send it.'],
        ['Roles', '**Administration → Roles** sets what each role can do. Any active user can add and edit inventory; managing people needs **manage users**, and the app\'s name and logo need **manage settings**.'],
        ['Back up', '**Administration → Data & Backup → Download backup** saves every record in one file. **Cloud backups** saves a full backup to Google Drive every night; connect at least two Google accounts.'],
        ['Fix IDs', '**Check item IDs** finds items with a missing or shared UID, fixes them and offers to print new labels.'],
        ['Name and logo', '**Settings → App Settings** changes the app\'s name, logo and subtitles.'],
      ],
    },
  ],
};
