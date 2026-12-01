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

function generateInputDbFlowchart() {
  const width = 1450;
  const height = 980;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#060a14'; // Ultra-deep navy
  ctx.fillRect(0, 0, width, height);

  // Top Header Banner
  roundRect(ctx, 40, 20, 1370, 70, 8, '#0f172a', true, '#38bdf8', 1.5);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Podar Pathways - Complete Input Box to Database Data Lifecycle & Pipeline Flowchart', 60, 52);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px sans-serif';
  ctx.fillText('End-to-End Trace: UI Input Field -> Client Validation -> State -> API Dispatch -> Server Sanitization -> ORM -> MariaDB Storage -> UI Feedback', 60, 74);

  // 5 MAIN STAGES COLUMNS
  const columns = [
    {
      title: 'STAGE 1: UI INPUT FIELDS & FORMS',
      x: 40, y: 110, w: 255, h: 810,
      color: '#0f172a', border: '#38bdf8',
      cards: [
        {
          title: 'TEXT & NUMERIC INPUTS',
          badge: '<input type="text">',
          color: '#0284c7',
          items: [
            '• Student Full Name (`name`)',
            '• 10-Digit Mobile (`phone`)',
            '• Email Address (`email`)',
            '• Academic Branch & Section',
            '• Pincode (`pinCode`)',
            '• Course Title / Company Name'
          ]
        },
        {
          title: 'PASSWORDS & CREDENTIALS',
          badge: '<input type="password">',
          color: '#0369a1',
          items: [
            '• Password input with eye toggle',
            '• Confirm Password matching',
            '• Current Password verification',
            '• 6-digit OTP verification code'
          ]
        },
        {
          title: 'FILE & MEDIA PICKERS',
          badge: '<input type="file">',
          color: '#0284c7',
          items: [
            '• Cover Banner (16:9 campus)',
            '• Student Avatar image picker',
            '• Certificate document image',
            '• Project Showcase screenshots',
            '• Excel Roster file (`.xlsx`)'
          ]
        },
        {
          title: 'SELECTS & TEXTAREAS',
          badge: '<select>, <textarea>',
          color: '#0369a1',
          items: [
            '• Course Dropdown (BCA/MCA)',
            '• State & Cascading District',
            '• Bio & Career Goal textareas',
            '• Project Description & Tech pills'
          ]
        }
      ]
    },
    {
      title: 'STAGE 2: CLIENT PROCESSING & STATE',
      x: 315, y: 110, w: 260, h: 810,
      color: '#0f172a', border: '#a855f7',
      cards: [
        {
          title: 'EVENT LISTENERS & BINDING',
          badge: 'React Hooks',
          color: '#9333ea',
          items: [
            '• `onChange={(e) => ...}`',
            '• Two-way controlled inputs',
            '• `useState` form state objects',
            '• Custom validation debouncing',
            '• Real-time error state maps'
          ]
        },
        {
          title: 'CLIENT VALIDATION RULES',
          badge: 'formValidation.js',
          color: '#7e22ce',
          items: [
            '• Phone: Exactly 10 digits regex',
            '• Email: Standard RFC-5322 check',
            '• Password: Min 6 characters',
            '• Password match confirmation',
            '• Required fields empty checks',
            '• Non-empty trim operations'
          ]
        },
        {
          title: 'MEDIA PRE-PROCESSING',
          badge: 'Canvas / FileReader',
          color: '#9333ea',
          items: [
            '• FileReader: Read as Data URL',
            '• HTML5 Canvas 320x320 resize',
            '• Quality compression: 88% JPEG',
            '• Photo Filter style matrix',
            '• Aspect ratio cropping (16:9)'
          ]
        },
        {
          title: 'PAYLOAD SERIALIZATION',
          badge: 'api.js Client',
          color: '#7e22ce',
          items: [
            '• `JSON.stringify(payload)`',
            '• Bearer token header injection',
            '• `credentials: "same-origin"`',
            '• CSRF Token headers'
          ]
        }
      ]
    },
    {
      title: 'STAGE 3: GATEWAY & BACKEND VALIDATION',
      x: 595, y: 110, w: 265, h: 810,
      color: '#0f172a', border: '#10b981',
      cards: [
        {
          title: 'GATEWAY PROXY (router.php)',
          badge: 'Port 5000 Proxy',
          color: '#059669',
          items: [
            '• Intercepts `/api/*` requests',
            '• Strips control & dot characters',
            '• Proxies to Laravel on Port 8000',
            '• Or executes `public/api/index.php`',
            '• CORS security validation'
          ]
        },
        {
          title: 'SECURITY MIDDLEWARE',
          badge: 'PodarAuthMiddleware',
          color: '#047857',
          items: [
            '• Checks `personal_access_tokens`',
            '• Checks session cookie ID',
            '• Verifies student/admin status',
            '• Role enforcement check',
            '• Rejects 401 if unauthorized'
          ]
        },
        {
          title: 'BACKEND SANITIZATION',
          badge: 'validation.php',
          color: '#059669',
          items: [
            '• `trim()` on all text fields',
            '• `filter_var(..., FILTER_VALIDATE_EMAIL)`',
            '• Strip malicious HTML tags',
            '• SQL escape & type casting',
            '• Payload schema validation'
          ]
        },
        {
          title: 'BUSINESS LOGIC TRANSFORMS',
          badge: 'Services Layer',
          color: '#047857',
          items: [
            '• `password_hash($pwd, BCRYPT)`',
            '• 6-digit OTP code generator',
            '• Excel Roster student matching',
            '• Fast localhost bypass (`123456`)',
            '• Timestamp generator (`NOW()`)'
          ]
        }
      ]
    },
    {
      title: 'STAGE 4: ORM & DATABASE PERSISTENCE',
      x: 880, y: 110, w: 260, h: 810,
      color: '#0f172a', border: '#f59e0b',
      cards: [
        {
          title: 'ELOQUENT ORM MODELS',
          badge: 'ActiveRecord',
          color: '#d97706',
          items: [
            '• `Student::updateOrCreate()`',
            '• `ProjectPost::create()`',
            '• `Certificate::create()`',
            '• `ProgramClick::create()`',
            '• Model `$fillable` protection'
          ]
        },
        {
          title: 'PDO PREPARED STATEMENTS',
          badge: 'SQL Security',
          color: '#b45309',
          items: [
            '• Parameterized query binding',
            '• Zero SQL injection vulnerability',
            '• `INSERT INTO students ...`',
            '• `UPDATE project_posts ...`',
            '• `DELETE FROM certificates ...`'
          ]
        },
        {
          title: 'TRANSACTION ENGINE',
          badge: 'InnoDB ACID',
          color: '#d97706',
          items: [
            '• `DB::beginTransaction()`',
            '• Atomic project + images commit',
            '• Foreign key cascade validation',
            '• `DB::commit()` or `rollBack()`',
            '• Audit timestamp update'
          ]
        },
        {
          title: 'TARGET MARIADB TABLES',
          badge: '20 Tables (utf8mb4)',
          color: '#b45309',
          items: [
            '• `students` (40 columns)',
            '• `project_posts` (18 columns)',
            '• `certificates` (7 columns)',
            '• `programs` & `program_clicks`',
            '• `email_otps` (10 columns)'
          ]
        }
      ]
    },
    {
      title: 'STAGE 5: RETURN PIPELINE & UI FEEDBACK',
      x: 1160, y: 110, w: 250, h: 810,
      color: '#0f172a', border: '#34d399',
      cards: [
        {
          title: 'JSON RESPONSE ENVELOPE',
          badge: 'Server Output',
          color: '#059669',
          items: [
            '• `{ success: true, ... }`',
            '• Sanitized model record returned',
            '• Auth token / Session cookie set',
            '• Or `{ success: false, error }`'
          ]
        },
        {
          title: 'HTTP STATUS CODES',
          badge: 'REST Standard',
          color: '#047857',
          items: [
            '• 200 OK: Fetch / Update success',
            '• 201 Created: New post/student',
            '• 400 Bad Request: Invalid input',
            '• 401 Unauthorized: Session dead',
            '• 403 Forbidden: Role disallowed'
          ]
        },
        {
          title: 'REACT STATE UPDATES',
          badge: 'Client Sync',
          color: '#059669',
          items: [
            '• Update local React state',
            '• Sync to `localStorage`',
            '• Optimistic UI heart/like update',
            '• Prepend new post to feed',
            '• Update P-CARE gauge score'
          ]
        },
        {
          title: 'UI TOAST & MODAL CLOSURE',
          badge: 'User Confirmation',
          color: '#047857',
          items: [
            '• Show Toast: "Profile saved!"',
            '• Show Toast: "Project published!"',
            '• Close modal & unlock body scroll',
            '• Clear input box field values',
            '• Focus return for accessibility'
          ]
        }
      ]
    }
  ];

  columns.forEach(col => {
    // Stage Container Box
    roundRect(ctx, col.x, col.y, col.w, col.h, 10, '#0a101f', true, col.border, 1.5);

    // Stage Title
    ctx.fillStyle = col.border;
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(col.title, col.x + 12, col.y + 26);

    let curY = col.y + 40;
    col.cards.forEach(card => {
      const cardHeight = card.items.length * 18 + 50;
      roundRect(ctx, col.x + 10, curY, col.w - 20, cardHeight, 7, '#131e36', true, card.color, 1.2);

      // Card Header
      roundRect(ctx, col.x + 10, curY, col.w - 20, 26, { tl: 7, tr: 7, bl: 0, br: 0 }, card.color, false);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(card.title, col.x + 18, curY + 17);

      // Badge
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'italic 9px sans-serif';
      ctx.fillText(card.badge, col.x + col.w - 110, curY + 17);

      // Items
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10px sans-serif';
      let iy = curY + 44;
      card.items.forEach(it => {
        ctx.fillStyle = it.startsWith('•') ? '#ffffff' : '#94a3b8';
        ctx.fillText(it, col.x + 18, iy);
        iy += 18;
      });

      curY += cardHeight + 10;
    });
  });

  // Connecting directional arrows between stages
  function drawFlowArrow(x1, y1, x2, y2, color) {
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
  }

  // Draw arrows across columns
  drawFlowArrow(295, 230, 315, 230, '#38bdf8');
  drawFlowArrow(295, 430, 315, 430, '#38bdf8');
  drawFlowArrow(295, 630, 315, 630, '#38bdf8');

  drawFlowArrow(575, 330, 595, 330, '#a855f7');
  drawFlowArrow(575, 730, 595, 730, '#a855f7');

  drawFlowArrow(860, 330, 880, 330, '#10b981');
  drawFlowArrow(860, 730, 880, 730, '#10b981');

  drawFlowArrow(1140, 330, 1160, 330, '#f59e0b');
  drawFlowArrow(1140, 730, 1160, 730, '#f59e0b');

  // Bottom Return Ribbon
  roundRect(ctx, 40, 930, 1370, 35, 6, '#0f172a', true, '#34d399', 1.5);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('◄ COMPLETE FEEDBACK LOOP: Form Input -> Client Validation -> State -> API -> Server Validation -> Bcrypt/Transforms -> MariaDB -> Toast & UI Update', 60, 952);

  const outPath = path.resolve(__dirname, 'diagram_input_db_flow.png');
  fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
  console.log('Saved Input-to-Database Flowchart to:', outPath);
}

generateInputDbFlowchart();
