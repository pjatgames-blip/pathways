import json
import math
import os
import re
from pathlib import Path

from PIL import Image
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / 'docs' / 'website-screenshots'
OUT = ROOT / 'WEBSITE.docx'
manifest = json.loads((SHOTS / 'capture-manifest.json').read_text(encoding='utf-8'))
stitched = json.loads((SHOTS / 'stitched-capture-manifest.json').read_text(encoding='utf-8'))


def stitch_pages():
    for record in stitched:
        files = record['files']
        images = [Image.open(SHOTS / f).convert('RGB') for f in files]
        css_h = record['height']
        css_v = record['viewport']
        scale_y = images[0].height / css_v
        target_h = max(images[0].height, round(css_h * scale_y))
        canvas = Image.new('RGB', (images[0].width, target_h), 'white')
        ys = record['scrollPositions']
        for i, im in enumerate(images):
            if i == 0:
                top = 0
                global_y = 0
            else:
                overlap_css = max(0, ys[i - 1] + css_v - ys[i])
                top = min(im.height, round(overlap_css * scale_y))
                global_y = round(ys[i] * scale_y) + top
            usable = min(im.height - top, target_h - global_y)
            if usable > 0:
                canvas.paste(im.crop((0, top, im.width, top + usable)), (0, global_y))
        dest = SHOTS / f"{record['slug']}-{record['mode']}-fullpage.png"
        canvas.save(dest, optimize=True)
        record['stitchedFile'] = dest.name
    (SHOTS / 'stitched-capture-manifest.json').write_text(json.dumps(stitched, indent=2), encoding='utf-8')


stitch_pages()


def shade(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:fill'), fill)
    tc_pr.append(shd)


def cell_border(cell, color='D7E2EE', size='6'):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    borders = tc_pr.first_child_found_in('w:tcBorders')
    if borders is None:
        borders = OxmlElement('w:tcBorders')
        tc_pr.append(borders)
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        tag = 'w:' + edge
        el = borders.find(qn(tag))
        if el is None:
            el = OxmlElement(tag)
            borders.append(el)
        el.set(qn('w:val'), 'single')
        el.set(qn('w:sz'), size)
        el.set(qn('w:color'), color)


def set_cell_text(cell, text, *, bold=False, color='243247', size=9.2, align=None):
    cell.text = ''
    p = cell.paragraphs[0]
    if align is not None:
        p.alignment = align
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.line_spacing = 1.08
    r = p.add_run(str(text))
    r.bold = bold
    r.font.name = 'Aptos'
    r.font.size = Pt(size)
    r.font.color.rgb = RGBColor.from_string(color)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement('w:tblHeader')
    tbl_header.set(qn('w:val'), 'true')
    tr_pr.append(tbl_header)


def add_table(doc, headers, rows, widths=None, font_size=8.6):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_repeat_table_header(table.rows[0])
    for i, h in enumerate(headers):
        set_cell_text(table.rows[0].cells[i], h, bold=True, color='FFFFFF', size=font_size)
        shade(table.rows[0].cells[i], '153768')
        cell_border(table.rows[0].cells[i], '153768')
    for ri, row in enumerate(rows):
        cells = table.add_row().cells
        for i, value in enumerate(row):
            set_cell_text(cells[i], value, size=font_size)
            shade(cells[i], 'F3F7FB' if ri % 2 == 0 else 'FFFFFF')
            cell_border(cells[i])
    if widths:
        for row in table.rows:
            for i, width in enumerate(widths):
                row.cells[i].width = Inches(width)
    return table


def add_field(paragraph, instr):
    r = OxmlElement('w:r')
    begin = OxmlElement('w:fldChar')
    begin.set(qn('w:fldCharType'), 'begin')
    code = OxmlElement('w:instrText')
    code.set(qn('xml:space'), 'preserve')
    code.text = instr
    sep_r = OxmlElement('w:r')
    sep = OxmlElement('w:fldChar')
    sep.set(qn('w:fldCharType'), 'separate')
    tx = OxmlElement('w:t')
    tx.text = '1'
    sep_r.append(sep)
    sep_r.append(tx)
    end_r = OxmlElement('w:r')
    end = OxmlElement('w:fldChar')
    end.set(qn('w:fldCharType'), 'end')
    end_r.append(end)
    paragraph._p.append(r)
    r.append(begin)
    paragraph._p.append(OxmlElement('w:r'))
    paragraph._p[-1].append(code)
    paragraph._p.append(sep_r)
    paragraph._p.append(end_r)


def add_page_field(footer_p):
    footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = footer_p.add_run('PODAR PATHWAYS  •  WEBSITE REFERENCE     |     PAGE ')
    run.font.name = 'Aptos'
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(97, 116, 139)
    add_field(footer_p, 'PAGE')
    run = footer_p.add_run(' OF ')
    run.font.name = 'Aptos'
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(97, 116, 139)
    add_field(footer_p, 'NUMPAGES')


def set_repeat_headers(section):
    hp = section.header.paragraphs[0]
    hp.text = 'PODAR PATHWAYS     /     WEBSITE & SYSTEM REFERENCE'
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for run in hp.runs:
        run.font.name = 'Aptos'
        run.font.size = Pt(8)
        run.font.color.rgb = RGBColor(97, 116, 139)
    add_page_field(section.footer.paragraphs[0])


doc = Document()
section = doc.sections[0]
section.top_margin = Inches(.62)
section.bottom_margin = Inches(.62)
section.left_margin = Inches(.67)
section.right_margin = Inches(.67)
set_repeat_headers(section)

styles = doc.styles
styles['Normal'].font.name = 'Aptos'
styles['Normal'].font.size = Pt(9.5)
styles['Normal'].font.color.rgb = RGBColor(36, 50, 71)
styles['Normal'].paragraph_format.space_after = Pt(5)
styles['Normal'].paragraph_format.line_spacing = 1.1
for stylename, size, col in [('Title', 30, '153768'), ('Heading 1', 21, '153768'), ('Heading 2', 15, '176B87'), ('Heading 3', 11.5, '243247')]:
    st = styles[stylename]
    st.font.name = 'Aptos Display' if stylename != 'Normal' else 'Aptos'
    st.font.size = Pt(size)
    st.font.bold = True
    st.font.color.rgb = RGBColor.from_string(col)
    st.paragraph_format.keep_with_next = True
    st.paragraph_format.space_before = Pt(13 if stylename != 'Title' else 0)
    st.paragraph_format.space_after = Pt(5)

figure_n = 0


def add_caption(text):
    global figure_n
    figure_n += 1
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(7)
    p.paragraph_format.keep_together = True
    r = p.add_run(f'Figure {figure_n}. {text}')
    r.italic = True
    r.font.name = 'Aptos'
    r.font.size = Pt(8)
    r.font.color.rgb = RGBColor(88, 105, 128)


def add_pic(path, width=6.45, caption=None):
    path = Path(path)
    if not path.exists():
        p = doc.add_paragraph(f'[Screenshot unavailable: {path.name}]')
        p.runs[0].italic = True
        return
    im = Image.open(path)
    aspect = im.height / im.width
    max_h = 8.05
    w = min(width, max_h / aspect)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.keep_together = True
    p.add_run().add_picture(str(path), width=Inches(w))
    if caption:
        add_caption(caption)


def bullet(text, level=0):
    p = doc.add_paragraph(style='List Bullet' if level == 0 else 'List Bullet 2')
    p.paragraph_format.space_after = Pt(2)
    p.add_run(text)
    return p


def note_box(title, body, tone='EAF3FC'):
    t = doc.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    c = t.cell(0, 0)
    shade(c, tone)
    cell_border(c, 'B6C9DE')
    c.text = ''
    p = c.paragraphs[0]
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run(title)
    r.bold = True
    r.font.color.rgb = RGBColor.from_string('153768')
    r.font.size = Pt(9.5)
    p2 = c.add_paragraph(body)
    p2.paragraph_format.space_after = Pt(0)
    p2.paragraph_format.line_spacing = 1.08
    for r in p2.runs:
        r.font.size = Pt(9)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def flow_table(steps, title='Flow'):
    doc.add_heading(title, level=3)
    for i, step in enumerate(steps):
        table = doc.add_table(rows=1, cols=1)
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        c = table.cell(0, 0)
        set_cell_text(c, step, bold=(i == 0), color='153768' if i in (0, len(steps)-1) else '243247', size=9.1, align=WD_ALIGN_PARAGRAPH.CENTER)
        shade(c, 'E6F1FA' if i in (0, len(steps)-1) else 'F7FAFD')
        cell_border(c, 'B7CDE1')
        if i < len(steps) - 1:
            p = doc.add_paragraph('↓')
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.space_before = Pt(0)
            p.runs[0].font.color.rgb = RGBColor(23, 107, 135)
            p.runs[0].font.size = Pt(11)


def headings_from_ax(ax):
    out = []
    for line in ax.splitlines():
        m = re.search(r'heading\s+(.+?), Value:', line)
        if m:
            val = m.group(1).strip()
            if val not in out:
                out.append(val)
    return out


def controls_from_ax(ax):
    fields, buttons, links = [], [], []
    for line in ax.splitlines():
        s = line.strip()
        if re.search(r'text field|text entry area|checkbox|pop up button|combo box|slider|spin button|radio button|file chooser', s, re.I):
            fields.append(re.sub(r'^\d+\s+', '', s))
        elif re.search(r'\bbutton\b', s, re.I):
            buttons.append(re.sub(r'^\d+\s+', '', s))
        elif re.search(r'\blink\b', s, re.I):
            links.append(re.sub(r'^\d+\s+', '', s))
    return list(dict.fromkeys(fields)), list(dict.fromkeys(buttons)), list(dict.fromkeys(links))


records = {r['slug']: r for r in manifest['desktop']}
mobile_records = {r['slug']: r for r in manifest['mobile']}
shot_pages = {(r['slug'], r['mode']): r for r in stitched}


def section_flow_for_public(slug):
    return {
        'home': ['Visitor opens /', 'Site checks the configured start view', 'Sign-in gateway shown', 'Choose student, admin, or registration', 'Continue to the selected account flow'],
        'about': ['Visitor opens /about', 'PublicApplication resolves the public route', 'PublicSite renders the About view', 'Reader uses header/footer navigation or “Let’s connect”', 'Destination route loads'],
        'why-us': ['Visitor opens /why-us', 'PublicApplication resolves the public route', 'PublicSite renders the four-step overview and P-CARE note', 'Reader selects a header/footer link or “Let’s connect”', 'Destination route loads'],
        'contact': ['Visitor opens /contact', 'PublicApplication renders the Contact view', 'Reader enters name, email, category, and message', 'Browser validates required fields', '“Prepare email draft” hands content to the configured email app; no website API send is indicated'],
        'privacy-policy': ['Visitor opens /privacy-policy', 'PublicApplication resolves the public route', 'On-page contents links target privacy sections', 'Reader reviews information-use sections', 'Contact link opens the mail app'],
        'developer-credits': ['Visitor opens /developer-credits', 'PublicApplication resolves the public route', 'Team section links jump to supervision, development, or wider-team anchors', 'Reader uses site navigation to continue'],
        'login': ['Visitor opens /login on production', 'Production currently renders the marketing landing page', 'Hero links open /why-us or /about', 'Header/footer links navigate to public pages or the sign-in gateway'],
        'signup': ['Visitor opens /signup', 'Student registration form loads', 'Enter college-enrolled email and request OTP', 'Enter six OTP digits and set/confirm password', 'Submit registration', 'Success: session/dashboard; error: visible validation or API message'],
    }.get(slug, ['Open route', 'Render page', 'Use page controls', 'Navigate or submit', 'Show success or error feedback'])


def feature_component(slug):
    mapping = {
        'courses': 'CourseCatalog.jsx', 'projects': 'ProjectsPlatform.jsx', 'score': 'PCareScoreBreakdown.jsx / pcareScoreModel.js',
        'resume': 'ResumeBuilder.jsx', 'coach': 'AICareerCoach.jsx', 'roadmap': 'LearningRoadmap.jsx',
        'passport': 'DigitalCareerPassport.jsx', 'profile': 'ProfileSettings.jsx', 'notifications': 'Notifications.jsx',
        'opportunities': 'ExploreViews.jsx / AdminManageViews.jsx', 'internships': 'ExploreViews.jsx / AdminManageViews.jsx',
        'placements': 'ExploreViews.jsx / AdminManageViews.jsx', 'certificates': 'CourseCatalog.jsx / AdminManageViews.jsx',
        'students': 'AdminManageViews.jsx', 'admins': 'AdminManageViews.jsx', 'startup-page': 'AdminStartupSettingsView.jsx',
        'admin-profile': 'ProfileSettings.jsx', 'dashboard': 'main.jsx workspace shell', 'admin-student': 'AdminManageViews.jsx',
    }
    return mapping.get(slug, 'main.jsx workspace shell')


def api_group(slug, admin=False):
    maps = {
        'dashboard': 'GET /api/auth/session; student context: GET /api/students/{id}; admin roster: GET /api/students',
        'courses': 'GET /api/programs; GET /api/certificates; POST /api/programs/{id}/click; admin create/update/delete /api/programs',
        'projects': 'GET/POST /api/projects; /api/projects/categories; /api/projects/{id}/like, bookmark, comments, report; admin reports/stats routes',
        'certificates': 'GET/POST /api/certificates; PUT /api/certificates/{id}/verify; public verify /api/certificates/verify/{certificateNumber}',
        'opportunities': 'Program/content routes may use /api/programs; confirm exact binding in the feature view before changing it',
        'internships': 'Program/content routes may use /api/programs; confirm exact binding in the feature view before changing it',
        'placements': 'Schedules and program content are available through /api/schedules and /api/programs; confirm page-specific calls in the view',
        'passport': 'Student profile and certificate data endpoints: /api/students/{id}, /api/students/{id}/certificates',
        'roadmap': 'No dedicated roadmap endpoint is registered in backend/routes/api.php; route appears to rely on client feature/state',
        'score': 'No dedicated score endpoint is registered; score logic is in pcareScoreModel.js, with student records via /api/students/{id}',
        'resume': 'No dedicated résumé endpoint is registered in the API route file; document stored fields only after verifying persistence in ResumeBuilder.jsx',
        'coach': 'No dedicated AI coach endpoint is registered; `AICareerCoach.jsx` is the client feature module',
        'profile': 'GET/PUT /api/students/{id}; password POST /api/students/{id}/change-password',
        'notifications': 'GET /api/notifications; PUT /api/notifications/{id}/read and /read-all; DELETE /api/notifications/{id} and /clear/read',
        'students': 'GET/POST /api/students; POST /api/students/import-csv; GET/PUT/DELETE /api/students/{id}',
        'admin-student': 'GET/PUT/DELETE /api/students/{id}; GET /api/students/{id}/certificates and /test-submissions',
        'admins': 'GET/POST /api/admins; GET/PUT/DELETE /api/admins/{id}',
        'admin-profile': 'GET/PUT /api/admins/{id}',
        'startup-page': 'GET /api/settings/start-page; PUT /api/settings/start-page',
    }
    return maps.get(slug, 'Shared API routes are listed in backend/routes/api.php. No dedicated endpoint is established by the route map for this screen.')


def db_group(slug):
    maps = {
        'dashboard': 'students, programs, program_clicks, certificates, notifications; admin views also use schedules and attendance where applicable',
        'courses': 'programs and program_clicks; certificates may also be read for course completion context',
        'projects': 'project_categories, project_posts, project_images, project_likes, project_comments, project_bookmarks, project_reports, project_notifications',
        'certificates': 'certificates; students referenced by studentId',
        'opportunities': 'programs; click activity may be represented in program_clicks',
        'internships': 'programs or schedules depending on the view operation; confirm implementation before schema changes',
        'placements': 'schedules and attendance; content listings may be in programs',
        'passport': 'students, certificates, programs and program_clicks as profile/history sources',
        'roadmap': 'settings and student profile/state if persisted; no roadmap table exists in database.sql',
        'score': 'students activity/profile fields; rubric calculation lives in pcareScoreModel.js',
        'resume': 'students profile fields if used; no résumé-specific table appears in database.sql',
        'coach': 'student profile context; no coach conversation table appears in database.sql',
        'profile': 'students or admins depending on active role',
        'notifications': 'notifications; project_notifications may be used by project activity separately',
        'students': 'students; roster and import data are represented in student records/settings by implementation',
        'admin-student': 'students, programs/program_clicks, certificates, test_submissions, attendance',
        'admins': 'admins and email_otps',
        'admin-profile': 'admins',
        'startup-page': 'settings',
    }
    return maps.get(slug, 'Database table use depends on active feature module; see the schema map in this document.')


# Cover page
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(40)
logo = ROOT / 'public' / 'images' / 'brand' / 'pathways-logo.jpeg'
if logo.exists():
    p.add_run().add_picture(str(logo), width=Inches(1.25))
p = doc.add_paragraph(style='Title')
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.add_run('WEBSITE')
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('Visual Website & Developer Reference')
r.font.size = Pt(17)
r.font.color.rgb = RGBColor(23, 107, 135)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('Podar Pathways  •  Production pages captured 24 November 2026')
r.font.size = Pt(10)
r.font.color.rgb = RGBColor(88, 105, 128)
doc.add_paragraph()
note_box('How to read this guide', 'Production screenshots come from https://podarpathways.com. The local source tree was inspected separately for route, React component, API and database mapping. When the live route requires an authenticated session, its real sign-in gateway is shown and the protected screen is explicitly marked unavailable. The running local preview could not be reached from this environment.', 'EAF4F5')
add_table(doc, ['Coverage', 'What is included'], [
    ['Live site', 'Public production routes, sign-in choices, student/admin credential forms, password recovery, signup, contact dropdown, mobile navigation, desktop and mobile screenshots.'],
    ['Protected application', 'Route-by-route flows and source/API/schema map; actual content screenshots are unavailable without an authenticated account.'],
    ['System design', 'Master navigation, React component map, Laravel API groups, MySQL/MariaDB table map, data relationships and success/error handling.'],
], [1.4, 5.2])
doc.add_page_break()

# Contents
doc.add_heading('Contents', level=1)
toc_lines = [
    '1. Website master flowchart and route map',
    '2. Production screenshot index',
    '3. Individual page documentation',
    '   Public and account pages: home, about, why us, contact, privacy, credits, marketing, signup',
    '   Student workspace: dashboard, courses, projects, certificates, opportunities, internships, placements, passport, roadmap, score, résumé, coach, profile, notifications',
    '   Administrator console: dashboard, students, student detail, courses, certificates, projects, opportunities, internships, placements, administrators, startup settings, admin profile',
    '4. Frontend, backend API and database connections',
    '5. Success, validation and error states',
    '6. Screenshot inventory and implementation notes',
]
for line in toc_lines:
    p = doc.add_paragraph(line)
    p.paragraph_format.space_after = Pt(5)
doc.add_page_break()

# Master flowchart
doc.add_heading('1. Website master flowchart and route map', level=1)
doc.add_paragraph('The route map below combines the production URLs observed during screenshot capture with the paths defined in the local client router. The source/production mismatch is called out in the index so developers do not assume both environments expose identical screens.')
flow_table([
    'Browser opens a route (production: podarpathways.com; local preview: Vite client)',
    'Client route parser resolves pathname, query parameters and role',
    'Public route → PublicApplication → PublicSite page; check session only to offer workspace shortcut',
    'Protected route → Workspace → restore same-origin session with GET /api/auth/session',
    'No session → Student/Admin sign-in gateway; authenticated student/admin → role-specific page',
    'Page action → frontend validation/state → same-origin /api/* request where implemented',
    'PHP/Laravel route → controller/service → MariaDB tables → JSON response',
    'Success → update page/state and notify; failure → inline message/toast/error boundary',
], '1.1 Shared request and navigation flow')
doc.add_heading('1.2 Route families', level=2)
add_table(doc, ['Family', 'Routes in source', 'Access / observed state'], [
    ['Public information', '/, /about, /why-us, /contact, /privacy-policy, /developer-credits', 'Source `PublicApplication` / `PublicSite`; production pages captured.'],
    ['Account', '/login, /signup', 'Source `Auth.jsx`; production root gateway and `/signup` registration captured. Production `/login` currently renders the marketing landing page.'],
    ['Student workspace', '/dashboard, /courses, /projects, /certificates, /opportunities, /internships, /placements, /passport, /roadmap, /score, /resume, /coach, /profile, /notifications', 'Authenticated session required; direct production request returned sign-in gateway.'],
    ['Administrator', '/admin, /admin/students, /admin/student/:id, /admin/courses, /admin/certificates, /admin/projects, /admin/opportunities, /admin/internships, /admin/placements, /admin/admins, /admin/start-page, /admin/profile', 'Admin role required; direct route content not reached during capture.'],
    ['Public API views', '/api/certificates/verify/:certificateNumber; /api/students/:id/public-certificates', 'Registered as API routes; no separate rendered page screenshot was confirmed.'],
], [1.25, 3.0, 2.35], 8.1)
note_box('Observed source/live mismatch', 'The current local router treats `/login` as an authentication page and `/` as the public home route. On the production site, `/` showed a split sign-in gateway and `/login` showed the marketing landing page. Capture dates and route behavior are recorded here; reconcile deployment versions before assuming the two route maps are identical.', 'FFF6E7')

# Screenshot index
doc.add_heading('2. Production screenshot index', level=1)
doc.add_paragraph('Screenshots are real browser captures from the production website. Long pages are stitched from successive, overlapping viewport captures so the complete scrollable page is preserved. Each stitched image is embedded in readable page-width segments; the original viewport captures are retained in `docs/website-screenshots/`.')
add_table(doc, ['Page', 'Desktop full page', 'Mobile view', 'Special state'], [
    ['Home / sign-in gateway', 'Captured', 'Captured', 'Student and admin sign-in forms; reset-password form'],
    ['About', 'Captured', 'Captured', 'Campus image in page capture'],
    ['Why Us', 'Captured', 'Captured', 'Four-step feature layout'],
    ['Contact', 'Captured', 'Captured', 'Input fields and category dropdown'],
    ['Privacy policy', 'Captured', 'Captured', 'Section anchor navigation'],
    ['Developer credits', 'Captured', 'Captured', 'Team anchor links and graphics'],
    ['Marketing landing (/login)', 'Captured', 'Captured', 'Video panel showed unavailable media in capture'],
    ['Signup', 'Captured', 'Captured', 'Email, six OTP digits, password and confirm fields'],
    ['Protected student/admin pages', 'Unavailable behind sign-in', 'Unavailable behind sign-in', 'Observed sign-in gateway attached to each page flow'],
], [1.75, 1.15, 1.0, 2.7], 8)


# Page data, actual public pages first
public_specs = [
    ('home', 'Home / Sign-in Gateway', '/', 'Public root entry; actual production screen offers Student Workspace, Admin Console, and registration.'),
    ('about', 'About Podar Pathways', '/about', 'Purpose, values, activity-score limitation, and contact call to action.'),
    ('why-us', 'Why Podar Pathways', '/why-us', 'Four connected steps: explore, learn, create evidence, keep milestones; includes a P-CARE limitation.'),
    ('contact', 'Contact', '/contact', 'Contact email and form with name, email, category and message; prepare-email action is client-to-mail-app, not a website send.'),
    ('privacy-policy', 'Privacy Policy', '/privacy-policy', 'Page index links to six policy topics, followed by section content and contact link.'),
    ('developer-credits', 'Developer Credits', '/developer-credits', 'Supervision, development and wider-team sections with anchor navigation.'),
    ('login', 'Marketing Landing (production /login)', '/login', 'Marketing hero, approach, capabilities, campus video and contact call to action; source router maps this path to Auth.'),
    ('signup', 'Student Registration', '/signup', 'College-enrolled email, six OTP cells, new password, confirmation and visibility controls.'),
]


def add_fullpage_screenshot(slug, label):
    rec = shot_pages.get((slug, 'desktop'))
    if not rec or 'stitchedFile' not in rec:
        note_box('Full-page screenshot unavailable', 'No complete live capture could be confirmed for this route.', 'FFF0E8')
        return
    img_path = SHOTS / rec['stitchedFile']
    with Image.open(img_path) as im:
        w, h = im.size
        # Split into safe-height strips; each remains an unaltered region of the stitched live capture.
        max_px = int(w * 7.65 / 6.45)
        count = math.ceil(h / max_px)
        for i in range(count):
            y1 = i * max_px
            y2 = min(h, (i + 1) * max_px)
            if count == 1:
                part = img_path
            else:
                part = SHOTS / f'{slug}-desktop-fullpage-part-{i+1:02d}.png'
                im.crop((0, y1, w, y2)).save(part, optimize=True)
            add_pic(part, width=6.45, caption=f'{label} — full-page capture, segment {i+1} of {count}')


def page_api_table(slug, role):
    comp = feature_component(slug)
    endpoint = api_group(slug, role == 'Admin')
    tables = db_group(slug)
    add_table(doc, ['Connection', 'Source-level mapping'], [
        ['Frontend components', comp + '; route shell in `main.jsx`, route parsing in `router.js`'],
        ['Backend API', endpoint],
        ['Database', tables],
    ], [1.45, 5.15], 8.2)


def add_public_page(slug, name, url, description):
    record = records[slug]
    ax = record.get('accessibility', '')
    headings = headings_from_ax(ax)
    fields, buttons, links = controls_from_ax(ax)
    doc.add_page_break()
    doc.add_heading(f'3.{public_specs.index((slug, name, url, description))+1} {name.upper()}', level=1)
    p = doc.add_paragraph()
    r = p.add_run(f'Page name and URL: {name} — https://podarpathways.com{url}')
    r.bold = True
    doc.add_paragraph(description)
    doc.add_heading('Full-page website screenshot', level=2)
    add_fullpage_screenshot(slug, name)
    doc.add_heading('Page layout flowchart', level=2)
    flow_table(section_flow_for_public(slug), 'Layout / route flow')
    doc.add_heading('Section-by-section breakdown', level=2)
    if headings:
        for i, heading in enumerate(headings, 1):
            bullet(f'{i}. {heading}')
    else:
        bullet('Displayed headings could not be read from the browser accessibility view.')
    doc.add_heading('Important section screenshots', level=2)
    view = SHOTS / f'{slug}-desktop-view.png'
    if view.exists():
        add_pic(view, width=6.35, caption=f'{name} — desktop header, navigation and first visible content')
    mobile = SHOTS / f'{slug}-mobile-full.png'
    if mobile.exists():
        add_pic(mobile, width=3.15, caption=f'{name} — responsive mobile viewport')
    if slug == 'contact':
        add_pic(SHOTS / 'contact-category-dropdown.png', width=6.0, caption='Contact — category dropdown state')
    if slug == 'signup':
        add_pic(SHOTS / 'signup-desktop-view.png', width=6.2, caption='Registration form — visible email, OTP and password controls')
    if slug == 'home':
        for filename, label in [('login-student-form.png', 'Student sign-in fields'), ('login-admin-form.png', 'Administrator sign-in fields'), ('login-forgot-password.png', 'Password recovery form')]:
            add_pic(SHOTS / filename, width=6.15, caption=f'{name} — {label}')
    doc.add_heading('Detailed input field documentation', level=2)
    if fields:
        for item in fields:
            bullet(item)
    else:
        bullet('No data-entry fields are exposed on the captured route.')
    if slug == 'contact':
        bullet('Required fields shown live: Your name, Your email, Your message. Category options: General enquiry; Account and sign-in; Courses and learning; Projects and certificates; Privacy and account information.')
    if slug == 'signup':
        bullet('Six separate one-time-password digit fields; email must match the college roster. OTP was not requested or submitted during capture.')
        bullet('New password and confirmation; visibility checkboxes toggle masking.')
    doc.add_heading('Buttons and clickable elements', level=2)
    for item in buttons[:18]:
        bullet(item)
    for item in links[:14]:
        bullet(item)
    if not buttons and not links:
        bullet('No interactive links or buttons were visible in the captured page state.')
    doc.add_heading('User interaction flowchart', level=2)
    flow_table(section_flow_for_public(slug), 'Observed interaction')
    doc.add_heading('Frontend component connections', level=2)
    component = {'home': 'PublicApplication.jsx → PublicSite.jsx; source route metadata: publicRouting.js and router.js',
                 'about': 'PublicApplication.jsx → PublicSite.jsx → public content/media helpers',
                 'why-us': 'PublicApplication.jsx → PublicSite.jsx → public content/media helpers',
                 'contact': 'PublicApplication.jsx → PublicSite.jsx; form action uses email draft handoff',
                 'privacy-policy': 'PublicApplication.jsx → PublicSite.jsx; local anchor navigation',
                 'developer-credits': 'PublicApplication.jsx → PublicSite.jsx; developerCredits.js',
                 'login': 'Production page rendered as PublicSite landing page; local source maps /login to Auth.jsx. Version alignment required.',
                 'signup': 'Workspace authentication flow → Auth.jsx → formValidation.js / validation helpers'}[slug]
    doc.add_paragraph(component)
    doc.add_heading('Backend API connections', level=2)
    if slug == 'contact':
        doc.add_paragraph('The page text says “Prepare email draft”; no contact-submit API was observed or found in the client route map. The action prepares an email in the visitor’s email application.')
    elif slug in ('about', 'why-us', 'privacy-policy', 'developer-credits', 'login'):
        doc.add_paragraph('PublicApplication may request GET /api/auth/session to decide whether to show a workspace shortcut. The page content itself is static/client-rendered; no page-specific API write was observed.')
    elif slug in ('home', 'signup'):
        doc.add_paragraph('Auth/session API family from source: GET /api/auth/session; POST /api/auth/student/send-otp; POST /api/auth/student/register; POST /api/auth/student/login; POST /api/auth/student/forgot-password/send-otp; POST /api/auth/student/forgot-password/reset; POST /api/auth/admin/login-step1; POST /api/auth/admin/verify-otp.')
    doc.add_heading('Database connections', level=2)
    doc.add_paragraph('Public content does not directly bind to a database table in the browser. Account actions use server-side authentication and student/admin records as described in the data map.')
    doc.add_heading('Success and error states', level=2)
    states = {
        'home': 'Success: student/admin auth view or registration view opens. Error: credential/API response shown through Auth feedback; public root can still render without session.',
        'contact': 'Success: email draft prepared in the selected mail application. Error: required-field validation or email-app handoff issue; website does not display a send confirmation because it does not send the message.',
        'signup': 'Success: registration API returns session and the client can enter the workspace. Error: invalid roster email/OTP/password or API error is shown in the auth form.',
        'login': 'Success: CTA opens selected public page. Error: video area was unavailable in this browser capture; other page content remained visible.',
    }.get(slug, 'Success: destination anchor or route loads. Error: route/API error is handled by the application shell; no page-specific error state was triggered during read-only capture.')
    doc.add_paragraph(states)


# Public page documentation
doc.add_heading('3. Individual page documentation', level=1)
doc.add_paragraph('Each page begins with its name and URL, then the real production screenshot, an editable layout flow, visible section inventory, control documentation, interaction flow, and source/API/data mapping. For protected routes, screenshots show the observed sign-in gateway and explicitly state that the actual workspace screen was not reachable without a session.')
for spec in public_specs:
    add_public_page(*spec)


# Protected routes from src/router.js
protected = [
    ('dashboard', 'Student Dashboard', '/dashboard', 'Student', 'Summary cards, readiness/profile activity and workspace navigation. Exact live card values and table rows could not be observed without a session.'),
    ('courses', 'Course Catalog', '/courses', 'Student', 'Published course/program list, enrollment or external-link actions and certificate context.'),
    ('projects', 'Student Projects', '/projects', 'Student', 'Project feed, categories, post details, comments, likes, bookmarks, reports and notifications.'),
    ('certificates', 'Certificates', '/certificates', 'Student', 'Certificate list/upload/status; public verification is a separate API route.'),
    ('opportunities', 'Opportunities', '/opportunities', 'Student', 'Opportunity listings and outbound actions; page-specific content is gated.'),
    ('internships', 'Internships', '/internships', 'Student', 'Internship listings and application links; page-specific content is gated.'),
    ('placements', 'Placements', '/placements', 'Student', 'Placement drive/schedule content and eligibility context; page-specific content is gated.'),
    ('passport', 'Digital Career Passport', '/passport', 'Student', 'Career-history view assembled from profile, learning and achievement features.'),
    ('roadmap', 'Learning Roadmap', '/roadmap', 'Student', 'Learning steps and milestone organization; no roadmap-specific API/table appears in route/schema inventory.'),
    ('score', 'P-CARE Score', '/score', 'Student', 'Score breakdown driven by the local P-CARE model and student activity/profile values.'),
    ('resume', 'Resume Builder', '/resume', 'Student', 'Resume authoring module; exact editor fields and persistence need an authenticated page view.'),
    ('coach', 'AI Career Coach', '/coach', 'Student', 'Rule-based career guidance component in source; exact live prompt and result view gated.'),
    ('profile', 'Student Profile and Settings', '/profile', 'Student', 'Profile editing, avatar/profile data and account settings module.'),
    ('notifications', 'Notifications', '/notifications', 'Student', 'Notification list with read, clear-read and remove actions.'),
    ('dashboard', 'Administrator Dashboard', '/admin', 'Admin', 'Admin overview route; visible dashboard cards were not available without admin session.'),
    ('students', 'Student Directory', '/admin/students', 'Admin', 'Roster import, search, student account list, edit fields and student-detail navigation in AdminManageViews.jsx.'),
    ('admin-student', 'Administrator Student Detail', '/admin/student/:id', 'Admin', 'Student metrics and detail fields; dynamic student identifier comes from the route.'),
    ('courses', 'Course Management', '/admin/courses', 'Admin', 'Create/edit/delete program content and inspect click data where enabled.'),
    ('certificates', 'Certificate Review', '/admin/certificates', 'Admin', 'Review/verify certificate records and remove records where permitted.'),
    ('projects', 'Project Moderation', '/admin/projects', 'Admin', 'Review reports, project status and moderation actions.'),
    ('opportunities', 'Opportunity Management', '/admin/opportunities', 'Admin', 'Manage opportunity/program content.'),
    ('internships', 'Internship Management', '/admin/internships', 'Admin', 'Manage internship postings and application links.'),
    ('placements', 'Placement Management', '/admin/placements', 'Admin', 'Manage schedules/placement content and attendance when applicable.'),
    ('admins', 'Administrator Directory', '/admin/admins', 'Admin', 'Admin account list and role/department profile management.'),
    ('startup-page', 'Startup Page Settings', '/admin/start-page', 'Admin', 'Choose which start view is served; backed by /api/settings/start-page.'),
    ('admin-profile', 'Administrator Profile', '/admin/profile', 'Admin', 'Administrator profile image and account fields.'),
]

gate_img = SHOTS / 'home-desktop-view.png'
for i, (slug, name, path, role, desc) in enumerate(protected, 9):
    doc.add_page_break()
    doc.add_heading(f'3.{i} {name.upper()}', level=1)
    doc.add_paragraph(f'Page name and URL: {name} — https://podarpathways.com{path}')
    doc.add_paragraph(f'Role: {role}. Source-backed summary: {desc}')
    doc.add_heading('Full-page screenshot', level=2)
    note_box('Protected screen screenshot unavailable', f'The production URL was opened directly without an authenticated {role.lower()} session. The application returned its real sign-in gateway. The feature screen itself is not represented by a fabricated image; use the attached gateway screenshot to see the observed access state.', 'FFF4E6')
    add_pic(gate_img, width=6.15, caption=f'{name} — actual production sign-in gateway observed when opening {path}')
    doc.add_heading('Page layout flowchart', level=2)
    flow_table([
        f'Open {path}',
        'router.js parses route and role',
        f'Workspace checks session and role ({role.lower()})',
        'No matching session → sign-in gateway; authorized session → render page component',
        f'Feature component: {feature_component(slug)}',
        'Read/update feature state and request the mapped API where implemented',
        'Render updated page or visible error/empty state',
    ], 'Route and render flow')
    doc.add_heading('Section-by-section breakdown', level=2)
    bullet('Source-level feature summary: ' + desc)
    bullet('The exact production section headings, cards, tables, tabs and modal placement were not visible while signed out; treat control-level details as unverified until reviewed with the appropriate session.')
    doc.add_heading('Important section screenshot', level=2)
    bullet('Protected page capture: unavailable. The sign-in gateway screenshot above is the real route response. Shared responsive gateway views are included in the public/account screenshot section.')
    doc.add_heading('Detailed input field documentation', level=2)
    if slug == 'students' and role == 'Admin':
        bullet('Source reveals spreadsheet upload (.xlsx/.xls/.csv), account search, roster search, and editable Name, Phone, Course, Semester, Goal and Readiness score. This control set is from AdminManageViews.jsx and was not shown in a production screenshot.')
    elif slug == 'courses' and role == 'Admin':
        bullet('Source view includes course title, description, external course link and optional course image. Exact required rules should be checked in AdminManageViews.jsx before implementing changes.')
    elif slug == 'projects':
        bullet('Source module supports project content, category, comments and report flows. Exact field set is not asserted here because the screen could not be reached in production.')
    else:
        bullet('Exact rendered fields and validation rules are not confirmed from the protected production screen.')
    doc.add_heading('Buttons and clickable elements', level=2)
    bullet('Route navigation uses the workspace sidebar/header and feature-module actions; exact live labels are not observable without the role session.')
    bullet('Source-level actions vary by page; see the mapped component and API family below.')
    doc.add_heading('User interaction flowchart', level=2)
    flow_table([
        f'{role} opens {path}',
        'Session restore / role check',
        f'Authorized {role.lower()}? → NO: show sign-in gateway and preserve route intent where supported',
        'YES → render feature page and load its records',
        'User selects page action or submits validated form',
        'API success → update view/toast; API failure → inline error/toast and preserve retry context',
    ], 'User and access flow')
    doc.add_heading('Frontend component connections', level=2)
    doc.add_paragraph(f"router.js → main.jsx workspace shell → {feature_component(slug)}. Shared auth and route state are in Auth.jsx, PublicApplication.jsx and router.js as applicable.")
    doc.add_heading('Backend API connections', level=2)
    doc.add_paragraph(api_group(slug, role == 'Admin'))
    doc.add_paragraph('API route definitions: backend/routes/api.php. Public PHP API entry/router also exists under public/api; confirm deployed gateway routing when diagnosing production behavior.')
    doc.add_heading('Database connections', level=2)
    doc.add_paragraph(db_group(slug))
    doc.add_paragraph('The SQL schema uses id fields and indexes for several logical links. The checked database.sql does not declare FOREIGN KEY constraints; do not treat these links as enforced relational constraints without checking the deployed schema.')
    doc.add_heading('Success and error states', level=2)
    doc.add_paragraph('Success: authenticated feature loads and actions update the view when server returns success. Errors: session/role denial, validation failure, network/API response or empty state. Exact copy and modal appearance require an authenticated page review.')


# Shared architecture and backend details
doc.add_page_break()
doc.add_heading('4. Frontend, backend API and database connections', level=1)
doc.add_heading('4.1 Frontend component connections', level=2)
flow_table([
    'index.html → src/entry.jsx (React mount, error boundary, toast container)',
    'PublicApplication.jsx → router.js / publicRouting.js',
    'Public route → PublicSite.jsx + public content, media and stylesheet modules',
    'Private route → lazy-loaded main.jsx workspace shell + feature components',
    "Feature data → fetch('/api/...') / requestJson() → JSON response",
    'Shared state + visible status → React view, toast or error boundary',
], 'Editable frontend component flow')
add_table(doc, ['Concern', 'Source files', 'Responsibility'], [
    ['App entry', 'src/entry.jsx', 'Mount, lazy workspace, error boundary and toast UI.'],
    ['Routing', 'src/router.js; src/publicRouting.js; src/PublicApplication.jsx', 'Path parsing, title updates, history navigation, public/private split and session-aware public links.'],
    ['Public site', 'src/PublicSite.jsx; src/publicSiteContent.js; src/publicMedia.js; src/public-site.css', 'Public page rendering, content and assets.'],
    ['Auth', 'src/Auth.jsx; src/formValidation.js; src/validation.js', 'Student/admin sign-in, registration, OTP and recovery flows.'],
    ['Feature components', 'CourseCatalog.jsx; ProjectsPlatform.jsx; ProfileSettings.jsx; Notifications.jsx; LearningRoadmap.jsx; DigitalCareerPassport.jsx; AICareerCoach.jsx; ResumeBuilder.jsx', 'Student modules.'],
    ['Admin components', 'AdminManageViews.jsx; AdminStartupSettingsView.jsx', 'Management and startup setting views.'],
], [1.3, 2.55, 3.0], 8.2)

doc.add_heading('4.2 Backend architecture diagram', level=2)
flow_table([
    'React client — same-origin HTTP requests to /api/*',
    'Deployment routing — root router.php or public/api/router.php forwards/dispatches API paths',
    'Laravel API routes — backend/routes/api.php groups routes by auth, students, programs, projects, certificates, notifications, assessments, schedules and admins',
    'Controller / model layer — App/Http/Controllers/Api and Eloquent models',
    'MariaDB / MySQL — database.sql defines 20 tables',
    'JSON result → client validation/state → view feedback',
], 'Editable backend request flow')
note_box('Deployment note', 'The repository contains both a Laravel backend route file and a PHP API implementation under public/api. This document maps the checked source files but does not assume which backend is active for every production request. Confirm the deployed router and database before changing a live endpoint.', 'FFF6E7')

doc.add_heading('4.3 Backend API groups', level=2)
add_table(doc, ['API group', 'Registered endpoint patterns / purpose'], [
    ['System', 'GET /api/health; GET /api/settings; GET/PUT /api/settings/start-page; PUT /api/settings/admin-phone'],
    ['Auth', 'GET /api/auth/session; POST /api/auth/logout; student send-OTP/register/login/forgot-password; admin login-step1/verify-OTP; resend-OTP/direct-login'],
    ['Students', 'GET/POST /api/students; POST /api/students/import-csv; GET/PUT/DELETE /api/students/{id}; password, certificates and test-submission subroutes'],
    ['Programs/courses', 'List, create, show, update, delete, click tracking and click history under /api/programs and /api/courses'],
    ['Projects', 'Posts, categories, comments, likes, bookmarks, reports, moderation statistics and project notifications under /api/projects'],
    ['Certificates', 'List/create/verify/delete; public certificate verify and public student certificate views'],
    ['Notifications', 'List, mark read, read all, delete, clear read'],
    ['Assessment/schedule', 'Tests, submissions/review, schedules, attendance marking and summary'],
    ['Administrators', 'List/create/show/update/delete under /api/admins'],
], [1.45, 5.15], 8.15)

doc.add_heading('4.4 Database relationship map', level=2)
doc.add_paragraph('The following map reflects table names and id columns in database.sql. Relationship arrows are logical key references inferred from field names; the checked SQL file defines indexes but no SQL FOREIGN KEY clauses.')
flow_table([
    'students → certificates; students → program_clicks; students → project_posts',
    'project_posts → project_images / project_likes / project_comments / project_bookmarks / project_reports / project_notifications',
    'project_comments.parentId → project_comments.id (threaded reply reference)',
    'programs → program_clicks; tests → test_submissions',
    'schedules → attendance; admins → email_otps by role/account identifier; settings stores app configuration',
], 'Editable logical data relationships')
db_tables = ['students', 'admins', 'email_otps', 'certificates', 'notifications', 'settings', 'project_categories', 'project_posts', 'project_images', 'project_likes', 'project_comments', 'project_bookmarks', 'project_reports', 'project_notifications', 'programs', 'program_clicks', 'tests', 'test_submissions', 'schedules', 'attendance']
rows = []
for start in range(0, len(db_tables), 4):
    rows.append(db_tables[start:start+4] + [''] * max(0, 4-len(db_tables[start:start+4])))
add_table(doc, ['Table', 'Table', 'Table', 'Table'], rows, [1.65, 1.65, 1.65, 1.65], 8.5)

doc.add_heading('5. Success, validation and error states', level=1)
add_table(doc, ['Layer', 'Success', 'Error / fallback'], [
    ['Client validation', 'Form can proceed when required fields and formats pass.', 'Field-level validation or auth-form message; correct input and retry.'],
    ['Authentication', 'Server confirms identity/session; route goes to the appropriate workspace.', 'Invalid credentials, OTP or expired session returns a message; protected route stays gated.'],
    ['API request', 'JSON response updates relevant screen/state.', 'requestJson() uses server error/message text or an HTTP-status fallback; invalid JSON response is treated as an error.'],
    ['Database operation', 'Controller returns saved/read record and view refreshes.', 'Server/API failure is surfaced to the view; exact transaction behavior depends on controller/model.'],
    ['App rendering', 'Page renders within React tree.', 'entry.jsx ErrorBoundary shows “Something went wrong”, reload and clear-cache/sign-in actions.'],
    ['Public contact form', 'Email draft opens in visitor mail app.', 'Required fields fail validation or mail app does not open; no website-send success is claimed.'],
], [1.35, 2.55, 3.05], 8.1)

doc.add_heading('6. Screenshot inventory and implementation notes', level=1)
doc.add_paragraph('All screenshot images in this guide were captured from the live production website in a browser on 24 November 2026. Desktop captures use a 1280 × 720 target viewport where supported; mobile captures use a 390 × 844 responsive target. The browser renderer returned a 1265 × 712 desktop image and a 375 × 812 mobile image for several routes; original pixels are retained.')
doc.add_paragraph('The authenticated student and administrator page bodies, dashboard cards/tables, private tabs and private modals are not available in the screenshots because no session was present. The guide marks those pages as unavailable and supplies source-backed route, component, API and schema mapping instead of imitating a page.')
doc.add_paragraph('The local preview server announced a start, but local browser navigation timed out and direct local HTTP access was denied in the environment. Production browser routes remained accessible, so actual screenshots were obtained from the published site. Keep screenshots and claims aligned with the release currently deployed.')
doc.add_paragraph('Source references used: src/router.js; src/publicRouting.js; src/PublicApplication.jsx; src/PublicSite.jsx; src/Auth.jsx; src/api.js; src/entry.jsx; feature component files; backend/routes/api.php; public/api/router.php; database.sql.')

# Metadata and update fields on open
doc.core_properties.title = 'Podar Pathways Website Visual and Developer Reference'
doc.core_properties.subject = 'Production screenshots, routes, user flows, components, APIs and database map'
doc.core_properties.author = 'Podar Pathways Documentation'
settings = doc.settings._element
update = OxmlElement('w:updateFields')
update.set(qn('w:val'), 'true')
settings.append(update)
doc.save(OUT)
print(OUT)
