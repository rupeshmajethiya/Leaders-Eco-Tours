import type { PageBlock } from "@/lib/admin/page-blocks";

export type DefaultCmsPage = {
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  blocks: PageBlock[];
};

/**
 * Approved fallback content for Special Programmes, About Us, and Volunteer with Us.
 * Used when no published CMS row exists in `public.pages` yet, so pages render immediately
 * and remain fully editable in Admin -> Pages once created/published.
 * Contains zero invented prices, dates, destinations, testimonials, or unconfirmed claims.
 */
export const DEFAULT_CMS_PAGES: Record<string, DefaultCmsPage> = {
  "school-trips-educational-tours": {
    slug: "school-trips-educational-tours",
    title: "School Trips & Educational Tours",
    seoTitle: "School Trips & Educational Tours | Leaders Eco Tours",
    seoDescription:
      "Educational tours, school excursions, nature and wildlife experiences, adventure-based learning, historical and cultural visits, and school camps.",
    blocks: [
      {
        id: "school-intro-h",
        type: "heading",
        level: "h2",
        text: "Learning Beyond the Classroom",
        subtitle:
          "Structured educational tours and outdoor camps designed for schools seeking safe, engaging, and meaningful student experiences."
      },
      {
        id: "school-intro-t",
        type: "text",
        body: "With more than 20 years of experience organising camps, educational trips, and nature programmes across India, Leaders Eco Tours works with schools to turn real-world environments into active classrooms.\n\nEach programme balances guided exploration, curiosity, teamwork, and personal growth so students return more confident, observant, and responsible."
      },
      {
        id: "school-activities",
        type: "cards",
        heading: "Activities & Experiences Offered",
        subtitle: "Programmes can be tailored around your school's age group and learning goals.",
        columns: "3",
        items: [
          {
            title: "Educational Tours & Excursions",
            text: "Guided journeys that connect classroom topics with real-world geography, ecology, and community life."
          },
          {
            title: "Nature & Wildlife Experiences",
            text: "Nature walks, observation sessions, and outdoor activities that foster respect for ecosystems and wildlife."
          },
          {
            title: "Adventure-Based Learning",
            text: "Age-appropriate outdoor challenges and treks that encourage resilience, focus, and mutual support."
          },
          {
            title: "Historical & Cultural Visits",
            text: "Visits to heritage and cultural sites that deepen students' appreciation of history and local traditions."
          },
          {
            title: "School Camps",
            text: "Structured residential camp routines combining group activities, shared meals, reflection, and outdoor living."
          },
          {
            title: "Personality Development",
            text: "Group games, discussions, and daily responsibilities designed to build independence and self-expression."
          }
        ]
      },
      {
        id: "school-benefits",
        type: "cards",
        heading: "Benefits & Learning Outcomes",
        subtitle: "",
        columns: "2",
        items: [
          {
            title: "Independent Thinking & Confidence",
            text: "Stepping outside familiar routines helps students manage themselves, try new activities, and build self-belief."
          },
          {
            title: "Teamwork & Communication",
            text: "Group activities encourage active listening, cooperation, empathy, and respect for peers."
          },
          {
            title: "Environmental Awareness",
            text: "Direct contact with nature builds practical awareness of conservation, sustainability, and responsible travel."
          },
          {
            title: "Experiential Understanding",
            text: "Seeing history, nature, and geography firsthand strengthens curiosity and long-term retention."
          }
        ]
      },
      {
        id: "school-groups",
        type: "heading",
        level: "h2",
        text: "Suitable Participant Groups",
        subtitle: "Primary, middle, and secondary school groups, student clubs, and academic batches."
      },
      {
        id: "school-cta",
        type: "cta",
        heading: "Plan a school trip or educational tour",
        text: "Share your preferred age group, group size, and timeline. Our team will work with you to shape a suitable programme.",
        buttonLabel: "Enquire Now",
        buttonHref: "/#enquire-form"
      }
    ]
  },

  "corporate-programmes": {
    slug: "corporate-programmes",
    title: "Corporate Programmes",
    seoTitle: "Corporate Programmes | Leaders Eco Tours",
    seoDescription:
      "Corporate outings, employee engagement, team bonding, outdoor experiences, adventure activities, and group challenges.",
    blocks: [
      {
        id: "corp-intro-h",
        type: "heading",
        level: "h2",
        text: "Outdoor Experiences That Bring Teams Together",
        subtitle:
          "Refresh, reconnect, and energise your workplace team through well-paced outdoor outings and group challenges."
      },
      {
        id: "corp-intro-t",
        type: "text",
        body: "Stepping away from screens and meeting rooms creates space for genuine conversations and stronger working relationships. Leaders Eco Tours organises outdoor corporate programmes designed around participation, camaraderie, and shared experience.\n\nActivities are paced so colleagues across roles and comfort levels can participate comfortably and meaningfully."
      },
      {
        id: "corp-activities",
        type: "cards",
        heading: "Activities & Experiences Offered",
        subtitle: "Select a relaxed outdoor retreat or a more active, challenge-oriented team day.",
        columns: "3",
        items: [
          {
            title: "Corporate Outings",
            text: "Well-organised nature getaways designed to give teams a refreshing break from everyday work routines."
          },
          {
            title: "Employee Engagement",
            text: "Interactive sessions and shared outdoor experiences that boost morale, energy, and workplace belonging."
          },
          {
            title: "Team Bonding",
            text: "Collaborative group formats that help colleagues build trust across departments and project teams."
          },
          {
            title: "Outdoor Experiences",
            text: "Guided time in natural surroundings that encourages mindfulness, informal connection, and reset."
          },
          {
            title: "Adventure Activities",
            text: "Inclusive, guided adventure tasks tailored to participant comfort levels and group energy."
          },
          {
            title: "Group Challenges",
            text: "Structured team activities focused on coordination, planning, adaptability, and shared wins."
          }
        ]
      },
      {
        id: "corp-benefits",
        type: "cards",
        heading: "Benefits & Outcomes",
        subtitle: "",
        columns: "2",
        items: [
          {
            title: "Stronger Working Relationships",
            text: "Shared outdoor experiences help break down silos and build rapport between teammates."
          },
          {
            title: "Clearer Communication",
            text: "Group challenges highlight listening, feedback, and collaboration outside regular office roles."
          },
          {
            title: "Renewed Energy & Morale",
            text: "A well-structured outdoor break helps teams return refreshed and motivated."
          },
          {
            title: "Practical Collaboration",
            text: "Teams practise planning together, adapting to changing situations, and supporting one another."
          }
        ]
      },
      {
        id: "corp-groups",
        type: "heading",
        level: "h2",
        text: "Suitable Participant Groups",
        subtitle: "Startups, growing businesses, corporate departments, project teams, and annual offsites."
      },
      {
        id: "corp-cta",
        type: "cta",
        heading: "Plan your next corporate programme",
        text: "Tell us your team size, preferred timing, and objectives, and we will help you design the right outing.",
        buttonLabel: "Enquire Now",
        buttonHref: "/#enquire-form"
      }
    ]
  },

  "leadership-team-building": {
    slug: "leadership-team-building",
    title: "Leadership & Team Building Programmes",
    seoTitle: "Leadership & Team Building Programmes | Leaders Eco Tours",
    seoDescription:
      "Leadership development, teamwork, communication, problem-solving, decision-making, confidence building, and outdoor challenges.",
    blocks: [
      {
        id: "lead-intro-h",
        type: "heading",
        level: "h2",
        text: "Building Capable Leaders & Cohesive Teams",
        subtitle:
          "Experiential outdoor learning focused on initiative, communication, sound judgement, and collective responsibility."
      },
      {
        id: "lead-intro-t",
        type: "text",
        body: "Leadership and teamwork are learned best through action and reflection. Our programmes place participants in engaging outdoor scenarios where communication, collaboration, and thoughtful decision-making directly shape the outcome.\n\nEach activity is followed by practical reflection so lessons transfer clearly back to school, college, or workplace settings."
      },
      {
        id: "lead-activities",
        type: "cards",
        heading: "Core Focus Areas & Activities",
        subtitle: "Experiential modules adapted to the maturity and goals of your group.",
        columns: "3",
        items: [
          {
            title: "Leadership Development",
            text: "Rotating responsibilities and group tasks that encourage initiative, accountability, and calm guidance."
          },
          {
            title: "Teamwork",
            text: "Cooperative outdoor exercises showing how individual strengths combine to achieve shared goals."
          },
          {
            title: "Communication",
            text: "Structured activities that sharpen clear expression, active listening, and constructive feedback."
          },
          {
            title: "Problem-Solving",
            text: "Practical scenarios that invite creative thinking, resourcefulness, and step-by-step planning."
          },
          {
            title: "Decision-Making",
            text: "Time-aware group challenges that help participants weigh options and commit to thoughtful choices."
          },
          {
            title: "Confidence Building & Outdoor Challenges",
            text: "Guided challenges that stretch comfort zones safely and reinforce self-belief and mutual trust."
          }
        ]
      },
      {
        id: "lead-benefits",
        type: "cards",
        heading: "Benefits & Learning Outcomes",
        subtitle: "",
        columns: "2",
        items: [
          {
            title: "Ownership & Responsibility",
            text: "Participants learn to step up, follow through on commitments, and support their peers."
          },
          {
            title: "Resilience Under Pressure",
            text: "Outdoor tasks foster composure, adaptability, and positive problem-solving when plans shift."
          },
          {
            title: "Stronger Group Alignment",
            text: "Clear roles, shared goals, and open communication strengthen how teams work together."
          },
          {
            title: "Lasting Self-Confidence",
            text: "Completing meaningful challenges builds confidence that carries into academics, careers, and daily life."
          }
        ]
      },
      {
        id: "lead-groups",
        type: "heading",
        level: "h2",
        text: "Suitable Participant Groups",
        subtitle: "Student councils, senior school and college groups, youth organisations, and workplace teams."
      },
      {
        id: "lead-cta",
        type: "cta",
        heading: "Enquire about a leadership or team building programme",
        text: "Reach out with your group profile and goals so we can recommend the right format.",
        buttonLabel: "Enquire Now",
        buttonHref: "/#enquire-form"
      }
    ]
  },

  "about-us": {
    slug: "about-us",
    title: "About Us",
    seoTitle: "About Us | Leaders Eco Tours",
    seoDescription:
      "Leaders Eco Tours organises camps, educational trips, and nature programmes across India with more than 20 years of experience.",
    blocks: [
      {
        id: "about-intro-h",
        type: "heading",
        level: "h2",
        text: "Explore. Experience. Learn. Lead.",
        subtitle:
          "More than 20 years of organising camps, educational trips, and nature programmes across India."
      },
      {
        id: "about-intro-t",
        type: "text",
        body: "At Leaders Eco Tours, we believe that the greatest lessons in life are often learned beyond the classroom.\n\nFor more than 20 years, we have organised camps, educational journeys, and nature programmes across India for children, teenagers, college students, and school groups. Every programme is built around outdoor learning, teamwork, curiosity, and personal growth."
      },
      {
        id: "about-what-we-do",
        type: "cards",
        heading: "What We Organise",
        subtitle: "",
        columns: "3",
        items: [
          {
            title: "Summer Camps",
            text: "Structured seasonal camps designed to build confidence, friendships, independence, and outdoor skills."
          },
          {
            title: "Educational Trips & Tours",
            text: "Guided journeys that connect nature, wildlife, history, and culture with active student learning."
          },
          {
            title: "Leadership & Group Programmes",
            text: "Team-based outdoor programmes focused on communication, responsibility, and collaborative growth."
          }
        ]
      },
      {
        id: "about-cta",
        type: "cta",
        heading: "Ready to plan an outdoor journey?",
        text: "Get in touch with our team to explore upcoming camps or discuss a programme for your group.",
        buttonLabel: "Enquire Now",
        buttonHref: "/#enquire-form"
      }
    ]
  },

  "volunteer-with-us": {
    slug: "volunteer-with-us",
    title: "Volunteer with Us",
    seoTitle: "Volunteer with Us | Leaders Eco Tours",
    seoDescription:
      "Join Leaders Eco Tours as a volunteer and support camps, educational tours, adventure activities, and outdoor learning experiences.",
    blocks: [
      {
        id: "vol-intro-h",
        type: "heading",
        level: "h2",
        text: "Be Part of Meaningful Outdoor Learning",
        subtitle:
          "Support camps, educational tours, and nature programmes while building leadership, teamwork, and facilitation experience."
      },
      {
        id: "vol-intro-t",
        type: "text",
        body: "Volunteers play an important role in creating welcoming, well-organised, and memorable outdoor experiences for participants. Working alongside experienced instructors and group leaders, you will help support activities, guide young participants, and contribute to a positive camp environment."
      },
      {
        id: "vol-opps",
        type: "cards",
        heading: "Volunteering Opportunities",
        subtitle: "Indicate your preferred areas in the application form below.",
        columns: "3",
        items: [
          {
            title: "Summer Camps",
            text: "Assist with daily camp routines, group activities, logistics, and participant support."
          },
          {
            title: "School Trips",
            text: "Support teachers and trip leaders in keeping student groups engaged, organised, and cared for."
          },
          {
            title: "Adventure Activities",
            text: "Help set up activity zones, encourage participants, and follow instructor safety directions."
          },
          {
            title: "Nature & Wildlife Programmes",
            text: "Assist during nature walks, outdoor observation sessions, and environmental learning activities."
          },
          {
            title: "Educational & Leadership Programmes",
            text: "Support interactive group challenges, workshops, and team-building sessions."
          }
        ]
      },
      {
        id: "vol-who",
        type: "heading",
        level: "h2",
        text: "Who Can Apply",
        subtitle:
          "Enthusiastic, responsible individuals who enjoy working with people and spending time outdoors. Minimum application age is 16 years. Applicants aged 16–17 require mandatory parental or guardian consent. Specific eligibility criteria remain editable by our team as programmes evolve."
      },
      {
        id: "vol-resp",
        type: "cards",
        heading: "Responsibilities & Expectations",
        subtitle: "",
        columns: "2",
        items: [
          {
            title: "Responsibility & Punctuality",
            text: "Arrive on time, follow schedules, and stay dependable throughout the programme."
          },
          {
            title: "Teamwork & Communication",
            text: "Collaborate openly with fellow volunteers, instructors, and group leaders."
          },
          {
            title: "Supporting Instructors & Leaders",
            text: "Follow directions from programme leads and assist calmly during activities and transitions."
          },
          {
            title: "Safety & Participant Care",
            text: "Follow all safety instructions closely and help ensure every participant has a positive, respectful experience."
          }
        ]
      }
    ]
  }
};
