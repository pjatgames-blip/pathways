const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

// Helper to draw rounded rectangle
function roundRect(ctx, x, y, width, height, radius, fill, stroke, strokeColor = '#3b82f6', lineWidth = 2) {
  if (typeof radius === 'number') {
    radius = { tl: radius, tr: radius, br: radius, bl: radius };
  }
  ctx.beginPath();
  ctx.moveTo(x + radius.tl, y);
  ctx.lineTo(x + width - radius.tr, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
  ctx.lineTo(x + width, y + height - radius.br);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius.br, y + height);
  ctx.lineTo(x + radius.bl, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
  ctx.lineTo(x, y + radius.tl);
  ctx.quadraticCurveTo(x, y, x + radius.tl, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

// 1. SYSTEM ARCHITECTURE DIAGRAM
function generateArchitectureDiagram() {
  const width = 1200;
  const height = 700;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#0f172a'; // slate-900
  ctx.fillRect(0, 0, width, height);

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Podar Pathways - System Architecture & Tech Stack', 50, 48);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px sans-serif';
  ctx.fillText('Full-Stack Career Operating System (React 19 SPA + PHP 8.2 / Laravel 12 + MariaDB 10.4)', 50, 75);

  const tiers = [
    {
      title: 'TIER 1: CLIENT & PRESENTATION LAYER',
      color: '#1e293b',
      border: '#3b82f6',
      x: 50, y: 105, w: 260, h: 540,
      badge: 'React 19 SPA',
      items: [
        'Vite 8 Build & Hot Reload',
        'Lucide React Icon System',
        'Responsive Mobile-First CSS',
        'State & Session Hooks (useState/Effect)',
        'Local Storage Persistence',
        'Unified Search (Ctrl+K)',
        'Public Portal & Campus Hub',
        'Student Workspace Portal',
        'Admin Executive Console',
        'Modal Overlays & Toast Alerts'
      ]
    },
    {
      title: 'TIER 2: WEB SERVER & REVERSE PROXY',
      color: '#1e293b',
      border: '#06b6d4',
      x: 335, y: 105, w: 245, h: 540,
      badge: 'Apache / PHP Server',
      items: [
        'PHP Built-in Server (Port 5000)',
        'router.php Multi-Host Proxy',
        'Static Asset Delivery (dist/)',
        'URL Rewriting & SPA Fallback',
        'Reverse Proxy to /api/*',
        'CORS Headers & Security Filter',
        'Session Cookie Gateway',
        'Network IP Interface Discovery',
        'Port 8000 Laravel Forwarding'
      ]
    },
    {
      title: 'TIER 3: BACKEND API & CONTROLLERS',
      color: '#1e293b',
      border: '#10b981',
      x: 605, y: 105, w: 275, h: 540,
      badge: 'Laravel 12 / PHP 8.2',
      items: [
        'RESTful API Controller Layer',
        'PodarAuthMiddleware (RBAC)',
        'AuthController (OTP & 2FA)',
        'StudentController (CRUD / Excel)',
        'ProgramController (Clicks Analytics)',
        'CertificateController (Verification)',
        'ProjectController (Feed/Social/Likes)',
        'TestController (MCQ Assessments)',
        'ScheduleController (Attendance)',
        'SystemController (Health/Settings)'
      ]
    },
    {
      title: 'TIER 4: DATABASE & PERSISTENCE',
      color: '#1e293b',
      border: '#f59e0b',
      x: 905, y: 105, w: 245, h: 540,
      badge: 'MariaDB 10.4 / MySQL',
      items: [
        '20 Relational Normalized Tables',
        'InnoDB Engine (ACID Compliant)',
        'utf8mb4 Character Collation',
        'Primary & Foreign Key Indexes',
        'Bcrypt Password Hashes',
        'Email OTP Expiry Tracking',
        'Audit & Timestamps (created_at)',
        'LongText Certificate Img Storage',
        'High-Volume Click Tracking Logs'
      ]
    }
  ];

  tiers.forEach(t => {
    roundRect(ctx, t.x, t.y, t.w, t.h, 12, t.color, true, t.border, 2);

    // Tier Header
    ctx.fillStyle = t.border;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(t.title, t.x + 14, t.y + 30);

    // Badge
    roundRect(ctx, t.x + 14, t.y + 44, t.w - 28, 26, 6, '#0f172a', true, t.border, 1);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(t.badge, t.x + 24, t.y + 61);

    // Items
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px sans-serif';
    let iy = t.y + 98;
    t.items.forEach((item, idx) => {
      // Bullet dot
      ctx.fillStyle = t.border;
      ctx.beginPath();
      ctx.arc(t.x + 22, iy - 4, 3, 0, Math.PI * 2);
      ctx.fill();

      // Text
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(item, t.x + 34, iy);
      iy += 38;
    });
  });

  // Arrows connecting tiers
  function drawArrow(x1, y1, x2, y2, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Arrowhead
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 8, y2 - 5);
    ctx.lineTo(x2 - 8, y2 + 5);
    ctx.closePath();
    ctx.fill();
  }

  drawArrow(312, 370, 332, 370, '#38bdf8');
  drawArrow(582, 370, 602, 370, '#06b6d4');
  drawArrow(882, 370, 902, 370, '#10b981');

  // Legend / Footer
  ctx.fillStyle = '#64748b';
  ctx.font = 'italic 12px sans-serif';
  ctx.fillText('Synchronous REST JSON over HTTP | Token Bearer & Session Cookie Authentication | Localhost & Network Wi-Fi Ready', 50, 675);

  const outPath = path.resolve(__dirname, 'diagram_architecture.png');
  fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
  console.log('Saved:', outPath);
}

// 2. WEBSITE SITEMAP & FLOWCHART
function generateFlowchartDiagram() {
  const width = 1200;
  const height = 750;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Podar Pathways - Website Sitemap & User Navigation Flowchart', 50, 45);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px sans-serif';
  ctx.fillText('Visual architectural map of Public Portal, Authentication Gateway, Student Workspace, and Admin Console', 50, 70);

  // 1. Entry Point
  roundRect(ctx, 475, 95, 250, 60, 10, '#1e293b', true, '#38bdf8', 2);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('ENTRY POINT (URL /)', 515, 120);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '12px sans-serif';
  ctx.fillText('Start Page Setting: Public vs Direct', 495, 140);

  // Branch 1: Public Portal (Left)
  roundRect(ctx, 50, 200, 320, 210, 10, '#0f172a', true, '#0284c7', 2);
  ctx.fillStyle = '#0284c7';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('PUBLIC WEBSITE PORTAL', 70, 225);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px sans-serif';
  const pubPages = [
    '/ (Home / Landing Page)',
    '/about (About Podar Pathways)',
    '/why-us (Why Choose Podar)',
    '/contact (Contact Placement Cell)',
    '/privacy-policy (Data Privacy)',
    '/developer-credits (Team Credits)',
    '/certificates/verify/:id (Public Verify)'
  ];
  let py = 250;
  pubPages.forEach(p => {
    ctx.fillText('•  ' + p, 70, py);
    py += 22;
  });

  // Branch 2: Auth Gateway (Center)
  roundRect(ctx, 440, 200, 320, 210, 10, '#0f172a', true, '#a855f7', 2);
  ctx.fillStyle = '#c084fc';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('AUTHENTICATION GATEWAY', 460, 225);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px sans-serif';
  const authPages = [
    '/login (Student Mobile / Admin Email)',
    '/signup (College Roster Mobile Check)',
    'OTP Dispatch (FastSMS / Local 123456)',
    'Password Set / Bcrypt Verification',
    'Admin 2-Factor Authentication (Email Code)',
    'Forgot Password Reset with OTP',
    'Role & Session Resolution (/api/auth/session)'
  ];
  let ay = 250;
  authPages.forEach(p => {
    ctx.fillText('•  ' + p, 460, ay);
    ay += 22;
  });

  // Branch 3: Role Destination Split (Bottom)
  // Student Workspace (Bottom Left / Center)
  roundRect(ctx, 50, 460, 520, 240, 10, '#0f172a', true, '#10b981', 2);
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('STUDENT WORKSPACE (Role: student)', 70, 485);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px sans-serif';
  const studentPages = [
    'Workspace: Dashboard (Readiness Engine 85%, Stats, Enrolled Courses, Next Milestone)',
    'Workspace: Career Passport (Digital Verifiable Record - Coming Soon)',
    'Workspace: Learning Roadmap (Milestones & Syllabus Progression - Coming Soon)',
    'Workspace: P-CARE Score Breakdown (Technical 82%, Comm 71%, Projects 76%, Certs 68%)',
    'Workspace: Resume Builder & AI Career Coach (Interactive Career Help - Coming Soon)',
    'Explore: Courses Catalog (Curated External + Podar Syllabus Enrollment Tracking)',
    'Explore: Opportunities (Hackathons & Workshops), Internships, Placement Drives',
    'Portfolio: Student Projects (Social Post, Image Upload, Threaded Comments, Likes)',
    'Portfolio: Certificates (Credentials Upload & Badge), Profile & Settings (Avatar/Cover)'
  ];
  let sy = 510;
  studentPages.forEach(p => {
    ctx.fillText('•  ' + p, 70, sy);
    sy += 21;
  });

  // Admin Console (Bottom Right)
  roundRect(ctx, 620, 460, 530, 240, 10, '#0f172a', true, '#f59e0b', 2);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('EXECUTIVE ADMIN CONSOLE (Role: admin)', 640, 485);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px sans-serif';
  const adminPages = [
    'Dashboard: Executive Analytics Desk, KPI Counters, Clicks Overview, Activity Feed',
    'Student Directory: Roster vs Accounts, Search, Edit Modal, Excel Spreadsheet Import',
    'Student Deep-Dive: admin-student:{id} Full Profile & P-CARE Score Editor',
    'Course Management: Add Course, External Link Tracking, Live Click Logs',
    'Certificates Console: Student Submission Queue, Verify & Reject Actions',
    'Project Moderation: Social Feed Audit, User Reported Projects, Delete Violation',
    'Drives Desks: Opportunities, Internships, and Placement Drives Management',
    'System Desks: Administrators Directory, 2FA Phone Setting, Startup Page Toggle',
    'Admin Profile: Profile Photo Compression & Upload, Department & Role Editor'
  ];
  let admy = 510;
  adminPages.forEach(p => {
    ctx.fillText('•  ' + p, 640, admy);
    admy += 21;
  });

  // Connecting Lines
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;

  // From Entry to Public
  ctx.beginPath();
  ctx.moveTo(475, 130);
  ctx.lineTo(210, 130);
  ctx.lineTo(210, 200);
  ctx.stroke();

  // From Entry to Auth
  ctx.beginPath();
  ctx.moveTo(600, 155);
  ctx.lineTo(600, 200);
  ctx.stroke();

  // From Auth to Student
  ctx.beginPath();
  ctx.moveTo(520, 410);
  ctx.lineTo(520, 435);
  ctx.lineTo(310, 435);
  ctx.lineTo(310, 460);
  ctx.stroke();

  // From Auth to Admin
  ctx.beginPath();
  ctx.moveTo(680, 410);
  ctx.lineTo(680, 435);
  ctx.lineTo(885, 435);
  ctx.lineTo(885, 460);
  ctx.stroke();

  const outPath = path.resolve(__dirname, 'diagram_website_flowchart.png');
  fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
  console.log('Saved:', outPath);
}

// 3. DATABASE ENTITY-RELATIONSHIP (ER) DIAGRAM
function generateERDiagram() {
  const width = 1300;
  const height = 850;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Podar Pathways - Database Entity-Relationship (ER) Schema', 50, 45);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px sans-serif';
  ctx.fillText('Relational Architecture: 20 Tables in MariaDB / MySQL with Primary Keys, Foreign Keys and Cascades', 50, 70);

  // Entities
  const tables = [
    {
      name: 'students',
      x: 50, y: 100, w: 230, h: 260,
      pk: 'id (VARCHAR 64)',
      cols: ['name, phone, email', 'course, semester, branch', 'score, completion', 'avatar, cover, bio', 'skills, address, dob', 'passwordHash, status']
    },
    {
      name: 'programs (courses)',
      x: 340, y: 100, w: 230, h: 220,
      pk: 'id (VARCHAR 64)',
      cols: ['title, issuer', 'description, link', 'category, duration', 'badgeText, targetCourse', 'orderIndex, clicksCount']
    },
    {
      name: 'program_clicks',
      x: 340, y: 360, w: 230, h: 180,
      pk: 'id (VARCHAR 64)',
      cols: ['programId (FK)', 'studentId (FK)', 'studentName, phone', 'clickedAt (DATETIME)']
    },
    {
      name: 'certificates',
      x: 50, y: 400, w: 230, h: 220,
      pk: 'id (VARCHAR 64)',
      cols: ['studentId (FK)', 'studentName', 'programTitle', 'certificateImg (LONGTEXT)', 'certificateNumber', 'verifiedBy, status']
    },
    {
      name: 'project_posts',
      x: 630, y: 100, w: 230, h: 250,
      pk: 'id (VARCHAR 64)',
      cols: ['studentId (FK)', 'studentName, avatar', 'title, description', 'tech, demoUrl, githubUrl', 'likesCount, commentsCount', 'categoryId, status']
    },
    {
      name: 'project_comments',
      x: 630, y: 390, w: 230, h: 210,
      pk: 'id (VARCHAR 64)',
      cols: ['postId (FK)', 'studentId (FK)', 'studentName, avatar', 'comment (TEXT)', 'parentId (Self-FK)', 'createdAt']
    },
    {
      name: 'project_likes',
      x: 890, y: 100, w: 180, h: 140,
      pk: 'id (VARCHAR 64)',
      cols: ['postId (FK)', 'studentId (FK)', 'createdAt']
    },
    {
      name: 'project_bookmarks',
      x: 890, y: 260, w: 180, h: 140,
      pk: 'id (VARCHAR 64)',
      cols: ['postId (FK)', 'studentId (FK)', 'createdAt']
    },
    {
      name: 'project_images',
      x: 890, y: 420, w: 180, h: 160,
      pk: 'id (VARCHAR 64)',
      cols: ['postId (FK)', 'imageUrl (LONGTEXT)', 'caption', 'orderIndex']
    },
    {
      name: 'admins',
      x: 1090, y: 100, w: 170, h: 200,
      pk: 'id (VARCHAR 64)',
      cols: ['name, phone, email', 'passwordHash', 'department, role', 'avatar (MEDIUMTEXT)', 'lastLoginAt']
    },
    {
      name: 'email_otps',
      x: 1090, y: 330, w: 170, h: 180,
      pk: 'id (INT AUTO_INC)',
      cols: ['email, code', 'role (student/admin)', 'purpose, expiresAt', 'attempts, verifiedAt']
    },
    {
      name: 'tests & attendance',
      x: 630, y: 640, w: 440, h: 170,
      pk: 'tests.id / schedules.id',
      cols: [
        'tests -> test_submissions (studentId, score, answers, reviewed)',
        'schedules -> attendance (scheduleId, studentId, status, markedAt)',
        'notifications (studentId, title, message, isRead, type)',
        'settings (setting_key, setting_value)'
      ]
    }
  ];

  tables.forEach(t => {
    roundRect(ctx, t.x, t.y, t.w, t.h, 8, '#1e293b', true, '#0284c7', 1.5);

    // Header bar
    roundRect(ctx, t.x, t.y, t.w, 32, { tl: 8, tr: 8, bl: 0, br: 0 }, '#0369a1', false);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(t.name, t.x + 12, t.y + 21);

    // PK
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('PK: ' + t.pk, t.x + 12, t.y + 52);

    // Columns
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px sans-serif';
    let cy = t.y + 75;
    t.cols.forEach(c => {
      ctx.fillText(c, t.x + 12, cy);
      cy += 20;
    });
  });

  // Connecting Relationships
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);

  // students -> certificates
  ctx.beginPath();
  ctx.moveTo(165, 360);
  ctx.lineTo(165, 400);
  ctx.stroke();

  // programs -> program_clicks
  ctx.beginPath();
  ctx.moveTo(455, 320);
  ctx.lineTo(455, 360);
  ctx.stroke();

  // students -> project_posts
  ctx.beginPath();
  ctx.moveTo(280, 220);
  ctx.lineTo(630, 220);
  ctx.stroke();

  // project_posts -> project_comments
  ctx.beginPath();
  ctx.moveTo(745, 350);
  ctx.lineTo(745, 390);
  ctx.stroke();

  // project_posts -> project_likes
  ctx.beginPath();
  ctx.moveTo(860, 160);
  ctx.lineTo(890, 160);
  ctx.stroke();

  // project_posts -> project_bookmarks
  ctx.beginPath();
  ctx.moveTo(860, 290);
  ctx.lineTo(890, 290);
  ctx.stroke();

  // project_posts -> project_images
  ctx.beginPath();
  ctx.moveTo(860, 320);
  ctx.lineTo(875, 320);
  ctx.lineTo(875, 480);
  ctx.lineTo(890, 480);
  ctx.stroke();

  ctx.setLineDash([]); // Reset dash

  // Legend at bottom left
  roundRect(ctx, 50, 650, 520, 160, 8, '#0b1329', true, '#334155', 1);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('RELATIONSHIP & CARDINALITY LEGEND', 68, 675);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '11px sans-serif';
  ctx.fillText('• 1 : N (One-to-Many): students -> certificates, programs -> program_clicks', 68, 700);
  ctx.fillText('• 1 : N (One-to-Many): students -> project_posts -> project_comments / likes / images', 68, 725);
  ctx.fillText('• Self-Referencing FK: project_comments.parentId -> parent comment (Threaded replies)', 68, 750);
  ctx.fillText('• Integrity: CASCADE DELETE on project child entities when parent post is deleted', 68, 775);

  const outPath = path.resolve(__dirname, 'diagram_erd.png');
  fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
  console.log('Saved:', outPath);
}

// 4. AUTHENTICATION & SECURITY FLOWCHART
function generateAuthFlowDiagram() {
  const width = 1200;
  const height = 650;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Podar Pathways - Authentication, 2FA & Session Security Lifecycle', 50, 45);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px sans-serif';
  ctx.fillText('Dual Verification Protocols: Student College Roster Verification & Administrator Email 2FA', 50, 70);

  // Column 1: Student Flow
  roundRect(ctx, 50, 105, 520, 500, 10, '#1e293b', true, '#10b981', 2);
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('STUDENT AUTHENTICATION LIFECYCLE', 75, 140);

  const studentSteps = [
    { title: '1. Registration Entry', desc: 'Student enters mobile number on /signup' },
    { title: '2. College Roster Validation', desc: 'Checks against imported college roster list (Name & Mobile must match)' },
    { title: '3. OTP Generation & Dispatch', desc: '6-digit OTP generated, sent via SMS (or fast 123456 bypass on localhost)' },
    { title: '4. OTP Verification & Password Set', desc: 'Code verified in 10-min window; Student creates password (bcrypt hashed)' },
    { title: '5. Student Record Insertion', desc: 'Student record created in `students` table with initial P-CARE score' },
    { title: '6. Session Token Issuance', desc: 'Bearer session created; cookie & localStorage synchronized' },
    { title: '7. Workspace Access', desc: 'Student redirected to /dashboard with full workspace permissions' }
  ];

  let sY = 175;
  studentSteps.forEach(s => {
    roundRect(ctx, 75, sY, 470, 42, 6, '#0f172a', true, '#059669', 1);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(s.title, 90, sY + 18);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px sans-serif';
    ctx.fillText(s.desc, 90, sY + 33);
    sY += 50;
  });

  // Column 2: Admin 2FA Flow
  roundRect(ctx, 630, 105, 520, 500, 10, '#1e293b', true, '#a855f7', 2);
  ctx.fillStyle = '#c084fc';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('ADMINISTRATOR 2-FACTOR AUTHENTICATION', 655, 140);

  const adminSteps = [
    { title: '1. Step 1: Credential Verification', desc: 'Admin enters email and master password on /login' },
    { title: '2. Hash & Role Validation', desc: 'Password verified against `admins.passwordHash` via password_verify()' },
    { title: '3. Step 2: 2FA OTP Generation', desc: 'System generates secure 6-digit one-time code in `email_otps` table' },
    { title: '4. Email OTP Dispatch', desc: 'Code emailed to admin mailbox (with localhost fallback 123456)' },
    { title: '5. OTP Verification & Expiry Check', desc: 'Admin submits code on verification screen; validated within 10 minutes' },
    { title: '6. Executive Token Issuance', desc: 'PodarAuthMiddleware issues high-privilege executive bearer token' },
    { title: '7. Console Access', desc: 'Admin redirected to Executive Administration Console' }
  ];

  let aY = 175;
  adminSteps.forEach(a => {
    roundRect(ctx, 655, aY, 470, 42, 6, '#0f172a', true, '#9333ea', 1);
    ctx.fillStyle = '#e879f9';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(a.title, 670, aY + 18);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px sans-serif';
    ctx.fillText(a.desc, 670, aY + 33);
    aY += 50;
  });

  const outPath = path.resolve(__dirname, 'diagram_auth_flow.png');
  fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
  console.log('Saved:', outPath);
}

// Generate all diagrams
console.log('Generating system architecture diagrams...');
generateArchitectureDiagram();
generateFlowchartDiagram();
generateERDiagram();
generateAuthFlowDiagram();
console.log('All 4 diagrams generated successfully!');
