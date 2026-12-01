const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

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
  ctx.lineTo(x + radius.tl);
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

function generateBackendMappingDiagram() {
  const width = 1400;
  const height = 980;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#080d1a'; // Deep space slate
  ctx.fillRect(0, 0, width, height);

  // Top Header Banner
  roundRect(ctx, 40, 25, 1320, 65, 8, '#0f172a', true, '#38bdf8', 1.5);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Podar Pathways - Complete Backend Architecture & Request-to-Database Mapping Flowchart', 60, 58);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px sans-serif';
  ctx.fillText('End-to-End Pipeline: Client HTTP -> Router Gateway -> Middleware -> Controllers -> Business Logic -> ORM -> 20 Database Tables', 60, 78);

  // STAGE COLUMNS CONFIGURATION
  // We will draw 4 main horizontal lanes or 4 columns of the lifecycle
  const stages = [
    {
      title: '1. CLIENT REQUEST & GATEWAY',
      x: 40, y: 110, w: 300, h: 810,
      color: '#1e293b', border: '#38bdf8',
      boxes: [
        {
          title: 'REACT 19 SPA CLIENT',
          badge: 'Presentation',
          color: '#0284c7',
          items: ['api.js / fetch() Client', 'Headers: Content-Type: application/json', 'Authorization: Bearer <token>', 'Credentials: same-origin (Cookie)', 'Payload: JSON Query / Body']
        },
        {
          title: 'router.php (PORT 5000)',
          badge: 'Gateway / Proxy',
          color: '#0ea5e9',
          items: ['Captures incoming REQUEST_URI', 'Blocks dotfiles & dangerous paths', 'Serves dist/ static assets', 'SPA Fallback -> dist/index.html', 'Intercepts /api and /api/*']
        },
        {
          title: 'DUAL BACKEND DISPATCHER',
          badge: 'Runtime Switch',
          color: '#38bdf8',
          items: ['A. Laravel 12 API (routes/api.php)', 'B. public/api/index.php (LAMP/cPanel)', 'Full parity across all 78 endpoints', 'Unified DB & Session compatibility']
        }
      ]
    },
    {
      title: '2. ROUTING & MIDDLEWARE',
      x: 370, y: 110, w: 320, h: 810,
      color: '#1e293b', border: '#a855f7',
      boxes: [
        {
          title: 'ROUTE GROUPS & PREFIXES',
          badge: 'routes/api.php',
          color: '#9333ea',
          items: [
            '/api/auth/* (OTP, Login, 2FA, Session)',
            '/api/students/* (CRUD, Import, Profile)',
            '/api/programs/* & /courses/* (Clicks)',
            '/api/certificates/* (Upload, Verify)',
            '/api/projects/* (Feed, Likes, Comments)',
            '/api/tests/* (MCQ Submissions)',
            '/api/schedules/* (Attendance)',
            '/api/admins/* & /api/settings/*'
          ]
        },
        {
          title: 'PodarAuthMiddleware PIPELINE',
          badge: 'Security Layer',
          color: '#a855f7',
          items: [
            '1. Sanctum Bearer Token check',
            '   -> queries personal_access_tokens',
            '2. Laravel Session Cookie check',
            '   -> verifies session ID in store',
            '3. Database User status verification',
            '   -> status == "active" constraint',
            '4. Role Verification: student vs admin',
            '5. Injects $request->attributes->auth'
          ]
        }
      ]
    },
    {
      title: '3. CONTROLLERS & LOGIC ENGINES',
      x: 720, y: 110, w: 320, h: 810,
      color: '#1e293b', border: '#10b981',
      boxes: [
        {
          title: 'API CONTROLLERS (10)',
          badge: 'Business Actions',
          color: '#059669',
          items: [
            'AuthController: OTP & 2FA handlers',
            'StudentController: Directory & Profile',
            'ProgramController: Course click logger',
            'CertificateController: Verification stamp',
            'ProjectController: Social feed & likes',
            'ScheduleController: Event attendance',
            'TestController: Assessment evaluation',
            'AdminController: Admin user accounts',
            'NotificationController: Dispatches',
            'SystemController: Settings & health'
          ]
        },
        {
          title: 'CORE BUSINESS SERVICE ENGINES',
          badge: 'Domain Logic',
          color: '#10b981',
          items: [
            '• OTP Engine: 6-digit code, 10m TTL',
            '• Mailer / SMS: FastSMS / PHPMailer',
            '• Security: Bcrypt cost factor 12',
            '• Excel Engine: Roster column matcher',
            '• Click Tracker: Atomic clicks count',
            '• Image Engine: 320px Canvas compressor',
            '• P-CARE Model: 4-Pillar algorithm'
          ]
        }
      ]
    },
    {
      title: '4. ELOQUENT ORM & DATABASE',
      x: 1070, y: 110, w: 290, h: 810,
      color: '#1e293b', border: '#f59e0b',
      boxes: [
        {
          title: 'ELOQUENT DATA MODELS (21)',
          badge: 'Object-Relational',
          color: '#d97706',
          items: [
            'Student, Admin, EmailOtp',
            'Certificate, Notification, Setting',
            'Program, ProgramClick',
            'ProjectPost, ProjectCategory',
            'ProjectImage, ProjectLike',
            'ProjectComment, ProjectBookmark',
            'ProjectReport, ProjectNotification',
            'Test, TestSubmission',
            'ScheduleEvent, Attendance'
          ]
        },
        {
          title: 'MARIADB 10.4 / MYSQL (20)',
          badge: 'ACID Persistence',
          color: '#f59e0b',
          items: [
            'students (40 cols, PK: id)',
            'admins (13 cols, PK: id)',
            'email_otps (10 cols, PK: id)',
            'certificates (7 cols, PK: id)',
            'project_posts (18 cols, PK: id)',
            'project_comments (9 cols, PK: id)',
            'project_likes / bookmarks',
            'programs & program_clicks',
            'tests & test_submissions',
            'schedules & attendance'
          ]
        }
      ]
    }
  ];

  stages.forEach(s => {
    // Stage Container Box
    roundRect(ctx, s.x, s.y, s.w, s.h, 10, '#0f172a', true, s.border, 1.5);

    // Stage Title
    ctx.fillStyle = s.border;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(s.title, s.x + 14, s.y + 28);

    let curY = s.y + 44;
    s.boxes.forEach(b => {
      const boxHeight = b.items.length * 20 + 55;
      roundRect(ctx, s.x + 12, curY, s.w - 24, boxHeight, 8, '#1e293b', true, b.color, 1.5);

      // Header inside box
      roundRect(ctx, s.x + 12, curY, s.w - 24, 28, { tl: 8, tr: 8, bl: 0, br: 0 }, b.color, false);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(b.title, s.x + 22, curY + 18);

      // Badge
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'italic 10px sans-serif';
      ctx.fillText(`[${b.badge}]`, s.x + s.w - 95, curY + 18);

      // Items list
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px sans-serif';
      let itemY = curY + 46;
      b.items.forEach(it => {
        ctx.fillStyle = it.startsWith('•') || it.startsWith(' ') ? '#cbd5e1' : '#ffffff';
        ctx.fillText(it, s.x + 24, itemY);
        itemY += 19;
      });

      curY += boxHeight + 14;
    });
  });

  // Connecting directional arrows between stages
  function drawStageArrow(x1, y1, x2, y2, color, label) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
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

    if (label) {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(label, (x1 + x2) / 2 - 20, y1 - 8);
    }
  }

  // Arrows across stages
  drawStageArrow(340, 320, 370, 320, '#38bdf8', 'HTTP');
  drawStageArrow(340, 500, 370, 500, '#38bdf8', 'Proxy');
  drawStageArrow(690, 320, 720, 320, '#a855f7', 'Route');
  drawStageArrow(690, 600, 720, 600, '#a855f7', 'Auth OK');
  drawStageArrow(1040, 320, 1070, 320, '#10b981', 'ORM');
  drawStageArrow(1040, 600, 1070, 600, '#10b981', 'Query');

  // Bottom Response Flow Ribbon
  roundRect(ctx, 40, 930, 1320, 35, 6, '#0f172a', true, '#34d399', 1.5);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('◄ RETURN PIPELINE: JSON Response Envelope { success: true, data: [...] } | HTTP 200/201/400/401/403/404/500 | Cookies & Token Headers', 60, 952);

  const outPath = path.resolve(__dirname, 'diagram_backend_mapping.png');
  fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
  console.log('Saved Backend Mapping Diagram to:', outPath);
}

generateBackendMappingDiagram();
