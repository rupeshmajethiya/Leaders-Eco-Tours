export const enquiryCopy = {
  messageLabels: { title: "Leaders Eco Tours enquiry", name: "Name", phone: "Phone", enquirerType: "Enquirer", ageGroup: "Age group", programmeId: "Programme", destinationId: "Destination", preferredMonth: "Preferred month", groupSize: "Group size", message: "Message" },
  title: "Plan a camp or school trip",
  consent: "I agree to Leaders Eco Tours contacting me about this enquiry.",
  whatsappButton: "Continue on WhatsApp",
  whatsappNote: "WhatsApp opens with your details filled in. Press send there to reach us.",
  apiButton: "Send enquiry",
  success: "Enquiry sent. We will contact you on the number you gave.",
  failurePrefix: "Your enquiry was not sent. Try again, or call",
  rateLimitedPrefix: "Too many enquiries right now. Please wait a few minutes, or call",
  apiTurnstilePrefix: "Human verification could not be completed. Please try the check again, or call",
  loading: "Sending enquiry...",
  whatsappStatus: {
    saving: "Opening WhatsApp and saving a copy of your enquiry...",
    saved: "WhatsApp is ready and your enquiry has been saved for our team.",
    notSavedPrefix: "WhatsApp opened with your enquiry, but our website could not save a copy. Please press Send in WhatsApp or call",
    turnstileNotSavedPrefix: "WhatsApp opened with your enquiry, but human verification did not complete so no website copy was saved. Please press Send in WhatsApp or call",
    rateLimitedPrefix: "WhatsApp opened with your enquiry, but too many enquiries were sent recently so no website copy was saved. Please press Send in WhatsApp or call"
  },
  fallback: "Open WhatsApp with your enquiry",
  fields: {
    name: "Your name", phone: "Mobile number", enquirerType: "I am enquiring as",
    ageGroup: "Age group", programmeId: "Programme", destinationId: "Destination",
    preferredMonth: "Preferred month", groupSize: "Group size", message: "Message"
  },
  types: { parent: "Parent", school: "School", "college-student": "College student", other: "Other" },
  ages: { "6-10": "6-10", "11-13": "11-13", "14-17": "14-17", college: "College", "school-group": "School group" },
  optional: "Optional",
  choose: "Select an option",
  unsure: "Not sure",
  errors: {
    name: "Enter your name using 2 to 80 characters.",
    phone: "Enter a 10-digit Indian mobile number, with or without +91.",
    enquirerType: "Select who is enquiring.",
    ageGroup: "Select an age group.",
    groupSize: "Enter a whole number from 1 to 1000.",
    message: "Keep your message to 500 characters or fewer.",
    consent: "Please agree to be contacted about this enquiry.",
    turnstile: "Please complete the human verification check above.",
    general: "Check this field and try again."
  },
  privacy: {
    heading: "Privacy",
    draft: true,
    paragraphs: [
      "The enquiry form asks for your name, mobile number and details about the camp or school trip you are interested in.",
      "When you continue on WhatsApp, your enquiry details are included in a message. You choose whether to send it in WhatsApp.",
      "If you agree, Leaders Eco Tours may contact you about your enquiry."
    ]
  }
} as const;


