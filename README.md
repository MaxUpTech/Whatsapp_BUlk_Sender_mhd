# WhatsApp Bulk Sender

A modern web application to send bulk WhatsApp messages using your own WhatsApp number through WhatsApp Web automation.

![WhatsApp Bulk Sender](https://img.shields.io/badge/WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)

## Features

- **Use Your Own Number** - No Twilio or API costs, uses your personal WhatsApp
- **CSV Upload** - Import contacts from CSV files with drag-and-drop
- **Manual Entry** - Add contacts individually or in bulk
- **Advanced Templates** - Create reusable templates with:
  - Variables ({{name}}, {{company}}, etc.)
  - Reply options (numbered responses)
  - URL links (clickable)
  - Call buttons (tappable phone numbers)
  - Footer text
  - Text formatting (bold, italic, strikethrough)
- **Multiple Template Types** - Text, Media, Document, Location, Contact
- **Progress Tracking** - Real-time sent/failed/pending status
- **Export Results** - Download sending results as CSV
- **Session Persistence** - Stay logged in across restarts
- **Dark Mode** - Automatic dark mode support

## Prerequisites

- Node.js 18+
- A WhatsApp account

## Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/Whatsapp_BUlk_Sender_mhd.git
cd Whatsapp_BUlk_Sender_mhd
```

2. Install dependencies:
```bash
npm install
```

3. Start the application:
```bash
npm start
```

4. Open your browser to `http://localhost:3000`

5. Scan the QR code with WhatsApp:
   - Open WhatsApp on your phone
   - Go to **Settings** → **Linked Devices** → **Link a Device**
   - Scan the QR code

## Usage

### Sending via CSV

1. Prepare a CSV file with columns:
   - `phone` - Phone numbers with country code (e.g., `+1234567890`)
   - `message` - The message to send (optional if using templates)
   - Additional columns can be used as template variables

2. Drag and drop your CSV file or click "Browse Files"
3. Preview your contacts and messages
4. Click "Send Messages"

### Using Templates

1. Go to the **Templates** tab
2. Select template type (Text, Media, Document, Location, Contact)
3. Create your message with variables: `Hello {{name}}!`
4. Add buttons:
   - **Reply Options** - "Reply 1 for Yes, 2 for No"
   - **Links & Call** - Clickable URLs and phone numbers
5. Save the template
6. Click "Use" to load it for sending

### CSV Format Example

```csv
phone,name,company
+1234567890,John Doe,Acme Inc
+0987654321,Jane Smith,Tech Corp
```

## Safety Guidelines

- Use delays of at least 30 seconds between messages
- Don't send identical messages to many people
- Use templates with personalization
- Limit to 50-100 messages per day
- Don't send to numbers that never contacted you

## Project Structure

```
├── server/
│   └── index.js          # Express server + WhatsApp Web client
├── public/
│   ├── index.html        # Main UI
│   ├── css/
│   │   └── style.css     # Styling
│   └── js/
│       ├── app.js        # Main application logic
│       ├── csv.js        # CSV parsing
│       └── templates.js  # Template management
├── package.json
├── .env.example
└── README.md
```

## Environment Variables

Create a `.env` file (optional):

```env
PORT=3000
```

## Disclaimer

This software is for educational purposes. By using WhatsApp, you are bound to their terms of service. The author is not responsible for any misuse of this software or violations of WhatsApp's policies. Use responsibly.

## License

MIT License
