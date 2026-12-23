export const adminCopy = {
  brandTitle: "Leaders Eco Tours Admin",
  signOut: "Sign out",
  roleLabel: {
    owner: "Owner",
    editor: "Editor"
  },
  login: {
    heading: "Admin sign-in",
    subtitle: "Sign in with your allowlisted Google (Gmail) account to manage Leaders Eco Tours.",
    googleButton: "Continue with Google",
    loading: "Redirecting to Google…",
    backHome: "Back to website",
    errors: {
      not_configured:
        "Supabase environment variables are not set yet. Follow docs/SUPABASE_SETUP.md to connect your project.",
      email_unverified:
        "This email address has not been verified by Google. Contact the owner for help.",
      google_required:
        "Please sign in using Google so your identity can be verified.",
      not_allowlisted:
        "This Google account is not on the admin allowlist. Ask the owner to add your email.",
      inactive:
        "This admin account is currently disabled.",
      forbidden_role:
        "Your role does not have permission to view this section.",
      login_failed:
        "Google sign-in could not be completed. Please try again."
    }
  },
  media: {
    uploadHeading: "Add photos",
    uploadInstructions:
      "Drop multiple images here or choose files. Each image is converted to WebP (max 2000 px, target under 400 KB) and location metadata is stripped in your browser.",
    dropPrompt: "Drag images here, or click to choose files",
    dropHint: "JPEG, PNG and WebP. You can add more images before uploading.",
    queuedHeading: "Images ready to upload",
    altLabel: "Alt text for this image (required)",
    removeImage: "Remove image",
    creditLabel: "Credit label (applies to this upload batch)",
    authorLabel: "Author / photographer (applies to this upload batch)",
    licenseLabel: "Licence (applies to this upload batch)",
    licensePlaceholder: "e.g. Owned by Leaders Eco Tours",
    illustrativeLabel: "These images are illustrative landscapes, not photos of our camps",
    consentLabel:
      "Cleared for public use: no identifiable children, or written parental consent is on file",
    consentNotice:
      "Confirm each image only when no identifiable children appear or written parental consent is on file. Unconfirmed images stay hidden from the public website.",
    chooseImage: "Choose at least one image file.",
    invalidFiles: "Skipped unsupported files: ",
    altRequired: "Enter alt text of at least 2 characters for every image.",
    prepareUploadFailed: "Could not prepare upload.",
    uploadFailed: "Upload failed.",
    uploadButton: "Upload images",
    uploadingButton: "Converting & uploading…",
    uploadSuccessOne: "One image uploaded. It was converted to WebP and location metadata was stripped.",
    uploadSuccessMany: "{count} images uploaded. They were converted to WebP and location metadata was stripped.",
    uploadPartialOne: "One image uploaded; some files failed:",
    uploadPartialMany: "{count} images uploaded; some files failed:",
    uploadNothing: "No images were uploaded. Failed files:",
    uploadedSize: "{name} ({size} KB WebP)",
    emptyLibrary: "No images have been uploaded yet.",
    consentConfirmed: "Consent confirmed",
    noConsent: "Hidden (no consent)",
    illustrativeBadge: "Illustrative",
    confirmConsent: "Confirm consent",
    revokeConsent: "Revoke consent",
    delete: "Delete"
  },
  shell: {
    heading: "Admin workspace",
    intro:
      "You are signed in and verified against the admin allowlist. The sections below will be enabled stage by stage.",
    stageTag: "Planned",
    ownerOnly: "Owner only",
    emptyStateTitle: "No data loaded yet",
    emptyStateText:
      "Stage 1 sets up the database schema, Row Level Security, seed script, and email/password sign-in. Content, enquiries, departures, payments, and analytics screens arrive in Stages 2–5."
  },
  nav: [
    { id: "dashboard", label: "Dashboard", href: "/admin/dashboard", stage: "Live", ownerOnly: false, note: "Visits, taps, enquiries, bookings, and revenue" },
    { id: "camps", label: "Camps", href: "/admin/camps", stage: "Live", ownerOnly: false, note: "Create, edit, duplicate, upload PDF itineraries, assign categories, and publish camps" },
    { id: "camp-categories", label: "Categories", href: "/admin/camp-categories", stage: "Live", ownerOnly: false, note: "Add, rename, reorder, hide, or delete camp categories and order camps inside each" },
    { id: "camp-settings", label: "Camp labels", href: "/admin/camps/settings", stage: "Live", ownerOnly: false, note: "Edit nav label, home section heading, empty states, and detail page labels" },
    { id: "destinations", label: "Destinations", href: "/admin/destinations", stage: "Live", ownerOnly: false, note: "Create, edit, reorder, publish, and itineraries" },
    { id: "departures", label: "Departures", href: "/admin/departures", stage: "Live", ownerOnly: true, note: "Dates, prices, seats, and booking status" },
    { id: "pages", label: "Pages", href: "/admin/pages", stage: "Live", ownerOnly: false, note: "Block-based pages (draft, preview, publish)" },
    { id: "media", label: "Media", href: "/admin/media", stage: "Live", ownerOnly: false, note: "Upload, alt text, credits, and consent confirmation" },
    { id: "enquiries", label: "Enquiries", href: "/admin/enquiries", stage: "Live", ownerOnly: false, note: "List, filter, status, notes, and CSV export" },
    { id: "bookings", label: "Bookings", href: "/admin/bookings", stage: "Live", ownerOnly: true, note: "Payment status, participants, and export" },
    { id: "settings", label: "Settings", href: "/admin/settings", stage: "Live", ownerOnly: true, note: "Phone, WhatsApp, email, address, socials, safety points" }
  ]
} as const;
