export const baseTemplate = (content: string, previewText?: string) => {
  const logoUrl = process.env.EBOARD_LOGO_URL;

  const headerBrand = logoUrl
    ? `<div class="brand"><img src="${logoUrl}" alt="eBoard" class="logo" /><span class="brand-text">EBOARD SOFTWARE SOLUTIONS</span></div>`
    : '<h1 class="brand-text">EBOARD SOFTWARE SOLUTIONS</h1>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>eBoard</title>
  ${previewText ? `<span style="display:none !important;font-size:1px;color:#ffffff;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">${previewText}</span>` : ''}
  <style>
    body { margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f3f7fb; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 18px; overflow: hidden; box-shadow: 0 18px 45px rgba(15, 23, 42, 0.16); }
    .header { background: radial-gradient(circle at 0% 0%, #22c55e 0%, #0ea5e9 40%, #0f172a 100%); padding: 24px 32px; text-align: center; }
    .brand { display: inline-flex; align-items: center; justify-content: center; gap: 12px; }
    .logo { height: 44px; width: 44px; border-radius: 12px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.45); object-fit: contain; background: rgba(15, 23, 42, 0.8); padding: 4px; }
    .brand-text { color: #e2f3ff; margin: 0; font-size: 18px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; }
    .body { padding: 32px; color: #020617; line-height: 1.6; background: radial-gradient(circle at top left, rgba(56, 189, 248, 0.05), transparent 55%); }
    .body h2 { color: #0f172a; margin-top: 0; font-size: 22px; }
    .body p { margin: 12px 0; font-size: 15px; }
    .btn { display: inline-block; padding: 12px 32px; background: linear-gradient(90deg, #0ea5e9, #14b8a6, #22c55e); color: #ffffff !important; text-decoration: none; border-radius: 999px; font-weight: 600; font-size: 15px; margin: 16px 0; box-shadow: 0 10px 25px rgba(8, 47, 73, 0.35); }
    .btn:hover { background: linear-gradient(90deg, #0284c7, #0d9488, #16a34a); }
    .info-box { background: #ecfeff; border-left: 4px solid #0ea5e9; padding: 16px; margin: 16px 0; border-radius: 0 12px 12px 0; }
    .info-box p { margin: 4px 0; }
    .footer { background: #0b1220; padding: 20px 32px; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid rgba(148, 163, 184, 0.35); }
    .divider { border: none; border-top: 1px solid #e5e7eb; margin: 24px 0; }
    .highlight { color: #0ea5e9; font-weight: 600; }
    .code { background: #0f172a; padding: 8px 16px; border-radius: 999px; font-family: monospace; font-size: 16px; letter-spacing: 0.16em; font-weight: 700; color: #e0f2fe; display: inline-block; margin: 8px 0; }
  </style>
</head>
<body>
  <div style="padding: 24px 16px;">
    <div class="container">
      <div class="header">
        ${headerBrand}
      </div>
      <div class="body">
        ${content}
      </div>
      <div class="footer">
        <p>&copy; ${new Date().getFullYear()} eBoard. All rights reserved.</p>
        <p>This is an automated message. Please do not reply to this email.</p>
      </div>
    </div>
  </div>
</body>
</html>
`;
};
