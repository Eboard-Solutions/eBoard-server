export const baseTemplate = (content: string, previewText?: string) =>
  `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>eBoard</title>
  ${previewText ? `<span style="display:none !important;font-size:1px;color:#ffffff;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">${previewText}</span>` : ''}
  <style>
    body { margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f6f9; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #1a237e 0%, #283593 100%); padding: 24px 32px; text-align: center; }
    .header h1 { color: #ffffff; margin: 0; font-size: 28px; font-weight: 700; letter-spacing: 1px; }
    .body { padding: 32px; color: #333333; line-height: 1.6; }
    .body h2 { color: #1a237e; margin-top: 0; font-size: 22px; }
    .body p { margin: 12px 0; font-size: 15px; }
    .btn { display: inline-block; padding: 12px 32px; background: #1a237e; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px; margin: 16px 0; }
    .btn:hover { background: #283593; }
    .info-box { background: #f0f4ff; border-left: 4px solid #1a237e; padding: 16px; margin: 16px 0; border-radius: 0 6px 6px 0; }
    .info-box p { margin: 4px 0; }
    .footer { background: #f4f6f9; padding: 20px 32px; text-align: center; font-size: 12px; color: #888888; border-top: 1px solid #e8e8e8; }
    .divider { border: none; border-top: 1px solid #eee; margin: 24px 0; }
    .highlight { color: #1a237e; font-weight: 600; }
    .code { background: #f0f4ff; padding: 8px 16px; border-radius: 4px; font-family: monospace; font-size: 18px; letter-spacing: 2px; font-weight: 700; color: #1a237e; display: inline-block; margin: 8px 0; }
  </style>
</head>
<body>
  <div style="padding: 24px 16px;">
    <div class="container">
      <div class="header">
        <h1>eBoard</h1>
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
