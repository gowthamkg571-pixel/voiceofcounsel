// Netlify Function to send form data via Forward Email API
// Environment variable required: FORWARD_EMAIL_API_KEY

exports.handler = async (event, context) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json'
    };

    try {
        const data = JSON.parse(event.body);
        const { formType, formData } = data;

        if (!formType || !formData) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing formType or formData' })
            };
        }

        // Build email content based on form type
        let subject, htmlContent, textContent;

        if (formType === 'demo') {
            subject = `[Demo Request] ${formData.fullName} from ${formData.firmName}`;
            htmlContent = buildDemoEmailHtml(formData);
            textContent = buildDemoEmailText(formData);
        } else if (formType === 'contact') {
            subject = `[Contact Form] ${formData.subject} - ${formData.name}`;
            htmlContent = buildContactEmailHtml(formData);
            textContent = buildContactEmailText(formData);
        } else {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid form type' })
            };
        }

        // Get API key from environment variable
        const apiKey = process.env.FORWARD_EMAIL_API_KEY;
        if (!apiKey) {
            console.error('FORWARD_EMAIL_API_KEY not configured');
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ error: 'Server configuration error' })
            };
        }

        // Prepare the email payload for Forward Email API
        const emailPayload = {
            from: 'forms@voiceofcounsel.com',
            to: 'darren@voiceofcounsel.com',
            subject: subject,
            html: htmlContent,
            text: textContent,
            replyTo: formData.email
        };

        // Send email via Forward Email API
        const response = await fetch('https://api.forwardemail.net/v1/emails', {
            method: 'POST',
            headers: {
                'Authorization': 'Basic ' + Buffer.from(apiKey + ':').toString('base64'),
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(emailPayload)
        });

        if (!response.ok) {
            const errorData = await response.text();
            console.error('Forward Email API error:', errorData);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ error: 'Failed to send email' })
            };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ message: 'Email sent successfully' })
        };

    } catch (error) {
        console.error('Error processing form:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Internal server error' })
        };
    }
};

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
        <div class="value">${escapeHtml(data.fullName || 'N/A')}</div>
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
        <div class="value">${escapeHtml(data.firmSize || 'N/A')}</div>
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

Full Name: ${data.fullName || 'N/A'}
Email: ${data.email || 'N/A'}
Law Firm / Company: ${data.firmName || 'N/A'}
Practice Area: ${data.practiceArea || 'N/A'}
Phone Number: ${data.phone || 'Not provided'}
Firm Size: ${data.firmSize || 'N/A'}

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
