# Call Cover sign-up: Google Form + agreement + Stripe link

Replaces the n8n form that stopped working when the n8n trial ended. Free, and it doesn't expire.

## Part 1. Make the Stripe deposit link (5 min)
1. Log in at dashboard.stripe.com.
2. Go to **Payment Links** and click **New**.
3. Add a product: name **Call Cover setup deposit**, price **$100.00 AUD**, **one-time**.
4. Under "After payment", choose **Show confirmation page** with the text: "Thanks, your deposit is paid. Liam will email you within one business day to set up your receptionist."
5. Turn on **Collect customers' names** and **phone numbers** if offered.
6. Click **Create link** and copy it.
7. Later (not now): a second link for the **$290 every four weeks** subscription, used once a client's receptionist is live.

## Part 2. Make the Google Form (10 min)
1. Go to forms.google.com and start a **Blank form**.
2. Title: **Call Cover sign-up**
3. Description: "Fill this in to start your AI receptionist. Takes about 5 minutes. Questions? Email liamduhigg@gmail.com"
4. Settings: turn on **Collect email addresses**. In Responses, turn on **Get email notifications for new responses**.
5. Add these questions (* = required):

**Section 1: The agreement**
1. A paragraph of text: paste the agreement from Part 3.
2. * Business name (short answer)
3. * ABN (short answer)
4. * Your full name. Typing it here is your signature. (short answer)
5. * Checkbox: "I have read and agree to the Call Cover agreement above."

**Section 2: Your business**
6. * Your mobile, for urgent transfers (short answer)
7. * The number customers call (short answer)
8. * Phone carrier (multiple choice: Telstra, Optus, Vodafone, Other)
9. * Opening hours (paragraph)
10. * Services and prices (paragraph)
11. Service area / suburbs you cover (paragraph)
12. Common questions customers ask, and your answers (paragraph)
13. * When should a call be put straight through to you? (paragraph, e.g. burst pipe, no power)
14. * Google Calendar email for bookings (short answer)

**Section 3: Deposit**
15. Text: "Last step: pay the $100 setup deposit here: [paste your Stripe link]. We start setup once it's paid."

6. Click **Send**, then the link icon, tick **Shorten URL** and copy the link.
7. Send the form link to me in chat and I'll point every "Start now" button on the page at it.

## Part 3. The agreement text (paste into Section 1)

**Call Cover agreement**

Call Cover is run by Liam Duhigg, ABN 59 753 894 010, Sutherland Shire, NSW ("we"). By ticking the box and typing your name, the business named in this form ("you") agrees to the following.

1. **The service.** We set up and run an AI receptionist that answers the calls you forward to it, 24/7. It can answer questions using the information you give us, book jobs into your Google Calendar, take messages, and try to put urgent calls through to your mobile. It handles phone calls only. It is an AI and tells callers so if they ask.
2. **Price.** A one-off $100 setup deposit, then $290 every four weeks, paid by card through Stripe. No GST is added: the business is not registered for GST.
3. **Deposit.** The deposit is refunded in full if you cancel before we start setup. After setup starts, it is not refundable.
4. **No lock-in.** Either of us can cancel with 14 days' written notice. Email is fine.
5. **Your part.** Give us accurate hours, services, prices and common questions, share the Google Calendar for bookings, set up call forwarding with the code we send, and tell us when your details change. Some phone plans charge for forwarded calls or have forwarding switched off; that's between you and your provider.
6. **Limits.** The receptionist can make mistakes. It does not guess: if it doesn't know, it takes a message. It never takes card details and never gives legal, medical or financial advice. We test it before it goes live and fix problems you report. An urgent transfer only connects if you answer your mobile. We are not responsible for a lost job or booking caused by a missed or mishandled call, except where the law says we can't exclude that.
7. **Recording and privacy.** Calls may be recorded and transcribed to run and improve the service, and the receptionist tells callers this at the start of each call. We use caller details only to deliver the service and never sell them. Our suppliers (such as ElevenLabs, Twilio, Google and Stripe) process call and payment data, and some store it outside Australia.
8. **Changes.** We'll give you 30 days' notice of any price change.

_Plain-English draft, not legal advice. Have a lawyer check it before relying on it._
