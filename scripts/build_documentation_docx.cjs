const fs = require('fs');
const path = require('path');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  HeadingLevel,
  Header,
  Footer,
  PageNumber,
  BorderStyle,
  ShadingType,
  ImageRun
} = require('docx');

// Load Database Metadata
const dbMetadata = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'db_metadata.json'), 'utf8'));

// Palette Constants
const COLOR_PRIMARY = '0F172A';   // Dark Slate/Navy
const COLOR_SECONDARY = '1E3A8A'; // Deep Blue
const COLOR_ACCENT = '0284C7';    // Sky / Cyan
const COLOR_TEXT = '1E293B';      // Slate 800
const COLOR_MUTED = '64748B';     // Slate 500
const COLOR_LIGHT_BG = 'F8FAFC';  // Slate 50
const COLOR_BORDER = 'CBD5E1';    // Slate 300
const COLOR_TABLE_HDR = '0F172A'; // Header row background
const COLOR_ROW_ALT = 'F1F5F9';   // Alternating row background
const COLOR_SUCCESS = '059669';   // Emerald
const COLOR_PURPLE = '7C3AED';    // Violet

// Helper: Paragraph creation
function p(text = '', opts = {}) {
  const runs = Array.isArray(text) ? text : [new TextRun({ text, font: 'Calibri', size: opts.size || 21, color: opts.color || COLOR_TEXT, bold: !!opts.bold, italics: !!opts.italics })];
  return new Paragraph({
    alignment: opts.align || AlignmentType.LEFT,
    spacing: { before: opts.before || 60, after: opts.after || 60, line: opts.line || 276 },
    children: runs
  });
}

// Helper: Headings
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 280, after: 120 },
    keepWithNext: true,
    children: [
      new TextRun({ text, font: 'Calibri', size: 34, bold: true, color: COLOR_PRIMARY })
    ]
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 200, after: 80 },
    keepWithNext: true,
    children: [
      new TextRun({ text, font: 'Calibri', size: 26, bold: true, color: COLOR_SECONDARY })
    ]
  });
}

function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 140, after: 60 },
    keepWithNext: true,
    children: [
      new TextRun({ text, font: 'Calibri', size: 22, bold: true, color: COLOR_ACCENT })
    ]
  });
}

// Helper: Bullet list item
function bullet(prefix, text, level = 0) {
  return new Paragraph({
    bullet: { level },
    spacing: { before: 40, after: 40 },
    children: [
      new TextRun({ text: prefix ? `${prefix}: ` : '', bold: !!prefix, font: 'Calibri', size: 21, color: COLOR_TEXT }),
      new TextRun({ text, font: 'Calibri', size: 21, color: COLOR_TEXT })
    ]
  });
}

// Helper: Callout Box (Single cell table with thick left border)
function callout(title, bodyText, borderColor = COLOR_ACCENT, bgColor = COLOR_LIGHT_BG) {
  const borderObj = {
    top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    left: { style: BorderStyle.SINGLE, size: 24, color: borderColor },
    right: { style: BorderStyle.NONE, size: 0, color: 'auto' }
  };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            borders: borderObj,
            shading: { fill: bgColor, type: ShadingType.CLEAR },
            margins: { top: 120, bottom: 120, left: 160, right: 140 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 40 },
                children: [new TextRun({ text: title, bold: true, font: 'Calibri', size: 22, color: borderColor })]
              }),
              new Paragraph({
                spacing: { before: 0, after: 0, line: 260 },
                children: [new TextRun({ text: bodyText, font: 'Calibri', size: 20, color: COLOR_TEXT })]
              })
            ]
          })
        ]
      })
    ]
  });
}

// Helper: Styled Table
function createTable(headers, rows, colWidthPercents = null) {
  const tableRows = [];

  // Header Row
  const headerCells = headers.map((hText, idx) => {
    const widthOpt = colWidthPercents && colWidthPercents[idx] ? { size: colWidthPercents[idx], type: WidthType.PERCENTAGE } : undefined;
    return new TableCell({
      width: widthOpt,
      shading: { fill: COLOR_TABLE_HDR, type: ShadingType.CLEAR },
      margins: { top: 100, bottom: 100, left: 100, right: 100 },
      children: [
        new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [new TextRun({ text: hText, bold: true, color: 'FFFFFF', font: 'Calibri', size: 19 })]
        })
      ]
    });
  });
  tableRows.push(new TableRow({ children: headerCells, tableHeader: true }));

  // Data Rows
  rows.forEach((row, rIdx) => {
    const isAlt = rIdx % 2 === 1;
    const cells = row.map((cText, idx) => {
      const widthOpt = colWidthPercents && colWidthPercents[idx] ? { size: colWidthPercents[idx], type: WidthType.PERCENTAGE } : undefined;
      return new TableCell({
        width: widthOpt,
        shading: { fill: isAlt ? COLOR_ROW_ALT : 'FFFFFF', type: ShadingType.CLEAR },
        margins: { top: 80, bottom: 80, left: 100, right: 100 },
        children: [
          new Paragraph({
            spacing: { before: 0, after: 0 },
            children: [new TextRun({ text: String(cText || ''), color: COLOR_TEXT, font: 'Calibri', size: 18 })]
          })
        ]
      });
    });
    tableRows.push(new TableRow({ children: cells }));
  });

  const border = { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
    rows: tableRows
  });
}

// Helper: Image embedder
function embedImage(imgPath, width, height, captionText) {
  if (!fs.existsSync(imgPath)) {
    return [
      p(`[Image file not found at ${imgPath}]`, { italics: true, color: COLOR_MUTED })
    ];
  }
  const imgBuffer = fs.readFileSync(imgPath);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 60 },
      children: [
        new ImageRun({
          data: imgBuffer,
          transformation: { width, height }
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 160 },
      children: [
        new TextRun({ text: `Figure: ${captionText}`, italics: true, font: 'Calibri', size: 18, color: COLOR_MUTED })
      ]
    })
  ];
}

console.log('Building document sections...');

const docChildren = [];

// ==========================================
// COVER PAGE / TITLE
// ==========================================
docChildren.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 300, after: 100 },
    children: [
      new TextRun({ text: 'PODAR PATHWAYS', bold: true, font: 'Calibri', size: 48, color: COLOR_PRIMARY })
    ]
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 200 },
    children: [
      new TextRun({ text: 'CAREER OPERATING SYSTEM', bold: true, font: 'Calibri', size: 28, color: COLOR_ACCENT })
    ]
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 300 },
    children: [
      new TextRun({ text: 'Comprehensive Website Architecture & Technical Specification Document', font: 'Calibri', size: 24, italics: true, color: COLOR_MUTED })
    ]
  })
);

// Brand Logo on Cover if available
const brandLogoPath = path.resolve('public/images/brand/pathways-logo.jpeg');
if (fs.existsSync(brandLogoPath)) {
  docChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: 200 },
      children: [
        new ImageRun({
          data: fs.readFileSync(brandLogoPath),
          transformation: { width: 140, height: 140 }
        })
      ]
    })
  );
}

// Metadata Card on Cover
docChildren.push(
  createTable(
    ['Document Attribute', 'Specification / Value'],
    [
      ['System Name', 'Podar Pathways - Career Operating System (COS)'],
      ['Target Institution', 'Podar College - Career, Training & Placement Cell'],
      ['Frontend Technology', 'React 19, Vite 8, Lucide React, Custom Responsive CSS Engine'],
      ['Backend Technology', 'PHP 8.2 / Laravel 12 REST API, Apache / PHP Built-in Server'],
      ['Database Engine', 'MariaDB 10.4+ / MySQL 5.7+ (InnoDB, utf8mb4_unicode_ci, 20 Tables)'],
      ['Authentication Model', 'Dual Protocol: Student Mobile Roster OTP + Admin Email 2FA (Bcrypt / Sessions)'],
      ['Document Version', 'Release 2.4.0 (Production Verified Architecture)'],
      ['Publication Date', 'November 2026'],
      ['Target Audience', 'Full-Stack Developers, DevOps Engineers, and AI Coding Agents']
    ],
    [35, 65]
  ),
  p('', { after: 200 })
);

// Callout: Document Purpose
docChildren.push(
  callout(
    'IMPORTANT NOTICE - SYSTEM ARCHITECTURE SPECIFICATION',
    'This document provides the complete, authoritative architectural blueprint and functional specification for the entire Podar Pathways web platform. All sections, routes, components, database schemas, APIs, and workflows are detailed in editable text format. Developers and AI coding agents should consult this specification as the single source of truth when enhancing, debugging, or restructuring the application.',
    COLOR_SECONDARY
  ),
  p('', { after: 200 })
);

// ==========================================
// SECTION 1: EXECUTIVE SUMMARY & SYSTEM OVERVIEW
// ==========================================
docChildren.push(
  h1('1. Executive Summary & System Overview'),
  p('Podar Pathways is an enterprise-grade Career Operating System designed specifically for college students and institutional placement administrators. The platform centralizes student employability scoring, industry course tracking, placement drives, internship listings, social project showcases, and verified academic credentials into a unified, responsive single-page application (SPA).'),
  h2('1.1 Strategic Objectives'),
  bullet('Student Career Readiness', 'Calculate and track the proprietary P-CARE Employability Score (85/100 readiness engine) across 4 core pillars: Technical Skills, Communication, Project Portfolio, and Certifications.'),
  bullet('Centralized Opportunities Hub', 'Aggregate hackathons, competitions, industry internships, and campus recruitment drives with real-time tracking.'),
  bullet('Social Project Platform', 'Empower students to publish projects, upload media, receive peer feedback, bookmark repositories, and demonstrate verified skills to recruiters.'),
  bullet('Credential Verification Engine', 'Enable secure certificate upload, administrative review, tamper-proof verification badges, and public verification URLs.'),
  bullet('Administrator Executive Desk', 'Provide institutional leaders with click analytics, roster verification, student directory search, and multi-tenant content management.'),
  h2('1.2 High-Level System Architecture Diagram')
);

const archImgPath = path.resolve(__dirname, 'diagram_architecture.png');
docChildren.push(...embedImage(archImgPath, 620, 360, 'Podar Pathways Four-Tier Enterprise Architecture'));

docChildren.push(
  p('The platform operates across four primary architectural tiers:'),
  bullet('Client Tier', 'A React 19 Single Page Application bundled via Vite 8. Provides lightning-fast client-side routing, optimistic UI updates, responsive mobile drawers, and synchronized localStorage session state.'),
  bullet('Gateway Tier', 'A lightweight PHP proxy router (`router.php`) running on Port 5000. It serves pre-built static assets from `dist/` and seamlessly rewrites or forwards `/api/*` requests to the Laravel backend on Port 8000.'),
  bullet('Application Tier', 'A robust Laravel 12 RESTful API running on PHP 8.2. Implements role-based access control via `PodarAuthMiddleware`, controllers for all business logic, and transactional Eloquent ORM operations.'),
  bullet('Data Tier', 'MariaDB 10.4 relational database containing 20 normalized tables with foreign key cascades, unique indexes, and audit timestamps.')
);

// ==========================================
// SECTION 2: WEBSITE SITEMAP & FLOWCHARTS
// ==========================================
docChildren.push(
  h1('2. Website Sitemap & Navigation Architecture'),
  p('The application architecture enforces strict role separation between Public visitors, authenticated Students, and privileged Administrators. Below is the master sitemap diagram illustrating all navigation paths, gateways, and destinations.'),
  h2('2.1 Master Website Flowchart')
);

const flowImgPath = path.resolve(__dirname, 'diagram_website_flowchart.png');
docChildren.push(...embedImage(flowImgPath, 620, 385, 'Master Website Navigation Flowchart & Access Roles'));

docChildren.push(
  h2('2.2 Complete Sitemap Matrix'),
  p('The following table defines every public and private URL, its active route identifier, authorized user roles, and core purpose:'),
  createTable(
    ['URL / Route Path', 'Internal Page ID', 'Role Required', 'Parent Section', 'Page Purpose & Description'],
    [
      ['/', 'home', 'Public / Any', 'Public Portal', 'Institutional landing page with hero banner, campus stats, featured pathways, and partner logos.'],
      ['/about', 'about', 'Public / Any', 'Public Portal', 'About Podar Pathways, mission, vision, leadership team, and placement cell history.'],
      ['/why-us', 'why-us', 'Public / Any', 'Public Portal', 'Key differentiators, student support ecosystem, and career outcomes.'],
      ['/contact', 'contact', 'Public / Any', 'Public Portal', 'Official contact information, placement desk location, and inquiry submission form.'],
      ['/privacy-policy', 'privacy', 'Public / Any', 'Public Portal', 'Data privacy standards, DPDP student compliance, and cookie policy.'],
      ['/developer-credits', 'developer-credits', 'Public / Any', 'Public Portal', 'Engineering team credits, contributors, supervisor details, and software stack.'],
      ['/login', 'login', 'Public / Any', 'Auth Gateway', 'Multi-role authentication portal: Student mobile login, Admin email 2FA login, and password reset.'],
      ['/signup', 'signup', 'Public / Any', 'Auth Gateway', 'Student registration portal with college roster mobile verification and OTP dispatch.'],
      ['/certificates/verify/:num', 'public-verify', 'Public / Any', 'Verification Hub', 'Public tamper-proof certificate authenticity verification with issuing metadata.'],
      ['/students/:id/public-certificates', 'public-student', 'Public / Any', 'Portfolio Hub', 'Public showcase of student credentials and verified accomplishments.'],
      ['#dashboard', 'dashboard', 'Student', 'Student Workspace', 'Main dashboard: P-CARE readiness gauge (85%), metric counters, enrolled courses, next milestone.'],
      ['#passport', 'passport', 'Student', 'Student Workspace', 'Digital Career Passport (verifiable academic & skill history) - Marked Coming Soon.'],
      ['#roadmap', 'roadmap', 'Student', 'Student Workspace', 'Personalized Learning Roadmap with semester milestones - Marked Coming Soon.'],
      ['#score', 'score', 'Student', 'Student Workspace', 'Detailed P-CARE Score breakdown across Technical, Soft Skills, Projects, and Certifications.'],
      ['#resume', 'resume', 'Student', 'Student Workspace', 'Interactive Resume Builder with ATS scoring - Marked Coming Soon.'],
      ['#coach', 'coach', 'Student', 'Student Workspace', 'AI Career Advisory & Interview Coach - Marked Coming Soon.'],
      ['#courses', 'courses', 'Student', 'Explore Portal', 'Curated industry courses and university academic syllabus with external enrollment tracking.'],
      ['#opportunities', 'opportunities', 'Student', 'Explore Portal', 'Hackathons, coding challenges, workshops, and innovation grants directory.'],
      ['#internships', 'internships', 'Student', 'Explore Portal', 'Verified industry internships directory with stipend, mode, and application tracking.'],
      ['#placements', 'placements', 'Student', 'Explore Portal', 'Campus recruitment drives, hiring partner eligibility, packages, and drive scheduling.'],
      ['#projects', 'projects', 'Student', 'Portfolio Hub', 'Student project social platform: Upload media, photo filters, likes, bookmarks, threaded comments.'],
      ['#certificates', 'certificates', 'Student', 'Portfolio Hub', 'Student certificate repository, upload modal, verification status, and shareable link.'],
      ['#profile', 'profile', 'Student', 'Account Settings', 'Student profile editor, cover photo upload, avatar upload, technical skills pills, and password modal.'],
      ['#dashboard', 'dashboard', 'Admin', 'Admin Console', 'Executive overview: Total students, active drives, total course clicks, click feed, approvals queue.'],
      ['#students', 'students', 'Admin', 'Admin Console', 'Student Directory: Upload college roster Excel spreadsheet, manage registered student accounts.'],
      ['#admin-student:{id}', 'admin-student', 'Admin', 'Admin Console', 'Deep-dive individual student profile editor, score manager, and enrollment viewer.'],
      ['#courses', 'courses', 'Admin', 'Admin Console', 'Course Management Desk: Create, edit, delete programs; monitor student click engagement logs.'],
      ['#certificates', 'certificates', 'Admin', 'Admin Console', 'Certificate Verification Desk: Review submitted certificates, verify or reject with feedback.'],
      ['#projects', 'projects', 'Admin', 'Admin Console', 'Project Moderation Desk: Audit user-reported posts, dismiss reports, or delete violating projects.'],
      ['#opportunities', 'opportunities', 'Admin', 'Admin Console', 'Opportunities Desk: Create and manage hackathons, competitions, and workshops.'],
      ['#internships', 'internships', 'Admin', 'Admin Console', 'Internship Management Desk: Post and manage internship drives and applicant links.'],
      ['#placements', 'placements', 'Admin', 'Admin Console', 'Placement Drives Desk: Schedule campus placement drives, CTC packages, and eligibility rules.'],
      ['#admins', 'admins', 'Admin', 'Admin Console', 'Administrator Directory: Manage administrator accounts, assign departments, and track access.'],
      ['#admin-profile', 'admin-profile', 'Admin', 'Admin Console', 'Admin photo compression & upload, department title, role, and personal settings.'],
      ['#startup-page', 'startup-page', 'Admin', 'Admin Console', 'System Startup Configuration: Toggle default landing page (Public Site vs Direct Login).']
    ],
    [20, 15, 12, 15, 38]
  )
);

// ==========================================
// SECTION 3: DETAILED PAGE-BY-PAGE DOCUMENTATION
// ==========================================
docChildren.push(
  h1('3. Detailed Page-by-Page Documentation'),
  p('This section provides exhaustive, page-by-page documentation for every screen in the system, covering layout, interactive elements, forms, buttons, validation, and underlying source files.')
);

// 3.1 Public Portal Pages
docChildren.push(
  h2('3.1 Public Portal Pages (Guest / All Users)'),
  h3('3.1.1 Public Landing Page (Home - URL: `/`)'),
  p('Primary marketing and informational landing page designed to welcome students, corporate recruiters, and visitors.'),
  bullet('Source Files', '`src/PublicSite.jsx`, `src/publicSiteContent.js`, `src/public-site.css`'),
  bullet('Page Layout', 'Top navigation bar with brand logo, nav links, Login/Sign Up buttons; Hero section; Stat counter bar; 4-Card Feature Matrix; Pathways Curriculum Preview; Recruiter Logo Carousel; Testimonials; Institutional Footer.'),
  bullet('Interactive Buttons', '“Explore Pathways” (smooth scroll to programs); “Student Portal Login” (navigates to `/login`); “Register Now” (navigates to `/signup`).'),
  bullet('Campus Stats Banner', 'Renders live counters: 1,200+ Enrolled Students, 94% Placement Success Rate, 85+ Corporate Hiring Partners, ₹6.8 LPA Average Package.'),
  bullet('Recruiters Carousel', 'Displays marquee of top recruiters: Infosys, TCS, Wipro, Capgemini, Cognizant, Tech Mahindra.'),

  h3('3.1.2 About Podar Pathways (URL: `/about`)'),
  p('Details the history, mission, leadership, and placement cell infrastructure of Podar College.'),
  bullet('Sections', 'Institutional Heritage, Placement Cell Mission & Vision, Core Leadership Message, Infrastructure & Training Labs.'),
  bullet('Buttons & Links', '“Download Placement Brochure”, “Contact Placement Officers”.'),

  h3('3.1.3 Why Podar Pathways (URL: `/why-us`)'),
  p('Highlights unique competitive advantages for students choosing Podar College programs.'),
  bullet('Sections', 'Industry-Aligned Curriculum, 360-Degree Skill Assessments, Mock Interview Panels, Real-World Project Portfolio.'),

  h3('3.1.4 Contact Placement Cell (URL: `/contact`)'),
  p('Enables prospective recruiters, parents, and students to reach out directly to the placement division.'),
  bullet('Contact Form Fields', 'Full Name (text, required), Email Address (email, required), Mobile Number (10 digits), Inquiry Category (dropdown: Recruitment, Admissions, Verification, General), Message (textarea, required).'),
  bullet('Form Actions', '“Send Message” button with client-side validation and feedback toast.'),

  h3('3.1.5 Developer Credits (URL: `/developer-credits`)'),
  bullet('Source Files', '`src/developerCredits.js`, `src/PublicSite.jsx`'),
  bullet('Content', 'Full showcase of student software engineering leads, UI/UX designers, backend architects, and project supervisors with photos, roles, and LinkedIn links.')
);

// 3.2 Authentication Pages
docChildren.push(
  h2('3.2 Authentication & Security Gateway (URL: `/login`, `/signup`)'),
  p('Unified authentication portal with role auto-detection, phone/email validation, and multi-factor authentication.'),
  bullet('Source Files', '`src/Auth.jsx`, `src/formValidation.js`, `backend/app/Http/Controllers/Api/AuthController.php`'),
  h3('3.2.1 Student Login Mode'),
  bullet('Input Fields', '10-Digit Mobile Number (numeric, required); Password (min 6 characters, masked with visibility eye toggle).'),
  bullet('Actions & Controls', '“Remember Me” checkbox; “Forgot Password?” link; “Sign In to Workspace” submit button; “New Student? Register” toggle.'),
  bullet('API Endpoint', '`POST /api/auth/student/login` -> returns session token and student profile object.'),

  h3('3.2.2 Student Signup & Roster Verification Mode'),
  bullet('College Roster Gate', 'Only students pre-registered in the college roster spreadsheet can register. The system validates that the entered Name and Mobile Number match an approved roster row.'),
  bullet('Step 1 Fields', 'Student Full Name; 10-Digit Mobile Number; Academic Course (BCA, MCA, BBA, MBA).'),
  bullet('Step 1 Action', '“Verify Roster & Send OTP” -> calls `POST /api/auth/student/send-otp`.'),
  bullet('Step 2 Fields', '6-Digit Numeric OTP input (10-minute validity window; fast bypass `123456` enabled in local development mode).'),
  bullet('Step 3 Fields', 'Password and Confirm Password creation (enforces minimum 6 characters).'),
  bullet('Step 3 Action', '“Complete Registration” -> calls `POST /api/auth/student/register`. Creates record in `students` table and auto-logs student into dashboard.'),

  h3('3.2.3 Administrator 2-Factor Authentication (2FA) Mode'),
  bullet('Step 1: Credential Check', 'Admin Email Address (e.g. `admin@podar.edu` or `jatp22316@gmail.com`) and Password (`Admin@123`). Calls `POST /api/auth/admin/login-step1`.'),
  bullet('Step 2: 2FA Email OTP Verification', 'System generates 6-digit one-time code in `email_otps` table and emails it to the administrator. The modal prompts for the 6-digit code. Calls `POST /api/auth/admin/verify-otp`.'),
  bullet('Privilege Escalation', 'On successful verification, server returns executive session token with `role: "admin"`.'),

  h3('3.2.4 Forgot Password Flow'),
  bullet('Process', 'Student enters registered email or mobile number -> `POST /api/auth/student/forgot-password/send-otp` -> Student enters received 6-digit OTP -> Student sets new password -> `POST /api/auth/student/forgot-password/reset`.')
);

// 3.3 Student Workspace Pages
docChildren.push(
  h2('3.3 Student Workspace Pages (Role: `student`)'),
  p('The student portal provides an integrated dashboard and specialized modules for skill building, portfolio creation, and job application.'),

  h3('3.3.1 Student Dashboard (`#dashboard`)'),
  bullet('Source Files', '`src/main.jsx` (Component `$g`), `src/styles.css`'),
  bullet('Career Readiness Engine Widget', 'Prominent circular progress gauge rendering overall P-CARE score (85/100). Includes 4 sub-metric progress bars: Technical Skills (82%), Communication (71%), Projects (76%), Certifications (68%). “View details” link directs to `#score`.')
);

// Screenshot of Readiness Engine if available
const readinessImgPath = path.resolve('C:/Users/Raaj/.gemini/antigravity/brain/779bec44-82f4-4fdd-a4d9-5b25b8f8ce53/.user_uploaded/media_1795005498908_36c9c36f.png');
if (fs.existsSync(readinessImgPath)) {
  docChildren.push(...embedImage(readinessImgPath, 240, 270, 'Student Dashboard - P-CARE Career Readiness Engine Widget'));
}

docChildren.push(
  bullet('Quick Action KPI Cards', '4 metric cards: Enrolled Courses count, Verified Certificates count, Uploaded Projects count, Active Opportunities count.'),
  bullet('Next Milestone Card', 'Displays nearest upcoming deadline (e.g. “Technical Mock Assessment”) with live countdown and “Prepare Now” action.'),
  bullet('Enrolled Courses Strip', 'Horizontal scroll cards of enrolled programs with progress percentages and “Continue” deep-links.'),
  bullet('Campus Bulletin Feed', 'Placement announcements and upcoming campus drive alerts.'),

  h3('3.3.2 P-CARE Score Breakdown (`#score`)'),
  bullet('Source Files', '`src/PCareScoreBreakdown.jsx`, `src/pcareScoreModel.js`'),
  bullet('Purpose', 'Provides transparent rubric and actionable recommendations to improve student employability.'),
  bullet('Breakdown Table', 'Rubric weighting: Technical Skills (40%), Soft Skills & Communication (20%), Projects & GitHub (25%), Verified Certifications (15%).'),

  h3('3.3.3 Coming Soon Workspace Modules (`#passport`, `#roadmap`, `#resume`, `#coach`)'),
  bullet('Source Files', '`src/DigitalCareerPassport.jsx`, `src/LearningRoadmap.jsx`, `src/ResumeBuilder.jsx`, `src/AICareerCoach.jsx`'),
  bullet('Status & Architecture', 'Clean, high-performance “Coming Soon” placeholder screens as requested by project maintainer. Designed with responsive badge, icon, and back-to-dashboard navigation.'),

  h3('3.3.4 Course Catalog & Academic Syllabus (`#courses`)'),
  bullet('Source Files', '`src/CourseCatalog.jsx`, `src/curatedCourses.js`, `src/academicCourses.js`, `src/courseEnrollment.js`'),
  bullet('Tabs', '1) Curated Industry Courses; 2) University Academic Curriculum.'),
  bullet('Search & Filters', 'Keyword search bar, Category filter pills (All, Foundation, Advanced, Web Dev, Cloud, AI/ML), Target Degree filter (BCA, MCA, BBA, MBA).'),
  bullet('Course Card UI', 'Badge tag, Issuer name (e.g. AWS, Google, Harvard), Course Title, Duration, External link icon, Enrollment status.'),
  bullet('Click Analytics Hook', 'When student clicks an external course link, frontend automatically fires `POST /api/programs/{id}/click` to log student engagement before opening the destination.'),

  h3('3.3.5 Opportunities, Internships & Placements (`#opportunities`, `#internships`, `#placements`)'),
  bullet('Source Files', '`src/ExploreViews.jsx` (`OpportunitiesView`, `InternshipsView`, `PlacementsView`)'),
  bullet('Common Sub-Navigation', 'ExploreSubNav component linking Opportunities, Internships, and Placements seamlessly.'),
  bullet('Opportunities View', 'Cards for hackathons, workshops, and competitions. Filters by category and deadline. Includes “Register Now” and “Details” modal.'),
  bullet('Internships View', 'Industry postings with Company Logo/Name, Mode (Remote/Onsite), Stipend Range (e.g. ₹15,000 - ₹25,000/mo), Location, and Direct Apply URL.'),
  bullet('Placements View', 'Campus recruitment drives: Participating Company, CTC Offered (e.g. ₹5.5 - ₹8.0 LPA), Eligibility Criteria (e.g. Min 65% aggregate, No active backlogs), Drive Date, Selection Process steps.'),

  h3('3.3.6 Student Projects Social Platform (`#projects`)'),
  bullet('Source Files', '`src/ProjectsPlatform.jsx`'),
  bullet('Concept', 'Instagram/LinkedIn style professional project feed where students showcase real code, architectures, and demo videos.'),
  bullet('Upload Project Composer Modal', 'Triggered by “Upload Project” button. Fields: Project Title, Description, Tech Stack tags, Live Demo URL, GitHub Repository URL, Aspect Ratio toggle (16:9, 1:1, 4:3), CSS Photo Filters (Clarendon, Juno, Lark, Moon, Gingham).'),
  bullet('Feed Features', 'Author avatar with initials/photo, Student Name, Course tag, Time-ago timestamp, Like button with optimistic heart animation, Bookmark button, Threaded comments drawer with replies, Moderation report button.')
);

// Add full platform screenshot if available
const platformImgPath = path.resolve('C:/Users/Raaj/.gemini/antigravity/brain/779bec44-82f4-4fdd-a4d9-5b25b8f8ce53/.user_uploaded/media_1793442658675_ccbcc314.png');
if (fs.existsSync(platformImgPath)) {
  docChildren.push(...embedImage(platformImgPath, 600, 335, 'Podar Pathways - Unified Platform & Social Feed View'));
}

docChildren.push(
  h3('3.3.7 Certificates Repository (`#certificates`)'),
  bullet('Source Files', '`src/main.jsx`, `backend/app/Http/Controllers/Api/CertificateController.php`'),
  bullet('Features', 'Grid of earned credentials; “Upload Certificate” modal; Live status badge (`Verified` with green checkmark or `Pending Verification` with yellow badge); “Copy Public Verification Link” button.'),

  h3('3.3.8 Student Profile & Settings (`#profile`)'),
  bullet('Source Files', '`src/ProfileSettings.jsx`, `src/student-profile.css`'),
  bullet('Interactive Banner & Avatar', 'Custom cover image and circular profile avatar with responsive tap badges on mobile and hover overlays on desktop.'),
  bullet('Profile Information Form', 'Full Name, Degree/Class (BCA, MCA, BBA, MBA, Other), Branch, Current Semester, Section, Professional Headline, Bio, Career Objective.'),
  bullet('Address & Personal Details', 'Date of Birth, Phone Number, Blood Group, House/Street, District (cascading dropdown auto-populated based on selected Indian State), State (from `src/indianStatesDistricts.js`), Pincode, Personal Email.'),
  bullet('Technical Skills Pill Manager', 'Add custom skill tags, delete tags, and toggle highlighted skills that appear on the profile overview.'),
  bullet('Security Modal', 'Change Password dialog with Current Password, New Password, and Password Confirmation validation.'),
  bullet('Preferences', 'Notification toggles (job alerts, comment alerts), Dark Theme mode toggle.')
);

// 3.4 Admin Console Pages
docChildren.push(
  h2('3.4 Executive Admin Console Pages (Role: `admin`)'),
  p('The Admin Console provides privileged institutional access to manage student rosters, monitor engagement, verify certificates, and moderate content.'),

  h3('3.4.1 Executive Dashboard (`#dashboard`)'),
  bullet('Source Files', '`src/main.jsx` (Component `m_`), `src/AdminManageViews.jsx`'),
  bullet('KPI Counters', 'Total Registered Students, Total Course Clicks, Verified Certificates, Active Drives.'),
  bullet('Live Click Engagement Feed', 'Chronological log showing which student clicked which external course, complete with phone number and exact timestamp.'),
  bullet('Quick Links', 'Instant navigation to Student Roster, Certificate Approvals, and Opportunity Desks.'),

  h3('3.4.2 Student Directory & Roster Import (`#students`)'),
  bullet('Source Files', '`src/AdminManageViews.jsx` (`AdminStudentDirectoryView`), `xlsx` package'),
  bullet('Dual-Panel Architecture', '1) College Signup Roster Panel (pre-approved students); 2) Registered Student Accounts Panel.'),
  bullet('Excel Roster Import', '“Upload Excel Roster” button parses `.xlsx` or `.csv` files directly in the browser using `xlsx.js`. Automatically matches `Student Name` and `Mobile Number` columns, validates 10-digit formats, and merges records without duplicates.'),
  bullet('Student Account Actions', 'Search accounts by name/phone; “Edit” student modal (updates course, semester, P-CARE score, contact); deep-link to `#admin-student:{id}`.'),

  h3('3.4.3 Course & Program Management Desk (`#courses`)'),
  bullet('Source Files', '`src/AdminManageViews.jsx` (`AdminCoursesView`)'),
  bullet('Features', '“Add New Program” modal (Title, Issuer, Target Course, URL, Category, Duration, Badge); Edit/Delete existing programs; Detailed Click Analytics table showing student names and phone numbers for each course.'),

  h3('3.4.4 Certificate Verification Console (`#certificates`)'),
  bullet('Source Files', '`src/AdminManageViews.jsx` (`AdminCertificatesView`)'),
  bullet('Queue Management', 'Displays all pending certificate uploads from students. Admin can view full-resolution certificate image, review issuing authority, and click “Verify Certificate” (stamps record with admin name) or “Reject Certificate”.'),

  h3('3.4.5 Project Moderation Desk (`#projects`)'),
  bullet('Source Files', '`src/ProjectsPlatform.jsx` (`AdminProjectsManagementView`)'),
  bullet('Moderation Controls', 'Displays all user-reported projects with reported reason and reporter name. Admin can “Dismiss Report” or “Delete Violating Project” (cascading deletes comments, likes, and image records from database).'),

  h3('3.4.6 Drives Desks (`#opportunities`, `#internships`, `#placements`)'),
  bullet('Source Files', '`src/AdminManageViews.jsx` (`AdminOpportunitiesView`, `AdminInternshipsView`, `AdminPlacementsView`)'),
  bullet('Functionality', 'Full administrative CRUD for Opportunities, Internships, and Placement drives with date pickers, eligibility checkboxes, and package inputs.'),

  h3('3.4.7 Administrator User Management (`#admins`)'),
  bullet('Source Files', '`src/AdminManageViews.jsx` (`AdminUserManagementView`)'),
  bullet('Features', 'Directory of administrator accounts; “Create Admin Account” modal; Role assignment (Admin, Placement Officer, Super Admin).'),

  h3('3.4.8 Admin Profile & Photo Settings (`#admin-profile`)'),
  bullet('Source Files', '`src/ProfileSettings.jsx` (`AdminProfileSettings`)'),
  bullet('Photo Compression Engine', 'HTML5 Canvas auto-compresses administrator profile photos to 320x320 JPEG before uploading, ensuring high speed and low storage usage.'),

  h3('3.4.9 Startup Page Configuration (`#startup-page`)'),
  bullet('Source Files', '`src/AdminStartupSettingsView.jsx`, `backend/app/Http/Controllers/Api/SystemController.php`'),
  bullet('Features', 'Radio toggle allowing administrators to choose whether visiting the root URL `/` displays the Public Marketing Site or redirects directly to the Login/Dashboard portal.')
);

// ==========================================
// SECTION 4: FRONTEND ARCHITECTURE & COMPONENTS
// ==========================================
docChildren.push(
  h1('4. Frontend Architecture & Component Catalog'),
  p('The frontend is built as a single-page application using React 19 and Vite 8, featuring modular components, responsive layouts, and robust client-side state.'),
  h2('4.1 Source Code Directory Structure'),
  createTable(
    ['File / Folder Path', 'Type', 'Primary Responsibility & Architectural Role'],
    [
      ['src/main.jsx', 'React Main Shell', 'App bootstrap, navigation state, sidebar drawer, topbar header, role router, and master state sync.'],
      ['src/entry.jsx', 'Vite Entry Point', 'DOM mount (`createRoot`), global CSS imports, and strict mode initialization.'],
      ['src/styles.css', 'Master CSS Engine', 'Comprehensive responsive styles, CSS variables, utility classes, animations, and modal overlays.'],
      ['src/student-profile.css', 'Component CSS', 'Mobile responsive styling for student profile, photo badges, and form grids.'],
      ['src/public-site.css', 'Public Portal CSS', 'Styling for public marketing pages, hero section, carousel, and institutional footer.'],
      ['src/Auth.jsx', 'React View', 'Multi-mode authentication portal (Student Login, Student Signup, Admin 2FA, Forgot Password).'],
      ['src/PublicSite.jsx', 'React View', 'Public marketing portal (Home, About, Why Us, Contact, Privacy, Developer Credits).'],
      ['src/PublicApplication.jsx', 'React View', 'Public certificate verification and student portfolio showcase views.'],
      ['src/CourseCatalog.jsx', 'React View', 'Curated external courses and academic university curriculum catalog with click tracking.'],
      ['src/ExploreViews.jsx', 'React Views', 'Opportunity, Internship, and Placement drive directories with cards and modals.'],
      ['src/ProjectsPlatform.jsx', 'React Platform', 'Student project social platform with feed, composer modal, likes, and comments.'],
      ['src/ProfileSettings.jsx', 'React View', 'Student profile editor, cover/avatar upload, skills editor, and Admin Profile settings.'],
      ['src/AdminManageViews.jsx', 'React Admin Views', 'Admin management desks for Courses, Directory, Certificates, Drives, and Admins.'],
      ['src/AdminStartupSettingsView.jsx', 'React View', 'Admin configuration view for default root landing page setting.'],
      ['src/PCareScoreBreakdown.jsx', 'React View', 'Detailed P-CARE employability score breakdown and rubric analysis.'],
      ['src/GlobalSearch.jsx', 'React Modal', 'Unified keyboard-driven search modal (Ctrl+K or /) indexing all pages and actions.'],
      ['src/Notifications.jsx', 'React Drawer', 'Notification bell icon, unread count badge, and slide-out notification drawer.'],
      ['src/Toast.jsx', 'React UI', 'Floating alert notifications with auto-dismiss timer and status styles.'],
      ['src/ProfileAvatar.jsx', 'React UI', 'Smart avatar component falling back to student initials if no image is uploaded.'],
      ['src/api.js', 'API Client', 'HTTP request helper with CSRF headers, error handling, and JSON serialization.'],
      ['src/pcareScoreModel.js', 'Logic Model', 'P-CARE score calculation algorithm and rubric weights.'],
      ['src/formValidation.js', 'Validation Utility', 'Phone number, email, and password format validation routines.'],
      ['src/indianStatesDistricts.js', 'Data Utility', 'Complete lookup table of all Indian States and their corresponding Districts.']
    ],
    [28, 18, 54]
  ),
  h2('4.2 Responsive Layouts & Breakpoint Specification'),
  p('The user interface is engineered to adapt gracefully across five standardized viewport tiers:'),
  createTable(
    ['Viewport Tier', 'Screen Width', 'Layout & Navigation Behavior', 'Optimizations Applied'],
    [
      ['Mobile Phone (XS/SM)', '320px - 639px', 'Sidebar completely hidden off-canvas; accessible via Hamburger menu button. Topbar compact.', 'Touch-safe tap targets (min 44px), 16px form inputs to prevent iOS zoom, single-column card grids, bottom action sheets.'],
      ['Tablet Portrait (MD)', '640px - 767px', 'Off-canvas sidebar drawer with backdrop scrim. Two-column grid layouts for stats and courses.', 'Scrollable tab bars, compact modals with max-height 90vh and internal scroll.'],
      ['Tablet Landscape / Small Laptop', '768px - 1099px', 'Drawer mode sidebar with quick toggle. Grids display in 2 or 3 columns.', 'Optimized table padding, sticky section headers, compact search bar.'],
      ['Desktop (LG)', '1100px - 1439px', 'Permanent fixed sidebar (260px width). Main content area occupies remaining width.', 'Multi-column cards (3 or 4 columns), hover camera overlays on profile banners.'],
      ['Widescreen (XL)', '1440px - 2560px+', 'Centered container with max-width 1400px to maintain ergonomic reading line length.', 'High-density metrics, expanded modal dialogs, full visual carousels.']
    ],
    [22, 16, 28, 34]
  ),
  h2('4.3 Z-Index Layering Hierarchy'),
  p('To eliminate overlay clashing and stacking conflicts, the CSS architecture enforces strict z-index tiers:'),
  bullet('Tier 0 - Base Content (`z-index: 1 - 10`)', 'Page panels, cards, charts, and background graphics.'),
  bullet('Tier 1 - Sticky Elements (`z-index: 20 - 50`)', 'Sticky navigation bars, mobile save bars, and category filter pills.'),
  bullet('Tier 2 - Dropdown Menus (`z-index: 100 - 500`)', 'Profile dropdown menu, search suggestions, and filter popups.'),
  bullet('Tier 3 - Off-Canvas Sidebar (`z-index: 999 - 1000`)', 'Mobile sidebar drawer and mobile search bar.'),
  bullet('Tier 4 - Toast Notifications (`z-index: 5000`)', 'Floating feedback toast alerts.'),
  bullet('Tier 5 - Master Modal Overlays (`z-index: 2147483000`)', 'Universal modal backdrops (`.profile-popup-layer`, `.soc-modal-backdrop`), composer modals, and image lightboxes.')
);

// ==========================================
// SECTION 5: BACKEND ARCHITECTURE & APIS
// ==========================================
docChildren.push(
  h1('5. Backend Architecture, End-to-End Mapping & Flowcharts'),
  p('The Podar Pathways backend is an enterprise-grade RESTful API tier providing high-performance request processing, dual-runtime dispatch, role-based security, atomic transaction processing, and synchronized persistence across 20 normalized relational tables in MariaDB.'),

  h2('5.1 Master Backend Flowchart & Full Architectural Mapping'),
  p('The diagram below visualizes the complete end-to-end execution flow of an HTTP request as it traverses from the React client through the gateway proxy, routing table, security middleware, API controller, business logic engines, Eloquent ORM, and down to the MariaDB database tables, before returning through the JSON response serialization pipeline:')
);

// Embed Backend Mapping Diagram
const backendMappingImgPath = path.resolve(__dirname, 'diagram_backend_mapping.png');
docChildren.push(...embedImage(backendMappingImgPath, 620, 434, 'Podar Pathways Complete Backend Request-to-Database Mapping Flowchart'));

docChildren.push(
  h2('5.2 End-to-End Request-to-Database Execution Pipeline'),
  p('Every interaction with the backend follows a strictly structured 8-stage execution pipeline:'),
  bullet('Stage 1: Client Ingestion', 'React 19 single-page application dispatches a fetch request with JSON headers, Authorization Bearer token (if authenticated), and Same-Origin session cookies.'),
  bullet('Stage 2: Server Gateway & Proxy (`router.php`)', 'PHP built-in server (Port 5000) captures `REQUEST_URI`. Non-API routes serve pre-compiled static assets from `dist/` or fallback to `dist/index.html`. All `/api/*` traffic is routed directly to the API router.'),
  bullet('Stage 3: Dual Execution Engine Dispatch', 'The architecture supports two interchangeable runtimes: 1) Laravel 12 modern framework routing via `backend/routes/api.php`; 2) Zero-dependency standalone LAMP/cPanel router via `public/api/index.php` (2,446 lines of PHP providing 100% endpoint parity).'),
  bullet('Stage 4: Security & Middleware Pipeline (`PodarAuthMiddleware`)', 'Validates incoming credentials: checks Laravel Sanctum `personal_access_tokens` table for Bearer tokens; checks HTTP-only session cookies; validates that the user status is active; enforces role constraints (`admin` vs `student`); and injects the authenticated entity into request attributes.'),
  bullet('Stage 5: Controller Action Invocation', 'Dispatches request to one of the 10 dedicated API Controllers (`AuthController`, `StudentController`, `ProgramController`, `CertificateController`, `ProjectController`, `ScheduleController`, `TestController`, `AdminController`, `NotificationController`, `SystemController`).'),
  bullet('Stage 6: Domain Services & Business Logic', 'Executes domain business operations: cryptographic password hashing via Bcrypt (cost factor 12); 6-digit OTP generation and verification; SMS gateway dispatch; Excel spreadsheet column parsing; atomic course click tracking; Canvas photo compression; and P-CARE 4-pillar score calculation.'),
  bullet('Stage 7: Eloquent ORM & Query Building', 'Instantiates one of the 21 Eloquent models (`Student`, `Admin`, `Program`, `ProgramClick`, `Certificate`, `ProjectPost`, etc.) and performs parameterized, SQL-injection-proof queries or transactions.'),
  bullet('Stage 8: MariaDB Persistence & Return Pipeline', 'Executes atomic ACID transactions against MariaDB 10.4 InnoDB tables with foreign key cascades. Wraps output in a standard JSON response envelope (`{ success: true, data: [...] }`) with appropriate HTTP status codes (200, 201, 400, 401, 403, 404, 500).'),

  h2('5.3 Complete Route-to-Controller-to-Database Mapping Matrix'),
  p('The following master mapping matrix connects every API endpoint to its handling controller, specific method, security middleware requirement, Eloquent data models, and target MariaDB database tables:'),
  createTable(
    ['API Route Path', 'HTTP Method', 'Controller & Method', 'Middleware Security', 'Associated Models', 'Target MariaDB Tables'],
    [
      ['/api/health', 'GET', 'SystemController@health', 'Public (None)', 'Setting', 'settings'],
      ['/api/settings', 'GET', 'SystemController@settings', 'Public (None)', 'Setting', 'settings'],
      ['/api/settings/start-page', 'GET', 'SystemController@startPage', 'Public (None)', 'Setting', 'settings'],
      ['/api/settings/start-page', 'PUT', 'SystemController@setStartPage', 'PodarAuth (Admin)', 'Setting', 'settings'],
      ['/api/settings/admin-phone', 'PUT', 'SystemController@updateAdminPhone', 'PodarAuth (Admin)', 'Setting', 'settings'],
      ['/api/auth/session', 'GET', 'AuthController@session', 'Session / Bearer', 'Student, Admin', 'students, admins'],
      ['/api/auth/logout', 'POST', 'AuthController@logout', 'Session / Bearer', 'PersonalAccessToken', 'personal_access_tokens'],
      ['/api/auth/student/login', 'POST', 'AuthController@studentLogin', 'Public (None)', 'Student', 'students'],
      ['/api/auth/student/send-otp', 'POST', 'AuthController@studentSendOtp', 'Public (Roster Check)', 'EmailOtp, Student', 'email_otps, students'],
      ['/api/auth/student/register', 'POST', 'AuthController@studentRegister', 'Public (OTP Validate)', 'Student, EmailOtp', 'students, email_otps'],
      ['/api/auth/student/forgot-password/send-otp', 'POST', 'AuthController@studentForgotPasswordSendOtp', 'Public (None)', 'EmailOtp, Student', 'email_otps, students'],
      ['/api/auth/student/forgot-password/reset', 'POST', 'AuthController@studentForgotPasswordReset', 'Public (OTP Validate)', 'Student, EmailOtp', 'students, email_otps'],
      ['/api/auth/admin/login-step1', 'POST', 'AuthController@adminLoginStep1', 'Public (Credentials)', 'Admin, EmailOtp', 'admins, email_otps'],
      ['/api/auth/admin/verify-otp', 'POST', 'AuthController@adminVerifyOtp', 'Public (2FA Code)', 'Admin, EmailOtp, Token', 'admins, email_otps, personal_access_tokens'],
      ['/api/students', 'GET', 'StudentController@index', 'PodarAuth (Admin)', 'Student', 'students'],
      ['/api/students', 'POST', 'StudentController@store', 'PodarAuth (Admin)', 'Student', 'students'],
      ['/api/students/{id}', 'GET', 'StudentController@show', 'PodarAuth (Session)', 'Student', 'students'],
      ['/api/students/{id}', 'PUT', 'StudentController@update', 'PodarAuth (Session)', 'Student', 'students'],
      ['/api/students/{id}', 'DELETE', 'StudentController@destroy', 'PodarAuth (Admin)', 'Student', 'students'],
      ['/api/students/import-csv', 'POST', 'StudentController@importCsv', 'PodarAuth (Admin)', 'Student', 'students'],
      ['/api/students/{id}/change-password', 'POST', 'StudentController@changePassword', 'PodarAuth (Session)', 'Student', 'students'],
      ['/api/students/{id}/certificates', 'GET', 'StudentController@certificates', 'PodarAuth (Session)', 'Certificate', 'certificates'],
      ['/api/students/{id}/test-submissions', 'GET', 'StudentController@testSubmissions', 'PodarAuth (Session)', 'TestSubmission', 'test_submissions'],
      ['/api/students/{id}/public-certificates', 'GET', 'StudentController@publicCertificates', 'Public (None)', 'Student, Certificate', 'students, certificates'],
      ['/api/programs (or /courses)', 'GET', 'ProgramController@index', 'Public (None)', 'Program', 'programs'],
      ['/api/programs', 'POST', 'ProgramController@store', 'PodarAuth (Admin)', 'Program', 'programs'],
      ['/api/programs/{id}', 'GET', 'ProgramController@show', 'Public (None)', 'Program', 'programs'],
      ['/api/programs/{id}', 'PUT', 'ProgramController@update', 'PodarAuth (Admin)', 'Program', 'programs'],
      ['/api/programs/{id}', 'DELETE', 'ProgramController@destroy', 'PodarAuth (Admin)', 'Program', 'programs'],
      ['/api/programs/{id}/click', 'POST', 'ProgramController@trackClick', 'PodarAuth (Student)', 'ProgramClick, Program', 'program_clicks, programs'],
      ['/api/programs/all-clicks', 'GET', 'ProgramController@allClicks', 'PodarAuth (Admin)', 'ProgramClick', 'program_clicks'],
      ['/api/certificates', 'GET', 'CertificateController@index', 'PodarAuth (Session)', 'Certificate', 'certificates'],
      ['/api/certificates', 'POST', 'CertificateController@store', 'PodarAuth (Student)', 'Certificate', 'certificates'],
      ['/api/certificates/{id}/verify', 'PUT', 'CertificateController@verify', 'PodarAuth (Admin)', 'Certificate', 'certificates'],
      ['/api/certificates/{id}', 'DELETE', 'CertificateController@destroy', 'PodarAuth (Session)', 'Certificate', 'certificates'],
      ['/api/certificates/verify/{num}', 'GET', 'CertificateController@publicVerify', 'Public (None)', 'Certificate', 'certificates'],
      ['/api/projects', 'GET', 'ProjectController@index', 'Public (None)', 'ProjectPost, Category', 'project_posts, project_categories'],
      ['/api/projects', 'POST', 'ProjectController@store', 'PodarAuth (Student)', 'ProjectPost, ProjectImage', 'project_posts, project_images'],
      ['/api/projects/{id}/like', 'POST', 'ProjectController@toggleLike', 'PodarAuth (Student)', 'ProjectLike, ProjectPost', 'project_likes, project_posts'],
      ['/api/projects/{id}/bookmark', 'POST', 'ProjectController@toggleBookmark', 'PodarAuth (Student)', 'ProjectBookmark', 'project_bookmarks'],
      ['/api/projects/{id}/comments', 'GET', 'ProjectController@comments', 'Public (None)', 'ProjectComment', 'project_comments'],
      ['/api/projects/{id}/comments', 'POST', 'ProjectController@storeComment', 'PodarAuth (Student)', 'ProjectComment, Post', 'project_comments, project_posts'],
      ['/api/projects/{id}/report', 'POST', 'ProjectController@report', 'PodarAuth (Student)', 'ProjectReport', 'project_reports'],
      ['/api/projects/admin/reports', 'GET', 'ProjectController@adminReports', 'PodarAuth (Admin)', 'ProjectReport', 'project_reports'],
      ['/api/projects/admin/reports/{id}', 'DELETE', 'ProjectController@destroyReport', 'PodarAuth (Admin)', 'ProjectReport', 'project_reports'],
      ['/api/schedules', 'GET', 'ScheduleController@index', 'Public (None)', 'ScheduleEvent', 'schedules'],
      ['/api/attendance/mark', 'POST', 'ScheduleController@markAttendance', 'PodarAuth (Admin)', 'Attendance', 'attendance'],
      ['/api/attendance/summary/overview', 'GET', 'ScheduleController@attendanceOverview', 'PodarAuth (Admin)', 'Attendance', 'attendance'],
      ['/api/tests', 'GET', 'TestController@index', 'PodarAuth (Session)', 'Test', 'tests'],
      ['/api/tests/{id}/submit', 'POST', 'TestController@submit', 'PodarAuth (Student)', 'TestSubmission', 'test_submissions'],
      ['/api/admins', 'GET', 'AdminController@index', 'PodarAuth (Super Admin)', 'Admin', 'admins'],
      ['/api/admins', 'POST', 'AdminController@store', 'PodarAuth (Super Admin)', 'Admin', 'admins'],
      ['/api/notifications', 'GET', 'NotificationController@index', 'PodarAuth (Session)', 'Notification', 'notifications'],
      ['/api/notifications/read-all', 'PUT', 'NotificationController@readAll', 'PodarAuth (Session)', 'Notification', 'notifications']
    ],
    [22, 10, 22, 16, 15, 15]
  ),

  h2('5.4 Dual Backend Execution Engine (Laravel 12 vs Enterprise PHP Router)'),
  p('A key architectural strength of Podar Pathways is its dual backend deployment model:'),
  bullet('Enterprise Laravel 12 API (`backend/`)', 'Built with modern PHP 8.2 and Laravel 12. Utilizes Artisan console, Sanctum token authentication, Eloquent models, and form request validation. Ideal for dedicated VPS or cloud container environments.'),
  bullet('Zero-Dependency Standalone API (`public/api/index.php`)', 'A complete, self-contained 2,446-line REST API engine built in pure PHP without external Composer vendor requirements. Implements all 78 endpoints with exact database parity. Ideal for standard cPanel, shared LAMP hosting, or offline campus servers.'),

  h2('5.5 PHP Server Proxy Architecture (`router.php`)'),
  p('On development and production environments, `router.php` acts as an intelligent multi-host gateway:'),
  bullet('Static Assets', 'Directly serves files from the `dist/` directory (HTML, CSS, JS, SVG, images) with proper MIME types.'),
  bullet('API Proxying', 'Intercepts all `/api/*` routes and proxies them to the Laravel application (running on port 8000), forwarding HTTP headers, cookies, and payloads.'),
  bullet('SPA Fallback', 'Rewrites all non-file route requests to `dist/index.html` to support seamless client-side routing without 404 errors.'),

  h2('5.6 Backend Controllers & Responsibilities'),
  createTable(
    ['Controller Name', 'Source File Path', 'Core Responsibilities & Business Logic'],
    [
      ['AuthController', 'backend/app/Http/Controllers/Api/AuthController.php', 'Handles student registration, college roster validation, login, SMS OTP, admin 2FA email OTP, session restoration, and logout.'],
      ['StudentController', 'backend/app/Http/Controllers/Api/StudentController.php', 'Manages student profile CRUD, student directory listings, Excel/CSV student imports, password changes, and public credentials.'],
      ['ProgramController', 'backend/app/Http/Controllers/Api/ProgramController.php', 'Handles course catalog management, category filtering, target course mappings, and live external click tracking analytics.'],
      ['CertificateController', 'backend/app/Http/Controllers/Api/CertificateController.php', 'Handles certificate upload, admin review queue, verification stamp issuance, deletion, and public verification queries.'],
      ['ProjectController', 'backend/app/Http/Controllers/Api/ProjectController.php', 'Manages social project posts, image attachments, like toggling, bookmark toggling, threaded comments, and admin report moderation.'],
      ['ScheduleController', 'backend/app/Http/Controllers/Api/ScheduleController.php', 'Manages academic event schedules, lecture time slots, student attendance marking, and institutional attendance summaries.'],
      ['TestController', 'backend/app/Http/Controllers/Api/TestController.php', 'Handles MCQ assessments, test creation, student test submissions, grading, and submission review.'],
      ['AdminController', 'backend/app/Http/Controllers/Api/AdminController.php', 'Manages administrator accounts, department assignments, phone numbers, and administrative credentials.'],
      ['NotificationController', 'backend/app/Http/Controllers/Api/NotificationController.php', 'Dispatches and retrieves notifications, marks notifications as read, and clears read alerts.'],
      ['SystemController', 'backend/app/Http/Controllers/Api/SystemController.php', 'System health checks, database status, institutional phone settings, and default startup landing page preferences.']
    ],
    [22, 38, 40]
  ),

  h2('5.7 Complete RESTful API Endpoint Reference Table'),
  p('The table below documents every REST API route provided by the backend:'),
  createTable(
    ['HTTP Method', 'API Endpoint', 'Controller & Action', 'Auth Required', 'Description & Payload'],
    [
      ['GET', '/api/health', 'SystemController@health', 'None', 'System health check and database connection status.'],
      ['GET', '/api/settings', 'SystemController@settings', 'None', 'Retrieves global application settings and configuration.'],
      ['GET', '/api/settings/start-page', 'SystemController@startPage', 'None', 'Gets current default start page preference (public vs direct).'],
      ['PUT', '/api/settings/start-page', 'SystemController@setStartPage', 'Admin', 'Updates default start page preference.'],
      ['PUT', '/api/settings/admin-phone', 'SystemController@updateAdminPhone', 'Admin', 'Updates institutional admin contact phone number.'],
      ['GET', '/api/auth/session', 'AuthController@session', 'Session', 'Restores current session based on cookie/bearer token.'],
      ['POST', '/api/auth/logout', 'AuthController@logout', 'Session', 'Terminates active session and clears auth cookies.'],
      ['POST', '/api/auth/student/login', 'AuthController@studentLogin', 'None', 'Student sign-in via 10-digit mobile number and password.'],
      ['POST', '/api/auth/student/send-otp', 'AuthController@studentSendOtp', 'None', 'Checks college roster and dispatches 6-digit registration OTP.'],
      ['POST', '/api/auth/student/register', 'AuthController@studentRegister', 'None', 'Verifies OTP, sets password, and creates student account.'],
      ['POST', '/api/auth/student/forgot-password/send-otp', 'AuthController@studentForgotPasswordSendOtp', 'None', 'Sends password reset OTP to student email/mobile.'],
      ['POST', '/api/auth/student/forgot-password/reset', 'AuthController@studentForgotPasswordReset', 'None', 'Verifies reset OTP and updates student password.'],
      ['POST', '/api/auth/admin/login-step1', 'AuthController@adminLoginStep1', 'None', 'Step 1: Verifies admin email & password; dispatches 2FA email OTP.'],
      ['POST', '/api/auth/admin/verify-otp', 'AuthController@adminVerifyOtp', 'None', 'Step 2: Validates 2FA OTP and issues executive session token.'],
      ['GET', '/api/students', 'StudentController@index', 'Admin', 'Returns paginated or filtered list of student accounts.'],
      ['POST', '/api/students', 'StudentController@store', 'Admin', 'Creates a new student account manually.'],
      ['GET', '/api/students/{id}', 'StudentController@show', 'Session', 'Fetches complete student profile by ID.'],
      ['PUT', '/api/students/{id}', 'StudentController@update', 'Session', 'Updates student profile information (bio, skills, avatar, cover).'],
      ['POST', '/api/students/import-csv', 'StudentController@importCsv', 'Admin', 'Bulk imports student roster records from CSV/Excel.'],
      ['GET', '/api/programs', 'ProgramController@index', 'None', 'Lists all active courses and programs with click counts.'],
      ['POST', '/api/programs', 'ProgramController@store', 'Admin', 'Creates a new course/program entry.'],
      ['PUT', '/api/programs/{id}', 'ProgramController@update', 'Admin', 'Updates an existing program.'],
      ['DELETE', '/api/programs/{id}', 'ProgramController@destroy', 'Admin', 'Deletes a program entry.'],
      ['POST', '/api/programs/{id}/click', 'ProgramController@trackClick', 'Session', 'Logs student click on external course link for analytics.'],
      ['GET', '/api/programs/all-clicks', 'ProgramController@allClicks', 'Admin', 'Returns master click tracking log for all courses.'],
      ['GET', '/api/certificates', 'CertificateController@index', 'Session', 'Fetches certificates (filtered by student or all for admin).'],
      ['POST', '/api/certificates', 'CertificateController@store', 'Student', 'Uploads a new certificate for verification.'],
      ['PUT', '/api/certificates/{id}/verify', 'CertificateController@verify', 'Admin', 'Approves certificate and issues verified status badge.'],
      ['DELETE', '/api/certificates/{id}', 'CertificateController@destroy', 'Session', 'Deletes a certificate record.'],
      ['GET', '/api/certificates/verify/{num}', 'CertificateController@publicVerify', 'None', 'Public tamper-proof certificate verification endpoint.'],
      ['GET', '/api/projects', 'ProjectController@index', 'None', 'Fetches social project feed with categories, likes, and comments.'],
      ['POST', '/api/projects', 'ProjectController@store', 'Student', 'Creates a new student project post with media and tech tags.'],
      ['POST', '/api/projects/{id}/like', 'ProjectController@toggleLike', 'Student', 'Toggles like status on a project post.'],
      ['POST', '/api/projects/{id}/bookmark', 'ProjectController@toggleBookmark', 'Student', 'Toggles bookmark status for logged-in student.'],
      ['GET', '/api/projects/{id}/comments', 'ProjectController@comments', 'None', 'Retrieves threaded comments and replies for a project.'],
      ['POST', '/api/projects/{id}/comments', 'ProjectController@storeComment', 'Student', 'Posts a new comment or reply to an existing comment.'],
      ['POST', '/api/projects/{id}/report', 'ProjectController@report', 'Student', 'Flags a project post for administrative moderation.'],
      ['GET', '/api/projects/admin/reports', 'ProjectController@adminReports', 'Admin', 'Returns all flagged projects pending moderation review.'],
      ['DELETE', '/api/projects/admin/reports/{id}', 'ProjectController@destroyReport', 'Admin', 'Dismisses a project moderation report.'],
      ['GET', '/api/admins', 'AdminController@index', 'Admin', 'Lists all administrator user accounts.'],
      ['POST', '/api/admins', 'AdminController@store', 'Admin', 'Creates a new administrator account.'],
      ['GET', '/api/notifications', 'NotificationController@index', 'Session', 'Retrieves notifications for the current authenticated user.'],
      ['PUT', '/api/notifications/read-all', 'NotificationController@readAll', 'Session', 'Marks all notifications as read.']
    ],
    [10, 28, 22, 10, 30]
  )
);

// ==========================================
// SECTION 6: DATABASE ARCHITECTURE & DATA DICTIONARY
// ==========================================
docChildren.push(
  h1('6. Database Architecture & Complete Data Dictionary'),
  p('The database runs on MariaDB 10.4 / MySQL 5.7+ using the InnoDB storage engine with `utf8mb4_unicode_ci` character encoding. The relational schema comprises 20 normalized tables, indexed primary keys, foreign key constraints, and cascade delete rules.'),
  h2('6.1 Database Entity-Relationship (ER) Schema')
);

const erdImgPath = path.resolve(__dirname, 'diagram_erd.png');
docChildren.push(...embedImage(erdImgPath, 620, 385, 'Podar Pathways Entity-Relationship (ER) Diagram'));

docChildren.push(
  h2('6.2 Complete 20-Table Data Dictionary'),
  p('The following tables document all 20 database tables and their 222 columns in full detail:')
);

// Iterate over all 20 tables from db_metadata.json
let tableCounter = 1;
for (const [tableName, tableData] of Object.entries(dbMetadata)) {
  docChildren.push(
    h3(`6.2.${tableCounter} Table: \`${tableName}\` (${tableData.columns.length} Columns)`),
    p(`Stores ${tableName.replace(/_/g, ' ')} entities in the Podar Pathways ecosystem. Primary Key: ${tableData.keys.find(k => k.includes('PRIMARY')) || 'id'}.`)
  );

  const colRows = tableData.columns.map(c => {
    // Generate intelligent description based on column name
    let desc = 'Attribute value';
    const n = c.name.toLowerCase();
    if (n === 'id') desc = 'Unique primary key identifier (UUID / Auto-increment).';
    else if (n.includes('name')) desc = 'Full legal or display name.';
    else if (n.includes('phone')) desc = '10-digit mobile contact number.';
    else if (n.includes('email')) desc = 'Verified email address.';
    else if (n.includes('avatar') || n.includes('img') || n.includes('cover')) desc = 'Image URL or base64 data URI string.';
    else if (n.includes('course')) desc = 'Academic program degree code (BCA, MCA, BBA, MBA).';
    else if (n.includes('semester')) desc = 'Current academic semester number or label.';
    else if (n.includes('score')) desc = 'Numerical score or evaluation rating (0 - 100).';
    else if (n.includes('status')) desc = 'Lifecycle state (e.g. active, pending, verified, rejected).';
    else if (n.includes('hash')) desc = 'Bcrypt cryptographic password hash.';
    else if (n.includes('createdat') || n.includes('updatedat') || n.includes('at')) desc = 'System audit timestamp.';
    else if (n.includes('count')) desc = 'Aggregated numerical counter.';
    else if (n.includes('id') && n !== 'id') desc = 'Foreign key reference to related entity table.';
    else if (n.includes('title')) desc = 'Descriptive heading or program title.';
    else if (n.includes('description') || n.includes('bio') || n.includes('comment') || n.includes('message')) desc = 'Detailed narrative text or multi-line content.';
    else if (n.includes('url') || n.includes('link')) desc = 'Fully qualified HTTP/HTTPS destination URL.';
    else if (n.includes('skills')) desc = 'Comma-separated or JSON list of technical competencies.';
    else if (n.includes('category')) desc = 'Domain classification or subject taxonomy.';
    else if (n.includes('is') || n.includes('use')) desc = 'Boolean toggle flag (1 = True, 0 = False).';

    return [c.name, c.type, c.extra || 'NULL', desc];
  });

  docChildren.push(
    createTable(
      ['Column Name', 'Data Type', 'Constraints / Defaults', 'Business Purpose & Description'],
      colRows,
      [22, 18, 22, 38]
    ),
    p('', { after: 120 })
  );

  tableCounter++;
}

// ==========================================
// SECTION 7: USER SYSTEM & SECURITY SPECIFICATION
// ==========================================
docChildren.push(
  h1('7. User System, Authentication & Security Architecture'),
  p('Security is implemented using a defense-in-depth model, enforcing role-based authorization, multi-factor verification, and input sanitation.'),
  h2('7.1 Authentication & 2FA Sequence Flowchart')
);

const authImgPath = path.resolve(__dirname, 'diagram_auth_flow.png');
docChildren.push(...embedImage(authImgPath, 620, 360, 'Student Roster Verification & Administrator 2FA Lifecycle'));

docChildren.push(
  h2('7.2 User Roles & Access Control Matrix'),
  createTable(
    ['Role Name', 'Authentication Factor', 'Workspace Access Scope', 'Administrative Privileges'],
    [
      ['Public Visitor', 'None (Unauthenticated)', 'Public portal pages (`/`, `/about`, `/contact`, `/why-us`, `/developer-credits`), public certificate verification.', 'None. Read-only public content.'],
      ['Registered Student', '10-Digit Mobile + Password + Roster Verification', 'Student workspace: Dashboard, Courses, Projects social platform, Certificates, Opportunities, Profile Settings.', 'Can create projects, upload certificates, post comments, like posts, and edit own profile.'],
      ['Placement Officer / Admin', 'Admin Email + Master Password + 6-Digit Email 2FA OTP', 'Executive Admin Console: Student Directory, Excel Roster Import, Course Management, Drives Management.', 'Can verify certificates, add/edit courses, manage placement drives, edit student details, and export click data.'],
      ['Super Administrator', 'Admin Email + Master Password + 6-Digit Email 2FA OTP', 'Full unrestricted platform access, including Administrator Directory and System Startup Settings.', 'Can create/delete administrator accounts, configure root startup page, and perform system-wide moderation.']
    ],
    [18, 22, 30, 30]
  ),
  h2('7.3 Security Hardening & Session Governance'),
  bullet('Bcrypt Password Hashing', 'All passwords stored in `students.passwordHash` and `admins.passwordHash` are cryptographically hashed using PHP `password_hash()` with cost factor 12.'),
  bullet('Fast Localhost 2FA Bypass', 'In local development environments (`127.0.0.1` / `localhost`), the OTP verification logic permits `123456` to facilitate rapid automated testing while enforcing strict randomly-generated 6-digit codes in production.'),
  bullet('Session State Synchronization', 'The client maintains session state in both secure HTTP-only cookies and `localStorage` (`podar-pathways-session`). On page reload, the client calls `GET /api/auth/session` to validate credentials against the server database.'),
  bullet('XSS & SQL Injection Protection', 'Laravel Eloquent ORM utilizes parameterized PDO prepared statements for all database operations. Frontend React eliminates direct `dangerouslySetInnerHTML` usage.')
);

// ==========================================
// SECTION 8: INPUT BOX & DATABASE FLOWCHARTS
// ==========================================
docChildren.push(
  h1('8. Input Box, Form-to-Database Flowcharts & Technical Data Lifecycle'),
  p('This section provides exhaustive architectural documentation on how user input fields, form elements, media pickers, and checkboxes across the entire React UI are validated, serialized, transmitted, sanitized, transformed, and mapped into specific relational database columns in MariaDB.'),

  h2('8.1 Master Input Box to Database Architecture Flowchart'),
  p('The flowchart below illustrates the exact end-to-end data pipeline from the user interacting with an input box on the screen down to the database record insertion, followed by the reactive UI feedback loop:')
);

// Embed Input Box to Database Flowchart
const inputDbFlowImgPath = path.resolve(__dirname, 'diagram_input_db_flow.png');
docChildren.push(...embedImage(inputDbFlowImgPath, 620, 420, 'Podar Pathways Complete Input Box to Database Data Lifecycle & Pipeline Flowchart'));

docChildren.push(
  h2('8.2 The 9-Stage Input-to-Database Data Lifecycle'),
  p('Every form submission in the application follows a standardized 9-stage engineering pipeline:'),
  bullet('Stage 1: DOM Input Capture', 'The user interacts with an HTML5 `<input>`, `<textarea>`, `<select>`, or `<input type="file">`. React binds the element to an event listener (`onChange`, `onInput`, `onBlur`).'),
  bullet('Stage 2: Client-Side Validation & Sanitization', 'JavaScript validation routines (`src/formValidation.js`) check field rules: 10-digit numeric regex for phone numbers, RFC-5322 regex for emails, minimum 6 characters for passwords, and required field empty guards. If validation fails, error messages are written into component state and rendered inline without sending network traffic.'),
  bullet('Stage 3: Local Media Pre-Processing', 'For file inputs (banners, profile avatars, certificate photos, project images), the client reads the file via the HTML5 `FileReader` API as a Data URL. Administrator profile photos are passed through an off-screen HTML5 Canvas to crop and compress to a 320x320 JPEG at 88% quality, minimizing database payload size.'),
  bullet('Stage 4: State Synchronization & Serialization', 'Form inputs are merged into the component `useState` data structure, formatted into a clean JSON dictionary, and serialized via `JSON.stringify(payload)`.'),
  bullet('Stage 5: HTTP Network Transmission', 'The `api.js` client wrapper initiates a `fetch()` call specifying `Content-Type: application/json`, attaching `credentials: "same-origin"` for session cookies, and injecting the Sanctum `Authorization: Bearer <token>` header if present.'),
  bullet('Stage 6: Gateway Ingestion & Proxying (`router.php`)', 'The proxy on Port 5000 captures `$_SERVER["REQUEST_URI"]`. It inspects for malicious path traversals or control characters, applies CORS headers, and routes the request to the API controller pipeline.'),
  bullet('Stage 7: Server Validation & Security Hashing', 'The backend parses `$body = getJsonInput()`. It enforces server-side validation (`validation.php` / FormRequest), applies `trim()` and HTML tag sanitization, and performs cryptographic transformations (such as hashing passwords with `password_hash($pwd, PASSWORD_BCRYPT)` with cost factor 12, or generating 6-digit OTP codes with 10-minute expiry timestamps).'),
  bullet('Stage 8: Eloquent ORM & Parameterized PDO Storage', 'The controller instantiates the corresponding Eloquent Model (`Student`, `ProjectPost`, `Certificate`, etc.) and executes an atomic `INSERT` or `UPDATE` statement using PDO prepared statements. Foreign key constraints and unique indexes ensure relational integrity in MariaDB.'),
  bullet('Stage 9: Return Pipeline & Reactive UI Feedback', 'The server outputs `{ success: true, data: [...] }` with HTTP 200/201. The React frontend updates its local state and `localStorage`, optimistic UI animations finalize (e.g. like counts increment or project cards prepend to feed), the modal closes, body scrolling unlocks, and a green feedback Toast appears (“Saved successfully!”).'),

  h2('8.3 Master Form Input Box to Database Mapping Matrix Table'),
  p('The table below provides a field-by-field mapping for every input box and form control in the website:'),
  createTable(
    ['Form / Modal Name', 'Input Field Name', 'Input HTML Type', 'Client Validation Rule', 'API Key Sent', 'Server Transform / Sanitization', 'Target DB Table & Column'],
    [
      ['Student Registration', 'Full Name', '<input type="text">', 'Required, min 2 chars, trim', 'name', 'trim(), strip_tags(), uppercase check', 'students.name (VARCHAR 150)'],
      ['Student Registration', 'Mobile Number', '<input type="tel">', 'Required, exactly 10 digits regex', 'phone', 'Regex /^[0-9]{10}$/, check college roster', 'students.phone (VARCHAR 20)'],
      ['Student Registration', 'Academic Course', '<select>', 'Required, in [BCA, MCA, BBA, MBA]', 'course', 'Allowed enum verification', 'students.course (VARCHAR 100)'],
      ['Student Registration', '6-Digit OTP Code', '<input type="text">', 'Required, 6 numeric digits', 'code', 'Compare against unexpired email_otps', 'email_otps.code (VARCHAR 10)'],
      ['Student Registration', 'Password', '<input type="password">', 'Required, min 6 chars', 'password', 'password_hash($pwd, PASSWORD_BCRYPT)', 'students.passwordHash (VARCHAR 255)'],
      ['Student Login', 'Mobile Number', '<input type="tel">', 'Required, 10 digits', 'phone', 'Sanitize and query students table', 'Query: students.phone'],
      ['Student Login', 'Password', '<input type="password">', 'Required', 'password', 'password_verify($pwd, students.passwordHash)', 'Verification vs students.passwordHash'],
      ['Student Login', 'Remember Me', '<input type="checkbox">', 'Optional boolean', 'remember', 'Extends session cookie expiry (30 days)', 'PHP Session / Cookie header'],
      ['Admin Login (2FA)', 'Admin Email', '<input type="email">', 'Required, valid email regex', 'email', 'filter_var(EMAIL), check admins table', 'Query: admins.email'],
      ['Admin Login (2FA)', 'Master Password', '<input type="password">', 'Required', 'password', 'password_verify($pwd, admins.passwordHash)', 'Verification vs admins.passwordHash'],
      ['Admin Login (2FA)', '2FA Email Code', '<input type="text">', 'Required, 6 numeric digits', 'code', 'Compare vs email_otps WHERE purpose="2fa"', 'email_otps.code (VARCHAR 10)'],
      ['Student Profile', 'Cover Banner', '<input type="file">', 'Image file (JPG, PNG, WebP)', 'cover', 'Base64 data URI or asset URL', 'students.cover (LONGTEXT)'],
      ['Student Profile', 'Profile Avatar', '<input type="file">', 'Image file, max 5MB', 'avatar', 'Base64 data URI (320x320 crop)', 'students.avatar (MEDIUMTEXT)'],
      ['Student Profile', 'Professional Headline', '<input type="text">', 'Optional, max 160 chars', 'headline', 'trim(), strip_tags()', 'students.headline (VARCHAR 255)'],
      ['Student Profile', 'Student Bio', '<textarea>', 'Optional, max 1000 chars', 'bio', 'trim(), newline normalize', 'students.bio (TEXT)'],
      ['Student Profile', 'Career Objective', '<textarea>', 'Optional, max 500 chars', 'objective', 'trim(), newline normalize', 'students.goal (TEXT)'],
      ['Student Profile', 'Date of Birth', '<input type="date">', 'YYYY-MM-DD date format', 'dob', 'validateDateString()', 'students.dob (VARCHAR 20)'],
      ['Student Profile', 'Blood Group', '<select>', 'In [A+, A-, B+, B-, O+, O-, AB+, AB-]', 'blood', 'Validate allowed blood type', 'students.blood (VARCHAR 10)'],
      ['Student Profile', 'House / Street Address', '<input type="text">', 'Optional text, max 200 chars', 'street', 'trim(), strip_tags()', 'students.address (TEXT)'],
      ['Student Profile', 'Indian State', '<select>', 'Valid state from lookup list', 'state', 'Check INDIAN_STATES_DISTRICTS keys', 'students.state (VARCHAR 100)'],
      ['Student Profile', 'District', '<select>', 'Cascading district dropdown', 'district', 'Validate district belongs to selected state', 'students.district (VARCHAR 100)'],
      ['Student Profile', 'Pincode', '<input type="text">', '6 numeric digits regex', 'pincode', 'Regex /^[1-9][0-9]{5}$/', 'students.pinCode (VARCHAR 10)'],
      ['Student Profile', 'Personal Email', '<input type="email">', 'RFC-5322 email regex', 'personalEmail', 'filter_var(EMAIL)', 'students.email (VARCHAR 150)'],
      ['Student Profile', 'Technical Skill Pills', '<input type="text">', 'Trimmed string, no commas', 'skills', 'Array serialized to JSON string', 'students.skills (LONGTEXT)'],
      ['Change Password', 'Current Password', '<input type="password">', 'Required', 'currentPassword', 'password_verify() check', 'Comparison vs passwordHash'],
      ['Change Password', 'New Password', '<input type="password">', 'Min 6 chars, match confirmation', 'newPassword', 'password_hash($new, PASSWORD_BCRYPT)', 'students.passwordHash (VARCHAR 255)'],
      ['Project Composer', 'Project Title', '<input type="text">', 'Required, min 3, max 100 chars', 'title', 'trim(), strip_tags()', 'project_posts.title (VARCHAR 255)'],
      ['Project Composer', 'Project Description', '<textarea>', 'Required, min 10 chars', 'description', 'trim(), newline formatting', 'project_posts.description (TEXT)'],
      ['Project Composer', 'Tech Stack Tags', '<input type="text">', 'Comma separated string', 'tech', 'cleanCommaSeparatedList()', 'project_posts.tech (VARCHAR 255)'],
      ['Project Composer', 'Live Demo URL', '<input type="url">', 'Valid HTTP/HTTPS URL', 'demoUrl', 'formatExternalUrl() with protocol', 'project_posts.demoUrl (VARCHAR 500)'],
      ['Project Composer', 'GitHub Repo URL', '<input type="url">', 'Valid GitHub repo URL', 'githubUrl', 'Validate github.com format', 'project_posts.githubUrl (VARCHAR 500)'],
      ['Project Composer', 'Showcase Media Image', '<input type="file">', 'Image file, max 10MB', 'image', 'Base64 data URL insertion', 'project_images.imageUrl (LONGTEXT)'],
      ['Project Comments', 'Comment Input Box', '<input type="text">', 'Required, min 1 char', 'comment', 'trim(), strip_tags()', 'project_comments.comment (TEXT)'],
      ['Project Report', 'Report Reason', '<select> / <textarea>', 'Required, select or custom text', 'reason', 'trim(), limit 255 chars', 'project_reports.reason (VARCHAR 255)'],
      ['Certificate Upload', 'Program Title', '<input type="text">', 'Required, min 3 chars', 'programTitle', 'trim(), strip_tags()', 'certificates.programTitle (VARCHAR 255)'],
      ['Certificate Upload', 'Issuing Authority', '<input type="text">', 'Required, min 2 chars', 'issuer', 'trim(), strip_tags()', 'certificates.verifiedBy (VARCHAR 150)'],
      ['Certificate Upload', 'Certificate Document', '<input type="file">', 'PDF or Image (PNG, JPG)', 'certificateImg', 'Base64 data URL storage', 'certificates.certificateImg (LONGTEXT)'],
      ['Admin Add Course', 'Course Title', '<input type="text">', 'Required, min 3 chars', 'title', 'trim(), strip_tags()', 'programs.title (VARCHAR 255)'],
      ['Admin Add Course', 'Issuing Organization', '<input type="text">', 'Required (e.g. AWS, Google)', 'issuer', 'trim(), strip_tags()', 'programs.issuer (VARCHAR 150)'],
      ['Admin Add Course', 'External Course Link', '<input type="url">', 'Valid HTTPS URL', 'link', 'filter_var(URL)', 'programs.link (VARCHAR 500)'],
      ['Admin Roster Import', 'Excel / CSV File', '<input type="file">', '.xlsx or .csv MIME type', 'rosterFile', 'XLSX parser: extract Name & Phone', 'students (bulk insert/update)'],
      ['Admin User Creation', 'Admin Name', '<input type="text">', 'Required, min 2 chars', 'name', 'trim(), strip_tags()', 'admins.name (VARCHAR 150)'],
      ['Admin User Creation', 'Admin Phone', '<input type="tel">', 'Required, 10 digits', 'phone', 'Regex /^[0-9]{10}$/', 'admins.phone (VARCHAR 20)'],
      ['Admin User Creation', 'Admin Email', '<input type="email">', 'Required, valid email', 'email', 'filter_var(EMAIL), unique check', 'admins.email (VARCHAR 150)'],
      ['Admin User Creation', 'Admin Password', '<input type="password">', 'Required, min 6 chars', 'password', 'password_hash($pwd, PASSWORD_BCRYPT)', 'admins.passwordHash (VARCHAR 255)'],
      ['Admin Profile Photo', 'Photo Uploader', '<input type="file">', 'Image file, Canvas 320x320', 'avatar', '320x320 JPEG data URI', 'admins.avatar (MEDIUMTEXT)'],
      ['Public Contact Form', 'Sender Full Name', '<input type="text">', 'Required, min 2 chars', 'name', 'trim(), strip_tags()', 'Mailer::sendInquiry()'],
      ['Public Contact Form', 'Sender Email', '<input type="email">', 'Required, RFC-5322 email', 'email', 'filter_var(EMAIL)', 'Mailer::sendInquiry()'],
      ['Public Contact Form', 'Inquiry Message', '<textarea>', 'Required, min 10 chars', 'message', 'trim(), strip_tags()', 'Mailer::sendInquiry()']
    ],
    [15, 15, 14, 15, 12, 14, 15]
  ),

  h2('8.4 End-to-End Critical Form Workflows'),
  h3('8.4.1 Student Profile Update Data Journey'),
  bullet('Step 1 (UI Interaction)', 'Student edits their professional headline, changes blood group, and selects a new Indian State and District from the cascading dropdown.'),
  bullet('Step 2 (Local State)', 'React fires `onChange` handlers, updating the `profile` state object in `ProfileSettings.jsx`. Form errors are evaluated.'),
  bullet('Step 3 (Dispatch)', 'Student clicks “Save Changes” (or the sticky mobile save bar). `persistProfileToServer()` formats the payload and calls `PUT /api/students/{id}`.'),
  bullet('Step 4 (Server Action)', '`StudentController@update` extracts fields, validates email and phone formats, executes `Student::where("id", $id)->update($fields)`.'),
  bullet('Step 5 (Database Mutation)', 'MariaDB executes `UPDATE students SET headline = ?, blood = ?, state = ?, district = ?, updated_at = NOW() WHERE id = ?`.'),
  bullet('Step 6 (UI Confirmation)', 'Server returns `{ success: true, student: {...} }`. React updates `localStorage`, shows a green Toast (“Profile details updated!”), and updates header cards.'),

  h3('8.4.2 Project Composer & Media Upload Data Journey'),
  bullet('Step 1 (UI Interaction)', 'Student opens `#projects`, clicks “Upload Project”, enters title, tech tags, demo URL, and picks a project screenshot.'),
  bullet('Step 2 (Media Encoding)', '`FileReader` encodes the image to a base64 Data URL. The student selects a CSS photo filter (e.g. `Clarendon`).'),
  bullet('Step 3 (Dispatch)', 'Student clicks “Publish Project”. A `POST /api/projects` request is sent with title, description, tech, URLs, and image data.'),
  bullet('Step 4 (Database Transaction)', '`ProjectController@store` opens a database transaction: 1) Inserts parent post into `project_posts`; 2) Inserts image record into `project_images` with `postId`; 3) Commits transaction.'),
  bullet('Step 5 (UI Feedback)', 'Server returns `201 Created` with the new post object. React prepends the new post to the top of the social feed, clears the form, closes the modal, and unlocks body scrolling.'),

  h2('8.5 Student Registration & Roster Verification Flow'),
  bullet('Step 1: Input Submission', 'Student navigates to `/signup` and inputs their Name, Mobile Number, and Course.'),
  bullet('Step 2: Server Roster Check', 'Backend queries the pre-imported college roster (`podar-pathways-state` or `students` table) to verify that the student is an authorized college attendee.'),
  bullet('Step 3: OTP Generation', 'If verified, backend generates a cryptographically secure 6-digit OTP, saves it in `email_otps` with an `expiresAt` timestamp (10 minutes), and dispatches via SMS gateway.'),
  bullet('Step 4: OTP Verification & Password Set', 'Student enters the 6-digit code along with their chosen password. Server verifies code and attempt count.'),
  bullet('Step 5: Account Provisioning', 'Server inserts student record into `students` table, calculates baseline P-CARE score, issues bearer token, and directs client to `#dashboard`.'),

  h2('8.6 Course Click Analytics Tracking Flow'),
  bullet('Step 1: User Click', 'Student clicks “Enroll Course” or an external link on `#courses`.'),
  bullet('Step 2: Interception', 'The `CourseCatalog` component intercepts the click and dispatches an asynchronous `POST /api/programs/{id}/click` request containing `{ studentId, studentName, studentPhone }`.'),
  bullet('Step 3: Persistence', 'The server records a new row in `program_clicks` and atomically increments `programs.clicksCount`.'),
  bullet('Step 4: Destination Launch', 'The browser opens the target course URL in a new browser tab (`target="_blank"`), providing seamless student experience while logging complete institutional analytics.'),

  h2('8.7 Certificate Submission & Verification Flow'),
  bullet('Step 1: Student Upload', 'Student opens `#certificates`, clicks “Upload Certificate”, selects program title, and provides an image file or base64 data URI.'),
  bullet('Step 2: Database Storage', 'Server saves record in `certificates` with `status: "pending"` and `certificateNumber: "PODAR-CERT-{RANDOM}"`.'),
  bullet('Step 3: Admin Review Queue', 'Administrator navigates to `#certificates` in the Admin Console. The pending certificate appears in the approval queue.'),
  bullet('Step 4: Verification Stamp', 'Admin reviews the certificate image and clicks “Verify Certificate”. Backend updates `status = "verified"` and `verifiedBy = admin.name`.'),
  bullet('Step 5: Public Authenticity Badge', 'Student receives a verified badge in their portfolio. Anyone visiting `/certificates/verify/{certificateNumber}` can verify the authentic credentials.')
);

// ==========================================
// SECTION 9: VISUAL GALLERY & SCREENSHOTS
// ==========================================
docChildren.push(
  h1('9. Visual Documentation & UI Gallery'),
  p('This section compiles actual interface screenshots, component widgets, and visual artifacts from the live application.')
);

// Profile dropdown screenshot
const profileDropdownImgPath = path.resolve('C:/Users/Raaj/.gemini/antigravity/brain/779bec44-82f4-4fdd-a4d9-5b25b8f8ce53/.user_uploaded/media_1795006213443_c312f5f4.png');
if (fs.existsSync(profileDropdownImgPath)) {
  docChildren.push(...embedImage(profileDropdownImgPath, 200, 170, 'Student Profile Quick Actions Dropdown Menu'));
}

// Campus life image
const campusDemoImgPath = path.resolve('public/images/demo/demo-campus.jpg');
if (fs.existsSync(campusDemoImgPath)) {
  docChildren.push(...embedImage(campusDemoImgPath, 550, 310, 'Podar College Campus & Academic Environment'));
}

// Student collaboration demo
const collabDemoImgPath = path.resolve('public/images/demo/demo-student-collaboration.jpg');
if (fs.existsSync(collabDemoImgPath)) {
  docChildren.push(...embedImage(collabDemoImgPath, 550, 310, 'Student Collaboration & Innovation Hub'));
}

// ==========================================
// SECTION 10: AI CODING AGENT & DEVELOPER GUIDE
// ==========================================
docChildren.push(
  h1('10. AI Coding Agent & Developer Modification Guide'),
  p('This section serves as an operational instruction manual for developers and AI coding agents tasked with modifying, extending, or maintaining the Podar Pathways codebase.'),

  h2('10.1 Key Engineering Rules & Constraints'),
  bullet('Build Verification Rule', 'Always execute `npm run build` after editing frontend `.jsx` or `.css` files to verify zero JSX or bundle errors before committing.'),
  bullet('Dual Remote Git Push Rule', 'When pushing git commits, always push to both remotes: `git push origin main` and `git push target main`.'),
  bullet('Temporal Dead Zone (TDZ) Prevention', 'In React components (e.g. `src/ProfileSettings.jsx`), ensure all `useEffect` dependency arrays only reference variables declared ABOVE the effect hook.'),
  bullet('Coming Soon Pages Rule', 'Do not add mock or fake functional code to `DigitalCareerPassport.jsx`, `LearningRoadmap.jsx`, `ResumeBuilder.jsx`, or `AICareerCoach.jsx` unless explicitly requested by the user.'),
  bullet('Excel Roster Importer', 'When modifying the Excel importer in `src/AdminManageViews.jsx`, maintain column tolerance for common headers (`Student Name`, `Name`, `Full Name`, `Mobile`, `Phone`, `Contact`).'),

  h2('10.2 Component & API Extension Checklist'),
  p('When introducing a new feature (e.g., a new student assessment module), follow this systematic procedure:'),
  bullet('1. Database Migration', 'Add table definition to `database.sql` with InnoDB engine, utf8mb4 collation, and foreign key cascades.'),
  bullet('2. Eloquent Model', 'Create model file in `backend/app/Models/{Entity}.php` with `$fillable` attributes.'),
  bullet('3. API Controller', 'Create controller in `backend/app/Http/Controllers/Api/{Entity}Controller.php` implementing index, store, show, update, destroy.'),
  bullet('4. API Route Registration', 'Register route in `backend/routes/api.php` under appropriate role prefix.'),
  bullet('5. React UI Component', 'Create or update component in `src/`. Import Lucide icons, handle loading states, and integrate `api.js`.'),
  bullet('6. Navigation Registration', 'Register page route in `src/main.jsx` (`Kg` for students, `a` for admins) and add render condition.'),
  bullet('7. Build & Test', 'Execute `npm run build` and test both desktop and 375px mobile viewports.')
);

// Create the Document
const doc = new Document({
  creator: 'Podar Pathways Engineering Team & Google Antigravity',
  title: 'Podar Pathways - Website Architecture & Technical Specification',
  description: 'Comprehensive editable documentation and architecture manual for Podar Pathways Career Operating System.',
  sections: [
    {
      properties: {
        page: {
          margin: { top: 1200, bottom: 1200, left: 1200, right: 1200 }
        }
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              spacing: { after: 100 },
              children: [
                new TextRun({ text: 'Podar Pathways | Architecture & System Documentation', font: 'Calibri', size: 16, color: COLOR_MUTED, italics: true })
              ]
            })
          ]
        })
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 100 },
              children: [
                new TextRun({ text: 'Page ', font: 'Calibri', size: 16, color: COLOR_MUTED }),
                new TextRun({ children: [PageNumber.CURRENT], font: 'Calibri', size: 16, color: COLOR_MUTED }),
                new TextRun({ text: ' of ', font: 'Calibri', size: 16, color: COLOR_MUTED }),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Calibri', size: 16, color: COLOR_MUTED })
              ]
            })
          ]
        })
      },
      children: docChildren
    }
  ]
});

// Write Output to Project Root
const outFilePath = path.resolve('WEBSITE_DOCUMENTATION.docx');
console.log('Packaging document to:', outFilePath);

Packer.toBuffer(doc).then(buffer => {
  let finalPath = outFilePath;
  try {
    fs.writeFileSync(outFilePath, buffer);
  } catch (err) {
    if (err.code === 'EBUSY') {
      finalPath = path.resolve('WEBSITE_DOCUMENTATION_UPDATED.docx');
      console.warn(`[LOCKED] WEBSITE_DOCUMENTATION.docx is currently open in Microsoft Word. Writing updated copy to: ${finalPath}`);
      fs.writeFileSync(finalPath, buffer);
    } else {
      throw err;
    }
  }
  const stats = fs.statSync(finalPath);
  console.log(`SUCCESS! Created ${finalPath} (${stats.size} bytes / ${(stats.size / 1024).toFixed(1)} KB)`);
}).catch(err => {
  console.error('Error generating docx:', err);
  process.exit(1);
});
