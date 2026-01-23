// Vercel API Route to send form data via Forward Email API
// Environment variable required: FORWARD_EMAIL_API_KEY

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  try {
    const { formType, formData } = req.body;

    if (!formType || !formData) {
      return res.status(400).json({ error: 'Missing formType or formData' });
    }

    // Build email content based on form type
    let subject, htmlContent, textContent;

    if (formType === 'demo') {
      subject = `[Demo Request] ${formData.fullName || formData.name} from ${formData.firmName || 'Unknown Firm'}`;
      htmlContent = buildDemoEmailHtml(formData);
      textContent = buildDemoEmailText(formData);
    } else if (formType === 'contact') {
      subject = `[Contact Form] ${formData.subject} - ${formData.name}`;
      htmlContent = buildContactEmailHtml(formData);
      textContent = buildContactEmailText(formData);
    } else {
      return res.status(400).json({ error: 'Invalid form type' });
    }

    // Get API key from environment variable
    const apiKey = process.env.FORWARD_EMAIL_API_KEY;
    if (!apiKey) {
      console.error('FORWARD_EMAIL_API_KEY not configured');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    // Prepare the email payload for Forward Email API
    // Using darren@ as sender since this alias should already exist
    const emailPayload = {
      from: 'darren@voiceofcounsel.com',
      to: 'darren@voiceofcounsel.com',
      subject: subject,
      html: htmlContent,
      text: textContent,
      replyTo: formData.email
    };

    // Send email via Forward Email API
    // Using alias authentication (email:password)
    const aliasEmail = 'darren@voiceofcounsel.com';
    const aliasPassword = process.env.FORWARD_EMAIL_PASSWORD || '02088882264';

    const response = await fetch('https://api.forwardemail.net/v1/emails', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(aliasEmail + ':' + aliasPassword).toString('base64'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(emailPayload)
    });

    const responseText = await response.text();

    if (!response.ok) {
      console.error('Forward Email API error:', response.status, responseText);
      return res.status(500).json({
        error: 'Failed to send email',
        details: responseText,
        status: response.status
      });
    }

    return res.status(200).json({ message: 'Email sent successfully' });

  } catch (error) {
    console.error('Error processing form:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Helper functions to build email content

function buildDemoEmailHtml(data) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); color: #d8b23d; padding: 20px; text-align: center; }
    .content { background: #f9f9f9; padding: 20px; }
    .field { margin-bottom: 15px; }
    .label { font-weight: bold; color: #555; }
    .value { margin-top: 5px; }
    .footer { background: #1a1a2e; color: #888; padding: 15px; text-align: center; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚖ New Demo Request</h1>
      <p>Voice of Counsel - Attorney Thought Leadership Machine</p>
    </div>
    <div class="content">
      <div class="field">
        <div class="label">Full Name:</div>
        <div class="value">${escapeHtml(data.fullName || data.name || 'N/A')}</div>
      </div>
      <div class="field">
        <div class="label">Email:</div>
        <div class="value"><a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email || 'N/A')}</a></div>
      </div>
      <div class="field">
        <div class="label">Law Firm / Company:</div>
        <div class="value">${escapeHtml(data.firmName || 'N/A')}</div>
      </div>
      <div class="field">
        <div class="label">Practice Area:</div>
        <div class="value">${escapeHtml(data.practiceArea || 'N/A')}</div>
      </div>
      <div class="field">
        <div class="label">Phone Number:</div>
        <div class="value">${escapeHtml(data.phone || 'Not provided')}</div>
      </div>
      <div class="field">
        <div class="label">Firm Size:</div>
        <div class="value">${escapeHtml(data.firmSize || data.firmSizeDemo || 'N/A')}</div>
      </div>
    </div>
    <div class="footer">
      <p>This message was sent from the Voice of Counsel website demo request form.</p>
      <p>Submitted at: ${new Date().toISOString()}</p>
    </div>
  </div>
</body>
</html>`;
}

function buildDemoEmailText(data) {
  return `
NEW DEMO REQUEST - Voice of Counsel
====================================

Full Name: ${data.fullName || data.name || 'N/A'}
Email: ${data.email || 'N/A'}
Law Firm / Company: ${data.firmName || 'N/A'}
Practice Area: ${data.practiceArea || 'N/A'}
Phone Number: ${data.phone || 'Not provided'}
Firm Size: ${data.firmSize || data.firmSizeDemo || 'N/A'}

---
Submitted at: ${new Date().toISOString()}
This message was sent from the Voice of Counsel website demo request form.
`;
}

function buildContactEmailHtml(data) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); color: #d8b23d; padding: 20px; text-align: center; }
    .content { background: #f9f9f9; padding: 20px; }
    .field { margin-bottom: 15px; }
    .label { font-weight: bold; color: #555; }
    .value { margin-top: 5px; }
    .message-box { background: #fff; border: 1px solid #ddd; padding: 15px; margin-top: 10px; white-space: pre-wrap; }
    .footer { background: #1a1a2e; color: #888; padding: 15px; text-align: center; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚖ New Contact Message</h1>
      <p>Voice of Counsel - Contact Form Submission</p>
    </div>
    <div class="content">
      <div class="field">
        <div class="label">Name:</div>
        <div class="value">${escapeHtml(data.name || 'N/A')}</div>
      </div>
      <div class="field">
        <div class="label">Email:</div>
        <div class="value"><a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email || 'N/A')}</a></div>
      </div>
      <div class="field">
        <div class="label">Subject:</div>
        <div class="value">${escapeHtml(data.subject || 'N/A')}</div>
      </div>
      <div class="field">
        <div class="label">Message:</div>
        <div class="message-box">${escapeHtml(data.message || 'N/A')}</div>
      </div>
    </div>
    <div class="footer">
      <p>This message was sent from the Voice of Counsel website contact form.</p>
      <p>Submitted at: ${new Date().toISOString()}</p>
    </div>
  </div>
</body>
</html>`;
}

function buildContactEmailText(data) {
  return `
NEW CONTACT MESSAGE - Voice of Counsel
=======================================

Name: ${data.name || 'N/A'}
Email: ${data.email || 'N/A'}
Subject: ${data.subject || 'N/A'}

Message:
${data.message || 'N/A'}

---
Submitted at: ${new Date().toISOString()}
This message was sent from the Voice of Counsel website contact form.
`;
}

function escapeHtml(text) {
  if (!text) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.toString().replace(/[&<>"']/g, m => map[m]);
}
