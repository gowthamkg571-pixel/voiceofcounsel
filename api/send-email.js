// Vercel API Route to send form data via Forward Email SMTP
// Uses Nodemailer with Forward Email SMTP settings

import nodemailer from 'nodemailer';

// Simple in-memory rate limiter (resets on cold starts)
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 5;

function checkRateLimit(ip) {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW;

  if (!rateLimitMap.has(ip)) {
    rateLimitMap.set(ip, []);
  }

  const requests = rateLimitMap.get(ip).filter(time => time > windowStart);
  rateLimitMap.set(ip, requests);

  if (requests.length >= MAX_REQUESTS_PER_WINDOW) {
    return false; // Rate limited
  }

  requests.push(now);
  return true; // Allowed
}

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Rate limiting check
  const clientIP = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'unknown';
  if (!checkRateLimit(clientIP)) {
    console.log('Rate limit exceeded for:', clientIP);
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }

  try {
    const { formType, formData } = req.body;

    if (!formType || !formData) {
      return res.status(400).json({ error: 'Missing formType or formData' });
    }

    // SPAM CHECK: Honeypot field should be empty
    if (formData.website) {
      console.log('Honeypot triggered - spam detected');
      return res.status(200).json({ message: 'Email sent successfully' }); // Fake success
    }

    // SPAM CHECK: Form submission time (should be > 3 seconds)
    if (formData.formLoadTime) {
      const timeDiff = Date.now() - parseInt(formData.formLoadTime);
      if (timeDiff < 3000) {
        console.log('Too fast submission - spam detected');
        return res.status(200).json({ message: 'Email sent successfully' }); // Fake success
      }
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

    // Create SMTP transporter with Forward Email settings
    const transporter = nodemailer.createTransport({
      host: 'smtp.forwardemail.net',
      port: 465,
      secure: true, // use SSL
      auth: {
        user: 'darren@voiceofcounsel.com',
        pass: process.env.FORWARD_EMAIL_PASSWORD || '02088882264'
      }
    });

    // Send email
    const mailOptions = {
      from: '"Voice of Counsel" <darren@voiceofcounsel.com>',
      to: 'darren@voiceofcounsel.com',
      subject: subject,
      html: htmlContent,
      text: textContent,
      replyTo: formData.email
    };

    await transporter.sendMail(mailOptions);

    return res.status(200).json({ message: 'Email sent successfully' });

  } catch (error) {
    console.error('Error sending email:', error.message);
    return res.status(500).json({
      error: 'Failed to send email',
      details: error.message
    });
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
