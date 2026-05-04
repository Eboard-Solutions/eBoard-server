export const baseTemplate = (content: string, previewText?: string) => {
  const logoUrl = process.env.EBOARD_LOGO_URL;

  const headerBrand = logoUrl
    ? `<div class="brand"><img src="${logoUrl}" alt="eBoard" class="logo" /><span class="brand-text">EBOARD</span></div>`
    : '<h1 class="brand-text">EBOARD</h1>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>eBoard</title>
  ${previewText ? `<span style="display:none !important;font-size:1px;color:#ffffff;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">${previewText}</span>` : ''}
  <style>
    * { margin: 0; padding: 0; }
    body { 
      margin: 0; 
      padding: 0; 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif; 
      background-color: #f8fafc; 
      color: #1e293b;
      line-height: 1.6;
    }
    .container { 
      max-width: 600px; 
      margin: 0 auto; 
      background: #ffffff; 
      border-radius: 12px; 
      overflow: hidden; 
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07), 0 10px 13px rgba(0, 0, 0, 0.1);
    }
    .header { 
      background: linear-gradient(135deg, #0ea5e9 0%, #06b6d4 50%, #10b981 100%);
      padding: 32px 24px; 
      text-align: center; 
      border-bottom: 4px solid #0284c7;
    }
    .brand { 
      display: inline-flex; 
      align-items: center; 
      justify-content: center; 
      gap: 12px; 
    }
    .logo { 
      height: 48px; 
      width: 48px; 
      border-radius: 10px; 
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15); 
      object-fit: contain; 
      background: rgba(255, 255, 255, 0.95); 
      padding: 6px; 
    }
    .brand-text { 
      color: #ffffff; 
      margin: 0; 
      font-size: 24px; 
      font-weight: 700; 
      letter-spacing: -0.5px;
    }
    .body { 
      padding: 40px 32px; 
      color: #334155; 
      line-height: 1.8;
    }
    .body h2 { 
      color: #0f172a; 
      margin: 0 0 16px 0; 
      font-size: 24px; 
      font-weight: 700;
      line-height: 1.3;
    }
    .body h3 { 
      color: #1e40af; 
      margin: 20px 0 12px 0; 
      font-size: 16px; 
      font-weight: 600;
    }
    .body p { 
      margin: 12px 0; 
      font-size: 15px; 
      color: #475569;
    }
    .body ol, .body ul {
      color: #475569;
      font-size: 15px;
    }
    .body ol li, .body ul li {
      margin: 8px 0;
      line-height: 1.6;
    }
    .btn { 
      display: inline-block; 
      padding: 14px 40px; 
      background: linear-gradient(135deg, #0ea5e9 0%, #06b6d4 100%);
      color: #ffffff !important; 
      text-decoration: none; 
      border-radius: 8px; 
      font-weight: 600; 
      font-size: 15px; 
      margin: 20px 0; 
      box-shadow: 0 4px 12px rgba(14, 165, 233, 0.4);
      transition: all 0.2s ease;
      border: none;
      cursor: pointer;
    }
    .btn:hover { 
      background: linear-gradient(135deg, #0284c7 0%, #0891b2 100%);
      box-shadow: 0 6px 16px rgba(14, 165, 233, 0.5);
      text-decoration: none;
      transform: translateY(-2px);
    }
    .feature-section {
      background: #f1f5f9;
      border-left: 4px solid #0ea5e9;
      padding: 20px;
      margin: 20px 0;
      border-radius: 0 8px 8px 0;
    }
    .feature-section p {
      margin: 8px 0;
    }
    .info-box { 
      background: #ecfdf5; 
      border-left: 4px solid #10b981; 
      padding: 16px 20px; 
      margin: 20px 0; 
      border-radius: 0 8px 8px 0;
    }
    .info-box p { 
      margin: 8px 0; 
      font-size: 14px;
      color: #065f46;
    }
    .info-box ul {
      margin: 12px 0;
      padding-left: 20px;
    }
    .info-box strong {
      color: #047857;
    }
    .footer { 
      background: #0f172a; 
      padding: 24px 32px; 
      text-align: center; 
      font-size: 12px; 
      color: #94a3b8; 
      border-top: 1px solid #1e293b;
    }
    .footer p {
      margin: 6px 0;
      line-height: 1.6;
    }
    .divider { 
      border: none; 
      border-top: 2px solid #e2e8f0; 
      margin: 24px 0;
    }
    .highlight { 
      color: #0ea5e9; 
      font-weight: 600;
    }
    .code { 
      background: #1e293b; 
      padding: 12px 20px; 
      border-radius: 6px; 
      font-family: 'Monaco', 'Courier New', monospace; 
      font-size: 18px; 
      letter-spacing: 0.05em; 
      font-weight: 700; 
      color: #e0f2fe; 
      display: inline-block;
      word-break: break-all;
      line-height: 1.6;
    }
    @media only screen and (max-width: 600px) {
      .body { padding: 24px 20px; }
      .btn { padding: 12px 24px; font-size: 14px; }
      .container { border-radius: 8px; }
      .header { padding: 24px 16px; }
    }
  </style>
</head>
<body>
  <div style="padding: 20px 12px;">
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
