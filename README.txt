AENEAS website - static site, no build step.

Deploy on Vercel:
1. vercel.com > Add New > Project > upload/import this folder (or drag it onto the Vercel dashboard).
2. Framework preset: Other. Build command: none. Output directory: leave blank (root).
3. Deploy.

Domain (aeneasgroup.co.uk):
- In the project: Settings > Domains > add aeneasgroup.co.uk and www.aeneasgroup.co.uk.
- Vercel shows the DNS records to add at the domain registrar (usually an A record for @ and a CNAME for www).
- IMPORTANT: only add those records. Do NOT remove or change the Microsoft 365 email records
  (MX, the TXT for SPF/verification, autodiscover CNAME, etc.) or email will stop working.

Forms:
- The form on Contact and Get a quote is the client portal's enquiry form (portal.aeneasgroup.co.uk),
  added by the enquire-embed.js script tag. Enquiries land in the portal under Leads, and email hello@.

The estimate calculator is a separate Vercel project at estimate.aeneasgroup.co.uk (add as a CNAME the same way).

Changing assets/site.css or assets/site.js? Browsers keep those for a week, so bump the
"?v=" date on them in every page (search for "?v=") so returning visitors get the new one.
