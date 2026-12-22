export const adminCopy = {
  brandTitle: "Leaders Eco Tours Admin",
  signOut: "Sign out",
  roleLabel: {
    owner: "Owner",
    editor: "Editor"
  },
  login: {
    heading: "Admin sign-in",
    subtitle: "Sign in with your authorised email and password to manage Leaders Eco Tours.",
    emailLabel: "Email address",
    passwordLabel: "Password",
    submitButton: "Sign in",
    loading: "Signing in…",
    backHome: "Back to website",
    errors: {
      not_configured:
        "Supabase environment variables are not set yet. Follow docs/SUPABASE_SETUP.md to connect your project.",
      email_unverified:
        "This email address has not been verified. Contact the owner for help.",
      not_allowlisted:
        "This email address is not on the admin allowlist. Ask the owner to add your email.",
      inactive:
        "This admin account is currently disabled.",
      forbidden_role:
        "Your role does not have permission to view this section.",
      login_failed:
        "Sign-in failed. Check your email and password, then try again."
    }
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
    { id: "destinations", label: "Destinations", href: "/admin/destinations", stage: "Live", ownerOnly: false, note: "Create, edit, reorder, publish, and itineraries" },
    { id: "programmes", label: "Programmes", href: "/admin/programmes", stage: "Live", ownerOnly: false, note: "Create, edit, reorder, and publish" },
    { id: "departures", label: "Departures", href: "/admin/departures", stage: "Live", ownerOnly: true, note: "Dates, prices, seats, and booking status" },
    { id: "pages", label: "Pages", href: "/admin/pages", stage: "Live", ownerOnly: false, note: "Block-based pages (draft, preview, publish)" },
    { id: "media", label: "Media", href: "/admin/media", stage: "Live", ownerOnly: false, note: "Upload, alt text, credits, and consent confirmation" },
    { id: "enquiries", label: "Enquiries", href: "/admin/enquiries", stage: "Live", ownerOnly: false, note: "List, filter, status, notes, and CSV export" },
    { id: "bookings", label: "Bookings", href: "/admin/bookings", stage: "Live", ownerOnly: true, note: "Payment status, participants, and export" },
    { id: "settings", label: "Settings", href: "/admin/settings", stage: "Live", ownerOnly: true, note: "Phone, WhatsApp, email, address, socials, safety points" }
  ]
} as const;
